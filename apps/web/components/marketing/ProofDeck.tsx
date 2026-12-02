'use client';

// ProofDeck: CSS-3D card deck (values + client results) that tilts with the pointer, auto-shuffles, and swipes; content in proofDeck.data.ts.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  animate,
  m as motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
  type TargetAndTransition,
  type Transition,
} from 'framer-motion';
import { project, springMomentum } from './motion';
import { DECK_CARDS, type DeckAccent, type DeckCard } from './proofDeck.data';

/* -- Tuning ---------------------------------------------------------------- */

const VISIBLE = 4; // cards drawn in the stack; the rest wait, invisible, at the back
const AUTO_MS = 4600; // how long each card stays in front while autoplaying
const SWIPE_PX = 70; // projected drag distance that commits a swipe
const SWING_PX = 240; // how far a card swings sideways while changing places
const REST_ROTATE_X = 8; // resting deck angle (deg) — shows the stack's depth
const REST_ROTATE_Y = -16;

const ACCENT: Record<DeckAccent, string> = {
  cyan: 'var(--xlu-brand-1)',
  blue: 'var(--xlu-brand-2)',
  violet: 'var(--xlu-brand-3)',
  magenta: 'var(--xlu-brand-4)',
};

const mod = (n: number, m: number) => ((n % m) + m) % m;
const pad = (n: number) => String(n).padStart(2, '0');
const cardLabel = (c: DeckCard) => (c.kind === 'value' ? c.title : `${c.client}: ${c.metric} ${c.metricLabel}`);

/** Resting pose for a stack position (0 = front). Each step is further back, up and right. */
function slotPose(slot: number) {
  const d = Math.min(slot, VISIBLE - 1);
  return {
    x: d * 18,
    y: d * -20,
    z: d * -90, // real depth — this is what makes the browser sort the cards
    rotateY: 0,
    rotateZ: d * 2.4, // slight fan
    opacity: slot < VISIBLE ? 1 : 0,
  };
}

/** The card currently changing places, and which way it is going. */
interface Move {
  id: string;
  kind: 'toBack' | 'toFront';
  /** Sideways swing in px; negative swings left. */
  swing: number;
}

/* -- Deck ------------------------------------------------------------------ */

export default function ProofDeck() {
  const reduced = useReducedMotion() ?? false;
  const total = DECK_CARDS.length;

  const [active, setActive] = useState(0); // index of the front card
  const activeRef = useRef(0); // same value, readable synchronously in handlers
  const [move, setMove] = useState<Move | null>(null);
  const [entrance, setEntrance] = useState(true); // first-mount fan-out

  // Everything that can pause autoplay.
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const playing = !reduced && !userPaused && !hovered && !dragging && inView && pageVisible;

  const root = useRef<HTMLDivElement>(null);

  /** Advance (+1) or go back (-1) one card, animating the card that changes places. */
  const step = useCallback(
    (dir: 1 | -1, swing = -SWING_PX) => {
      const from = activeRef.current;
      const to = mod(from + dir, total);
      activeRef.current = to;
      // Forward: old front card tucks to the back. Back: rear card swings to the front.
      const mover = DECK_CARDS[dir === 1 ? from : to];
      setMove({ id: mover.id, kind: dir === 1 ? 'toBack' : 'toFront', swing });
      setActive(to);
    },
    [total],
  );

  /** Jump straight to a card (dots) — everything springs, nothing swings. */
  const goTo = useCallback((k: number) => {
    activeRef.current = k;
    setMove(null);
    setActive(k);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setEntrance(false), 1600);
    return () => clearTimeout(t);
  }, []);

  // Autoplay — restarts on every change, so a manual move resets the timer.
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => step(1), AUTO_MS);
    return () => clearTimeout(t);
  }, [playing, active, step]);

  // Pause when the hero scrolls away or the tab is hidden.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    const onVis = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Pointer tilt + glare — fine pointers only (touch has no hover position).
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 50, damping: 18 });
  const sy = useSpring(py, { stiffness: 50, damping: 18 });
  const rotateY = useTransform(sx, (v) => REST_ROTATE_Y + v * 18);
  const rotateX = useTransform(sy, (v) => REST_ROTATE_X - v * 12);
  const glareX = useTransform(sx, (v) => `${50 + v * 90}%`);
  const glareY = useTransform(sy, (v) => `${30 + v * 90}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.11), transparent 52%)`;

  useEffect(() => {
    if (reduced || !window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      px.set(e.clientX / window.innerWidth - 0.5);
      py.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [px, py, reduced]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  const current = DECK_CARDS[active];

  return (
    <div
      ref={root}
      role='region'
      aria-roledescription='carousel'
      aria-label='XLEVELSUP values and client results'
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className='relative mx-auto w-full max-w-[30rem] select-none rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--xlu-brand-1)]'
    >
      <style>{`
        @keyframes xlu-deck-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .xlu-deck-progress { transform-origin: left; animation-name: xlu-deck-progress; animation-timing-function: linear; animation-fill-mode: forwards; }
      `}</style>

      {/* Stage — the perspective camera for the deck */}
      <div className='relative h-[25rem] sm:h-[29rem] xl:h-[33rem]' style={{ perspective: '1400px', perspectiveOrigin: '50% 35%' }}>
        {/* Slow float */}
        <motion.div
          className='absolute inset-0 flex items-end justify-center'
          style={{ transformStyle: 'preserve-3d' }}
          animate={reduced ? undefined : { y: [0, -10, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Tilt — resting angle + pointer response. Sized to one card; cards stack inside. */}
          <motion.div
            className='relative h-[21.5rem] w-[17rem] sm:h-[25rem] sm:w-[19.5rem] xl:h-[28.5rem] xl:w-[22rem]'
            style={{ x: -24, rotateX, rotateY, transformStyle: 'preserve-3d' }}
          >
            {DECK_CARDS.map((card, i) => (
              <Card
                key={card.id}
                card={card}
                index={i}
                total={total}
                slot={mod(i - active, total)}
                move={move?.id === card.id ? move : null}
                entrance={entrance}
                reduced={reduced}
                playing={playing}
                progressKey={active}
                glare={glare}
                onSwipe={(dir, swing) => step(dir, swing)}
                onDragChange={setDragging}
              />
            ))}
          </motion.div>
        </motion.div>
      </div>

      {/* Controls */}
      <div className='mt-5 flex items-center justify-center gap-2'>
        <DeckButton label='Previous card' onClick={() => step(-1)}>
          <path strokeLinecap='round' strokeLinejoin='round' d='M15 19l-7-7 7-7' />
        </DeckButton>

        <div className='flex items-center'>
          {DECK_CARDS.map((c, k) => (
            <button
              key={c.id}
              type='button'
              onClick={() => goTo(k)}
              aria-label={`Show card ${k + 1}: ${cardLabel(c)}`}
              aria-current={k === active ? 'true' : undefined}
              className='p-1.5'
            >
              <span
                className='block h-1.5 rounded-full transition-all duration-[var(--xlu-dur-base)]'
                style={{
                  width: k === active ? 22 : 6,
                  background: k === active ? 'var(--xlu-brand-gradient)' : 'var(--xlu-ink-faint)',
                }}
              />
            </button>
          ))}
        </div>

        <DeckButton label='Next card' onClick={() => step(1)}>
          <path strokeLinecap='round' strokeLinejoin='round' d='M9 5l7 7-7 7' />
        </DeckButton>

        {!reduced && (
          <DeckButton label={userPaused ? 'Play card rotation' : 'Pause card rotation'} onClick={() => setUserPaused((p) => !p)}>
            {userPaused ? (
              <path strokeLinejoin='round' d='M8 5.5v13l10-6.5-10-6.5z' />
            ) : (
              <path strokeLinecap='round' d='M9 6v12M15 6v12' />
            )}
          </DeckButton>
        )}
      </div>

      <p className='sr-only' aria-live={playing ? 'off' : 'polite'}>
        {`Card ${active + 1} of ${total}: ${cardLabel(current)}`}
      </p>
    </div>
  );
}

/* -- Card ------------------------------------------------------------------ */

interface CardProps {
  card: DeckCard;
  index: number;
  total: number;
  /** Stack position, 0 = front. */
  slot: number;
  /** Set only on the card currently changing places. */
  move: Move | null;
  entrance: boolean;
  reduced: boolean;
  playing: boolean;
  progressKey: number;
  glare: MotionValue<string>;
  onSwipe: (dir: 1 | -1, swing: number) => void;
  onDragChange: (dragging: boolean) => void;
}

function Card({ card, index, total, slot, move, entrance, reduced, playing, progressKey, glare, onSwipe, onDragChange }: CardProps) {
  const isFront = slot === 0;
  const hidden = slot >= VISIBLE;
  const pose = slotPose(slot);
  const accent = ACCENT[card.accent];

  // Per-card drag offset, so a swiped card springs back smoothly after leaving the front.
  const dragX = useMotionValue(0);
  const dragStart = useRef<number | null>(null);

  let target: TargetAndTransition;
  let transition: Transition;
  if (reduced) {
    // Reduced motion: positions change instantly, only opacity fades.
    target = pose;
    transition = { default: { duration: 0 }, opacity: { duration: 0.25 } };
  } else if (move) {
    // Swing out toward the viewer, then into the new slot (`null` = start from current value).
    const lean = move.swing < 0 ? 1 : -1;
    target = {
      x: [null, move.swing, pose.x],
      y: [null, -46, pose.y],
      z: [null, 120, pose.z],
      rotateY: [null, 26 * lean, 0],
      rotateZ: [null, -10 * lean, pose.rotateZ],
      opacity: [null, 1, pose.opacity],
    };
    transition = { duration: 0.95, times: [0, 0.42, 1], ease: [0.32, 0.72, 0, 1] };
  } else {
    target = pose;
    transition = {
      type: 'spring',
      bounce: 0,
      duration: entrance ? 0.9 : 0.7,
      delay: entrance ? 0.7 + Math.min(slot, VISIBLE) * 0.09 : Math.min(slot, VISIBLE) * 0.04,
    };
  }

  /* Swipe — pointer events, 1:1 tracking, velocity-projected release. */
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isFront || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = e.clientX - dragX.get();
    onDragChange(true);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return;
    dragX.set(e.clientX - dragStart.current);
  };
  const endDrag = () => {
    if (dragStart.current === null) return;
    dragStart.current = null;
    onDragChange(false);
    const velocity = dragX.getVelocity();
    const travel = dragX.get() + project(velocity);
    if (travel < -SWIPE_PX) onSwipe(1, -SWING_PX); // swiped left → next
    else if (travel > SWIPE_PX) onSwipe(-1, SWING_PX); // swiped right → previous
    animate(dragX, 0, { ...springMomentum, velocity });
  };

  return (
    <motion.article
      role='group'
      aria-roledescription='slide'
      aria-label={`${index + 1} of ${total}`}
      aria-hidden={!isFront}
      inert={!isFront}
      className='absolute inset-0'
      initial={reduced ? false : { ...slotPose(0), opacity: hidden ? 0 : 1 }}
      animate={target}
      transition={transition}
      style={{ pointerEvents: isFront ? 'auto' : 'none', willChange: 'transform' }}
    >
      <motion.div
        className={`h-full w-full ${isFront ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={{ x: dragX, touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className='relative h-full overflow-hidden rounded-[1.75rem] border'
          style={{
            borderColor: 'var(--xlu-hairline)',
            background: `radial-gradient(120% 80% at 100% 0%, color-mix(in srgb, ${accent} 24%, transparent) 0%, transparent 58%), linear-gradient(160deg, var(--xlu-surface-2) 0%, var(--xlu-surface-1) 72%)`,
            boxShadow: '0 40px 80px -30px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.07)',
          }}
        >
          {card.kind === 'value' ? (
            <ValueFace card={card} index={index} total={total} accent={accent} />
          ) : (
            <ProofFace card={card} index={index} total={total} accent={accent} />
          )}

          {/* Pointer glare — front card only */}
          {isFront && !reduced && (
            <motion.div aria-hidden className='pointer-events-none absolute inset-0' style={{ background: glare }} />
          )}

          {/* Brand-gradient edge that lights up on the front card */}
          <div
            aria-hidden
            className='pointer-events-none absolute inset-0 rounded-[inherit] p-px transition-opacity duration-700'
            style={{
              background: 'var(--xlu-brand-gradient)',
              WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              opacity: isFront ? 0.75 : 0,
            }}
          />

          {/* Cards further back sink into shadow */}
          <div
            aria-hidden
            className='pointer-events-none absolute inset-0 transition-opacity duration-700'
            style={{ background: 'var(--xlu-surface-0)', opacity: Math.min(slot, VISIBLE - 1) * 0.2 }}
          />

          {/* Autoplay progress — front card only */}
          {isFront && playing && (
            <span
              key={progressKey}
              aria-hidden
              className='xlu-deck-progress absolute bottom-0 left-0 h-[2px] w-full'
              style={{ background: 'var(--xlu-brand-gradient)', animationDuration: `${AUTO_MS}ms` }}
            />
          )}
        </div>
      </motion.div>
    </motion.article>
  );
}

/* -- Card faces ------------------------------------------------------------ */

function CardHeader({ label, index, total, accent }: { label: string; index: number; total: number; accent: string }) {
  return (
    <div className='flex items-center justify-between'>
      <span
        className='inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em]'
        style={{ borderColor: 'var(--xlu-hairline)', color: 'var(--xlu-ink-muted)', background: 'rgba(255,255,255,0.03)' }}
      >
        <span className='h-1.5 w-1.5 rounded-full' style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
        {label}
      </span>
      <span className='font-mono text-xs tabular-nums' style={{ color: 'var(--xlu-ink-faint)' }}>
        {pad(index + 1)} / {pad(total)}
      </span>
    </div>
  );
}

function ValueFace({ card, index, total, accent }: { card: Extract<DeckCard, { kind: 'value' }>; index: number; total: number; accent: string }) {
  return (
    <div className='flex h-full flex-col p-6 sm:p-7'>
      <CardHeader label='How we work' index={index} total={total} accent={accent} />
      <div
        aria-hidden
        className='mt-3 text-[6.5rem] font-bold leading-none tracking-[-0.05em] sm:text-[8rem]'
        style={{ color: 'transparent', WebkitTextStroke: `1.5px color-mix(in srgb, ${accent} 70%, transparent)` }}
      >
        {card.numeral}
      </div>
      <div className='mt-auto'>
        <p className='text-2xl font-bold leading-tight tracking-[-0.01em] sm:text-[1.7rem]'>{card.title}</p>
        <p className='mt-2 text-base leading-relaxed' style={{ color: 'var(--xlu-ink-subtle)' }}>
          {card.body}
        </p>
      </div>
    </div>
  );
}

function ProofFace({ card, index, total, accent }: { card: Extract<DeckCard, { kind: 'proof' }>; index: number; total: number; accent: string }) {
  return (
    <div className='flex h-full flex-col p-6 sm:p-7'>
      <CardHeader label='Client result' index={index} total={total} accent={accent} />
      <div className='mt-auto'>
        <p className='xlu-brand-text text-[4rem] font-bold leading-none tracking-[-0.03em] sm:text-[4.75rem]'>{card.metric}</p>
        <p className='mt-2 text-lg' style={{ color: 'var(--xlu-ink-muted)' }}>
          {card.metricLabel}
        </p>
        {card.extra && (
          <span
            className='mt-3 inline-block rounded-full border px-3 py-1 text-sm'
            style={{ borderColor: 'var(--xlu-hairline)', color: 'var(--xlu-ink-muted)' }}
          >
            {card.extra}
          </span>
        )}
        <div className='mt-5 h-px' style={{ background: 'var(--xlu-hairline)' }} />
        <div className='mt-4 flex items-end justify-between gap-3'>
          <div>
            <p className='font-semibold'>{card.client}</p>
            <p className='text-sm' style={{ color: 'var(--xlu-ink-subtle)' }}>
              {card.person}
            </p>
          </div>
          <p className='max-w-[8rem] text-right text-[0.7rem] uppercase leading-snug tracking-[0.12em]' style={{ color: 'var(--xlu-ink-faint)' }}>
            {card.service}
          </p>
        </div>
      </div>
    </div>
  );
}

/* -- Small round icon button ---------------------------------------------- */

function DeckButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type='button'
      onClick={onClick}
      aria-label={label}
      className='xlu-pressable grid h-9 w-9 place-items-center rounded-full border transition-colors duration-[var(--xlu-dur-base)] hover:border-[color-mix(in_srgb,var(--xlu-brand)_45%,transparent)]'
      style={{ borderColor: 'var(--xlu-hairline)', background: 'rgba(255,255,255,0.04)', color: 'var(--xlu-ink-muted)' }}
    >
      <svg className='h-4 w-4' fill='none' stroke='currentColor' strokeWidth='2' viewBox='0 0 24 24' aria-hidden='true'>
        {children}
      </svg>
    </button>
  );
}
