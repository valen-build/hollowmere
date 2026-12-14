// The sky over Hollowmere: its gradient for the hour, stars, the sun and its glow, the moon, clouds
// lit from below at dawn and dusk, birds, and the far shore: two ridges, a pine line and the
// village with its windows lit after dark.
import { HORIZON_Y, VIEW_W } from '../config.js';
import { css, mixRgb, shadeRgb } from '../core/color.js';
import { hashNoise } from '../core/rng.js';
import { moonPlace, phaseOf, sunPlace } from '../world/clock.js';

export function drawSkyGradient(ctx, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  g.addColorStop(0, css(sky.top));
  g.addColorStop(0.55, css(sky.mid));
  g.addColorStop(1, css(sky.horizon));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_Y + 2);
}

export function drawStars(ctx, sky, time) {
  if (sky.stars <= 0.02) return;
  for (let i = 0; i < 120; i += 1) {
    const x = hashNoise(i * 7 + 1) * VIEW_W;
    const y = hashNoise(i * 7 + 2) * (HORIZON_Y - 40);
    const twinkle = 0.6 + 0.4 * Math.sin(time * (1 + hashNoise(i) * 2) + i);
    const r = hashNoise(i * 7 + 3) < 0.12 ? 1.6 : 0.9;
    ctx.fillStyle = `rgba(255,250,235,${(sky.stars * twinkle * (1 - y / HORIZON_Y * 0.5)).toFixed(3)})`;
    ctx.fillRect(x, y, r, r);
  }
}

export function drawSun(ctx, sky, minutes, weather) {
  const sun = sunPlace(minutes);
  if (!sun.up) return;
  const low = 1 - Math.sin(Math.max(0, Math.min(1, sun.p)) * Math.PI);
  const veil = 1 - weather.cloud * 0.75;
  const core = mixRgb([255, 248, 214], [255, 150, 70], low);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190 + low * 120);
  glow.addColorStop(0, css(core, 0.55 * veil));
  glow.addColorStop(0.3, css(mixRgb(core, sky.horizon, 0.4), 0.22 * veil));
  glow.addColorStop(1, css(sky.horizon, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_Y);
  ctx.fillStyle = css(core, Math.max(0.25, veil));
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 26 + low * 8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMoon(ctx, sky, minutes) {
  const moon = moonPlace(minutes);
  if (!moon.up || sky.stars < 0.1) return;
  const a = Math.min(1, sky.stars * 1.2);
  const glow = ctx.createRadialGradient(moon.x, moon.y, 4, moon.x, moon.y, 110);
  glow.addColorStop(0, `rgba(220,232,255,${(0.35 * a).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(220,232,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moon.x - 120, moon.y - 120, 240, 240);
  ctx.fillStyle = `rgba(240,244,255,${a.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(190,198,220,${(0.5 * a).toFixed(3)})`;
  for (const [dx, dy, r] of [[-6, -4, 4], [5, 6, 3], [7, -7, 2.5], [-4, 8, 2]]) {
    ctx.beginPath();
    ctx.arc(moon.x + dx, moon.y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Clouds drift slowly; their bellies take the horizon's colour, so dawn and dusk paint them. */
export function drawClouds(ctx, sky, weather, time) {
  const count = Math.round(3 + weather.cloud * 9);
  const lit = mixRgb(sky.horizon, [255, 255, 255], 0.25);
  const shade = mixRgb(sky.mid, shadeRgb(sky.top, 0.8), 0.4);
  for (let i = 0; i < count; i += 1) {
    const w = 120 + hashNoise(i * 13 + 5) * 180;
    const span = VIEW_W + w * 2;
    const x = ((hashNoise(i * 13 + 1) * span + time * (4 + hashNoise(i) * 6)) % span) - w;
    const y = 40 + hashNoise(i * 13 + 2) * (HORIZON_Y - 120) * (0.6 + weather.cloud * 0.3);
    const h = 26 + hashNoise(i * 13 + 3) * 26;
    const g = ctx.createLinearGradient(0, y - h, 0, y + h * 0.6);
    g.addColorStop(0, css(mixRgb(shade, [255, 255, 255], 0.25), 0.75));
    g.addColorStop(1, css(lit, 0.85));
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let k = 0; k < 5; k += 1) {
      const cx = x + (k / 4) * w;
      const r = h * (0.55 + hashNoise(i * 31 + k) * 0.6) * (k === 0 || k === 4 ? 0.7 : 1);
      ctx.moveTo(cx + r, y);
      ctx.arc(cx, y - r * 0.3, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillRect(x, y - h * 0.2, w, h * 0.5);
  }
  if (weather.cloud > 0.8) {
    ctx.fillStyle = css(shade, 0.35 * weather.cloud);
    ctx.fillRect(0, 0, VIEW_W, HORIZON_Y);
  }
}

export function drawBirds(ctx, minutes, time) {
  const phase = phaseOf(minutes);
  if (phase !== 'dawn' && phase !== 'dusk' && phase !== 'morning') return;
  ctx.strokeStyle = 'rgba(30,24,30,0.75)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i += 1) {
    const x = ((time * 22 + i * 37) % (VIEW_W + 200)) - 100 + i * 14;
    const y = 120 + i * 9 + Math.sin(time * 0.7 + i) * 5;
    const flap = Math.sin(time * 6 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - flap);
    ctx.quadraticCurveTo(x - 3, y - 3, x, y);
    ctx.quadraticCurveTo(x + 3, y - 3, x + 8, y - flap);
    ctx.stroke();
  }
}

/** The far shore: a blue ridge, a nearer ridge, a pine line and the village of Hollowmere. */
export function drawFarShore(ctx, sky, minutes) {
  const far = mixRgb(sky.horizon, [52, 70, 92], 0.42);
  ctx.fillStyle = css(far);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= VIEW_W; x += 20) {
    const y = HORIZON_Y - 46 - Math.sin(x * 0.006 + 1.2) * 26 - Math.sin(x * 0.017) * 10 - hashNoise(Math.floor(x / 20) + 300) * 6;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, HORIZON_Y);
  ctx.fill();

  const near = mixRgb(shadeRgb(sky.horizon, 0.45), [22, 40, 30], 0.62);
  ctx.fillStyle = css(near);
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 1);
  for (let x = 0; x <= VIEW_W; x += 6) {
    const base = HORIZON_Y - 16 - Math.sin(x * 0.004 + 0.4) * 10;
    const tree = hashNoise(Math.floor(x / 6) + 90);
    const peak = (Math.floor(x / 6) % 3 === 0 ? 10 + tree * 22 : 2 + tree * 6) * (x > 900 && x < 1060 ? 0.2 : 1);
    ctx.lineTo(x, base - peak);
  }
  ctx.lineTo(VIEW_W, HORIZON_Y + 1);
  ctx.fill();

  // The village: a few roofs on the right shore, windows warm after sundown.
  const dusk = minutes > 1110 || minutes < 360 ? 1 : 0;
  for (let i = 0; i < 5; i += 1) {
    const x = 920 + i * 30 + hashNoise(i + 700) * 10;
    const y = HORIZON_Y - 22 - Math.sin(x * 0.004 + 0.4) * 10;
    ctx.fillStyle = css(shadeRgb(near, 1.15));
    ctx.fillRect(x, y - 12, 20, 12);
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 12);
    ctx.lineTo(x + 10, y - 22);
    ctx.lineTo(x + 23, y - 12);
    ctx.fill();
    ctx.fillStyle = dusk ? 'rgba(255,200,110,0.95)' : css(shadeRgb(near, 0.7));
    ctx.fillRect(x + 7, y - 8, 5, 5);
  }
}
