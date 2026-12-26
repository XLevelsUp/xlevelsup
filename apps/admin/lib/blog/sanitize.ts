/**
 * Cleans article HTML before it is saved. Runs on the server for every save,
 * so whatever the browser sends, only these tags and attributes reach the
 * database and the public website: no scripts, event handlers, styles,
 * iframes or images from other sites.
 */

import sanitizeHtml from 'sanitize-html';

/** Images in the article body must come from our own blog-images bucket. */
export function blogImagePublicPrefix(): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
  return `${base}/storage/v1/object/public/blog-images/`;
}

export function sanitizeBlogHtml(html: string, imagePrefix = blogImagePublicPrefix()): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'h2', 'h3', 'h4', 'strong', 'em', 'u', 's', 'code', 'pre',
      'a', 'ul', 'ol', 'li', 'blockquote', 'hr', 'img',
      'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'rel', 'class'],
      img: ['src', 'alt', 'title'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan'],
      ol: ['start'],
    },
    // Only the "button" link style may carry a class.
    allowedClasses: { a: ['blog-button'] },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    allowedSchemesAppliedToAttributes: ['href', 'src'],
    allowProtocolRelative: false,
    exclusiveFilter: (frame) =>
      frame.tag === 'img' && !(frame.attribs.src ?? '').startsWith(imagePrefix),
    transformTags: {
      // Links opening a new tab never get access to this page.
      a: (tagName, attribs) => {
        const next = { ...attribs };
        if (next.target === '_blank') next.rel = 'noopener noreferrer';
        else delete next.target;
        return { tagName, attribs: next };
      },
      // Editor headings start at h2: the page title is the only h1.
      h1: 'h2',
    },
  }).trim();
}
