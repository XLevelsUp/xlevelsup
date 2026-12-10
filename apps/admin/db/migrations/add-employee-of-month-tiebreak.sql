-- Migration: Employee of the Month always has exactly one winner
--
-- Before: a tie on stars was broken by unique givers, and a tie on both made
-- joint winners. Now: during the month, ties for 1st are fine. Once the month
-- has ended, a tie for 1st on stars waits for an admin to give one of the tied
-- people an extra "tie-break" star; that star decides the single winner. The
-- unique-givers rule no longer decides anything.
--
-- What this changes:
--   - new table star_month_tiebreaks: at most one tie-break star per month,
--     append-only, with who gave it and why (admin-only, like the Star Log)
--   - star_leaderboard and star_received_by_date count the tie-break star, so
--     the winner's total includes it everywhere
--   - finalise_employee_of_month leaves a month with a tie for 1st unfinalised
--     (it waits) instead of recording joint winners
--   - award_tiebreak_star: the only way to give one; checks the month has
--     ended, isn't finalised, is tied, and that the receiver is one of the
--     tied people; then finalises the month straight away
--   - star_months_awaiting_tiebreak: the tied months and their contenders
--
-- Months finalised before this runs (including any joint winners) stay as
-- they are: those records are append-only.
--
-- Run manually in the Supabase SQL Editor after create-employee-stars.sql
-- (dev first). Safe to run more than once. Tests:
-- db/tests/employee-stars.test.sql. Rollback:
-- db/migrations/rollback-employee-of-month-tiebreak.sql.

-- ─── Tie-break stars ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS star_month_tiebreaks (
    month DATE PRIMARY KEY,
    receiver_employee_id INTEGER NOT NULL,
    awarded_by_employee_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT star_month_tiebreaks_first_of_month
        CHECK (month = date_trunc('month', month)::date),
    CONSTRAINT star_month_tiebreaks_receiver_fkey
        FOREIGN KEY (receiver_employee_id) REFERENCES employees(id) ON DELETE RESTRICT,
    CONSTRAINT star_month_tiebreaks_awarded_by_fkey
        FOREIGN KEY (awarded_by_employee_id) REFERENCES employees(id) ON DELETE RESTRICT,
    CONSTRAINT star_month_tiebreaks_not_self
        CHECK (receiver_employee_id <> awarded_by_employee_id),
    CONSTRAINT star_month_tiebreaks_reason_length
        CHECK (reason = btrim(reason, E' \t\n\r\f') AND char_length(reason) BETWEEN 10 AND 500)
);

COMMENT ON TABLE star_month_tiebreaks IS
  'One extra star per month, given by an admin to settle a tie for Employee of the Month. Append-only. awarded_by_employee_id and reason are admin-only.';

DROP TRIGGER IF EXISTS trg_star_month_tiebreaks_append_only ON star_month_tiebreaks;
CREATE TRIGGER trg_star_month_tiebreaks_append_only
    BEFORE UPDATE OR DELETE ON star_month_tiebreaks
    FOR EACH ROW EXECUTE FUNCTION star_records_are_append_only();

DROP TRIGGER IF EXISTS trg_star_month_tiebreaks_no_truncate ON star_month_tiebreaks;
CREATE TRIGGER trg_star_month_tiebreaks_no_truncate
    BEFORE TRUNCATE ON star_month_tiebreaks
    FOR EACH STATEMENT EXECUTE FUNCTION star_records_are_append_only();

-- ─── Counting the tie-break star ────────────────────────────────────────────
-- Same columns and order as before. The tie-break star counts as one more
-- star for its receiver in that month; unique_givers is kept for the admin
-- view only and no longer decides the winner.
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
  WITH received AS (
    SELECT s.receiver_employee_id AS receiver, s.giver_employee_id AS giver
    FROM employee_stars s
    WHERE s.star_date >= date_trunc('month', p_month)::date
      AND s.star_date < (date_trunc('month', p_month) + interval '1 month')::date
    UNION ALL
    SELECT tb.receiver_employee_id, tb.awarded_by_employee_id
    FROM star_month_tiebreaks tb
    WHERE tb.month = date_trunc('month', p_month)::date
  )
  SELECT e.id, e.name::text, e.employee_id::text,
         count(*)::int, count(DISTINCT r.giver)::int
  FROM received r
  JOIN employees e ON e.id = r.receiver
  WHERE star_is_participant(e.id)
  GROUP BY e.id, e.name, e.employee_id
  ORDER BY count(*) DESC, count(DISTINCT r.giver) DESC, e.name
$$;

-- The tie-break star is dated the last day of its month.
CREATE OR REPLACE FUNCTION star_received_by_date(p_employee INTEGER)
RETURNS TABLE (star_date DATE, stars INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT d.star_date, count(*)::int
  FROM (
    SELECT s.star_date
    FROM employee_stars s
    WHERE s.receiver_employee_id = p_employee
    UNION ALL
    SELECT (tb.month + interval '1 month' - interval '1 day')::date
    FROM star_month_tiebreaks tb
    WHERE tb.receiver_employee_id = p_employee
  ) d
  GROUP BY d.star_date
  ORDER BY d.star_date DESC
$$;

-- ─── Finalising: one winner or wait ─────────────────────────────────────────
-- Finalise every finished IST month that isn't finalised yet. A month whose
-- top total is shared by more than one person is skipped: it waits for
-- award_tiebreak_star, which finalises it. Every other rule is unchanged:
-- safe to rerun or run concurrently, a month with no stars has no winner.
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
  v_winners INTEGER;
BEGIN
  SELECT date_trunc('month', min(s.star_date))::date INTO v_month FROM employee_stars s;
  IF v_month IS NULL THEN
    RETURN;
  END IF;

  WHILE v_month < v_current_month LOOP
    IF NOT EXISTS (SELECT 1 FROM star_month_finalisations f WHERE f.month = v_month) THEN
      v_top_stars := NULL;
      SELECT max(l.total_stars) INTO v_top_stars FROM star_leaderboard(v_month) l;

      SELECT count(*)::int INTO v_winners
      FROM star_leaderboard(v_month) l
      WHERE l.total_stars = v_top_stars;

      -- A tie for 1st waits for an admin's tie-break star.
      IF v_winners <= 1 THEN
        SELECT count(*)::int INTO v_total
        FROM employee_stars s
        WHERE s.star_date >= v_month
          AND s.star_date < (v_month + interval '1 month')::date;
        v_total := v_total + (SELECT count(*)::int FROM star_month_tiebreaks tb WHERE tb.month = v_month);

        v_claimed := NULL;
        INSERT INTO star_month_finalisations (month, total_stars, winner_count)
        VALUES (v_month, v_total, v_winners)
        ON CONFLICT ON CONSTRAINT star_month_finalisations_pkey DO NOTHING
        RETURNING star_month_finalisations.month INTO v_claimed;

        IF v_claimed IS NOT NULL THEN
          INSERT INTO employee_of_the_month
            (month, employee_id, employee_name, employee_code, total_stars, unique_givers, is_joint)
          SELECT v_month, l.employee_id, l.employee_name, l.employee_code,
                 l.total_stars, l.unique_givers, false
          FROM star_leaderboard(v_month) l
          WHERE l.total_stars = v_top_stars;

          finalised_month := v_month;
          winners := v_winners;
          RETURN NEXT;
        END IF;
      END IF;
    END IF;

    v_month := (v_month + interval '1 month')::date;
  END LOOP;
END;
$$;

-- ─── Months waiting for a decision ──────────────────────────────────────────
-- Every finished, unfinalised month with a tie for 1st, one row per person
-- in the tie. Admin-only (includes unique givers).
CREATE OR REPLACE FUNCTION star_months_awaiting_tiebreak()
RETURNS TABLE (
  month DATE,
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
  SELECT m.month::date, x.employee_id, x.employee_name, x.employee_code, x.total_stars, x.unique_givers
  FROM generate_series(
         (SELECT date_trunc('month', min(s.star_date)) FROM employee_stars s),
         date_trunc('month', star_today()) - interval '1 month',
         interval '1 month'
       ) AS m(month)
  CROSS JOIN LATERAL (
    SELECT l.*,
           max(l.total_stars) OVER () AS top_stars,
           count(*) OVER (PARTITION BY l.total_stars) AS at_total
    FROM star_leaderboard(m.month::date) l
  ) x
  WHERE x.total_stars = x.top_stars
    AND x.at_total > 1
    AND NOT EXISTS (SELECT 1 FROM star_month_finalisations f WHERE f.month = m.month::date)
  ORDER BY m.month, x.employee_name
$$;

-- ─── Giving the tie-break star ──────────────────────────────────────────────
-- p_admin comes from the server's verified session (the app also limits this
-- to the Star Log viewer). A per-month lock makes two simultaneous awards
-- queue; the primary key on month is the backstop. Returns the winner.
CREATE OR REPLACE FUNCTION award_tiebreak_star(
  p_month DATE,
  p_receiver INTEGER,
  p_admin INTEGER,
  p_reason TEXT
)
RETURNS TABLE (winner_employee_id INTEGER, winner_total_stars INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_month DATE := date_trunc('month', p_month)::date;
  v_reason TEXT := btrim(COALESCE(p_reason, ''), E' \t\n\r\f');
  v_top_stars INTEGER;
  v_tied INTEGER;
BEGIN
  -- 7312 is an arbitrary namespace for tie-break locks.
  PERFORM pg_advisory_xact_lock(7312, (extract(year FROM v_month) * 100 + extract(month FROM v_month))::int);

  IF NOT EXISTS (
    SELECT 1
    FROM employees e
    JOIN users u ON u.id = e.user_id
    WHERE e.id = p_admin AND u.role = 'admin' AND star_is_participant(e.id)
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'XS012', MESSAGE = 'Only an admin can give the tie-break star.';
  END IF;
  IF p_admin = p_receiver THEN
    RAISE EXCEPTION USING ERRCODE = 'XS003', MESSAGE = 'You can''t give a star to yourself.';
  END IF;
  IF char_length(v_reason) < 10 OR char_length(v_reason) > 500 THEN
    RAISE EXCEPTION USING ERRCODE = 'XS004', MESSAGE = 'The reason must be 10 to 500 characters.';
  END IF;

  IF v_month >= date_trunc('month', star_today())::date
     OR EXISTS (SELECT 1 FROM star_month_finalisations f WHERE f.month = v_month)
     OR EXISTS (SELECT 1 FROM star_month_tiebreaks tb WHERE tb.month = v_month) THEN
    RAISE EXCEPTION USING ERRCODE = 'XS010', MESSAGE = 'That month isn''t waiting for a tie-break.';
  END IF;

  SELECT max(l.total_stars) INTO v_top_stars FROM star_leaderboard(v_month) l;
  SELECT count(*)::int INTO v_tied FROM star_leaderboard(v_month) l WHERE l.total_stars = v_top_stars;
  IF v_tied < 2 THEN
    RAISE EXCEPTION USING ERRCODE = 'XS010', MESSAGE = 'That month isn''t waiting for a tie-break.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM star_leaderboard(v_month) l
    WHERE l.employee_id = p_receiver AND l.total_stars = v_top_stars
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'XS011', MESSAGE = 'That person isn''t tied for 1st.';
  END IF;

  INSERT INTO star_month_tiebreaks (month, receiver_employee_id, awarded_by_employee_id, reason, created_at)
  VALUES (v_month, p_receiver, p_admin, v_reason, star_now());

  PERFORM finalise_employee_of_month();

  RETURN QUERY
  SELECT w.employee_id, w.total_stars
  FROM employee_of_the_month w
  WHERE w.month = v_month;
END;
$$;

-- ─── Lock it down ───────────────────────────────────────────────────────────
ALTER TABLE star_month_tiebreaks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON star_month_tiebreaks FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION
  star_leaderboard(DATE), star_received_by_date(INTEGER), finalise_employee_of_month(),
  star_months_awaiting_tiebreak(), award_tiebreak_star(DATE, INTEGER, INTEGER, TEXT)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  star_leaderboard(DATE), star_received_by_date(INTEGER), finalise_employee_of_month(),
  star_months_awaiting_tiebreak(), award_tiebreak_star(DATE, INTEGER, INTEGER, TEXT)
  TO service_role;
