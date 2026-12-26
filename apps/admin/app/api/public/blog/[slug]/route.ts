/**
 * GET /api/public/blog/<slug>: one live article, or { redirectTo } when the
 * address is an old one of an article that has since moved, or 404.
 * Public and read-only (see ../route.ts).
 */

import { NextResponse } from 'next/server';
import { getLivePost } from '@/lib/blog/public';
import { isValidSlug } from '@/lib/blog/text';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store' };

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) return NextResponse.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
  try {
    const result = await getLivePost(slug);
    if (!result) return NextResponse.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    console.error('[api/public/blog/slug] failed:', (error as { code?: string })?.code ?? (error instanceof Error ? error.message : 'unknown'));
    return NextResponse.json({ error: 'Failed to load the article' }, { status: 500, headers: NO_STORE });
  }
}
