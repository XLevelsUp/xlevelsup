/**
 * Stars: database access (server only — uses the service-role client).
 *
 * ANONYMITY: who gave a star is admin-only. The reason is shown to the person
 * who received the star, and to no other employee. Every function here that
 * an employee page can reach returns types with no giver — they read through
 * the recipient-safe database functions (star_received_by_date,
 * star_reasons_received, star_leaderboard), which never select the giver or
 * the time of day. Only getStarLog and getStarLogForExport read the giver,
 * and their callers must check isStarLogViewer (lib/erp/approver.ts) first
 * (app/erp/stars, app/api/erp/stars/export).
 *
 * Never log a star's reason or giver.
 */

import { supabaseServer as supabase } from '@/lib/supabase-server';
import {
  DEFAULT_STAR_LOG_SORT,
  istMonthKey,
  monthBounds,
  rankByTotal,
  starErrorMessage,
  type StarLogSort,
} from '@/lib/erp/stars-rules';
import { sortRows } from '@/lib/table-sort';

/** A refusal by one of the star rules; its message is safe to show. */
export class StarRuleError extends Error {}

export interface StarAllowance {
  allowance: number;
  used: number;
  remaining: number;
}

export interface StarDayCount {
  /** IST date, YYYY-MM-DD */
  date: string;
  stars: number;
  /** The reasons for that day's stars, sorted by text (not by who gave first). */
  reasons: string[];
  /** Whether one of that day's stars is a tie-break star (it has no reason). */
  tiebreak: boolean;
}

/** What an employee sees about stars they received: counts and reasons, never the giver. */
export interface StarsReceived {
  total: number;
  thisMonth: number;
  byDate: StarDayCount[];
}

/** A leaderboard row as employees see it: name and total only. */
export interface LeaderboardRow {
  rank: number;
  employeeId: number;
  name: string;
  totalStars: number;
}

/** A leaderboard row as admins see it. */
export interface AdminLeaderboardRow extends LeaderboardRow {
  employeeCode: string;
  uniqueGivers: number;
}

export interface MonthWinner {
  employeeId: number;
  name: string;
  totalStars: number;
}

/** One finalised month: its winners, or none. */
export interface MonthResult {
  /** YYYY-MM */
  month: string;
  winners: MonthWinner[];
}

export interface StarRecipient {
  id: number;
  name: string;
  department: string;
}

export interface StarLogPerson {
  id: number;
  name: string;
  employeeCode: string;
}

/** Admin only: includes the giver and the reason. */
export interface StarLogEntry {
  id: number;
  starDate: string;
  createdAt: string;
  giver: StarLogPerson;
  receiver: StarLogPerson;
  reason: string;
}

export interface StarLogFilters {
  /** YYYY-MM */
  month?: string;
  giverId?: number;
  receiverId?: number;
}

function firstRow<T>(data: T[] | T | null): T | null {
  if (Array.isArray(data)) return data[0] ?? null;
  return data;
}

// ─── Giving ───────────────────────────────────────────────────────────────────

/** Today's (IST) stars for this giver. */
export async function getStarAllowance(employeeId: number): Promise<StarAllowance> {
  const { data, error } = await supabase.rpc('star_allowance_today', { p_employee: employeeId });
  if (error) throw error;
  const row = firstRow(data as StarAllowance[] | null);
  return row ?? { allowance: 0, used: 0, remaining: 0 };
}

/**
 * Give a star. `giverId` must come from the verified session. Every rule is
 * checked by give_star in the database; a refusal comes back as a
 * StarRuleError with a message that can be shown as is.
 */
export async function giveStar(
  giverId: number,
  receiverId: number,
  reason: string,
): Promise<{ remaining: number }> {
  const { data, error } = await supabase.rpc('give_star', {
    p_giver: giverId,
    p_receiver: receiverId,
    p_reason: reason,
  });

  if (error) {
    const message = starErrorMessage(error.code, 'give_star');
    if (message) throw new StarRuleError(message);
    throw error;
  }

  const row = firstRow(data as { star_id: number; stars_remaining: number }[] | null);
  return { remaining: row?.stars_remaining ?? 0 };
}

/** Everyone who can receive a star, except `excludeEmployeeId` (the giver). */
export async function getStarRecipients(excludeEmployeeId: number): Promise<StarRecipient[]> {
  // Mirrors star_is_participant in the database, which has the final say.
  const { data, error } = await supabase
    .from('employees')
    .select('id, name, department')
    .eq('status', 'active')
    .neq('employment_type', 'freelancer')
    .or('account_status.is.null,account_status.neq.suspended')
    .neq('id', excludeEmployeeId)
    .order('name');
  if (error) throw error;
  return data || [];
}

// ─── Employee-safe reads ──────────────────────────────────────────────────────

/** Stars this employee received: totals, and a count and the reasons per date. */
export async function getStarsReceived(employeeId: number): Promise<StarsReceived> {
  const { data, error } = await supabase.rpc('star_reasons_received', { p_employee: employeeId });
  if (error) throw error;

  // Rows arrive newest date first; group them by date, keeping that order.
  const days = new Map<string, StarDayCount>();
  for (const row of (data || []) as { star_date: string; reason: string | null; is_tiebreak: boolean }[]) {
    const date = String(row.star_date).substring(0, 10);
    let day = days.get(date);
    if (!day) {
      day = { date, stars: 0, reasons: [], tiebreak: false };
      days.set(date, day);
    }
    day.stars += 1;
    if (row.is_tiebreak) day.tiebreak = true;
    else if (row.reason) day.reasons.push(row.reason);
  }
  const byDate = [...days.values()];
  const { start, endExclusive } = monthBounds(istMonthKey());

  return {
    total: byDate.reduce((sum, row) => sum + row.stars, 0),
    thisMonth: byDate
      .filter((row) => row.date >= start && row.date < endExclusive)
      .reduce((sum, row) => sum + row.stars, 0),
    byDate,
  };
}

/** The admin view of one month's ranking (YYYY-MM), unique givers included. */
export async function getLeaderboard(monthKey: string): Promise<AdminLeaderboardRow[]> {
  const { data, error } = await supabase.rpc('star_leaderboard', { p_month: `${monthKey}-01` });
  if (error) throw error;

  type Row = {
    employee_id: number;
    employee_name: string;
    employee_code: string;
    total_stars: number;
    unique_givers: number;
  };
  return rankByTotal(
    ((data || []) as Row[]).map((row) => ({
      employeeId: row.employee_id,
      name: row.employee_name,
      employeeCode: row.employee_code,
      totalStars: row.total_stars,
      uniqueGivers: row.unique_givers,
    })),
  );
}

/** Strip a ranking down to what employees may see: name and total. */
export function toEmployeeLeaderboard(rows: AdminLeaderboardRow[]): LeaderboardRow[] {
  return rows.map(({ rank, employeeId, name, totalStars }) => ({ rank, employeeId, name, totalStars }));
}

/** Finalised months, newest first, with their winners (none for some). */
export async function getMonthResults(limit = 12): Promise<MonthResult[]> {
  const [finalisations, winners] = await Promise.all([
    supabase
      .from('star_month_finalisations')
      .select('month')
      .order('month', { ascending: false })
      .limit(limit),
    supabase
      .from('employee_of_the_month')
      .select('month, employee_id, employee_name, total_stars')
      .order('month', { ascending: false })
      .order('employee_name'),
  ]);
  if (finalisations.error) throw finalisations.error;
  if (winners.error) throw winners.error;

  return (finalisations.data || []).map(({ month }) => {
    const key = String(month).substring(0, 7);
    return {
      month: key,
      winners: (winners.data || [])
        .filter((w) => String(w.month).substring(0, 7) === key)
        .map((w) => ({ employeeId: w.employee_id, name: w.employee_name, totalStars: w.total_stars })),
    };
  });
}

// ─── Admin only ───────────────────────────────────────────────────────────────

const STAR_LOG_SELECT = `
  id, star_date, created_at, reason,
  giver:employees!employee_stars_giver_fkey(id, name, employee_id),
  receiver:employees!employee_stars_receiver_fkey(id, name, employee_id)
`;

type StarLogRow = {
  id: number;
  star_date: string;
  created_at: string;
  reason: string;
  giver: { id: number; name: string; employee_id: string } | null;
  receiver: { id: number; name: string; employee_id: string } | null;
};

function toStarLogEntry(row: StarLogRow): StarLogEntry {
  const person = (p: StarLogRow['giver']): StarLogPerson => ({
    id: p?.id ?? 0,
    name: p?.name ?? 'Unknown',
    employeeCode: p?.employee_id ?? '',
  });
  return {
    id: row.id,
    starDate: String(row.star_date).substring(0, 10),
    createdAt: row.created_at,
    giver: person(row.giver),
    receiver: person(row.receiver),
    reason: row.reason,
  };
}

function starLogQuery(filters: StarLogFilters, withCount: boolean, ascending = false) {
  let query = supabase
    .from('employee_stars')
    .select(STAR_LOG_SELECT, withCount ? { count: 'exact' } : undefined)
    .order('created_at', { ascending })
    .order('id', { ascending });

  if (filters.month) {
    const { start, endExclusive } = monthBounds(filters.month);
    query = query.gte('star_date', start).lt('star_date', endExclusive);
  }
  if (filters.giverId) query = query.eq('giver_employee_id', filters.giverId);
  if (filters.receiverId) query = query.eq('receiver_employee_id', filters.receiverId);
  return query;
}

/**
 * ADMIN ONLY — includes giver and reason. Callers must have checked for an
 * admin session. `page` starts at 1.
 */
export async function getStarLog(
  filters: StarLogFilters,
  page: number,
  pageSize: number,
  sort: StarLogSort = DEFAULT_STAR_LOG_SORT,
): Promise<{ entries: StarLogEntry[]; total: number }> {
  const from = (page - 1) * pageSize;
  if (sort.key !== 'when') {
    // Name order needs the joined employee names, so sort every matching
    // star here and cut the page out, rather than paging in the database.
    const all = await getStarLogForExport(filters, sort);
    return { entries: all.slice(from, from + pageSize), total: all.length };
  }
  const { data, error, count } = await starLogQuery(filters, true, sort.direction === 'asc').range(
    from,
    from + pageSize - 1,
  );
  if (error) throw error;
  return {
    entries: ((data || []) as unknown as StarLogRow[]).map(toStarLogEntry),
    total: count ?? 0,
  };
}

/** ADMIN ONLY — every matching star, for the CSV export, in the given order. */
export async function getStarLogForExport(
  filters: StarLogFilters,
  sort: StarLogSort = DEFAULT_STAR_LOG_SORT,
): Promise<StarLogEntry[]> {
  const ascending = sort.key === 'when' && sort.direction === 'asc';
  // PostgREST returns at most 1000 rows a request, so read in pages.
  const PAGE = 1000;
  const entries: StarLogEntry[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await starLogQuery(filters, false, ascending).range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data || []) as unknown as StarLogRow[];
    entries.push(...rows.map(toStarLogEntry));
    if (rows.length < PAGE) break;
  }
  if (sort.key === 'when') return entries;
  // Stable sort, so stars from the same person stay newest first.
  const person = sort.key === 'giver' ? (e: StarLogEntry) => e.giver.name : (e: StarLogEntry) => e.receiver.name;
  return sortRows(entries, person, sort.direction);
}

/** ADMIN ONLY — a finished month tied for 1st, waiting for a tie-break star. */
export interface PendingTiebreak {
  /** YYYY-MM */
  month: string;
  contenders: { employeeId: number; name: string; employeeCode: string; totalStars: number; uniqueGivers: number }[];
}

/** ADMIN ONLY — finished months tied for 1st, oldest first. */
export async function getPendingTiebreaks(): Promise<PendingTiebreak[]> {
  const { data, error } = await supabase.rpc('star_months_awaiting_tiebreak');
  if (error) throw error;

  type Row = {
    month: string;
    employee_id: number;
    employee_name: string;
    employee_code: string;
    total_stars: number;
    unique_givers: number;
  };
  const byMonth = new Map<string, PendingTiebreak>();
  for (const row of (data || []) as Row[]) {
    const month = String(row.month).substring(0, 7);
    if (!byMonth.has(month)) byMonth.set(month, { month, contenders: [] });
    byMonth.get(month)!.contenders.push({
      employeeId: row.employee_id,
      name: row.employee_name,
      employeeCode: row.employee_code,
      totalStars: row.total_stars,
      uniqueGivers: row.unique_givers,
    });
  }
  return [...byMonth.values()];
}

/**
 * ADMIN ONLY — give `receiverId` the tie-break star for `monthKey` (YYYY-MM),
 * which makes them that month's Employee of the Month. `adminEmployeeId`
 * must come from the verified session. The database checks every rule; a
 * refusal comes back as a StarRuleError.
 */
export async function awardTiebreakStar(
  adminEmployeeId: number,
  monthKey: string,
  receiverId: number,
  reason: string,
): Promise<void> {
  const { error } = await supabase.rpc('award_tiebreak_star', {
    p_month: `${monthKey}-01`,
    p_receiver: receiverId,
    p_admin: adminEmployeeId,
    p_reason: reason,
  });
  if (error) {
    const message = starErrorMessage(error.code, 'award_tiebreak_star');
    if (message) throw new StarRuleError(message);
    throw error;
  }
}

/** Everyone who appears in the Star Log filters: all employees, by name. */
export async function getStarLogPeople(): Promise<StarLogPerson[]> {
  const { data, error } = await supabase
    .from('employees')
    .select('id, name, employee_id')
    .order('name');
  if (error) throw error;
  return (data || []).map((e) => ({ id: e.id, name: e.name, employeeCode: e.employee_id }));
}
