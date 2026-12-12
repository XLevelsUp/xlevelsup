/**
 * Star Log — every star with who gave it, to whom, why and when; filters,
 * pages and CSV export. Plus the month's ranking with unique givers,
 * finalised Employee of the Month results, and the tie-break star for any
 * finished month tied for 1st.
 *
 * Visible only to the admin login linked to STAR_LOG_VIEWER_EMPLOYEE_ID
 * (config/approvals.config.ts). Other admins, HR and accountants are sent
 * away: who gave each star is the confidential part of this feature (each
 * employee sees the reasons for their own stars, never the giver).
 */

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession, erpPageRedirect } from '@/lib/auth';
import { getLinkedEmployeeId, isStarLogViewer } from '@/lib/erp/approver';
import {
  getLeaderboard,
  getMonthResults,
  getPendingTiebreaks,
  getStarLog,
  getStarLogPeople,
} from '@/lib/erp/stars';
import { formatMonthLabel, istMonthKey } from '@/lib/erp/stars-rules';
import { parsePage, parseStarLogFilters } from '@/lib/erp/star-log-params';
import ERPLayoutWrapper from '@/components/erp/ERPLayoutWrapper';
import StarLogFilters from '@/components/erp/stars/StarLogFilters';
import TiebreakPanel from '@/components/erp/stars/TiebreakPanel';

const PAGE_SIZE = 25;

export default async function StarLogPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; giver?: string; receiver?: string; page?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect('/erp/login');
  const denied = erpPageRedirect(session);
  if (denied) redirect(denied);
  if (!(await isStarLogViewer(session))) redirect('/erp/dashboard');

  const params = await searchParams;
  const filters = parseStarLogFilters(params);
  const page = parsePage(params.page);
  const boardMonth = filters.month ?? istMonthKey();

  const [{ entries, total }, people, board, results, pendingTiebreaks, viewerEmployeeId] = await Promise.all([
    getStarLog(filters, page, PAGE_SIZE),
    getStarLogPeople(),
    getLeaderboard(boardMonth),
    getMonthResults(12),
    getPendingTiebreaks(),
    getLinkedEmployeeId(session),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const query = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged = {
      month: filters.month,
      giver: filters.giverId?.toString(),
      receiver: filters.receiverId?.toString(),
      ...overrides,
    };
    for (const [key, value] of Object.entries(merged)) if (value) next.set(key, value);
    return next.toString();
  };
  const exportQuery = query({ page: undefined });

  return (
    <ERPLayoutWrapper userEmail={session.email} userRole={session.role}>
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full min-w-0 space-y-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold text-white'>⭐ Star Log</h1>
            <p className='text-sm text-gray-400 mt-1'>
              Only you can see this page. Givers are confidential: employees see the reasons for their own stars, never who gave them.
            </p>
          </div>
          <a
            href={`/api/erp/stars/export${exportQuery ? `?${exportQuery}` : ''}`}
            className='px-4 py-2 text-sm rounded-lg bg-gray-800 hover:bg-gray-700 text-white transition-colors'
          >
            ⬇ Export CSV
          </a>
        </div>

        <TiebreakPanel pending={pendingTiebreaks} viewerEmployeeId={viewerEmployeeId} />

        <section className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-4 sm:p-6 space-y-4'>
          <StarLogFilters people={people} />

          <p className='text-xs text-gray-500'>
            {total} star{total === 1 ? '' : 's'}
            {filters.month ? ` in ${formatMonthLabel(filters.month)}` : ''}
          </p>

          {entries.length === 0 ? (
            <p className='text-gray-400 text-sm py-6 text-center'>No stars match these filters.</p>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm min-w-[720px]'>
                <thead>
                  <tr className='text-left text-gray-400 border-b border-gray-800'>
                    <th className='py-2 pr-4 font-medium'>When (IST)</th>
                    <th className='py-2 pr-4 font-medium'>Given by</th>
                    <th className='py-2 pr-4 font-medium'>Given to</th>
                    <th className='py-2 font-medium'>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((star) => (
                    <tr key={star.id} className='border-b border-gray-800/50 align-top'>
                      <td className='py-3 pr-4 whitespace-nowrap text-gray-300'>
                        {new Date(star.createdAt).toLocaleString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className='py-3 pr-4 text-white'>
                        {star.giver.name}
                        <span className='block text-xs text-gray-500'>{star.giver.employeeCode}</span>
                      </td>
                      <td className='py-3 pr-4 text-white'>
                        {star.receiver.name}
                        <span className='block text-xs text-gray-500'>{star.receiver.employeeCode}</span>
                      </td>
                      <td className='py-3 text-gray-300 whitespace-pre-line break-words max-w-md'>{star.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pageCount > 1 && (
            <nav className='flex items-center justify-between text-sm' aria-label='Star Log pages'>
              {page > 1 ? (
                <Link href={`/erp/stars?${query({ page: String(page - 1) })}`} className='text-[var(--cyan)] hover:underline'>
                  ← Newer
                </Link>
              ) : <span />}
              <span className='text-gray-500'>Page {Math.min(page, pageCount)} of {pageCount}</span>
              {page < pageCount ? (
                <Link href={`/erp/stars?${query({ page: String(page + 1) })}`} className='text-[var(--cyan)] hover:underline'>
                  Older →
                </Link>
              ) : <span />}
            </nav>
          )}
        </section>

        <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
          <section className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-4 sm:p-6'>
            <h2 className='text-lg font-bold text-white mb-1'>Ranking · {formatMonthLabel(boardMonth)}</h2>
            <p className='text-xs text-gray-500 mb-4'>Active participants only. A tie for 1st at month end is settled by your tie-break star; unique givers are for reference only.</p>
            {board.length === 0 ? (
              <p className='text-gray-400 text-sm'>No stars this month.</p>
            ) : (
              <table className='w-full text-sm'>
                <thead>
                  <tr className='text-left text-gray-400 border-b border-gray-800'>
                    <th className='py-2 font-medium'>#</th>
                    <th className='py-2 font-medium'>Employee</th>
                    <th className='py-2 font-medium text-right'>Stars</th>
                    <th className='py-2 font-medium text-right'>Unique givers</th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((row) => (
                    <tr key={row.employeeId} className='border-b border-gray-800/50'>
                      <td className='py-2 text-gray-400'>{row.rank}</td>
                      <td className='py-2 text-white'>
                        {row.name} <span className='text-xs text-gray-500'>{row.employeeCode}</span>
                      </td>
                      <td className='py-2 text-right text-yellow-400'>{row.totalStars}</td>
                      <td className='py-2 text-right text-gray-300'>{row.uniqueGivers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className='bg-[#1a1a1a] border border-gray-800 rounded-lg p-4 sm:p-6'>
            <h2 className='text-lg font-bold text-white mb-1'>Employee of the Month</h2>
            <p className='text-xs text-gray-500 mb-4'>
              Finalised automatically shortly after midnight IST on the 1st, unless people are tied for 1st: then it waits for your tie-break star. Results can&apos;t be changed.
            </p>
            {results.length === 0 ? (
              <p className='text-gray-400 text-sm'>No months finalised yet.</p>
            ) : (
              <ul className='divide-y divide-gray-800 text-sm'>
                {results.map((result) => (
                  <li key={result.month} className='flex items-center justify-between py-2 gap-4'>
                    <span className='text-gray-400'>{formatMonthLabel(result.month)}</span>
                    <span className='text-right text-white'>
                      {result.winners.length === 0
                        ? <span className='text-gray-500'>No winner</span>
                        : <>{result.winners.map((w) => w.name).join(' & ')} <span className='text-yellow-400'>· ⭐ {result.winners[0].totalStars}</span>{result.winners.length > 1 && <span className='text-gray-500'> (joint)</span>}</>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </ERPLayoutWrapper>
  );
}
