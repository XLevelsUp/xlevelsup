/**
 * Leaderboard — this month's ranking (names and totals only), the current
 * Employee of the Month (last month's winner) and past winners. Figures are as
 * of when the page loads.
 */

import Link from 'next/link';
import { requireFullPortalAccess } from '@/lib/erp/employee-portal-auth';
import { getLeaderboard, getMonthResults, toEmployeeLeaderboard } from '@/lib/erp/stars';
import { formatMonthLabel, istMonthKey, previousMonthKey } from '@/lib/erp/stars-rules';

export default async function LeaderboardPage() {
  const session = await requireFullPortalAccess();
  const currentMonth = istMonthKey();
  const lastMonth = previousMonthKey(currentMonth);

  const [adminRows, results] = await Promise.all([getLeaderboard(currentMonth), getMonthResults(12)]);
  const rows = toEmployeeLeaderboard(adminRows);
  const lastMonthResult = results.find((r) => r.month === lastMonth);
  const pastResults = results.filter((r) => r.month !== lastMonth);

  return (
    <div className='min-h-screen bg-gradient-to-br from-[#0a0a0a] to-[#1a1a1a] text-white'>
      <div className='border-b border-gray-800 bg-[#0a0a0a]/50 backdrop-blur-sm'>
        <div className='max-w-5xl mx-auto px-4 py-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold bg-gradient-to-r from-[var(--cyan)] to-[var(--purple)] bg-clip-text text-transparent'>
              Leaderboard
            </h1>
            <p className='text-sm text-gray-400 mt-1'>Stars received in {formatMonthLabel(currentMonth)}</p>
          </div>
          <Link
            href='/employee/stars'
            className='px-4 py-2 text-sm bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors'
          >
            ⭐ My Stars
          </Link>
        </div>
      </div>

      <main className='max-w-5xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6'>
        <section className='border border-yellow-500/30 bg-yellow-500/10 rounded-lg p-6'>
          <p className='text-xs uppercase tracking-wider text-yellow-400/80 mb-2'>
            Employee of the Month · {formatMonthLabel(lastMonth)}
          </p>
          {!lastMonthResult ? (
            <p className='text-gray-300'>
              {formatMonthLabel(lastMonth)} hasn&apos;t been finalised yet. The winner is announced shortly after midnight on the 1st.
            </p>
          ) : lastMonthResult.winners.length === 0 ? (
            <p className='text-gray-300'>No stars were given in {formatMonthLabel(lastMonth)}, so there&apos;s no winner.</p>
          ) : (
            <div>
              <p className='text-2xl font-bold text-white'>
                🏆 {lastMonthResult.winners.map((w) => w.name).join(' & ')}
              </p>
              <p className='text-sm text-gray-300 mt-1'>
                {lastMonthResult.winners[0].totalStars} stars
                {lastMonthResult.winners.length > 1 && ' each · joint winners'}
              </p>
            </div>
          )}
        </section>

        <section className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-6'>
          <h2 className='text-xl font-bold mb-4'>This month</h2>
          {rows.length === 0 ? (
            <p className='text-gray-400 text-sm'>No stars given yet this month.</p>
          ) : (
            <ol className='space-y-2'>
              {rows.map((row) => {
                const isMe = row.employeeId === session.id;
                return (
                  <li
                    key={row.employeeId}
                    className={`flex items-center gap-4 rounded-lg px-4 py-3 ${
                      isMe ? 'bg-[var(--cyan)]/10 border border-[var(--cyan)]/30' : 'bg-gray-900/40'
                    }`}
                  >
                    <span className='w-8 text-center font-bold text-gray-400'>
                      {row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : row.rank}
                    </span>
                    <span className='flex-1 font-medium'>
                      {row.name}
                      {isMe && <span className='ml-2 text-xs text-[var(--cyan)]'>(you)</span>}
                    </span>
                    <span className='font-semibold text-yellow-400'>⭐ {row.totalStars}</span>
                  </li>
                );
              })}
            </ol>
          )}
          <p className='text-xs text-gray-500 mt-4'>
            Equal totals share a rank. The month&apos;s winner is decided by stars, then by how many different people gave them.
          </p>
        </section>

        <section className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-6'>
          <h2 className='text-xl font-bold mb-4'>Past winners</h2>
          {pastResults.length === 0 ? (
            <p className='text-gray-400 text-sm'>No past winners yet.</p>
          ) : (
            <ul className='divide-y divide-gray-800'>
              {pastResults.map((result) => (
                <li key={result.month} className='flex items-center justify-between py-3 gap-4'>
                  <span className='text-gray-400'>{formatMonthLabel(result.month)}</span>
                  <span className='text-right'>
                    {result.winners.length === 0
                      ? <span className='text-gray-500'>No winner</span>
                      : <>🏆 {result.winners.map((w) => w.name).join(' & ')} <span className='text-yellow-400'>· ⭐ {result.winners[0].totalStars}</span></>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
