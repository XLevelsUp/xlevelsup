/**
 * GET /api/public/blog: every live article as a card, plus the categories
 * that have live articles. For xlevelsup.com/blog and its sitemap.
 *
 * Public and read-only, like /api/public/team: it returns only what the blog
 * page shows anyway (lib/blog/public.ts). Not cached here: the website caches
 * it and is told to refresh when something is published (see actions/blog.ts).
 */

import { NextResponse } from 'next/server';
import { listLivePosts } from '@/lib/blog/public';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await listLivePosts(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[api/public/blog] failed:', (error as { code?: string })?.code ?? (error instanceof Error ? error.message : 'unknown'));
    return NextResponse.json({ error: 'Failed to load articles' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
