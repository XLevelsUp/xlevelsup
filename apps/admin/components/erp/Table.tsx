'use client';

import Link from 'next/link';
import { createContext, useContext } from 'react';
import { describeSort, type SortState } from '@/lib/table-sort';

// Lets <Table compact> tighten every <TableCell> inside it without each call
// site having to pass the same padding override to every cell.
const CompactContext = createContext(false);

/**
 * A column header: a plain label, or an object that can make the column
 * sortable (`sortKey`, matching a column given to useTableSort) and align it.
 * Columns without a sortKey (Actions, free text) are never sortable.
 */
export type TableHeader =
  | string
  | {
      label: string;
      sortKey?: string;
      align?: 'left' | 'right' | 'center';
      className?: string;
    };

interface TableProps {
  headers: TableHeader[];
  children: React.ReactNode;
  className?: string;
  /** Tighter cell padding (px-3 py-3 instead of px-5 py-4) for wide tables
   * that would otherwise scroll sideways inside a sidebar-width layout. */
  compact?: boolean;
  /** Current sort, from useTableSort's sortProps. */
  sort?: SortState | null;
  /** Called with a header's sortKey when it is clicked or activated by keyboard. */
  onSort?: (key: string) => void;
  /** The chosen column couldn't be sorted; rows are in their default order. */
  sortFailed?: boolean;
}

const headerLabel = (h: TableHeader) => (typeof h === 'string' ? h : h.label);

export function Table({ headers, children, className = '', compact = false, sort = null, onSort, sortFailed = false }: TableProps) {
  const sortedHeader = sort ? headers.find((h) => typeof h !== 'string' && h.sortKey === sort.key) : undefined;
  return (
    <div className={`overflow-x-auto w-full rounded-lg scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent ${className}`}>
      <SortStatus label={sortedHeader ? headerLabel(sortedHeader) : undefined} sort={sort} sortFailed={sortFailed} />
      <table className='w-full border-collapse text-left'>
        <thead>
          <tr className='border-b border-gray-850 bg-gray-900/40 text-xs uppercase tracking-wider text-gray-400 select-none'>
            {headers.map((header, index) => {
              const h = typeof header === 'string' ? { label: header } : header;
              const padding = compact ? 'px-3 py-3' : 'px-5 py-4';
              return (
                <SortableHeaderCell
                  key={index}
                  label={h.label}
                  sortKey={'sortKey' in h ? h.sortKey : undefined}
                  sort={sort}
                  onSort={onSort}
                  align={'align' in h ? h.align : undefined}
                  className={`${padding} font-semibold text-gray-300 ${'className' in h && h.className ? h.className : ''}`}
                />
              );
            })}
          </tr>
        </thead>
        <CompactContext.Provider value={compact}>
          <tbody className="divide-y divide-gray-850/50 bg-[#0c0c0e]/20">{children}</tbody>
        </CompactContext.Provider>
      </table>
    </div>
  );
}

/**
 * Shows a notice when the chosen column couldn't be sorted, and announces
 * sort changes to screen readers. <Table> renders it; hand-built tables that
 * use SortableHeaderCell put it just above their <table>.
 */
export function SortStatus({ label, sort, sortFailed = false }: { label?: string; sort: SortState | null; sortFailed?: boolean }) {
  return (
    <>
      {sortFailed && label && (
        <p role='status' className='mb-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-300'>
          Couldn&apos;t sort by {label}. Showing the default order.
        </p>
      )}
      <span className='sr-only' aria-live='polite'>
        {sort && label && !sortFailed ? describeSort(label, sort.direction) : ''}
      </span>
    </>
  );
}

/** Up/down arrows; the active direction is lit, both are faint when unsorted. */
export function SortIndicator({ direction }: { direction: 'asc' | 'desc' | null }) {
  return (
    <svg viewBox='0 0 10 14' className='h-3 w-2.5 shrink-0' aria-hidden='true'>
      <path d='M5 1 9 5.5H1z' className={direction === 'asc' ? 'fill-[var(--cyan)]' : 'fill-current opacity-30 group-hover:opacity-60'} />
      <path d='M5 13 1 8.5h8z' className={direction === 'desc' ? 'fill-[var(--cyan)]' : 'fill-current opacity-30 group-hover:opacity-60'} />
    </svg>
  );
}

const justify = { left: 'justify-start', right: 'justify-end', center: 'justify-center' } as const;
const textAlign = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

function ariaSort(active: SortState | null | undefined, key: string | undefined) {
  if (!key) return undefined;
  if (!active || active.key !== key) return 'none' as const;
  return active.direction === 'asc' ? ('ascending' as const) : ('descending' as const);
}

/**
 * A <th> that sorts on click / Enter / Space when it has a sortKey and an
 * onSort; otherwise a plain header. Exported for hand-built tables that don't
 * use <Table>.
 */
export function SortableHeaderCell({
  label,
  sortKey,
  sort,
  onSort,
  srLabel,
  align = 'left',
  className = '',
}: {
  label: string;
  sortKey?: string;
  sort?: SortState | null;
  onSort?: (key: string) => void;
  /** Spoken name when the visible label is a symbol, e.g. "Rank" for "#". */
  srLabel?: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
}) {
  const sortable = !!sortKey && !!onSort && label.trim() !== '';
  const active = sortable && sort?.key === sortKey ? sort!.direction : null;
  return (
    <th scope='col' aria-sort={sortable ? ariaSort(sort, sortKey) : undefined} className={`${textAlign[align]} ${className}`}>
      {sortable ? (
        <button
          type='button'
          onClick={() => onSort!(sortKey!)}
          title={`Sort by ${srLabel ?? label}`}
          aria-label={srLabel}
          className={`group -mx-1 inline-flex items-center gap-1.5 rounded px-1 py-0.5 [text-transform:inherit] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cyan)] ${justify[align]} ${active ? 'text-white' : ''}`}
        >
          {label}
          <SortIndicator direction={active} />
        </button>
      ) : (
        label
      )}
    </th>
  );
}

/**
 * Header for a server-sorted (paginated) table: a link that sets ?sort= &dir=
 * and drops the page number, so the new order starts at page 1.
 */
export function SortLinkHeaderCell({
  label,
  sortKey,
  sort,
  hrefFor,
  firstDirection = 'asc',
  align = 'left',
  className = '',
}: {
  label: string;
  sortKey: string;
  sort: SortState | null;
  /** Builds the URL for a given sort (null = default order). */
  hrefFor: Record<'asc' | 'desc' | 'none', string>;
  firstDirection?: 'asc' | 'desc';
  align?: 'left' | 'right' | 'center';
  className?: string;
}) {
  const active = sort?.key === sortKey ? sort.direction : null;
  const next = active === null ? firstDirection : active === firstDirection ? (firstDirection === 'asc' ? 'desc' : 'asc') : 'none';
  return (
    <th scope='col' aria-sort={ariaSort(sort, sortKey)} className={`${textAlign[align]} ${className}`}>
      <Link
        href={hrefFor[next]}
        scroll={false}
        title={`Sort by ${label}`}
        className={`group -mx-1 inline-flex items-center gap-1.5 rounded px-1 py-0.5 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cyan)] ${justify[align]} ${active ? 'text-white' : ''}`}
      >
        {label}
        <SortIndicator direction={active} />
      </Link>
    </th>
  );
}

interface TableRowProps {
  children: React.ReactNode;
  onClick?: () => void;
  onDoubleClick?: () => void;
  className?: string;
}

export function TableRow({ children, onClick, onDoubleClick, className = '' }: TableRowProps) {
  return (
    <tr
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={`hover:bg-gray-850/30 transition-all duration-200 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </tr>
  );
}

interface TableCellProps {
  children: React.ReactNode;
  className?: string;
}

export function TableCell({ children, className = '' }: TableCellProps) {
  const compact = useContext(CompactContext);
  return (
    <td className={`${compact ? 'px-3 py-3' : 'px-5 py-4'} text-sm text-gray-400 ${className}`}>
      {children}
    </td>
  );
}

/**
 * "Sort by" dropdown for card lists shown instead of the table on narrow
 * screens, where there are no headers to click. Shares the table's sort.
 */
export function SortSelect({
  columns,
  sort,
  onChange,
  className = '',
}: {
  columns: { key: string; label: string }[];
  sort: SortState | null;
  onChange: (sort: SortState | null) => void;
  className?: string;
}) {
  const value = sort ? `${sort.key}:${sort.direction}` : '';
  return (
    <label className={`flex items-center gap-2 text-xs text-gray-400 ${className}`}>
      Sort by
      <select
        value={value}
        onChange={(e) => {
          const [key, direction] = e.target.value.split(':');
          onChange(key ? { key, direction: direction === 'desc' ? 'desc' : 'asc' } : null);
        }}
        className='min-w-0 flex-1 rounded-lg border border-gray-800 bg-[#0c0c0e] px-2 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--cyan)]'
      >
        <option value=''>Default order</option>
        {columns.flatMap((c) => [
          <option key={`${c.key}:asc`} value={`${c.key}:asc`}>
            {c.label} (ascending)
          </option>,
          <option key={`${c.key}:desc`} value={`${c.key}:desc`}>
            {c.label} (descending)
          </option>,
        ])}
      </select>
    </label>
  );
}
