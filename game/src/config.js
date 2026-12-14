// Hollowmere's fixed numbers: the logical canvas, where the lake sits in it, how metres map to
// pixels, how fast the day runs, and the fonts and inks every screen shares.

/** The logical canvas; the page scales it to fit the window. */
export const VIEW_W = 1280;
export const VIEW_H = 800;

/** Where the far shore meets the lake, and the near surface line of the underwater cutaway. */
export const HORIZON_Y = 270;
export const WATER_Y = 340;

/** 0 m out from the bank: the end of the dock (or the rowboat's bow). */
export const DOCK_END_X = 236;
export const DOCK_TOP_Y = WATER_Y - 20;
/** Horizontal metres and depth metres, in pixels. */
export const PX_PER_M = 19;
export const PX_PER_DEPTH_M = 50;

/** One fixed simulation step. */
export const STEP = 1 / 60;

/** The day: 3 game minutes pass each real second, from 5:30 to 21:30 (23:45 with the storm lantern). */
export const GAME_MINUTES_PER_SECOND = 3;
export const DAY_START = 5 * 60 + 30;
export const DAY_END = 21 * 60 + 30;
export const LANTERN_END = 23 * 60 + 45;
export const TRAVEL_MINUTES = 30;

export const CREEL_BASE = 8;
export const CREEL_BIG = 14;
export const START_COINS = 40;
export const WORM_COST = 1;

export const SAVE_KEY = 'hollowmere.save.v1';

export const FONT_SERIF = 'Georgia, "DejaVu Serif", "Times New Roman", serif';
export const FONT_SANS = '"Trebuchet MS", "DejaVu Sans", Verdana, sans-serif';

/** Inks: parchment, ink on it, the HUD's night glass and its brass trim. */
export const PAPER = '#f2e4c0';
export const PAPER_EDGE = '#c9a96a';
export const INK = '#2b1d12';
export const INK_SOFT = '#6b5134';
export const GLASS = 'rgba(14, 22, 38, 0.72)';
export const BRASS = '#e8c27a';
export const CREAM = '#fff4dc';
export const DANGER = '#ff6a55';
export const GOOD = '#8fe08a';

/** Metres out from the dock to canvas x, and depth below the surface to canvas y. */
export function metresToX(metres) {
  return DOCK_END_X + metres * PX_PER_M;
}

// Pixels per metre of depth. Each spot sets its own so its deepest bed sits near the bottom of the
// frame: the shallows are drawn tall, the basin squeezed, and the cutaway is never empty mud.
let depthPx = PX_PER_DEPTH_M;

export function fitDepthTo(deepestMetres) {
  depthPx = (VIEW_H - 44 - WATER_Y) / Math.max(1, deepestMetres);
}

export function depthScale() {
  return depthPx;
}

export function depthToY(depth) {
  return WATER_Y + depth * depthPx;
}

export function xToMetres(x) {
  return (x - DOCK_END_X) / PX_PER_M;
}
