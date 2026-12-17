/**
 * GET /api/erp/stars/export?month=YYYY-MM&giver=<id>&receiver=<id>&sort=when|giver|receiver&dir=asc|desc
 *
 * The Star Log as CSV — only for the admin login linked to
 * STAR_LOG_VIEWER_EMPLOYEE_ID. It contains givers and reasons, so it checks
 * that itself: this path is outside middleware.ts's /erp matcher, so this
 * check is its only gate.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { isStarLogViewer } from '@/lib/erp/approver';
import { getStarLogForExport } from '@/lib/erp/stars';
import { toCsv } from '@/lib/erp/stars-rules';
import { parseStarLogFilters, parseStarLogSort } from '@/lib/erp/star-log-params';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  let allowed: boolean;
  try {
    allowed = await isStarLogViewer(session);
  } catch {
    return NextResponse.json({ error: 'Could not check access' }, { status: 500 });
  }
  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const filters = parseStarLogFilters({
    month: sp.get('month'),
    giver: sp.get('giver'),
    receiver: sp.get('receiver'),
  });

  try {
    // Same order as the Star Log page the export was started from.
    const entries = await getStarLogForExport(filters, parseStarLogSort({ sort: sp.get('sort'), dir: sp.get('dir') }));
    const csv = toCsv([
      ['Date (IST)', 'Time (IST)', 'Given by', 'Giver ID', 'Given to', 'Receiver ID', 'Reason'],
      ...entries.map((star) => {
        const created = new Date(star.createdAt);
        return [
          star.starDate,
          created.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }),
          star.giver.name,
          star.giver.employeeCode,
          star.receiver.name,
          star.receiver.employeeCode,
          star.reason,
        ];
      }),
    ]);

    const name = `star-log${filters.month ? `-${filters.month}` : ''}.csv`;
    // The BOM makes Excel read the file as UTF-8, so names and reasons with
    // non-ASCII characters open correctly.
    return new NextResponse(`﻿${csv}`, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${name}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Star log export failed:', (error as { code?: string })?.code ?? 'unknown');
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
