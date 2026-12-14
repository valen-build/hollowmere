// The end-of-day ledger: every fish of the day with its time, weight, length and price, the fish
// that got away, the market's sums (sales, bait, net) and the purse, the day's best fish, and the
// almanac's forecast for tomorrow.
import { BRASS, CREAM, INK, INK_SOFT, VIEW_H, VIEW_W } from '../config.js';
import { formatClock } from '../world/clock.js';
import { speciesById } from '../world/species.js';
import { spotById } from '../world/spots.js';
import { drawFish } from './fish-art.js';
import { button, coinIcon, measure, panel, text, weatherIcon } from './ui.js';

const LOSS_WORDS = { snapped: 'line snapped', threw: 'threw the hook', snagged: 'snagged', stolen: 'stole the bait', spooked: 'spooked' };

function iconFor(weather) {
  if (weather.rain > 0) return 'rain';
  if (weather.fog > 0) return 'mist';
  if (weather.cloud > 0.8) return 'cloud';
  return 'sun';
}

/** view: { day, log, summary, purse, forecast }. */
export function drawLedger(ctx, view, ui) {
  ctx.fillStyle = 'rgba(8,10,18,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 70;
  const y = 34;
  const w = VIEW_W - 140;
  const h = VIEW_H - 68;
  panel(ctx, x, y, w, h, 'paper', 18);
  const log = view.log;
  text(ctx, `Day ${view.day} · The Ledger`, x + 44, y + 62, { size: 42, weight: 'bold', font: 'serif', color: INK });
  const places = log.spots.map((id) => spotById(id).name).join(' & ');
  text(ctx, `${places} · ${log.entries.length} fish landed · ${log.casts} casts`, x + 46, y + 92, { size: 17, color: INK_SOFT });

  // The catch table.
  const tx = x + 44;
  const tw = 640;
  let ry = y + 132;
  const head = (label, cx, align = 'left') => text(ctx, label, cx, ry, { size: 14, weight: 'bold', color: INK_SOFT, align });
  head('TIME', tx);
  head('FISH', tx + 84);
  head('WEIGHT', tx + 420, 'right');
  head('LENGTH', tx + 520, 'right');
  head('SOLD', tx + tw, 'right');
  ctx.fillStyle = 'rgba(120,90,50,0.4)';
  ctx.fillRect(tx, ry + 9, tw, 1.5);
  ry += 40;
  const shown = log.entries.slice(0, 11);
  for (const entry of shown) {
    const species = speciesById(entry.speciesId);
    text(ctx, formatClock(entry.minutes), tx, ry, { size: 15, color: INK_SOFT });
    drawFish(ctx, species, tx + 116, ry - 6, 52, 1, 0, { phase: 0.3 });
    text(ctx, species.name, tx + 154, ry, { size: 18, font: 'serif', color: INK });
    if (entry.newSpecies) text(ctx, 'NEW', tx + 162 + measure(ctx, species.name, 18, 'serif'), ry, { size: 12, weight: 'bold', color: '#2f6b3a' });
    text(ctx, `${entry.weight.toFixed(2)} kg`, tx + 420, ry, { size: 17, align: 'right', color: INK });
    text(ctx, `${entry.length} cm`, tx + 520, ry, { size: 16, align: 'right', color: INK_SOFT });
    text(ctx, `${entry.value}c`, tx + tw, ry, { size: 18, weight: 'bold', align: 'right', color: '#7a4a12' });
    ry += 37;
  }
  if (log.entries.length > shown.length) text(ctx, `+ ${log.entries.length - shown.length} more`, tx + 154, ry, { size: 15, color: INK_SOFT });
  if (log.entries.length === 0) text(ctx, 'An empty creel today. Tomorrow, try the hours the almanac names.', tx, ry, { size: 18, font: 'serif', color: INK_SOFT });
  const lost = log.lost.filter((loss) => loss.kind !== 'spooked' && loss.kind !== 'stolen');
  if (lost.length > 0) {
    const kinds = {};
    for (const loss of lost) kinds[loss.kind] = (kinds[loss.kind] ?? 0) + 1;
    const said = Object.entries(kinds).map(([kind, n]) => `${LOSS_WORDS[kind]} ×${n}`).join(', ');
    text(ctx, `Got away: ${lost.length} (${said})`, tx, y + h - 34, { size: 16, color: '#8a3a1c', font: 'serif' });
  }

  // The market.
  const mx = x + w - 420;
  const s = view.summary;
  panel(ctx, mx, y + 112, 380, 236, 'wood', 12);
  text(ctx, 'At the market', mx + 22, y + 146, { size: 22, weight: 'bold', font: 'serif', color: CREAM });
  const line = (label, value, ly, colour = CREAM, size = 19) => {
    text(ctx, label, mx + 22, ly, { size: 17, color: 'rgba(255,244,220,0.85)' });
    text(ctx, value, mx + 358, ly, { size, weight: 'bold', align: 'right', color: colour });
  };
  line(`Fish sold (${log.entries.length})`, `+${s.sales}c`, y + 184);
  line(`Bait (${log.worms} worms)`, `-${s.bait}c`, y + 214, '#ffb2a2');
  ctx.fillStyle = 'rgba(255,230,180,0.4)';
  ctx.fillRect(mx + 22, y + 230, 336, 1.5);
  text(ctx, "The day's worth", mx + 22, y + 268, { size: 22, weight: 'bold', font: 'serif', color: BRASS });
  text(ctx, `${s.net >= 0 ? '+' : ''}${s.net}c`, mx + 358, y + 270, { size: 34, weight: 'bold', align: 'right', color: BRASS });
  coinIcon(ctx, mx + 36, y + 312, 12);
  text(ctx, `Purse: ${view.purse}c`, mx + 56, y + 320, { size: 20, weight: 'bold', color: CREAM });

  // Best of the day.
  if (s.best) {
    const species = speciesById(s.best.speciesId);
    text(ctx, 'Best of the day', mx + 4, y + 384, { size: 15, weight: 'bold', color: INK_SOFT });
    drawFish(ctx, species, mx + 92, y + 428, 150, 1, 0, { phase: 0.2 });
    text(ctx, species.name, mx + 188, y + 422, { size: 21, weight: 'bold', font: 'serif', color: INK });
    text(ctx, `${s.best.weight.toFixed(2)} kg · ${s.best.length} cm`, mx + 188, y + 446, { size: 16, color: INK_SOFT });
  }

  // Tomorrow.
  const f = view.forecast;
  const fy = y + 478;
  text(ctx, `Tomorrow, Day ${f.day}`, mx + 4, fy, { size: 15, weight: 'bold', color: INK_SOFT });
  weatherIcon(ctx, iconFor(f.weather), mx + 22, fy + 26, 15);
  text(ctx, f.weather.name, mx + 46, fy + 33, { size: 20, weight: 'bold', font: 'serif', color: INK });
  text(ctx, f.weather.note, mx + 46, fy + 54, { size: 14, color: INK_SOFT, maxWidth: 330 });
  f.tips.forEach((tip, index) => {
    const ty = fy + 86 + index * 30;
    drawFish(ctx, tip.species, mx + 22, ty - 6, 36, 1, 0, {});
    text(ctx, `${tip.phaseName} at ${tip.spot.name}:`, mx + 46, ty, { size: 15, weight: 'bold', color: INK });
    text(ctx, tip.species.name, mx + 376, ty, { size: 15, align: 'right', color: '#2b4a6b', font: 'serif' });
  });
  button(ctx, ui, 'to-shop', 'To the tackle shop  →', x + w - 330, y + h - 70, 290, 46, 'brass', 19);
}
