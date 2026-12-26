// POST /api/revalidate/blog: called by the admin app after a blog article is published, unpublished, deleted or a
// live one is edited, so xlevelsup.com shows the change at once instead of within the hour (lib/blog.ts).
// Needs `Authorization: Bearer <BLOG_REVALIDATE_SECRET>` (the same value set on both apps). Only clears cached
// blog pages; it can't change any content. Body (optional): { "slugs": ["old-slug", "new-slug"] }.
import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { BLOG_CACHE_TAG } from '@/lib/blog';

export const dynamic = 'force-dynamic';

function authorised(header: string | null): boolean {
  const secret = process.env.BLOG_REVALIDATE_SECRET;
  if (!secret || secret.length < 24 || !header?.startsWith('Bearer ')) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(req: Request) {
  if (!process.env.BLOG_REVALIDATE_SECRET) {
    return NextResponse.json({ error: 'Blog refresh is not configured' }, { status: 503 });
  }
  if (!authorised(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { slugs?: unknown };
  const slugs = Array.isArray(body.slugs)
    ? body.slugs.filter((s): s is string => typeof s === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 120).slice(0, 20)
    : [];

  revalidateTag(BLOG_CACHE_TAG, { expire: 0 }); // every cached blog fetch: list, articles, sitemap
  revalidatePath('/blog');
  for (const slug of slugs) revalidatePath(`/blog/${slug}`);
  revalidatePath('/sitemap.xml');

  return NextResponse.json({ refreshed: true, slugs }, { headers: { 'Cache-Control': 'no-store' } });
}
