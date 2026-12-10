/**
 * Mon–Sun strip of this week's attendance. A past day with a problem (no
 * attendance, missed clock-out, marked absent) links straight to the
 * correction form with the date filled in.
 */
import Link from 'next/link';
import { formatDuration } from '@/lib/erp/utils';
import type { DayState, WeekDay } from './week';

const STYLE: Record<DayState, { dot: string; label: string; cell: string }> = {
  present: { dot: 'bg-emerald-400', label: 'Present', cell: 'border-emerald-400/20 bg-emerald-400/[0.06]' },
  wfh: { dot: 'bg-sky-400', label: 'WFH', cell: 'border-sky-400/20 bg-sky-400/[0.06]' },
  half: { dot: 'bg-amber-300', label: 'Half day', cell: 'border-amber-300/20 bg-amber-300/[0.06]' },
  absent: { dot: 'bg-rose-400', label: 'Absent', cell: 'border-rose-400/25 bg-rose-400/[0.07]' },
  missing: { dot: 'bg-rose-400', label: 'Fix', cell: 'border-rose-400/25 bg-rose-400/[0.07]' },
  leave: { dot: 'bg-violet-400', label: 'Leave', cell: 'border-violet-400/20 bg-violet-400/[0.07]' },
  holiday: { dot: 'bg-fuchsia-400', label: 'Holiday', cell: 'border-fuchsia-400/20 bg-fuchsia-400/[0.07]' },
  weekend: { dot: 'bg-white/15', label: 'Off', cell: 'border-white/[0.04] bg-transparent' },
  today: { dot: 'bg-[var(--cyan)]', label: 'Today', cell: 'border-[var(--cyan)]/40 bg-[var(--cyan)]/[0.07]' },
  future: { dot: 'bg-white/15', label: '', cell: 'border-white/[0.05] bg-white/[0.02]' },
};

const LEGEND: DayState[] = ['present', 'leave', 'holiday', 'missing'];

export default function WeekStrip({ days }: { days: WeekDay[] }) {
  return (
    <div>
      <ol className='grid grid-cols-7 gap-1.5 sm:gap-2'>
        {days.map((d) => {
          const s = STYLE[d.state];
          const fixable = d.state === 'missing' || d.state === 'absent';
          const title = [d.weekday, d.dayNum, d.note ?? s.label, d.hours > 0 ? formatDuration(d.hours, true) : '']
            .filter(Boolean)
            .join(' · ');
          const body = (
            <>
              <span className={`text-[10px] font-medium uppercase tracking-wider ${d.isToday ? 'text-[var(--cyan)]' : 'text-white/40'}`}>
                {d.weekday}
              </span>
              <span className={`text-base font-semibold tabular-nums sm:text-lg ${d.state === 'weekend' || d.state === 'future' ? 'text-white/40' : 'text-white'}`}>
                {d.dayNum}
              </span>
              <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden />
              <span className='hidden h-4 text-[10px] leading-4 text-white/50 sm:block'>
                {d.hours > 0 ? formatDuration(d.hours, true) : s.label}
              </span>
            </>
          );
          const cls = `flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 sm:py-3 ${s.cell}`;
          return (
            <li key={d.date}>
              {fixable ? (
                <Link
                  href={`/employee/attendance?date=${d.date}${d.state === 'missing' && d.note === 'Clock-out missing' ? '&missed=true' : ''}#request`}
                  title={`${title} — tap to request a correction`}
                  aria-label={`${title}. Request a correction`}
                  className={`${cls} transition-transform active:scale-95 hover:border-rose-400/50`}
                >
                  {body}
                </Link>
              ) : (
                <div className={cls} title={title} aria-label={title}>
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className='mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-white/45'>
        {LEGEND.map((k) => (
          <span key={k} className='inline-flex items-center gap-1.5'>
            <span className={`h-1.5 w-1.5 rounded-full ${STYLE[k].dot}`} aria-hidden />
            {k === 'missing' ? 'Needs fixing (tap)' : STYLE[k].label}
          </span>
        ))}
      </div>
    </div>
  );
}
