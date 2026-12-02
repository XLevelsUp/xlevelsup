// "The Growth Line": one studio production line, five stations = five services. Edit copy, spacing and timing here.

export const COLORS = {
  bg: '#07070B',
  cyan: '#22D3EE',
  violet: '#A855F7',
  blue: '#3B82F6',
} as const;

export interface Station {
  id: 'brand' | 'web' | 'ai' | 'marketing' | 'growth';
  no: string;
  title: string;
  sub: string; // what the client gets from this station
  done: string; // the product's tag after this station ("what it has become")
}

// Left → right = the order an idea moves through the studio.
export const STATIONS: Station[] = [
  { id: 'brand', no: '01', title: 'Brand', sub: 'Logo & brand kit', done: 'Brand created' },
  { id: 'web', no: '02', title: 'Websites', sub: 'Sites that convert', done: 'Website live' },
  { id: 'ai', no: '03', title: 'AI Automation', sub: 'Agents that work 24/7', done: 'AI automated' },
  { id: 'marketing', no: '04', title: 'Marketing', sub: 'Ads, social & content', done: 'Campaigns live' },
  { id: 'growth', no: '05', title: 'Growth', sub: 'SEO & analytics', done: 'Growing' },
];

export const RAW_TAG = 'Your idea'; // the product's tag before the first station

export const SPACING = 3.96; // world units between stations (five stations span the same width six did at 3.3, so the camera and object sizes stay the same)
export const stationX = (i: number) => (i - (STATIONS.length - 1) / 2) * SPACING;
export const LINE_START = stationX(0) - SPACING * 0.62; // where the idea (light bulb) appears, kept on screen
export const LINE_END = stationX(STATIONS.length - 1) + SPACING * 0.9; // where the finished rocket leaves

export const INTRO = 1.8; // seconds the light bulb glows at the start before setting off
export const HOP = 1.1; // seconds to travel between stations
export const DWELL = 1.4; // seconds each station works on the product
export const TOKENS = 1; // one product at a time, so the eye follows a single story
export const CYCLE = INTRO + (STATIONS.length + 1) * HOP + STATIONS.length * DWELL;

/** Time within a cycle at which the product starts being worked on at station i (used to jump there on click). */
export const stationTime = (i: number) => INTRO + HOP * (i + 1) + DWELL * i + 0.05;

export interface TokenState {
  x: number;
  stage: number; // stations completed: -1 = raw idea … 5 = fully grown
  at: number; // station index the product is being worked on at, or -1 while travelling
  work: number; // 0 → 1 progress of the current station's work
  visible: number; // fade in at the start / out at the end of the line
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Where a product is on the line at time t (seconds), as a pure function. */
export function tokenAt(t: number): TokenState {
  let local = ((t % CYCLE) + CYCLE) % CYCLE;
  // The idea appears and lights up before it starts moving.
  if (local < INTRO) return { x: LINE_START, stage: -1, at: -1, work: local / INTRO, visible: Math.min(1, local / 0.4) };
  local -= INTRO;
  const stops = [LINE_START, ...STATIONS.map((_, i) => stationX(i)), LINE_END];
  for (let k = 0; k < stops.length - 1; k++) {
    if (local < HOP) {
      const u = local / HOP;
      const x = stops[k] + (stops[k + 1] - stops[k]) * easeInOut(u);
      const visible = k === stops.length - 2 ? 1 - u : 1;
      return { x, stage: k - 1, at: -1, work: 0, visible };
    }
    local -= HOP;
    if (k < STATIONS.length) {
      if (local < DWELL) {
        const work = local / DWELL;
        return { x: stops[k + 1], stage: work > 0.55 ? k : k - 1, at: k, work, visible: 1 };
      }
      local -= DWELL;
    }
  }
  return { x: LINE_END, stage: STATIONS.length - 1, at: -1, work: 0, visible: 0 };
}

/** Shared per-frame state, written once per frame by the scene and read by stations/products. */
export interface LineState {
  t: number; // line time (clock + offset)
  clock: number; // raw scene clock
  offset: number; // shifted when a visitor clicks a station, so the product jumps there
  spinAt: number; // clock time of the last click on the product (it does a spin)
  popup: { i: number; at: number }; // station whose pop-up is open, and when it was opened (clock time)
  tokens: TokenState[];
  activity: number[]; // per station: 0 idle → 1 working at its peak
}

// The single live line state (one hero per page). Written by the Timeline and by click handlers, read everywhere else.
export const line: LineState = {
  t: 0,
  clock: 0,
  offset: 0,
  spinAt: -99,
  popup: { i: -1, at: -99 },
  tokens: Array.from({ length: TOKENS }, () => tokenAt(0)),
  activity: STATIONS.map(() => 0),
};

/** Click a station (or its card): the product jumps there and the station starts working on it. */
export function jumpTo(i: number) {
  const cycleStart = Math.floor(line.t / CYCLE) * CYCLE;
  line.offset = cycleStart + stationTime(i) - line.clock;
}

export const POPUP_SECONDS = 6; // how long a station's pop-up stays open (paused while hovered; it also has a close button)
export const BOOST_SECONDS = 1.8; // how long a clicked station plays its 3D animation

type PopupListener = (i: number) => void;
const popupListeners = new Set<PopupListener>();

/** The overlay subscribes here to render the pop-up (React state); returns an unsubscribe. */
export function onPopup(fn: PopupListener) {
  popupListeners.add(fn);
  return () => {
    popupListeners.delete(fn);
  };
}

/** Click a station (or its card): open its pop-up animation and make the station work. */
export function openPopup(i: number) {
  line.popup = { i, at: line.clock };
  popupListeners.forEach((fn) => fn(i));
}

/** Click the product: it does a quick spin. */
export function spinProduct() {
  line.spinAt = line.clock;
}

// Drag state (desktop): a drag rotates the view; a click that followed a drag is ignored.
export const drag = { moved: false };
