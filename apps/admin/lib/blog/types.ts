/**
 * Blog types shared by the admin pages, server actions and data layer.
 * Mirrors db/migrations/create-blog.sql — change both together.
 */

export const BLOG_STATUSES = ['draft', 'published', 'unpublished'] as const;
export type BlogStatus = (typeof BLOG_STATUSES)[number];

export const BLOG_STATUS_LABEL: Record<BlogStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  unpublished: 'Unpublished',
};

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
}

/** One row of the articles list. */
export interface BlogPostSummary {
  id: number;
  title: string;
  slug: string;
  status: BlogStatus;
  categoryName: string | null;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

/** Everything the editor needs. Image fields hold storage paths; *Url are ready to show. */
export interface BlogPost {
  id: number;
  status: BlogStatus;
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  bodyJson: unknown | null;
  faqs: BlogFaq[];
  categoryId: number | null;
  tags: string[];
  authorName: string;
  publishedAt: string | null;
  featuredImagePath: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string;
  featuredImageCaption: string;
  seoTitle: string;
  seoDescription: string;
  ogImagePath: string | null;
  ogImageUrl: string | null;
  canonicalUrl: string;
  createdAt: string;
  updatedAt: string;
  createdByName: string | null;
  updatedByName: string | null;
}

/** The person using the blog pages: always taken from the verified session. */
export interface BlogEditor {
  employeeId: number;
  name: string;
}

export const DEFAULT_AUTHOR = 'XLEVELSUP Team';
export const BLOG_IMAGE_BUCKET = 'blog-images';
export const BLOG_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // matches the bucket's file_size_limit
export const BLOG_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;
