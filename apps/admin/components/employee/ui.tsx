/**
 * Building blocks shared by every employee-portal page: the page header,
 * cards, stat tiles and a progress ring. Server- and client-safe (no hooks),
 * so pages stay server components and only interactive bits ship JS.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className='mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8'>
      <div className='min-w-0'>
        {eyebrow && (
          <p className='mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45'>{eyebrow}</p>
        )}
        <h1 className='text-[clamp(1.6rem,3.2vw,2.25rem)] font-semibold leading-tight tracking-[-0.02em] text-white'>
          {title}
        </h1>
        {subtitle && <p className='mt-1.5 text-sm text-white/55'>{subtitle}</p>}
      </div>
      {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
    </header>
  );
}

export function Card({
  children,
  className = '',
  as: Tag = 'section',
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article';
}) {
  return (
    <Tag className={`rounded-2xl border border-white/[0.07] bg-[#111118] p-5 md:p-6 ${className}`}>
      {children}
    </Tag>
  );
}

export function CardTitle({
  icon,
  children,
  href,
  linkLabel,
}: {
  icon?: IconName;
  children: ReactNode;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className='mb-4 flex items-center justify-between gap-3'>
      <h2 className='flex items-center gap-2 text-[15px] font-semibold text-white'>
        {icon && <Icon name={icon} className='h-[18px] w-[18px] text-white/50' />}
        {children}
      </h2>
      {href && (
        <Link
          href={href}
          className='-mr-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--cyan)] transition-colors hover:bg-white/5'
        >
          {linkLabel ?? 'View all'}
          <Icon name='chevronRight' className='h-3.5 w-3.5' />
        </Link>
      )}
    </div>
  );
}

const TONES = {
  cyan: 'text-[var(--cyan)]',
  violet: 'text-violet-300',
  amber: 'text-amber-300',
  green: 'text-emerald-300',
  rose: 'text-rose-300',
  white: 'text-white',
} as const;
export type Tone = keyof typeof TONES;

export function StatTile({
  label,
  value,
  hint,
  tone = 'white',
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  href?: string;
}) {
  const body = (
    <>
      <p className='text-xs text-white/50'>{label}</p>
      <p className={`mt-1.5 text-2xl font-semibold tabular-nums tracking-tight ${TONES[tone]}`}>{value}</p>
      {hint && <p className='mt-1 text-xs text-white/40'>{hint}</p>}
    </>
  );
  const cls = 'block rounded-2xl border border-white/[0.07] bg-[#111118] p-4 md:p-5';
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-white/15 hover:bg-[#15151e]`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** A ring that fills to `value / max`. Size in px. */
export function ProgressRing({
  value,
  max,
  size = 64,
  stroke = 6,
  color = 'var(--cyan)',
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <div className='relative grid shrink-0 place-items-center' style={{ width: size, height: size }}>
      <svg width={size} height={size} className='-rotate-90' aria-hidden='true'>
        <circle cx={size / 2} cy={size / 2} r={r} fill='none' stroke='rgba(255,255,255,0.08)' strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill='none'
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap='round'
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(.2,.7,.2,1)' }}
        />
      </svg>
      {children && <div className='absolute inset-0 grid place-items-center text-center'>{children}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className='flex flex-col items-center px-4 py-10 text-center'>
      <span className='mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.05] text-white/45'>
        <Icon name={icon} />
      </span>
      <p className='text-sm font-medium text-white/80'>{title}</p>
      {children && <p className='mt-1 max-w-sm text-sm text-white/45'>{children}</p>}
    </div>
  );
}

/** Pill-shaped primary/secondary link button. */
export function ButtonLink({
  href,
  children,
  variant = 'secondary',
  icon,
}: {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  icon?: IconName;
}) {
  const cls =
    variant === 'primary'
      ? 'bg-white text-[#0a0a0f] hover:bg-white/90'
      : 'border border-white/10 bg-white/[0.04] text-white hover:bg-white/[0.08]';
  return (
    <Link
      href={href}
      className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${cls}`}
    >
      {icon && <Icon name={icon} className='h-4 w-4' />}
      {children}
    </Link>
  );
}
