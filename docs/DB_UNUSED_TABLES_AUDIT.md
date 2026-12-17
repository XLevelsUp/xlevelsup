# Unused database tables: audit

**Result: there is nothing to drop.** Every table, function and scheduled job
in the live ERP database is in use by `main`, by an unmerged branch, or by the
database itself. The audit did find other problems, listed under "Other
findings", one of them a serious security issue.

Audited on 2026-12-17 against the single live ERP database (Supabase project
`vwgsbstkbjygokydvnia`, PostgreSQL 17.6, 15 MB). There is no staging copy.

## How it was checked

1. **Code.** Every `.from('…')` and `.rpc('…')` call and every table and
   function name in `apps/admin` and `apps/web`: app code, scripts and
   `db/**/*.sql`.
2. **Git history and unmerged branches.** Every table any commit ever created
   or queried, compared with `main`.
3. **The database itself.** A read-only inventory
   (`apps/admin/db/audits/unused-tables/01-inventory.sql`) of every schema,
   table, view, function, trigger, sequence, scheduled job, foreign key,
   policy and grant. It also captured row counts, the newest row timestamps
   and write activity since 2026-05-22.

## Tables: all 27 in use

The database has one user schema, `public`, with 27 tables. It has no views,
no other schemas and no leftover sequences.

| Table | Rows | Newest row | Used by |
|---|---:|---|---|
| attendance | 1165 | 2026-12-17 | app, scripts, star functions |
| attendance_change_requests | 211 | 2026-12-17 | app, scripts |
| client_transactions | 3 | 2026-06-19 | app (client finances) |
| clients | 16 | 2026-12-01 | app; filled by trigger `auto_create_client` |
| company_accounts | 2 | 2026-08-06 | app (finances) |
| company_holidays | 32 | 2026-11-04 | app, scripts |
| employee_career_history | 4 | 2026-09-08 | app, scripts |
| employee_of_the_month | 0 | — | app, star functions |
| employee_salary_structure | 1 | 2026-10-01 | app, scripts |
| employee_stars | 41 | 2026-12-16 | app, star functions |
| employees | 16 | 2026-12-10 | everywhere |
| expenses | 0 | — | app (expense reimbursement); 10 rows added and later deleted |
| financial_ledger | 222 | 2026-12-14 | app, scripts |
| invoice_fy_sequences | 1 | — | invoice numbering trigger `set_order_invoice_number` |
| leave_balances | 62 | 2026-12-17 | app, scripts |
| leave_requests | 47 | 2026-12-08 | app, scripts, star functions |
| login_logs | 806 | 2026-12-16 | app |
| office_locations | 0 | — | unmerged branch `feature/office-geofence` |
| order_items | 13 | 2026-12-09 | app (billing) |
| orders | 10 | 2026-12-09 | app (billing) |
| payroll | 49 | 2026-12-04 | app, scripts |
| push_subscriptions | 5 | 2026-12-17 | app |
| salary_templates | 1 | 2026-09-29 | app |
| star_month_finalisations | 0 | — | app, star functions |
| star_month_tiebreaks | 0 | — | star functions |
| time_logs | 1234 | 2026-12-17 | app, scripts, star functions |
| users | 4 | 2026-10-19 | app (ERP logins) |

Why the obvious shortcuts would have dropped live tables:

- **Empty is not unused.** The five empty tables belong to live features.
  `expenses` has been written to and cleared, and the Employee of the Month
  tables only fill when a month is finalised.
- **Some tables appear only inside the database.** `invoice_fy_sequences`
  and `star_month_tiebreaks` never appear in TypeScript, only in database
  functions and triggers.
- **Unmerged branches count.** `office_locations` is in no file on `main`,
  but the geofence branch's migration has already created it in the live
  database.

`admin_action_approvals`, the one table the repo ever retired, was already
dropped (`apps/admin/db/migrations/remove-maker-checker-approvals.sql`).

## Functions and scheduled jobs: all in use, two to revisit

The database has 22 functions: 20 for stars and 2 triggers. All are called by
the app, by another function or by a trigger, except two. Neither should be
dropped now:

| Function | Status | Action |
|---|---|---|
| `star_received_by_date` | `main` stopped calling it, but `feature/office-geofence` still does | Revisit after that branch is merged |
| `star_giving_status` | Created by `feature/office-geofence`, called by no code on any branch | Ask the branch owner whether it's planned UI |

The two scheduled jobs (10:30 and 18:00 IST attendance reminders) both
call the app's `/api/cron/attendance-reminders` endpoint.

## Other findings

### 1. Security: the public anon key can read and write most of the database

The fix is a separate task. The inventory shows these permission problems:

- **14 tables open to the anon key.** These 14 tables carry a policy named
  "Enable all operations for authenticated users" that actually applies to
  every role, including `anon`, with `USING (true)`:
  `attendance`, `company_accounts`, `company_holidays`,
  `employee_career_history`, `employee_salary_structure`, `employees`,
  `expenses`, `login_logs`, `order_items`, `orders`, `payroll`,
  `salary_templates`, `time_logs`, `users`.
- **`clients` has row-level security turned off**, so it's open too.

So anyone holding the anon key can read or change salaries, payroll,
company accounts and password hashes through the Supabase API.

Exposure today:

- The key is only used on the server: in `actions/erp/auth.ts` (ERP login)
  and `app/employee/attendance/page.tsx`.
- It isn't in any browser bundle and was never committed to git.

But Supabase designs that key to be public, it's named `NEXT_PUBLIC_…`, and
it sits in every environment's config. The database is meant to be the
safeguard, and right now it isn't.

Fix:

1. Switch those two files to the service-role client (`lib/supabase-server`).
2. Drop the permissive policies.
3. Revoke the `anon` and `authenticated` grants on `public`. The app never
   needs them.

The other 7 tables already block the anon key: row-level security is on and
they have no policies. Every star function correctly refuses the public roles.

### 2. Employee of the Month finalisation was not scheduled: fixed

`apps/admin/db/migrations/schedule-employee-of-month.sql` had never been run,
so no month would ever have been finalised. It was run on 2026-12-17 and
created the `employee-of-month-finalise` job (job ID 3, daily at 00:05 IST).

All stars so far are dated 9–16 December, so the first real run is 1 January
2027, when it records December's winner. If December ends in a tie for first
place, nothing is recorded until an admin awards the tie-break star.

### 3. The live database is ahead of `main`

The unmerged geofence branch's migrations have already been run live. They
created `office_locations`, six new star functions, and new star-giving rules
(presence and hours). So production stars may already follow rules that are
not on `main`. Merge or reconcile that branch so the repo matches the
database again.

### 4. Repo leftovers, no database impact

- **`apps/admin/scripts/delete-all-invoices.ts`: deleted 2026-12-17.** It
  was a one-time pre-launch cutover that deleted every invoice. It reset
  `orders_invoice_number_seq` through an `exec_sql` function that doesn't
  exist, but invoice numbers now come from `invoice_fy_sequences`. Running it
  would have wiped live invoices.
- **`apps/admin/db/schema.sql`: marked outdated 2026-12-17.** It describes 11
  of the 27 tables. A header now says so, and so does a note in
  `SUPABASE_SETUP.md`, which told people to set up a database from it. The
  file is kept because the legacy SQLite setup (`db/init.ts`) reads it.
- **Legacy SQLite.** The SQLite file (`apps/admin/data/`), `db/init.ts` and
  the `better-sqlite3` dependency are a separate legacy cleanup.

## If a future audit finds something to drop

There is one live database and no staging, so:

1. Back up with `npm run backup-db-json -w @xlu/admin`. It reads every table
   into `%USERPROFILE%\xlu-erp-backups\<timestamp>\`. The files hold salaries
   and password hashes, so delete them afterwards.
2. Soft-drop: `ALTER TABLE … SET SCHEMA zz_deprecated`. Data, constraints
   and indexes move with the table, and moving it back restores it.
3. Wait about two weeks and watch the ERP, the cron jobs and the logs.
4. Drop the table for good, after the incoming foreign keys, views and
   functions the inventory lists for it. Name every object; never use
   `CASCADE`.

Re-run `01-inventory.sql` first. It's read-only and safe to run at any time.
