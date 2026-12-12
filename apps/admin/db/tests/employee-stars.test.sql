-- Database tests: Employee stars
--
-- Checks every rule the database owns. Run the whole file in the Supabase SQL
-- Editor after create-employee-stars.sql, add-employee-of-month-tiebreak.sql
-- and add-star-reasons-for-receivers.sql.
-- Everything happens in one
-- transaction that never commits, so it leaves no data behind.
--
-- READING THE RESULT: the script always ends with an ERROR on purpose — that
-- error is what guarantees the rollback, and the SQL Editor shows errors but
-- not notices. The message is either
--   TEST RESULT: ALL CHECKS PASSED ...
-- or
--   TEST RESULT: n CHECK(S) FAILED: <every failing check> ...
-- Any other error means the script itself broke at that statement.
--
-- It uses the test clock (xlu.star_clock), which only the `postgres` session
-- the SQL Editor uses can set.
--
-- Not covered here (needs real parallel connections): concurrent requests.
-- See scripts/test-star-concurrency.ts.

BEGIN;

-- ─── Fixtures: an admin, two employees, a freelancer, a deactivated one ──────
INSERT INTO users (email, password_hash, role)
VALUES ('stars-test-admin@example.invalid', 'x', 'admin');

-- A linked login that is NOT an admin, to prove only admins get 2 stars.
-- Which non-admin roles exist differs between databases (users_role_check),
-- so use the first one this database accepts.
DO $$
DECLARE
  r TEXT;
BEGIN
  FOREACH r IN ARRAY ARRAY['hr', 'employee', 'accountant'] LOOP
    BEGIN
      INSERT INTO users (email, password_hash, role) VALUES ('stars-test-hr@example.invalid', 'x', r);
      RAISE NOTICE 'Non-admin test login uses role %', r;
      RETURN;
    EXCEPTION WHEN check_violation THEN
      NULL; -- not allowed here; try the next one
    END;
  END LOOP;
  RAISE EXCEPTION 'users_role_check allows none of hr, employee, accountant: check the constraint';
END $$;

INSERT INTO employees (employee_id, name, email, phone, role, department, employment_type,
                       joining_date, salary_type, status, user_id)
VALUES
  ('STAR-A', 'Test Admin',      'stars-a@example.invalid', '0000000000', 'CEO',  'Mgmt', 'full-time',  '2026-01-01', 'monthly', 'active',
     (SELECT id FROM users WHERE email = 'stars-test-admin@example.invalid')),
  ('STAR-B', 'Test Bala',       'stars-b@example.invalid', '0000000000', 'Dev',  'Tech', 'full-time',  '2026-01-01', 'monthly', 'active', NULL),
  ('STAR-C', 'Test Chitra',     'stars-c@example.invalid', '0000000000', 'Dev',  'Tech', 'intern',     '2026-01-01', 'monthly', 'active', NULL),
  ('STAR-D', 'Test Deepa',      'stars-d@example.invalid', '0000000000', 'Ops',  'Ops',  'temporary',  '2026-01-01', 'monthly', 'active', NULL),
  ('STAR-F', 'Test Freelancer', 'stars-f@example.invalid', '0000000000', 'Des',  'Des',  'freelancer', '2026-01-01', 'hourly',  'active', NULL),
  ('STAR-X', 'Test Inactive',   'stars-x@example.invalid', '0000000000', 'Dev',  'Tech', 'full-time',  '2026-01-01', 'monthly', 'inactive', NULL),
  ('STAR-H', 'Test HR',         'stars-h@example.invalid', '0000000000', 'HR',   'HR',   'full-time',  '2026-01-01', 'monthly', 'active',
     (SELECT id FROM users WHERE email = 'stars-test-hr@example.invalid'));

CREATE TEMP TABLE t AS
SELECT
  (SELECT id FROM employees WHERE employee_id = 'STAR-A') AS a,
  (SELECT id FROM employees WHERE employee_id = 'STAR-B') AS b,
  (SELECT id FROM employees WHERE employee_id = 'STAR-C') AS c,
  (SELECT id FROM employees WHERE employee_id = 'STAR-D') AS d,
  (SELECT id FROM employees WHERE employee_id = 'STAR-F') AS f,
  (SELECT id FROM employees WHERE employee_id = 'STAR-X') AS x,
  (SELECT id FROM employees WHERE employee_id = 'STAR-H') AS h;

-- Failures are collected, not raised, so one run reports all of them.
CREATE TEMP TABLE test_failures (n SERIAL, label TEXT);

-- Expect `sql` to fail with SQLSTATE `code`. Its changes are undone either way
-- when it fails; if it wrongly succeeds, its changes stay (later checks that
-- depend on them may fail too — fix the first failure first).
CREATE OR REPLACE FUNCTION pg_temp.expect_error(sql TEXT, code TEXT, label TEXT) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE sql;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE <> code THEN
      INSERT INTO test_failures (label) VALUES (format('%s: expected %s, got %s (%s)', label, code, SQLSTATE, SQLERRM));
    END IF;
    RETURN;
  END;
  INSERT INTO test_failures (label) VALUES (format('%s: expected error %s, but it succeeded', label, code));
END $$;

CREATE OR REPLACE FUNCTION pg_temp.check(ok BOOLEAN, label TEXT) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS NOT TRUE THEN INSERT INTO test_failures (label) VALUES (label); END IF;
END $$;

-- The clock must move, or the day/month checks below would be meaningless:
-- stop straight away if it doesn't.
SET LOCAL xlu.star_clock = '2026-12-15 04:30:00+00';
DO $$ BEGIN
  IF star_today() <> '2026-12-15' THEN
    RAISE EXCEPTION 'TEST RESULT: cannot run — the test clock was ignored (session user is %, needs postgres)', session_user;
  END IF;
END $$;

-- ─── Allowances ──────────────────────────────────────────────────────────────
SELECT pg_temp.check(star_daily_allowance(a) = 2, 'admin gets 2') FROM t;
SELECT pg_temp.check(star_daily_allowance(b) = 1, 'employee gets 1') FROM t;
SELECT pg_temp.check(star_daily_allowance(c) = 1, 'intern gets 1') FROM t;
SELECT pg_temp.check(star_daily_allowance(d) = 1, 'temporary gets 1') FROM t;
SELECT pg_temp.check(star_daily_allowance(h) = 1, 'non-admin linked login gets 1 (only admins get 2)') FROM t;
SELECT pg_temp.check(star_daily_allowance(f) = 0, 'freelancer gets 0') FROM t;
SELECT pg_temp.check(star_daily_allowance(x) = 0, 'inactive gets 0') FROM t;

-- ─── Day 1: 15 Dec 2026, 10:00 IST ───────────────────────────────────────────
SET LOCAL xlu.star_clock = '2026-12-15 04:30:00+00';

SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, b, 'Helped myself a lot'), 'XS003', 'self-star') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, c, ''), 'XS004', 'empty reason') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, c, E'   \n\t   '), 'XS004', 'whitespace reason') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, c, '  too short  '), 'XS004', 'short after trim') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, c, repeat('a', 501)), 'XS004', '501 chars') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, x, 'Great work on the release'), 'XS002', 'inactive receiver') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, f, 'Great work on the release'), 'XS002', 'freelancer receiver') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', f, b, 'Great work on the release'), 'XS001', 'freelancer giver') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', x, b, 'Great work on the release'), 'XS001', 'inactive giver') FROM t;

-- Employee: first star OK, second refused.
SELECT pg_temp.check((SELECT stars_remaining FROM give_star(b, c, '  Fixed the build for everyone  ')) = 0, 'employee first star') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, d, 'Second star today attempt'), 'XS005', 'employee second star') FROM t;
SELECT pg_temp.check(
  (SELECT reason FROM employee_stars WHERE giver_employee_id = t.b) = 'Fixed the build for everyone',
  'reason stored trimmed') FROM t;

-- Admin: two stars to different people, a third refused, same person twice refused.
SELECT pg_temp.check((SELECT stars_remaining FROM give_star(a, b, 'Led the client demo well')) = 1, 'admin first star') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', a, b, 'Same person again today'), 'XS006', 'admin same receiver twice') FROM t;
SELECT pg_temp.check((SELECT stars_remaining FROM give_star(a, c, 'Picked up extra tickets')) = 0, 'admin second star') FROM t;
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', a, d, 'Third star today attempt'), 'XS005', 'admin third star') FROM t;

-- Direct inserts can't bypass the rules: slot 2 for a non-admin, a back-dated star.
SELECT pg_temp.expect_error(
  format('INSERT INTO employee_stars (giver_employee_id, receiver_employee_id, reason, star_date, slot) VALUES (%s, %s, %L, %L, 2)',
         d, b, 'Trying to use slot two', '2026-12-15'),
  'XS005', 'non-admin slot 2 by direct insert') FROM t;
INSERT INTO employee_stars (giver_employee_id, receiver_employee_id, reason, star_date, slot)
SELECT d, b, 'Back-dated star attempt', '2020-01-01', 1 FROM t;
SELECT pg_temp.check(
  (SELECT star_date FROM employee_stars WHERE giver_employee_id = t.d) = '2026-12-15',
  'star_date always comes from the database clock') FROM t;

-- Append-only.
SELECT pg_temp.expect_error('UPDATE employee_stars SET reason = ''Edited reason text''', 'XS009', 'no update');
SELECT pg_temp.expect_error('DELETE FROM employee_stars', 'XS009', 'no delete');
SELECT pg_temp.expect_error('TRUNCATE employee_stars', 'XS009', 'no truncate');

-- Allowance view.
SELECT pg_temp.check((SELECT remaining FROM star_allowance_today(b)) = 0, 'allowance: employee used up') FROM t;
SELECT pg_temp.check((SELECT remaining FROM star_allowance_today(h)) = 1, 'allowance: non-admin login has 1') FROM t;

-- ─── Reset at 00:00 IST ──────────────────────────────────────────────────────
-- 23:59:59 IST on 15 Dec: still the same day.
SET LOCAL xlu.star_clock = '2026-12-15 18:29:59+00';
SELECT pg_temp.expect_error(format('SELECT give_star(%s, %s, %L)', b, d, 'Still the same IST day'), 'XS005', '23:59 IST same day') FROM t;
-- 00:00 IST on 16 Dec: a new day.
SET LOCAL xlu.star_clock = '2026-12-15 18:30:00+00';
SELECT pg_temp.check((SELECT stars_remaining FROM give_star(b, d, 'New day, new star given')) = 0, '00:00 IST new day') FROM t;
SELECT pg_temp.check(
  (SELECT star_date FROM employee_stars WHERE giver_employee_id = t.b AND receiver_employee_id = t.d) = '2026-12-16',
  'dated in IST') FROM t;

-- ─── Recipient-safe output ───────────────────────────────────────────────────
SELECT pg_temp.check(
  (SELECT array_agg(column_name::text ORDER BY column_name::text) FROM (
     SELECT unnest(proargnames[2:]) AS column_name FROM pg_proc WHERE proname = 'star_received_by_date'
   ) cols) = ARRAY['star_date', 'stars'],
  'star_received_by_date returns only date and count');
SELECT pg_temp.check((SELECT sum(stars) FROM star_received_by_date(c)) = 2, 'Chitra received 2') FROM t;

-- Reasons are shown to the receiver: date and reason only, never the giver
-- or the time, sorted by text within a day (not by who gave first).
SELECT pg_temp.check(
  (SELECT array_agg(column_name::text ORDER BY column_name::text) FROM (
     SELECT unnest(proargnames[2:]) AS column_name FROM pg_proc WHERE proname = 'star_reasons_received'
   ) cols) = ARRAY['is_tiebreak', 'reason', 'star_date'],
  'star_reasons_received returns only date, reason and the tie-break flag');
SELECT pg_temp.check(
  (SELECT array_agg(reason) FROM star_reasons_received(c)) = ARRAY['Fixed the build for everyone', 'Picked up extra tickets'],
  'Chitra sees both reasons, sorted by text') FROM t;
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM star_reasons_received(f)), 'no stars, no reasons') FROM t;

-- ─── Public roles can't read or call anything ───────────────────────────────
-- Plain DO blocks rather than the pg_temp helpers: they run as the switched
-- role, which can't write this session's temp table, so a failure is noted
-- in a session setting and copied into test_failures after RESET ROLE.
-- Any error other than "permission denied" counts as a failure too.
SET LOCAL xlu.star_test_access = '';
SET LOCAL ROLE anon;
DO $$
DECLARE
  probes TEXT[] := ARRAY[
    'SELECT reason, giver_employee_id FROM employee_stars',
    'SELECT 1 FROM employee_of_the_month',
    'SELECT 1 FROM star_month_finalisations',
    'SELECT 1 FROM star_leaderboard(current_date)',
    'SELECT 1 FROM star_received_by_date(1)',
    'SELECT 1 FROM star_allowance_today(1)',
    'SELECT 1 FROM give_star(1, 2, ''anon trying to give a star'')',
    'SELECT 1 FROM finalise_employee_of_month()',
    'SELECT reason, awarded_by_employee_id FROM star_month_tiebreaks',
    'SELECT 1 FROM star_months_awaiting_tiebreak()',
    'SELECT 1 FROM star_reasons_received(1)',
    'SELECT 1 FROM award_tiebreak_star(current_date, 1, 2, ''anon trying to pick a winner'')'
  ];
  probe TEXT;
BEGIN
  FOREACH probe IN ARRAY probes LOOP
    BEGIN
      EXECUTE probe;
      PERFORM set_config('xlu.star_test_access',
        current_setting('xlu.star_test_access') || format('anon allowed: %s | ', probe), true);
    EXCEPTION
      WHEN insufficient_privilege THEN NULL;  -- what we want
      WHEN OTHERS THEN
        PERFORM set_config('xlu.star_test_access',
          current_setting('xlu.star_test_access') || format('anon %s gave %s, not permission denied | ', probe, SQLSTATE), true);
    END;
  END LOOP;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
DO $$ BEGIN
  BEGIN
    PERFORM reason, giver_employee_id FROM employee_stars;
    PERFORM set_config('xlu.star_test_access',
      current_setting('xlu.star_test_access') || 'authenticated allowed to read employee_stars | ', true);
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

SELECT pg_temp.check(current_setting('xlu.star_test_access') = '',
  'public-role access: ' || current_setting('xlu.star_test_access'));
SELECT pg_temp.check(
  NOT EXISTS (SELECT 1 FROM pg_publication_tables
              WHERE pubname = 'supabase_realtime'
                AND tablename IN ('employee_stars', 'employee_of_the_month', 'star_month_finalisations',
                                  'star_month_tiebreaks')),
  'no star table is published to realtime');


-- ─── Employee of the Month ───────────────────────────────────────────────────
-- December: Bala has 2 stars (admin, Deepa); Chitra 2 (Bala, admin); Deepa 1.
-- Bala and Chitra tie for 1st, so December waits for an admin's tie-break
-- star; there are never joint winners.
CREATE OR REPLACE FUNCTION pg_temp.award_sql(month TEXT, receiver INTEGER, admin INTEGER, reason TEXT) RETURNS TEXT
LANGUAGE sql AS $$ SELECT format('SELECT award_tiebreak_star(%L, %s, %s, %L)', month, receiver, admin, reason) $$;

SET LOCAL xlu.star_clock = '2026-12-31 18:29:00+00';  -- still December
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM finalise_employee_of_month()), 'December not finalised while it is December');
SELECT pg_temp.expect_error(pg_temp.award_sql('2026-12-01', b, a, 'Settling the December tie'), 'XS010', 'no tie-break before the month ends') FROM t;
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM star_months_awaiting_tiebreak()), 'the current month never awaits a tie-break');

SET LOCAL xlu.star_clock = '2027-01-01 00:00:00+00';  -- 05:30 IST, 1 Jan
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM finalise_employee_of_month()), 'a tie for 1st is not finalised');
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM star_month_finalisations WHERE month = '2026-12-01'), 'December waits');
SELECT pg_temp.check(
  (SELECT array_agg(employee_code ORDER BY employee_code) FROM star_months_awaiting_tiebreak() WHERE month = '2026-12-01') = ARRAY['STAR-B', 'STAR-C'],
  'December awaits a tie-break between Bala and Chitra');

-- Who may give it, to whom, and why.
SELECT pg_temp.expect_error(pg_temp.award_sql('2026-12-01', b, h, 'Settling the December tie'), 'XS012', 'non-admin tie-break') FROM t;
SELECT pg_temp.expect_error(pg_temp.award_sql('2026-12-01', a, a, 'Settling the December tie'), 'XS003', 'tie-break to self') FROM t;
SELECT pg_temp.expect_error(pg_temp.award_sql('2026-12-01', d, a, 'Settling the December tie'), 'XS011', 'tie-break to someone not tied') FROM t;
SELECT pg_temp.expect_error(pg_temp.award_sql('2026-12-01', b, a, 'too short'), 'XS004', 'tie-break reason too short') FROM t;

SELECT pg_temp.check(
  (SELECT winner_employee_id FROM award_tiebreak_star('2026-12-01', b, a, '  Led the December release  ')) = b,
  'tie-break makes Bala the winner') FROM t;
SELECT pg_temp.check(
  (SELECT array_agg(employee_code) FROM employee_of_the_month WHERE month = '2026-12-01') = ARRAY['STAR-B'],
  'December has exactly one winner');
SELECT pg_temp.check(
  (SELECT total_stars = 3 AND NOT is_joint FROM employee_of_the_month WHERE month = '2026-12-01'),
  'winner total includes the tie-break star, not joint');
SELECT pg_temp.check(
  (SELECT reason FROM star_month_tiebreaks WHERE month = '2026-12-01') = 'Led the December release',
  'tie-break reason stored trimmed');
SELECT pg_temp.check(
  (SELECT stars FROM star_received_by_date(b) WHERE star_date = '2026-12-31') = 1,
  'tie-break star shows on the last day of the month') FROM t;
SELECT pg_temp.check(
  (SELECT is_tiebreak AND reason IS NULL FROM star_reasons_received(b) WHERE star_date = '2026-12-31'),
  'tie-break star shows to its receiver without the admin''s reason') FROM t;
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM star_months_awaiting_tiebreak()), 'nothing awaits after the tie-break');
SELECT pg_temp.expect_error(pg_temp.award_sql('2026-12-01', c, a, 'A second tie-break star'), 'XS010', 'only one tie-break a month') FROM t;

-- Rerun: nothing changes.
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM finalise_employee_of_month()), 'rerun finalises nothing');
SELECT pg_temp.check((SELECT count(*) FROM employee_of_the_month WHERE month = '2026-12-01') = 1, 'rerun adds no rows');
SELECT pg_temp.expect_error('UPDATE employee_of_the_month SET total_stars = 99', 'XS009', 'winners immutable');
SELECT pg_temp.expect_error('DELETE FROM star_month_finalisations', 'XS009', 'finalisations immutable');
SELECT pg_temp.expect_error('UPDATE star_month_tiebreaks SET reason = ''Changed my mind later''', 'XS009', 'tie-break immutable');
SELECT pg_temp.expect_error('DELETE FROM star_month_tiebreaks', 'XS009', 'tie-break cannot be deleted');

-- Unique givers no longer decide: in January Deepa gets 2 stars from 2
-- people and Bala 2 from the admin alone (one on each of two days). That is
-- still a tie for 1st.
SET LOCAL xlu.star_clock = '2027-01-05 04:30:00+00';
SELECT give_star(a, b, 'January day one star') FROM t;
SELECT give_star(c, d, 'January help from Chitra') FROM t;
SET LOCAL xlu.star_clock = '2027-01-06 04:30:00+00';
SELECT give_star(a, b, 'January day two star') FROM t;
SELECT give_star(h, d, 'January help noticed by HR') FROM t;

-- February: no stars at all → no winner. March: a waiting January doesn't
-- hold February back.
SET LOCAL xlu.star_clock = '2027-03-01 00:00:00+00';
SELECT pg_temp.check(
  (SELECT array_agg(finalised_month) FROM finalise_employee_of_month()) = ARRAY['2027-02-01'::date],
  'February finalised, January waits (catch-up past a tie)');
SELECT pg_temp.check(
  (SELECT winner_count FROM star_month_finalisations WHERE month = '2027-02-01') = 0
  AND NOT EXISTS (SELECT 1 FROM employee_of_the_month WHERE month = '2027-02-01'),
  'February: no stars, no winner');
SELECT pg_temp.check(
  (SELECT array_agg(employee_code ORDER BY employee_code) FROM star_months_awaiting_tiebreak() WHERE month = '2027-01-01') = ARRAY['STAR-B', 'STAR-D'],
  'January: a tie on stars waits even when unique givers differ');
SELECT award_tiebreak_star('2027-01-01', d, a, 'Covered support for the whole team') FROM t;
SELECT pg_temp.check(
  (SELECT array_agg(employee_code) FROM employee_of_the_month WHERE month = '2027-01-01') = ARRAY['STAR-D'],
  'January: decided by the tie-break star');

-- Deactivated people leave the board but keep their history.
UPDATE employees SET status = 'inactive' WHERE employee_id = 'STAR-D';
SET LOCAL xlu.star_clock = '2027-01-20 04:30:00+00';
SELECT pg_temp.check(
  NOT EXISTS (SELECT 1 FROM star_leaderboard('2027-01-01') WHERE employee_code = 'STAR-D'),
  'deactivated employee leaves the leaderboard');
SELECT pg_temp.check((SELECT sum(stars) FROM star_received_by_date(d)) = 4, 'deactivated employee keeps history (tie-break star included)') FROM t;

-- Employees with stars can't be deleted.
SELECT pg_temp.expect_error(format('DELETE FROM employees WHERE id = %s', b), '23503', 'employee with stars cannot be deleted') FROM t;

-- ─── Result ──────────────────────────────────────────────────────────────────
-- Always an error, on purpose: it aborts the transaction (nothing is kept)
-- and it's the one thing the SQL Editor is sure to show.
DO $$
DECLARE
  v_count INTEGER;
  v_list TEXT;
BEGIN
  SELECT count(*), string_agg(format('[%s] %s', n, label), E'\n' ORDER BY n)
    INTO v_count, v_list
  FROM test_failures;

  IF v_count = 0 THEN
    RAISE EXCEPTION 'TEST RESULT: ALL CHECKS PASSED. (Shown as an error on purpose: it rolls the test data back.)';
  END IF;
  RAISE EXCEPTION E'TEST RESULT: % CHECK(S) FAILED (test data rolled back):\n%', v_count, v_list;
END $$;

-- Not reached when run as one script; here for anyone running it piece by piece.
ROLLBACK;
