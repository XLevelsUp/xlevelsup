// /blog/<slug>: one article. Old addresses (after a slug change) redirect permanently to the new one.
// Structured data for Google: BlogPosting, BreadcrumbList and, when there are questions, FAQPage.
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import BlogArticle from '@/components/blog/BlogArticle';
import { getBlogPost, type BlogPost } from '@/lib/blog';

export const revalidate = 3600;

const SITE = 'https://www.xlevelsup.com';

/** The page title, kept within 60 characters with the brand when it fits. */
function pageTitle(post: BlogPost): Metadata['title'] {
  const base = post.seoTitle || post.title;
  const branded = `${base} | XLEVELSUP`;
  return { absolute: branded.length <= 60 ? branded : base.slice(0, 60) };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const result = await getBlogPost((await params).slug).catch(() => null);
  if (!result || !('post' in result)) return { title: 'Article not found', robots: { index: false } };
  const { post } = result;
  const description = (post.seoDescription || post.excerpt).slice(0, 250);
  const image = post.ogImageUrl || post.image?.url;
  return {
    title: pageTitle(post),
    description,
    alternates: { canonical: post.canonicalUrl || `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      url: `/blog/${post.slug}`,
      title: post.seoTitle || post.title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.authorName],
      section: post.category?.name,
      images: image ? [{ url: image, alt: post.image?.alt || post.title }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: post.seoTitle || post.title, description, images: image ? [image] : undefined },
  };
}

export default async function BlogArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const result = await getBlogPost((await params).slug);
  if (!result) notFound();
  if ('redirectTo' in result) permanentRedirect(`/blog/${result.redirectTo}`);
  const { post } = result;

  const url = `${SITE}/blog/${post.slug}`;
  const schema: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.seoDescription || post.excerpt,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      author: { '@type': 'Organization', name: post.authorName, url: SITE },
      publisher: { '@type': 'Organization', name: 'XLEVELSUP', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/xlu_fav_icon.png` } },
      mainEntityOfPage: url,
      image: post.ogImageUrl || post.image?.url || undefined,
      articleSection: post.category?.name,
      keywords: post.tags.length ? post.tags.join(', ') : undefined,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Blog', item: `${SITE}/blog` },
        ...(post.category ? [{ '@type': 'ListItem', position: 2, name: post.category.name, item: `${SITE}/blog?category=${post.category.slug}` }] : []),
        { '@type': 'ListItem', position: post.category ? 3 : 2, name: post.title, item: url },
      ],
    },
  ];
  if (post.faqs.length) {
    schema.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: post.faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
    });
  }

  return (
    <>
      {/* "<" escaped so article text can never close the script tag. */}
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <BlogArticle post={post} />
    </>
  );
}
