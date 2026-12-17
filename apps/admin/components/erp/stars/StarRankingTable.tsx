'use client';

/**
 * The Star Log page's monthly ranking, sortable by rank, name, stars or
 * unique givers. It starts in rank order; ties share a rank.
 */

import type { AdminLeaderboardRow } from '@/lib/erp/stars';
import { SortableHeaderCell, SortStatus } from '@/components/erp/Table';
import { useTableSort } from '@/components/erp/useTableSort';

const HEADERS = [
  { label: '#', sortKey: 'rank', align: 'left', srLabel: 'Rank' },
  { label: 'Employee', sortKey: 'employee', align: 'left' },
  { label: 'Stars', sortKey: 'stars', align: 'right' },
  { label: 'Unique givers', sortKey: 'givers', align: 'right' },
] as const;

export default function StarRankingTable({ rows }: { rows: AdminLeaderboardRow[] }) {
  const { rows: sorted, sortProps } = useTableSort(rows, {
    rank: (r) => r.rank,
    employee: (r) => r.name,
    stars: { value: (r) => r.totalStars, firstDirection: 'desc' },
    givers: { value: (r) => r.uniqueGivers, firstDirection: 'desc' },
  });
  const active = HEADERS.find((h) => h.sortKey === sortProps.sort?.key);
  const sortedLabel = active && 'srLabel' in active ? active.srLabel : active?.label;

  return (
    <>
      <SortStatus label={sortedLabel} sort={sortProps.sort} sortFailed={sortProps.sortFailed} />
      <table className='w-full text-sm'>
        <thead>
          <tr className='text-left text-gray-400 border-b border-gray-800 select-none'>
            {HEADERS.map((h) => (
              <SortableHeaderCell
                key={h.sortKey}
                label={h.label}
                sortKey={h.sortKey}
                sort={sortProps.sort}
                onSort={sortProps.onSort}
                srLabel={'srLabel' in h ? h.srLabel : undefined}
                align={h.align}
                className='py-2 font-medium'
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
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
    </>
  );
}
