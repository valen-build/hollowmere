// The almanac's forecast for a day: its weather, and the best spot-and-hour bets for the species
// that bite then (only at spots you can reach).
import { PHASE_NAMES } from './clock.js';
import { SPECIES } from './species.js';
import { SPOTS, speciesActivity } from './spots.js';
import { owns } from './season.js';
import { weatherForDay } from './weather.js';

/** A representative minute for each phase the forecast weighs. */
const PHASE_MINUTES = { dawn: 390, morning: 540, midday: 780, afternoon: 990, dusk: 1150, night: 1320 };

export function forecastFor(season, day = season.day) {
  const weather = weatherForDay(season.seed, day);
  const bets = [];
  for (const spot of SPOTS) {
    if (spot.needs && !owns(season, spot.needs)) continue;
    for (const [phase, minutes] of Object.entries(PHASE_MINUTES)) {
      if (phase === 'night' && !owns(season, 'lantern')) continue;
      for (const species of SPECIES) {
        const keen = speciesActivity(species, spot, minutes, weather) * (species.pricePerKg * (species.weight[0] + species.weight[1]) * 0.5 + 6);
        if (keen > 0) bets.push({ spot, phase, phaseName: PHASE_NAMES[phase], species, keen });
      }
    }
  }
  bets.sort((a, b) => b.keen - a.keen);
  const tips = [];
  for (const bet of bets) {
    if (tips.some((tip) => tip.species === bet.species || (tip.spot === bet.spot && tip.phase === bet.phase))) continue;
    tips.push(bet);
    if (tips.length === 3) break;
  }
  return { day, weather, tips };
}
