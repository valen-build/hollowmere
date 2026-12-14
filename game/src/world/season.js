// The season you carry from day to day: the day number, the purse, the tackle you own and use, the
// almanac of species caught, and where you last fished. Kept in localStorage between visits.
import { CREEL_BASE, CREEL_BIG, DAY_END, LANTERN_END, SAVE_KEY, START_COINS } from '../config.js';
import { gearById } from './gear.js';

export function newSeason(seed) {
  return {
    version: 1,
    seed: seed >>> 0,
    day: 1,
    coins: START_COINS,
    owned: ['willow', 'mono', 'worm'],
    rod: 'willow',
    line: 'mono',
    lure: 'worm',
    journal: {},
    lifetime: { fish: 0, earned: 0, heaviest: 0 },
    lastSpot: 'pier',
  };
}

export function owns(season, id) {
  return season.owned.includes(id);
}

export function equippedGear(season) {
  return { rod: gearById(season.rod), line: gearById(season.line), lure: gearById(season.lure) };
}

export function creelCapacity(season) {
  return owns(season, 'cooler') ? CREEL_BIG : CREEL_BASE;
}

/** The minute the day ends: 9:30 PM, or 11:45 PM with the storm lantern. */
export function dayEndMinutes(season) {
  return owns(season, 'lantern') ? LANTERN_END : DAY_END;
}

export function loadSeason() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const season = JSON.parse(raw);
    return season && season.version === 1 ? season : null;
  } catch {
    return null;
  }
}

export function storeSeason(season) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(season));
  } catch {
    // Storage can be off (a private window): the season then lasts this visit only.
  }
}
