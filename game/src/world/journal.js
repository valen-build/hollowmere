// The almanac: which species you have caught, how many, and the heaviest of each.
import { SPECIES } from './species.js';

/** Notes a catch; says whether it was a first of its kind or a new personal best. */
export function recordInJournal(journal, speciesId, weight) {
  const row = journal[speciesId];
  if (row === undefined) {
    journal[speciesId] = { caught: 1, best: weight };
    return { newSpecies: true, personalBest: false };
  }
  row.caught += 1;
  const personalBest = weight > row.best;
  if (personalBest) row.best = weight;
  return { newSpecies: false, personalBest };
}

export function journalProgress(journal) {
  return { found: SPECIES.filter((species) => journal[species.id] !== undefined).length, total: SPECIES.length };
}
