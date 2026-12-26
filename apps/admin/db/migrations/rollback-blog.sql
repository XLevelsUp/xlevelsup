-- Rollback: removes everything create-blog.sql added, and nothing else.
--
-- WARNING: this deletes every blog article, category and access row. Only run
-- it before the blog goes live, or after exporting the articles. ERP tables
-- are not touched.
--
-- Images: the blog-images bucket is removed only if it is empty. If it still
-- has images, delete them first in Supabase Studio → Storage → blog-images
-- (Supabase does not allow deleting storage files from SQL), then run the
-- last statement again.
--
-- Run manually in the Supabase SQL Editor.

BEGIN;

DROP TABLE IF EXISTS blog_slug_redirects;
DROP TABLE IF EXISTS blog_posts;
DROP TABLE IF EXISTS blog_categories;
DROP TABLE IF EXISTS blog_access;
DROP FUNCTION IF EXISTS blog_touch_updated_at();

COMMIT;

-- Removes the bucket only when empty (otherwise it fails harmlessly; see above).
DELETE FROM storage.buckets
WHERE id = 'blog-images'
  AND NOT EXISTS (SELECT 1 FROM storage.objects WHERE bucket_id = 'blog-images');
