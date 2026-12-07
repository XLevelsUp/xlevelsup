'use client';

// Footer wordmark drawn from shifting monospace characters (canvas). Characters flicker slowly, and scramble + brighten around the cursor. Static under reduced motion.
import { useEffect, useRef } from 'react';

const WORD = 'XLEVELSUP';
const CHARS = 'XLEVELSUP0123456789#%&*+=-/<>{}[]$@';
const TICK_MS = 110; // how often characters change (~9 redraws a second; the shimmer is slow, so this looks the same)
const HOVER_R = 110; // px radius of the cursor effect

export default function AsciiWordmark({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = { x: -999, y: -999 };
    let cells: { x: number; y: number; ch: string; glow: number }[] = [];
    let w = 0;
    let h = 0;
    let cw = 6; // character cell size, scaled to the width so the word stays dense on every screen
    let ch = 9;
    let time = 0;
    let raf = 0;
    let last = 0;
    let visible = true;
    let disposed = false; // set on unmount so a late font-load callback doesn't touch a removed canvas

    const pick = () => CHARS[(Math.random() * CHARS.length) | 0];

    // Rasterise the word once into a mask, then keep the grid cells that land on letters.
    const build = () => {
      if (disposed || canvas.clientWidth < 10) return; // not laid out yet (or already removed): nothing to rasterise, a later resize rebuilds it
      w = canvas.clientWidth;
      h = Math.round(w * 0.2);
      cw = Math.min(7, Math.max(3.2, w / 210)); // ≥3.2px keeps phones to ~1,700 cells instead of ~3,000
      ch = cw * 1.45;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.height = `${h}px`;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mask = document.createElement('canvas');
      mask.width = w;
      mask.height = h;
      const m = mask.getContext('2d');
      if (!m) return;
      const family = getComputedStyle(document.body).getPropertyValue('--font-space-grotesk') || 'sans-serif';
      let size = h;
      m.font = `700 ${size}px ${family}`;
      size = size * (w / m.measureText(WORD).width) * 0.98; // fit the word to the full width
      m.font = `700 ${size}px ${family}`;
      m.textAlign = 'center';
      m.textBaseline = 'middle';
      m.fillText(WORD, w / 2, h / 2 + size * 0.04);
      const data = m.getImageData(0, 0, w, h).data;
      cells = [];
      for (let y = ch / 2; y < h; y += ch) {
        for (let x = cw / 2; x < w; x += cw) {
          if (data[((y | 0) * w + (x | 0)) * 4 + 3] > 120) cells.push({ x, y, ch: pick(), glow: 0 });
        }
      }
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#22D3EE');
      grad.addColorStop(1, '#A855F7');
      ctx.fillStyle = grad;
      ctx.font = `600 ${ch}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const c of cells) {
        const wave = 0.18 * Math.sin(c.x * 0.012 - time * 0.0016); // slow shimmer sweeping across the word
        ctx.globalAlpha = Math.min(1, 0.55 + wave + 0.45 * c.glow);
        ctx.fillText(c.ch, c.x, c.y);
      }
      ctx.globalAlpha = 1;
    };

    const step = (t: number) => {
      raf = requestAnimationFrame(step);
      // Holds still while the site-wide pause button is on (WCAG 2.2.2); picks up again when it's turned off.
      if (!visible || t - last < TICK_MS || document.documentElement.classList.contains('xlu-paused')) return;
      last = t;
      time = t;
      for (const c of cells) {
        const d = Math.hypot(c.x - mouse.x, c.y - mouse.y);
        const near = d < HOVER_R ? 1 - d / HOVER_R : 0;
        c.glow = Math.max(near, c.glow * 0.92); // light trails behind the cursor
        if (near > 0 || Math.random() < 0.035) c.ch = pick();
      }
      draw();
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = -999;
      mouse.y = -999;
    };

    build();
    const ro = new ResizeObserver(() => build());
    ro.observe(canvas);
    document.fonts?.ready.then(build); // rebuild once the display font has loaded
    if (!reduced) {
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      io.observe(canvas);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerleave', onLeave);
      raf = requestAnimationFrame(step);
      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerleave', onLeave);
      };
    }
    return () => {
      disposed = true;
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} role='img' aria-label='XLEVELSUP' className={`block w-full ${className}`} />;
}
