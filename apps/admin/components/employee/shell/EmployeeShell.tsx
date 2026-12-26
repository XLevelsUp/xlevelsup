'use client';

/**
 * The employee portal's frame: a sidebar on desktop, a top bar plus bottom
 * tab bar on phones, a "More" sheet for the rest, a Ctrl/⌘+K command palette
 * and the Give-a-Star entry point. Pages render only their own content inside
 * it, so moving between pages swaps the content area and nothing else.
 */

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { employeeLogoutAction } from '@/actions/erp/employee-auth';
import GiveStarModal from '@/components/erp/stars/GiveStarModal';
import EmployeeAvatar from '@/components/ui/EmployeeAvatar';
import { Icon } from '../icons';
import { MOBILE_TABS, isActive, navFor } from './nav';
import CommandPalette from './CommandPalette';

export interface ShellUser {
  name: string;
  employeeCode: string;
  role: string;
  freelancer: boolean;
  viaAdmin: boolean;
  /** Slack profile photo (employees.avatar_url); null shows initials. */
  avatarUrl?: string | null;
  /** On blog_access: adds "Blog" to the menu. Only hides the link; /employee/blog checks access itself. */
  canManageBlog?: boolean;
}

function Avatar({ user, size = 'h-9 w-9 text-xs' }: { user: ShellUser; size?: string }) {
  return <EmployeeAvatar name={user.name} src={user.avatarUrl} className={size} />;
}

function LogoutButton({ className }: { className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type='submit' disabled={pending} className={className}>
      <Icon name='logout' className='h-[18px] w-[18px]' />
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}

function SignOut({ viaAdmin, className }: { viaAdmin: boolean; className: string }) {
  // Bridged from an admin login: there's no portal session to end, so offer
  // the way back to the admin side instead.
  if (viaAdmin) {
    return (
      <Link href='/erp/dashboard' className={className}>
        <Icon name='logout' className='h-[18px] w-[18px]' />
        Back to admin
      </Link>
    );
  }
  return (
    <form action={employeeLogoutAction}>
      <LogoutButton className={className} />
    </form>
  );
}

export default function EmployeeShell({
  user,
  children,
  preview,
}: {
  user: ShellUser;
  children: ReactNode;
  /** Dev preview only: keep menu links inside the preview route. */
  preview?: { base: string; page: string };
}) {
  const pathname = usePathname();
  const activePath = preview ? `/employee/${preview.page}` : pathname;
  const to = (href: string) => (preview ? `${preview.base}?page=${href.split("/").pop()}` : href);
  const nav = navFor(user.freelancer, !!user.canManageBlog);
  const [moreOpen, setMoreOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [starOpen, setStarOpen] = useState(false);

  // Close the sheet whenever the page changes.
  const [lastPath, setLastPath] = useState(activePath);
  if (lastPath !== activePath) {
    setLastPath(activePath);
    setMoreOpen(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  // A signed-in employee can still open the login page; show it bare.
  if (pathname.startsWith('/employee/login')) return <>{children}</>;

  const tabs = nav.filter((n) => MOBILE_TABS.includes(n.href));
  const moreItems = nav.filter((n) => !MOBILE_TABS.includes(n.href));
  const moreActive = moreItems.some((n) => isActive(activePath, n));

  return (
    <div className='min-h-dvh bg-[#0a0a0f] text-white'>
      {/* ───────── Desktop sidebar ───────── */}
      <aside className='fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/[0.06] bg-[#0c0c12] lg:flex'>
        <Link href={to(user.freelancer ? '/employee/attendance' : '/employee/dashboard')} className='flex h-16 items-center gap-2.5 px-5'>
          <Image src='/xlu_logo_mark.svg' alt='' width={32} height={32} className='h-8 w-8' priority />
          <Image src='/xlevelsup_logo_footer.svg' alt='XLEVELSUP' width={116} height={18} className='h-[18px] w-auto' priority />
        </Link>

        <button
          type='button'
          onClick={() => setPaletteOpen(true)}
          className='mx-3 mb-3 flex h-10 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 text-sm text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white/70'
        >
          <Icon name='search' className='h-4 w-4' />
          Search or jump to…
          <kbd className='ml-auto rounded-md border border-white/10 px-1.5 py-0.5 font-sans text-[10px] text-white/40'>Ctrl K</kbd>
        </button>

        <nav aria-label='Employee portal' className='flex-1 space-y-0.5 overflow-y-auto px-3'>
          {nav.map((item) => {
            const active = isActive(activePath, item);
            return (
              <Link
                key={item.href}
                href={to(item.href)}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                  active ? 'bg-white/[0.07] text-white' : 'text-white/55 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {active && <span aria-hidden className='absolute left-0 top-2.5 h-5 w-[3px] rounded-r-full bg-[var(--cyan)]' />}
                <Icon name={item.icon} className={`h-[18px] w-[18px] ${active ? 'text-[var(--cyan)]' : ''}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {!user.freelancer && (
          <div className='px-3 pb-3'>
            <button
              type='button'
              onClick={() => setStarOpen(true)}
              className='flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 text-sm font-semibold text-black transition-colors hover:bg-amber-300'
            >
              <Icon name='star' className='h-4 w-4' strokeWidth={2.2} />
              Give a star
            </button>
          </div>
        )}

        <div className='border-t border-white/[0.06] p-3'>
          <div className='flex items-center gap-3 rounded-xl px-2 py-2'>
            <Avatar user={user} />
            <div className='min-w-0'>
              <p className='truncate text-sm font-medium'>{user.name}</p>
              <p className='truncate text-xs text-white/45'>
                {user.employeeCode}
                {user.role ? ` · ${user.role}` : ''}
              </p>
            </div>
          </div>
          <SignOut
            viaAdmin={user.viaAdmin}
            className='mt-1 flex h-9 w-full items-center gap-3 rounded-xl px-3 text-sm text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white disabled:opacity-60'
          />
        </div>
      </aside>

      {/* ───────── Mobile top bar ───────── */}
      <header className='sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-white/[0.06] bg-[#0a0a0f]/85 px-4 backdrop-blur-md lg:hidden'>
        <Link href={to(user.freelancer ? '/employee/attendance' : '/employee/dashboard')} className='flex items-center gap-2'>
          <Image src='/xlu_logo_mark.svg' alt='' width={28} height={28} className='h-7 w-7' priority />
          <Image src='/xlevelsup_logo_footer.svg' alt='XLEVELSUP' width={104} height={16} className='h-4 w-auto' priority />
        </Link>
        <div className='ml-auto flex items-center gap-1'>
          {!user.freelancer && (
            <button
              type='button'
              aria-label='Search'
              onClick={() => setPaletteOpen(true)}
              className='grid h-10 w-10 place-items-center rounded-full text-white/60 hover:bg-white/5 hover:text-white'
            >
              <Icon name='search' />
            </button>
          )}
          {user.freelancer ? (
            <SignOut
              viaAdmin={user.viaAdmin}
              className='flex h-9 items-center gap-2 rounded-full border border-white/10 px-3 text-xs text-white/70'
            />
          ) : (
            <button type='button' aria-label='Account and more' onClick={() => setMoreOpen(true)} className='rounded-full p-0.5'>
              <Avatar user={user} size='h-8 w-8 text-[11px]' />
            </button>
          )}
        </div>
      </header>

      {/* ───────── Page content ───────── */}
      <div className={`lg:pl-64 ${user.freelancer ? '' : 'pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0'}`}>
        <main id='main' className='mx-auto w-full max-w-[90rem] px-4 py-6 sm:px-6 md:py-8 lg:px-10'>
          {children}
        </main>
      </div>

      {/* ───────── Mobile bottom tabs ───────── */}
      {!user.freelancer && (
        <>
          <button
            type='button'
            onClick={() => setStarOpen(true)}
            aria-label='Give a star'
            className='fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-amber-400 text-black shadow-[0_10px_30px_-8px_rgba(251,191,36,0.6)] active:scale-95 lg:hidden'
          >
            <Icon name='star' className='h-5 w-5' strokeWidth={2.2} />
          </button>

          <nav
            aria-label='Employee portal'
            className='fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-[#0c0c12]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden'
          >
            <div className='mx-auto grid max-w-lg grid-cols-5'>
              {tabs.map((item) => {
                const active = isActive(activePath, item);
                return (
                  <Link
                    key={item.href}
                    href={to(item.href)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                      active ? 'text-white' : 'text-white/45'
                    }`}
                  >
                    <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${active ? 'bg-[var(--cyan)]/15 text-[var(--cyan)]' : ''}`}>
                      <Icon name={item.icon} className='h-[20px] w-[20px]' />
                    </span>
                    {item.label}
                  </Link>
                );
              })}
              <button
                type='button'
                onClick={() => setMoreOpen(true)}
                aria-expanded={moreOpen}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${moreActive ? 'text-white' : 'text-white/45'}`}
              >
                <span className={`grid h-7 w-12 place-items-center rounded-full ${moreActive ? 'bg-[var(--cyan)]/15 text-[var(--cyan)]' : ''}`}>
                  <Icon name='more' className='h-[22px] w-[22px]' strokeWidth={3} />
                </span>
                More
              </button>
            </div>
          </nav>
        </>
      )}

      {/* ───────── "More" bottom sheet (phones) ───────── */}
      {moreOpen && (
        <div className='fixed inset-0 z-50 lg:hidden' role='dialog' aria-modal='true' aria-label='More'>
          <button type='button' aria-label='Close' className='absolute inset-0 animate-[fadeIn_.2s_ease] bg-black/60' onClick={() => setMoreOpen(false)} />
          <div className='absolute inset-x-0 bottom-0 animate-[sheetUp_.28s_cubic-bezier(.2,.8,.2,1)] rounded-t-3xl border-t border-white/10 bg-[#121219] px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3'>
            <span aria-hidden className='mx-auto mb-4 block h-1 w-10 rounded-full bg-white/15' />
            <div className='mb-4 flex items-center gap-3 px-2'>
              <Avatar user={user} size='h-11 w-11 text-sm' />
              <div className='min-w-0'>
                <p className='truncate font-semibold'>{user.name}</p>
                <p className='truncate text-xs text-white/45'>
                  {user.employeeCode}
                  {user.role ? ` · ${user.role}` : ''}
                </p>
              </div>
            </div>
            <div className='grid grid-cols-3 gap-2'>
              {[...moreItems, ...(nav.some((n) => n.href === '/employee/stars') ? [{ href: '/employee/leaderboard', label: 'Leaderboard', icon: 'trophy' as const }] : [])].map((item) => (
                <Link
                  key={item.href}
                  href={to(item.href)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border px-2 py-4 text-xs font-medium transition-colors ${
                    activePath.startsWith(item.href)
                      ? 'border-[var(--cyan)]/30 bg-[var(--cyan)]/10 text-white'
                      : 'border-white/[0.06] bg-white/[0.03] text-white/70 active:bg-white/[0.08]'
                  }`}
                >
                  <Icon name={item.icon} className='h-[22px] w-[22px]' />
                  {item.label}
                </Link>
              ))}
            </div>
            <SignOut
              viaAdmin={user.viaAdmin}
              className='mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.06] text-sm text-white/70 disabled:opacity-60'
            />
          </div>
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        freelancer={user.freelancer}
        canManageBlog={!!user.canManageBlog}
        onGiveStar={() => setStarOpen(true)}
      />
      {!user.freelancer && <GiveStarModal isOpen={starOpen} onClose={() => setStarOpen(false)} />}
    </div>
  );
}
