-- Migration: Employee stars, leaderboard and Employee of the Month
--
-- Every eligible employee may give 1 star a day to a colleague; admins
-- (users.role = 'admin', linked through employees.user_id) may give 2, to two
-- different people. A reason of 10-500 characters is required. The "day" and
-- "month" are Asia/Kolkata. Unused stars simply expire.
--
-- Everything that matters is enforced HERE, not in the app:
--   - daily limit: one row per (giver, IST day, slot); slot 2 is admin-only
--   - an admin's two stars go to different people: unique (giver, day, receiver)
--   - no self-stars, reason length, active/eligible giver and receiver
--   - star rows and winner snapshots are append-only
-- so double clicks, two tabs or a direct database call can't get round them.
--
-- Anonymity: employees never see who gave a star or why. RLS is on with no
-- policies, and every privilege is revoked from the public `anon` and
-- `authenticated` roles, so the public anon key can't read these tables or
-- call these functions; only the server (service role) can. None of these
-- tables is added to the supabase_realtime publication.
--
-- Run manually in the Supabase SQL Editor (dev first, never straight to
-- production). Safe to run more than once. Rollback:
-- db/migrations/rollback-employee-stars.sql. The daily winner job is scheduled
-- separately: db/migrations/schedule-employee-of-month.sql.

-- ─── Clock ──────────────────────────────────────────────────────────────────
-- The current time for star rules. Always now() for the app. Only a session
-- logged in as the database owner (`postgres`, i.e. the SQL Editor) may set
-- `xlu.star_clock` to test day and month boundaries — the app connects through
-- PostgREST as `authenticator`, so it can never move this clock.
CREATE OR REPLACE FUNCTION star_now()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN session_user = 'postgres'
     AND NULLIF(current_setting('xlu.star_clock', true), '') IS NOT NULL
    THEN current_setting('xlu.star_clock', true)::timestamptz
    ELSE now()
  END
$$;

-- Today's date in India.
CREATE OR REPLACE FUNCTION star_today()
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT (star_now() AT TIME ZONE 'Asia/Kolkata')::date
$$;

-- ─── Who takes part ─────────────────────────────────────────────────────────
-- Active, not suspended, and not a freelancer (the portal limits freelancers
-- to the Attendance screen). Interns and temporary staff take part.
CREATE OR REPLACE FUNCTION star_is_participant(p_employee INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM employees e
    WHERE e.id = p_employee
      AND e.status = 'active'
      AND COALESCE(e.account_status, 'active') <> 'suspended'
      AND e.employment_type <> 'freelancer'
  )
$$;

-- Stars this employee may give per day: 0 if they can't take part, 2 for an
-- admin login linked to the employee record, otherwise 1. Same definition of
-- "admin" as the approval flow (lib/erp/approver.ts ADMIN_APPROVER_ROLES).
CREATE OR REPLACE FUNCTION star_daily_allowance(p_employee INTEGER)
RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN NOT star_is_participant(p_employee) THEN 0
    WHEN EXISTS (
      SELECT 1
      FROM employees e
      JOIN users u ON u.id = e.user_id
      WHERE e.id = p_employee AND u.role = 'admin'
    ) THEN 2
    ELSE 1
  END
$$;

-- ─── Stars ──────────────────────────────────────────────────────────────────
-- ON DELETE RESTRICT: star history is kept, so an employee who gave or
-- received a star is deactivated rather than deleted.
CREATE TABLE IF NOT EXISTS employee_stars (
    id BIGSERIAL PRIMARY KEY,
    giver_employee_id INTEGER NOT NULL,
    receiver_employee_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    star_date DATE NOT NULL,
    slot SMALLINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT employee_stars_giver_fkey
        FOREIGN KEY (giver_employee_id) REFERENCES employees(id) ON DELETE RESTRICT,
    CONSTRAINT employee_stars_receiver_fkey
        FOREIGN KEY (receiver_employee_id) REFERENCES employees(id) ON DELETE RESTRICT,
    CONSTRAINT employee_stars_not_self
        CHECK (giver_employee_id <> receiver_employee_id),
    -- Stored trimmed; 10-500 characters once trimmed.
    CONSTRAINT employee_stars_reason_length
        CHECK (reason = btrim(reason, E' \t\n\r\f') AND char_length(reason) BETWEEN 10 AND 500),
    CONSTRAINT employee_stars_slot_range
        CHECK (slot IN (1, 2)),
    -- The daily limit: at most one star per slot per giver per IST day.
    CONSTRAINT employee_stars_one_per_slot
        UNIQUE (giver_employee_id, star_date, slot),
    -- An admin's two stars on a day go to different people.
    CONSTRAINT employee_stars_distinct_receiver
        UNIQUE (giver_employee_id, star_date, receiver_employee_id)
);

COMMENT ON TABLE employee_stars IS
  'Peer recognition stars. Append-only. giver_employee_id and reason are admin-only: never return them to an employee.';

-- Monthly totals and the leaderboard scan by date then receiver; "my stars"
-- by receiver then date. Daily-limit checks use the giver-first unique index.
CREATE INDEX IF NOT EXISTS idx_employee_stars_date_receiver
    ON employee_stars(star_date, receiver_employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_stars_receiver_date
    ON employee_stars(receiver_employee_id, star_date);

-- Every insert, however it arrives, is checked and dated here: the date and
-- time always come from the database clock, never from the caller.
CREATE OR REPLACE FUNCTION employee_stars_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.star_date := star_today();
  NEW.created_at := star_now();
  NEW.reason := btrim(COALESCE(NEW.reason, ''), E' \t\n\r\f');

  IF NEW.giver_employee_id = NEW.receiver_employee_id THEN
    RAISE EXCEPTION USING ERRCODE = 'XS003', MESSAGE = 'You can''t give a star to yourself.';
  END IF;
  IF char_length(NEW.reason) < 10 OR char_length(NEW.reason) > 500 THEN
    RAISE EXCEPTION USING ERRCODE = 'XS004', MESSAGE = 'The reason must be 10 to 500 characters.';
  END IF;
  IF NOT star_is_participant(NEW.giver_employee_id) THEN
    RAISE EXCEPTION USING ERRCODE = 'XS001', MESSAGE = 'Your account can''t give stars.';
  END IF;
  IF NOT star_is_participant(NEW.receiver_employee_id) THEN
    RAISE EXCEPTION USING ERRCODE = 'XS002', MESSAGE = 'That person can''t receive stars.';
  END IF;
  IF NEW.slot > star_daily_allowance(NEW.giver_employee_id) THEN
    RAISE EXCEPTION USING ERRCODE = 'XS005', MESSAGE = 'You have no stars left today.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_employee_stars_before_insert ON employee_stars;
CREATE TRIGGER trg_employee_stars_before_insert
    BEFORE INSERT ON employee_stars
    FOR EACH ROW EXECUTE FUNCTION employee_stars_before_insert();

-- Append-only: shared by the star table and the winner snapshots.
CREATE OR REPLACE FUNCTION star_records_are_append_only()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION USING
    ERRCODE = 'XS009',
    MESSAGE = format('%s is append-only: rows can''t be changed or deleted.', TG_TABLE_NAME);
END;
$$;

DROP TRIGGER IF EXISTS trg_employee_stars_append_only ON employee_stars;
CREATE TRIGGER trg_employee_stars_append_only
    BEFORE UPDATE OR DELETE ON employee_stars
    FOR EACH ROW EXECUTE FUNCTION star_records_are_append_only();

DROP TRIGGER IF EXISTS trg_employee_stars_no_truncate ON employee_stars;
CREATE TRIGGER trg_employee_stars_no_truncate
    BEFORE TRUNCATE ON employee_stars
    FOR EACH STATEMENT EXECUTE FUNCTION star_records_are_append_only();

-- ─── Giving a star ──────────────────────────────────────────────────────────
-- The only way the app gives a star. p_giver comes from the server's verified
-- session, never from the browser. A per-giver transaction lock makes two
-- simultaneous requests queue, so the second sees the first's star and is
-- refused; the unique constraints are the backstop.
CREATE OR REPLACE FUNCTION give_star(p_giver INTEGER, p_receiver INTEGER, p_reason TEXT)
RETURNS TABLE (star_id BIGINT, stars_remaining INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_today DATE;
  v_allowance INTEGER;
  v_used INTEGER;
  v_id BIGINT;
BEGIN
  -- 7311 is an arbitrary namespace for star locks.
  PERFORM pg_advisory_xact_lock(7311, p_giver);

  v_today := star_today();
  v_allowance := star_daily_allowance(p_giver);
  IF v_allowance = 0 THEN
    RAISE EXCEPTION USING ERRCODE = 'XS001', MESSAGE = 'Your account can''t give stars.';
  END IF;

  SELECT count(*) INTO v_used
  FROM employee_stars s
  WHERE s.giver_employee_id = p_giver AND s.star_date = v_today;

  IF v_used >= v_allowance THEN
    RAISE EXCEPTION USING ERRCODE = 'XS005', MESSAGE = 'You have no stars left today.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM employee_stars s
    WHERE s.giver_employee_id = p_giver
      AND s.star_date = v_today
      AND s.receiver_employee_id = p_receiver
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'XS006', MESSAGE = 'You''ve already given this person a star today.';
  END IF;

  INSERT INTO employee_stars (giver_employee_id, receiver_employee_id, reason, star_date, slot)
  VALUES (p_giver, p_receiver, p_reason, v_today, v_used + 1)
  RETURNING id INTO v_id;

  RETURN QUERY SELECT v_id, v_allowance - v_used - 1;
END;
$$;

-- Today's stars for one giver: allowance, used and remaining.
CREATE OR REPLACE FUNCTION star_allowance_today(p_employee INTEGER)
RETURNS TABLE (allowance INTEGER, used INTEGER, remaining INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH a AS (SELECT star_daily_allowance(p_employee) AS allowance),
       u AS (
         SELECT count(*)::int AS used
         FROM employee_stars s
         WHERE s.giver_employee_id = p_employee AND s.star_date = star_today()
       )
  SELECT a.allowance, u.used, GREATEST(a.allowance - u.used, 0)
  FROM a, u
$$;

-- Recipient-safe view of one employee's stars: a count per IST date. No giver,
-- no reason, no time of day. This is what the employee's own page reads.
CREATE OR REPLACE FUNCTION star_received_by_date(p_employee INTEGER)
RETURNS TABLE (star_date DATE, stars INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT s.star_date, count(*)::int
  FROM employee_stars s
  WHERE s.receiver_employee_id = p_employee
  GROUP BY s.star_date
  ORDER BY s.star_date DESC
$$;

-- Ranking for one IST month (p_month = any day in it). Active participants
-- only: someone deactivated keeps their history but leaves the board. The
-- app shows employees the totals only; unique_givers is for admins and the
-- winner tie-break.
CREATE OR REPLACE FUNCTION star_leaderboard(p_month DATE)
RETURNS TABLE (
  employee_id INTEGER,
  employee_name TEXT,
  employee_code TEXT,
  total_stars INTEGER,
  unique_givers INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT e.id, e.name::text, e.employee_id::text,
         count(*)::int, count(DISTINCT s.giver_employee_id)::int
  FROM employee_stars s
  JOIN employees e ON e.id = s.receiver_employee_id
  WHERE s.star_date >= date_trunc('month', p_month)::date
    AND s.star_date < (date_trunc('month', p_month) + interval '1 month')::date
    AND star_is_participant(e.id)
  GROUP BY e.id, e.name, e.employee_id
  ORDER BY count(*) DESC, count(DISTINCT s.giver_employee_id) DESC, e.name
$$;

-- ─── Employee of the Month ──────────────────────────────────────────────────
-- One row per finalised month, including months with no winner, so a rerun
-- knows the month is done and never changes it.
CREATE TABLE IF NOT EXISTS star_month_finalisations (
    month DATE PRIMARY KEY,
    total_stars INTEGER NOT NULL,
    winner_count INTEGER NOT NULL,
    finalised_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT star_month_finalisations_first_of_month
        CHECK (month = date_trunc('month', month)::date)
);

-- Immutable snapshot: name, code and counts as they were when finalised.
CREATE TABLE IF NOT EXISTS employee_of_the_month (
    id BIGSERIAL PRIMARY KEY,
    month DATE NOT NULL,
    employee_id INTEGER NOT NULL,
    employee_name TEXT NOT NULL,
    employee_code TEXT NOT NULL,
    total_stars INTEGER NOT NULL,
    unique_givers INTEGER NOT NULL,
    is_joint BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT employee_of_the_month_month_fkey
        FOREIGN KEY (month) REFERENCES star_month_finalisations(month) ON DELETE RESTRICT,
    CONSTRAINT employee_of_the_month_employee_fkey
        FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT,
    CONSTRAINT employee_of_the_month_unique UNIQUE (month, employee_id)
);

CREATE INDEX IF NOT EXISTS idx_employee_of_the_month_month
    ON employee_of_the_month(month DESC);

DROP TRIGGER IF EXISTS trg_star_month_finalisations_append_only ON star_month_finalisations;
CREATE TRIGGER trg_star_month_finalisations_append_only
    BEFORE UPDATE OR DELETE ON star_month_finalisations
    FOR EACH ROW EXECUTE FUNCTION star_records_are_append_only();

DROP TRIGGER IF EXISTS trg_employee_of_the_month_append_only ON employee_of_the_month;
CREATE TRIGGER trg_employee_of_the_month_append_only
    BEFORE UPDATE OR DELETE ON employee_of_the_month
    FOR EACH ROW EXECUTE FUNCTION star_records_are_append_only();

-- Finalise every finished IST month that isn't finalised yet, from the month
-- of the first star up to last month. Safe to run any number of times, and at
-- the same time: claiming a month is an INSERT ... ON CONFLICT DO NOTHING, so
-- only one run writes its winners.
--
-- Winner: most stars; tie broken by most unique givers; still tied, joint
-- winners. A month with no stars (or none to active participants) has none.
-- Returns the months this run finalised. Past months can't gain stars (the
-- insert trigger always dates a star today), so the ranking read here is final.
CREATE OR REPLACE FUNCTION finalise_employee_of_month()
RETURNS TABLE (finalised_month DATE, winners INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_current_month DATE := date_trunc('month', star_today())::date;
  v_month DATE;
  v_claimed DATE;
  v_total INTEGER;
  v_top_stars INTEGER;
  v_top_givers INTEGER;
  v_winners INTEGER;
BEGIN
  SELECT date_trunc('month', min(s.star_date))::date INTO v_month FROM employee_stars s;
  IF v_month IS NULL THEN
    RETURN;
  END IF;

  WHILE v_month < v_current_month LOOP
    IF NOT EXISTS (SELECT 1 FROM star_month_finalisations f WHERE f.month = v_month) THEN
      SELECT count(*)::int INTO v_total
      FROM employee_stars s
      WHERE s.star_date >= v_month
        AND s.star_date < (v_month + interval '1 month')::date;

      -- The leaderboard is ordered stars, then unique givers: its first row
      -- holds the winning pair, and everyone sharing that pair wins jointly.
      v_top_stars := NULL;
      v_top_givers := NULL;
      SELECT l.total_stars, l.unique_givers INTO v_top_stars, v_top_givers
      FROM star_leaderboard(v_month) l
      LIMIT 1;

      SELECT count(*)::int INTO v_winners
      FROM star_leaderboard(v_month) l
      WHERE l.total_stars = v_top_stars AND l.unique_givers = v_top_givers;

      v_claimed := NULL;
      INSERT INTO star_month_finalisations (month, total_stars, winner_count)
      VALUES (v_month, v_total, v_winners)
      ON CONFLICT ON CONSTRAINT star_month_finalisations_pkey DO NOTHING
      RETURNING star_month_finalisations.month INTO v_claimed;

      IF v_claimed IS NOT NULL THEN
        INSERT INTO employee_of_the_month
          (month, employee_id, employee_name, employee_code, total_stars, unique_givers, is_joint)
        SELECT v_month, l.employee_id, l.employee_name, l.employee_code,
               l.total_stars, l.unique_givers, v_winners > 1
        FROM star_leaderboard(v_month) l
        WHERE l.total_stars = v_top_stars AND l.unique_givers = v_top_givers;

        finalised_month := v_month;
        winners := v_winners;
        RETURN NEXT;
      END IF;
    END IF;

    v_month := (v_month + interval '1 month')::date;
  END LOOP;
END;
$$;

-- ─── Lock it down ───────────────────────────────────────────────────────────
-- RLS on with no policies: the anon key reads nothing. Privileges are revoked
-- too, as a second wall, because Supabase grants new tables to anon and
-- authenticated by default.
ALTER TABLE employee_stars ENABLE ROW LEVEL SECURITY;
ALTER TABLE star_month_finalisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_of_the_month ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON employee_stars, star_month_finalisations, employee_of_the_month
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE employee_stars_id_seq, employee_of_the_month_id_seq
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
  star_now(), star_today(), star_is_participant(INTEGER), star_daily_allowance(INTEGER),
  give_star(INTEGER, INTEGER, TEXT), star_allowance_today(INTEGER),
  star_received_by_date(INTEGER), star_leaderboard(DATE), finalise_employee_of_month(),
  employee_stars_before_insert(), star_records_are_append_only()
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  give_star(INTEGER, INTEGER, TEXT), star_allowance_today(INTEGER),
  star_received_by_date(INTEGER), star_leaderboard(DATE), finalise_employee_of_month()
  TO service_role;
