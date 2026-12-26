-- Migration: Blog (managed in the admin app, shown on xlevelsup.com/blog)
--
-- ADDS ONLY. Nothing existing is altered: no ERP table, column, role, user,
-- policy or storage bucket is changed. Everything new is prefixed `blog_`
-- (plus the new `blog-images` storage bucket).
--
-- What it creates:
--   blog_access          who may manage the blog (employees.id). Seeded with
--                        XLU000 Pranesh S, XLU003 Mahalaxmi N,
--                        XLU004 Nithya Sri V, XLU005 Vinoth Kumar.
--   blog_categories      article categories
--   blog_posts           the articles (draft / published / unpublished)
--   blog_slug_redirects  old article addresses, so changed links still work
--   blog-images          public storage bucket for article images (5 MB max)
--
-- Access: same lock as the ERP tables (see create-employee-stars.sql). RLS is
-- on with no policies and every privilege is revoked from the public `anon`
-- and `authenticated` roles, so the public anon key can't read or write these
-- tables. Only the admin server (service role) can; the website reads
-- published articles through the admin app's public endpoint, never directly.
--
-- Rules enforced HERE, not only in the app:
--   - status is draft, published or unpublished
--   - slugs are lowercase-words-with-hyphens and unique
--   - a published article has a title, excerpt, body, category and publish
--     date, and alt text if it has a featured image
--   - FAQ is a JSON list
--
-- Run manually in the Supabase SQL Editor, AFTER taking a backup
-- (npm run backup-db-json in apps/admin). There is no dev database, so this
-- runs on production: it is one transaction (all or nothing) and safe to run
-- more than once. Undo: db/migrations/rollback-blog.sql.

BEGIN;

-- ─── Who may manage the blog ─────────────────────────────────────────────────
-- One row per person. Points at employees.id because that is the one identity
-- both logins share (employee portal directly, ERP login via employees.user_id).
CREATE TABLE IF NOT EXISTS blog_access (
  employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,
  added_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Categories ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blog_categories (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE CHECK (length(btrim(name)) BETWEEN 1 AND 60),
  slug       TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_by INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Articles ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blog_posts (
  id                     BIGSERIAL PRIMARY KEY,
  status                 TEXT NOT NULL DEFAULT 'draft'
                           CHECK (status IN ('draft', 'published', 'unpublished')),

  -- Content
  title                  TEXT NOT NULL DEFAULT '' CHECK (length(title) <= 200),
  slug                   TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 120),
  excerpt                TEXT CHECK (length(excerpt) <= 400),
  body_html              TEXT,                 -- cleaned HTML shown on the site
  body_json              JSONB,                -- editor document, for re-editing
  faqs                   JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(faqs) = 'array'),

  -- Details
  category_id            BIGINT REFERENCES blog_categories(id) ON DELETE SET NULL,
  tags                   TEXT[] NOT NULL DEFAULT '{}',
  author_name            TEXT NOT NULL DEFAULT 'XLEVELSUP Team' CHECK (length(author_name) <= 80),
  published_at           TIMESTAMPTZ,          -- empty while a draft; set on publish (or a chosen date)

  -- Featured image (paths inside the blog-images bucket)
  featured_image_path    TEXT,
  featured_image_alt     TEXT CHECK (length(featured_image_alt) <= 200),
  featured_image_caption TEXT CHECK (length(featured_image_caption) <= 200),

  -- Search & sharing
  seo_title              TEXT CHECK (length(seo_title) <= 60),
  seo_description        TEXT CHECK (length(seo_description) <= 250),
  og_image_path          TEXT,
  canonical_url          TEXT CHECK (canonical_url IS NULL OR canonical_url ~ '^https://'),

  -- Who and when (information only; anyone on blog_access can do everything)
  created_by             INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  updated_by             INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  published_by           INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at             TIMESTAMPTZ,          -- "Delete" hides it everywhere; the row is kept

  -- A published article must be complete.
  CONSTRAINT blog_posts_publishable CHECK (
    status <> 'published' OR (
      length(btrim(title)) > 0
      AND length(btrim(coalesce(excerpt, ''))) > 0
      AND length(btrim(coalesce(body_html, ''))) > 0
      AND category_id IS NOT NULL
      AND published_at IS NOT NULL
      AND (featured_image_path IS NULL OR length(btrim(coalesce(featured_image_alt, ''))) > 0)
    )
  )
);

-- The website's two queries: newest published first, and by category.
CREATE INDEX IF NOT EXISTS blog_posts_live_idx
  ON blog_posts (published_at DESC) WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS blog_posts_category_idx
  ON blog_posts (category_id) WHERE deleted_at IS NULL;

-- ─── Old addresses → current article ─────────────────────────────────────────
-- When a published article's slug changes, the old slug is kept here so old
-- links redirect to the new one.
CREATE TABLE IF NOT EXISTS blog_slug_redirects (
  old_slug   TEXT PRIMARY KEY CHECK (old_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  post_id    BIGINT NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Keep updated_at current ─────────────────────────────────────────────────
-- Blog-only function (no shared helper exists, and this name can't clash).
CREATE OR REPLACE FUNCTION blog_touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS blog_posts_touch_updated_at ON blog_posts;
CREATE TRIGGER blog_posts_touch_updated_at
  BEFORE UPDATE ON blog_posts
  FOR EACH ROW EXECUTE FUNCTION blog_touch_updated_at();

-- ─── Lock: server only ───────────────────────────────────────────────────────
ALTER TABLE blog_access         ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_categories     ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts          ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_slug_redirects ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON blog_access, blog_categories, blog_posts, blog_slug_redirects
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE blog_categories_id_seq, blog_posts_id_seq
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION blog_touch_updated_at() FROM PUBLIC, anon, authenticated;

-- ─── Image bucket ────────────────────────────────────────────────────────────
-- Public READ only (article images must load on the website). Uploads,
-- replacements and deletes happen through the admin server; no storage
-- policies are added, so nobody else can write here. The existing private
-- buckets (payslips, expense-receipts) are not touched.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('blog-images', 'blog-images', true, 5242880,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
ON CONFLICT (id) DO NOTHING;

-- ─── The four people with blog access ────────────────────────────────────────
INSERT INTO blog_access (employee_id)
SELECT id FROM employees WHERE employee_id IN ('XLU000', 'XLU003', 'XLU004', 'XLU005')
ON CONFLICT (employee_id) DO NOTHING;

COMMIT;

-- ─── Check it worked (run after COMMIT; read-only) ──────────────────────────
-- 1. Should list exactly Pranesh S, Mahalaxmi N, Nithya Sri V and Vinoth Kumar:
--    SELECT e.employee_id, e.name FROM blog_access b JOIN employees e ON e.id = b.employee_id ORDER BY e.employee_id;
-- 2. Should return 4 rows (blog_access, blog_categories, blog_posts, blog_slug_redirects):
--    SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'blog\_%';
-- 3. Should show blog-images with public = true:
--    SELECT id, public, file_size_limit FROM storage.buckets WHERE id = 'blog-images';
