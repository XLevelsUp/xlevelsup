/**
 * Who can see office vs work-from-home (the office geofence panel, the Work
 * Location column and filter, and clock-in/out locations on the sessions
 * screen) while it's being tried out.
 *
 * Employee IDs, matched through the admin login linked to that employee
 * (employees.user_id). They also need an admin or HR login.
 *
 * To open it to every admin and HR login, set this to null.
 */
export const WORK_LOCATION_PREVIEW_EMPLOYEE_IDS: string[] | null = ['XLU001'];
