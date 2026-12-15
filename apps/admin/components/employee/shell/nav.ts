import type { IconName } from '../icons';

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Other paths that should light this item up (e.g. leaderboard → Stars). */
  match?: string[];
  /** Freelancers only get the attendance screen. */
  freelancer?: boolean;
}

export const NAV: NavItem[] = [
  { href: '/employee/dashboard', label: 'Home', icon: 'home' },
  { href: '/employee/attendance', label: 'Attendance', icon: 'clock', freelancer: true },
  { href: '/employee/leave', label: 'Leave', icon: 'leave' },
  { href: '/employee/holidays', label: 'Holidays', icon: 'holiday' },
  { href: '/employee/payslips', label: 'Payslips', icon: 'wallet' },
  { href: '/employee/stars', label: 'Stars', icon: 'star', match: ['/employee/leaderboard'] },
  { href: '/employee/profile', label: 'Profile', icon: 'user' },
];

/** The four bottom tabs on phones; everything else lives under "More". */
export const MOBILE_TABS = ['/employee/dashboard', '/employee/attendance', '/employee/leave', '/employee/stars'];

export function isActive(pathname: string, item: NavItem): boolean {
  return [item.href, ...(item.match ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function navFor(freelancer: boolean): NavItem[] {
  return freelancer ? NAV.filter((n) => n.freelancer) : NAV;
}
