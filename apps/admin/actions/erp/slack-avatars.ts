'use server';

/**
 * "Sync photos from Slack" on /erp/employees. Admins only: it rewrites every
 * active employee's photo.
 */

import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth';
import { supabaseServer } from '@/lib/supabase-server';
import { syncSlackAvatars, type SlackAvatarSyncSummary } from '@/lib/erp/slack-avatars';

export async function syncSlackPhotosAction(): Promise<
  { success: true; summary: SlackAvatarSyncSummary } | { success: false; error: string }
> {
  try {
    await requireRole(['admin']);
  } catch {
    return { success: false, error: 'Only an admin can sync photos from Slack.' };
  }

  try {
    const summary = await syncSlackAvatars(supabaseServer);
    // Photos show in the ERP header and the portal shell on every page.
    revalidatePath('/', 'layout');
    return { success: true, summary };
  } catch (error) {
    console.error('[slack-avatars] sync failed:', (error as Error).message);
    return { success: false, error: (error as Error).message || 'Slack photo sync failed.' };
  }
}
