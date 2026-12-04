// Pop-up animations shown when a visitor clicks a station: a tiny, self-playing demo of what that service delivers.
// Pure CSS keyframes; they replay each time the pop-up opens because the content is re-shown (display none → block).
import type { ReactElement } from 'react';
import type { Station } from './config';
import ServiceIcon from './ServiceIcon';

const HEADING = { fontFamily: 'var(--font-space-grotesk), var(--font-inter), sans-serif' };
const GRADIENT = 'linear-gradient(90deg, #22D3EE, #A855F7)';

// Keyframes used by the pop-ups (rendered once by the overlay).
export const POPUP_CSS = `
@keyframes xlu-pop { 0% { opacity: 0; transform: translateY(12px) scale(0.9); } 100% { opacity: 1; transform: none; } }
@keyframes xlu-rise { 0% { opacity: 0; transform: translateY(8px); } 100% { opacity: 1; transform: none; } }
@keyframes xlu-grow-x { 0% { transform: scaleX(0); } 100% { transform: scaleX(1); } }
@keyframes xlu-grow-y { 0% { transform: scaleY(0); } 100% { transform: scaleY(1); } }
@keyframes xlu-type { 0% { clip-path: inset(0 100% 0 0); } 100% { clip-path: inset(0 0 0 0); } }
@keyframes xlu-heart { 0% { opacity: 0; transform: translateY(0) scale(0.6); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(-46px) scale(1.1); } }
@keyframes xlu-draw { 0% { stroke-dashoffset: 220; } 100% { stroke-dashoffset: 0; } }
@keyframes xlu-dots { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
.xlu-a { animation-fill-mode: both; animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1); }
`;

const a = (name: string, duration: number, delay = 0) => ({ animation: `${name} ${duration}s ${delay}s both cubic-bezier(0.16, 1, 0.3, 1)` });

function Done({ children, delay }: { children: string; delay: number }) {
  return (
    <p className='mt-3 flex items-center gap-1.5 text-[12px] font-medium text-[#4ade80]' style={a('xlu-rise', 0.5, delay)}>
      <svg width='14' height='14' viewBox='0 0 14 14' fill='none' aria-hidden='true'><path d='M3 7.5l2.5 2.5L11 4.5' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' /></svg>
      {children}
    </p>
  );
}

function BrandDemo() {
  return (
    <div>
      <div className='relative mx-auto grid h-[88px] w-[88px] place-items-center rounded-2xl border border-white/10 bg-[#0d0d16]'>
        <span className='absolute h-[60px] w-[12px] origin-center rounded-sm' style={{ background: '#22D3EE', transform: 'rotate(35deg)', ...a('xlu-grow-y', 0.6, 0.15) }} />
        <span className='absolute h-[60px] w-[6px] origin-center rounded-sm bg-white' style={{ transform: 'rotate(-35deg)', ...a('xlu-grow-y', 0.6, 0.45) }} />
      </div>
      <div className='mt-3 flex justify-center gap-2'>
        {['#22D3EE', '#3B82F6', '#A855F7', '#ffffff', '#16162a'].map((c, i) => (
          <span key={c} className='h-6 w-6 rounded-full border border-white/10' style={{ background: c, ...a('xlu-pop', 0.4, 0.8 + i * 0.1) }} />
        ))}
      </div>
      <Done delay={1.5}>Logo & brand kit ready</Done>
    </div>
  );
}

function WebDemo() {
  return (
    <div>
      <div className='overflow-hidden rounded-lg border border-white/10 bg-[#100d26]'>
        <div className='flex items-center gap-1.5 border-b border-white/10 bg-[#1c1838] px-2 py-1.5'>
          {['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} className='h-1.5 w-1.5 rounded-full' style={{ background: c }} />)}
          <span className='ml-1 flex flex-1 items-center gap-1 rounded-full bg-[#2b2650] px-2 py-0.5 text-[11px] font-semibold text-white'>
            <span className='text-[#28c840]'>●</span>
            <span className='inline-block overflow-hidden whitespace-nowrap align-bottom' style={{ animation: 'xlu-type 1s 0.2s both steps(13)' }}>yourbrand.com</span>
          </span>
        </div>
        <div className='flex gap-2 p-2.5'>
          <div className='flex-1' style={a('xlu-rise', 0.5, 1.2)}>
            <p className='text-[15px] font-bold leading-tight text-white' style={HEADING}>Your Brand</p>
            <span className='mt-1 block h-1.5 w-20 rounded bg-white/25' />
            <span className='mt-2 inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold text-white' style={{ background: GRADIENT }}>Shop now</span>
          </div>
          <div className='h-14 w-14 rounded-md' style={{ background: 'linear-gradient(135deg, #6d5cff, #A855F7)', ...a('xlu-pop', 0.5, 1.4) }} />
        </div>
      </div>
      <Done delay={1.9}>Website live</Done>
    </div>
  );
}

function AIDemo() {
  return (
    <div className='flex flex-col gap-2 text-[12px]'>
      <p className='max-w-[80%] self-start rounded-2xl rounded-bl-sm bg-white/10 px-3 py-1.5 text-white' style={a('xlu-rise', 0.5, 0.15)}>Hi, can I get a quote?</p>
      <p className='flex gap-1 self-end rounded-2xl bg-white/5 px-3 py-2' style={a('xlu-rise', 0.3, 0.7)}>
        {[0, 1, 2].map((i) => <span key={i} className='h-1.5 w-1.5 rounded-full bg-white' style={{ animation: `xlu-dots 0.9s ${i * 0.15}s infinite` }} />)}
      </p>
      <p className='max-w-[85%] self-end rounded-2xl rounded-br-sm px-3 py-1.5 text-white' style={{ background: GRADIENT, ...a('xlu-rise', 0.5, 1.4) }}>Sure! Quote sent and call booked.</p>
      <Done delay={2}>Lead qualified automatically</Done>
    </div>
  );
}

function MarketingDemo() {
  return (
    <div>
      <div className='relative rounded-lg border border-white/10 bg-[#100d26] p-2.5' style={a('xlu-pop', 0.5, 0.1)}>
        <div className='flex items-center gap-2'>
          <span className='h-6 w-6 rounded-full' style={{ background: GRADIENT }} />
          <span className='text-[11px] font-semibold text-white'>yourbrand <span className='font-normal text-white/55'>· Sponsored</span></span>
        </div>
        <div className='mt-2 h-14 rounded-md' style={{ background: 'linear-gradient(135deg, #6d5cff, #22D3EE)' }} />
        <p className='mt-2 text-[11px] text-white/70'>New collection is live ✨</p>
        {/* Likes floating up */}
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className='absolute bottom-6 text-[16px] text-[#ff5fa2]' style={{ right: 10 + i * 14, animation: `xlu-heart 1.4s ${0.6 + i * 0.25}s both ease-out` }}>♥</span>
        ))}
      </div>
      <Done delay={1.9}>Campaign live on Meta & Google</Done>
    </div>
  );
}

function GrowthDemo() {
  return (
    <div>
      <div className='relative h-[96px] rounded-lg border border-white/10 bg-[#0d0d16] p-2'>
        <div className='absolute inset-x-3 bottom-2 flex items-end gap-2'>
          {[22, 34, 46, 62].map((h, i) => (
            <span key={h} className='w-5 origin-bottom rounded-t' style={{ height: h, background: i % 2 ? '#A855F7' : '#22D3EE', opacity: 0.55, ...a('xlu-grow-y', 0.6, 0.2 + i * 0.15) }} />
          ))}
        </div>
        <svg className='absolute inset-0 h-full w-full' viewBox='0 0 220 96' fill='none' aria-hidden='true'>
          <polyline points='8,84 60,66 100,72 150,40 204,14' stroke='url(#xlu-g)' strokeWidth='3' strokeLinecap='round' strokeLinejoin='round' strokeDasharray='220' style={{ animation: 'xlu-draw 1.3s 0.5s both ease-out' }} />
          <path d='M192 12 L206 13 L203 27' stroke='#A855F7' strokeWidth='3' strokeLinecap='round' strokeLinejoin='round' style={a('xlu-rise', 0.3, 1.7)} />
          <defs>
            <linearGradient id='xlu-g' x1='0' x2='1'><stop stopColor='#22D3EE' /><stop offset='1' stopColor='#A855F7' /></linearGradient>
          </defs>
        </svg>
      </div>
      <Done delay={2}>Traffic and sales growing</Done>
    </div>
  );
}

const DEMOS: Record<Station['id'], () => ReactElement> = {
  brand: BrandDemo,
  web: WebDemo,
  ai: AIDemo,
  marketing: MarketingDemo,
  growth: GrowthDemo,
};

/** Just the self-playing demo for one service (no card or header); remount it to replay. */
export function StationDemo({ id }: { id: Station['id'] }) {
  const Demo = DEMOS[id];
  return <Demo />;
}

/** The pop-up card for one station (header + its demo). */
export function StationPopup({ station }: { station: Station }) {
  const Demo = DEMOS[station.id];
  return (
    <div className='w-[248px] rounded-2xl border border-[#A855F7]/40 bg-[#0b0b12]/90 p-3.5 shadow-[0_20px_60px_-20px_rgba(168,85,247,0.7)] backdrop-blur-xl' style={a('xlu-pop', 0.45)}>
      <div className='mb-3 flex items-center gap-2.5'>
        <span className='grid h-8 w-8 place-items-center rounded-lg text-white' style={{ background: 'linear-gradient(135deg, #22D3EE, #A855F7)' }}>
          <ServiceIcon id={station.id} size={17} />
        </span>
        <span>
          <span className='block font-mono text-[9px] tracking-[0.2em] text-white/55'>{station.no}</span>
          <span className='block text-[14px] font-medium leading-tight text-white' style={HEADING}>{station.title}</span>
        </span>
      </div>
      <Demo />
    </div>
  );
}
