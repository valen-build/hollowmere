// The tackle shop's rules: what is for sale, what you can afford, buying and equipping.
import { LINES, LURES, RODS, UPGRADES, gearSlot } from './gear.js';
import { owns } from './season.js';

export const SHOP_SHELVES = [
  { id: 'rod', title: 'Rods', items: RODS },
  { id: 'line', title: 'Lines', items: LINES },
  { id: 'lure', title: 'Lures', items: LURES },
  { id: 'upgrade', title: 'Upgrades', items: UPGRADES },
];

/** What the shop button for `item` does now: 'equipped', 'equip', 'owned' (an upgrade), 'buy' or 'short'. */
export function shopState(season, item) {
  const slot = gearSlot(item);
  if (owns(season, item.id)) {
    if (slot === 'upgrade') return 'owned';
    return season[slot] === item.id ? 'equipped' : 'equip';
  }
  return season.coins >= item.price ? 'buy' : 'short';
}

/** Buys `item` (and equips it, if it is tackle). Returns false when the purse is short. */
export function buyItem(season, item) {
  if (owns(season, item.id) || season.coins < item.price) return false;
  season.coins -= item.price;
  season.owned.push(item.id);
  const slot = gearSlot(item);
  if (slot !== 'upgrade') season[slot] = item.id;
  return true;
}

export function equipItem(season, item) {
  const slot = gearSlot(item);
  if (slot === 'upgrade' || !owns(season, item.id)) return false;
  season[slot] = item.id;
  return true;
}
