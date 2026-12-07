'use client';

// Site-wide "pause animations" switch (WCAG 2.2.2 Pause, Stop, Hide).
// State lives on <html> as the class `xlu-paused`: CSS loops freeze through globals.css, and JS loops (intervals, 3D, video) read it with useMotionPaused().
// The choice is remembered in localStorage and re-applied before first paint by MOTION_PAUSE_SCRIPT (motionPauseScript.ts) in app/layout.tsx.
import { useSyncExternalStore } from 'react';
import { MOTION_CLASS as CLASS, MOTION_KEY as KEY } from './motionPauseScript';

const listeners = new Set<() => void>();

function isPaused() {
  return document.documentElement.classList.contains(CLASS);
}

export function setMotionPaused(paused: boolean) {
  document.documentElement.classList.toggle(CLASS, paused);
  try {
    if (paused) localStorage.setItem(KEY, 'paused');
    else localStorage.removeItem(KEY);
  } catch {
    // private mode: the choice still applies for this visit
  }
  listeners.forEach((l) => l());
}

/** True while the visitor has paused animations. False on the server. */
export function useMotionPaused() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    isPaused,
    () => false,
  );
}
