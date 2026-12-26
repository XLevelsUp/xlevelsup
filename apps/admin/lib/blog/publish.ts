/**
 * What an article needs before it can be published. Pure, so the editor can
 * show the same list before asking the server (the server checks again, and
 * the database CHECK blog_posts_publishable is the last line).
 */

import { isValidSlug, wordCount } from './text';

export interface PublishCheckInput {
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  categoryId: number | null;
  featuredImagePath: string | null;
  featuredImageAlt: string;
}

/** Plain-language list of what's missing. Empty means ready to publish. */
export function publishProblems(p: PublishCheckInput): string[] {
  const problems: string[] = [];
  if (!p.title.trim()) problems.push('a title');
  if (!isValidSlug(p.slug)) problems.push('a URL slug');
  if (!p.excerpt.trim()) problems.push('an excerpt');
  if (wordCount(p.bodyHtml) === 0) problems.push('article text');
  if (!p.categoryId) problems.push('a category');
  if (p.featuredImagePath && !p.featuredImageAlt.trim()) problems.push('alt text for the featured image');
  return problems;
}

/** Published with a date still in the future: live on the website only from that date. */
export function isScheduled(status: string, publishedAt: string | null, now = Date.now()): boolean {
  return status === 'published' && !!publishedAt && new Date(publishedAt).getTime() > now;
}

/** "a title, an excerpt and a category" */
export function listProblems(problems: string[]): string {
  if (problems.length <= 1) return problems[0] ?? '';
  return `${problems.slice(0, -1).join(', ')} and ${problems[problems.length - 1]}`;
}
