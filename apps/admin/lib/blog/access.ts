/**
 * Who may use Blog management: people whose employee record is in blog_access.
 *
 * Their ERP role is never involved, so nobody gains or loses any ERP page.
 * The admin app has two logins, and both are covered through the employee
 * record they share:
 *   - ERP login (/erp/...): the users row linked to an employee via
 *     employees.user_id (getLinkedEmployeeId), the same link Star Log uses.
 *   - Employee portal (/employee/...): the portal session's employee id.
 *
 * Every lookup fails closed: if the blog tables don't exist yet (migration
 * not run) or the database errors, the answer is "no access", so the menu
 * item simply stays hidden and no ERP page is affected.
 */

import { supabaseServer as supabase } from '@/lib/supabase-server';
import { getSession, type SessionPayload } from '@/lib/auth';
import { getLinkedEmployeeId } from '@/lib/erp/approver';
import { getEmployeeSession } from '@/lib/erp/employee-portal-auth';
import type { BlogEditor } from './types';

/** The employee's name if they are on blog_access, else null. */
async function editorFor(employeeId: number | null): Promise<BlogEditor | null> {
  if (employeeId === null) return null;
  try {
    const { data, error } = await supabase
      .from('blog_access')
      .select('employee_id, employees!inner(name, status)')
      .eq('employee_id', employeeId)
      .maybeSingle();
    if (error || !data) return null;
    const employee = (Array.isArray(data.employees) ? data.employees[0] : data.employees) as
      | { name: string; status: string }
      | undefined;
    if (!employee || employee.status !== 'active') return null;
    return { employeeId, name: employee.name };
  } catch {
    return null;
  }
}

/** For ERP pages and the ERP layout: the signed-in ERP user, if they have blog access. */
export async function getBlogEditorForErp(session: Pick<SessionPayload, 'userId'> | null): Promise<BlogEditor | null> {
  if (!session) return null;
  try {
    return await editorFor(await getLinkedEmployeeId(session));
  } catch {
    return null;
  }
}

/** For employee-portal pages and layout: the signed-in employee, if they have blog access. */
export async function getBlogEditorForEmployee(employeeId: number | null | undefined): Promise<BlogEditor | null> {
  return editorFor(employeeId ?? null);
}

/**
 * For server actions, which both sides call: the ERP login first, then the
 * employee-portal login. Returns null when neither belongs to someone on
 * blog_access.
 */
export async function getBlogEditor(): Promise<BlogEditor | null> {
  const fromErp = await getBlogEditorForErp(await getSession());
  if (fromErp) return fromErp;
  const portal = await getEmployeeSession();
  if (!portal || portal.require_password_change) return null;
  return getBlogEditorForEmployee(portal.id);
}

export class BlogAccessError extends Error {
  constructor() {
    super('You do not have access to Blog management.');
  }
}

/** Throws BlogAccessError unless the caller is on blog_access. */
export async function requireBlogEditor(): Promise<BlogEditor> {
  const editor = await getBlogEditor();
  if (!editor) throw new BlogAccessError();
  return editor;
}
