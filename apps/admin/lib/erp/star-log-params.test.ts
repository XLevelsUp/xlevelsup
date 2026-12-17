import { describe, expect, it } from 'vitest';
import { parseStarLogSort } from './star-log-params';
import { DEFAULT_STAR_LOG_SORT } from './stars-rules';

describe('parseStarLogSort', () => {
  it('defaults to newest first', () => {
    expect(parseStarLogSort({})).toEqual(DEFAULT_STAR_LOG_SORT);
    expect(parseStarLogSort({ sort: null, dir: null })).toEqual({ key: 'when', direction: 'desc' });
  });

  it('reads an allowed column and direction', () => {
    expect(parseStarLogSort({ sort: 'giver', dir: 'asc' })).toEqual({ key: 'giver', direction: 'asc' });
    expect(parseStarLogSort({ sort: 'receiver', dir: 'desc' })).toEqual({ key: 'receiver', direction: 'desc' });
    expect(parseStarLogSort({ sort: 'when', dir: 'asc' })).toEqual({ key: 'when', direction: 'asc' });
  });

  it('ignores columns that are not sortable', () => {
    // Reason is free text; anything else could reach the query builder.
    expect(parseStarLogSort({ sort: 'reason', dir: 'asc' })).toEqual(DEFAULT_STAR_LOG_SORT);
    expect(parseStarLogSort({ sort: 'created_at;drop', dir: 'asc' })).toEqual(DEFAULT_STAR_LOG_SORT);
  });

  it('treats an unknown direction as descending', () => {
    expect(parseStarLogSort({ sort: 'giver', dir: 'sideways' })).toEqual({ key: 'giver', direction: 'desc' });
  });
});
