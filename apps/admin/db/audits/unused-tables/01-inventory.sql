-- ============================================================================
-- XLU ERP · Unused-tables audit · Step 1: inventory           (READ-ONLY)
-- ============================================================================
--
-- Run in the Supabase SQL Editor (XLevelsUp project). It changes nothing: it
-- is a single SELECT that returns one row with one JSON value, "inventory".
-- Copy that value and paste it back to Claude.
--
-- What it lists, for every table outside Supabase's own schemas:
--   - exact row count, size, newest created_at/updated_at value
--   - write/read activity since statistics were last reset
--   - who can reach it with the public keys (anon / authenticated), RLS, policies
--   - foreign keys in and out, views built on it, triggers on it
--   - database functions and scheduled (pg_cron) jobs that mention it
-- plus every function (with who may EXECUTE it), view, unowned sequence,
-- schema and extension.
--
-- Deliberately NOT included: any row data, function bodies (except functions
-- whose name looks like a raw-SQL runner such as exec_sql, which the audit
-- needs to assess), and the text of scheduled jobs (it can hold secrets);
-- for jobs only the tables, functions and API paths they touch are shown.
--
-- Cost: one count(*) and one max() per table. Fine at XLU's size.
-- ============================================================================

WITH
sys_schemas(nspname) AS (
  VALUES ('pg_catalog'), ('information_schema'), ('pg_toast'), ('auth'), ('storage'),
         ('realtime'), ('_realtime'), ('supabase_functions'), ('supabase_migrations'),
         ('extensions'), ('graphql'), ('graphql_public'), ('vault'), ('pgsodium'),
         ('pgsodium_masks'), ('net'), ('cron'), ('pgbouncer'), ('_analytics'), ('pgtle')
),

-- Every user table (plain or partitioned), excluding extension-owned ones.
tbl AS (
  SELECT c.oid, n.nspname AS schema, c.relname AS name, c.relrowsecurity AS rls,
         obj_description(c.oid, 'pg_class') AS comment,
         (SELECT count(*) FROM pg_attribute a
           WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped) AS ncols
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relkind IN ('r', 'p')
    AND n.nspname NOT IN (SELECT nspname FROM sys_schemas)
    AND n.nspname NOT LIKE 'pg\_%'
    AND NOT EXISTS (SELECT 1 FROM pg_depend d
                     WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e')
),

-- Every user function / procedure, excluding extension-owned ones.
fn AS (
  SELECT p.oid, n.nspname AS schema, p.proname AS name,
         pg_get_function_identity_arguments(p.oid) AS args,
         p.prokind AS kind, l.lanname AS lang, p.prosecdef AS security_definer,
         p.prosrc AS src
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  JOIN pg_language l ON l.oid = p.prolang
  WHERE n.nspname NOT IN (SELECT nspname FROM sys_schemas)
    AND n.nspname NOT LIKE 'pg\_%'
    AND NOT EXISTS (SELECT 1 FROM pg_depend d
                     WHERE d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e')
),

-- Newest timestamp column expression per table, e.g. GREATEST(max(created_at), max(updated_at)).
tbl_ts AS (
  SELECT t.oid,
         'GREATEST(' || string_agg(format('max(%I)', a.attname), ', ' ORDER BY a.attname) || ')' AS expr
  FROM tbl t
  JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum > 0 AND NOT a.attisdropped
  WHERE a.attname IN ('created_at', 'updated_at', 'inserted_at', 'logged_at', 'reviewed_at')
    AND a.atttypid IN ('timestamptz'::regtype, 'timestamp'::regtype, 'date'::regtype)
  GROUP BY t.oid
),

tbl_full AS (
  SELECT t.*,
         (xpath('/row/c/text()',
                query_to_xml(format('SELECT count(*) AS c FROM %I.%I', t.schema, t.name),
                             false, true, '')))[1]::text::bigint AS row_count,
         CASE WHEN ts.expr IS NOT NULL THEN
           (xpath('/row/m/text()',
                  query_to_xml(format('SELECT (%s)::text AS m FROM %I.%I', ts.expr, t.schema, t.name),
                               false, true, '')))[1]::text
         END AS newest_row_ts,
         pg_total_relation_size(t.oid) AS bytes
  FROM tbl t
  LEFT JOIN tbl_ts ts ON ts.oid = t.oid
)

SELECT jsonb_build_object(
  'meta', jsonb_build_object(
    'generated_at', now(),
    'server', current_setting('server_version'),
    'database_size', pg_size_pretty(pg_database_size(current_database())),
    'stats_reset', (SELECT stats_reset FROM pg_stat_database WHERE datname = current_database()),
    'server_started', pg_postmaster_start_time()
  ),

  'schemas', (
    SELECT jsonb_agg(jsonb_build_object(
             'schema', n.nspname,
             'tables', (SELECT count(*) FROM tbl t WHERE t.schema = n.nspname))
           ORDER BY n.nspname)
    FROM pg_namespace n
    WHERE n.nspname NOT IN (SELECT nspname FROM sys_schemas)
      AND n.nspname NOT LIKE 'pg\_%'
  ),

  'extensions', (SELECT jsonb_agg(e.extname || ' ' || e.extversion ORDER BY e.extname) FROM pg_extension e),

  'tables', (
    SELECT jsonb_agg(jsonb_build_object(
      'table', t.schema || '.' || t.name,
      'rows', t.row_count,
      'size', pg_size_pretty(t.bytes),
      'newest_row_ts', t.newest_row_ts,
      'columns', t.ncols,
      'activity', jsonb_build_object(
        'ins', s.n_tup_ins, 'upd', s.n_tup_upd, 'del', s.n_tup_del,
        'seq_scan', s.seq_scan, 'idx_scan', s.idx_scan,
        'last_autoanalyze', s.last_autoanalyze, 'last_autovacuum', s.last_autovacuum),
      'rls', t.rls,
      'anon', concat_ws('',
                CASE WHEN has_table_privilege('anon', t.oid, 'SELECT') THEN 'r' END,
                CASE WHEN has_table_privilege('anon', t.oid, 'INSERT, UPDATE, DELETE') THEN 'w' END),
      'authenticated', concat_ws('',
                CASE WHEN has_table_privilege('authenticated', t.oid, 'SELECT') THEN 'r' END,
                CASE WHEN has_table_privilege('authenticated', t.oid, 'INSERT, UPDATE, DELETE') THEN 'w' END),
      'policies', (
        SELECT jsonb_agg(jsonb_build_object(
                 'name', pol.polname,
                 'cmd', pol.polcmd::text,
                 'roles', (SELECT jsonb_agg(CASE WHEN r = 0::oid THEN 'public' ELSE pg_get_userbyid(r) END)
                             FROM unnest(pol.polroles) AS r),
                 'using', left(pg_get_expr(pol.polqual, pol.polrelid), 120)))
        FROM pg_policy pol WHERE pol.polrelid = t.oid),
      'fk_out', (
        SELECT jsonb_agg(con.confrelid::regclass::text ORDER BY con.confrelid::regclass::text)
        FROM pg_constraint con WHERE con.conrelid = t.oid AND con.contype = 'f'),
      'fk_in', (
        SELECT jsonb_agg(con.conrelid::regclass::text || ' (' || con.conname || ', on delete ' || con.confdeltype::text || ')'
                         ORDER BY con.conrelid::regclass::text, con.conname)
        FROM pg_constraint con
        WHERE con.confrelid = t.oid AND con.contype = 'f' AND con.conrelid <> t.oid),
      'views', (
        SELECT jsonb_agg(DISTINCT v.oid::regclass::text)
        FROM pg_depend d
        JOIN pg_rewrite rw ON rw.oid = d.objid
        JOIN pg_class v ON v.oid = rw.ev_class
        WHERE d.classid = 'pg_rewrite'::regclass AND d.refclassid = 'pg_class'::regclass
          AND d.refobjid = t.oid AND v.oid <> t.oid),
      'triggers', (
        SELECT jsonb_agg(tg.tgname || ' -> ' || p.proname || CASE WHEN tg.tgenabled = 'D' THEN ' (disabled)' ELSE '' END)
        FROM pg_trigger tg JOIN pg_proc p ON p.oid = tg.tgfoid
        WHERE tg.tgrelid = t.oid AND NOT tg.tgisinternal),
      'functions_mentioning', (
        SELECT jsonb_agg(DISTINCT f.schema || '.' || f.name)
        FROM fn f WHERE f.src ~* ('\m' || t.name || '\M')),
      'comment', left(t.comment, 160)
    ) ORDER BY t.schema, t.name)
    FROM tbl_full t
    LEFT JOIN pg_stat_user_tables s ON s.relid = t.oid
  ),

  'functions', (
    SELECT jsonb_agg(jsonb_build_object(
      'fn', f.schema || '.' || f.name || '(' || f.args || ')',
      'kind', f.kind::text,
      'lang', f.lang,
      'security_definer', f.security_definer,
      'anon_exec', has_function_privilege('anon', f.oid, 'EXECUTE'),
      'authenticated_exec', has_function_privilege('authenticated', f.oid, 'EXECUTE'),
      'tables_mentioned', (
        SELECT jsonb_agg(t.name ORDER BY t.name) FROM tbl t WHERE f.src ~* ('\m' || t.name || '\M')),
      'called_by_functions', (
        SELECT jsonb_agg(DISTINCT g.name) FROM fn g
        WHERE g.oid <> f.oid AND g.src ~* ('\m' || f.name || '\M')),
      'trigger_on', (
        SELECT jsonb_agg(tg.tgrelid::regclass::text) FROM pg_trigger tg
        WHERE tg.tgfoid = f.oid AND NOT tg.tgisinternal),
      'body', CASE WHEN f.name ~* '(exec|sql|query|eval|run_)' THEN left(f.src, 1500) END
    ) ORDER BY f.schema, f.name)
    FROM fn f
  ),

  'views', (
    SELECT jsonb_agg(jsonb_build_object(
      'view', v.oid::regclass::text,
      'kind', v.relkind::text,
      'anon', has_table_privilege('anon', v.oid, 'SELECT'),
      'depends_on', (
        SELECT jsonb_agg(DISTINCT d.refobjid::regclass::text)
        FROM pg_rewrite rw JOIN pg_depend d ON d.objid = rw.oid
        WHERE rw.ev_class = v.oid AND d.classid = 'pg_rewrite'::regclass
          AND d.refclassid = 'pg_class'::regclass AND d.refobjid <> v.oid)
    ) ORDER BY v.oid::regclass::text)
    FROM pg_class v JOIN pg_namespace n ON n.oid = v.relnamespace
    WHERE v.relkind IN ('v', 'm')
      AND n.nspname NOT IN (SELECT nspname FROM sys_schemas)
      AND n.nspname NOT LIKE 'pg\_%'
  ),

  -- Sequences no column owns. Often leftovers; sometimes used by a function.
  'unowned_sequences', (
    SELECT jsonb_agg(jsonb_build_object(
      'sequence', c.oid::regclass::text,
      'mentioned_by_functions', (SELECT jsonb_agg(DISTINCT f.name) FROM fn f WHERE f.src ~* ('\m' || c.relname || '\M'))))
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind = 'S'
      AND n.nspname NOT IN (SELECT nspname FROM sys_schemas)
      AND n.nspname NOT LIKE 'pg\_%'
      AND NOT EXISTS (SELECT 1 FROM pg_depend d
                       WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid
                         AND d.refclassid = 'pg_class'::regclass AND d.deptype IN ('a', 'i'))
  ),

  -- Scheduled jobs: never the command text (it can hold secrets), only what it touches.
  'cron_jobs', CASE WHEN to_regclass('cron.job') IS NOT NULL THEN query_to_xml($q$
      SELECT j.jobname, j.schedule, j.active,
             (SELECT string_agg(c.relname, ' ' ORDER BY c.relname)
                FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
               WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm')
                 AND j.command ~* ('\m' || c.relname || '\M')) AS tables_mentioned,
             (SELECT string_agg(DISTINCT p.proname, ' ')
                FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
               WHERE n.nspname = 'public' AND j.command ~* ('\m' || p.proname || '\M')) AS functions_mentioned,
             (j.command ~* 'net\.http') AS calls_http,
             (SELECT string_agg(r.m[1], ' ')
                FROM regexp_matches(j.command, '(/api/[A-Za-z0-9/_-]+)', 'g') AS r(m)) AS api_paths
        FROM cron.job j
       ORDER BY j.jobid
    $q$, true, false, '')::text END
) AS inventory;
