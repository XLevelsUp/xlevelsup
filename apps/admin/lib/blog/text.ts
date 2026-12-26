/**
 * Small pure helpers for blog text: article addresses (slugs), word count and
 * reading time. No server or browser APIs, so the editor and the server agree.
 */

/** Same rule as the database CHECK: lowercase words joined by single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SLUG_MAX = 120;

/** "Why SEO Matters in 2027!" → "why-seo-matters-in-2027". Empty when nothing usable is left. */
export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // accents → plain letters
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, '');
}

/** Addresses the website already uses under /blog (xlevelsup.com/blog/preview/<token>). */
export const RESERVED_SLUGS = ['preview'];

export function isValidSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= SLUG_MAX && SLUG_PATTERN.test(slug) && !RESERVED_SLUGS.includes(slug);
}

/** Visible words in an HTML string (tags and entities ignored). */
export function wordCount(html: string): number {
  const text = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .trim();
  return text ? text.split(/\s+/).length : 0;
}

/** Minutes to read at 220 words a minute, never less than 1. */
export function readingMinutes(words: number): number {
  return Math.max(1, Math.round(words / 220));
}

// ─── Dates (the blog shows dates only, no times; always India time) ─────────
const IST = 'Asia/Kolkata';

/** "26 Dec 2026", in India time. "—" when empty. */
export function formatBlogDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: IST });
}

/** The India-time calendar day as "YYYY-MM-DD" (the value of <input type="date">). "" when empty. */
export function istDay(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-CA', { timeZone: IST }); // en-CA formats as YYYY-MM-DD
}

/**
 * The publish moment to store for the date picked in the editor (date only):
 *   - the article's existing date unchanged → keep its exact original moment
 *   - empty or today → null for a new publish (the server uses "now"); a live
 *     article keeps its original moment, or gets "now" if it never had one
 *   - any other day → the start of that day, India time (a future day = scheduled)
 */
export function publishMomentFor(day: string, original: string | null, isLive: boolean, now = new Date()): string | null {
  if (original && day === istDay(original)) return original;
  if (!day || day === istDay(now)) {
    if (!isLive) return null;
    return original ?? now.toISOString();
  }
  return new Date(`${day}T00:00:00+05:30`).toISOString();
}

/** "seo, Local SEO ,seo" → ["seo", "local seo"]: trimmed, lowercased, unique, max 20. */
export function normaliseTags(input: string[] | string): string[] {
  const parts = Array.isArray(input) ? input : input.split(',');
  const seen = new Set<string>();
  for (const part of parts) {
    const tag = part.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 40);
    if (tag) seen.add(tag);
  }
  return [...seen].slice(0, 20);
}
