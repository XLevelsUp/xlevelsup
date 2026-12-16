/**
 * Pulls employees' profile photos from the company Slack workspace.
 *
 * Reads every member with Slack's users.list (bot token, scopes `users:read`
 * and `users:read.email`), matches them to active employees (see
 * slack-avatar-rules.ts) and stores each one's Slack photo URL in
 * employees.avatar_url. The images stay on Slack's CDN; only the URL is kept.
 *
 * Takes the Supabase client as a parameter so the server action (service
 * role client) and scripts/sync-slack-avatars.ts (its own client) share it.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import {
  matchEmployeesToSlack,
  toSlackMembers,
  type EmployeeForMatch,
  type SlackApiMember,
  type SlackMember,
} from './slack-avatar-rules';

export const SLACK_TOKEN_MISSING_ERROR =
  'Slack is not connected: set SLACK_BOT_TOKEN in the admin app environment (see env.example).';

export interface SlackAvatarSyncSummary {
  slackMembers: number;
  /** False when the token lacks users:read.email, so only names could match. */
  emailsVisible: boolean;
  checked: number;
  updated: number;
  unchanged: number;
  /** Matched in Slack, but they haven't uploaded a photo there. */
  noPhoto: string[];
  /** Matched by name because their ERP and Slack emails differ. */
  matchedByName: string[];
  /** No Slack member found; their photo was left as it was. */
  unmatched: string[];
}

const SLACK_ERROR_HINTS: Record<string, string> = {
  invalid_auth: 'SLACK_BOT_TOKEN is not valid.',
  not_authed: 'SLACK_BOT_TOKEN is not valid.',
  token_revoked: 'The Slack token was revoked; install the app again and update SLACK_BOT_TOKEN.',
  account_inactive: 'The Slack app was uninstalled; install it again and update SLACK_BOT_TOKEN.',
  missing_scope: 'The Slack app needs the users:read and users:read.email scopes, then a reinstall.',
};

async function fetchSlackPage(token: string, cursor: string | undefined) {
  const url = new URL('https://slack.com/api/users.list');
  url.searchParams.set('limit', '200');
  if (cursor) url.searchParams.set('cursor', cursor);

  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 429) {
      const wait = Number(res.headers.get('Retry-After') ?? '1');
      await new Promise((resolve) => setTimeout(resolve, Math.min(wait, 30) * 1000));
      continue;
    }
    if (!res.ok) throw new Error(`Slack returned HTTP ${res.status}.`);

    const body = (await res.json()) as {
      ok: boolean;
      error?: string;
      members?: SlackApiMember[];
      response_metadata?: { next_cursor?: string };
    };
    if (!body.ok) {
      const code = body.error ?? 'unknown_error';
      throw new Error(SLACK_ERROR_HINTS[code] ?? `Slack error: ${code}.`);
    }
    return { members: body.members ?? [], next: body.response_metadata?.next_cursor || undefined };
  }
  throw new Error('Slack kept rate-limiting the request; try again in a minute.');
}

export async function fetchSlackMembers(token: string): Promise<SlackMember[]> {
  const raw: SlackApiMember[] = [];
  let cursor: string | undefined;
  do {
    const page = await fetchSlackPage(token, cursor);
    raw.push(...page.members);
    cursor = page.next;
  } while (cursor);
  return toSlackMembers(raw);
}

export async function syncSlackAvatars(
  supabase: SupabaseClient,
  token: string | undefined = process.env.SLACK_BOT_TOKEN,
): Promise<SlackAvatarSyncSummary> {
  if (!token) throw new Error(SLACK_TOKEN_MISSING_ERROR);

  const members = await fetchSlackMembers(token);

  const { data, error } = await supabase
    .from('employees')
    .select('id, name, email, avatar_url')
    .eq('status', 'active');
  if (error) {
    if (error.code === '42703') {
      throw new Error(
        'The employees.avatar_url column is missing: run db/migrations/add-employee-avatar-url.sql first.',
      );
    }
    throw new Error(`Could not read employees: ${error.message}`);
  }
  const employees = (data ?? []) as EmployeeForMatch[];

  const { matches, unmatched } = matchEmployeesToSlack(employees, members);

  let updated = 0;
  for (const match of matches) {
    if ((match.employee.avatar_url ?? null) === match.imageUrl) continue;
    const { error: updateError } = await supabase
      .from('employees')
      .update({ avatar_url: match.imageUrl })
      .eq('id', match.employee.id);
    if (updateError) {
      throw new Error(`Could not save ${match.employee.name}'s photo: ${updateError.message}`);
    }
    updated++;
  }

  return {
    slackMembers: members.length,
    emailsVisible: members.some((m) => m.email !== null),
    checked: employees.length,
    updated,
    unchanged: matches.length - updated,
    noPhoto: matches.filter((m) => !m.imageUrl).map((m) => m.employee.name),
    matchedByName: matches.filter((m) => m.by === 'name').map((m) => m.employee.name),
    unmatched: unmatched.map((e) => e.name),
  };
}
