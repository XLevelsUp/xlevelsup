import { describe, expect, it } from 'vitest';
import {
  matchEmployeesToSlack,
  normaliseName,
  pickSlackImage,
  toSlackMembers,
  type EmployeeForMatch,
  type SlackApiMember,
} from './slack-avatar-rules';

const PHOTO = 'https://avatars.slack-edge.com/2026-01-01/1_abc_192.jpg';

function member(id: string, profile: SlackApiMember['profile'], extra: Partial<SlackApiMember> = {}): SlackApiMember {
  return { id, profile, ...extra };
}

function employee(id: number, name: string, email: string | null): EmployeeForMatch {
  return { id, name, email, avatar_url: null };
}

describe('pickSlackImage', () => {
  it('takes the 192px custom photo', () => {
    expect(pickSlackImage({ is_custom_image: true, image_192: PHOTO })).toBe(PHOTO);
  });

  it('ignores Slack’s generated default picture', () => {
    expect(pickSlackImage({ is_custom_image: false, image_192: PHOTO })).toBeNull();
    expect(pickSlackImage({ image_192: PHOTO })).toBeNull();
  });

  it('rejects anything that is not https', () => {
    expect(pickSlackImage({ is_custom_image: true, image_192: 'javascript:alert(1)' })).toBeNull();
    expect(pickSlackImage({ is_custom_image: true, image_192: 'http://example.com/a.jpg' })).toBeNull();
  });
});

describe('toSlackMembers', () => {
  it('drops bots, deactivated accounts and Slackbot', () => {
    const members = toSlackMembers([
      member('U1', { email: 'a@x.com' }),
      member('U2', { email: 'bot@x.com' }, { is_bot: true }),
      member('U3', { email: 'gone@x.com' }, { deleted: true }),
      member('USLACKBOT', { real_name: 'Slackbot' }),
    ]);
    expect(members.map((m) => m.id)).toEqual(['U1']);
  });

  it('normalises email case and names', () => {
    const [m] = toSlackMembers([member('U1', { email: ' A@X.com ', real_name: 'Prahal  Nath K.' })]);
    expect(m!.email).toBe('a@x.com');
    expect(m!.names).toContain('prahal nath k');
  });
});

describe('normaliseName', () => {
  it('ignores case, punctuation and spacing', () => {
    expect(normaliseName('  Prahal  Nath K. ')).toBe('prahal nath k');
    expect(normaliseName('')).toBeNull();
  });
});

describe('matchEmployeesToSlack', () => {
  const slack = toSlackMembers([
    member('U1', { email: 'asha@xlevelsup.com', real_name: 'Asha R', is_custom_image: true, image_192: PHOTO }),
    member('U2', { email: 'ravi.personal@gmail.com', real_name: 'Ravi Kumar', is_custom_image: true, image_192: PHOTO }),
    member('U3', { email: 'nophoto@xlevelsup.com', real_name: 'No Photo', is_custom_image: false }),
  ]);

  it('matches by email, case-insensitively', () => {
    const { matches } = matchEmployeesToSlack([employee(1, 'Asha', 'ASHA@xlevelsup.com')], slack);
    expect(matches).toEqual([expect.objectContaining({ slackId: 'U1', by: 'email', imageUrl: PHOTO })]);
  });

  it('falls back to a unique name when emails differ', () => {
    const { matches } = matchEmployeesToSlack([employee(2, 'Ravi Kumar', 'ravi@xlevelsup.com')], slack);
    expect(matches).toEqual([expect.objectContaining({ slackId: 'U2', by: 'name' })]);
  });

  it('matches someone with no Slack photo, with a null image', () => {
    const { matches } = matchEmployeesToSlack([employee(3, 'X', 'nophoto@xlevelsup.com')], slack);
    expect(matches[0]!.imageUrl).toBeNull();
  });

  it('leaves people it cannot find unmatched', () => {
    const { matches, unmatched } = matchEmployeesToSlack([employee(4, 'Nobody', 'nobody@x.com')], slack);
    expect(matches).toEqual([]);
    expect(unmatched.map((e) => e.id)).toEqual([4]);
  });

  it('never gives a namesake a member already matched by email', () => {
    const { matches, unmatched } = matchEmployeesToSlack(
      [employee(1, 'Asha R', 'asha@xlevelsup.com'), employee(5, 'Asha R', 'other@x.com')],
      slack,
    );
    expect(matches.map((m) => m.employee.id)).toEqual([1]);
    expect(unmatched.map((e) => e.id)).toEqual([5]);
  });

  it('skips the name fallback when two Slack members share the name', () => {
    const twins = toSlackMembers([
      member('A', { email: 'a@x.com', real_name: 'Sam' }),
      member('B', { email: 'b@x.com', real_name: 'Sam' }),
    ]);
    const { unmatched } = matchEmployeesToSlack([employee(6, 'Sam', 'sam@other.com')], twins);
    expect(unmatched.map((e) => e.id)).toEqual([6]);
  });

  it('skips the name fallback when two employees share the name', () => {
    const { matches } = matchEmployeesToSlack(
      [employee(7, 'Ravi Kumar', 'r1@x.com'), employee(8, 'Ravi Kumar', 'r2@x.com')],
      slack,
    );
    expect(matches).toEqual([]);
  });
});
