// One blog article in the site's dark design: category, title, excerpt, featured image, the text with a side panel
// (author, date, reading time, "On this page"), Q&A, "Keep reading" and a closing CTA. Server component, shared by
// /blog/[slug] and the private preview. The article HTML was cleaned by the admin app on save and again on the way out.
import Image from 'next/image';
import Link from 'next/link';
import { Eyebrow, GRADIENT, HEADING } from '@/components/sections/landing';
import { formatBlogDate, type BlogPost } from '@/lib/blog';
import BlogCardGrid from './BlogCardGrid';

const INK = '#0C0C13';

export const PROSE_CSS = `
.xlu-prose { color: rgba(255,255,255,0.78); font-size: 17px; line-height: 1.8; }
.xlu-prose > * + * { margin-top: 1.1em; }
.xlu-prose h2 { font-family: var(--font-space-grotesk), var(--font-inter), sans-serif; font-size: clamp(1.5rem, 2.4vw, 1.9rem); font-weight: 500; letter-spacing: -0.03em; line-height: 1.2; color: #fff; margin-top: 2em; scroll-margin-top: 7rem; }
.xlu-prose h3 { font-family: var(--font-space-grotesk), var(--font-inter), sans-serif; font-size: 1.25rem; font-weight: 500; letter-spacing: -0.02em; color: #fff; margin-top: 1.6em; scroll-margin-top: 7rem; }
.xlu-prose strong { color: #fff; font-weight: 600; }
.xlu-prose a { color: #67E8F9; text-decoration: underline; text-decoration-color: rgba(103,232,249,0.4); text-underline-offset: 4px; }
.xlu-prose a:hover { text-decoration-color: currentColor; }
.xlu-prose a.blog-button { display: inline-flex; align-items: center; height: 48px; padding: 0 24px; border-radius: 999px; background: #fff; color: #07070B; font-weight: 500; font-size: 15px; text-decoration: none; transition: transform .3s; }
.xlu-prose a.blog-button:hover { transform: translateY(-2px); }
.xlu-prose ul { list-style: disc; padding-left: 1.3em; }
.xlu-prose ol { list-style: decimal; padding-left: 1.3em; }
.xlu-prose li + li { margin-top: 0.4em; }
.xlu-prose li::marker { color: #A78BFA; }
.xlu-prose blockquote { border-left: 2px solid #A78BFA; padding: 0.2em 0 0.2em 1.2em; color: #fff; font-size: 1.15em; }
.xlu-prose hr { border: 0; border-top: 1px solid rgba(255,255,255,0.1); margin: 2.5em 0; }
.xlu-prose img { width: 100%; height: auto; border-radius: 20px; border: 1px solid rgba(255,255,255,0.1); }
.xlu-prose table { width: 100%; border-collapse: collapse; font-size: 15px; display: block; overflow-x: auto; }
.xlu-prose th, .xlu-prose td { border: 1px solid rgba(255,255,255,0.1); padding: 10px 12px; text-align: left; vertical-align: top; }
.xlu-prose th { background: rgba(255,255,255,0.04); color: #fff; font-weight: 600; }
.xlu-prose code { background: rgba(255,255,255,0.08); border-radius: 6px; padding: 0.1em 0.35em; font-size: 0.9em; }
`;

export default function BlogArticle({ post, preview = false }: { post: BlogPost; preview?: boolean }) {
  return (
    <main className='xlu relative -mt-20 overflow-x-clip' style={{ background: INK }}>
      <style>{PROSE_CSS}</style>

      {preview && (
        <div role='status' className='sticky top-0 z-40 border-b border-amber-400/30 bg-amber-400/15 px-4 py-2 text-center text-[13px] text-amber-100 backdrop-blur'>
          Preview, not public. This private link stops working within an hour.
        </div>
      )}

      {/* Header */}
      <header className='xlu-container pt-36'>
        <nav aria-label='Breadcrumb' className='mb-8 text-[13px] text-white/55'>
          <Link href='/blog' className='hover:text-white'>Blog</Link>
          {post.category && (
            <>
              <span className='mx-2' aria-hidden>/</span>
              <Link href={`/blog?category=${post.category.slug}`} className='hover:text-white'>{post.category.name}</Link>
            </>
          )}
        </nav>
        <div className='max-w-[60rem]'>
          {post.category && <Eyebrow>{post.category.name}</Eyebrow>}
          <h1 className='xlu-rise-in mt-5 text-[clamp(2.2rem,5vw,4.25rem)] font-medium leading-[1.02] tracking-[-0.045em] text-white' style={{ ...HEADING, animationDelay: '0.05s' }}>{post.title}</h1>
          {post.excerpt && (
            <p className='xlu-rise-in mt-6 max-w-[56ch] text-[18px] leading-relaxed text-white/65' style={{ ...HEADING, animationDelay: '0.2s' }}>{post.excerpt}</p>
          )}
          <p className='mt-6 text-[14px] text-white/55'>
            {post.authorName} · <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time> · {post.readingMinutes} min read
          </p>
        </div>
        {post.image && (
          <figure className='mt-12'>
            <div className='relative aspect-[3/2] overflow-hidden rounded-[28px] border border-white/10 bg-[#111119] md:aspect-[2/1]'>
              <Image src={post.image.url} alt={post.image.alt} fill priority sizes='(min-width: 1344px) 1280px, 100vw' className='object-cover' />
            </div>
            {post.imageCaption && <figcaption className='mt-3 text-center text-[13px] text-white/55'>{post.imageCaption}</figcaption>}
          </figure>
        )}
      </header>

      {/* Body + side panel */}
      <div className='xlu-container grid gap-12 pt-[clamp(3rem,8vh,5rem)] lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16'>
        <article className='xlu-prose min-w-0 max-w-[72ch]' dangerouslySetInnerHTML={{ __html: post.bodyHtml }} />

        <aside className='order-first lg:order-none'>
          <div className='space-y-6 rounded-[22px] border border-white/10 bg-[#111119] p-6 lg:sticky lg:top-28'>
            <dl className='grid grid-cols-3 gap-4 text-[13px] lg:grid-cols-1'>
              <div><dt className='text-white/55'>Written by</dt><dd className='mt-1 text-white'>{post.authorName}</dd></div>
              <div><dt className='text-white/55'>Published</dt><dd className='mt-1 text-white'>{formatBlogDate(post.publishedAt)}</dd></div>
              <div><dt className='text-white/55'>Reading time</dt><dd className='mt-1 text-white'>{post.readingMinutes} min</dd></div>
            </dl>
            {post.headings.length > 1 && (
              <nav aria-label='On this page' className='hidden border-t border-white/10 pt-5 lg:block'>
                <p className='mb-3 text-[11px] uppercase tracking-[0.25em] text-white/55'>On this page</p>
                <ul className='space-y-2 text-[14px]'>
                  {post.headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? 'pl-3' : ''}>
                      <a href={`#${h.id}`} className='text-white/70 transition-colors hover:text-white'>{h.text}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </aside>
      </div>

      {/* Q&A */}
      {post.faqs.length > 0 && (
        <section className='xlu-container pt-[clamp(4rem,10vh,6rem)]'>
          <h2 className='text-[clamp(1.8rem,3.4vw,2.75rem)] font-medium tracking-[-0.04em] text-white' style={HEADING}>Questions, answered.</h2>
          <div className='mt-8 max-w-[72ch] divide-y divide-white/10 border-y border-white/10'>
            {post.faqs.map((f) => (
              <details key={f.question} className='group py-5'>
                <summary className='flex cursor-pointer list-none items-center justify-between gap-6 text-[clamp(1.05rem,1.4vw,1.2rem)] font-medium text-white [&::-webkit-details-marker]:hidden' style={HEADING}>
                  {f.question}
                  <span className='grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-white/70 transition-transform duration-300 group-open:rotate-45'>+</span>
                </summary>
                <p className='mt-3 whitespace-pre-line text-[16px] leading-relaxed text-white/65'>{f.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Keep reading */}
      {post.related.length > 0 && (
        <section className='xlu-container pt-[clamp(4rem,10vh,6rem)]'>
          <div className='flex flex-wrap items-end justify-between gap-4'>
            <h2 className='text-[clamp(1.8rem,3.4vw,2.75rem)] font-medium tracking-[-0.04em] text-white' style={HEADING}>Keep reading</h2>
            <Link href='/blog' className='group inline-flex items-center gap-2 text-[15px] text-white/75 hover:text-white'>All articles <span className='transition-transform duration-500 group-hover:translate-x-1'>→</span></Link>
          </div>
          <div className='mt-8'><BlogCardGrid posts={post.related} /></div>
        </section>
      )}

      {/* Closing */}
      <section className='xlu-container py-[clamp(4rem,10vh,7rem)]'>
        <div className='flex flex-col items-start justify-between gap-8 rounded-[32px] border border-white/10 bg-[#111119] p-8 md:flex-row md:items-end md:p-12'>
          <h2 className='text-[clamp(2rem,4.2vw,3.5rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>
            Ready to grow?<br />
            <span style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Let’s talk.</span>
          </h2>
          <Link href='/contact' className='group inline-flex h-12 shrink-0 items-center gap-3 rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            Let’s Build Together
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
