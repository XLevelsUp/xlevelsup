'use server';

/**
 * Server actions for giving stars (employee portal, admins included via their
 * linked employee record).
 *
 * The giver is always the verified session — never an id from the browser —
 * and every rule (daily limit, no self-stars, reason, eligibility) is enforced
 * again by the database. Nothing here returns who gave a star or why.
 */

import { revalidatePath } from 'next/cache';
import { getEmployeeSession } from '@/lib/erp/employee-portal-auth';
import {
  getStarAllowance,
  getStarRecipients,
  giveStar,
  StarRuleError,
  type StarAllowance,
  type StarRecipient,
} from '@/lib/erp/stars';
import { giveStarSchema } from '@/lib/erp/stars-rules';

export type GiveStarResult =
  | { success: true; remaining: number }
  | { success: false; error: string };

const NOT_SIGNED_IN = 'Your session has expired. Please log in again.';

/** The signed-in person's stars for today, or null if not signed in. */
export async function getStarAllowanceAction(): Promise<StarAllowance | null> {
  const session = await getEmployeeSession();
  if (!session) return null;
  try {
    return await getStarAllowance(session.id);
  } catch (error) {
    console.error('Star allowance lookup failed:', error instanceof Error ? error.message : error);
    return null;
  }
}

/** Who the signed-in person can give a star to (everyone eligible but them). */
export async function getStarRecipientsAction(): Promise<StarRecipient[]> {
  const session = await getEmployeeSession();
  if (!session) return [];
  try {
    return await getStarRecipients(session.id);
  } catch (error) {
    console.error('Star recipients lookup failed:', error instanceof Error ? error.message : error);
    return [];
  }
}

/** Give a star from the signed-in person to `receiverId`. */
export async function giveStarAction(input: {
  receiverId: number;
  reason: string;
}): Promise<GiveStarResult> {
  const session = await getEmployeeSession();
  if (!session) return { success: false, error: NOT_SIGNED_IN };

  const parsed = giveStarSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }
  if (parsed.data.receiverId === session.id) {
    return { success: false, error: "You can't give a star to yourself." };
  }

  try {
    const { remaining } = await giveStar(session.id, parsed.data.receiverId, parsed.data.reason);

    revalidatePath('/employee/stars');
    revalidatePath('/employee/leaderboard');
    revalidatePath('/erp/stars');

    return { success: true, remaining };
  } catch (error) {
    if (error instanceof StarRuleError) {
      return { success: false, error: error.message };
    }
    // Code and message only: never log the reason or the people involved.
    const code = (error as { code?: string })?.code;
    console.error('Give star failed:', code ?? (error instanceof Error ? error.message : 'unknown'));
    return { success: false, error: 'Could not give the star. Please try again.' };
  }
}
