/**
 * "Take Friday off, get four days" — spots holidays that sit next to a
 * weekend (Saturdays and Sundays are off) and says how many leave days turn
 * each into a long break.
 */
import type { UpcomingHoliday } from '@/lib/erp/holidays';
import { Icon } from './icons';

interface Tip {
  holiday: UpcomingHoliday;
  /** Days of leave needed (0 = already a long weekend). */
  leave: number;
  /** Days off in a row with that leave. */
  run: number;
  bridge?: string; // the day(s) to take off
}

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function tipFor(h: UpcomingHoliday): Tip | null {
  const dow = new Date(`${h.date}T00:00:00Z`).getUTCDay();
  switch (dow) {
    case 1: // Mon: Sat–Mon
    case 5: // Fri: Fri–Sun
      return { holiday: h, leave: 0, run: 3 };
    case 2: // Tue: take Mon
      return { holiday: h, leave: 1, run: 4, bridge: 'Monday' };
    case 4: // Thu: take Fri
      return { holiday: h, leave: 1, run: 4, bridge: 'Friday' };
    default:
      return null;
  }
}

export default function LongWeekendTips({ holidays }: { holidays: UpcomingHoliday[] }) {
  const tips = holidays
    .filter((h) => h.holiday_type !== 'floater' && h.holiday_type !== 'optional' && h.daysUntil > 0)
    .map(tipFor)
    .filter((t): t is Tip => t !== null)
    .slice(0, 3);

  if (tips.length === 0) return null;

  return (
    <section className='rounded-2xl border border-white/[0.07] bg-gradient-to-br from-violet-500/[0.08] to-transparent p-5 md:p-6'>
      <h2 className='mb-4 flex items-center gap-2 text-[15px] font-semibold text-white'>
        <Icon name='sparkle' className='h-[18px] w-[18px] text-violet-300' />
        Long weekends coming up
      </h2>
      <ul className='grid gap-3 sm:grid-cols-3'>
        {tips.map((t) => {
          const d = new Date(`${t.holiday.date}T00:00:00Z`);
          return (
            <li key={t.holiday.id} className='rounded-xl border border-white/[0.06] bg-black/20 p-4'>
              <p className='text-xs text-white/45'>
                {DAY[d.getUTCDay()]}, {d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })} · in {t.holiday.daysUntil} days
              </p>
              <p className='mt-1 font-medium text-white'>{t.holiday.name}</p>
              <p className='mt-2 text-sm text-violet-200'>
                {t.leave === 0 ? `Already a ${t.run}-day weekend` : `Take ${t.bridge} off → ${t.run} days in a row`}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
