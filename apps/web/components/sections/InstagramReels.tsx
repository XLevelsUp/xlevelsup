'use client';

// Instagram: heading column + a staggered row of reel cards that drift at different speeds on scroll. The active card widens and plays inline (hover on desktop, tap on phones); reels Instagram won't stream open on Instagram.
import { useEffect, useRef, useState } from 'react';
import { m as motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { setMotionPaused, useMotionPaused } from '@/components/motion/motionPause';

interface Reel {
  id: string;
  caption: string;
  mediaUrl: string;
  thumbnailUrl: string;
  permalink: string;
  timestamp: string;
  playable: boolean; // false when Instagram withheld media_url, so it renders as a poster
}

const PROFILE = 'https://www.instagram.com/xlevelsup';
const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
const GRADIENT = 'linear-gradient(90deg, #22D3EE, #A855F7)';
const EASE = [0.16, 1, 0.3, 1] as const;
const DRIFT = [16, -8, 12, -14, 6]; // px each card drifts across the section's scroll (a gentle staggered parallax)
// Every card is 500px tall, like an accordion: the active one is 282px wide (a true 9:16 reel), the rest are narrow panels showing a crop of their cover.
// Inactive xl panels (104px) and the xl gap (8px) are sized so the row fits its column at 1280px.

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill='currentColor' viewBox='0 0 24 24' aria-hidden='true'>
      <path d='M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.266.07 1.646.07 4.85s-.012 3.584-.07 4.85c-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zM5.838 12a6.162 6.162 0 1112.324 0 6.162 6.162 0 01-12.324 0zM12 16a4 4 0 100-8 4 4 0 000 8zm4.965-10.322a1.44 1.44 0 110.002-2.88 1.44 1.44 0 01-.002 2.88z' />
    </svg>
  );
}

function timeAgo(timestamp: string): string {
  const diffMs = Date.now() - new Date(timestamp).getTime();
  const days = Math.floor(diffMs / 86_400_000);
  if (days >= 7) return `${Math.floor(days / 7)}w ago`;
  if (days >= 1) return `${days}d ago`;
  const hours = Math.floor(diffMs / 3_600_000);
  return hours >= 1 ? `${hours}h ago` : 'just now';
}

function ReelCard({ reel, i, active, latest, muted, halted, onActivate, onToggleMute, onToggleHalt, onCoverFail, progress, reduced }: { reel: Reel; i: number; active: boolean; latest: boolean; muted: boolean; halted: boolean; onActivate: () => void; onToggleMute: () => void; onToggleHalt: () => void; onCoverFail: () => void; progress: MotionValue<number>; reduced: boolean }) {
  const paused = useMotionPaused();
  const [coverFailed, setCoverFailed] = useState(false);
  const d = reduced || paused ? 0 : DRIFT[i % DRIFT.length];
  const y = useTransform(progress, [0, 1], [d, -d]);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const near = useInView(box, { margin: '200px' }); // the video only exists near the screen, so it never downloads or decodes off screen
  const playing = active && reel.playable && near;
  // halted: the reel's own pause button, or the site-wide pause button (WCAG 2.2.2)
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (playing && !halted) v.play().catch(() => {}); // autoplay may be blocked until the visitor interacts
    else v.pause();
  }, [playing, halted]);

  return (
    <motion.div ref={box} style={{ y }} className={`relative shrink-0 snap-center ${active ? 'w-[max(68vw,282px)] sm:w-[282px]' : 'w-[52vw] sm:w-[190px] lg:w-[150px] xl:w-[104px]'}`} onMouseEnter={onActivate}>
      <div className={`relative h-[500px] overflow-hidden rounded-[22px] border transition-colors duration-500 ${active ? 'border-white/25' : 'border-white/10'}`} style={active ? { boxShadow: '0 30px 80px -30px rgba(168,85,247,0.7)' } : undefined}>
        {playing ? (
          <video ref={video} src={`/api/instagram/reels/video/${reel.id}`} poster={reel.thumbnailUrl || undefined} className='h-full w-full object-cover' muted={muted} loop playsInline preload='metadata' />
        ) : reel.thumbnailUrl && !coverFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={reel.thumbnailUrl} alt={reel.caption ? reel.caption.slice(0, 80) : 'Instagram reel'} loading='lazy' onError={() => { setCoverFailed(true); onCoverFail(); }} className={`h-full w-full object-cover transition-[filter] duration-[400ms] ${active ? 'brightness-100' : 'brightness-[0.55] grayscale-[30%]'}`} />
        ) : (
          // No cover, or Instagram refused it (its image links expire): a quiet brand gradient instead of the browser's broken-image text.
          <span aria-hidden className='absolute inset-0' style={{ background: 'radial-gradient(circle at 30% 25%, rgba(34,211,238,0.22), transparent 60%), radial-gradient(circle at 70% 75%, rgba(168,85,247,0.3), transparent 60%), #16161f' }} />
        )}

        {/* Inactive: tap target that makes this card active */}
        {!active && (
          <button type='button' onClick={onActivate} aria-label='Play this reel' className='absolute inset-0 grid place-items-center'>
            <span className='grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-black/40 backdrop-blur-sm'>
              <Play className='h-4 w-4 translate-x-px fill-white text-white' />
            </span>
          </button>
        )}
        {/* Active but not streamable: open on Instagram */}
        {active && !reel.playable && (
          <a href={reel.permalink} target='_blank' rel='noopener noreferrer' aria-label='Watch this reel on Instagram' className='absolute inset-0 grid place-items-center bg-black/20'>
            <span className='grid h-14 w-14 place-items-center rounded-full border border-white/30 bg-black/50 backdrop-blur-sm'>
              <Play className='h-5 w-5 translate-x-0.5 fill-white text-white' />
            </span>
          </a>
        )}

        {/* Top chips */}
        <div className='pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between'>
          <span className='rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-white backdrop-blur-sm'>
            {latest ? (
              <span className='inline-flex items-center gap-1.5'>
                <span className='h-1.5 w-1.5 rounded-full bg-[#22D3EE]' style={{ boxShadow: '0 0 8px #22D3EE' }} />
                Latest
              </span>
            ) : (
              timeAgo(reel.timestamp)
            )}
          </span>
          {active && reel.playable && (
            <span className='flex gap-1.5'>
              <button type='button' onClick={onToggleHalt} aria-label={halted ? 'Play reel' : 'Pause reel'} className='pointer-events-auto grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-sm'>
                {halted ? <Play className='h-3.5 w-3.5 translate-x-px fill-white' /> : <Pause className='h-3.5 w-3.5 fill-white' />}
              </button>
              <button type='button' onClick={onToggleMute} aria-label={muted ? 'Unmute reel' : 'Mute reel'} className='pointer-events-auto grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-sm'>
                {muted ? <VolumeX className='h-3.5 w-3.5' /> : <Volume2 className='h-3.5 w-3.5' />}
              </button>
            </span>
          )}
        </div>

        {/* Caption on the active card */}
        {active && (
          <div className='pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-4 pt-16'>
            {reel.caption && <p className='line-clamp-2 text-[12px] leading-snug text-white/90'>{reel.caption}</p>}
            <a href={reel.permalink} target='_blank' rel='noopener noreferrer' className='pointer-events-auto mt-2.5 inline-flex items-center gap-1.5 text-[12px] text-white/80 hover:text-white'>
              <InstagramIcon className='h-3.5 w-3.5' /> View on Instagram ↗
            </a>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function InstagramReels() {
  const [reels, setReels] = useState<Reel[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/instagram/reels')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: { reels: Reel[] }) => {
        if (!cancelled && Array.isArray(data.reels) && data.reels.length > 0) setReels(data.reels);
      })
      .catch(() => {}); // section stays hidden when the feed is unavailable
    return () => {
      cancelled = true;
    };
  }, []);

  // The section (and its scroll tracking) only mounts once there are reels, so the scroll target is always attached.
  return reels.length > 0 ? <ReelsSection reels={reels} /> : null;
}

function ReelsSection({ reels }: { reels: Reel[] }) {
  const reduced = useReducedMotion() ?? false;
  const [activeId, setActiveId] = useState(reels[0].id); // the API puts a playable reel first
  const [muted, setMuted] = useState(true);
  const [stopped, setStopped] = useState(false); // the reel's own pause button
  const sitePaused = useMotionPaused(); // the site-wide pause button
  const halted = stopped || sitePaused;
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] });
  // "Latest" comes from timestamps, since the API may promote an older playable reel to the front.
  const latestId = reels.reduce((a, b) => (new Date(b.timestamp) > new Date(a.timestamp) ? b : a)).id;
  // Covers Instagram refused to load. If every cover fails (expired links the server didn't catch), hide the
  // whole section rather than show a row of empty cards.
  const [failedCovers, setFailedCovers] = useState<Set<string>>(() => new Set());
  const withCovers = reels.filter((r) => r.thumbnailUrl).length;
  if (withCovers > 0 && failedCovers.size >= withCovers) return null;

  return (
    <section ref={section} id='reels' className='xlu relative overflow-hidden pb-[clamp(2.5rem,6vh,4.5rem)] pt-0' style={{ background: '#0C0C13' }}>
      <span aria-hidden className='pointer-events-none absolute right-[10%] top-1/4 h-[28rem] w-[28rem] rounded-full opacity-25' style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.7), transparent 70%)' }} />
      <div className='xlu-container grid items-center gap-8 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] xl:gap-16'>
        {/* Heading column */}
        <motion.div initial={{ opacity: 0, y: reduced ? 0 : 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.6, ease: EASE }}>
          <p className='flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-white/50'>
            <span className='h-1.5 w-1.5 rounded-full bg-[#22D3EE]' style={{ boxShadow: '0 0 10px #22D3EE' }} />
            @xlevelsup on Instagram
          </p>
          <h2 className='mt-5 text-[clamp(2.1rem,4vw,3.5rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white' style={HEADING}>
            Behind the build.<br />
            <span className='text-transparent' style={{ backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>In motion.</span>
          </h2>
          <a href={PROFILE} target='_blank' rel='noopener noreferrer' className='group mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-white pl-5 pr-1.5 text-[15px] font-medium text-[#07070B] transition-transform duration-300 hover:-translate-y-0.5'>
            <InstagramIcon className='h-4 w-4' /> Follow @xlevelsup
            <span className='grid h-9 w-9 place-items-center rounded-full bg-[#07070B] text-white transition-transform duration-500 group-hover:rotate-45'>↗</span>
          </a>
        </motion.div>

        {/* Reel row: swipeable on phones, staggered + parallax on desktop */}
        <div className='-mx-[var(--xlu-gutter)] flex snap-x snap-mandatory items-center gap-4 overflow-x-auto px-[var(--xlu-gutter)] py-10 [scrollbar-width:none] lg:mx-0 lg:snap-none lg:justify-center lg:gap-3 xl:gap-2 lg:overflow-visible lg:px-0 xl:justify-end [&::-webkit-scrollbar]:hidden'>
          {reels.map((r, i) => (
            <ReelCard key={r.id} reel={r} i={i} active={r.id === activeId} latest={r.id === latestId} muted={muted} halted={halted} onActivate={() => setActiveId(r.id)} onToggleMute={() => setMuted((m) => !m)} onToggleHalt={() => { if (sitePaused) setMotionPaused(false); setStopped(!halted); }} onCoverFail={() => setFailedCovers((s) => new Set(s).add(r.id))} progress={scrollYProgress} reduced={reduced} />
          ))}
        </div>
      </div>
    </section>
  );
}
