// Tackle: rods set how far you cast and how long the hook-set window stays open, lines set how much
// pull they hold before they snap, lures set the depth you fish and which species come to look.
// Upgrades open the night, the deep water and a bigger creel.

export const RODS = [
  { id: 'willow', name: 'Willow Switch', price: 0, reach: 24, hookWindow: 0.42, length: 128, colour: '#9a7445', note: 'Soft and short. Forgiving on small fish.' },
  { id: 'ash', name: 'Ashwood Caster', price: 140, reach: 34, hookWindow: 0.52, length: 150, colour: '#c8a165', note: 'Ten metres more reach, a quicker strike.' },
  { id: 'heron', name: 'Heron Carbon', price: 420, reach: 46, hookWindow: 0.62, length: 172, colour: '#3a3f4a', note: 'Reaches the far drop-offs. Sets hooks fast.' },
];

export const LINES = [
  { id: 'mono', name: '4 lb Mono', price: 0, strength: 4.5, visibility: 0.1, colour: '#f3f0e4', note: 'Nearly invisible. Snaps on a big run.' },
  { id: 'braid', name: '12 lb Braid', price: 110, strength: 10, visibility: 0.4, colour: '#e9e2b8', note: 'Holds a pike if you ease off its runs.' },
  { id: 'wire', name: '30 lb Wire Leader', price: 360, strength: 22, visibility: 0.85, colour: '#d8dde2', note: 'Holds anything. Shy trout see it.' },
];

/**
 * depth: where the lure fishes (a number of metres, 'surface' or 'bottom'); cast: metres added to
 * the rod's reach; twitch: whether a tap of the reel makes it dart and draw fish.
 */
export const LURES = [
  { id: 'worm', name: 'Red Worm', price: 0, perCast: 1, depth: 1.2, cast: 0, twitch: false, colour: '#c8524a', note: 'Under a float at 1.2 m. 1c a cast.' },
  { id: 'spinner', name: 'Silver Spinner', price: 60, perCast: 0, depth: 1.9, cast: 3, twitch: true, colour: '#d9dde3', note: 'Flashes at 2 m. Tap to make it dart.' },
  { id: 'frog', name: 'Cork Frog', price: 90, perCast: 0, depth: 'surface', cast: -4, twitch: true, colour: '#6cbf4a', note: 'Pops on the surface. Pike and bass hit it.' },
  { id: 'jig', name: 'Lead Jig', price: 120, perCast: 0, depth: 'bottom', cast: 6, twitch: false, colour: '#8a8f98', note: 'Sinks to the bottom. Casts far.' },
  { id: 'glow', name: 'Glow Squid', price: 260, perCast: 0, depth: 3.6, cast: 1, twitch: true, colour: '#9fe6ff', note: 'Glows in the dark. Moonscale bait.' },
];

export const UPGRADES = [
  { id: 'cooler', name: 'Big Cooler', price: 150, note: 'Creel holds 14 fish, not 8.' },
  { id: 'lantern', name: 'Storm Lantern', price: 180, note: 'Fish on past dark, until 11:45 PM.' },
  { id: 'boat', name: 'Rowboat Permit', price: 300, note: 'Row out to the Deep Basin.' },
];

const ALL = new Map([...RODS, ...LINES, ...LURES, ...UPGRADES].map((item) => [item.id, item]));

export function gearById(id) {
  return ALL.get(id);
}

/** The slot an item belongs to: rod, line, lure or upgrade. */
export function gearSlot(item) {
  if (RODS.includes(item)) return 'rod';
  if (LINES.includes(item)) return 'line';
  if (LURES.includes(item)) return 'lure';
  return 'upgrade';
}

/** How far a cast can reach with this rod and lure, in metres. */
export function castReach(rod, lure) {
  return Math.max(12, rod.reach + lure.cast);
}

/** The depth a lure settles at, given the lake bed under it. */
export function lureDepth(lure, bedDepth) {
  if (lure.depth === 'surface') return 0.05;
  if (lure.depth === 'bottom') return Math.max(0.5, bedDepth - 0.18);
  return Math.min(lure.depth, bedDepth - 0.3);
}
