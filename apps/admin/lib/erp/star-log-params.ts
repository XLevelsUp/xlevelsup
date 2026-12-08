/**
 * Reads Star Log filters from URL search params. Shared by the admin page and
 * the CSV export so both apply exactly the same filters.
 */

import { isMonthKey } from '@/lib/erp/stars-rules';
import type { StarLogFilters } from '@/lib/erp/stars';

function positiveInt(value: string | null | undefined): number | undefined {
  if (!value || !/^\d{1,9}$/.test(value)) return undefined;
  const n = Number(value);
  return n > 0 ? n : undefined;
}

export function parseStarLogFilters(params: {
  month?: string | null;
  giver?: string | null;
  receiver?: string | null;
}): StarLogFilters {
  return {
    month: isMonthKey(params.month) ? params.month : undefined,
    giverId: positiveInt(params.giver),
    receiverId: positiveInt(params.receiver),
  };
}

export function parsePage(value: string | null | undefined): number {
  return positiveInt(value) ?? 1;
}
