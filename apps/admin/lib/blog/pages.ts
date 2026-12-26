/**
 * Data loading shared by the /erp/blog and /employee/blog pages. Access is
 * checked by the pages themselves before calling these.
 */

import { listCategories, listPosts, getPost } from './posts';
import { BLOG_STATUSES, type BlogCategory, type BlogPost, type BlogPostSummary, type BlogStatus } from './types';

const NOT_READY = 'The blog database tables could not be read. If the blog setup script (db/migrations/create-blog.sql) has not been run yet, ask the CTO to run it.';

export async function loadBlogList(params: { q?: string; status?: string; category?: string }): Promise<{
  posts: BlogPostSummary[];
  categories: BlogCategory[];
  loadError?: string;
}> {
  const status = (BLOG_STATUSES as readonly string[]).includes(params.status ?? '') ? (params.status as BlogStatus) : undefined;
  const categoryId = Number(params.category);
  try {
    const [posts, categories] = await Promise.all([
      listPosts({
        q: params.q?.trim().slice(0, 100) || undefined,
        status,
        categoryId: Number.isInteger(categoryId) && categoryId > 0 ? categoryId : undefined,
      }),
      listCategories(),
    ]);
    return { posts, categories };
  } catch (error) {
    console.error('[blog] list failed:', (error as { code?: string })?.code ?? (error instanceof Error ? error.message : 'unknown'));
    return { posts: [], categories: [], loadError: NOT_READY };
  }
}

/** null post = "new article". Throws if the id is not a real, live article (callers show 404). */
export async function loadBlogEditor(id: string | null): Promise<{ post: BlogPost | null; categories: BlogCategory[] } | 'not-found'> {
  if (id !== null && !/^\d{1,12}$/.test(id)) return 'not-found';
  const [post, categories] = await Promise.all([id === null ? Promise.resolve(null) : getPost(Number(id)), listCategories()]);
  if (id !== null && !post) return 'not-found';
  return { post, categories };
}
