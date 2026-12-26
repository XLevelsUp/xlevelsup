import { describe, expect, it, vi } from 'vitest';

// public.ts imports the database client, which needs env vars; the function under test doesn't use it.
vi.mock('@/lib/supabase-server', () => ({ supabaseServer: {} }));
vi.mock('./posts', () => ({ blogImageUrl: () => null }));

const { addHeadingIds } = await import('./public');

describe('addHeadingIds', () => {
  it('gives each h2/h3 a unique id and returns the outline', () => {
    const { html, headings } = addHeadingIds('<h2>Why it matters</h2><p>x</p><h3>Costs &amp; time</h3><h2>Why it matters</h2>');
    expect(html).toBe('<h2 id="why-it-matters">Why it matters</h2><p>x</p><h3 id="costs-and-time">Costs &amp; time</h3><h2 id="why-it-matters-2">Why it matters</h2>');
    expect(headings).toEqual([
      { id: 'why-it-matters', text: 'Why it matters', level: 2 },
      { id: 'costs-and-time', text: 'Costs & time', level: 3 },
      { id: 'why-it-matters-2', text: 'Why it matters', level: 2 },
    ]);
  });

  it('uses the heading text without inner tags', () => {
    expect(addHeadingIds('<h2><strong>Bold</strong> title</h2>').headings[0]).toEqual({ id: 'bold-title', text: 'Bold title', level: 2 });
  });
});
