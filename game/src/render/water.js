// The water: the far lake mirroring the sky and the sun, the near surface line, the underwater
// cutaway with its light shafts and drifting motes, the lake bed with stones and swaying weed, and
// the murk that deepens with depth and with night.
import { HORIZON_Y, VIEW_H, VIEW_W, WATER_Y, depthScale, depthToY, metresToX, xToMetres } from '../config.js';
import { css, mixRgb, shadeRgb } from '../core/color.js';
import { clamp } from '../core/mathx.js';
import { hashNoise } from '../core/rng.js';
import { moonPlace, sunPlace } from '../world/clock.js';
import { bedDepthAt } from '../world/spots.js';

export function drawFarLake(ctx, scene) {
  const sky = scene.sky;
  const g = ctx.createLinearGradient(0, HORIZON_Y, 0, WATER_Y);
  g.addColorStop(0, css(mixRgb(sky.horizon, sky.water, 0.35)));
  g.addColorStop(1, css(mixRgb(sky.water, sky.mid, 0.2)));
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON_Y, VIEW_W, WATER_Y - HORIZON_Y);

  // The far shore's reflection, broken by the ripples.
  ctx.fillStyle = css(mixRgb(shadeRgb(sky.horizon, 0.45), [22, 40, 30], 0.55), 0.45);
  for (let y = HORIZON_Y; y < HORIZON_Y + 26; y += 3) {
    const w = 0.5 + 0.5 * Math.sin(y * 0.9 + scene.time * 0.8);
    ctx.fillRect(0, y, VIEW_W, 2 * w);
  }

  // Glitter under the sun or the moon.
  const sun = sunPlace(scene.clock.minutes);
  const moon = moonPlace(scene.clock.minutes);
  const light = sun.up ? { x: sun.x, rgb: mixRgb([255, 240, 200], [255, 150, 80], 1 - Math.sin(Math.max(0, Math.min(1, sun.p)) * Math.PI)), a: 0.75 * (1 - scene.weather.cloud * 0.7) } : moon.up ? { x: moon.x, rgb: [220, 230, 255], a: 0.55 * sky.stars } : null;
  if (light) {
    for (let i = 0; i < 26; i += 1) {
      const y = HORIZON_Y + 3 + i * 2.6;
      const spread = 8 + i * 2.2;
      const jitter = Math.sin(scene.time * 3 + i * 1.7) * spread * 0.4;
      const w = spread * (0.4 + hashNoise(i + Math.floor(scene.time * 4)) * 0.8);
      ctx.fillStyle = css(light.rgb, light.a * (1 - i / 30));
      ctx.fillRect(light.x - w / 2 + jitter, y, w, 1.4);
    }
  }

  // Wind lines.
  ctx.fillStyle = css([255, 255, 255], 0.09 + sky.light * 0.06);
  for (let i = 0; i < 18; i += 1) {
    const y = HORIZON_Y + 8 + hashNoise(i * 3) * (WATER_Y - HORIZON_Y - 14);
    const x = ((hashNoise(i * 3 + 1) * VIEW_W + scene.time * (6 + i)) % (VIEW_W + 120)) - 60;
    ctx.fillRect(x, y, 30 + hashNoise(i * 3 + 2) * 70, 1);
  }
}

/** How warm the low sky is (0 at noon and night, up to ~0.8 at sunset): tints the water's top at dawn and dusk. */
function warmth(sky) {
  return clamp(((sky.horizon[0] - sky.horizon[2]) / 255) * 1.3, 0, 0.8) * clamp(sky.light * 1.6, 0, 1);
}

export function drawUnderwater(ctx, scene) {
  const sky = scene.sky;
  // The lake keeps its own green body under whatever the sky is doing; the sky tints it.
  const lake = [34, 116, 112];
  const top = shadeRgb(mixRgb(sky.water, lake, 0.3 + 0.25 * sky.light), 1.08);
  const middle = mixRgb(top, mixRgb(sky.deep, [14, 58, 66], 0.55), 0.55);
  const bottom = mixRgb(sky.deep, [10, 40, 50], 0.25 + 0.4 * sky.light);
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, css(top));
  g.addColorStop(0.45, css(middle));
  g.addColorStop(1, css(bottom));
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // At dawn and dusk the low sun's colour carries a little way down through the surface.
  const warm = warmth(sky);
  if (warm > 0.02) {
    const glow = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 150);
    glow.addColorStop(0, css(sky.horizon, 0.34 * warm));
    glow.addColorStop(1, css(sky.horizon, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, WATER_Y, VIEW_W, 150);
  }

  // Light shafts from the surface, swaying; warm when the sun is low.
  if (sky.light > 0.3) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const a = (sky.light - 0.3) * 0.2 * (1 - scene.weather.dim);
    const shaftRgb = mixRgb([200, 240, 220], sky.horizon, warm * 0.8);
    for (let i = 0; i < 6; i += 1) {
      const x = 260 + i * 180 + Math.sin(scene.time * 0.3 + i * 1.3) * 30;
      const w = 40 + hashNoise(i + 50) * 50;
      const shaft = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 400);
      shaft.addColorStop(0, css(shaftRgb, a));
      shaft.addColorStop(1, css(shaftRgb, 0));
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + w, WATER_Y);
      ctx.lineTo(x + w - 120, WATER_Y + 400);
      ctx.lineTo(x - 160, WATER_Y + 400);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Drifting motes.
  ctx.fillStyle = css([220, 235, 210], 0.18 + sky.light * 0.12);
  for (let i = 0; i < 60; i += 1) {
    const x = (hashNoise(i * 5) * VIEW_W + scene.time * (3 + hashNoise(i) * 4)) % VIEW_W;
    const y = WATER_Y + 10 + ((hashNoise(i * 5 + 1) * (VIEW_H - WATER_Y) + scene.time * 4) % (VIEW_H - WATER_Y - 10));
    ctx.fillRect(x, y, 1.6, 1.6);
  }
}

/** The bed's y at canvas x (under the dock it keeps the first depth). */
export function bedY(scene, x) {
  return depthToY(bedDepthAt(scene.spot, Math.max(0, xToMetres(x))));
}

/** The bed's outline from left to right, a little uneven. */
function traceBed(ctx, scene) {
  for (let x = 0; x <= VIEW_W; x += 8) ctx.lineTo(x, bedY(scene, x) + Math.sin(x * 0.05) * 3 + hashNoise(Math.floor(x / 8)) * 3);
}

export function drawLakeBed(ctx, scene) {
  const sky = scene.sky;
  const mud = mixRgb([84, 70, 48], sky.deep, 0.3);
  const sand = mixRgb([176, 150, 104], sky.water, 0.25);
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  traceBed(ctx, scene);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, WATER_Y + 120, 0, VIEW_H);
  g.addColorStop(0, css(sand));
  g.addColorStop(0.55, css(mixRgb(sand, mud, 0.6)));
  g.addColorStop(1, css(mud));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();

  // Sand ripples and pebbles in the top of the bed, where the light still reaches.
  ctx.strokeStyle = css(shadeRgb(sand, 1.12), 0.35);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 46; i += 1) {
    const x = hashNoise(i * 11 + 1) * VIEW_W;
    const y = bedY(scene, x) + 8 + hashNoise(i * 11 + 2) * 46;
    const w = 14 + hashNoise(i * 11 + 3) * 26;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y - 4, x + w / 2, y);
    ctx.stroke();
  }
  const tones = [[128, 122, 110], [150, 126, 88], [96, 98, 96], [118, 96, 72]];
  for (let i = 0; i < 150; i += 1) {
    const x = hashNoise(i * 7 + 3) * VIEW_W;
    const y = bedY(scene, x) + 4 + hashNoise(i * 7 + 4) ** 2 * 70;
    const r = 1.5 + hashNoise(i * 7 + 5) * 4.5;
    const tone = mixRgb(tones[Math.floor(hashNoise(i * 7 + 6) * tones.length)], sky.water, 0.25);
    ctx.fillStyle = css(tone);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(shadeRgb(tone, 1.3), 0.6);
    ctx.beginPath();
    ctx.ellipse(x - r * 0.2, y - r * 0.25, r * 0.5, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Caustics: the surface's waves focus daylight into a shifting net on the shallow bed.
  if (sky.light > 0.4) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = css([210, 240, 200], (sky.light - 0.4) * 0.22 * (1 - scene.weather.dim));
    ctx.lineWidth = 1.4;
    for (let row = 0; row < 3; row += 1) {
      ctx.beginPath();
      for (let x = 0; x <= VIEW_W; x += 6) {
        const y = bedY(scene, x) + 6 + row * 13 + Math.sin(x * 0.045 + scene.time * 0.9 + row * 2) * 4 + Math.sin(x * 0.11 - scene.time * 1.3) * 2;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();

  // The lit lip of the bed.
  ctx.beginPath();
  traceBed(ctx, scene);
  ctx.strokeStyle = css(shadeRgb(sand, 1.18), 0.75);
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Stones.
  for (const rock of scene.scenery.rocks) {
    const x = metresToX(rock.m);
    const y = bedY(scene, x);
    ctx.fillStyle = css(shadeRgb(mixRgb([104, 104, 98], sky.water, 0.3), rock.tone));
    ctx.beginPath();
    ctx.ellipse(x, y + 2, rock.r, rock.r * 0.6, 0, Math.PI, 0);
    ctx.fill();
  }

  // Weed, swaying.
  for (const weed of scene.scenery.weeds) {
    const x = metresToX(weed.m);
    const y = bedY(scene, x);
    const h = weed.h * Math.min(depthScale(), 72);
    const sway = Math.sin(scene.time * 1.2 + weed.sway) * 12;
    ctx.strokeStyle = css(mixRgb([60, 120, 60], [110, 140, 50], weed.hue), 0.85);
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k += 1) {
      ctx.beginPath();
      ctx.moveTo(x + k * 4, y + 2);
      ctx.quadraticCurveTo(x + k * 4 + sway * 0.5, y - h * 0.5, x + k * 4 + sway, y - h * (0.7 + k * 0.15));
      ctx.stroke();
    }
  }
}

/** Darkens the cutaway with depth (and more at night), so deep fish fade into the murk. */
export function drawMurk(ctx, scene) {
  const sky = scene.sky;
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  const night = 1 - sky.light;
  g.addColorStop(0, css(sky.deep, 0.04 + night * 0.18));
  g.addColorStop(1, css(sky.deep, 0.36 + night * 0.34));
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);
}

/** The near surface: a bright wavering line, the shine just under it. */
export function drawSurfaceLine(ctx, scene) {
  const sky = scene.sky;
  const g = ctx.createLinearGradient(0, WATER_Y - 2, 0, WATER_Y + 22);
  g.addColorStop(0, css(mixRgb(sky.horizon, [255, 255, 255], 0.3), 0.5));
  g.addColorStop(1, css(sky.water, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, 22);
  ctx.strokeStyle = css(mixRgb(sky.horizon, [255, 255, 255], 0.5), 0.85);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 8) {
    const y = WATER_Y + Math.sin(x * 0.04 + scene.time * 1.6) * 1.4 + Math.sin(x * 0.011 - scene.time) * 1.2;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/** Rain streaks and their rings on the surface. */
export function drawRain(ctx, scene) {
  if (scene.weather.rain <= 0) return;
  ctx.strokeStyle = 'rgba(200,215,235,0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < 140; i += 1) {
    const x = (hashNoise(i * 3) * (VIEW_W + 100) + scene.time * 90) % (VIEW_W + 100) - 50;
    const y = (hashNoise(i * 3 + 1) * WATER_Y + scene.time * 640) % WATER_Y;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 16);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,235,250,0.4)';
  for (let i = 0; i < 16; i += 1) {
    const life = (scene.time * 1.5 + hashNoise(i)) % 1;
    const x = hashNoise(i * 9 + Math.floor(scene.time * 1.5 + hashNoise(i))) * VIEW_W;
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + 1, 3 + life * 14, 1 + life * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Mist lying on the water. */
export function drawMist(ctx, scene) {
  if (scene.weather.fog <= 0) return;
  for (let i = 0; i < 4; i += 1) {
    const y = HORIZON_Y - 30 + i * 30;
    const g = ctx.createLinearGradient(0, y - 30, 0, y + 30);
    g.addColorStop(0, 'rgba(225,230,236,0)');
    g.addColorStop(0.5, `rgba(225,230,236,${(0.3 - i * 0.04).toFixed(3)})`);
    g.addColorStop(1, 'rgba(225,230,236,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 30 + Math.sin(scene.time * 0.2 + i) * 6, VIEW_W, 60);
  }
}
