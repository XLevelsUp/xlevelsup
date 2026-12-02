'use client'; // WebGL: client only, loaded via next/dynamic({ ssr: false })

// GrowthLine: one 3D studio production line. A raw idea rides through five stations (brand → web → AI → marketing → growth).
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { BOOST_SECONDS, COLORS, CYCLE, POPUP_SECONDS, SPACING, STATIONS, TOKENS, drag, line, onPopup, openPopup, stationX, tokenAt } from './config';
import { POPUP_CSS, StationPopup } from './StationPopups';
import { Platform, Product, Stations, useStudioMaterials } from './parts';
import ServiceIcon from './ServiceIcon';

export interface GrowthLineProps {
  container: RefObject<HTMLElement | null>; // hero section (off-screen pause)
  reduced: boolean;
  covered?: boolean; // the next section has slid over the hero: stop rendering (it's hidden anyway)
}

// Pop-up state kept beside the frame loop: set by clicks (via onPopup), timestamped on the next frame.
const popupState = { i: -1, at: -99, pending: false };

/** Writes the line's state once per frame (runs before the parts that read it). */
function Timeline({ reduced }: { reduced: boolean }) {
  useFrame(({ clock }) => {
    const L = line;
    L.clock = clock.elapsedTime;
    L.t = L.clock + L.offset; // offset moves when a visitor clicks a station
    L.activity.fill(0);
    for (let k = 0; k < TOKENS; k++) {
      // Reduced motion: a still of the finished product (the rocket) at the Growth station.
      const s = reduced ? { ...tokenAt(0), x: stationX(STATIONS.length - 1), stage: STATIONS.length - 1, at: -1, visible: 1 } : tokenAt(L.t + (k * CYCLE) / TOKENS);
      L.tokens[k] = s;
      if (s.at >= 0) L.activity[s.at] = Math.max(L.activity[s.at], Math.sin(Math.PI * s.work));
    }
    // A clicked station plays its 3D animation while its pop-up is open.
    if (popupState.pending) {
      popupState.at = L.clock;
      popupState.pending = false;
    }
    const since = L.clock - popupState.at;
    if (popupState.i >= 0 && since < BOOST_SECONDS) {
      L.activity[popupState.i] = Math.max(L.activity[popupState.i], Math.sin(Math.PI * Math.min(1, since / BOOST_SECONDS)));
    }
  }, -1);
  return null;
}

/** Camera: a close three-quarter view that fills the screen; pointer parallax, and drag to rotate the studio (springs back). */
function Rig({ container, reduced }: { container: RefObject<HTMLElement | null>; reduced: boolean }) {
  const pointer = useRef({ x: 0, y: 0 });
  const dragView = useRef({ active: false, x0: 0, y0: 0, yaw: 0, pitch: 0 });
  const smooth = useRef({ yaw: 0, pitch: 0 });
  const shiftKey = useRef('');

  useEffect(() => {
    const el = container.current;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = e.clientX / window.innerWidth - 0.5;
      pointer.current.y = e.clientY / window.innerHeight - 0.5;
      const d = dragView.current;
      if (!d.active) return;
      const dx = e.clientX - d.x0;
      const dy = e.clientY - d.y0;
      if (Math.hypot(dx, dy) > 6) drag.moved = true;
      d.yaw = THREE.MathUtils.clamp((-dx / window.innerWidth) * 1.8, -0.7, 0.7);
      d.pitch = THREE.MathUtils.clamp((dy / window.innerHeight) * 0.9, -0.18, 0.3);
    };
    const onDown = (e: PointerEvent) => {
      if (reduced || (e.target as HTMLElement).closest('a, button')) return; // links and buttons keep working normally
      dragView.current = { ...dragView.current, active: true, x0: e.clientX, y0: e.clientY };
      drag.moved = false;
    };
    const onUp = () => {
      dragView.current.active = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    el?.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      el?.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [container, reduced]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const cam = state.camera as THREE.PerspectiveCamera;
    const { width: w, height: h } = state.size;
    const k = reduced ? 0 : 1;
    const d = dragView.current;
    if (!d.active) {
      d.yaw = THREE.MathUtils.damp(d.yaw, 0, 2.5, dt); // let go → the view springs back
      d.pitch = THREE.MathUtils.damp(d.pitch, 0, 2.5, dt);
    }
    const s = smooth.current;
    s.yaw = THREE.MathUtils.damp(s.yaw, -0.06 + (pointer.current.x * 0.08 + d.yaw) * k, 6, dt);
    s.pitch = THREE.MathUtils.damp(s.pitch, 0.34 + (-pointer.current.y * 0.04 + d.pitch) * k, 6, dt);
    // Fit to the screen: stations line up above the six equal card columns (half-width = 3 station spacings),
    // and on short or narrow screens the camera pulls back so the stations still fit between headline and cards.
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const halfH = Math.max(((STATIONS.length / 2) * SPACING * 1.04) / (w / h), 4.4);
    const dist = halfH / tan;
    const target = new THREE.Vector3(0, 1.1, 0);
    cam.position.set(Math.sin(s.yaw) * dist * Math.cos(s.pitch), target.y + Math.sin(s.pitch) * dist, Math.cos(s.yaw) * dist * Math.cos(s.pitch));
    cam.lookAt(target);
    // Lens shift: the line sits in the band between the headline (top) and the card row (bottom).
    const sy = -0.06;
    const key = `${w}x${h}:${sy}`;
    if (shiftKey.current !== key) {
      cam.setViewOffset(w, h, 0, sy * h, w, h);
      shiftKey.current = key;
    }
  });
  return null;
}

// Station cards live in the page (outside the canvas, so text stays crisp) in a fixed bottom row.
const cardEls: (HTMLButtonElement | null)[] = [];

/** Lights up the card of whichever station is working right now. */
function OverlayProjector() {
  useFrame(() => {
    STATIONS.forEach((_, i) => {
      const card = cardEls[i];
      if (card) card.dataset.active = line.activity[i] > 0.12 ? 'true' : 'false';
    });
  });
  return null;
}

/** Station cards (what you get from each service) + the pop-up demo of the last clicked station. */
function Overlay() {
  // Open pop-up as React state; `n` changes on every click so the demo replays even for the same station.
  const [popup, setPopup] = useState<{ i: number; n: number; x: number; y: number } | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      onPopup((i) => {
        popupState.i = i;
        popupState.pending = true;
        // Place it above that station's card right away (no waiting for the 3D frame loop), inside the viewport.
        const card = cardEls[i]?.getBoundingClientRect();
        const box = layer.current?.getBoundingClientRect();
        const x = card && box ? Math.min(box.width - 140, Math.max(140, card.left - box.left + card.width / 2)) : 0;
        const y = card && box ? card.top - box.top - 12 : 0;
        setPopup((p) => ({ i, n: (p?.n ?? 0) + 1, x, y }));
      }),
    [],
  );
  // Close: after a few seconds (unless hovered), on Escape, or on a click anywhere outside the pop-up.
  const [hovered, setHovered] = useState(false);
  const popupBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!popup || hovered) return;
    const t = setTimeout(() => setPopup(null), POPUP_SECONDS * 1000);
    return () => clearTimeout(t);
  }, [popup, hovered]);
  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPopup(null);
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (popupBox.current?.contains(target) || cardEls.some((c) => c?.contains(target))) return;
      setPopup(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [popup]);
  const close = () => {
    setPopup(null);
    setHovered(false);
  };

  return (
    <div ref={layer} role='group' aria-label='Our six services' className='pointer-events-none absolute inset-0 overflow-hidden'>
      {/* Fixed card row along the bottom: always fully visible, one column per station */}
      <div className='absolute inset-x-0 bottom-5 grid grid-cols-5 gap-3 px-6 xl:gap-4 xl:px-10'>
      {STATIONS.map((s, i) => (
        <button
          type='button'
          key={s.id}
          ref={(el) => { cardEls[i] = el; }}
          onClick={() => openPopup(i)}
          aria-label={`${s.title}: ${s.sub}. See a short demo`}
          data-active='false'
          className='group pointer-events-auto relative mx-auto w-full max-w-[220px] cursor-pointer rounded-xl border border-white/10 bg-[#0b0b12]/80 px-3 py-2.5 text-left backdrop-blur-md transition-[border-color,box-shadow,transform] duration-500 hover:-translate-y-0.5 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 data-[active=true]:border-[#A855F7]/60 data-[active=true]:shadow-[0_0_40px_-12px_rgba(168,85,247,0.8)]'
        >
          <div className='flex items-center gap-2.5'>
            <span className='grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-white/70 transition-colors duration-500 group-data-[active=true]:border-transparent group-data-[active=true]:bg-gradient-to-br group-data-[active=true]:from-[#22D3EE] group-data-[active=true]:to-[#A855F7] group-data-[active=true]:text-white'>
              <ServiceIcon id={s.id} size={17} />
            </span>
            <span className='min-w-0'>
              <span className='block font-mono text-[9px] tracking-[0.2em] text-white/40'>{s.no}</span>
              <span className='block truncate text-[13px] font-medium leading-tight text-white' style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}>{s.title}</span>
            </span>
          </div>
          <p className='mt-1.5 truncate text-[11px] text-white/55'>{s.sub}</p>
          {/* Tells visitors the card is clickable; swaps to "In progress" while the station works */}
          <p className='mt-1.5 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#7dd3fc] group-data-[active=true]:hidden'>
            See demo <span aria-hidden className='transition-transform duration-300 group-hover:translate-x-0.5'>▸</span>
          </p>
          <p className='mt-1.5 hidden items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#c4a7ff] group-data-[active=true]:flex'>
            <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-[#A855F7]' /> In progress
          </p>
        </button>
      ))}
      </div>
      {/* Pop-up demo for the clicked station, above its card */}
      <style>{POPUP_CSS}</style>
      {popup && (
        <div
          ref={popupBox}
          role='dialog'
          aria-label={`${STATIONS[popup.i].title} demo`}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          className='pointer-events-auto absolute left-0 top-0 z-10'
          style={{ transform: `translate(${popup.x}px, ${popup.y}px) translate(-50%, -100%)` }}
        >
          <div className='relative'>
            <StationPopup key={popup.n} station={STATIONS[popup.i]} />
            <button
              type='button'
              onClick={close}
              aria-label='Close demo'
              className='absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full border border-white/15 bg-white/5 text-[13px] text-white/70 transition-colors hover:bg-white/15 hover:text-white'
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GrowthLine({ container, reduced, covered = false }: GrowthLineProps) {
  const [mobile] = useState(() => window.matchMedia('(max-width: 1023px), (pointer: coarse)').matches);
  const [lowEnd] = useState(() => mobile || (navigator.hardwareConcurrency ?? 8) <= 4);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [container]);

  return (
    <div className='absolute inset-0 transition-opacity duration-[1400ms]' style={{ opacity: ready ? 1 : 0 }}>
      <Canvas
        eventSource={container as RefObject<HTMLElement>} // clicks on stations work through the copy layer
        eventPrefix='client'
        shadows={!lowEnd}
        frameloop={!inView || !tabVisible || covered ? 'never' : reduced ? 'demand' : 'always'}
        dpr={[1, 1.25]}
        camera={{ position: [0, 10, 22], fov: 30, near: 0.1, far: 120 }}
        gl={{ antialias: lowEnd, powerPreference: 'high-performance' }}
        onCreated={() => requestAnimationFrame(() => setReady(true))}
      >
        <StudioScene container={container} lowEnd={lowEnd} reduced={reduced} />
      </Canvas>
      <Overlay />
    </div>
  );
}

function StudioScene({ container, lowEnd, reduced }: { container: RefObject<HTMLElement | null>; lowEnd: boolean; reduced: boolean }) {
  const m = useStudioMaterials();
  return (
    <>
      <color attach='background' args={[COLORS.bg]} />
      <fog attach='fog' args={[COLORS.bg, 26, 48]} />
      <Timeline reduced={reduced} />
      <Rig container={container} reduced={reduced} />

      {/* Studio light: soft top boxes for the metals, cyan/violet strips for the brand edge light */}
      <Environment resolution={256} frames={1} environmentIntensity={0.9}>
        <Lightformer form='rect' intensity={3} position={[0, 8, 6]} scale={[20, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form='rect' intensity={1} position={[-10, 3, 4]} scale={[4, 8, 1]} target={[0, 0, 0]} />
        <Lightformer form='rect' intensity={2} color={COLORS.cyan} position={[-12, 2, -6]} scale={[2, 10, 1]} target={[0, 0, 0]} />
        <Lightformer form='rect' intensity={2} color={COLORS.violet} position={[12, 2, -6]} scale={[2, 10, 1]} target={[0, 0, 0]} />
      </Environment>
      <ambientLight intensity={0.3} />
      <directionalLight position={[6, 12, 8]} intensity={1.6} castShadow={!lowEnd} shadow-mapSize={[1024, 1024]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <spotLight position={[-12, 5, -6]} color={COLORS.cyan} intensity={160} angle={0.7} penumbra={1} distance={30} />
      <spotLight position={[12, 5, -6]} color={COLORS.violet} intensity={160} angle={0.7} penumbra={1} distance={30} />

      <Platform m={m} reduced={reduced} />
      <Stations m={m} reduced={reduced} />
      {Array.from({ length: TOKENS }, (_, k) => <Product key={k} k={k} m={m} />)}
      <OverlayProjector />
      <ContactShadows position={[0, 0.011, -0.4]} opacity={0.55} scale={[30, 8]} blur={2.2} far={4} resolution={lowEnd ? 256 : 512} />

      {!lowEnd && (
        <EffectComposer multisampling={2}>
          <Bloom mipmapBlur intensity={0.5} luminanceThreshold={0.85} luminanceSmoothing={0.2} radius={0.55} />
          <Vignette offset={0.28} darkness={0.65} />
        </EffectComposer>
      )}
    </>
  );
}
