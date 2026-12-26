import { MetadataRoute } from 'next';
import { getBlogList } from '@/lib/blog';

// Blog articles come from the admin app; the 'blog' cache tag (lib/blog.ts) refreshes this when one is published.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = 'https://www.xlevelsup.com';
    const { posts } = await getBlogList(); // never throws: an outage just lists no articles

    return [
        {
            url: `${baseUrl}/blog`,
            lastModified: posts[0] ? new Date(posts[0].updatedAt) : new Date('2026-12-26'),
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        ...posts.map((p) => ({
            url: `${baseUrl}/blog/${p.slug}`,
            lastModified: new Date(p.updatedAt),
            changeFrequency: 'monthly' as const,
            priority: 0.7,
        })),
        {
            url: baseUrl,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'weekly',
            priority: 1.0,
        },
        {
            url: `${baseUrl}/about`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'monthly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/team`,
            lastModified: new Date('2026-06-26'),
            changeFrequency: 'monthly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/contact`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'monthly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/work`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/careers`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'weekly',
            priority: 0.7,
        },
        {
            url: `${baseUrl}/support`,
            lastModified: new Date('2026-10-10'),
            changeFrequency: 'monthly',
            priority: 0.6,
        },
        {
            url: `${baseUrl}/privacy`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'yearly',
            priority: 0.3,
        },
        {
            url: `${baseUrl}/coimbatore-agency`,
            lastModified: new Date('2026-12-04'),
            changeFrequency: 'monthly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/solutions/brand`,
            lastModified: new Date('2026-12-02'),
            changeFrequency: 'monthly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/solutions/websites`,
            lastModified: new Date('2026-12-02'),
            changeFrequency: 'monthly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/solutions/growth-systems`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'monthly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/solutions/ai-automation`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'monthly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/solutions/digital-marketing`,
            lastModified: new Date('2026-06-06'),
            changeFrequency: 'monthly',
            priority: 0.9,
        },
    ];
}
