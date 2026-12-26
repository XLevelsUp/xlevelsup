import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface InstagramReel {
  id: string;
  caption: string;
  mediaUrl: string;
  thumbnailUrl: string;
  permalink: string;
  timestamp: string;
  /**
   * Whether Instagram returned a media_url for this reel.
   *
   * Meta omits media_url for most reels (currently 15 of 18) — it returns
   * HTTP 200 and simply leaves the key out, with no error or reason. Reels
   * without it cannot be played inline; they render as a thumbnail that opens
   * the permalink instead. Previously these were filtered out entirely, which
   * is why only 3 of 18 reels reached the page.
   */
  playable: boolean;
}

interface IGMediaItem {
  id: string;
  caption?: string;
  media_type: string;
  media_product_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink: string;
  timestamp: string;
}

const REELS_COUNT = 5;

/**
 * Instagram media links carry their own expiry (`oe`, hex Unix seconds) and
 * return 403 once it passes. When the token stops working, Next keeps serving
 * the last good (cached) response, so its links quietly expire and the cards
 * break. A link counts as expired 10 minutes early. Links without `oe` are kept.
 */
function linkExpired(url: string, now = Date.now()): boolean {
  if (!url) return false;
  try {
    const oe = new URL(url).searchParams.get('oe');
    if (!oe || !/^[0-9a-f]+$/i.test(oe)) return false;
    return parseInt(oe, 16) * 1000 < now + 10 * 60 * 1000;
  } catch {
    return false;
  }
}

/** The section hides itself on any non-OK answer (components/sections/InstagramReels.tsx). */
function unavailable(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET() {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;

  if (!accessToken) {
    return unavailable('Instagram access token is not configured', 503);
  }

  try {
    const fields =
      'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp';
    const url = `https://graph.instagram.com/me/media?fields=${fields}&limit=25&access_token=${accessToken}`;

    // Cached for 5 minutes — newly uploaded reels appear automatically
    const res = await fetch(url, { next: { revalidate: 300 } });

    if (!res.ok) {
      const body = await res.text();
      console.error('Instagram API error (section hidden; replace INSTAGRAM_ACCESS_TOKEN if this is a token error):', res.status, body);
      return unavailable('Failed to fetch Instagram media', 502);
    }

    const json: { data?: IGMediaItem[] } = await res.json();

    // Keep every reel that has SOMETHING to show. A reel needs either a
    // media_url (playable inline) or a thumbnail_url (renders as a poster that
    // opens the permalink). Requiring media_url here was dropping 15 of 18.
    const allReels: InstagramReel[] = (json.data ?? [])
      .filter(
        (m) =>
          m.media_type === 'VIDEO' &&
          (m.media_product_type ? m.media_product_type === 'REELS' : true) &&
          (m.media_url || m.thumbnail_url),
      )
      .map((m) => ({
        id: m.id,
        caption: m.caption ?? '',
        // An expired link would 403, so treat it as missing.
        mediaUrl: m.media_url && !linkExpired(m.media_url) ? m.media_url : '',
        thumbnailUrl: m.thumbnail_url && !linkExpired(m.thumbnail_url) ? m.thumbnail_url : '',
        permalink: m.permalink,
        timestamp: m.timestamp,
        playable: Boolean(m.media_url && !linkExpired(m.media_url)),
      }))
      // A reel with neither a working video nor a working cover has nothing to show.
      .filter((r) => r.mediaUrl || r.thumbnailUrl);

    // Nothing usable: almost always a stale cached response after the token stopped working.
    if (allReels.length === 0) {
      console.error('Instagram reels hidden: every media link has expired. The access token has probably stopped working; replace INSTAGRAM_ACCESS_TOKEN.');
      return unavailable('Instagram media is unavailable', 503);
    }

    // The centre stage plays video, so a playable reel must occupy slot 0.
    // Newest-first order is otherwise preserved: we only promote the most
    // recent playable reel to the front, leaving everything else in sequence.
    const firstPlayable = allReels.findIndex((r) => r.playable);
    if (firstPlayable > 0) {
      const [promoted] = allReels.splice(firstPlayable, 1);
      allReels.unshift(promoted);
    }

    const reels = allReels.slice(0, REELS_COUNT);

    return NextResponse.json(
      { reels },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      },
    );
  } catch (error) {
    console.error('Instagram reels fetch failed:', error);
    return unavailable('Failed to fetch Instagram reels', 500);
  }
}
