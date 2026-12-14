// The catch card: the landed fish laid on a measuring board, its weight, length and market value,
// a ribbon for a new species or a personal best, and the creel filling up.
import { BRASS, CREAM, INK, INK_SOFT, VIEW_H, VIEW_W } from '../config.js';
import { easeOutCubic } from '../core/mathx.js';
import { formatClock } from '../world/clock.js';
import { dayWorth } from '../world/catch-log.js';
import { creelCapacity } from '../world/season.js';
import { speciesById } from '../world/species.js';
import { drawFish } from './fish-art.js';
import { coinIcon, panel, roundRect, text } from './ui.js';

const RARITY = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', legendary: 'Legendary' };

/** A wooden measuring board with centimetre ticks, the fish's length marked on it. */
function drawMeasuringBoard(ctx, x, y, w, lengthCm, maxCm) {
  roundRect(ctx, x, y, w, 34, 6);
  const g = ctx.createLinearGradient(x, y, x, y + 34);
  g.addColorStop(0, '#d9b27a');
  g.addColorStop(1, '#b88a4e');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#6b4a24';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const per = w / maxCm;
  ctx.strokeStyle = '#4a3018';
  for (let cm = 0; cm <= maxCm; cm += 1) {
    const tx = x + cm * per;
    const tall = cm % 10 === 0 ? 14 : cm % 5 === 0 ? 9 : 5;
    if (per < 3 && cm % 5 !== 0) continue;
    ctx.lineWidth = cm % 10 === 0 ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(tx, y + 34);
    ctx.lineTo(tx, y + 34 - tall);
    ctx.stroke();
    if (cm % 10 === 0 && cm > 0) text(ctx, String(cm), tx, y + 15, { size: 11, align: 'center', color: '#4a3018' });
  }
  const mx = x + lengthCm * per;
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(mx, y + 34);
  ctx.lineTo(mx - 7, y + 46);
  ctx.lineTo(mx + 7, y + 46);
  ctx.fill();
}

export function drawCatchCard(ctx, scene) {
  const landed = scene.landed;
  if (!landed) return;
  const entry = landed.entry;
  const species = speciesById(entry.speciesId);
  const rise = easeOutCubic(landed.t / 0.45);
  ctx.fillStyle = `rgba(6,10,18,${(0.5 * rise).toFixed(3)})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 700;
  const h = 500;
  const x = (VIEW_W - w) / 2;
  const y = 110 + (1 - rise) * 60;
  ctx.save();
  ctx.globalAlpha = rise;
  panel(ctx, x, y, w, h, 'paper', 16);
  const ribbon = entry.newSpecies ? 'NEW SPECIES!' : entry.personalBest ? 'PERSONAL BEST!' : 'LANDED!';
  roundRect(ctx, x + w / 2 - 130, y - 20, 260, 44, 10);
  ctx.fillStyle = entry.newSpecies ? '#2f6b3a' : entry.personalBest ? '#8a3a1c' : '#2b3f6b';
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, ribbon, x + w / 2, y + 10, { size: 24, weight: 'bold', align: 'center', color: CREAM });
  text(ctx, species.name, x + w / 2, y + 68, { size: 40, weight: 'bold', font: 'serif', align: 'center', color: INK });
  text(ctx, `${RARITY[species.rarity]} · caught ${formatClock(entry.minutes)} at ${scene.spot.name}`, x + w / 2, y + 94, { size: 16, align: 'center', color: INK_SOFT });
  // The fish, laid out large across the card.
  const len = Math.min(w - 120, 220 + entry.length * 3.2);
  drawFish(ctx, species, x + w / 2, y + 196, len, 1, -0.03, { phase: 0.4 });
  const maxCm = Math.max(30, Math.ceil((entry.length * 1.25) / 10) * 10);
  drawMeasuringBoard(ctx, x + 60, y + 262, w - 120, entry.length, maxCm);
  // The numbers.
  const cols = [
    ['WEIGHT', `${entry.weight.toFixed(2)} kg`],
    ['LENGTH', `${entry.length} cm`],
    ['MARKET', `${entry.value}c`],
  ];
  cols.forEach(([label, value], index) => {
    const cx = x + 130 + index * 220;
    text(ctx, label, cx, y + 346, { size: 14, weight: 'bold', align: 'center', color: INK_SOFT });
    text(ctx, value, cx, y + 384, { size: 34, weight: 'bold', font: 'serif', align: 'center', color: index === 2 ? '#7a4a12' : INK });
  });
  coinIcon(ctx, x + 130 + 2 * 220 - 70, y + 372, 11);
  ctx.fillStyle = 'rgba(120,90,50,0.35)';
  ctx.fillRect(x + 30, y + 404, w - 60, 1.5);
  const count = scene.log.entries.length;
  text(ctx, `Creel ${count} / ${creelCapacity(scene.season)}`, x + 34, y + 436, { size: 18, weight: 'bold', color: INK });
  text(ctx, `Day's worth ${dayWorth(scene.log)}c`, x + w - 34, y + 436, { size: 18, weight: 'bold', align: 'right', color: '#7a4a12' });
  text(ctx, species.note, x + w / 2, y + 472, { size: 16, align: 'center', color: INK_SOFT, font: 'serif', style: 'italic', maxWidth: w - 68 });
  ctx.restore();
  if (landed.t > 0.6) text(ctx, 'Click or press Space to keep fishing', VIEW_W / 2, y + h + 40, { size: 18, align: 'center', color: CREAM, shadow: true });
}
