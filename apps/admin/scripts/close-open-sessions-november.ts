/**
 * November 2026 clean-up: time_logs sessions that were clocked in but never
 * clocked out (status still 'active'), for every employee.
 *
 * DRY RUN BY DEFAULT — lists what it finds and what it would do, writes nothing.
 *
 *   npx tsx scripts/close-open-sessions-november.ts                    # report only
 *   npx tsx scripts/close-open-sessions-november.ts --hours=9          # preview: close each at clock-in + 9h
 *   npx tsx scripts/close-open-sessions-november.ts --close-at=18:00   # preview: close each at 6:00 PM IST that day
 *   ...add --apply to actually write.
 *
 * Optional: --month=2026-11 (default), --employee=XLU003 (one employee only).
 *
 * Closing mirrors what approving a "missed clock-out" request does
 * (applyMissedClockOut in lib/erp/attendance-change-requests.ts): set
 * clock_out_time, total_hours, status='completed', and a note. The day's
 * attendance row goes from 'in_progress' to 'present' (created as 'present'
 * if missing), same as a normal clock-out (ensureAttendanceOnClockOut).
 *
 * Skipped, and listed so they can be handled by hand:
 *  - a session that already has a pending or approved regularisation request
 *    for that date (approving it sets the real time);
 *  - with --close-at, a session whose clock-in is at or after that time.
 * Attendance that isn't 'in_progress' (e.g. already marked absent, leave or
 * present by an admin) is left as it is.
 */
import { createClient } from '@supabase/supabase-js';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const APPLY = process.argv.includes('--apply');
const MONTH = arg('month') ?? '2026-11';
const HOURS = arg('hours') ? Number(arg('hours')) : null;
const CLOSE_AT = arg('close-at') ?? null; // HH:MM, IST
const ONLY = arg('employee') ?? null;

if (HOURS !== null && CLOSE_AT !== null) throw new Error('Use either --hours or --close-at, not both.');
if (HOURS !== null && !(HOURS > 0 && HOURS <= 16)) throw new Error('--hours must be between 0 and 16.');
if (CLOSE_AT !== null && !/^\d{2}:\d{2}$/.test(CLOSE_AT)) throw new Error('--close-at must look like 18:00.');
if (!/^\d{4}-\d{2}$/.test(MONTH)) throw new Error('--month must look like 2026-11.');
if (APPLY && HOURS === null && CLOSE_AT === null) throw new Error('--apply needs a rule: --hours=N or --close-at=HH:MM.');

const [y, m] = MONTH.split('-').map(Number);
const START = `${MONTH}-01`;
const END = `${MONTH}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;

const parseTs = (s: string) => new Date(s.includes('+') || s.endsWith('Z') ? s : `${s}Z`);
const ist = (d: Date) =>
  d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });

/** The clock-out this run would set, or a reason it can't. */
function plannedClockOut(date: string, clockIn: Date): { at: Date } | { skip: string } | null {
  if (HOURS !== null) return { at: new Date(clockIn.getTime() + HOURS * 3600000) };
  if (CLOSE_AT !== null) {
    const at = new Date(`${date}T${CLOSE_AT}:00+05:30`);
    if (at.getTime() <= clockIn.getTime()) return { skip: `clock-in is at/after ${CLOSE_AT} IST` };
    return { at };
  }
  return null;
}

async function main() {
  console.log(`\n${APPLY ? '⚠️  APPLY MODE — changes will be written' : 'DRY RUN — nothing will be written'}`);
  console.log(`Month: ${START} → ${END}   Rule: ${HOURS !== null ? `clock-in + ${HOURS}h` : CLOSE_AT ? `${CLOSE_AT} IST on the day` : 'report only'}${ONLY ? `   Employee: ${ONLY}` : ''}\n`);

  const { data: employees, error: empErr } = await supabase.from('employees').select('id, employee_id, name');
  if (empErr) throw empErr;
  const byId = new Map(employees!.map((e) => [e.id, e]));
  const onlyId = ONLY ? employees!.find((e) => e.employee_id === ONLY)?.id : undefined;
  if (ONLY && !onlyId) throw new Error(`No employee ${ONLY}`);

  let q = supabase
    .from('time_logs')
    .select('id, employee_id, date, clock_in_time, status')
    .eq('status', 'active')
    .gte('date', START)
    .lte('date', END)
    .order('employee_id')
    .order('date');
  if (onlyId) q = q.eq('employee_id', onlyId);
  const { data: open, error: logErr } = await q;
  if (logErr) throw logErr;

  if (!open || open.length === 0) {
    console.log('No open sessions found. Nothing to do.');
    return;
  }

  const empIds = [...new Set(open.map((l) => l.employee_id))];
  const [{ data: requests, error: reqErr }, { data: attendance, error: attErr }] = await Promise.all([
    supabase
      .from('attendance_change_requests')
      .select('employee_id, request_date, status, request_type')
      .in('employee_id', empIds)
      .gte('request_date', START)
      .lte('request_date', END)
      .in('status', ['pending', 'approved']),
    supabase.from('attendance').select('id, employee_id, date, status').in('employee_id', empIds).gte('date', START).lte('date', END),
  ]);
  if (reqErr) throw reqErr;
  if (attErr) throw attErr;

  const key = (id: number, date: string) => `${id}|${String(date).slice(0, 10)}`;
  const requestFor = new Map((requests ?? []).map((r) => [key(r.employee_id, r.request_date), r]));
  const attendanceFor = new Map((attendance ?? []).map((a) => [key(a.employee_id, a.date), a]));

  let closed = 0;
  let skipped = 0;
  let failed = 0;
  let wouldClose = 0;
  const perEmployee = new Map<string, number>();

  for (const log of open) {
    const emp = byId.get(log.employee_id);
    const who = emp ? `${emp.employee_id} ${emp.name}` : `#${log.employee_id}`;
    perEmployee.set(who, (perEmployee.get(who) ?? 0) + 1);
    const clockIn = parseTs(log.clock_in_time);
    const att = attendanceFor.get(key(log.employee_id, log.date));
    const req = requestFor.get(key(log.employee_id, log.date));
    const line = `${who.padEnd(28)} ${log.date}  in ${ist(clockIn)}  attendance=${att?.status ?? 'none'}`;

    if (req) {
      console.log(`SKIP  ${line}  — has a ${req.status} regularisation request`);
      skipped++;
      continue;
    }

    const plan = plannedClockOut(log.date, clockIn);
    if (plan === null) {
      console.log(`OPEN  ${line}`);
      continue;
    }
    if ('skip' in plan) {
      console.log(`SKIP  ${line}  — ${plan.skip}`);
      skipped++;
      continue;
    }

    const hours = parseFloat(Math.max(0, (plan.at.getTime() - clockIn.getTime()) / 3600000).toFixed(2));
    const attAction = !att ? 'create present' : att.status === 'in_progress' ? 'in_progress → present' : `leave ${att.status}`;
    console.log(`${APPLY ? 'CLOSE' : 'WOULD'} ${line}  → out ${ist(plan.at)} (${hours}h), attendance: ${attAction}`);
    if (!APPLY) {
      wouldClose++;
      continue;
    }

    const note = `Auto-closed by admin clean-up (${MONTH}): clock-out was never recorded; closed at ${
      HOURS !== null ? `clock-in + ${HOURS}h` : `${CLOSE_AT} IST`
    }.`;
    const { error: upErr } = await supabase
      .from('time_logs')
      .update({ clock_out_time: plan.at.toISOString(), total_hours: hours, status: 'completed', notes: note, updated_at: new Date().toISOString() })
      .eq('id', log.id)
      .eq('status', 'active'); // only if still open
    if (upErr) {
      console.error(`   ❌ time_log ${log.id}:`, upErr.message);
      failed++;
      continue;
    }

    if (!att) {
      const { error } = await supabase.from('attendance').insert({ employee_id: log.employee_id, date: log.date, status: 'present', notes: note });
      if (error) console.error(`   ❌ attendance insert:`, error.message);
    } else if (att.status === 'in_progress') {
      const { error } = await supabase
        .from('attendance')
        .update({ status: 'present', notes: note, updated_at: new Date().toISOString() })
        .eq('id', att.id)
        .eq('status', 'in_progress');
      if (error) console.error(`   ❌ attendance update:`, error.message);
      // Mark done so a second open session on the same day doesn't redo it.
      att.status = 'present';
    }
    closed++;
  }

  console.log('\nOpen sessions per employee:');
  for (const [who, n] of perEmployee) console.log(`  ${who.padEnd(28)} ${n}`);
  console.log(
    `\nTotal open: ${open.length}   ${APPLY ? 'closed' : 'would close'}: ${APPLY ? closed : wouldClose}   skipped: ${skipped}${APPLY ? `   failed: ${failed}` : ''}`,
  );
  if (!APPLY && (HOURS !== null || CLOSE_AT !== null)) console.log('Nothing written. Add --apply to make these changes.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
