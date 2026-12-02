// Line icons for the five services (Brand X, browser, AI chip, megaphone, growth chart), drawn in currentColor.
import type { Station } from './config';

export default function ServiceIcon({ id, size = 24 }: { id: Station['id']; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (id) {
    case 'brand':
      return <svg {...p}><path d='M6 4l12 16' strokeWidth={2.6} /><path d='M18 4L6 20' /></svg>;
    case 'web':
      return <svg {...p}><rect x='3' y='4' width='18' height='16' rx='2.5' /><path d='M3 8.5h18' /><path d='M7 12h5v4H7zM15 12.5h3M15 15.5h2' /></svg>;
    case 'ai':
      return <svg {...p}><rect x='6' y='6' width='12' height='12' rx='2' /><path d='M9.5 9.5h5v5h-5zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4' /></svg>;
    case 'marketing':
      return <svg {...p}><path d='M3 10v4h3l7 4V6l-7 4H3z' /><path d='M17 9a4 4 0 010 6M19.5 6.5a7.5 7.5 0 010 11' /></svg>;
    default:
      return <svg {...p}><path d='M3 20h18' /><path d='M6 16v-3M11 16V9M16 16v-6' strokeWidth={2.4} /><path d='M4 11l6-5 4 3 6-5M16 4h4v4' /></svg>;
  }
}
