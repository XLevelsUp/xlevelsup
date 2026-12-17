-- Rollback: Employee stars, leaderboard and Employee of the Month
--
-- Undoes create-employee-stars.sql, schedule-employee-of-month.sql,
-- add-employee-of-month-tiebreak.sql, add-star-reasons-for-receivers.sql and
-- update-employee-stars-presence-rule.sql.
-- ⚠️ DESTRUCTIVE: drops every star and every Employee of the Month record.
-- Export the Star Log (CSV) first if the history should be kept.
--
-- Run manually in the Supabase SQL Editor. Safe to run more than once.
-- Deploy app code without the stars feature first, or its pages will error.

-- The scheduled winner job, if it was set up.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'employee-of-month-finalise') THEN
    PERFORM cron.unschedule('employee-of-month-finalise');
  END IF;
END;
$$;

-- Dropping the tables removes their triggers and indexes with them; the
-- append-only triggers block DELETE and TRUNCATE, not DROP.
DROP TABLE IF EXISTS star_month_tiebreaks;
DROP TABLE IF EXISTS employee_of_the_month;
DROP TABLE IF EXISTS star_month_finalisations;
DROP TABLE IF EXISTS employee_stars;

DROP FUNCTION IF EXISTS star_reasons_received(INTEGER);
DROP FUNCTION IF EXISTS award_tiebreak_star(DATE, INTEGER, INTEGER, TEXT);
DROP FUNCTION IF EXISTS star_months_awaiting_tiebreak();
DROP FUNCTION IF EXISTS finalise_employee_of_month();
DROP FUNCTION IF EXISTS star_leaderboard(DATE);
DROP FUNCTION IF EXISTS star_received_by_date(INTEGER);
DROP FUNCTION IF EXISTS star_allowance_today(INTEGER);
DROP FUNCTION IF EXISTS give_star(INTEGER, INTEGER, TEXT);
-- From update-employee-stars-presence-rule.sql.
DROP FUNCTION IF EXISTS star_giving_status(INTEGER);
DROP FUNCTION IF EXISTS star_full_allowance(INTEGER);
DROP FUNCTION IF EXISTS star_is_present_today(INTEGER);
DROP FUNCTION IF EXISTS star_absence_today(INTEGER);
DROP FUNCTION IF EXISTS star_hours_today(INTEGER);
DROP FUNCTION IF EXISTS star_required_hours();
DROP FUNCTION IF EXISTS employee_stars_before_insert();
DROP FUNCTION IF EXISTS star_records_are_append_only();
DROP FUNCTION IF EXISTS star_daily_allowance(INTEGER);
DROP FUNCTION IF EXISTS star_is_participant(INTEGER);
DROP FUNCTION IF EXISTS star_today();
DROP FUNCTION IF EXISTS star_now();
