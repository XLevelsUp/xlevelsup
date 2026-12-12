-- Migration: Employees see the reasons for the stars they received
--
-- The reason for a star is now shown to the person who received it, for
-- every star, past ones included. Who gave it is still never shown.
--
-- star_reasons_received is the only way the app reads reasons for an
-- employee. It returns the IST date and the reason, nothing else: no giver,
-- no time of day, no star id. Within a day the reasons are sorted by their
-- text rather than by when they were given, so the order can't be matched
-- to who gave a star first.
--
-- A tie-break star (add-employee-of-month-tiebreak.sql) is returned as a row
-- with is_tiebreak = true and no reason: the admin's tie-break reason stays
-- in the Star Log.
--
-- Run manually in the Supabase SQL Editor after
-- add-employee-of-month-tiebreak.sql (dev first). Safe to run more than once.
-- Rollback: DROP FUNCTION IF EXISTS star_reasons_received(INTEGER);

COMMENT ON TABLE employee_stars IS
  'Peer recognition stars. Append-only. giver_employee_id is admin-only: never return it to an employee. The reason is shown to the receiver through star_reasons_received.';

CREATE OR REPLACE FUNCTION star_reasons_received(p_employee INTEGER)
RETURNS TABLE (star_date DATE, reason TEXT, is_tiebreak BOOLEAN)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT r.star_date, r.reason, r.is_tiebreak
  FROM (
    SELECT s.star_date, s.reason, false AS is_tiebreak
    FROM employee_stars s
    WHERE s.receiver_employee_id = p_employee
    UNION ALL
    SELECT (tb.month + interval '1 month' - interval '1 day')::date, NULL::text, true
    FROM star_month_tiebreaks tb
    WHERE tb.receiver_employee_id = p_employee
  ) r
  ORDER BY r.star_date DESC, r.is_tiebreak DESC, r.reason
$$;

REVOKE ALL ON FUNCTION star_reasons_received(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION star_reasons_received(INTEGER) TO service_role;
