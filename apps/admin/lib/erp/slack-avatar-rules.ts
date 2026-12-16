/**
 * Pure rules for matching ERP employees to Slack members and picking the
 * photo to store. No I/O here, so it can be unit tested; the Slack and
 * database calls live in lib/erp/slack-avatars.ts.
 */

/** The parts of a Slack users.list member this feature reads. */
export interface SlackApiMember {
  id: string;
  deleted?: boolean;
  is_bot?: boolean;
  profile?: {
    email?: string;
    real_name?: string;
    display_name?: string;
    is_custom_image?: boolean;
    image_192?: string;
    image_72?: string;
  };
}

export interface SlackMember {
  id: string;
  email: string | null;
  /** Normalised real and display names, for the name fallback. */
  names: string[];
  /** The member's custom photo, or null if they never uploaded one. */
  imageUrl: string | null;
}

export interface EmployeeForMatch {
  id: number;
  name: string;
  email: string | null;
  avatar_url: string | null;
}

export interface AvatarMatch {
  employee: EmployeeForMatch;
  slackId: string;
  by: 'email' | 'name';
  imageUrl: string | null;
}

export function normaliseEmail(email: string | null | undefined): string | null {
  const value = email?.trim().toLowerCase();
  return value ? value : null;
}

/** "  Prahal  Nath K. " → "prahal nath k" */
export function normaliseName(name: string | null | undefined): string | null {
  const value = name
    ?.toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return value ? value : null;
}

/**
 * Slack gives everyone a generated default picture. Only a photo the person
 * uploaded is worth showing; otherwise initials look better. Only https URLs
 * are accepted, since the value ends up in an <img src>.
 */
export function pickSlackImage(profile: SlackApiMember['profile']): string | null {
  if (!profile || profile.is_custom_image !== true) return null;
  const url = profile.image_192 ?? profile.image_72 ?? null;
  return url && url.startsWith('https://') ? url : null;
}

/** Real, active people only: no bots, no deactivated accounts, no Slackbot. */
export function toSlackMembers(raw: SlackApiMember[]): SlackMember[] {
  return raw
    .filter((m) => !m.deleted && !m.is_bot && m.id !== 'USLACKBOT')
    .map((m) => ({
      id: m.id,
      email: normaliseEmail(m.profile?.email),
      names: [m.profile?.real_name, m.profile?.display_name]
        .map(normaliseName)
        .filter((n): n is string => !!n),
      imageUrl: pickSlackImage(m.profile),
    }));
}

/**
 * Email first. Falling back to name only when exactly one Slack member has
 * that name and nobody already claimed that member by email, so a namesake
 * never gets someone else's photo. Employees with no match are returned in
 * `unmatched` and keep whatever photo they have.
 */
export function matchEmployeesToSlack(
  employees: EmployeeForMatch[],
  members: SlackMember[],
): { matches: AvatarMatch[]; unmatched: EmployeeForMatch[] } {
  const byEmail = new Map<string, SlackMember>();
  for (const member of members) {
    if (member.email) byEmail.set(member.email, member);
  }

  const matches: AvatarMatch[] = [];
  const pending: EmployeeForMatch[] = [];
  const claimed = new Set<string>();

  for (const employee of employees) {
    const email = normaliseEmail(employee.email);
    const member = email ? byEmail.get(email) : undefined;
    if (member) {
      matches.push({ employee, slackId: member.id, by: 'email', imageUrl: member.imageUrl });
      claimed.add(member.id);
    } else {
      pending.push(employee);
    }
  }

  // Two unmatched employees with the same name can't be told apart either.
  const pendingNameCounts = new Map<string, number>();
  for (const employee of pending) {
    const name = normaliseName(employee.name);
    if (name) pendingNameCounts.set(name, (pendingNameCounts.get(name) ?? 0) + 1);
  }

  const unmatched: EmployeeForMatch[] = [];
  for (const employee of pending) {
    const name = normaliseName(employee.name);
    const candidates =
      name && pendingNameCounts.get(name) === 1
        ? members.filter((m) => !claimed.has(m.id) && m.names.includes(name))
        : [];
    if (candidates.length === 1) {
      const member = candidates[0]!;
      matches.push({ employee, slackId: member.id, by: 'name', imageUrl: member.imageUrl });
      claimed.add(member.id);
    } else {
      unmatched.push(employee);
    }
  }

  return { matches, unmatched };
}
