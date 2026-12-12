/**
 * Leaderboard — this month's ranking (names and totals only), the current
 * Employee of the Month (last month's winner) and past winners. Figures are as
 * of when the page loads.
 *
 * Visible only to the Star Log viewer (STAR_LOG_VIEWER_EMPLOYEE_ID), signed in
 * through their admin login. Employees and every other admin are sent to My
 * stars: a ranking discouraged people with few or no stars, so each employee
 * sees only their own stars and their reasons.
 */

import { redirect } from 'next/navigation';
import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { canViewLeaderboard } from '@/lib/erp/approver';
import { getLeaderboard, getMonthResults, toEmployeeLeaderboard } from '@/lib/erp/stars';
import { formatMonthLabel, istMonthKey, previousMonthKey } from '@/lib/erp/stars-rules';
import { ButtonLink, Card, CardTitle, EmptyState, PageHeader } from '@/components/employee/ui';
import { Icon } from '@/components/employee/icons';

export const metadata = { title: 'Leaderboard' };

const PODIUM = [
  { place: 2, height: 'h-20 sm:h-24', ring: 'from-slate-200 to-slate-400', label: '2nd' },
  { place: 1, height: 'h-28 sm:h-32', ring: 'from-amber-200 to-amber-500', label: '1st' },
  { place: 3, height: 'h-14 sm:h-16', ring: 'from-orange-300 to-orange-600', label: '3rd' },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

/** "A", "A & B", "A, B & C" — every name is shown, however many share a step. */
const joinNames = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;

export default async function LeaderboardPage() {
  const session = await requireFullPortalAccess();
  if (!canViewLeaderboard(session)) redirect('/employee/stars');
  const currentMonth = istMonthKey();
  const lastMonth = previousMonthKey(currentMonth);

  const [adminRows, results] = await Promise.all([getLeaderboard(currentMonth), getMonthResults(12)]);
  const rows = toEmployeeLeaderboard(adminRows);
  const lastMonthResult = results.find((r) => r.month === lastMonth);
  const pastResults = results.filter((r) => r.month !== lastMonth);

  // Podium: the top three distinct star totals, so a tie never leaves a step
  // empty (4, 3, 3, 2 puts the 2-star group on 3rd). The list below keeps
  // competition ranks; only the podium steps by group.
  const podiumTotals = [...new Set(rows.map((r) => r.totalStars))].slice(0, PODIUM.length);
  const atPlace = (place: number) => {
    const total = podiumTotals[place - 1];
    return total === undefined ? [] : rows.filter((r) => r.totalStars === total);
  };

  return (
    <div className='space-y-4 lg:space-y-6'>
      <PageHeader
        eyebrow='Recognition'
        title='Leaderboard'
        subtitle={`Stars received in ${formatMonthLabel(currentMonth)}`}
        actions={
          <ButtonLink href='/employee/stars' icon='star'>
            My stars
          </ButtonLink>
        }
      />

      <section className='relative overflow-hidden rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.12] via-amber-400/[0.04] to-transparent p-5 md:p-6'>
        <span aria-hidden className='pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl' />
        <p className='relative text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-200/80'>
          Employee of the month · {formatMonthLabel(lastMonth)}
        </p>
        {!lastMonthResult ? (
          <p className='relative mt-2 text-white/70'>
            {formatMonthLabel(lastMonth)} hasn&apos;t been finalised yet. The winner is announced shortly after midnight on the 1st, or, if people
            are tied for 1st, once an admin has given one of them the tie-break star.
          </p>
        ) : lastMonthResult.winners.length === 0 ? (
          <p className='relative mt-2 text-white/70'>No stars were given in {formatMonthLabel(lastMonth)}, so there&apos;s no winner.</p>
        ) : (
          <div className='relative mt-3 flex items-center gap-4'>
            <span className='grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-amber-300/15 text-amber-200'>
              <Icon name='trophy' className='h-7 w-7' />
            </span>
            <div>
              <p className='text-2xl font-semibold text-white'>{lastMonthResult.winners.map((w) => w.name).join(' & ')}</p>
              <p className='mt-0.5 text-sm text-white/60'>
                {lastMonthResult.winners[0].totalStars} stars
                {lastMonthResult.winners.length > 1 && ' each · joint winners'}
              </p>
            </div>
          </div>
        )}
      </section>

      <Card>
        <CardTitle icon='trophy'>This month</CardTitle>
        {rows.length === 0 ? (
          <EmptyState icon='star' title='No stars given yet this month'>
            Be the first — the Give a star button is always in reach.
          </EmptyState>
        ) : (
          <>
            {/* Podium */}
            <div className='mb-6 grid grid-cols-3 items-end gap-2 sm:gap-4'>
              {PODIUM.map((p) => {
                const people = atPlace(p.place);
                const first = people[0];
                return (
                  <div key={p.place} className='flex flex-col items-center text-center'>
                    {first ? (
                      <>
                        <span className={`grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br ${p.ring} text-sm font-bold text-black sm:h-14 sm:w-14`}>
                          {initials(first.name)}
                        </span>
                        <p className='mt-2 text-xs font-medium text-white sm:text-sm'>
                          {joinNames(people.map((x) => x.name.split(' ')[0]))}
                        </p>
                        <p className='mb-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-300'>
                          <Icon name='star' className='h-3 w-3' strokeWidth={2.4} />
                          {first.totalStars}
                        </p>
                      </>
                    ) : (
                      <p className='mb-2 text-xs text-white/30'>—</p>
                    )}
                    <div className={`w-full rounded-t-xl border border-b-0 border-white/[0.07] bg-white/[0.04] ${p.height} grid place-items-start justify-center pt-2`}>
                      <span className='text-xs font-semibold text-white/50'>{p.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <ol className='space-y-1.5'>
              {rows.map((row) => {
                const isMe = row.employeeId === session.id;
                return (
                  <li
                    key={row.employeeId}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
                      isMe ? 'border border-[var(--cyan)]/30 bg-[var(--cyan)]/10' : 'bg-white/[0.02]'
                    }`}
                  >
                    <span className='w-7 text-center text-sm font-semibold tabular-nums text-white/45'>{row.rank}</span>
                    <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                      {row.name}
                      {isMe && <span className='ml-2 text-xs text-[var(--cyan)]'>you</span>}
                    </span>
                    <span className='inline-flex items-center gap-1 text-sm font-semibold tabular-nums text-amber-300'>
                      <Icon name='star' className='h-3.5 w-3.5' strokeWidth={2.2} />
                      {row.totalStars}
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        )}
        <p className='mt-4 text-xs text-white/40'>
          Equal totals share a rank. There is one Employee of the Month: if people are tied for 1st when the month ends, an admin gives
          one of them an extra star to decide.
        </p>
      </Card>

      <Card>
        <CardTitle icon='history'>Past winners</CardTitle>
        {pastResults.length === 0 ? (
          <p className='text-sm text-white/45'>No past winners yet.</p>
        ) : (
          <ul className='divide-y divide-white/[0.06]'>
            {pastResults.map((result) => (
              <li key={result.month} className='flex items-center justify-between gap-4 py-3 text-sm'>
                <span className='text-white/50'>{formatMonthLabel(result.month)}</span>
                <span className='text-right'>
                  {result.winners.length === 0 ? (
                    <span className='text-white/35'>No winner</span>
                  ) : (
                    <>
                      {result.winners.map((w) => w.name).join(' & ')}{' '}
                      <span className='text-amber-300'>· {result.winners[0].totalStars}★</span>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
