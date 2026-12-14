// The four fishing spots on Hollowmere: each with its own lake bed, its own scenery and its own fish,
// and an outlook of what bites there at a given hour and weather.
import { DOCK_END_X, PX_PER_M, VIEW_W } from '../config.js';
import { createRandom, seedFrom } from '../core/rng.js';
import { phaseOf } from './clock.js';
import { SPECIES } from './species.js';

export const SPOTS = [
  {
    id: 'pier', name: 'Old Pier', blurb: 'Rotting posts, shoals of bream, carp in the afternoon.',
    bed: [[0, 2.6], [10, 3.6], [24, 4.8], [40, 5.4], [56, 5.2]], scenery: 'pier', platform: 'dock', mapX: 470, mapY: 600,
  },
  {
    id: 'reeds', name: 'Reed Shallows', blurb: 'Lily pads and warm shallows. Trout rise at dawn.',
    bed: [[0, 1.3], [12, 2], [26, 2.8], [42, 3.2], [56, 3.4]], scenery: 'reeds', platform: 'dock', mapX: 250, mapY: 360,
  },
  {
    id: 'wood', name: 'Sunken Wood', blurb: 'A drowned grove. Pike by dusk, catfish after dark.',
    bed: [[0, 2.4], [8, 3.8], [20, 5.6], [34, 6.2], [56, 5.8]], scenery: 'wood', platform: 'dock', mapX: 720, mapY: 300,
  },
  {
    id: 'basin', name: 'Deep Basin', blurb: 'Open deep water. The Ghost Sturgeon lives here.',
    bed: [[0, 4.6], [8, 6.6], [20, 8.4], [40, 8.9], [56, 8.6]], scenery: 'basin', platform: 'boat', mapX: 560, mapY: 440, needs: 'boat',
  },
];

const BY_ID = new Map(SPOTS.map((spot) => [spot.id, spot]));

export function spotById(id) {
  return BY_ID.get(id) ?? SPOTS[0];
}

/** Lake bed depth in metres at `metres` out from the dock. */
export function bedDepthAt(spot, metres) {
  const bed = spot.bed;
  if (metres <= bed[0][0]) return bed[0][1];
  for (let index = 1; index < bed.length; index += 1) {
    const [m1, d1] = bed[index];
    if (metres <= m1) {
      const [m0, d0] = bed[index - 1];
      const t = (metres - m0) / (m1 - m0);
      return d0 + (d1 - d0) * (t * t * (3 - 2 * t));
    }
  }
  return bed[bed.length - 1][1];
}

/** How keen `species` is at `spot` right now: spot, hour and weather together. */
export function speciesActivity(species, spot, minutes, weather) {
  const where = species.spots[spot.id] ?? 0;
  if (where <= 0) return 0;
  return where * (species.hours[phaseOf(minutes)] ?? 0) * (weather ? weather.bite : 1);
}

/** The species most likely to bite at `spot` now, best first, with their share of the bites. */
export function biteOutlook(spot, minutes, weather, count = 3) {
  const rows = SPECIES.map((species) => ({ species, score: speciesActivity(species, spot, minutes, weather) })).filter((row) => row.score > 0.05);
  const total = rows.reduce((sum, row) => sum + row.score, 0) || 1;
  rows.sort((a, b) => b.score - a.score);
  return rows.slice(0, count).map((row) => ({ species: row.species, share: row.score / total }));
}

/** The fixed scenery of a spot, laid out once from its seed: reeds, pads, posts, drowned trees, logs, rocks, weeds. */
export function sceneryFor(spot) {
  const rng = createRandom(seedFrom('scenery', spot.id));
  const out = { reeds: [], pads: [], posts: [], trees: [], logs: [], rocks: [], weeds: [], buoy: null };
  const span = (VIEW_W - DOCK_END_X) / PX_PER_M;
  for (let index = 0; index < 34; index += 1) {
    out.weeds.push({ m: rng.range(1, span), h: rng.range(0.6, spot.scenery === 'reeds' ? 2.2 : 1.4), sway: rng.range(0, 6.28), hue: rng.range(0, 1) });
  }
  for (let index = 0; index < 16; index += 1) out.rocks.push({ m: rng.range(0, span), r: rng.range(6, 18), tone: rng.range(0.7, 1.1) });
  if (spot.scenery === 'reeds') {
    for (let index = 0; index < 26; index += 1) out.reeds.push({ m: rng.range(-1.5, 4.5), h: rng.range(50, 110), lean: rng.range(-0.15, 0.2) });
    for (let index = 0; index < 18; index += 1) out.reeds.push({ m: rng.range(44, 54), h: rng.range(40, 95), lean: rng.range(-0.2, 0.1) });
    for (let index = 0; index < 9; index += 1) out.pads.push({ m: rng.range(6, 40), r: rng.range(12, 22), flower: rng.chance(0.4), turn: rng.range(0, 6.28) });
  }
  if (spot.scenery === 'pier') {
    for (let m = 20; m <= 44; m += 6) out.posts.push({ m: m + rng.range(-0.8, 0.8), top: rng.range(18, 60), lean: rng.range(-0.06, 0.06) });
    for (let index = 0; index < 4; index += 1) out.pads.push({ m: rng.range(4, 18), r: rng.range(10, 16), flower: false, turn: rng.range(0, 6.28) });
  }
  if (spot.scenery === 'wood') {
    for (const m of [17, 31, 45]) out.trees.push({ m: m + rng.range(-2, 2), h: rng.range(90, 150), lean: rng.range(-0.12, 0.12), seed: rng.int(1, 9999) });
    for (let index = 0; index < 5; index += 1) out.logs.push({ m: rng.range(8, 50), len: rng.range(60, 130), angle: rng.range(-0.4, 0.4) });
  }
  if (spot.scenery === 'basin') out.buoy = { m: 38 };
  return out;
}
