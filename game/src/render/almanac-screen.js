// The almanac: all twelve species, drawn once caught (a dark shape until then), with the heaviest
// you have landed, how many, and the hours, spots and lures they keep to.
import { BRASS, CREAM, INK, INK_SOFT, VIEW_H, VIEW_W } from '../config.js';
import { PHASES, PHASE_NAMES } from '../world/clock.js';
import { LURES } from '../world/gear.js';
import { journalProgress } from '../world/journal.js';
import { SPECIES } from '../world/species.js';
import { SPOTS } from '../world/spots.js';
import { drawFish } from './fish-art.js';
import { button, panel, text } from './ui.js';

function bestOf(record, keys, names, count) {
  return Object.entries(record)
    .filter(([key, value]) => keys.includes(key) && value > 0.6)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([key]) => names(key));
}

export function drawAlmanac(ctx, season, ui, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#20304a');
  g.addColorStop(1, '#101828');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const progress = journalProgress(season.journal);
  text(ctx, 'The Hollowmere Almanac', 40, 62, { size: 38, weight: 'bold', font: 'serif', color: CREAM, shadow: true });
  text(ctx, `${progress.found} of ${progress.total} species recorded · ${season.lifetime.fish} fish landed this season`, 42, 92, { size: 17, color: BRASS });
  const cw = 296;
  const ch = 196;
  SPECIES.forEach((species, index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    const x = 40 + col * (cw + 12);
    const y = 118 + row * (ch + 12);
    const record = season.journal[species.id];
    panel(ctx, x, y, cw, ch, 'paper', 12);
    drawFish(ctx, species, x + cw / 2, y + 62, Math.min(240, species.look.tail === 'eel' ? 230 : 190), 1, 0, { phase: time * 2 + index, silhouette: !record });
    text(ctx, record ? species.name : '???', x + 16, y + 124, { size: 20, weight: 'bold', font: 'serif', color: INK });
    text(ctx, species.rarity, x + cw - 16, y + 124, { size: 13, align: 'right', color: INK_SOFT });
    const hours = bestOf(species.hours, PHASES, (key) => PHASE_NAMES[key], 2).join(' & ') || 'Night';
    if (record) {
      text(ctx, `Best ${record.best.toFixed(2)} kg · caught ${record.caught}`, x + 16, y + 148, { size: 15, weight: 'bold', color: '#7a4a12' });
      const spots = bestOf(species.spots, SPOTS.map((s) => s.id), (key) => SPOTS.find((s) => s.id === key).name, 2).join(', ');
      const lure = bestOf(species.lures, LURES.map((l) => l.id), (key) => LURES.find((l) => l.id === key).name, 1)[0] ?? '';
      text(ctx, `${hours} · ${spots}`, x + 16, y + 170, { size: 13, color: INK_SOFT, maxWidth: cw - 32 });
      text(ctx, `Takes the ${lure}`, x + 16, y + 188, { size: 13, color: INK_SOFT });
    } else {
      text(ctx, `Feeds at ${hours.toLowerCase()}.`, x + 16, y + 150, { size: 14, color: INK_SOFT, font: 'serif' });
      text(ctx, species.note, x + 16, y + 172, { size: 12, color: INK_SOFT, maxWidth: cw - 32 });
    }
  });
  button(ctx, ui, 'close', 'Back  (J)', VIEW_W - 200, 40, 160, 44, 'brass', 18);
}
