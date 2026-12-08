-- Migration: Stars — giving needs being in the office that day
--
-- Stars recognise what colleagues see each other do in person, so giving one
-- now requires having been present today (IST):
--   - at least 8 clocked hours today, counting a session still running
--     (everyone also works about an hour from home daily, which counts for
--     attendance but not here — hence 8, not the required 9), and
--   - no leave today (full or half day) and no full-day work-from-home, whether
--     the request is approved or still pending, and no attendance record for
--     today marked half-day or leave.
-- A half-day WFH doesn't block on its own; the 8 hours still apply.
--
-- Employees: their 1 star needs presence. Admins: 1 star any time, the second
-- only with presence. Receiving stars is unchanged.
--
-- Run manually in the Supabase SQL Editor AFTER create-employee-stars.sql.
-- Safe to run more than once. Additive: it replaces two functions and adds
-- new ones; no table changes. Undo with rollback-employee-stars.sql.

-- ─── Presence ────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION star_required_hours()
RETURNS NUMERIC
LANGUAGE sql
IMMUTABLE
AS $$ SELECT 8::numeric $$;

-- Hours clocked today (IST): each session's overlap with today, up to now. A
-- session still running counts only if it started today, so a clock-in left
-- open from an earlier day (a missed clock-out) adds nothing.
CREATE OR REPLACE FUNCTION star_hours_today(p_employee INTEGER)
RETURNS NUMERIC
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  WITH b AS (
    SELECT (star_today()::timestamp AT TIME ZONE 'Asia/Kolkata')       AS day_start,
           ((star_today() + 1)::timestamp AT TIME ZONE 'Asia/Kolkata') AS day_end,
           star_now()                                                   AS now_ts
  )
  SELECT round(COALESCE(sum(GREATEST(0, EXTRACT(EPOCH FROM (
           LEAST(COALESCE(l.clock_out_time, b.now_ts), b.day_end, b.now_ts)
           - GREATEST(l.clock_in_time, b.day_start)
         )))), 0) / 3600.0, 2)
  FROM time_logs l, b
  WHERE l.employee_id = p_employee
    AND l.clock_in_time < b.day_end
    AND COALESCE(l.clock_out_time, b.now_ts) > b.day_start
    AND (l.clock_out_time IS NOT NULL OR l.clock_in_time >= b.day_start)
$$;

-- Why this person isn't in the office today, or NULL: 'leave' or 'wfh'.
-- Pending requests count as well as approved ones.
CREATE OR REPLACE FUNCTION star_absence_today(p_employee INTEGER)
RETURNS TEXT
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1 FROM leave_requests r
      WHERE r.employee_id = p_employee
        AND r.status IN ('pending', 'approved')
        AND r.leave_type <> 'wfh'
        AND r.start_date <= star_today() AND r.end_date >= star_today()
    ) THEN 'leave'
    WHEN EXISTS (
      SELECT 1 FROM attendance a
      WHERE a.employee_id = p_employee
        AND a.date = star_today()
        AND a.status IN ('half-day', 'paid-leave', 'unpaid-leave')
    ) THEN 'leave'
    WHEN EXISTS (
      SELECT 1 FROM leave_requests r
      WHERE r.employee_id = p_employee
        AND r.status IN ('pending', 'approved')
        AND r.leave_type = 'wfh'
        AND NOT COALESCE(r.is_half_day, false)
        AND r.start_date <= star_today() AND r.end_date >= star_today()
    ) THEN 'wfh'
    ELSE NULL
  END
$$;

CREATE OR REPLACE FUNCTION star_is_present_today(p_employee INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT star_absence_today(p_employee) IS NULL
     AND star_hours_today(p_employee) >= star_required_hours()
$$;

-- ─── Allowance ───────────────────────────────────────────────────────────────

-- The most stars this person could give on a day: 0 if they can't take part,
-- 2 for an admin, otherwise 1. (What star_daily_allowance used to return.)
CREATE OR REPLACE FUNCTION star_full_allowance(p_employee INTEGER)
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

-- What they may give today, presence considered. The insert trigger and
-- give_star both use this, so the rule holds for every way a star is added.
CREATE OR REPLACE FUNCTION star_daily_allowance(p_employee INTEGER)
RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT CASE star_full_allowance(p_employee)
    WHEN 0 THEN 0
    WHEN 2 THEN 1 + star_is_present_today(p_employee)::int  -- admin: 1 any time, +1 present
    ELSE star_is_present_today(p_employee)::int              -- employee: only when present
  END
$$;

-- Everything the give-a-star screens need, in one call.
CREATE OR REPLACE FUNCTION star_giving_status(p_employee INTEGER)
RETURNS TABLE (
  allowance INTEGER,
  max_allowance INTEGER,
  used INTEGER,
  remaining INTEGER,
  hours_today NUMERIC,
  required_hours NUMERIC,
  absence TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH s AS (
    SELECT star_daily_allowance(p_employee) AS allowance,
           star_full_allowance(p_employee)  AS max_allowance,
           (SELECT count(*)::int FROM employee_stars x
             WHERE x.giver_employee_id = p_employee AND x.star_date = star_today()) AS used
  )
  SELECT s.allowance, s.max_allowance, s.used, GREATEST(s.allowance - s.used, 0),
         star_hours_today(p_employee), star_required_hours(), star_absence_today(p_employee)
  FROM s
$$;

-- ─── Giving ──────────────────────────────────────────────────────────────────
-- Same as before, plus clear refusals when the missing star is a presence one:
--   XS007 not 8 hours yet · XS008 on leave today · XS010 working from home today
CREATE OR REPLACE FUNCTION give_star(p_giver INTEGER, p_receiver INTEGER, p_reason TEXT)
RETURNS TABLE (star_id BIGINT, stars_remaining INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_today DATE;
  v_max INTEGER;
  v_allowance INTEGER;
  v_used INTEGER;
  v_absence TEXT;
  v_id BIGINT;
BEGIN
  PERFORM pg_advisory_xact_lock(7311, p_giver);

  v_today := star_today();
  v_max := star_full_allowance(p_giver);
  IF v_max = 0 THEN
    RAISE EXCEPTION USING ERRCODE = 'XS001', MESSAGE = 'Your account can''t give stars.';
  END IF;

  SELECT count(*) INTO v_used
  FROM employee_stars s
  WHERE s.giver_employee_id = p_giver AND s.star_date = v_today;

  IF v_used >= v_max THEN
    RAISE EXCEPTION USING ERRCODE = 'XS005', MESSAGE = 'You have no stars left today.';
  END IF;

  v_allowance := star_daily_allowance(p_giver);
  IF v_used >= v_allowance THEN
    v_absence := star_absence_today(p_giver);
    IF v_absence = 'leave' THEN
      RAISE EXCEPTION USING ERRCODE = 'XS008', MESSAGE = 'Stars can''t be given on a leave day.';
    ELSIF v_absence = 'wfh' THEN
      RAISE EXCEPTION USING ERRCODE = 'XS010', MESSAGE = 'Stars can''t be given on a work-from-home day.';
    END IF;
    RAISE EXCEPTION USING ERRCODE = 'XS007',
      MESSAGE = format('You can give a star after %s hours clocked in today.', star_required_hours());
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

-- ─── Lock it down ────────────────────────────────────────────────────────────
REVOKE ALL ON FUNCTION
  star_required_hours(), star_hours_today(INTEGER), star_absence_today(INTEGER),
  star_is_present_today(INTEGER), star_full_allowance(INTEGER), star_daily_allowance(INTEGER),
  star_giving_status(INTEGER), give_star(INTEGER, INTEGER, TEXT)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION star_giving_status(INTEGER), give_star(INTEGER, INTEGER, TEXT)
  TO service_role;
