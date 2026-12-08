-- Migration: Schedule the Employee of the Month finalisation
--
-- Runs finalise_employee_of_month() (see create-employee-stars.sql) inside the
-- database: no HTTP call, no secret. It runs every day rather than only on the
-- 1st, because it only ever finalises finished months that aren't done yet:
-- on the 1st it records last month's winner, on every other day it does
-- nothing, and if a run is ever missed the next one catches up.
--
-- Run manually in the Supabase SQL Editor after create-employee-stars.sql.
-- Safe to run more than once: cron.schedule replaces a job with the same name.

CREATE EXTENSION IF NOT EXISTS pg_cron;

-- pg_cron runs in UTC. 18:35 UTC is 00:05 IST.
SELECT cron.schedule(
    'employee-of-month-finalise',
    '35 18 * * *',
    $$ SELECT * FROM finalise_employee_of_month(); $$
);

-- To check it's working:
--   SELECT jobname, status, return_message, start_time
--   FROM cron.job_run_details JOIN cron.job USING (jobid)
--   WHERE jobname = 'employee-of-month-finalise'
--   ORDER BY start_time DESC LIMIT 5;
--   SELECT * FROM star_month_finalisations ORDER BY month DESC;
