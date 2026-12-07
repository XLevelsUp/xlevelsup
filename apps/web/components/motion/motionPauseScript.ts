// Shared with the server layout (so no 'use client' here): storage key, <html> class, and the inline <head> script that
// re-applies a saved "paused" choice before first paint, so loops never start for visitors who paused them.
export const MOTION_KEY = 'xlu-motion';
export const MOTION_CLASS = 'xlu-paused';
export const MOTION_PAUSE_SCRIPT = `try{if(localStorage.getItem('${MOTION_KEY}')==='paused')document.documentElement.classList.add('${MOTION_CLASS}')}catch(e){}`;
