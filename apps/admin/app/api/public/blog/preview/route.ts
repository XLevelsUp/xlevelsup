/**
 * GET /api/public/blog/preview?token=<preview token>: one article in any
 * status (drafts included) for the website's private preview page.
 *
 * Only a valid, unexpired preview token (lib/blog/preview.ts, made by a blog
 * team member and valid for 1 hour) unlocks an article; anything else is 404,
 * so the endpoint can't be used to list or guess drafts. Never cached.
 */

import { NextResponse } from 'next/server';
import { verifyPreviewToken } from '@/lib/blog/preview';
import { getPreviewPost } from '@/lib/blog/public';

export const dynamic = 'force-dynamic';

const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get('token') ?? '';
  const id = token.length < 2000 ? await verifyPreviewToken(token) : null;
  if (!id) return NextResponse.json({ error: 'This preview link is invalid or has expired.' }, { status: 404, headers: HEADERS });
  try {
    const post = await getPreviewPost(id);
    if (!post) return NextResponse.json({ error: 'This article no longer exists.' }, { status: 404, headers: HEADERS });
    return NextResponse.json({ post }, { headers: HEADERS });
  } catch (error) {
    console.error('[api/public/blog/preview] failed:', (error as { code?: string })?.code ?? (error instanceof Error ? error.message : 'unknown'));
    return NextResponse.json({ error: 'Failed to load the preview' }, { status: 500, headers: HEADERS });
  }
}
