// The HUD, kept up in the sky so the water stays clear: the top bar (day, clock, weather, spot,
// the catch count and the purse), the day's log on parchment with what the day is worth, the
// fight gauge (line tension with its safe band, the fish's mood and stamina), the cast meter,
// and the message toasts.
import { BRASS, CREAM, DANGER, GOOD, INK, INK_SOFT, VIEW_W } from '../config.js';
import { clamp } from '../core/mathx.js';
import { PHASE_NAMES, formatClock, phaseOf } from '../world/clock.js';
import { dayWorth } from '../world/catch-log.js';
import { moodOf } from '../world/fight.js';
import { castReach } from '../world/gear.js';
import { creelCapacity } from '../world/season.js';
import { speciesById } from '../world/species.js';
import { drawFish } from './fish-art.js';
import { tensionColour } from './angler.js';
import { bar, coinIcon, measure, panel, roundRect, text, weatherIcon } from './ui.js';
import { css } from '../core/color.js';

function skyIcon(scene) {
  if (scene.weather.rain > 0) return 'rain';
  if (scene.weather.fog > 0) return 'mist';
  if (scene.weather.cloud > 0.8) return 'cloud';
  return scene.sky.light < 0.4 ? 'moon' : 'sun';
}

export function drawTopBar(ctx, scene) {
  panel(ctx, 12, 10, VIEW_W - 24, 50, 'glass', 14);
  weatherIcon(ctx, skyIcon(scene), 42, 35, 15);
  // Day, clock and phase run left to right, each placed after the one before it ("Day 12", "10:44 PM").
  const day = `Day ${scene.season.day}`;
  const clock = formatClock(scene.clock.minutes);
  const clockX = 66 + measure(ctx, day, 24, 'serif', 'bold') + 12;
  const phaseX = clockX + measure(ctx, clock, 24, 'sans', 'bold') + 10;
  text(ctx, day, 66, 43, { size: 24, weight: 'bold', font: 'serif', color: BRASS });
  text(ctx, clock, clockX, 43, { size: 24, weight: 'bold', color: CREAM });
  text(ctx, `${PHASE_NAMES[phaseOf(scene.clock.minutes)]} · ${scene.weather.name}`, phaseX, 42, { size: 17, color: 'rgba(255,244,220,0.8)', maxWidth: 500 - phaseX });
  text(ctx, scene.spot.name, 520, 43, { size: 22, weight: 'bold', font: 'serif', color: CREAM });
  // The catch counter: a fish, the count, the creel's room.
  const count = scene.log.entries.length;
  drawFish(ctx, speciesById('perch'), 780, 35, 40, 1, 0, { phase: scene.time * 3 });
  const caught = `Catch ${count}`;
  text(ctx, caught, 808, 44, { size: 26, weight: 'bold', color: CREAM });
  text(ctx, `/ ${creelCapacity(scene.season)}`, 808 + measure(ctx, caught, 26, 'sans', 'bold') + 6, 44, { size: 18, color: 'rgba(255,244,220,0.7)' });
  coinIcon(ctx, 1040, 35, 13);
  text(ctx, `${scene.season.coins}`, 1060, 44, { size: 24, weight: 'bold', color: BRASS });
  text(ctx, scene.gear.lure.name, VIEW_W - 30, 42, { size: 16, align: 'right', color: 'rgba(255,244,220,0.85)' });
}

/** The day's log: the latest catches with weight and value, and what the day is worth so far. */
export function drawDayLog(ctx, scene, x = 926, y = 72, w = 342) {
  const entries = scene.log.entries;
  const rows = entries.slice(-5);
  const h = 66 + Math.max(1, rows.length) * 27 + 34;
  panel(ctx, x, y, w, h, 'paper', 10);
  text(ctx, "Today's Log", x + 16, y + 30, { size: 21, weight: 'bold', font: 'serif', color: INK });
  text(ctx, `${entries.length} fish`, x + w - 16, y + 30, { size: 15, align: 'right', color: INK_SOFT });
  ctx.fillStyle = 'rgba(120,90,50,0.35)';
  ctx.fillRect(x + 14, y + 40, w - 28, 1.5);
  if (rows.length === 0) text(ctx, 'No fish yet: hold to cast.', x + 16, y + 68, { size: 16, color: INK_SOFT, font: 'serif' });
  rows.forEach((entry, index) => {
    const species = speciesById(entry.speciesId);
    const ry = y + 62 + index * 27;
    text(ctx, formatClock(entry.minutes).replace(' ', ''), x + 14, ry + 5, { size: 13, color: INK_SOFT });
    drawFish(ctx, species, x + 84, ry, 32, 1, 0, {});
    text(ctx, species.name, x + 106, ry + 5, { size: 15, color: INK, maxWidth: 122 });
    text(ctx, `${entry.weight.toFixed(1)}kg`, x + w - 66, ry + 5, { size: 14, align: 'right', color: INK_SOFT });
    text(ctx, `${entry.value}c`, x + w - 14, ry + 5, { size: 15, weight: 'bold', align: 'right', color: '#7a4a12' });
  });
  const fy = y + h - 20;
  ctx.fillStyle = 'rgba(120,90,50,0.35)';
  ctx.fillRect(x + 14, fy - 20, w - 28, 1.5);
  text(ctx, "Day's worth", x + 16, fy + 2, { size: 18, font: 'serif', weight: 'bold', color: INK });
  coinIcon(ctx, x + w - 92, fy - 4, 9);
  text(ctx, `${dayWorth(scene.log)}c`, x + w - 14, fy + 3, { size: 21, weight: 'bold', align: 'right', color: '#7a4a12' });
}

/** The fight gauge: tension against the line's strength, the safe band, the mood and the stamina left. */
export function drawFightGauge(ctx, scene) {
  const fight = scene.fight;
  if (!fight) return;
  const x = 404;
  const y = 72;
  const w = 470;
  panel(ctx, x, y, w, 118, 'glass', 12);
  const species = speciesById(fight.speciesId);
  const mood = moodOf(fight);
  text(ctx, species.name, x + 18, y + 30, { size: 21, weight: 'bold', font: 'serif', color: CREAM });
  const hot = fight.state === 'run' || fight.state === 'leap' || fight.state === 'dive';
  text(ctx, mood.label, x + w - 18, y + 30, { size: 21, weight: 'bold', align: 'right', color: hot ? DANGER : fight.state === 'shake' ? BRASS : GOOD });
  // Tension bar: green band is where the fish tires fastest; red is past the line's strength.
  const bx = x + 18;
  const by = y + 44;
  const bw = w - 36;
  roundRect(ctx, bx, by, bw, 20, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  const band = (from, to, colour) => {
    ctx.fillStyle = colour;
    ctx.fillRect(bx + bw * (from / 1.25), by, bw * ((to - from) / 1.25), 20);
  };
  band(0.45, 0.85, 'rgba(120,220,120,0.28)');
  band(1, 1.25, 'rgba(255,90,70,0.35)');
  const r = clamp(fight.ratio, 0, 1.25);
  roundRect(ctx, bx, by + 4, Math.max(12, bw * (r / 1.25)), 12, 6);
  ctx.fillStyle = css(tensionColour(fight.ratio));
  ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.fillRect(bx + bw * (1 / 1.25) - 1, by - 3, 2, 26);
  text(ctx, 'LINE TENSION', bx, by + 40, { size: 13, weight: 'bold', color: 'rgba(255,244,220,0.7)' });
  text(ctx, `${fight.tension.toFixed(1)} / ${fight.strength} kg`, bx + 118, by + 40, { size: 14, color: 'rgba(255,244,220,0.9)' });
  const slackWarning = fight.slack > 0.45;
  const hint = slackWarning ? 'Slack line! Reel or lose it' : fight.ratio > 0.92 ? 'Line near breaking: let go!' : mood.hint;
  text(ctx, hint, bx + bw, by + 40, { size: 15, align: 'right', weight: 'bold', color: hot || slackWarning || fight.ratio > 0.92 ? DANGER : GOOD });
  text(ctx, 'STAMINA', bx, by + 64, { size: 13, weight: 'bold', color: 'rgba(255,244,220,0.7)' });
  bar(ctx, bx + 76, by + 53, 200, 12, fight.stamina, '#f2cf86');
  text(ctx, `${Math.round(fight.distance)} m out`, bx + bw, by + 65, { size: 15, align: 'right', color: CREAM });
}

export function drawCastMeter(ctx, scene) {
  if (scene.mode !== 'charging') return;
  const x = 404;
  const y = 72;
  const w = 470;
  panel(ctx, x, y, w, 70, 'glass', 12);
  const reach = castReach(scene.gear.rod, scene.gear.lure);
  const metres = 2 + scene.cast.power * (reach - 2);
  text(ctx, 'CAST', x + 18, y + 30, { size: 18, weight: 'bold', color: BRASS });
  text(ctx, `${Math.round(metres)} m of ${reach} m`, x + w - 18, y + 30, { size: 18, align: 'right', color: CREAM });
  bar(ctx, x + 18, y + 42, w - 36, 14, scene.cast.power, scene.cast.power > 0.92 ? '#ffe2a2' : '#f2cf86');
  text(ctx, 'release to cast', x + w / 2, y + 30, { size: 15, align: 'center', color: 'rgba(255,244,220,0.7)' });
}

/** Controls, while nothing is happening: the lure and what the keys do. */
export function drawHints(ctx, scene) {
  if (scene.mode !== 'ready' && scene.mode !== 'waiting') return;
  panel(ctx, 12, 68, 330, 84, 'glass', 10);
  text(ctx, scene.mode === 'ready' ? 'Hold to cast, release to let fly' : 'Tap when the float goes under', 26, 94, { size: 16, weight: 'bold', color: CREAM });
  text(ctx, scene.mode === 'ready' ? 'Keys 1-5 change lure · M lake map' : 'Hold to reel in · J almanac', 26, 118, { size: 14, color: 'rgba(255,244,220,0.8)' });
  text(ctx, 'E sell at market and end the day', 26, 140, { size: 14, color: 'rgba(255,244,220,0.65)' });
}

export function drawMessages(ctx, scene) {
  const message = scene.messages[scene.messages.length - 1];
  if (!message) return;
  const alpha = clamp(message.life / 0.4, 0, 1);
  const y = scene.mode === 'fight' ? 226 : 200;
  const colour = message.tone === 'good' ? '#bff5b0' : message.tone === 'bad' ? '#ffb2a2' : CREAM;
  ctx.save();
  ctx.globalAlpha = alpha;
  text(ctx, message.text, VIEW_W / 2, y, { size: 34, weight: 'bold', font: 'serif', align: 'center', color: colour, shadow: 'rgba(0,0,0,0.8)' });
  if (message.sub) text(ctx, message.sub, VIEW_W / 2, y + 26, { size: 17, align: 'center', color: CREAM, shadow: 'rgba(0,0,0,0.8)' });
  ctx.restore();
}

export function drawHud(ctx, scene) {
  drawTopBar(ctx, scene);
  drawDayLog(ctx, scene);
  drawFightGauge(ctx, scene);
  drawCastMeter(ctx, scene);
  drawHints(ctx, scene);
  drawMessages(ctx, scene);
}
