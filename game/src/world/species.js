// The twelve fish of Hollowmere: how big they grow, what they fetch at market, where and when they
// feed, which lures they take, how they fight, and how they look (read by render/fish-art.js).
//
// hours: how keen a species is in each phase of the day (1 is ordinary).
// spots: how common it is at each fishing spot (0: never there).
// lures: how readily it takes each lure.
// fight.power: kilograms of pull per kilogram of fish at full strength; fight.stamina: how long it lasts.

export const SPECIES = [
  {
    id: 'sunfish', name: 'Pond Sunfish', rarity: 'common', weight: [0.12, 0.5], lenK: 24, pricePerKg: 34, depth: [0.4, 2.2],
    spots: { reeds: 5, pier: 4, wood: 2, basin: 0.4 },
    hours: { dawn: 0.8, morning: 1.3, midday: 1.2, afternoon: 1.3, dusk: 0.7, night: 0.15 },
    lures: { worm: 1.5, spinner: 0.5, frog: 0.2, jig: 0.3, glow: 0.2 },
    fight: { power: 1.4, stamina: 0.55, leaps: false, nibbles: [2, 3] },
    look: { body: 0.66, tail: 'fan', dorsal: 'spiny', back: '#2c5a60', side: '#5f9a7a', belly: '#f2a33a', fin: '#3d6e6a', accent: '#203e8c', pattern: 'bars', cheek: '#2a52b8' },
    note: 'A bold little panfish. Nibbles twice before it commits.',
  },
  {
    id: 'perch', name: 'Reed Perch', rarity: 'common', weight: [0.2, 1.3], lenK: 30, pricePerKg: 28, depth: [0.8, 3],
    spots: { reeds: 4, pier: 4, wood: 2, basin: 1 },
    hours: { dawn: 1.3, morning: 1.2, midday: 0.8, afternoon: 1, dusk: 1.1, night: 0.2 },
    lures: { worm: 1.1, spinner: 1.3, frog: 0.3, jig: 0.6, glow: 0.3 },
    fight: { power: 1.3, stamina: 0.7, leaps: false, nibbles: [1, 2] },
    look: { body: 0.34, tail: 'fork', dorsal: 'spiny', back: '#3b561d', side: '#b9b23a', belly: '#efe7b0', fin: '#e0662a', accent: '#24340e', pattern: 'bars' },
    note: 'Striped hunter of the reed edges. Loves a flashing spinner.',
  },
  {
    id: 'rudd', name: 'Gilded Rudd', rarity: 'common', weight: [0.2, 1.4], lenK: 29, pricePerKg: 26, depth: [0.2, 1.6],
    spots: { reeds: 4, pier: 2, wood: 1, basin: 0.4 },
    hours: { dawn: 0.9, morning: 1.2, midday: 1.4, afternoon: 1.2, dusk: 0.8, night: 0.1 },
    lures: { worm: 1.2, spinner: 0.6, frog: 0.6, jig: 0.2, glow: 0.2 },
    fight: { power: 1.2, stamina: 0.6, leaps: false, nibbles: [1, 3] },
    look: { body: 0.4, tail: 'fork', dorsal: 'soft', back: '#6b5a24', side: '#dcb24a', belly: '#f6e8bd', fin: '#d6302a', pattern: 'scales' },
    note: 'Gold flanks and red fins. Sips from the surface on bright days.',
  },
  {
    id: 'bream', name: 'Silver Bream', rarity: 'common', weight: [0.5, 3], lenK: 31, pricePerKg: 13, depth: [1.5, 5],
    spots: { reeds: 1, pier: 4, wood: 2, basin: 3 },
    hours: { dawn: 0.9, morning: 0.9, midday: 1.1, afternoon: 1.2, dusk: 1.3, night: 0.8 },
    lures: { worm: 1.2, spinner: 0.4, frog: 0.1, jig: 0.9, glow: 0.5 },
    fight: { power: 0.9, stamina: 0.8, leaps: false, nibbles: [2, 3] },
    look: { body: 0.5, tail: 'fork', dorsal: 'soft', back: '#55606a', side: '#c4ccd2', belly: '#eef2f2', fin: '#7c898e', pattern: 'scales' },
    note: 'A deep silver slab that shoals around the old pier posts.',
  },
  {
    id: 'trout', name: 'Speckled Trout', rarity: 'uncommon', weight: [0.5, 3.6], lenK: 37, pricePerKg: 34, depth: [0.5, 3],
    spots: { reeds: 3, pier: 1.5, wood: 1, basin: 3 },
    hours: { dawn: 2, morning: 1.2, midday: 0.5, afternoon: 0.7, dusk: 1.6, night: 0.2 },
    lures: { worm: 0.8, spinner: 1.5, frog: 0.4, jig: 0.3, glow: 0.4 },
    fight: { power: 1.6, stamina: 0.9, leaps: true, nibbles: [0, 1], shy: true },
    look: { body: 0.26, tail: 'square', dorsal: 'soft', back: '#4a5a38', side: '#a9b49a', belly: '#f1ece0', fin: '#8a7e5a', accent: '#de707c', pattern: 'speckles' },
    note: 'Rises at dawn and dusk. Line-shy: heavy wire spooks it.',
  },
  {
    id: 'bass', name: 'Bandit Bass', rarity: 'uncommon', weight: [0.6, 4.2], lenK: 35, pricePerKg: 22, depth: [0.3, 3],
    spots: { reeds: 2, pier: 2, wood: 4, basin: 1 },
    hours: { dawn: 1.3, morning: 1.1, midday: 0.6, afternoon: 0.9, dusk: 1.6, night: 0.5 },
    lures: { worm: 0.6, spinner: 1.1, frog: 1.6, jig: 0.6, glow: 0.4 },
    fight: { power: 1.7, stamina: 0.9, leaps: true, nibbles: [0, 1] },
    look: { body: 0.34, tail: 'square', dorsal: 'spiny', back: '#2e4822', side: '#80994e', belly: '#e8e6c4', fin: '#56703a', accent: '#1e2914', pattern: 'band', mouth: 'big' },
    note: 'Wears a dark mask-stripe. Explodes on a frog at dusk.',
  },
  {
    id: 'pike', name: 'Marsh Pike', rarity: 'uncommon', weight: [1.5, 9.5], lenK: 43, pricePerKg: 15, depth: [0.6, 3.2],
    spots: { reeds: 3, pier: 1, wood: 3, basin: 1.5 },
    hours: { dawn: 1.2, morning: 0.9, midday: 0.5, afternoon: 0.8, dusk: 1.8, night: 0.3 },
    lures: { worm: 0.25, spinner: 1.1, frog: 1.5, jig: 0.4, glow: 0.3 },
    fight: { power: 1.3, stamina: 1.2, leaps: true, nibbles: [0, 0] },
    look: { body: 0.19, tail: 'fork', snout: 0.14, dorsal: 'rear', back: '#2b4424', side: '#6b8f45', belly: '#efe9c8', fin: '#8f6a33', accent: '#e9e5a8', pattern: 'spots' },
    note: 'Ambush hunter with a duckbill jaw. No nibbles: it just hits.',
  },
  {
    id: 'carp', name: 'Mirror Carp', rarity: 'common', weight: [2, 13], lenK: 35, pricePerKg: 9, depth: [2.5, 6.5], bottom: true,
    spots: { reeds: 1, pier: 4, wood: 2, basin: 3 },
    hours: { dawn: 0.8, morning: 1.1, midday: 1.4, afternoon: 1.3, dusk: 0.9, night: 0.6 },
    lures: { worm: 1.1, spinner: 0.2, frog: 0.1, jig: 1, glow: 0.3 },
    fight: { power: 0.85, stamina: 1.5, leaps: false, nibbles: [2, 3] },
    look: { body: 0.37, tail: 'fork', dorsal: 'long', back: '#5a4220', side: '#bb8b3e', belly: '#f0d9a0', fin: '#7d5528', pattern: 'mirror', barbels: 'short' },
    note: 'Bronze and heavy. Slow, stubborn runs along the bottom.',
  },
  {
    id: 'catfish', name: 'Mud Catfish', rarity: 'uncommon', weight: [1.5, 15], lenK: 39, pricePerKg: 10, depth: [3, 8], bottom: true,
    spots: { reeds: 0.5, pier: 2, wood: 4, basin: 3 },
    hours: { dawn: 0.6, morning: 0.3, midday: 0.2, afternoon: 0.4, dusk: 1.3, night: 2.3 },
    lures: { worm: 0.9, spinner: 0.1, frog: 0.1, jig: 1.4, glow: 0.9 },
    fight: { power: 0.95, stamina: 1.6, leaps: false, dives: true, nibbles: [1, 2] },
    look: { body: 0.23, tail: 'round', dorsal: 'small', back: '#3a3226', side: '#6e5e44', belly: '#d8cdb4', fin: '#4a3f30', pattern: 'mottle', barbels: 'long', head: 'flat' },
    note: 'Whiskered night feeder. Dives for the snags when hooked.',
  },
  {
    id: 'eel', name: 'Lantern Eel', rarity: 'uncommon', weight: [0.4, 3], lenK: 66, pricePerKg: 30, depth: [2, 7], bottom: true,
    spots: { reeds: 1, pier: 3, wood: 3, basin: 1 },
    hours: { dawn: 0.4, morning: 0.1, midday: 0.05, afternoon: 0.1, dusk: 0.9, night: 2.4 },
    lures: { worm: 0.8, spinner: 0.1, frog: 0, jig: 1, glow: 1.5 },
    fight: { power: 1.1, stamina: 1.1, leaps: false, shakes: true, nibbles: [1, 2] },
    look: { body: 0.1, tail: 'eel', dorsal: 'eel', back: '#272a20', side: '#5c5a3a', belly: '#cfc49a', fin: '#3a3a2a', pattern: 'lantern', glow: '#bdf6cf' },
    note: 'Glowing pores along its flank. Thrashes to shake the hook.',
  },
  {
    id: 'moonscale', name: 'Moonscale', rarity: 'rare', weight: [1, 5.5], lenK: 34, pricePerKg: 60, depth: [2, 5],
    spots: { reeds: 1, pier: 0.5, wood: 1, basin: 2 },
    hours: { dawn: 0, morning: 0, midday: 0, afternoon: 0, dusk: 0.15, night: 1.6 },
    lures: { worm: 0, spinner: 0, frog: 0, jig: 0, glow: 1.7 },
    fight: { power: 1.5, stamina: 1.1, leaps: true, nibbles: [1, 2], shy: true },
    look: { body: 0.36, tail: 'fork', dorsal: 'sail', back: '#3c4e8a', side: '#bcd0ff', belly: '#f4f8ff', fin: '#8fb0ff', pattern: 'glow', glow: '#9fd2ff' },
    note: 'Only rises at night, and only to the Glow Squid.',
  },
  {
    id: 'sturgeon', name: 'Ghost Sturgeon', rarity: 'legendary', weight: [9, 32], lenK: 50, pricePerKg: 16, depth: [5.5, 9], bottom: true,
    spots: { reeds: 0, pier: 0, wood: 0, basin: 1.1 },
    hours: { dawn: 1.2, morning: 0.6, midday: 0.3, afternoon: 0.4, dusk: 0.8, night: 1.3 },
    lures: { worm: 0.3, spinner: 0, frog: 0, jig: 1.2, glow: 0.5 },
    fight: { power: 0.8, stamina: 2.2, leaps: false, dives: true, nibbles: [1, 2] },
    look: { body: 0.16, tail: 'shark', snout: 0.12, dorsal: 'rear', back: '#6a7176', side: '#aab2b6', belly: '#e6eaea', fin: '#7c868b', pattern: 'plates', barbels: 'short' },
    note: 'The old ghost of the Deep Basin. Bring wire and patience.',
  },
];

const BY_ID = new Map(SPECIES.map((species) => [species.id, species]));

export function speciesById(id) {
  return BY_ID.get(id);
}

/** A weight for a new fish: most are small, a few are lunkers. */
export function rollWeight(species, rng) {
  const [low, high] = species.weight;
  const t = Math.pow(rng.next(), 1.9);
  return Math.round((low + (high - low) * t) * 100) / 100;
}

/** Length in centimetres from weight: fish grow in all three directions. */
export function fishLength(species, weight) {
  return Math.round(species.lenK * Math.cbrt(weight));
}

/** What the market pays: weight times price, a rarity bonus, and never under 3 coins. */
export function fishValue(species, weight) {
  const bonus = species.rarity === 'legendary' ? 1.6 : species.rarity === 'rare' ? 1.3 : species.rarity === 'uncommon' ? 1.1 : 1;
  return Math.max(3, Math.round((4 + weight * species.pricePerKg) * bonus));
}

/** How long, in pixels, to draw a fish of this weight swimming in the cutaway. */
export function fishDrawLength(species, weight) {
  return Math.min(300, Math.max(44, fishLength(species, weight) * 2.1));
}
