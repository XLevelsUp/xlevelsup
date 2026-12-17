/**
 * Stars: rules and helpers with no database access, shared by the server and
 * the browser (the give-a-star form uses the reason limits).
 *
 * The real enforcement of every rule is in the database — see
 * db/migrations/create-employee-stars.sql. These exist to give fast, friendly
 * feedback and to turn database refusals into messages.
 */

import { z } from 'zod';

export const STAR_REASON_MIN = 10;
export const STAR_REASON_MAX = 500;

/** Trimmed, 10–500 characters — the same rule the database checks. */
export const starReasonSchema = z
  .string()
  .trim()
  .min(STAR_REASON_MIN, `Please give a reason of at least ${STAR_REASON_MIN} characters.`)
  .max(STAR_REASON_MAX, `The reason can be at most ${STAR_REASON_MAX} characters.`);

export const giveStarSchema = z.object({
  receiverId: z.number().int().positive('Choose who should get the star.'),
  reason: starReasonSchema,
});

export const tiebreakStarSchema = giveStarSchema.extend({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Choose a month.'),
});

/** Messages for the SQLSTATE codes both star functions raise. */
const STAR_ERROR_MESSAGES: Record<string, string> = {
  XS001: "Your account can't give stars.",
  XS002: "That person can't receive stars.",
  XS003: "You can't give a star to yourself.",
  XS004: `The reason must be ${STAR_REASON_MIN} to ${STAR_REASON_MAX} characters.`,
  XS005: 'You have no stars left today. You get new ones tomorrow.',
  XS006: "You've already given this person a star today.",
  // A unique-constraint race the per-giver lock should prevent; same meaning.
  '23505': 'That star was already given. Refresh to see your stars for today.',
};

export type StarFunction = 'give_star' | 'award_tiebreak_star';

/**
 * Codes whose meaning depends on the function: give_star's presence rule
 * (update-employee-stars-presence-rule.sql) and award_tiebreak_star
 * (add-employee-of-month-tiebreak.sql) both raise XS010.
 */
const FUNCTION_ERROR_MESSAGES: Record<StarFunction, Record<string, string>> = {
  give_star: {
    // The 8 is star_required_hours() in the database.
    XS007: 'You can give a star after 8 hours clocked in today.',
    XS008: "Stars can't be given on a leave day.",
    XS010: "Stars can't be given on a work-from-home day.",
  },
  award_tiebreak_star: {
    XS010: "That month isn't waiting for a tie-break any more. Refresh to see the result.",
    XS011: "That person isn't tied for 1st in that month.",
    XS012: 'Only an admin can give the tie-break star.',
  },
};

/**
 * The message for an error code raised by star function `fn`, or null if it
 * isn't a star rule.
 */
export function starErrorMessage(code: string | undefined | null, fn: StarFunction): string | null {
  if (!code) return null;
  return FUNCTION_ERROR_MESSAGES[fn][code] ?? STAR_ERROR_MESSAGES[code] ?? null;
}

// ─── IST months ───────────────────────────────────────────────────────────────

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Whether `value` is a 'YYYY-MM' month. */
export function isMonthKey(value: unknown): value is string {
  return typeof value === 'string' && MONTH_KEY.test(value);
}

/** The month it is now in India, as 'YYYY-MM'. */
export function istMonthKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}`;
}

/** The month before 'YYYY-MM'. */
export function previousMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
}

/** First day of the month and first day of the next, as 'YYYY-MM-DD'. */
export function monthBounds(monthKey: string): { start: string; endExclusive: string } {
  const [year, month] = monthKey.split('-').map(Number);
  const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
  return { start: `${monthKey}-01`, endExclusive: `${next}-01` };
}

/** 'YYYY-MM' → 'December 2026'. */
export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// ─── Ranking ──────────────────────────────────────────────────────────────────

/**
 * Standard competition ranking on total stars (1, 1, 3): equal totals share a
 * rank. Employees see totals only, so their board ranks on nothing else.
 * Input must already be sorted by total, highest first.
 */
export function rankByTotal<T extends { totalStars: number }>(rows: T[]): (T & { rank: number })[] {
  let rank = 0;
  let previous: number | null = null;
  return rows.map((row, index) => {
    if (row.totalStars !== previous) {
      rank = index + 1;
      previous = row.totalStars;
    }
    return { ...row, rank };
  });
}

// ─── CSV ──────────────────────────────────────────────────────────────────────

/**
 * One CSV field. Quotes when needed, and neutralises a leading = + - @ (or tab
 * or carriage return) so a reason like "=HYPERLINK(...)" opens in a spreadsheet
 * as text rather than as a formula.
 */
export function csvField(value: string | number | null | undefined): string {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows → CSV text with CRLF line endings, as spreadsheets expect. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((row) => row.map(csvField).join(',')).join('\r\n') + '\r\n';
}

/** Star Log columns that can be sorted. Reason is free text and is not. */
export const STAR_LOG_SORT_KEYS = ['when', 'giver', 'receiver'] as const;
export type StarLogSortKey = (typeof STAR_LOG_SORT_KEYS)[number];
export interface StarLogSort {
  key: StarLogSortKey;
  direction: 'asc' | 'desc';
}
/** Newest first: the Star Log's order when no sort is chosen. */
export const DEFAULT_STAR_LOG_SORT: StarLogSort = { key: 'when', direction: 'desc' };
