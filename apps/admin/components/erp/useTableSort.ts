'use client';

/**
 * Client-side column sorting for an ERP table. Give it the rows the table is
 * about to show (already filtered/searched) and, per sortable column, how to
 * read the raw value; it hands back the rows in sorted order plus the props
 * the sortable headers in <Table> need.
 *
 *   const { rows, sortProps } = useTableSort(filteredOrders, {
 *     invoice: (o) => o.invoice_number,
 *     date: { value: (o) => dateSortValue(o.created_at), firstDirection: 'desc' },
 *     amount: { value: (o) => o.total_amount, firstDirection: 'desc' },
 *   });
 *   <Table {...sortProps} headers={[{ label: 'Invoice #', sortKey: 'invoice' }, ...]}>
 *     {rows.map(...)}
 *
 * Clicking a header cycles first direction → the other → off (the data's own
 * order). Values come from the data, not the formatted cell text, so ₹1,200
 * sorts as 1200 and "12 Nov 2026" as a date. If sorting throws (bad data in a
 * column), the table keeps the unsorted order and shows a notice instead of
 * breaking the page.
 */
import { useEffect, useState } from 'react';
import {
  nextSort,
  sortRows,
  type SortDirection,
  type SortState,
  type SortValue,
} from '@/lib/table-sort';

export type SortColumn<T> =
  | ((row: T) => SortValue)
  | { value: (row: T) => SortValue; firstDirection?: SortDirection };

export interface TableSortProps {
  sort: SortState | null;
  onSort: (key: string) => void;
  /** True when the chosen column could not be sorted (rows are unsorted). */
  sortFailed: boolean;
}

export function useTableSort<T>(
  rows: readonly T[],
  columns: Record<string, SortColumn<T>>,
  options: { initial?: SortState | null } = {},
): { rows: T[]; sort: SortState | null; setSort: (s: SortState | null) => void; sortProps: TableSortProps } {
  const [sort, setSort] = useState<SortState | null>(options.initial ?? null);

  const column = sort ? columns[sort.key] : undefined;
  let sorted: T[] = rows as T[];
  let sortError: string | null = null;
  if (sort && column) {
    const read = typeof column === 'function' ? column : column.value;
    try {
      sorted = sortRows(rows, read, sort.direction);
    } catch (error) {
      sorted = rows as T[];
      sortError = error instanceof Error ? error.message : String(error);
    }
  }

  useEffect(() => {
    if (sortError) console.error(`Table sort by "${sort?.key}" failed:`, sortError);
  }, [sortError, sort?.key]);

  const onSort = (key: string) => {
    const col = columns[key];
    if (!col) return;
    const first = typeof col === 'function' ? 'asc' : (col.firstDirection ?? 'asc');
    setSort((current) => nextSort(current, key, first));
  };

  return {
    rows: sorted,
    sort: sort && column ? sort : null,
    setSort,
    sortProps: { sort: sort && column ? sort : null, onSort, sortFailed: sortError !== null },
  };
}
