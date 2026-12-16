/**
 * Reads employees' profile photos (employees.avatar_url, synced from Slack —
 * see lib/erp/slack-avatars.ts) for the ERP header and the portal shell.
 *
 * Deliberately separate from the session lookups and forgiving: any failure,
 * including the column not existing yet, returns no photo and the UI shows
 * initials. A photo must never be the reason someone can't sign in.
 */

import { cache } from 'react';
import { supabaseServer as supabase } from '@/lib/supabase-server';

/** Photo of an employee record (employees.id). */
export const getEmployeeAvatarUrl = cache(async (employeeId: number): Promise<string | null> => {
  try {
    const { data, error } = await supabase
      .from('employees')
      .select('avatar_url')
      .eq('id', employeeId)
      .maybeSingle();
    if (error) return null;
    return (data?.avatar_url as string | null | undefined) ?? null;
  } catch {
    return null;
  }
});

/** Name and photo of the employee linked to an ERP login (users.id), if any. */
export const getLinkedEmployeeProfile = cache(
  async (userId: number): Promise<{ name: string; avatarUrl: string | null } | null> => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('name, avatar_url')
        .eq('user_id', userId)
        .maybeSingle();
      if (error || !data) return null;
      return { name: data.name as string, avatarUrl: (data.avatar_url as string | null) ?? null };
    } catch {
      return null;
    }
  },
);
