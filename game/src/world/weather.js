// Weather for each day: it dims the sky, brings rain or mist, and changes how keen the fish are.
import { createRandom, seedFrom } from '../core/rng.js';

export const WEATHER = {
  clear: { id: 'clear', name: 'Clear', cloud: 0.25, rain: 0, fog: 0, dim: 0, bite: 1, note: 'Fish keep to the shade at midday.' },
  overcast: { id: 'overcast', name: 'Overcast', cloud: 0.85, rain: 0, fog: 0, dim: 0.22, bite: 1.15, note: 'Grey skies: fish roam all day.' },
  rain: { id: 'rain', name: 'Rain', cloud: 1, rain: 1, fog: 0, dim: 0.38, bite: 1.35, note: 'Rain stirs the water: bites +35%.' },
  mist: { id: 'mist', name: 'Mist', cloud: 0.4, rain: 0, fog: 1, dim: 0.1, bite: 1.1, note: 'Mist on the water: trout rise early.' },
};

/** The weather of `day` in the season seeded by `seed`; the first morning is always clear. */
export function weatherForDay(seed, day) {
  if (day <= 1) return WEATHER.clear;
  const rng = createRandom(seedFrom('weather', seed, day));
  const id = rng.weighted([
    ['clear', 44],
    ['overcast', 22],
    ['rain', 18],
    ['mist', 16],
  ]);
  return WEATHER[id];
}
