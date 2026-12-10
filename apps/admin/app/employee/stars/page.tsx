/**
 * My Stars — stars left to give today, and stars received: totals and a count
 * per date. Never who gave them or why (see lib/erp/stars.ts). Figures are as
 * of when the page loads.
 */

import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getStarAllowance, getStarsReceived } from '@/lib/erp/stars';
import { formatMonthLabel, istMonthKey } from '@/lib/erp/stars-rules';
import { formatDisplayDate } from '@/lib/erp/utils';
import GiveStarButton from '@/components/erp/stars/GiveStarButton';
import StarCelebration from '@/components/employee/StarCelebration';
import { ButtonLink, Card, CardTitle, EmptyState, PageHeader, ProgressRing, StatTile } from '@/components/employee/ui';
import { Icon } from '@/components/employee/icons';

export const metadata = { title: 'My stars' };

export default async function MyStarsPage() {
  const session = await requireFullPortalAccess();
  const [allowance, received] = await Promise.all([getStarAllowance(session.id), getStarsReceived(session.id)]);
  const busiest = Math.max(1, ...received.byDate.map((d) => d.stars));

  return (
    <div className='space-y-4 lg:space-y-6'>
      <PageHeader
        eyebrow='Recognition'
        title='My stars'
        subtitle='Stars are anonymous: you see when, not who or why'
        actions={
          <>
            {allowance.remaining > 0 && <GiveStarButton />}
            <ButtonLink href='/employee/leaderboard' icon='trophy'>
              Leaderboard
            </ButtonLink>
          </>
        }
      />

      <StarCelebration total={received.total} />

      <div className='grid grid-cols-2 gap-4 md:grid-cols-3'>
        <div className='col-span-2 flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-[#111118] p-4 md:col-span-1 md:p-5'>
          <ProgressRing value={allowance.remaining} max={allowance.allowance} size={64} stroke={6} color='#fbbf24'>
            <span className='text-lg font-semibold tabular-nums'>{allowance.remaining}</span>
          </ProgressRing>
          <div>
            <p className='text-sm font-medium text-white'>Left to give today</p>
            <p className='text-xs text-white/45'>
              {allowance.remaining} of {allowance.allowance} · resets at midnight
            </p>
          </div>
        </div>
        <StatTile label={`Received in ${formatMonthLabel(istMonthKey())}`} value={received.thisMonth} tone='amber' />
        <StatTile label='Received in total' value={received.total} tone='violet' />
      </div>

      <Card>
        <CardTitle icon='history'>Stars received</CardTitle>
        {received.byDate.length === 0 ? (
          <EmptyState icon='star' title='No stars yet'>
            When a teammate gives you a star it shows up here.
          </EmptyState>
        ) : (
          <ul className='space-y-2'>
            {received.byDate.map((day) => (
              <li key={day.date} className='flex items-center gap-3'>
                <span className='w-28 shrink-0 text-sm text-white/60'>{formatDisplayDate(day.date)}</span>
                <span className='h-2 flex-1 overflow-hidden rounded-full bg-white/[0.05]'>
                  <span
                    className='block h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-200'
                    style={{ width: `${(day.stars / busiest) * 100}%` }}
                  />
                </span>
                <span className='inline-flex w-12 items-center justify-end gap-1 text-sm font-semibold tabular-nums text-amber-300'>
                  <Icon name='star' className='h-3.5 w-3.5' strokeWidth={2.2} />
                  {day.stars}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
