// The angler and the tackle in their hands: the figure in a mustard oilskin and wide hat, the rod
// bending toward whatever pulls the line, the line itself (sagging when slack, ruler-straight and
// reddening under tension), the float that dips for a nibble and plunges for a bite, each lure's
// own shape, and the dotted arc that previews where a cast will land.
import { WATER_Y, metresToX } from '../config.js';
import { css, mixRgb, shadeRgb } from '../core/color.js';
import { clamp } from '../core/mathx.js';
import { castReach } from '../world/gear.js';
import { anglerFeet, lineTarget, rodGeometry } from '../world/rig.js';

export function drawAngler(ctx, scene) {
  const feet = anglerFeet(scene.spot);
  const sky = scene.sky;
  const dim = 0.55 + sky.light * 0.45;
  const coat = css(shadeRgb([214, 160, 58], dim));
  const coatDark = css(shadeRgb([160, 112, 36], dim));
  const trousers = css(shadeRgb([62, 70, 88], dim));
  const skin = css(shadeRgb([226, 178, 140], dim));
  const hat = css(shadeRgb([96, 70, 44], dim));
  const { x, y } = feet;
  const reeling = scene.mode === 'fight' && scene.fight && scene.fight.reeling;
  const lean = scene.mode === 'fight' ? -0.08 - clamp(scene.fight ? scene.fight.ratio : 0, 0, 1) * 0.08 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  // Boots and legs.
  ctx.fillStyle = trousers;
  ctx.fillRect(-11, -40, 9, 38);
  ctx.fillRect(2, -40, 9, 38);
  ctx.fillStyle = '#2a2420';
  ctx.fillRect(-13, -6, 13, 6);
  ctx.fillRect(1, -6, 14, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-13, -6, 13, 1.5);
  ctx.fillRect(1, -6, 14, 1.5);
  // Oilskin coat, shaded away from the light, with pockets and a seam.
  const coatPath = () => {
    ctx.beginPath();
    ctx.moveTo(-15, -38);
    ctx.lineTo(-12, -82);
    ctx.quadraticCurveTo(0, -90, 12, -82);
    ctx.lineTo(16, -38);
    ctx.closePath();
  };
  const shade = ctx.createLinearGradient(-15, 0, 16, 0);
  shade.addColorStop(0, coatDark);
  shade.addColorStop(0.55, coat);
  shade.addColorStop(1, coat);
  ctx.fillStyle = shade;
  coatPath();
  ctx.fill();
  ctx.fillStyle = coatDark;
  ctx.fillRect(-1, -82, 2, 44);
  ctx.fillRect(-11, -56, 8, 7);
  ctx.fillRect(4, -56, 8, 7);
  // The low sun catches the coat's edge and the hat brim at dawn and dusk.
  const warm = clamp(((sky.horizon[0] - sky.horizon[2]) / 255) * 1.4, 0, 0.9) * clamp(sky.light * 1.6, 0, 1);
  if (warm > 0.05) {
    ctx.strokeStyle = css(shadeRgb(sky.horizon, 1.15), 0.75 * warm);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -82);
    ctx.lineTo(16, -38);
    ctx.stroke();
  }
  // A red scarf at the collar.
  ctx.fillStyle = css(shadeRgb([178, 52, 44], dim));
  ctx.beginPath();
  ctx.ellipse(1, -85, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(4, -85, 4, 12);
  // Head, a shadowed jaw, and the hat with its band.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(1, -94, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(shadeRgb([120, 92, 70], dim), 0.7);
  ctx.beginPath();
  ctx.arc(1, -93, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.fill();
  ctx.fillStyle = css(shadeRgb([60, 40, 30], dim));
  ctx.fillRect(6, -96, 2.4, 2.4);
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(1, -101, 19, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, -101);
  ctx.quadraticCurveTo(1, -118, 11, -101);
  ctx.fill();
  ctx.fillStyle = css(shadeRgb([52, 36, 24], dim));
  ctx.fillRect(-8, -105, 18, 3);
  if (warm > 0.05) {
    ctx.strokeStyle = css(shadeRgb(sky.horizon, 1.2), 0.6 * warm);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(1, -101, 19, 4.5, 0, -0.4 * Math.PI, 0.2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  // Arms out to the rod butt.
  const rod = rodGeometry(scene);
  ctx.strokeStyle = coat;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 76);
  ctx.quadraticCurveTo(x + 14, y - 64, rod.hands.x, rod.hands.y);
  ctx.stroke();
  drawRod(ctx, scene, rod, reeling);
  ctx.lineCap = 'butt';
}

function drawRod(ctx, scene, rod, reeling) {
  const colour = scene.gear.rod.colour;
  const butt = { x: rod.hands.x - Math.cos(rod.angle) * 24, y: rod.hands.y - Math.sin(rod.angle) * 24 };
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  for (const [width, part] of [[5, 0.35], [3.2, 0.7], [1.8, 1]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(butt.x, butt.y);
    const steps = 16;
    for (let i = 1; i <= steps * part; i += 1) {
      const t = i / steps;
      const u = 1 - t;
      ctx.lineTo(u * u * butt.x + 2 * u * t * rod.control.x + t * t * rod.tip.x, u * u * butt.y + 2 * u * t * rod.control.y + t * t * rod.tip.y);
    }
    ctx.stroke();
  }
  // The reel, its handle spinning while you reel.
  const rx = rod.hands.x - Math.cos(rod.angle) * 10;
  const ry = rod.hands.y - Math.sin(rod.angle) * 10 + 7;
  ctx.fillStyle = '#c9ccd2';
  ctx.beginPath();
  ctx.arc(rx, ry, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a4e56';
  ctx.lineWidth = 2;
  const spin = reeling ? scene.time * 18 : 0.6;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx + Math.cos(spin) * 9, ry + Math.sin(spin) * 9);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** The line's colour: white when easy, amber under strain, red near breaking. */
export function tensionColour(ratio) {
  if (ratio < 0.6) return [246, 242, 228];
  if (ratio < 0.92) return mixRgb([255, 214, 110], [255, 168, 60], (ratio - 0.6) / 0.32);
  return [255, 84, 64];
}

/** The fishing line from the rod tip, and the float or lure on its end. */
export function drawLine(ctx, scene) {
  const target = lineTarget(scene);
  if (target === null) return;
  const rod = rodGeometry(scene);
  const tip = rod.tip;
  const fight = scene.mode === 'fight' ? scene.fight : null;
  const ratio = fight ? fight.ratio : scene.lure.pull;
  const sag = fight ? Math.max(0, 1 - ratio * 2.2) * 50 : scene.mode === 'flying' ? 10 : 34;
  const control = { x: (tip.x + target.x) / 2, y: Math.max(tip.y, target.y) + sag };
  const colour = tensionColour(ratio);
  const jitter = fight && ratio > 0.85 ? Math.sin(scene.time * 70) * 1.2 : 0;
  ctx.lineWidth = fight ? 1.4 + clamp(ratio, 0, 1.2) * 1.1 : 1.3;
  // Above the water: bright. Below it: dimmed by the water.
  for (const [top, bottom, alpha] of [[0, WATER_Y, 0.95], [WATER_Y, 2000, 0.5]]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, 2000, bottom - top);
    ctx.clip();
    ctx.strokeStyle = css(colour, alpha);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(control.x + jitter, control.y + jitter, target.x, target.y);
    ctx.stroke();
    ctx.restore();
  }
  if (fight) return;
  const lure = scene.gear.lure;
  if (scene.mode === 'flying') {
    drawLureShape(ctx, lure.id, target.x, target.y, scene.time);
    return;
  }
  if (lure.id === 'worm') {
    // The leader down to the hook, the worm, and the float on top.
    ctx.strokeStyle = 'rgba(240,240,230,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(scene.lure.top.x, scene.lure.top.y + 6);
    ctx.lineTo(scene.lure.hook.x, scene.lure.hook.y);
    ctx.stroke();
    if (scene.lure.baited) drawLureShape(ctx, 'worm', scene.lure.hook.x, scene.lure.hook.y, scene.time);
    drawFloat(ctx, scene.lure.top.x, scene.lure.top.y, scene.lure.bob);
  } else {
    ctx.strokeStyle = 'rgba(240,240,230,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(scene.lure.top.x, scene.lure.top.y);
    ctx.lineTo(scene.lure.hook.x, scene.lure.hook.y);
    ctx.stroke();
    drawLureShape(ctx, lure.id, scene.lure.hook.x, scene.lure.hook.y, scene.time);
  }
}

/** The red-and-white float; `bob` pixels pulled under. */
export function drawFloat(ctx, x, y, bob) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 12, y - 30, 24, WATER_Y - (y - 30) + 1);
  ctx.clip();
  ctx.fillStyle = '#f4f1ea';
  ctx.beginPath();
  ctx.ellipse(x, y, 5.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0402e';
  ctx.beginPath();
  ctx.ellipse(x, y - 3, 5.5, 5, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 1, y - 16, 2, 9);
  ctx.restore();
  if (bob > 8) {
    ctx.fillStyle = 'rgba(244,241,234,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLureShape(ctx, id, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'worm') {
    ctx.strokeStyle = '#d4584e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) ctx.lineTo(Math.sin(time * 4 + i) * 3, i * 1.6);
    ctx.stroke();
  } else if (id === 'spinner') {
    ctx.rotate(Math.sin(time * 12) * 0.6);
    ctx.fillStyle = '#e6e9ee';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-1.5, 6, 3, 5);
  } else if (id === 'frog') {
    ctx.fillStyle = '#6cbf4a';
    ctx.beginPath();
    ctx.ellipse(0, -2, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f0d0';
    ctx.beginPath();
    ctx.arc(-4, -6, 2, 0, Math.PI * 2);
    ctx.arc(4, -6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a8a32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 1);
    ctx.lineTo(-12, 5);
    ctx.moveTo(6, 1);
    ctx.lineTo(12, 5);
    ctx.stroke();
  } else if (id === 'jig') {
    ctx.fillStyle = '#8a8f98';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0a03a';
    ctx.lineWidth = 1.4;
    for (let k = -2; k <= 2; k += 1) {
      ctx.beginPath();
      ctx.moveTo(-2, 2);
      ctx.lineTo(-10 + Math.sin(time * 5 + k) * 2, 4 + k * 2);
      ctx.stroke();
    }
  } else if (id === 'glow') {
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
    g.addColorStop(0, 'rgba(160,230,255,0.75)');
    g.addColorStop(1, 'rgba(160,230,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-26, -26, 52, 52);
    ctx.fillStyle = '#c8f3ff';
    ctx.beginPath();
    ctx.ellipse(0, -2, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9fe6ff';
    ctx.lineWidth = 1.2;
    for (let k = -2; k <= 2; k += 1) {
      ctx.beginPath();
      ctx.moveTo(k * 1.5, 4);
      ctx.quadraticCurveTo(k * 3 + Math.sin(time * 4 + k) * 2, 10, k * 2, 15);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** While charging: where the cast will land, a dotted arc and a ring on the water. */
export function drawCastPreview(ctx, scene) {
  if (scene.mode !== 'charging') return;
  const rod = rodGeometry(scene);
  const reach = castReach(scene.gear.rod, scene.gear.lure);
  const toX = metresToX(2 + scene.cast.power * (reach - 2));
  const peak = 70 + 150 * scene.cast.power;
  ctx.save();
  ctx.setLineDash([5, 7]);
  ctx.strokeStyle = 'rgba(255,240,200,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 30; i += 1) {
    const t = i / 30;
    const x = rod.straight.x + (toX - rod.straight.x) * t;
    const y = rod.straight.y + (WATER_Y - rod.straight.y) * t - Math.sin(t * Math.PI) * peak;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  ctx.beginPath();
  ctx.ellipse(toX, WATER_Y, 14, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
