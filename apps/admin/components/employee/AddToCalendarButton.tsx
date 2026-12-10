'use client';

/**
 * Downloads holidays as an .ics file that Google Calendar, Apple Calendar and
 * Outlook can import, as all-day events.
 */
import type { CompanyHoliday } from '@/lib/erp/holidays';
import { Icon } from './icons';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
const compact = (d: string) => d.replace(/-/g, '');
const nextDay = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day + 1)).toISOString().slice(0, 10);
};

export function holidaysToIcs(holidays: CompanyHoliday[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const events = holidays.map((h) =>
    [
      'BEGIN:VEVENT',
      `UID:xlu-holiday-${h.id}-${h.date}@xlevelsup.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(h.date)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(h.date))}`,
      `SUMMARY:${esc(h.name)}${h.holiday_type === 'floater' ? ' (floater)' : ''}`,
      h.description ? `DESCRIPTION:${esc(h.description)}` : '',
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ]
      .filter(Boolean)
      .join('\r\n'),
  );
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//XLEVELSUP//Employee Portal//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
}

export default function AddToCalendarButton({ holidays, year }: { holidays: CompanyHoliday[]; year: number }) {
  if (holidays.length === 0) return null;
  const download = () => {
    const blob = new Blob([holidaysToIcs(holidays)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xlevelsup-holidays-${year}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <button
      type='button'
      onClick={download}
      className='inline-flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-medium text-white transition-colors hover:bg-white/[0.08]'
    >
      <Icon name='calendar' className='h-4 w-4' />
      Add {year} to my calendar
    </button>
  );
}
