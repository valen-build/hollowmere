// Splashes, ripple rings, bubbles and the bite mark: short-lived effects spawned from the scene's
// events (a lure landing, a nibble, a bite, a leap and its splash-down, a fish landed).
import { DOCK_END_X, WATER_Y } from '../config.js';
import { createRandom } from '../core/rng.js';

export function createFx(seed = 7) {
  return { rng: createRandom(seed), drops: [], rings: [], bubbles: [], marks: [], crowns: [], sprayT: 0 };
}

export function splash(fx, x, size) {
  const rng = fx.rng;
  const count = Math.round(6 + size * 0.42);
  for (let i = 0; i < count; i += 1) {
    const speed = rng.range(60, 120 + size * 1.9);
    const angle = -Math.PI / 2 + rng.range(-0.95, 0.95);
    const r = rng.range(1.5, 3.2 + size * 0.012);
    fx.drops.push({ x: x + rng.range(-size * 0.25, size * 0.25), y: WATER_Y - 2, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: rng.range(0.5, 0.95), r });
  }
  // A heavy body hitting the water throws up a crown of spray and leaves a patch of foam.
  if (size >= 24) fx.crowns.push({ x, w: size * 1.1, h: size * 0.85, age: 0, life: 1, seed: rng.range(0, 100) });
  ripple(fx, x, size * 0.9);
  if (size >= 24) ripple(fx, x, size * 1.6);
}

export function ripple(fx, x, size) {
  fx.rings.push({ x, r: 4, max: 18 + size, life: 1, speed: 26 + size * 0.6 });
}

export function bubbles(fx, x, y, count) {
  const rng = fx.rng;
  for (let i = 0; i < count; i += 1) fx.bubbles.push({ x: x + rng.range(-8, 8), y: y + rng.range(-6, 6), r: rng.range(1.5, 3.5), life: rng.range(0.8, 1.6), wob: rng.range(0, 6) });
}

/** Turns a scene event into effects. */
export function fxForEvent(fx, event, scene) {
  const lureX = scene.lure.top.x;
  switch (event.type) {
    case 'land':
      splash(fx, event.x, 8);
      break;
    case 'nibble':
      ripple(fx, lureX, 6);
      break;
    case 'bite':
      splash(fx, lureX, 12);
      ripple(fx, lureX, 26);
      fx.marks.push({ x: lureX, life: scene.gear.rod.hookWindow + 0.15 });
      break;
    case 'hook':
      splash(fx, lureX, 18);
      bubbles(fx, scene.lure.hook.x, scene.lure.hook.y, 8);
      break;
    case 'leap':
    case 'splash':
      splash(fx, event.x ?? scene.fight?.body.x ?? lureX, event.size ?? 60);
      break;
    case 'landed':
      splash(fx, DOCK_END_X + 6, 30);
      break;
    case 'twitch':
    case 'jerk':
      ripple(fx, lureX, 4);
      break;
    default:
      break;
  }
}

/** Ambient effects while fighting: spray when the fish thrashes at the surface, bubbles below. */
export function fxAmbient(fx, scene, dt) {
  const fight = scene.mode === 'fight' ? scene.fight : null;
  if (!fight) return;
  fx.sprayT -= dt;
  if (fx.sprayT <= 0) {
    fx.sprayT = 0.18;
    if (fight.depth < 0.6 && fight.leapT < 0 && fight.state !== 'tire' && fight.state !== 'spent') splash(fx, fight.body.x, 14);
    else if (fight.leapT < 0) bubbles(fx, fight.body.x, fight.body.y, 2);
  }
}

export function stepFx(fx, dt) {
  for (const d of fx.drops) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 420 * dt;
    d.life -= dt;
  }
  fx.drops = fx.drops.filter((d) => d.life > 0 && d.y < WATER_Y + 4);
  for (const r of fx.rings) {
    r.r += r.speed * dt;
    r.life -= dt * 0.9;
  }
  fx.rings = fx.rings.filter((r) => r.life > 0 && r.r < r.max);
  for (const b of fx.bubbles) {
    b.y -= 40 * dt;
    b.wob += dt * 6;
    b.life -= dt;
  }
  fx.bubbles = fx.bubbles.filter((b) => b.life > 0 && b.y > WATER_Y);
  for (const c of fx.crowns) {
    c.age += dt;
    c.life -= dt * 0.9;
  }
  fx.crowns = fx.crowns.filter((c) => c.life > 0);
  for (const m of fx.marks) m.life -= dt;
  fx.marks = fx.marks.filter((m) => m.life > 0);
}

export function drawFxUnder(ctx, fx) {
  ctx.strokeStyle = 'rgba(220,240,255,0.6)';
  ctx.lineWidth = 1;
  for (const b of fx.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(b.wob) * 2, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawFxOver(ctx, fx) {
  for (const r of fx.rings) {
    ctx.strokeStyle = `rgba(235,245,255,${(0.7 * r.life).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(r.x, WATER_Y + 1, r.r, r.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const c of fx.crowns) drawCrown(ctx, c);
  ctx.fillStyle = 'rgba(235,245,255,0.85)';
  for (const d of fx.drops) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A crown of spray: jagged white sheets that shoot up, hang, and fall back, over a patch of foam. */
function drawCrown(ctx, c) {
  const rise = Math.sin(Math.min(1, c.age / 0.85) * Math.PI);
  const fade = Math.min(1, c.life * 1.6);
  const half = c.w / 2;
  const spikes = 11;
  ctx.save();
  const g = ctx.createLinearGradient(0, WATER_Y - c.h, 0, WATER_Y + 2);
  g.addColorStop(0, `rgba(250,253,255,${(0.95 * fade).toFixed(3)})`);
  g.addColorStop(0.6, `rgba(225,240,248,${(0.75 * fade).toFixed(3)})`);
  g.addColorStop(1, `rgba(170,205,220,${(0.3 * fade).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(c.x - half, WATER_Y + 2);
  for (let i = 0; i <= spikes; i += 1) {
    const t = i / spikes;
    const edge = 1 - Math.abs(t * 2 - 1) ** 1.6 * 0.7;
    const jitter = 0.55 + 0.45 * Math.abs(Math.sin(c.seed + i * 2.3));
    const tipX = c.x - half + t * c.w + (t - 0.5) * c.w * 0.35 * rise;
    const tipY = WATER_Y - c.h * rise * edge * jitter;
    const baseX = c.x - half + (t + 0.5 / spikes) * c.w;
    ctx.lineTo(tipX, tipY);
    if (i < spikes) ctx.lineTo(baseX, WATER_Y - c.h * rise * edge * 0.28);
  }
  ctx.lineTo(c.x + half, WATER_Y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(240,248,252,${(0.7 * fade).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(c.x, WATER_Y + 3, half * (1 + (1 - c.life) * 0.6), 6 + c.w * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The bite mark: a bold "!" over the float for as long as the hook window is open. */
export function drawBiteMarks(ctx, fx) {
  for (const m of fx.marks) {
    const pulse = 1 + Math.sin(m.life * 30) * 0.08;
    const y = WATER_Y - 62;
    ctx.save();
    ctx.translate(m.x, y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#fff4dc';
    ctx.strokeStyle = '#7a2a18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 17);
    ctx.lineTo(0, 30);
    ctx.lineTo(6, 17);
    ctx.fill();
    ctx.fillStyle = '#d8402e';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }
}
