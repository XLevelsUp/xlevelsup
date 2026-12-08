/**
 * My Stars — stars left to give today, and stars received: totals and a count
 * per date. Never who gave them or why (see lib/erp/stars.ts). Figures are as
 * of when the page loads.
 */

import Link from 'next/link';
import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getStarAllowance, getStarsReceived } from '@/lib/erp/stars';
import { formatMonthLabel, istMonthKey } from '@/lib/erp/stars-rules';
import { formatDisplayDate } from '@/lib/erp/utils';
import GiveStarButton from '@/components/erp/stars/GiveStarButton';

export default async function MyStarsPage() {
  const session = await requireFullPortalAccess();
  const [allowance, received] = await Promise.all([
    getStarAllowance(session.id),
    getStarsReceived(session.id),
  ]);

  return (
    <div className='min-h-screen bg-gradient-to-br from-[#0a0a0a] to-[#1a1a1a] text-white'>
      <div className='border-b border-gray-800 bg-[#0a0a0a]/50 backdrop-blur-sm'>
        <div className='max-w-5xl mx-auto px-4 py-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold bg-gradient-to-r from-[var(--cyan)] to-[var(--purple)] bg-clip-text text-transparent'>
              My Stars
            </h1>
            <p className='text-sm text-gray-400 mt-1'>Recognition from your colleagues</p>
          </div>
          <Link
            href='/employee/dashboard'
            className='px-4 py-2 text-sm bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors'
          >
            ← Back to Dashboard
          </Link>
        </div>
      </div>

      <main className='max-w-5xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6'>
        <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
          <div className='border border-yellow-500/30 bg-yellow-500/10 rounded-lg p-6'>
            <p className='text-4xl font-bold text-yellow-400'>
              {allowance.remaining}
              <span className='text-lg text-gray-400 font-normal'> / {allowance.allowance}</span>
            </p>
            <p className='text-sm text-gray-300 mt-2'>Stars left to give today</p>
          </div>
          <div className='border border-[var(--cyan)]/30 bg-[var(--cyan)]/10 rounded-lg p-6'>
            <p className='text-4xl font-bold text-[var(--cyan)]'>{received.thisMonth}</p>
            <p className='text-sm text-gray-300 mt-2'>Received in {formatMonthLabel(istMonthKey())}</p>
          </div>
          <div className='border border-purple-500/30 bg-purple-500/10 rounded-lg p-6'>
            <p className='text-4xl font-bold text-purple-400'>{received.total}</p>
            <p className='text-sm text-gray-300 mt-2'>Received in total</p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-3'>
          {allowance.remaining > 0 && <GiveStarButton />}
          <Link
            href='/employee/leaderboard'
            className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 transition-colors'
          >
            🏆 Leaderboard
          </Link>
        </div>

        <section className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-6'>
          <h2 className='text-xl font-bold mb-1'>Stars received</h2>
          <p className='text-xs text-gray-500 mb-4'>Stars are anonymous: you see when, not who or why.</p>
          {received.byDate.length === 0 ? (
            <p className='text-gray-400 text-sm'>No stars yet. They&apos;ll show up here.</p>
          ) : (
            <table className='w-full text-sm'>
              <thead>
                <tr className='text-left text-gray-400 border-b border-gray-800'>
                  <th className='py-2 font-medium'>Date</th>
                  <th className='py-2 font-medium text-right'>Stars</th>
                </tr>
              </thead>
              <tbody>
                {received.byDate.map((day) => (
                  <tr key={day.date} className='border-b border-gray-800/50'>
                    <td className='py-2'>{formatDisplayDate(day.date)}</td>
                    <td className='py-2 text-right text-yellow-400'>
                      {'⭐'.repeat(Math.min(day.stars, 5))}
                      {day.stars > 5 && <span className='ml-1 text-gray-300'>×{day.stars}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}
