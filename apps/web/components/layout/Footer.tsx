'use client';

// Footer: a black panel with rounded top. A short CTA + link columns, then a giant XLEVELSUP wordmark made of shifting characters, then a slim bottom bar (socials Â· links Â· made in India).
import Link from 'next/link';
import { m as motion, useReducedMotion } from 'framer-motion';
import AsciiWordmark from './AsciiWordmark';

const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
const EASE = [0.16, 1, 0.3, 1] as const;

const COLUMNS = [
  {
    title: 'Solutions',
    links: [
      { href: '/solutions/brand', label: 'Brand Identity' },
      { href: '/solutions/websites', label: 'Websites' },
      { href: '/solutions/growth-systems', label: 'Growth Systems' },
      { href: '/solutions/digital-marketing', label: 'Digital Marketing' },
      { href: '/solutions/ai-automation', label: 'AI & Automation' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/work', label: 'Work' },
      { href: '/blog', label: 'Blog' },
      { href: '/about', label: 'About' },
      { href: '/team', label: 'Team' },
      { href: '/careers', label: 'Careers' },
      { href: '/contact', label: 'Contact' },
    ],
  },
];

const BOTTOM_LINKS = [
  { href: '/support', label: 'Support' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/contact', label: 'Contact' },
];

const SOCIALS = [
  { href: 'https://www.linkedin.com/company/xlevelsup', label: 'LinkedIn', path: 'M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z' },
  { href: 'https://www.instagram.com/xlevelsup', label: 'Instagram', path: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.266.07 1.646.07 4.85s-.012 3.584-.07 4.85c-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zM5.838 12a6.162 6.162 0 1112.324 0 6.162 6.162 0 01-12.324 0zM12 16a4 4 0 100-8 4 4 0 000 8zm4.965-10.322a1.44 1.44 0 110.002-2.88 1.44 1.44 0 01-.002 2.88z' },
  { href: 'https://x.com/xlevelsup', label: 'X (Twitter)', path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' },
  { href: 'https://www.facebook.com/profile.php?id=61583746927121', label: 'Facebook', path: 'M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z' },
  { href: 'https://www.youtube.com/@xlevelsup', label: 'YouTube', path: 'M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' },
];

export default function Footer() {
  const reduced = useReducedMotion() ?? false;
  const year = new Date().getFullYear();
  const rise = (delay = 0) => ({ initial: { opacity: 0, y: reduced ? 0 : 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.3 }, transition: { duration: 0.9, ease: EASE, delay } });

  return (
    <footer className='relative z-10 rounded-t-[32px] border-t border-white/[0.08] text-white md:rounded-t-[48px]' style={{ background: '#000' }}>
      <div className='xlu-container pt-[clamp(2.5rem,6vh,4rem)]'>
        {/* CTA + link columns */}
        <div className='grid gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]'>
          <motion.div {...rise()}>
            <p className='text-[11px] uppercase tracking-[0.3em] text-white/60'>Ready to Level Up?</p>
            <a href='mailto:hello@xlevelsup.com' className='group mt-4 inline-flex items-center gap-4 text-[clamp(1.9rem,4vw,3.5rem)] font-medium leading-none tracking-[-0.04em]' style={HEADING}>
              <span className='bg-[linear-gradient(90deg,#22D3EE,#A855F7)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-1 transition-[background-size] duration-700 group-hover:bg-[length:100%_2px]'>hello@xlevelsup.com</span>
              <span className='grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/20 text-base transition-all duration-500 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-black md:h-14 md:w-14'>â†—</span>
            </a>
            <p className='mt-6 max-w-[34ch] text-sm leading-relaxed text-white/60'>
              2nd floor, 178 A, Ramachandra Rd, R.S. Puram, Coimbatore 641002 Â· <a href='tel:+919047055888' className='whitespace-nowrap text-white/70 hover:text-white'>+91 90470 55888</a>
            </p>
          </motion.div>
          <div className='grid grid-cols-2 gap-8'>
            {COLUMNS.map((col, i) => (
              <motion.div key={col.title} {...rise(0.08 + i * 0.06)}>
                <p className='mb-4 text-[11px] uppercase tracking-[0.3em] text-white/60'>{col.title}</p>
                <ul className='space-y-2.5'>
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className='group inline-flex items-center gap-2 text-[15px] text-white/70 transition-colors hover:text-white'>
                        <span className='h-px w-0 bg-white transition-all duration-500 group-hover:w-3' />
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Giant character wordmark */}
        <motion.div {...rise(0.1)} className='mt-[clamp(3rem,8vh,5rem)]'>
          <AsciiWordmark />
        </motion.div>

        {/* Bottom bar */}
        <div className='mt-8 flex flex-col items-center gap-5 border-t border-white/[0.08] py-6 text-[13px] text-white/60 md:flex-row md:justify-between'>
          <div className='flex items-center gap-2'>
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.href} aria-label={s.label} target='_blank' rel='noopener noreferrer' className='grid h-9 w-9 place-items-center rounded-full text-white/55 transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-black'>
                <svg className='h-4 w-4' fill='currentColor' viewBox='0 0 24 24' aria-hidden='true'><path d={s.path} /></svg>
              </a>
            ))}
          </div>
          <div className='flex items-center gap-6'>
            {BOTTOM_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className='transition-colors hover:text-white'>{l.label}</Link>
            ))}
          </div>
          <p className='text-center md:text-right'>Proudly made in <Link href='/coimbatore-agency' className='underline decoration-white/20 underline-offset-4 transition-colors hover:text-white'>Coimbatore</Link>, India Â· Â© {year} XLEVELSUP</p>
        </div>
      </div>
    </footer>
  );
}
