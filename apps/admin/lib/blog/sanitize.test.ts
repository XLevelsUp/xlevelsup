import { describe, expect, it } from 'vitest';
import { sanitizeBlogHtml } from './sanitize';

const PREFIX = 'https://example.supabase.co/storage/v1/object/public/blog-images/';
const clean = (html: string) => sanitizeBlogHtml(html, PREFIX);

describe('sanitizeBlogHtml', () => {
  it('keeps normal article formatting', () => {
    const html = '<h2>Title</h2><p><strong>Bold</strong> and <em>italic</em></p><ul><li>One</li></ul><blockquote><p>Quote</p></blockquote><hr />';
    expect(clean(html)).toBe(html);
  });

  it('removes scripts, event handlers, styles and iframes', () => {
    const out = clean('<p onclick="steal()" style="color:red">Hi</p><script>alert(1)</script><iframe src="https://evil.test"></iframe>');
    expect(out).toBe('<p>Hi</p>');
  });

  it('blocks javascript: links', () => {
    expect(clean('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
  });

  it('keeps only our own images', () => {
    expect(clean(`<img src="${PREFIX}2026/12/a.webp" alt="Team">`)).toBe(`<img src="${PREFIX}2026/12/a.webp" alt="Team" />`);
    expect(clean('<img src="https://evil.test/x.png" alt="x">')).toBe('');
  });

  it('allows only the button class on links', () => {
    expect(clean('<a href="https://xlevelsup.com" class="blog-button evil">Go</a>')).toBe('<a href="https://xlevelsup.com" class="blog-button">Go</a>');
  });

  it('protects links that open a new tab', () => {
    expect(clean('<a href="https://x.test" target="_blank" rel="opener">x</a>')).toBe('<a href="https://x.test" target="_blank" rel="noopener noreferrer">x</a>');
  });

  it('turns h1 into h2 so the page title stays the only h1', () => {
    expect(clean('<h1>Big</h1>')).toBe('<h2>Big</h2>');
  });
});
