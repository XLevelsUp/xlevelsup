/** Addresses on the public website (xlevelsup.com) for blog articles. */

export const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || 'https://www.xlevelsup.com').replace(/\/+$/, '');

export const articleUrl = (slug: string) => `${WEBSITE_URL}/blog/${slug}`;

/** The private preview page on the website (built in the website phase). */
export const previewUrl = (token: string) => `${WEBSITE_URL}/blog/preview/${encodeURIComponent(token)}`;
