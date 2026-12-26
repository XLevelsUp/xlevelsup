// /blog/preview/<token>: the private preview opened from the admin app's Blog management. Shows any article
// (drafts included) in the real design while its 1-hour link is valid. Never cached, never indexed.
import type { Metadata } from 'next';
import Link from 'next/link';
import BlogArticle from '@/components/blog/BlogArticle';
import { getBlogPreview } from '@/lib/blog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'Article preview | XLEVELSUP' },
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer', // the token is in the address; don't pass it on to linked sites
};

export default async function BlogPreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const post = await getBlogPreview(decodeURIComponent((await params).token));
  if (!post) {
    return (
      <main className='xlu relative -mt-20 flex min-h-[80svh] items-center' style={{ background: '#0C0C13' }}>
        <div className='xlu-container pt-36 pb-24'>
          <h1 className='text-[clamp(2rem,4vw,3rem)] font-medium tracking-[-0.04em] text-white'>This preview link has expired.</h1>
          <p className='mt-4 max-w-[48ch] text-[17px] text-white/60'>Preview links work for 1 hour. Open the article in Blog management and click Preview again for a new link.</p>
          <Link href='/blog' className='mt-8 inline-flex text-[15px] text-white/75 underline underline-offset-4 hover:text-white'>Go to the blog</Link>
        </div>
      </main>
    );
  }
  return <BlogArticle post={post} preview />;
}
