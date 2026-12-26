/**
 * Tells xlevelsup.com to refresh its cached blog pages (apps/web/app/api/revalidate/blog).
 * Uses BLOG_REVALIDATE_SECRET, set to the same value on both apps.
 *
 * Never throws and gives up after 5 seconds: publishing has already succeeded
 * by the time this runs. Returns false when the website couldn't be told, so
 * the admin shows a "Refresh site" button; the website also refreshes by
 * itself within about an hour.
 */

import { WEBSITE_URL } from './site';

export async function refreshWebsiteBlog(slugs: string[] = []): Promise<boolean> {
  const secret = process.env.BLOG_REVALIDATE_SECRET;
  if (!secret) {
    console.warn('[blog] BLOG_REVALIDATE_SECRET is not set; the website will update within the hour.');
    return false;
  }
  try {
    const res = await fetch(`${WEBSITE_URL}/api/revalidate/blog`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ slugs: [...new Set(slugs)].filter(Boolean) }),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    if (!res.ok) console.error(`[blog] website refresh responded ${res.status}`);
    return res.ok;
  } catch (error) {
    console.error('[blog] website refresh failed:', error instanceof Error ? error.message : 'unknown');
    return false;
  }
}
