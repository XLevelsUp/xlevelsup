// /blog: every live article as a card, with a category filter (?category=<slug>). Articles are written in the
// admin app's Blog management; see lib/blog.ts for how they get here.
import type { Metadata } from 'next';
import Link from 'next/link';
import { Eyebrow, HEADING } from '@/components/sections/landing';
import BlogCardGrid from '@/components/blog/BlogCardGrid';
import { getBlogList } from '@/lib/blog';

export const revalidate = 3600;

const title = 'Blog: Branding, Web, Marketing & AI Insights';
const description = 'Practical guides from the XLEVELSUP team on brand identity, websites, digital marketing, SEO and AI automation for growing businesses.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/blog' },
  openGraph: { title: `${title} | XLEVELSUP`, description, url: '/blog', type: 'website' },
};

export default async function BlogIndexPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const { posts, categories } = await getBlogList();
  const active = categories.find((c) => c.slug === category) ?? null;
  const shown = active ? posts.filter((p) => p.category?.slug === active.slug) : posts;

  const pill = (on: boolean) =>
    `rounded-full border px-4 py-2 text-[14px] transition-colors ${on ? 'border-white bg-white text-[#07070B]' : 'border-white/15 text-white/75 hover:border-white/40 hover:text-white'}`;

  return (
    <main className='xlu relative -mt-20 min-h-[80svh] overflow-x-clip' style={{ background: '#0C0C13' }}>
      <section className='xlu-container pb-[clamp(2rem,5vh,3rem)] pt-36'>
        <Eyebrow>XLEVELSUP Blog</Eyebrow>
        <h1 className='xlu-rise-in mt-5 max-w-[18ch] text-[clamp(2.6rem,6vw,5.5rem)] font-medium leading-[0.98] tracking-[-0.05em] text-white' style={{ ...HEADING, animationDelay: '0.05s' }}>
          Ideas for brands that want to grow.
        </h1>
        <p className='xlu-rise-in mt-6 max-w-[52ch] text-[17px] leading-relaxed text-white/60' style={{ ...HEADING, animationDelay: '0.2s' }}>
          Guides on branding, websites, marketing, SEO and AI automation, written by the team that builds them.
        </p>
      </section>

      <section className='xlu-container pb-[clamp(4rem,10vh,7rem)]'>
        {categories.length > 1 && (
          <nav aria-label='Filter by category' className='mb-8 flex flex-wrap gap-2'>
            <Link href='/blog' className={pill(!active)} aria-current={!active ? 'page' : undefined}>All</Link>
            {categories.map((c) => (
              <Link key={c.slug} href={`/blog?category=${c.slug}`} className={pill(active?.slug === c.slug)} aria-current={active?.slug === c.slug ? 'page' : undefined}>
                {c.name}
              </Link>
            ))}
          </nav>
        )}
        {shown.length > 0 ? (
          <BlogCardGrid posts={shown} priorityFirst />
        ) : (
          <p className='rounded-[22px] border border-white/10 bg-[#111119] p-10 text-center text-[16px] text-white/60'>
            {active ? `No articles in ${active.name} yet.` : 'New articles are on the way. Check back soon.'}
          </p>
        )}
      </section>
    </main>
  );
}
