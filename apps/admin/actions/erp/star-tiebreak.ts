'use server';

/**
 * Tie-break star: when a finished month is tied for 1st, the Star Log viewer
 * gives one of the tied people an extra star, which makes them that month's
 * single Employee of the Month.
 *
 * Only the Star Log viewer (isStarLogViewer) may do this, as the person who
 * sees givers and reasons. The admin is always the verified session's linked
 * employee record, never an id from the browser, and the database checks
 * every rule again (month ended, still tied, receiver is tied, not to self).
 */

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import { getLinkedEmployeeId, isStarLogViewer } from '@/lib/erp/approver';
import { awardTiebreakStar, StarRuleError } from '@/lib/erp/stars';
import { tiebreakStarSchema } from '@/lib/erp/stars-rules';

export type AwardTiebreakResult = { success: true } | { success: false; error: string };

export async function awardTiebreakStarAction(input: {
  month: string;
  receiverId: number;
  reason: string;
}): Promise<AwardTiebreakResult> {
  const session = await getSession();
  if (!session || !(await isStarLogViewer(session))) {
    return { success: false, error: 'Only the Star Log viewer can give the tie-break star.' };
  }

  const parsed = tiebreakStarSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const adminEmployeeId = await getLinkedEmployeeId(session);
    if (adminEmployeeId === null) {
      return { success: false, error: 'Your login is not linked to an employee record.' };
    }

    await awardTiebreakStar(adminEmployeeId, parsed.data.month, parsed.data.receiverId, parsed.data.reason);

    revalidatePath('/erp/stars');
    revalidatePath('/employee/leaderboard');
    revalidatePath('/employee/stars');
    return { success: true };
  } catch (error) {
    if (error instanceof StarRuleError) {
      return { success: false, error: error.message };
    }
    // Code and message only: never log the reason or the people involved.
    const code = (error as { code?: string })?.code;
    console.error('Tie-break star failed:', code ?? (error instanceof Error ? error.message : 'unknown'));
    return { success: false, error: 'Could not give the tie-break star. Please try again.' };
  }
}
