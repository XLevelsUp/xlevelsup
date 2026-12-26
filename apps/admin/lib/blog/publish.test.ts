import { describe, expect, it } from 'vitest';
import { isScheduled, listProblems, publishProblems } from './publish';

const ready = {
  title: 'Local SEO guide',
  slug: 'local-seo-guide',
  excerpt: 'How to be found nearby.',
  bodyHtml: '<p>Some words here.</p>',
  categoryId: 3,
  featuredImagePath: null,
  featuredImageAlt: '',
};

describe('publishProblems', () => {
  it('passes a complete article', () => {
    expect(publishProblems(ready)).toEqual([]);
  });

  it('lists everything that is missing', () => {
    expect(publishProblems({ ...ready, title: ' ', excerpt: '', bodyHtml: '<p></p>', categoryId: null })).toEqual([
      'a title', 'an excerpt', 'article text', 'a category',
    ]);
  });

  it('needs alt text only when there is a featured image', () => {
    expect(publishProblems({ ...ready, featuredImagePath: '2026/12/x.webp' })).toEqual(['alt text for the featured image']);
    expect(publishProblems({ ...ready, featuredImagePath: '2026/12/x.webp', featuredImageAlt: 'Team' })).toEqual([]);
  });
});

describe('listProblems', () => {
  it('reads naturally', () => {
    expect(listProblems(['a title'])).toBe('a title');
    expect(listProblems(['a title', 'an excerpt', 'a category'])).toBe('a title, an excerpt and a category');
  });
});

describe('isScheduled', () => {
  const now = Date.parse('2026-12-26T10:00:00Z');
  it('is true only for published articles with a future date', () => {
    expect(isScheduled('published', '2026-12-27T10:00:00Z', now)).toBe(true);
    expect(isScheduled('published', '2026-12-25T10:00:00Z', now)).toBe(false);
    expect(isScheduled('draft', '2026-12-27T10:00:00Z', now)).toBe(false);
    expect(isScheduled('published', null, now)).toBe(false);
  });
});
