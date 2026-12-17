/**
 * Column sorting rules shared by every ERP data table (see
 * components/erp/useTableSort.ts and the sortable headers in
 * components/erp/Table.tsx). Pure, so it is unit-tested on its own.
 *
 * - Empty values (null, undefined, '', whitespace, NaN, invalid dates) always
 *   go last, in both directions, so a descending sort never opens on blanks.
 * - Numbers compare as numbers, dates as dates, booleans false < true.
 * - Text compares case- and accent-insensitively with numeric awareness, so
 *   "INV-9" sorts before "INV-10".
 * - Ties keep their original order (stable), so sorting by Status leaves each
 *   status group in the order the data arrived (usually newest first).
 */

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  key: string;
  direction: SortDirection;
}

/** What a column hands the sorter: the raw value, never the formatted text. */
export type SortValue = string | number | boolean | Date | null | undefined;

const collator = new Intl.Collator('en-IN', { numeric: true, sensitivity: 'base' });

type Normalised = { kind: 0; v: number } | { kind: 1; v: string } | null;

function normalise(value: SortValue): Normalised {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? { kind: 0, v: value } : null;
  if (typeof value === 'boolean') return { kind: 0, v: value ? 1 : 0 };
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isNaN(t) ? null : { kind: 0, v: t };
  }
  const s = value.trim();
  return s === '' ? null : { kind: 1, v: s };
}

/**
 * Compare two values for `direction`. Empty values sort last whatever the
 * direction. Numbers sort before text if a column mixes them.
 */
export function compareSortValues(a: SortValue, b: SortValue, direction: SortDirection): number {
  const x = normalise(a);
  const y = normalise(b);
  if (x === null && y === null) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  let result: number;
  if (x.kind !== y.kind) result = x.kind - y.kind;
  else if (x.kind === 0) result = x.v - (y.v as number);
  else result = collator.compare(x.v, y.v as string);
  return direction === 'asc' ? result : -result;
}

/** A sorted copy of `rows` (the input is not mutated). Stable. */
export function sortRows<T>(rows: readonly T[], value: (row: T) => SortValue, direction: SortDirection): T[] {
  // Read each value once rather than on every comparison.
  const keyed = rows.map((row, index) => ({ row, index, key: value(row) }));
  keyed.sort((a, b) => compareSortValues(a.key, b.key, direction) || a.index - b.index);
  return keyed.map((k) => k.row);
}

/**
 * The next sort after clicking `key`: a new column starts in its first
 * direction, the same column flips, and a second flip clears the sort
 * (back to the data's own order).
 */
export function nextSort(current: SortState | null, key: string, firstDirection: SortDirection = 'asc'): SortState | null {
  if (!current || current.key !== key) return { key, direction: firstDirection };
  if (current.direction === firstDirection) return { key, direction: firstDirection === 'asc' ? 'desc' : 'asc' };
  return null;
}

/** YYYY-MM-DD or ISO timestamp → a sortable Date; anything unparseable → null. */
export function dateSortValue(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Parse a sort coming from a URL (`?sort=key&dir=asc`), keeping only allowed keys. */
export function parseSortParams(
  sort: string | undefined,
  dir: string | undefined,
  allowed: readonly string[],
): SortState | null {
  if (!sort || !allowed.includes(sort)) return null;
  return { key: sort, direction: dir === 'asc' ? 'asc' : 'desc' };
}

export function describeSort(label: string, direction: SortDirection): string {
  return `Sorted by ${label}, ${direction === 'asc' ? 'ascending' : 'descending'}`;
}
