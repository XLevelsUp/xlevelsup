import { describe, expect, it } from 'vitest';
import { compareSortValues, dateSortValue, nextSort, parseSortParams, sortRows } from './table-sort';

const by = <T,>(rows: T[], f: (r: T) => Parameters<typeof compareSortValues>[0], dir: 'asc' | 'desc') => sortRows(rows, f, dir);

describe('compareSortValues / sortRows', () => {
  it('sorts numbers numerically, both ways', () => {
    expect(by([10, 2, 33, 4], (n) => n, 'asc')).toEqual([2, 4, 10, 33]);
    expect(by([10, 2, 33, 4], (n) => n, 'desc')).toEqual([33, 10, 4, 2]);
  });

  it('sorts text naturally and case-insensitively', () => {
    expect(by(['INV-10', 'inv-9', 'INV-100', 'Inv-1'], (s) => s, 'asc')).toEqual(['Inv-1', 'inv-9', 'INV-10', 'INV-100']);
    expect(by(['banana', 'Apple', 'cherry'], (s) => s, 'asc')).toEqual(['Apple', 'banana', 'cherry']);
  });

  it('puts empty values last in both directions', () => {
    const rows = [3, null, 1, undefined, NaN, 2];
    expect(by(rows, (n) => n, 'asc').slice(0, 3)).toEqual([1, 2, 3]);
    expect(by(rows, (n) => n, 'desc').slice(0, 3)).toEqual([3, 2, 1]);
    expect(by(['b', '', '  ', 'a', null], (s) => s, 'desc').slice(0, 2)).toEqual(['b', 'a']);
  });

  it('sorts dates by time and treats invalid dates as empty', () => {
    const rows = ['2026-11-03', 'not a date', '2026-01-15', '2026-12-01T10:00:00Z'];
    expect(by(rows, dateSortValue, 'asc')).toEqual(['2026-01-15', '2026-11-03', '2026-12-01T10:00:00Z', 'not a date']);
    expect(by(rows, dateSortValue, 'desc')).toEqual(['2026-12-01T10:00:00Z', '2026-11-03', '2026-01-15', 'not a date']);
  });

  it('sorts booleans false before true', () => {
    expect(by([true, false, true], (b) => b, 'asc')).toEqual([false, true, true]);
  });

  it('keeps ties in their original order (stable) and does not mutate', () => {
    const rows = [
      { s: 'b', id: 1 },
      { s: 'a', id: 2 },
      { s: 'b', id: 3 },
      { s: 'a', id: 4 },
    ];
    const copy = [...rows];
    expect(sortRows(rows, (r) => r.s, 'asc').map((r) => r.id)).toEqual([2, 4, 1, 3]);
    expect(sortRows(rows, (r) => r.s, 'desc').map((r) => r.id)).toEqual([1, 3, 2, 4]);
    expect(rows).toEqual(copy);
  });

  it('puts numbers before text when a column mixes them', () => {
    expect(by(['x', 5, 'a', 1], (v) => v, 'asc')).toEqual([1, 5, 'a', 'x']);
  });
});

describe('nextSort', () => {
  it('cycles first direction → other → off', () => {
    const a = nextSort(null, 'date');
    expect(a).toEqual({ key: 'date', direction: 'asc' });
    const b = nextSort(a, 'date');
    expect(b).toEqual({ key: 'date', direction: 'desc' });
    expect(nextSort(b, 'date')).toBeNull();
  });

  it('honours a descending-first column', () => {
    const a = nextSort(null, 'amount', 'desc');
    expect(a).toEqual({ key: 'amount', direction: 'desc' });
    expect(nextSort(a, 'amount', 'desc')).toEqual({ key: 'amount', direction: 'asc' });
  });

  it('starts fresh when switching column', () => {
    expect(nextSort({ key: 'a', direction: 'desc' }, 'b')).toEqual({ key: 'b', direction: 'asc' });
  });
});

describe('parseSortParams', () => {
  it('keeps only allowed keys and defaults to descending', () => {
    expect(parseSortParams('created_at', 'asc', ['created_at'])).toEqual({ key: 'created_at', direction: 'asc' });
    expect(parseSortParams('created_at', 'weird', ['created_at'])).toEqual({ key: 'created_at', direction: 'desc' });
    expect(parseSortParams('drop table', 'asc', ['created_at'])).toBeNull();
    expect(parseSortParams(undefined, 'asc', ['created_at'])).toBeNull();
  });
});
