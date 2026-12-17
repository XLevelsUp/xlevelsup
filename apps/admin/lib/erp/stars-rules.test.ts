import { describe, expect, it, vi } from 'vitest';

// stars.ts imports the service-role client, which needs real keys; these
// tests never touch the database.
vi.mock('@/lib/supabase-server', () => ({ supabaseServer: {} }));

import {
  csvField,
  formatMonthLabel,
  giveStarSchema,
  isMonthKey,
  istMonthKey,
  monthBounds,
  previousMonthKey,
  rankByTotal,
  starErrorMessage,
  starReasonSchema,
  toCsv,
} from './stars-rules';
import { toEmployeeLeaderboard, type AdminLeaderboardRow } from './stars';

describe('star reason', () => {
  it('rejects empty and whitespace-only reasons', () => {
    expect(starReasonSchema.safeParse('').success).toBe(false);
    expect(starReasonSchema.safeParse('          ').success).toBe(false);
    expect(starReasonSchema.safeParse('\n\t   \n').success).toBe(false);
  });

  it('measures length after trimming', () => {
    expect(starReasonSchema.safeParse('   short    ').success).toBe(false); // 5 chars
    const ok = starReasonSchema.safeParse('   Great help!   ');
    expect(ok.success && ok.data).toBe('Great help!');
  });

  it('accepts 10 and 500 characters and rejects 9 and 501', () => {
    expect(starReasonSchema.safeParse('a'.repeat(9)).success).toBe(false);
    expect(starReasonSchema.safeParse('a'.repeat(10)).success).toBe(true);
    expect(starReasonSchema.safeParse('a'.repeat(500)).success).toBe(true);
    expect(starReasonSchema.safeParse('a'.repeat(501)).success).toBe(false);
  });

  it('requires a real receiver id', () => {
    const reason = 'Helped me ship the release';
    expect(giveStarSchema.safeParse({ receiverId: 0, reason }).success).toBe(false);
    expect(giveStarSchema.safeParse({ receiverId: 1.5, reason }).success).toBe(false);
    expect(giveStarSchema.safeParse({ receiverId: 7, reason }).success).toBe(true);
  });
});

describe('database error messages', () => {
  it('maps every star rule code', () => {
    for (const code of ['XS001', 'XS002', 'XS003', 'XS004', 'XS005', 'XS006', '23505']) {
      expect(starErrorMessage(code, 'give_star')).toBeTruthy();
      expect(starErrorMessage(code, 'award_tiebreak_star')).toBeTruthy();
    }
    for (const code of ['XS007', 'XS008', 'XS010']) {
      expect(starErrorMessage(code, 'give_star')).toBeTruthy();
    }
    for (const code of ['XS010', 'XS011', 'XS012']) {
      expect(starErrorMessage(code, 'award_tiebreak_star')).toBeTruthy();
    }
  });

  it('reads XS010 by the function that raised it', () => {
    expect(starErrorMessage('XS010', 'give_star')).toMatch(/work-from-home/);
    expect(starErrorMessage('XS010', 'award_tiebreak_star')).toMatch(/tie-break/);
  });

  it('returns null for unrelated errors', () => {
    expect(starErrorMessage('42501', 'give_star')).toBeNull();
    expect(starErrorMessage(undefined, 'give_star')).toBeNull();
    expect(starErrorMessage('XS011', 'give_star')).toBeNull();
  });
});

describe('IST months', () => {
  it('switches month at 00:00 IST, not UTC', () => {
    // 30 Nov 18:29 UTC = 23:59 IST on 30 Nov; 18:30 UTC = 00:00 IST on 1 Dec.
    expect(istMonthKey(new Date('2026-11-30T18:29:59Z'))).toBe('2026-11');
    expect(istMonthKey(new Date('2026-11-30T18:30:00Z'))).toBe('2026-12');
  });

  it('handles the year boundary', () => {
    expect(istMonthKey(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01');
    expect(previousMonthKey('2027-01')).toBe('2026-12');
    expect(previousMonthKey('2026-12')).toBe('2026-11');
    expect(monthBounds('2026-12')).toEqual({ start: '2026-12-01', endExclusive: '2027-01-01' });
    expect(monthBounds('2027-02')).toEqual({ start: '2027-02-01', endExclusive: '2027-03-01' });
  });

  it('validates month keys', () => {
    expect(isMonthKey('2026-12')).toBe(true);
    expect(isMonthKey('2026-13')).toBe(false);
    expect(isMonthKey('2026-1')).toBe(false);
    expect(isMonthKey("2026-12'; drop")).toBe(false);
    expect(isMonthKey(undefined)).toBe(false);
  });

  it('labels months', () => {
    expect(formatMonthLabel('2026-12')).toMatch(/December 2026/);
  });
});

describe('ranking', () => {
  it('gives equal totals the same rank', () => {
    const ranked = rankByTotal([
      { totalStars: 5 },
      { totalStars: 5 },
      { totalStars: 3 },
      { totalStars: 1 },
      { totalStars: 1 },
    ]);
    expect(ranked.map((r) => r.rank)).toEqual([1, 1, 3, 4, 4]);
  });
});

describe('employee leaderboard', () => {
  it('drops admin-only fields', () => {
    const admin: AdminLeaderboardRow[] = [
      { rank: 1, employeeId: 4, name: 'Asha', employeeCode: 'XLU004', totalStars: 3, uniqueGivers: 2 },
    ];
    const [row] = toEmployeeLeaderboard(admin);
    expect(row).toEqual({ rank: 1, employeeId: 4, name: 'Asha', totalStars: 3 });
    expect(Object.keys(row)).not.toContain('uniqueGivers');
  });
});

describe('CSV', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(csvField('a,b')).toBe('"a,b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField('line1\nline2')).toBe('"line1\nline2"');
  });

  it('neutralises spreadsheet formulas', () => {
    expect(csvField('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvField('+1')).toBe("'+1");
    expect(csvField('@cmd')).toBe("'@cmd");
  });

  it('joins rows with CRLF', () => {
    expect(toCsv([['a', 1], ['b', null]])).toBe('a,1\r\nb,\r\n');
  });
});
