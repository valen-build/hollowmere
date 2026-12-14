// The lake map: Hollowmere seen from above, its four spots marked, and for the chosen spot its
// depth, its note and what is biting there at this hour in this weather.
import { BRASS, CREAM, INK, INK_SOFT, VIEW_H, VIEW_W } from '../config.js';
import { hashNoise } from '../core/rng.js';
import { PHASE_NAMES, formatClock, phaseOf } from '../world/clock.js';
import { owns } from '../world/season.js';
import { SPOTS, biteOutlook } from '../world/spots.js';
import { drawFish } from './fish-art.js';
import { button, panel, text } from './ui.js';

const SHORE = [[110, 380], [160, 250], [300, 200], [440, 230], [600, 190], [760, 180], [850, 260], [810, 380], [840, 520], [740, 650], [590, 690], [440, 650], [300, 600], [180, 520]];

function lakePath(ctx, inset = 0) {
  const pts = SHORE.map(([x, y]) => [x + (x < 480 ? inset : -inset), y + (y < 440 ? inset : -inset)]);
  ctx.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[pts.length - 1], pts[0]);
  ctx.moveTo(start[0], start[1]);
  for (let i = 0; i < pts.length; i += 1) {
    const next = mid(pts[i], pts[(i + 1) % pts.length]);
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], next[0], next[1]);
  }
  ctx.closePath();
}

function drawLand(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#5f7a44');
  g.addColorStop(1, '#3f5a30');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Trees round the shore.
  for (let i = 0; i < 160; i += 1) {
    const x = hashNoise(i * 3) * 1100 + 20;
    const y = hashNoise(i * 3 + 1) * 760 + 20;
    ctx.fillStyle = `rgba(${30 + hashNoise(i) * 20},${60 + hashNoise(i + 9) * 30},${32},0.9)`;
    ctx.beginPath();
    ctx.arc(x, y, 9 + hashNoise(i * 3 + 2) * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c9b27a';
  lakePath(ctx, -14);
  ctx.fill();
  const water = ctx.createRadialGradient(480, 440, 40, 480, 440, 470);
  water.addColorStop(0, '#1f4f78');
  water.addColorStop(1, '#4f93b8');
  ctx.fillStyle = water;
  lakePath(ctx, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  for (let k = 1; k <= 3; k += 1) {
    lakePath(ctx, k * 34);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 20; i += 1) {
    const x = 250 + hashNoise(i + 40) * 520 + Math.sin(time * 0.5 + i) * 6;
    const y = 280 + hashNoise(i + 80) * 330;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 18, y);
    ctx.stroke();
  }
  // The village on the north-east shore.
  for (let i = 0; i < 6; i += 1) {
    const x = 1010 + (i % 3) * 34;
    const y = 120 + Math.floor(i / 3) * 34;
    ctx.fillStyle = '#d8c8a8';
    ctx.fillRect(x, y, 24, 18);
    ctx.fillStyle = '#8a3a2a';
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.lineTo(x + 12, y - 12);
    ctx.lineTo(x + 28, y);
    ctx.fill();
  }
  text(ctx, 'Hollowmere village', 1050, 196, { size: 14, align: 'center', color: CREAM, shadow: true });
}

/** view: { season, minutes, weather, selected, travelling, here }. */
export function drawLakeMap(ctx, view, ui, time) {
  drawLand(ctx, time);
  const { season, minutes, weather } = view;
  text(ctx, 'Hollowmere Lake', 36, 60, { size: 40, weight: 'bold', font: 'serif', color: CREAM, shadow: true });
  text(ctx, `Day ${season.day} · ${formatClock(minutes)} · ${PHASE_NAMES[phaseOf(minutes)]} · ${weather.name}`, 38, 90, { size: 18, color: CREAM, shadow: true });
  text(ctx, view.travelling ? 'Rowing or walking to another spot takes 30 minutes.' : 'Choose where to fish today.', 38, 116, { size: 16, color: 'rgba(255,244,220,0.85)', shadow: true });
  for (const spot of SPOTS) {
    const locked = spot.needs && !owns(season, spot.needs);
    const chosen = spot.id === view.selected;
    const pulse = chosen ? 4 + Math.sin(time * 4) * 2 : 0;
    ctx.fillStyle = locked ? 'rgba(60,60,60,0.75)' : chosen ? '#f2cf86' : '#fff4dc';
    ctx.strokeStyle = '#2b1d12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(spot.mapX, spot.mapY, 16 + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, spot.name, spot.mapX, spot.mapY + 40, { size: 18, weight: 'bold', align: 'center', color: CREAM, shadow: true });
    if (spot.id === view.here) text(ctx, 'you are here', spot.mapX, spot.mapY - 26, { size: 13, align: 'center', color: BRASS, shadow: true });
    ui.buttons.push({ id: `spot:${spot.id}`, x: spot.mapX - 60, y: spot.mapY - 30, w: 120, h: 80, enabled: true });
  }
  // The chosen spot's card.
  const spot = SPOTS.find((one) => one.id === view.selected) ?? SPOTS[0];
  const locked = spot.needs && !owns(season, spot.needs);
  const x = 1046 - 170;
  const y = 250;
  const w = 380;
  panel(ctx, x, y, w, 470, 'paper', 14);
  text(ctx, spot.name, x + 22, y + 44, { size: 30, weight: 'bold', font: 'serif', color: INK });
  text(ctx, `${spot.bed[0][1].toFixed(1)} to ${Math.max(...spot.bed.map((b) => b[1])).toFixed(1)} m deep`, x + 22, y + 70, { size: 15, color: INK_SOFT });
  text(ctx, spot.blurb, x + 22, y + 96, { size: 15, color: INK, font: 'serif', maxWidth: w - 44 });
  text(ctx, `BITING NOW (${PHASE_NAMES[phaseOf(minutes)].toUpperCase()})`, x + 22, y + 136, { size: 14, weight: 'bold', color: INK_SOFT });
  const outlook = biteOutlook(spot, minutes, weather, 4);
  outlook.forEach((row, index) => {
    const ry = y + 178 + index * 58;
    drawFish(ctx, row.species, x + 70, ry, 92, 1, 0, { phase: time * 3 + index });
    text(ctx, row.species.name, x + 132, ry - 2, { size: 18, weight: 'bold', font: 'serif', color: INK });
    ctx.fillStyle = 'rgba(120,90,50,0.25)';
    ctx.fillRect(x + 132, ry + 10, 200, 8);
    ctx.fillStyle = '#7a4a12';
    ctx.fillRect(x + 132, ry + 10, 200 * Math.min(1, row.share * 1.6), 8);
  });
  if (locked) {
    text(ctx, 'Needs a Rowboat Permit', x + 22, y + 420, { size: 17, weight: 'bold', color: '#8a3a1c' });
    text(ctx, 'Buy one at the tackle shop.', x + 22, y + 444, { size: 15, color: INK_SOFT });
  } else button(ctx, ui, 'fish-here', view.travelling && spot.id === view.here ? 'Back to fishing' : 'Fish here  →', x + 22, y + 404, w - 44, 46, 'brass', 20);
  button(ctx, ui, 'almanac', 'Almanac (J)', 36, VIEW_H - 70, 170, 42, 'plain', 17);
}
