// The day's clock: minutes since midnight, the phase of the day the fish keep to, and the sky's
// colours at any minute, blended between hand-picked keyframes and dimmed by the weather.
import { DAY_START, GAME_MINUTES_PER_SECOND, HORIZON_Y } from '../config.js';
import { greyRgb, hexToRgb, mixRgb } from '../core/color.js';
import { clamp, smoothstep } from '../core/mathx.js';

/** Sky keyframes: minute, zenith, mid sky, horizon, lake surface, deep water, light (0..1), stars (0..1). */
const SKY_KEYS = [
  [0, '#060a1d', '#0f1838', '#1c2850', '#0c1a31', '#02060d', 0.16, 1],
  [280, '#0a1029', '#161f48', '#2a3366', '#111f3a', '#03070f', 0.18, 1],
  [335, '#262f5e', '#5c4f86', '#e3887a', '#3c4a6e', '#07101b', 0.42, 0.45],
  [395, '#4a6fae', '#91a7cf', '#f7c08a', '#56789a', '#0a1a26', 0.68, 0.04],
  [480, '#5c9ad8', '#9dc6e8', '#d9ecf3', '#4f8fae', '#0a2230', 0.9, 0],
  [720, '#3f86d6', '#86bde9', '#cfe9f5', '#3f8fb4', '#09243a', 1, 0],
  [960, '#4a85c6', '#95bde0', '#efdfb0', '#4a8aa6', '#0a2230', 0.92, 0],
  [1110, '#3a4380', '#a26a8c', '#f79a4a', '#5e5f86', '#0a1424', 0.7, 0],
  [1185, '#252a58', '#6d3f6e', '#de605a', '#3f3d66', '#070d1b', 0.48, 0.22],
  [1265, '#10163a', '#1f2550', '#3a3a6a', '#151f3c', '#04080f', 0.24, 0.85],
  [1440, '#060a1d', '#0f1838', '#1c2850', '#0c1a31', '#02060d', 0.16, 1],
];

/** The phases fish keep to, in order through the day. */
export const PHASES = ['dawn', 'morning', 'midday', 'afternoon', 'dusk', 'night'];
export const PHASE_NAMES = { dawn: 'Dawn', morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', dusk: 'Dusk', night: 'Night' };

export function phaseOf(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m < 330) return 'night';
  if (m < 450) return 'dawn';
  if (m < 660) return 'morning';
  if (m < 900) return 'midday';
  if (m < 1080) return 'afternoon';
  if (m < 1230) return 'dusk';
  return 'night';
}

export function createClock(minutes = DAY_START) {
  return { minutes };
}

export function advanceClock(clock, dt) {
  clock.minutes += dt * GAME_MINUTES_PER_SECOND;
}

/** 19:05 as "7:05 PM". */
export function formatClock(minutes) {
  const m = Math.floor(((minutes % 1440) + 1440) % 1440);
  const hours = Math.floor(m / 60);
  const mins = m % 60;
  const twelve = hours % 12 === 0 ? 12 : hours % 12;
  return `${twelve}:${String(mins).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** The sun's place: it rises over the far right shore at 6:00 and sets behind the dock at 20:00. */
export function sunPlace(minutes) {
  const p = (minutes - 360) / 840;
  const up = p > -0.04 && p < 1.04;
  return { x: 1150 - p * 880, y: HORIZON_Y + 30 - Math.sin(clamp(p, 0, 1) * Math.PI) * 250, up, p };
}

/** The moon climbs from the left at dusk and crosses the night sky. */
export function moonPlace(minutes) {
  const m = minutes < 720 ? minutes + 1440 : minutes;
  const p = (m - 1140) / 720;
  const up = p > 0 && p < 1;
  return { x: 170 + p * 900, y: HORIZON_Y + 20 - Math.sin(clamp(p, 0, 1) * Math.PI) * 220, up, p };
}

/**
 * The sky, lake and light at `minutes` under `weather`: colours as rgb triples (top, mid, horizon,
 * water, deep), `light` for how bright the day is and `stars` for how much of the night shows.
 */
export function skyAt(minutes, weather) {
  const m = ((minutes % 1440) + 1440) % 1440;
  let index = 0;
  while (index < SKY_KEYS.length - 2 && SKY_KEYS[index + 1][0] <= m) index += 1;
  const a = SKY_KEYS[index];
  const b = SKY_KEYS[index + 1];
  const t = smoothstep(0, 1, (m - a[0]) / (b[0] - a[0]));
  const pick = (slot) => mixRgb(hexToRgb(a[slot]), hexToRgb(b[slot]), t);
  const sky = {
    top: pick(1),
    mid: pick(2),
    horizon: pick(3),
    water: pick(4),
    deep: pick(5),
    light: a[6] + (b[6] - a[6]) * t,
    stars: a[7] + (b[7] - a[7]) * t,
  };
  if (weather) {
    const dim = weather.dim;
    for (const key of ['top', 'mid', 'horizon', 'water']) sky[key] = mixRgb(greyRgb(sky[key], dim * 1.4), [70, 78, 92], dim * 0.35);
    if (weather.fog > 0) {
      const haze = mixRgb([200, 206, 212], sky.horizon, 0.35);
      sky.horizon = mixRgb(sky.horizon, haze, 0.55 * weather.fog);
      sky.mid = mixRgb(sky.mid, haze, 0.4 * weather.fog);
      sky.water = mixRgb(sky.water, haze, 0.25 * weather.fog);
    }
    sky.light *= 1 - dim * 0.45;
    sky.stars *= 1 - weather.cloud * 0.8;
  }
  return sky;
}
