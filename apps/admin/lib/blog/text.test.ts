import { describe, expect, it } from 'vitest';
import { formatBlogDate, isValidSlug, istDay, normaliseTags, publishMomentFor, readingMinutes, slugify, wordCount } from './text';

describe('slugify', () => {
  it('turns a title into a clean address', () => {
    expect(slugify('Why SEO Matters in 2027!')).toBe('why-seo-matters-in-2027');
    expect(slugify('  Brand & Logo — Design  ')).toBe('brand-and-logo-design');
    expect(slugify('Café déjà vu')).toBe('cafe-deja-vu');
  });

  it('returns an empty string when nothing usable is left', () => {
    expect(slugify('!!!')).toBe('');
    expect(slugify('தமிழ்')).toBe('');
  });

  it('never ends with a hyphen after trimming to the max length', () => {
    const slug = slugify(`${'a'.repeat(119)} b`);
    expect(slug.endsWith('-')).toBe(false);
    expect(slug.length).toBeLessThanOrEqual(120);
  });
});

describe('isValidSlug', () => {
  it('matches the database rule', () => {
    expect(isValidSlug('local-seo-guide')).toBe(true);
    expect(isValidSlug('Local-SEO')).toBe(false);
    expect(isValidSlug('double--hyphen')).toBe(false);
    expect(isValidSlug('-leading')).toBe(false);
    expect(isValidSlug('')).toBe(false);
  });

  it('refuses addresses the website reserves', () => {
    expect(isValidSlug('preview')).toBe(false);
    expect(isValidSlug('preview-of-2027')).toBe(true);
  });
});

describe('wordCount and readingMinutes', () => {
  it('counts only visible words', () => {
    expect(wordCount('<h2>Hello</h2><p>two <strong>more</strong> words&nbsp;here</p>')).toBe(5);
    expect(wordCount('')).toBe(0);
  });

  it('is at least one minute', () => {
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(1100)).toBe(5);
  });
});

describe('blog dates (India time, date only)', () => {
  it('formats a date without a time', () => {
    expect(formatBlogDate('2026-12-26T09:30:00Z')).toBe('26 Dec 2026');
    expect(formatBlogDate(null)).toBe('—');
  });

  it('uses the India calendar day, even near midnight UTC', () => {
    expect(istDay('2026-12-26T20:00:00Z')).toBe('2026-12-27'); // 1:30 AM on the 27th in India
    expect(istDay(null)).toBe('');
  });

  describe('publishMomentFor', () => {
    const now = new Date('2026-12-26T06:00:00Z'); // 26 Dec, 11:30 AM India time
    const original = '2026-12-20T10:15:00Z';

    it('keeps the exact original moment when the date is unchanged', () => {
      expect(publishMomentFor('2026-12-20', original, true, now)).toBe(original);
    });
    it('publishes now (null) for empty or today on a new publish', () => {
      expect(publishMomentFor('', null, false, now)).toBeNull();
      expect(publishMomentFor('2026-12-26', null, false, now)).toBeNull();
    });
    it('never leaves a live article without a date', () => {
      expect(publishMomentFor('', original, true, now)).toBe(original);
      expect(publishMomentFor('', null, true, now)).toBe(now.toISOString());
    });
    it('uses the start of another day, India time', () => {
      expect(publishMomentFor('2027-01-01', null, false, now)).toBe('2026-12-31T18:30:00.000Z');
    });
  });
});

describe('normaliseTags', () => {
  it('trims, lowercases and removes duplicates', () => {
    expect(normaliseTags('SEO, local seo ,seo,, ')).toEqual(['seo', 'local seo']);
  });
});
