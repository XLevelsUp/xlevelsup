-- Rollback: Employee of the Month tie-break stars
--
-- Undoes add-employee-of-month-tiebreak.sql.
-- ⚠️ DESTRUCTIVE: drops every tie-break star. Months already finalised keep
-- their single winner; their totals will then read one star lower.
--
-- Run manually in the Supabase SQL Editor, in this order:
--   1. create-employee-stars.sql again: it is safe to rerun, and it puts back
--      the original star_leaderboard, star_received_by_date and
--      finalise_employee_of_month (unique-givers tie-break, joint winners).
--   2. this file.
-- Deploy app code without the tie-break panel first, or the Star Log page
-- will error.

-- star_reasons_received (add-star-reasons-for-receivers.sql) reads the
-- tie-break table, so it is dropped too: employees stop seeing reasons until
-- the app is rolled back as well.
DROP FUNCTION IF EXISTS star_reasons_received(INTEGER);
DROP FUNCTION IF EXISTS award_tiebreak_star(DATE, INTEGER, INTEGER, TEXT);
DROP FUNCTION IF EXISTS star_months_awaiting_tiebreak();

-- Dropping the table removes its triggers with it; the append-only triggers
-- block DELETE and TRUNCATE, not DROP.
DROP TABLE IF EXISTS star_month_tiebreaks;
