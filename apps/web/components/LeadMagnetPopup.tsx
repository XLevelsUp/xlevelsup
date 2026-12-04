'use client';

// Free growth audit pop-up (opens once per session after 10s). Left: an animated audit preview (score dial + checks ticking). Right: email form → captureEmailLead → booking page. Phones get a bottom sheet.
import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useFormStatus } from 'react-dom';
import { AnimatePresence, m as motion, useReducedMotion } from 'framer-motion';
import { toast } from '@/lib/toast';
import { captureEmailLead, type CaptureEmailResult } from '@/actions/capture-email-lead';

const BOOKING_URL = 'https://cal.com/pranesh-s-zomkol/growth-audit';
const DELAY_MS = 10000;
const EASE = [0.16, 1, 0.3, 1] as const;
const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
const GRADIENT = 'linear-gradient(90deg, #22D3EE, #A855F7)';
const CHECKS = ['Page speed', 'SEO health', 'Mobile experience', 'Conversion path'];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type='submit' disabled={pending} className='group inline-flex h-12 w-full items-center justify-between rounded-full bg-white pl-6 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-70'>
      {pending ? 'Sending…' : 'Get my free audit'}
      <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>
        {pending ? <span className='h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white' /> : '↗'}
      </span>
    </button>
  );
}

/** Animated preview of what the audit looks at: a score dial fills while four checks tick off in turn. */
function AuditPreview({ reduced }: { reduced: boolean }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <div className='relative flex h-full flex-col justify-between overflow-hidden p-7'>
      <span aria-hidden className='pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full opacity-50' style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.5), transparent 70%)' }} />
      <span aria-hidden className='pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full opacity-50' style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.55), transparent 70%)' }} />
      <p className='relative text-[11px] uppercase tracking-[0.3em] text-white/50'>Your site, checked</p>

      <div className='relative mx-auto my-6 grid h-36 w-36 place-items-center'>
        <svg viewBox='0 0 120 120' className='absolute inset-0 -rotate-90'>
          <defs>
            <linearGradient id='xlu-audit' x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stopColor='#22D3EE' />
              <stop offset='100%' stopColor='#A855F7' />
            </linearGradient>
          </defs>
          <circle cx='60' cy='60' r={R} fill='none' stroke='rgba(255,255,255,0.08)' strokeWidth='8' />
          <motion.circle cx='60' cy='60' r={R} fill='none' stroke='url(#xlu-audit)' strokeWidth='8' strokeLinecap='round' strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * 0.08 }} transition={{ duration: reduced ? 0 : 2.4, ease: EASE, delay: 0.3 }} />
        </svg>
        <span className='text-center'>
          <span className='block text-4xl font-medium tracking-[-0.04em] text-white' style={HEADING}>92</span>
          <span className='block text-[10px] uppercase tracking-[0.25em] text-white/55'>Target score</span>
        </span>
      </div>

      <ul className='relative space-y-2.5'>
        {CHECKS.map((c, i) => (
          <motion.li key={c} className='flex items-center gap-3 text-[14px] text-white/80' initial={{ opacity: 0, x: reduced ? 0 : -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE, delay: reduced ? 0 : 0.5 + i * 0.45 }}>
            <span className='grid h-5 w-5 place-items-center rounded-full text-[11px] text-[#07070B]' style={{ background: GRADIENT }}>✓</span>
            {c}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

export default function LeadMagnetPopup() {
  const reduced = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [state, formAction] = useActionState(async (_prev: CaptureEmailResult, formData: FormData) => captureEmailLead(formData), { success: false });

  // Open once per session, 10s after landing.
  useEffect(() => {
    if (sessionStorage.getItem('leadMagnetSeen')) return;
    const t = setTimeout(() => {
      setOpen(true);
      sessionStorage.setItem('leadMagnetSeen', 'true');
    }, DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  // On success: toast, then open the booking page and close.
  useEffect(() => {
    if (!state.success) return;
    toast.success('Email saved! Opening booking page...', { duration: 3000 });
    const t = setTimeout(() => {
      window.open(BOOKING_URL, '_blank');
      setOpen(false);
    }, 1500);
    return () => clearTimeout(t);
  }, [state.success]);

  useEffect(() => {
    if (state.error && !state.success) toast.error(state.error, { duration: 4000 });
  }, [state.error, state.success]);

  // While open: Escape closes, page scroll is locked, the email field gets focus.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    const f = setTimeout(() => input.current?.focus({ preventScroll: true }), 400);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      clearTimeout(f);
    };
  }, [open]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key='lead' className='xlu fixed inset-0 z-[80] flex items-end justify-center p-3 sm:items-center sm:p-6' style={{ background: 'rgba(3,3,6,0.7)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={() => setOpen(false)}>
          <motion.div
            role='dialog'
            aria-modal='true'
            aria-labelledby='lead-title'
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: reduced ? 0 : 40, scale: reduced ? 1 : 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduced ? 0 : 30, scale: reduced ? 1 : 0.98 }}
            transition={{ duration: 0.55, ease: EASE }}
            className='relative grid w-full max-w-[860px] overflow-hidden rounded-[28px] border border-white/10 bg-[#0E0E16] text-white shadow-[0_40px_120px_-30px_rgba(168,85,247,0.45)] md:grid-cols-[0.9fr_1.1fr]'
          >
            <button type='button' onClick={() => setOpen(false)} aria-label='Close' className='absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-300 hover:rotate-90 hover:border-white hover:text-white'>✕</button>

            <div className='hidden border-r border-white/[0.06] bg-white/[0.02] md:block'>
              <AuditPreview reduced={reduced} />
            </div>

            <div className='p-7 md:p-10'>
              {!state.success ? (
                <>
                  <p className='flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-white/50'>
                    <span className='h-1.5 w-1.5 rounded-full bg-[#22D3EE]' style={{ boxShadow: '0 0 10px #22D3EE' }} />
                    Free · 15 minutes
                  </p>
                  <h2 id='lead-title' className='mt-4 text-[clamp(1.8rem,3.4vw,2.5rem)] font-medium leading-[1.02] tracking-[-0.04em]' style={HEADING}>
                    Get a free <span className='text-transparent' style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>growth audit.</span>
                  </h2>
                  <p className='mt-3 text-[15px] leading-relaxed text-white/60'>We check your site&apos;s speed, SEO and conversions, then walk you through the fixes on a 15-min call.</p>

                  <form action={formAction} className='mt-7 space-y-3'>
                    <label htmlFor='lead-email' className='sr-only'>Email</label>
                    <input ref={input} id='lead-email' type='email' name='email' required autoComplete='email' placeholder='you@company.com' className='h-12 w-full rounded-full border border-white/10 bg-white/[0.04] px-5 text-[15px] text-white placeholder:text-white/50 outline-none transition-colors focus-visible:outline-none focus:border-[#A855F7]/70 focus:shadow-[0_0_0_3px_rgba(168,85,247,0.2)] focus:bg-white/[0.06]' />
                    <SubmitButton />
                  </form>
                  <p className='mt-4 text-center text-[12px] text-white/55'>No spam. Just your audit.</p>
                </>
              ) : (
                <div className='py-10 text-center'>
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 14 }} className='mx-auto grid h-16 w-16 place-items-center rounded-full text-2xl text-[#07070B]' style={{ background: GRADIENT }}>✓</motion.span>
                  <p className='mt-5 text-2xl font-medium tracking-[-0.03em]' style={HEADING}>You&apos;re in.</p>
                  <p className='mt-2 text-white/60'>Opening the booking page…</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
