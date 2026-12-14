// Each spot's set dressing: the dock (with its lamp and the creel basket that fills with tails as
// you catch), the rowboat for the Deep Basin, reeds and lily pads, the old pier's posts, drowned
// trees and sunken logs, and the basin's buoy.
import { DOCK_END_X, DOCK_TOP_Y, PX_PER_M, VIEW_W, WATER_Y, metresToX } from '../config.js';
import { css, mixRgb, shadeHex, shadeRgb } from '../core/color.js';
import { hashNoise } from '../core/rng.js';
import { bedY } from './water.js';

function wood(sky, base = [112, 78, 48]) {
  return mixRgb(base, sky.deep, 0.25 + (1 - sky.light) * 0.35);
}

/** The dock's posts below the waterline (drawn before the murk, so they fade with depth). */
export function drawDockPilings(ctx, scene) {
  if (scene.spot.platform !== 'dock') return;
  const col = wood(scene.sky, [86, 60, 38]);
  for (const x of [26, 108, DOCK_END_X - 22]) {
    const bottom = bedY(scene, x);
    ctx.fillStyle = css(col);
    ctx.fillRect(x - 7, DOCK_TOP_Y, 14, bottom - DOCK_TOP_Y + 6);
    ctx.fillStyle = css([60, 110, 60], 0.45);
    ctx.fillRect(x - 7, bottom - 60, 14, 60);
  }
}

/** The dock's planks, its lamp post and the creel basket with a tail for every fish in it. */
export function drawDock(ctx, scene, creel) {
  if (scene.spot.platform !== 'dock') return;
  const sky = scene.sky;
  const plank = wood(sky);
  ctx.fillStyle = css(shadeRgb(plank, 0.7));
  ctx.fillRect(-4, DOCK_TOP_Y + 8, DOCK_END_X + 10, 10);
  ctx.fillStyle = css(plank);
  ctx.fillRect(-4, DOCK_TOP_Y, DOCK_END_X + 10, 10);
  ctx.strokeStyle = css(shadeRgb(plank, 0.6));
  ctx.lineWidth = 1;
  for (let x = 10; x < DOCK_END_X; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, DOCK_TOP_Y);
    ctx.lineTo(x, DOCK_TOP_Y + 10);
    ctx.stroke();
  }
  // Lamp post: lit from dusk on.
  const px = 40;
  ctx.fillStyle = css(shadeRgb(plank, 0.6));
  ctx.fillRect(px - 3, DOCK_TOP_Y - 96, 6, 96);
  ctx.fillRect(px - 3, DOCK_TOP_Y - 96, 22, 5);
  const lit = sky.light < 0.66;
  if (lit) {
    const glow = ctx.createRadialGradient(px + 16, DOCK_TOP_Y - 80, 2, px + 16, DOCK_TOP_Y - 80, 90);
    glow.addColorStop(0, 'rgba(255,200,110,0.5)');
    glow.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px - 80, DOCK_TOP_Y - 170, 190, 180);
  }
  ctx.fillStyle = lit ? '#ffd27a' : '#5a5246';
  ctx.fillRect(px + 10, DOCK_TOP_Y - 90, 12, 15);
  ctx.strokeStyle = '#2a2018';
  ctx.strokeRect(px + 10, DOCK_TOP_Y - 90, 12, 15);
  drawCreelBasket(ctx, 92, DOCK_TOP_Y, creel, sky);
}

/** A wicker creel: one tail sticks out for each fish caught today (up to a crowded basket). */
export function drawCreelBasket(ctx, x, y, creel, sky) {
  const shown = Math.min(creel.count, 9);
  for (let i = 0; i < shown; i += 1) {
    const tx = x - 14 + (i % 5) * 7 + Math.floor(i / 5) * 3;
    const ty = y - 30 - Math.floor(i / 5) * 5;
    ctx.fillStyle = shadeHex(creel.colours[i] ?? '#9aa0a6', 0.75 + sky.light * 0.25);
    ctx.beginPath();
    ctx.moveTo(tx, ty + 8);
    ctx.lineTo(tx - 5, ty - 4);
    ctx.lineTo(tx + 1, ty);
    ctx.lineTo(tx + 6, ty - 5);
    ctx.lineTo(tx + 3, ty + 8);
    ctx.fill();
  }
  const basket = mixRgb([168, 128, 70], sky.deep, 0.3 + (1 - sky.light) * 0.3);
  ctx.fillStyle = css(basket);
  ctx.beginPath();
  ctx.moveTo(x - 22, y - 28);
  ctx.lineTo(x + 22, y - 28);
  ctx.lineTo(x + 18, y);
  ctx.lineTo(x - 18, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(shadeRgb(basket, 0.6));
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 4; k += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 21 + k, y - 22 + k * 6);
    ctx.lineTo(x + 21 - k, y - 22 + k * 6);
    ctx.stroke();
  }
}

/** The rowboat the angler stands in at the Deep Basin, rocking on the swell. */
export function drawRowboat(ctx, scene) {
  if (scene.spot.platform !== 'boat') return;
  const sky = scene.sky;
  const rock = Math.sin(scene.time * 1.3) * 0.03;
  ctx.save();
  ctx.translate(180, WATER_Y - 2);
  ctx.rotate(rock);
  const hull = mixRgb([150, 62, 42], sky.deep, 0.25 + (1 - sky.light) * 0.35);
  ctx.fillStyle = css(hull);
  ctx.beginPath();
  ctx.moveTo(-110, -14);
  ctx.lineTo(96, -16);
  ctx.quadraticCurveTo(92, 10, 60, 18);
  ctx.lineTo(-86, 18);
  ctx.quadraticCurveTo(-108, 8, -110, -14);
  ctx.fill();
  ctx.fillStyle = css(shadeRgb(hull, 1.25));
  ctx.fillRect(-110, -16, 206, 5);
  ctx.strokeStyle = css(shadeRgb(hull, 0.55));
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-60, -10);
  ctx.lineTo(-130, 30);
  ctx.stroke();
  ctx.restore();
}

/** Reeds by the bank and on the far side of the shallows, swaying with cattail heads. */
export function drawReeds(ctx, scene) {
  const sky = scene.sky;
  const stem = mixRgb([84, 120, 58], sky.deep, 0.3 + (1 - sky.light) * 0.45);
  for (const [index, reed] of scene.scenery.reeds.entries()) {
    const x = metresToX(reed.m);
    const sway = Math.sin(scene.time * 1.1 + index) * 4 + reed.lean * 30;
    ctx.strokeStyle = css(shadeRgb(stem, 0.85 + hashNoise(index) * 0.3));
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 6);
    ctx.quadraticCurveTo(x + sway * 0.3, WATER_Y - reed.h * 0.5, x + sway, WATER_Y - reed.h);
    ctx.stroke();
    if (index % 3 === 0) {
      ctx.fillStyle = css(mixRgb([110, 70, 40], sky.deep, 0.3));
      ctx.beginPath();
      ctx.ellipse(x + sway * 0.92, WATER_Y - reed.h * 0.88, 3.5, 10, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawLilyPads(ctx, scene) {
  const sky = scene.sky;
  const leaf = mixRgb([70, 140, 70], sky.deep, 0.25 + (1 - sky.light) * 0.4);
  for (const pad of scene.scenery.pads) {
    const x = metresToX(pad.m) + Math.sin(scene.time * 0.5 + pad.turn) * 3;
    ctx.fillStyle = css(leaf);
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y, pad.r, pad.r * 0.28, 0, pad.turn * 0.1 + 0.3, pad.turn * 0.1 + Math.PI * 2 - 0.3);
    ctx.lineTo(x, WATER_Y);
    ctx.fill();
    ctx.strokeStyle = css(shadeRgb(leaf, 0.7));
    ctx.lineWidth = 1;
    ctx.stroke();
    if (pad.flower) {
      ctx.fillStyle = 'rgba(255,214,226,0.95)';
      for (let k = -2; k <= 2; k += 1) {
        ctx.beginPath();
        ctx.ellipse(x + k * 3, WATER_Y - 6, 2.4, 6, k * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd25a';
      ctx.beginPath();
      ctx.arc(x, WATER_Y - 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The old pier: broken posts standing out of the water, weed on their feet. */
export function drawPierPosts(ctx, scene) {
  const col = wood(scene.sky, [96, 72, 50]);
  for (const post of scene.scenery.posts) {
    const x = metresToX(post.m);
    const bottom = bedY(scene, x);
    ctx.save();
    ctx.translate(x, WATER_Y);
    ctx.rotate(post.lean);
    ctx.fillStyle = css(col);
    ctx.fillRect(-8, -post.top, 16, bottom - WATER_Y + post.top);
    ctx.fillStyle = css(shadeRgb(col, 1.25));
    ctx.fillRect(-8, -post.top, 16, 4);
    ctx.fillStyle = 'rgba(70,120,70,0.45)';
    ctx.fillRect(-8, bottom - WATER_Y - 70, 16, 70);
    ctx.restore();
  }
}

/** Drowned trees: grey trunks from the bed up through the surface, bare branches in the air. */
export function drawDrownedTrees(ctx, scene) {
  const sky = scene.sky;
  const bark = mixRgb([88, 84, 76], sky.deep, 0.25 + (1 - sky.light) * 0.45);
  for (const tree of scene.scenery.trees) {
    const x = metresToX(tree.m);
    const bottom = bedY(scene, x);
    ctx.fillStyle = css(bark);
    ctx.beginPath();
    ctx.moveTo(x - 13, bottom + 4);
    ctx.lineTo(x - 7, WATER_Y - tree.h);
    ctx.lineTo(x + 5, WATER_Y - tree.h);
    ctx.lineTo(x + 14, bottom + 4);
    ctx.fill();
    ctx.strokeStyle = css(bark);
    for (let k = 0; k < 5; k += 1) {
      const by = WATER_Y - tree.h * (0.45 + k * 0.12);
      const side = k % 2 === 0 ? 1 : -1;
      const len = 26 + hashNoise(tree.seed + k) * 34;
      ctx.lineWidth = 4 - k * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.quadraticCurveTo(x + side * len * 0.6, by - 8, x + side * len, by - 22 - hashNoise(tree.seed + k + 9) * 14);
      ctx.stroke();
    }
  }
  for (const log of scene.scenery.logs) {
    const x = metresToX(log.m);
    const y = bedY(scene, x) - 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(log.angle * 0.4);
    ctx.fillStyle = css(shadeRgb(bark, 0.85));
    ctx.fillRect(-log.len / 2, -7, log.len, 14);
    ctx.fillStyle = css(shadeRgb(bark, 1.2));
    ctx.beginPath();
    ctx.ellipse(log.len / 2, 0, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawBuoy(ctx, scene) {
  const buoy = scene.scenery.buoy;
  if (!buoy) return;
  const x = metresToX(buoy.m);
  const bob = Math.sin(scene.time * 1.8) * 2;
  ctx.fillStyle = '#d8402e';
  ctx.beginPath();
  ctx.moveTo(x - 9, WATER_Y + bob);
  ctx.lineTo(x - 5, WATER_Y - 26 + bob);
  ctx.lineTo(x + 5, WATER_Y - 26 + bob);
  ctx.lineTo(x + 9, WATER_Y + bob);
  ctx.fill();
  ctx.fillStyle = '#f2efe6';
  ctx.fillRect(x - 7, WATER_Y - 14 + bob, 14, 5);
  ctx.strokeStyle = 'rgba(30,30,30,0.5)';
  ctx.beginPath();
  ctx.moveTo(x, WATER_Y + bob);
  ctx.lineTo(x + 6, bedY(scene, x));
  ctx.stroke();
}

/** The far bank behind the reeds' near cluster never moves: a strip of shore under the dock end. */
export function drawNearBank(ctx, scene) {
  const sky = scene.sky;
  const turf = mixRgb([66, 88, 46], sky.deep, 0.35 + (1 - sky.light) * 0.4);
  ctx.fillStyle = css(turf);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y - 6);
  ctx.quadraticCurveTo(40, WATER_Y - 14, 70, WATER_Y - 2);
  ctx.lineTo(70, WATER_Y + 40);
  ctx.quadraticCurveTo(30, WATER_Y + 60, 0, WATER_Y + 90);
  ctx.closePath();
  ctx.fill();
}

export { PX_PER_M, VIEW_W };
