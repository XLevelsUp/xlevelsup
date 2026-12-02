'use client';

// Site navbar: full-width and transparent over the hero, then shrinks into a floating glass capsule once scrolled. Links sit in a pill with a sliding hover highlight; Services opens a mega-menu; phones get a full-screen menu.
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { m as motion, AnimatePresence } from 'framer-motion';
import { scrollToContact } from '@/components/marketing/scroll';

const SERVICES = [
  { name: 'Marketing Architecture', desc: 'High-performance websites on Next.js', href: '/solutions/marketing-architecture' },
  { name: 'Search Engineering', desc: 'Programmatic SEO and technical foundations', href: '/solutions/search-engineering' },
  { name: 'Digital Marketing', desc: 'Content, social and paid media', href: '/solutions/digital-marketing' },
  { name: 'Growth Systems', desc: 'Tracking, nurturing and ROAS dashboards', href: '/solutions/growth-systems' },
  { name: 'AI & Automation', desc: 'Agents that qualify, update and support', href: '/solutions/ai-automation' },
];

const LINKS = [
  { name: 'Work', href: '/work' },
  { name: 'About', href: '/about' },
  { name: 'Team', href: '/team' },
];

const EMAIL = 'hello@xlevelsup.com';
const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
const EASE = [0.16, 1, 0.3, 1] as const;
const EASE_CSS = 'cubic-bezier(0.16,1,0.3,1)';

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg className={className} width='14' height='14' viewBox='0 0 14 14' fill='none' aria-hidden='true'>
      <path d='M3 11L11 3M11 3H5M11 3V9' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false); // hides while scrolling down, returns on scroll up
  const [megaOpen, setMegaOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileServices, setMobileServices] = useState(false);
  const [hover, setHover] = useState<{ left: number; width: number } | null>(null); // sliding highlight in the link pill
  const lastY = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - lastY.current) > 6) {
        setHidden(y > lastY.current && y > 160);
        lastY.current = y;
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Escape closes menus; the full-screen menu also locks page scroll.
  useEffect(() => {
    if (!menuOpen && !megaOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      setMegaOpen(false);
    };
    const prev = document.body.style.overflow;
    if (menuOpen) document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, megaOpen]);

  // Hover intent for the mega-menu: open at once, close after a short grace period.
  const openMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMegaOpen(true);
  };
  const closeMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMegaOpen(false), 160);
  };

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname?.startsWith(href));
  const servicesActive = pathname?.startsWith('/solutions');
  const capsule = scrolled || megaOpen;
  const startProject = () => {
    setMenuOpen(false);
    setMegaOpen(false);
    scrollToContact();
  };
  const track = (e: MouseEvent<HTMLElement>) => setHover({ left: e.currentTarget.offsetLeft, width: e.currentTarget.offsetWidth });

  const linkClass = (active: boolean | undefined) =>
    `relative z-10 flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] transition-colors duration-300 ${active ? 'text-white' : 'text-white/65 hover:text-white'}`;
  const dot = (active: boolean | undefined) => active && <span aria-hidden className='h-1 w-1 rounded-full' style={{ background: 'linear-gradient(90deg,#22D3EE,#A855F7)' }} />;

  return (
    <>
      <header
        className='fixed inset-x-0 top-0 z-50 px-3 transition-transform duration-500'
        style={{ transform: hidden && !megaOpen && !menuOpen ? 'translateY(-120%)' : 'translateY(0)', transitionTimingFunction: EASE_CSS }}
        onMouseLeave={closeMega}
      >
        <nav
          aria-label='Main'
          className='relative mx-auto border transition-all duration-700'
          style={{
            maxWidth: capsule ? '1120px' : '100%',
            marginTop: capsule ? 12 : 0,
            borderRadius: capsule ? 999 : 0,
            background: capsule ? 'rgba(14, 14, 22, 0.72)' : 'transparent',
            backdropFilter: capsule ? 'blur(18px) saturate(150%)' : 'none',
            WebkitBackdropFilter: capsule ? 'blur(18px) saturate(150%)' : 'none',
            borderColor: capsule ? 'rgba(255,255,255,0.1)' : 'transparent',
            boxShadow: capsule ? '0 20px 50px -20px rgba(0,0,0,0.6)' : 'none',
            transitionTimingFunction: EASE_CSS,
          }}
        >
          <div className={`flex items-center justify-between transition-all duration-700 ${capsule ? 'h-16 pl-5 pr-2' : 'xlu-container h-20'}`} style={{ transitionTimingFunction: EASE_CSS }}>
            <Link href='/' className='flex items-center' aria-label='XLEVELSUP home'>
              <Image src='/xlevelsup_logo_footer.svg' width={150} height={31} priority alt='XLEVELSUP logo — Websites, Marketing & AI Automation Agency India' className={`h-auto transition-all duration-700 ${capsule ? 'w-[124px]' : 'w-[150px]'}`} />
            </Link>

            {/* Desktop links: a pill with a highlight that slides to the hovered link */}
            <div
              className={`relative hidden items-center rounded-full p-1 transition-colors duration-500 lg:flex ${capsule ? 'border border-transparent' : 'border border-white/10 bg-white/[0.04] backdrop-blur-md'}`}
              onMouseLeave={() => setHover(null)}
            >
              <span
                aria-hidden
                className='absolute top-1 bottom-1 rounded-full bg-white/10 transition-all duration-500'
                style={{ left: hover?.left ?? 0, width: hover?.width ?? 0, opacity: hover ? 1 : 0, transitionTimingFunction: EASE_CSS }}
              />
              <Link href='/work' className={linkClass(isActive('/work'))} aria-current={isActive('/work') ? 'page' : undefined} onMouseEnter={(e) => { track(e); closeMega(); }}>
                {dot(isActive('/work'))}Work
              </Link>
              <button
                type='button'
                className={linkClass(servicesActive || megaOpen)}
                aria-expanded={megaOpen}
                aria-controls='services-menu'
                onMouseEnter={(e) => { track(e); openMega(); }}
                onClick={() => setMegaOpen((o) => !o)}
              >
                {dot(servicesActive)}Services
                <svg className={`h-3 w-3 transition-transform duration-300 ${megaOpen ? 'rotate-180' : ''}`} viewBox='0 0 12 12' fill='none' aria-hidden='true'>
                  <path d='M2.5 4.5L6 8L9.5 4.5' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' strokeLinejoin='round' />
                </svg>
              </button>
              {LINKS.slice(1).map((l) => (
                <Link key={l.href} href={l.href} className={linkClass(isActive(l.href))} aria-current={isActive(l.href) ? 'page' : undefined} onMouseEnter={(e) => { track(e); closeMega(); }}>
                  {dot(isActive(l.href))}{l.name}
                </Link>
              ))}
            </div>

            <div className='flex items-center gap-3'>
              <button
                type='button'
                onClick={startProject}
                className='group hidden h-11 items-center gap-3 rounded-full bg-white pl-5 pr-1.5 text-[14px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5 sm:inline-flex'
              >
                Start a project
                <span className='grid h-8 w-8 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>
                  <Arrow />
                </span>
              </button>
              <button
                type='button'
                className='flex h-11 items-center gap-3 rounded-full border px-4 text-[14px] text-white lg:hidden'
                style={{ borderColor: 'rgba(255,255,255,0.14)' }}
                onClick={() => setMenuOpen(true)}
                aria-label='Open menu'
                aria-expanded={menuOpen}
                aria-controls='mobile-menu'
              >
                Menu
                <span aria-hidden className='flex flex-col gap-1'>
                  <span className='block h-px w-4 bg-white' />
                  <span className='block h-px w-4 bg-white' />
                </span>
              </button>
            </div>
          </div>

          {/* Services mega-menu: a rounded panel that drops below the capsule */}
          <AnimatePresence>
            {megaOpen && (
              <motion.div
                id='services-menu'
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.35, ease: EASE }}
                className='absolute inset-x-0 top-full mt-3 hidden origin-top overflow-hidden rounded-[28px] border lg:block'
                style={{ background: 'rgba(14, 14, 22, 0.94)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', borderColor: 'rgba(255,255,255,0.1)' }}
                onMouseEnter={openMega}
              >
                <div className='grid grid-cols-12 gap-6 p-8'>
                  <div className='col-span-3'>
                    <p className='mb-4 text-[11px] uppercase tracking-[0.3em] text-white/40'>Services</p>
                    <p className='text-2xl font-medium leading-tight tracking-[-0.03em] text-white' style={HEADING}>
                      From first logo to AI agents, under one roof.
                    </p>
                  </div>
                  <ul className='col-span-6 grid grid-cols-2 gap-x-4 gap-y-1'>
                    {SERVICES.map((s) => (
                      <li key={s.href}>
                        <Link href={s.href} onClick={() => setMegaOpen(false)} className='group flex items-start justify-between gap-4 rounded-xl px-4 py-3 transition-colors duration-300 hover:bg-white/[0.05]'>
                          <span>
                            <span className='block text-[16px] font-medium text-white' style={HEADING}>{s.name}</span>
                            <span className='mt-0.5 block text-sm text-white/45'>{s.desc}</span>
                          </span>
                          <Arrow className='mt-1.5 shrink-0 text-white/30 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white' />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className='col-span-3'>
                    <div className='h-full rounded-2xl border p-6' style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'linear-gradient(135deg, rgba(34,211,238,0.1), rgba(168,85,247,0.14))' }}>
                      <p className='mb-2 text-lg font-medium text-white' style={HEADING}>Free growth audit</p>
                      <p className='mb-5 text-sm text-white/55'>We review your brand, site and funnel, then show you the next three moves.</p>
                      <button type='button' onClick={startProject} className='inline-flex items-center gap-2 text-sm font-medium text-white'>
                        Book a call <Arrow />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </header>

      {/* Full-screen mobile menu (outside the header: its backdrop-filter would trap position:fixed children) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key='menu'
            id='mobile-menu'
            role='dialog'
            aria-modal='true'
            aria-label='Menu'
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: EASE }}
            className='fixed inset-0 z-[60] flex flex-col px-6 pb-10 pt-5 lg:hidden'
            style={{ background: '#07070B' }}
          >
            <div className='flex h-10 items-center justify-between'>
              <Image src='/xlevelsup_logo_footer.svg' width={130} height={27} alt='XLEVELSUP' />
              <button type='button' className='flex h-10 items-center gap-2 rounded-full border px-4 text-[14px] text-white' style={{ borderColor: 'rgba(255,255,255,0.14)' }} onClick={() => setMenuOpen(false)}>
                Close
              </button>
            </div>

            <nav className='mt-14 flex flex-1 flex-col' aria-label='Mobile' style={HEADING}>
              {[{ name: 'Home', href: '/' }, { name: 'Work', href: '/work' }, null, ...LINKS.slice(1)].map((l, i) => (
                <motion.div key={l ? l.href : 'services'} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + 0.06 * i, duration: 0.6, ease: EASE }} className='border-b' style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                  {l ? (
                    <Link href={l.href} onClick={() => setMenuOpen(false)} className={`block py-4 text-[2.5rem] font-medium leading-none tracking-[-0.04em] ${isActive(l.href) ? 'text-white' : 'text-white/60'}`}>
                      {l.name}
                    </Link>
                  ) : (
                    <>
                      <button type='button' onClick={() => setMobileServices((o) => !o)} aria-expanded={mobileServices} className={`flex w-full items-center justify-between py-4 text-[2.5rem] font-medium leading-none tracking-[-0.04em] ${servicesActive ? 'text-white' : 'text-white/60'}`}>
                        Services
                        <span className='text-2xl text-white/40'>{mobileServices ? '−' : '+'}</span>
                      </button>
                      <AnimatePresence initial={false}>
                        {mobileServices && (
                          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className='overflow-hidden pb-3'>
                            {SERVICES.map((s) => (
                              <li key={s.href}>
                                <Link href={s.href} onClick={() => setMenuOpen(false)} className='block py-1.5 text-base text-white/55' style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {s.name}
                                </Link>
                              </li>
                            ))}
                          </motion.ul>
                        )}
                      </AnimatePresence>
                    </>
                  )}
                </motion.div>
              ))}
            </nav>

            <div className='mt-8 flex flex-col gap-4'>
              <a href={`mailto:${EMAIL}`} className='text-white/55'>{EMAIL}</a>
              <button type='button' onClick={startProject} className='inline-flex h-12 items-center justify-center gap-3 rounded-full bg-white text-[15px] font-medium text-[#07070B]'>
                Start a project <Arrow />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
