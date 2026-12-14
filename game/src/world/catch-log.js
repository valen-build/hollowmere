// The day's log: every fish landed (its time, weight, length and market value), every fish lost and
// how, and the bait spent. At the end of the day the log is settled at market into the purse.
import { WORM_COST } from '../config.js';
import { fishLength, fishValue, speciesById } from './species.js';
import { recordInJournal } from './journal.js';

export function createDayLog(day, weatherId, spotId) {
  return { day, weather: weatherId, spots: [spotId], entries: [], lost: [], casts: 0, worms: 0 };
}

/** Writes a landed fish into the log and the season's almanac; returns the entry. */
export function recordCatch(log, season, fish, minutes, spotId) {
  const species = speciesById(fish.speciesId);
  const found = recordInJournal(season.journal, species.id, fish.weight);
  const entry = {
    minutes,
    speciesId: species.id,
    weight: fish.weight,
    length: fishLength(species, fish.weight),
    value: fishValue(species, fish.weight),
    spotId,
    newSpecies: found.newSpecies,
    personalBest: found.personalBest,
  };
  log.entries.push(entry);
  return entry;
}

/** How a fish got away: 'snapped', 'threw', 'snagged', 'stolen' or 'spooked'. */
export function recordLoss(log, speciesId, kind, minutes) {
  log.lost.push({ speciesId, kind, minutes });
}

export function recordCast(log, lure) {
  log.casts += 1;
  if (lure.perCast > 0) log.worms += 1;
}

/** The coins the day's catch fetches at market. */
export function dayWorth(log) {
  return log.entries.reduce((sum, entry) => sum + entry.value, 0);
}

export function baitCost(log) {
  return log.worms * WORM_COST;
}

export function heaviestCatch(log) {
  let best = null;
  for (const entry of log.entries) if (best === null || entry.weight > best.weight) best = entry;
  return best;
}

/** Sells the creel, pays for the bait, and moves the season to the next morning. Returns the sums. */
export function settleDay(season, log) {
  const sales = dayWorth(log);
  const bait = baitCost(log);
  const net = sales - bait;
  season.coins = Math.max(0, season.coins + net);
  season.lifetime.fish += log.entries.length;
  season.lifetime.earned += sales;
  const best = heaviestCatch(log);
  if (best !== null) season.lifetime.heaviest = Math.max(season.lifetime.heaviest, best.weight);
  season.day += 1;
  return { sales, bait, net, best, newSpecies: log.entries.filter((entry) => entry.newSpecies).map((entry) => entry.speciesId) };
}
