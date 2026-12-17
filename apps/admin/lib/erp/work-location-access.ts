/**
 * Who may see office vs work from home, and the clock-in/out locations behind
 * it: admin and HR logins, narrowed to WORK_LOCATION_PREVIEW_EMPLOYEE_IDS
 * while that list is set (config/work-location.config.ts).
 *
 * Kept out of lib/auth.ts, which middleware imports and so must stay free of
 * the database client.
 */

import { supabaseServer as supabase } from '@/lib/supabase-server';
import {
  ERP_FULL_ACCESS_ROLES,
  hasRole,
  requireRole,
  type SessionPayload,
} from '@/lib/auth';
import { WORK_LOCATION_PREVIEW_EMPLOYEE_IDS } from '@/config/work-location.config';

export const WORK_LOCATION_FORBIDDEN_ERROR = 'Office locations are not available to your account yet.';

export async function canSeeWorkLocations(session: SessionPayload | null): Promise<boolean> {
  if (!session || !hasRole(session, ERP_FULL_ACCESS_ROLES)) return false;
  if (WORK_LOCATION_PREVIEW_EMPLOYEE_IDS === null) return true;

  const { data, error } = await supabase
    .from('employees')
    .select('employee_id')
    .eq('user_id', session.userId)
    .maybeSingle();
  if (error) {
    console.error('Failed to check work location access:', error.message);
    return false;
  }
  return !!data && WORK_LOCATION_PREVIEW_EMPLOYEE_IDS.includes(data.employee_id);
}

/** Throws (like requireRole) unless this login may see work locations. */
export async function requireWorkLocationAccess(): Promise<SessionPayload> {
  const session = await requireRole(ERP_FULL_ACCESS_ROLES);
  if (!(await canSeeWorkLocations(session))) {
    throw new Error(WORK_LOCATION_FORBIDDEN_ERROR);
  }
  return session;
}
