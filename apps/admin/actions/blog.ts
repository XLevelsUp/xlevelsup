'use server';

/**
 * Blog management actions, called from both the ERP (/erp/blog) and the
 * employee portal (/employee/blog). Every action first checks that the
 * caller is on blog_access (requireBlogEditor), takes "who did it" from the
 * verified session, never from the browser, validates with zod, and cleans
 * article HTML on the server before saving.
 *
 * After anything that changes what the public sees (publish, unpublish,
 * delete, or saving a live article) the website is told to refresh
 * (lib/blog/revalidate.ts). If it can't be reached, the result says
 * siteRefreshed: false and the page offers a "Refresh site" button.
 */

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { BlogAccessError, requireBlogEditor } from '@/lib/blog/access';
import {
  BlogError,
  createCategory,
  createImageUpload,
  createPost,
  getPostSlug,
  publishPost,
  softDeletePost,
  unpublishPost,
  updatePost,
} from '@/lib/blog/posts';
import { createPreviewToken } from '@/lib/blog/preview';
import { refreshWebsiteBlog } from '@/lib/blog/revalidate';
import { articleUrl, previewUrl } from '@/lib/blog/site';
import { sanitizeBlogHtml } from '@/lib/blog/sanitize';
import { isValidSlug, normaliseTags, SLUG_MAX } from '@/lib/blog/text';
import { BLOG_IMAGE_MAX_BYTES, BLOG_IMAGE_TYPES, type BlogCategory, DEFAULT_AUTHOR } from '@/lib/blog/types';

export type BlogActionResult<T = object> = ({ success: true } & T) | { success: false; error: string };

const imagePath = z.string().regex(/^\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/, 'Invalid image').nullable();

const postSchema = z.object({
  title: z.string().trim().max(200, 'Title is too long (max 200 characters)'),
  slug: z.string().trim().max(SLUG_MAX, `URL slug is too long (max ${SLUG_MAX} characters)`)
    .refine(isValidSlug, 'URL slug can only use lowercase letters, numbers and single hyphens (and can’t be “preview”)'),
  excerpt: z.string().max(400, 'Excerpt is too long (max 400 characters)'),
  bodyHtml: z.string().max(500_000, 'Article is too long'),
  bodyJson: z.unknown().nullable(),
  faqs: z.array(z.object({
    question: z.string().trim().max(300, 'A FAQ question is too long (max 300 characters)'),
    answer: z.string().trim().max(2000, 'A FAQ answer is too long (max 2000 characters)'),
  })).max(30, 'Up to 30 FAQ entries'),
  categoryId: z.number().int().positive().nullable(),
  tags: z.array(z.string()).max(40),
  authorName: z.string().trim().max(80, 'Author name is too long'),
  publishedAt: z.iso.datetime({ offset: true }).nullable(),
  featuredImagePath: imagePath,
  featuredImageAlt: z.string().max(200, 'Alt text is too long (max 200 characters)'),
  featuredImageCaption: z.string().max(200, 'Caption is too long (max 200 characters)'),
  seoTitle: z.string().max(60, 'SEO title is too long (max 60 characters)'),
  seoDescription: z.string().max(250, 'SEO description is too long (max 250 characters)'),
  ogImagePath: imagePath,
  canonicalUrl: z.string().trim().max(500).refine((v) => v === '' || /^https:\/\/\S+$/.test(v), 'Canonical URL must start with https://'),
});

export type BlogPostForm = z.input<typeof postSchema>;

function failure(error: unknown, fallback: string): { success: false; error: string } {
  if (error instanceof BlogAccessError || error instanceof BlogError) return { success: false, error: error.message };
  if (error instanceof z.ZodError) return { success: false, error: error.issues[0].message };
  console.error(`[blog] ${fallback}:`, (error as { code?: string })?.code ?? (error instanceof Error ? error.message : 'unknown'));
  return { success: false, error: `${fallback}. Please try again.` };
}

function revalidateLists(id?: number) {
  for (const base of ['/erp/blog', '/employee/blog']) {
    revalidatePath(base);
    if (id) revalidatePath(`${base}/${id}`);
  }
}

/** Validate, clean and store the editor's fields. Returns the id, and the addresses to refresh if the article is live. */
async function saveForm(id: number | null, form: BlogPostForm, employeeId: number): Promise<{ id: number; liveSlugs: string[] }> {
  const v = postSchema.parse(form);
  const input = {
    ...v,
    bodyHtml: sanitizeBlogHtml(v.bodyHtml),
    faqs: v.faqs.filter((f) => f.question || f.answer),
    tags: normaliseTags(v.tags),
    authorName: v.authorName || DEFAULT_AUTHOR,
    featuredImageAlt: v.featuredImagePath ? v.featuredImageAlt : '',
    featuredImageCaption: v.featuredImagePath ? v.featuredImageCaption : '',
  };
  if (id === null) return { id: await createPost(input, employeeId), liveSlugs: [] };
  const { status, oldSlug } = await updatePost(id, input, employeeId);
  return { id, liveSlugs: status === 'published' ? [oldSlug, input.slug] : [] };
}

/** siteRefreshed: false means the website couldn't be told; the editor then offers "Refresh site". */
type SiteResult = { siteRefreshed: boolean };

/** Save an article as it is (create when id is null). Never changes its status; a live article updates on the site. */
export async function saveBlogPostAction(id: number | null, form: BlogPostForm): Promise<BlogActionResult<{ id: number } & SiteResult>> {
  try {
    const editor = await requireBlogEditor();
    const saved = await saveForm(id, form, editor.employeeId);
    revalidateLists(saved.id);
    const siteRefreshed = saved.liveSlugs.length ? await refreshWebsiteBlog(saved.liveSlugs) : true;
    return { success: true, id: saved.id, siteRefreshed };
  } catch (error) {
    return failure(error, 'Could not save the article');
  }
}

const idSchema = z.number().int().positive();

/**
 * Publish. From the editor, pass the form so the latest changes are saved
 * first (the article is created if it's new); from the list, pass only the id.
 * The stored article must have a title, slug, excerpt, body text and category,
 * plus alt text if it has a featured image.
 */
export async function publishBlogPostAction(
  id: number | null,
  form?: BlogPostForm,
): Promise<BlogActionResult<{ id: number; url: string; publishedAt: string } & SiteResult>> {
  try {
    const editor = await requireBlogEditor();
    let postId: number;
    let previousSlugs: string[] = [];
    if (form) {
      const saved = await saveForm(id, form, editor.employeeId);
      postId = saved.id;
      previousSlugs = saved.liveSlugs;
    } else {
      postId = idSchema.parse(id);
    }
    const { slug, publishedAt } = await publishPost(postId, editor.employeeId);
    revalidateLists(postId);
    const siteRefreshed = await refreshWebsiteBlog([...previousSlugs, slug]);
    return { success: true, id: postId, url: articleUrl(slug), publishedAt, siteRefreshed };
  } catch (error) {
    return failure(error, 'Could not publish the article');
  }
}

/** Hide a published article from the website. It stays saved. */
export async function unpublishBlogPostAction(id: number): Promise<BlogActionResult<SiteResult>> {
  try {
    const editor = await requireBlogEditor();
    const { slug } = await unpublishPost(idSchema.parse(id), editor.employeeId);
    revalidateLists(id);
    return { success: true, siteRefreshed: await refreshWebsiteBlog([slug]) };
  } catch (error) {
    return failure(error, 'Could not unpublish the article');
  }
}

/** The "Refresh site" button: asks the website to reload every blog page now. */
export async function refreshBlogSiteAction(): Promise<BlogActionResult> {
  try {
    await requireBlogEditor();
    if (!(await refreshWebsiteBlog())) return { success: false, error: 'The website could not be reached. It will update by itself within about an hour.' };
    return { success: true };
  } catch (error) {
    return failure(error, 'Could not refresh the website');
  }
}

/** A private link to the article in the real website design, valid for 1 hour. */
export async function createBlogPreviewLinkAction(id: number): Promise<BlogActionResult<{ url: string }>> {
  try {
    await requireBlogEditor();
    const postId = idSchema.parse(id);
    if (!(await getPostSlug(postId))) return { success: false, error: 'This article no longer exists.' };
    return { success: true, url: previewUrl(await createPreviewToken(postId)) };
  } catch (error) {
    return failure(error, 'Could not create the preview link');
  }
}

/** Delete hides the article everywhere; the row is kept in the database. */
export async function deleteBlogPostAction(id: number): Promise<BlogActionResult<SiteResult>> {
  try {
    const editor = await requireBlogEditor();
    const was = await softDeletePost(idSchema.parse(id), editor.employeeId);
    revalidateLists(id);
    const siteRefreshed = was?.status === 'published' ? await refreshWebsiteBlog([was.slug]) : true;
    return { success: true, siteRefreshed };
  } catch (error) {
    return failure(error, 'Could not delete the article');
  }
}

export async function createBlogCategoryAction(name: string): Promise<BlogActionResult<{ category: BlogCategory }>> {
  try {
    const editor = await requireBlogEditor();
    const clean = z.string().trim().min(1, 'Enter a category name').max(60, 'Category name is too long (max 60 characters)').parse(name);
    const category = await createCategory(clean, editor.employeeId);
    return { success: true, category };
  } catch (error) {
    return failure(error, 'Could not add the category');
  }
}

const EXTENSION: Record<(typeof BLOG_IMAGE_TYPES)[number], string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

/** A one-time link the browser uploads the image to directly. */
export async function createBlogImageUploadAction(file: { type: string; size: number }): Promise<
  BlogActionResult<{ path: string; uploadUrl: string; publicUrl: string }>
> {
  try {
    await requireBlogEditor();
    if (!(BLOG_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      return { success: false, error: 'Images must be JPG, PNG, WebP or AVIF.' };
    }
    if (!Number.isFinite(file.size) || file.size <= 0 || file.size > BLOG_IMAGE_MAX_BYTES) {
      return { success: false, error: 'Images can be up to 5 MB.' };
    }
    const upload = await createImageUpload(EXTENSION[file.type as keyof typeof EXTENSION]);
    return { success: true, ...upload };
  } catch (error) {
    return failure(error, 'Could not start the image upload');
  }
}
