/**
 * The single person allowed to edit or delete one day's attendance directly.
 * Identified by employee ID; their admin login is the `users` row linked via
 * employees.user_id.
 *
 * Approvals are NOT limited to this person: any admin can approve leave and
 * attendance change requests, payroll, expenses, ledger entries, salary
 * structures and career changes — just never their own (see
 * lib/erp/approver.ts). Any admin can also bulk-update attendance, their own
 * included.
 */
export const APPROVER_EMPLOYEE_ID = 'XLU001';

/**
 * The only person who may see the Star Log (/erp/stars and its CSV export):
 * who gave each star and why. Also the only person who may see the stars
 * leaderboard (/employee/leaderboard). Other admins are refused, like HR and
 * accountants. Identified the same way as the approver — the admin login
 * linked via employees.user_id. Kept separate from APPROVER_EMPLOYEE_ID so
 * the two can change independently.
 */
export const STAR_LOG_VIEWER_EMPLOYEE_ID = 'XLU001';
