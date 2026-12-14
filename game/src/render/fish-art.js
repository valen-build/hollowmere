// Paints Hollowmere's fish from each species' look: body shape (deep or slender, snout, flat head),
// tail (fork, square, fan, round, shark, eel), fins (spiny, soft, rear, long, sail), pattern (bars,
// spots, speckles, band, scales, mirror, mottle, plates, lantern pores, moon glow), whiskers, eye
// and gill. A fish is drawn facing +x, centred on the origin, `len` pixels nose to tail.
import { hexToRgb, mixRgb, css, shadeHex } from '../core/color.js';
import { hashNoise } from '../core/rng.js';

/**
 * Draws `species` at (x, y), `len` long, facing right (facing 1) or left (-1), turned by `angle`.
 * opts: phase (tail beat), alpha, silhouette (a dark unknown shape), glow (0..1, for night lights).
 */
export function drawFish(ctx, species, x, y, len, facing = 1, angle = 0, opts = {}) {
  const look = species.look;
  const phase = opts.phase ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing, 1);
  ctx.globalAlpha *= opts.alpha ?? 1;
  if (look.tail === 'eel') drawEel(ctx, species, len, phase, opts);
  else drawBodyFish(ctx, species, len, phase, opts);
  ctx.restore();
}

function finFill(look, silhouette, alpha = 0.85) {
  return silhouette ? 'rgba(10,14,20,0.92)' : shadeHex(look.fin, 1, alpha);
}

/** The body outline of a finned fish as a path (no tail), in the fish's own frame. */
function bodyPath(ctx, look, L, H, bend) {
  const s = look.snout ?? 0;
  const flat = look.head === 'flat';
  const noseX = 0.5 * L;
  const pedX = -0.31 * L;
  const pedH = H * 0.14 + L * 0.012;
  const peakX = (look.body > 0.5 ? 0.03 : 0.1 - s * 1.4) * L;
  const b = bend * H;
  ctx.beginPath();
  ctx.moveTo(noseX, H * 0.05);
  ctx.bezierCurveTo(noseX - (0.05 + s * 1.2) * L, flat ? -H * 0.34 : -H * (0.16 + s), peakX + (0.16 + s) * L, -H * 0.5, peakX, -H * 0.5);
  ctx.bezierCurveTo(peakX - 0.2 * L, -H * 0.5, pedX + 0.12 * L, -pedH * 1.25 + b * 0.5, pedX, -pedH + b);
  ctx.lineTo(pedX, pedH + b);
  ctx.bezierCurveTo(pedX + 0.13 * L, pedH * 1.3 + b * 0.5, peakX - 0.08 * L, H * 0.5, peakX + 0.06 * L, H * 0.5);
  ctx.bezierCurveTo(peakX + (0.24 + s) * L, H * 0.5, noseX - 0.05 * L, H * (flat ? 0.22 : 0.3), noseX, H * 0.05);
  ctx.closePath();
}

function drawTail(ctx, look, L, H, phase, silhouette) {
  const pedX = -0.31 * L;
  const pedH = H * 0.14 + L * 0.012;
  ctx.save();
  ctx.translate(pedX + 2, 0);
  ctx.rotate(Math.sin(phase) * 0.28);
  const span = Math.max(H * 0.5, L * 0.14);
  const back = -0.2 * L;
  ctx.fillStyle = finFill(look, silhouette, 0.95);
  ctx.beginPath();
  ctx.moveTo(2, -pedH);
  if (look.tail === 'fork') {
    ctx.quadraticCurveTo(back * 0.5, -span * 0.7, back, -span * 1.05);
    ctx.quadraticCurveTo(back * 0.75, -span * 0.3, back * 0.62, 0);
    ctx.quadraticCurveTo(back * 0.75, span * 0.3, back, span * 1.05);
    ctx.quadraticCurveTo(back * 0.5, span * 0.7, 2, pedH);
  } else if (look.tail === 'square') {
    ctx.quadraticCurveTo(back * 0.5, -span * 0.6, back * 0.95, -span * 0.95);
    ctx.quadraticCurveTo(back * 0.86, 0, back * 0.95, span * 0.95);
    ctx.quadraticCurveTo(back * 0.5, span * 0.6, 2, pedH);
  } else if (look.tail === 'shark') {
    ctx.quadraticCurveTo(back * 0.6, -span * 0.4, back * 1.25, -span * 1.1);
    ctx.quadraticCurveTo(back * 0.7, -span * 0.1, back * 0.55, span * 0.15);
    ctx.quadraticCurveTo(back * 0.6, span * 0.45, back * 0.62, span * 0.55);
    ctx.quadraticCurveTo(back * 0.3, span * 0.3, 2, pedH);
  } else {
    // fan and round: one rounded paddle.
    const r = look.tail === 'fan' ? 1 : 0.85;
    ctx.bezierCurveTo(back * 0.6, -span * r, back * 1.05, -span * 0.9 * r, back * 1.05, 0);
    ctx.bezierCurveTo(back * 1.05, span * 0.9 * r, back * 0.6, span * r, 2, pedH);
  }
  ctx.closePath();
  ctx.fill();
  if (!silhouette) {
    ctx.strokeStyle = shadeHex(look.fin, 0.55, 0.5);
    ctx.lineWidth = Math.max(0.6, L / 160);
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, (i / 3) * pedH * 0.8);
      ctx.lineTo(back * 0.9, (i / 3) * span * 0.85);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDorsal(ctx, look, L, H, silhouette) {
  const kind = look.dorsal;
  const top = -H * 0.46;
  ctx.fillStyle = finFill(look, silhouette);
  ctx.beginPath();
  if (kind === 'spiny') {
    const x0 = 0.2 * L;
    const x1 = -0.24 * L;
    ctx.moveTo(x0, top + H * 0.06);
    const spikes = 7;
    for (let i = 0; i <= spikes; i += 1) {
      const x = x0 + (x1 - x0) * (i / spikes);
      const h = i < 5 ? H * (0.32 - i * 0.025) : H * 0.22;
      ctx.lineTo(x - L * 0.012, top - h);
      ctx.lineTo(x - L * 0.03, top - h * 0.55);
    }
    ctx.lineTo(x1, top + H * 0.2);
  } else if (kind === 'rear') {
    ctx.moveTo(-0.13 * L, top + H * 0.25);
    ctx.quadraticCurveTo(-0.2 * L, top - H * 0.55, -0.3 * L, top + H * 0.05);
    ctx.lineTo(-0.29 * L, top + H * 0.45);
  } else if (kind === 'long') {
    ctx.moveTo(0.12 * L, top + H * 0.05);
    ctx.quadraticCurveTo(0.06 * L, top - H * 0.38, -0.02 * L, top - H * 0.22);
    ctx.lineTo(-0.25 * L, top + H * 0.12);
    ctx.lineTo(-0.2 * L, top + H * 0.32);
  } else if (kind === 'sail') {
    ctx.moveTo(0.16 * L, top + H * 0.05);
    ctx.quadraticCurveTo(0.02 * L, top - H * 0.95, -0.2 * L, top - H * 0.35);
    ctx.lineTo(-0.22 * L, top + H * 0.3);
  } else if (kind === 'small') {
    ctx.moveTo(0.14 * L, top + H * 0.1);
    ctx.quadraticCurveTo(0.08 * L, top - H * 0.45, 0.02 * L, top + H * 0.1);
  } else {
    ctx.moveTo(0.14 * L, top + H * 0.05);
    ctx.quadraticCurveTo(0.04 * L, top - H * 0.6, -0.1 * L, top - H * 0.2);
    ctx.lineTo(-0.14 * L, top + H * 0.2);
  }
  ctx.closePath();
  ctx.fill();
}

function drawLowerFins(ctx, look, L, H, phase, silhouette) {
  ctx.fillStyle = finFill(look, silhouette, 0.8);
  // Anal fin.
  ctx.beginPath();
  ctx.moveTo(-0.1 * L, H * 0.42);
  ctx.quadraticCurveTo(-0.17 * L, H * 0.78, -0.25 * L, H * 0.26);
  ctx.closePath();
  ctx.fill();
  // Pelvic fin.
  ctx.beginPath();
  ctx.moveTo(0.14 * L, H * 0.46);
  ctx.quadraticCurveTo(0.08 * L, H * 0.85, 0.03 * L, H * 0.48);
  ctx.closePath();
  ctx.fill();
  // Pectoral fin, beating.
  ctx.save();
  ctx.translate(0.25 * L, H * 0.12);
  ctx.rotate(0.55 + Math.sin(phase * 1.3) * 0.25);
  ctx.beginPath();
  ctx.ellipse(-L * 0.05, 0, L * 0.07, H * 0.11, 0, 0, Math.PI * 2);
  ctx.fillStyle = silhouette ? 'rgba(10,14,20,0.92)' : shadeHex(look.fin, 1.15, 0.75);
  ctx.fill();
  ctx.restore();
}

function drawPattern(ctx, species, L, H) {
  const look = species.look;
  const seed = species.id.length * 97 + species.id.charCodeAt(0);
  const dark = shadeHex(look.accent ?? look.back, 0.75, 0.55);
  switch (look.pattern) {
    case 'bars':
      ctx.fillStyle = shadeHex(look.accent ?? look.back, 0.8, 0.42);
      for (let i = 0; i < 6; i += 1) {
        const x = 0.2 * L - i * 0.085 * L;
        ctx.beginPath();
        ctx.moveTo(x, -H * 0.55);
        ctx.quadraticCurveTo(x - L * 0.03, 0, x - L * 0.01, H * 0.25);
        ctx.lineTo(x - L * 0.045, H * 0.22);
        ctx.quadraticCurveTo(x - L * 0.06, 0, x - L * 0.035, -H * 0.55);
        ctx.fill();
      }
      break;
    case 'spots':
      ctx.fillStyle = shadeHex(look.accent, 1, 0.8);
      for (let i = 0; i < 34; i += 1) {
        const u = hashNoise(seed + i * 3);
        const v = hashNoise(seed + i * 3 + 1);
        ctx.beginPath();
        ctx.ellipse(0.32 * L - u * 0.62 * L, -H * 0.32 + v * H * 0.6, L * 0.018, H * 0.07, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'speckles':
      ctx.fillStyle = shadeHex(look.accent, 1, 0.75);
      ctx.fillRect(-0.32 * L, -H * 0.02, 0.62 * L, H * 0.13);
      ctx.fillStyle = 'rgba(30,26,18,0.7)';
      for (let i = 0; i < 46; i += 1) {
        const u = hashNoise(seed + i * 5);
        const v = hashNoise(seed + i * 5 + 2);
        ctx.beginPath();
        ctx.arc(0.36 * L - u * 0.7 * L, -H * 0.42 + v * H * 0.5, Math.max(0.8, L * 0.008), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'band':
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(0.42 * L, -H * 0.04);
      for (let i = 0; i <= 10; i += 1) ctx.lineTo(0.42 * L - i * 0.073 * L, -H * 0.1 + (hashNoise(seed + i) - 0.5) * H * 0.16);
      for (let i = 10; i >= 0; i -= 1) ctx.lineTo(0.42 * L - i * 0.073 * L, H * 0.08 + (hashNoise(seed + i + 40) - 0.5) * H * 0.16);
      ctx.closePath();
      ctx.fill();
      break;
    case 'scales':
    case 'mirror': {
      ctx.strokeStyle = shadeHex(look.back, 0.6, look.pattern === 'mirror' ? 0.25 : 0.32);
      ctx.lineWidth = Math.max(0.5, L / 220);
      const step = Math.max(4, L * 0.045);
      for (let row = -4; row <= 4; row += 1) {
        for (let col = 0; col < 16; col += 1) {
          const sx = 0.24 * L - col * step + (row % 2) * step * 0.5;
          const sy = row * step * 0.7;
          ctx.beginPath();
          ctx.arc(sx, sy, step * 0.62, -1.2, 1.2);
          ctx.stroke();
        }
      }
      if (look.pattern === 'mirror') {
        for (let i = 0; i < 9; i += 1) {
          const u = hashNoise(seed + i * 7);
          const sx = 0.2 * L - i * 0.055 * L;
          const sy = (i % 3 === 0 ? -H * 0.32 : -H * 0.02) + (u - 0.5) * H * 0.08;
          const r = L * (0.028 + u * 0.022);
          ctx.fillStyle = 'rgba(255,226,160,0.55)';
          ctx.beginPath();
          ctx.ellipse(sx, sy, r, r * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(90,60,20,0.5)';
          ctx.stroke();
        }
      }
      break;
    }
    case 'mottle':
      ctx.fillStyle = shadeHex(look.back, 0.7, 0.45);
      for (let i = 0; i < 26; i += 1) {
        const u = hashNoise(seed + i * 11);
        const v = hashNoise(seed + i * 11 + 4);
        ctx.beginPath();
        ctx.ellipse(0.38 * L - u * 0.72 * L, -H * 0.38 + v * H * 0.55, L * (0.02 + v * 0.025), H * 0.08, u * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'plates':
      ctx.fillStyle = 'rgba(240,244,244,0.75)';
      ctx.strokeStyle = 'rgba(60,66,70,0.6)';
      ctx.lineWidth = Math.max(0.6, L / 200);
      for (const [rowY, count, size] of [[-H * 0.42, 12, 0.026], [-H * 0.02, 16, 0.019], [H * 0.3, 14, 0.016]]) {
        for (let i = 0; i < count; i += 1) {
          const sx = 0.3 * L - i * (0.6 / count) * L;
          const r = L * size;
          ctx.beginPath();
          ctx.moveTo(sx + r, rowY);
          ctx.lineTo(sx, rowY - r * 0.8);
          ctx.lineTo(sx - r, rowY);
          ctx.lineTo(sx, rowY + r * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      break;
    case 'glow': {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.5);
      g.addColorStop(0, 'rgba(220,240,255,0.55)');
      g.addColorStop(1, 'rgba(140,190,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-L * 0.5, -H, L, H * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 20; i += 1) {
        const u = hashNoise(seed + i * 13);
        const v = hashNoise(seed + i * 13 + 6);
        ctx.beginPath();
        ctx.arc(0.3 * L - u * 0.58 * L, -H * 0.3 + v * H * 0.6, Math.max(0.8, L * 0.008), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    default:
      break;
  }
}

function drawHead(ctx, species, L, H, silhouette) {
  const look = species.look;
  const s = look.snout ?? 0;
  const eyeX = (0.37 - s * 0.6) * L;
  const eyeY = -H * (look.head === 'flat' ? 0.05 : 0.1);
  const eyeR = Math.max(1.8, Math.min(H * 0.12, L * 0.035));
  if (silhouette) {
    ctx.fillStyle = 'rgba(180,200,220,0.35)';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, eyeR * 0.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Gill cover.
  ctx.strokeStyle = shadeHex(look.back, 0.5, 0.55);
  ctx.lineWidth = Math.max(0.8, L / 140);
  ctx.beginPath();
  ctx.moveTo((0.27 - s * 0.6) * L, -H * 0.34);
  ctx.quadraticCurveTo((0.21 - s * 0.6) * L, H * 0.02, (0.27 - s * 0.6) * L, H * 0.36);
  ctx.stroke();
  if (look.cheek) {
    ctx.fillStyle = look.cheek;
    ctx.beginPath();
    ctx.ellipse((0.25 - s) * L, -H * 0.06, L * 0.035, H * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mouth.
  ctx.strokeStyle = shadeHex(look.back, 0.4, 0.8);
  ctx.beginPath();
  ctx.moveTo(0.5 * L, H * 0.06);
  ctx.lineTo((look.mouth === 'big' ? 0.33 : look.head === 'flat' ? 0.36 : 0.43 - s * 0.4) * L, H * (look.head === 'flat' ? 0.1 : 0.12));
  ctx.stroke();
  // Eye.
  ctx.fillStyle = look.pattern === 'glow' ? '#e6f2ff' : '#f6e6a8';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0c0d10';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.12, eyeY, eyeR * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.35, eyeY - eyeR * 0.35, eyeR * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // Whiskers.
  if (look.barbels) {
    const long = look.barbels === 'long';
    ctx.strokeStyle = shadeHex(look.back, 0.6, 0.9);
    ctx.lineWidth = Math.max(0.8, L / (long ? 120 : 180));
    for (const [dy, reach, droop] of long ? [[-0.02, 0.26, -0.3], [0.08, 0.2, 0.4], [0.12, 0.16, 0.6]] : [[0.1, 0.06, 0.3]]) {
      ctx.beginPath();
      ctx.moveTo(0.47 * L, H * dy);
      ctx.quadraticCurveTo((0.5 + reach * 0.6) * L, H * (dy + droop * 0.4), (0.5 + reach) * L * 0.95, H * (dy + droop));
      ctx.stroke();
    }
  }
}

function drawBodyFish(ctx, species, L, phase, opts) {
  const look = species.look;
  const H = L * look.body;
  const silhouette = opts.silhouette === true;
  const bend = Math.sin(phase) * 0.06;
  if (opts.glow > 0 && look.glow) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.75);
    g.addColorStop(0, css(hexToRgb(look.glow), 0.35 * opts.glow));
    g.addColorStop(1, css(hexToRgb(look.glow), 0));
    ctx.fillStyle = g;
    ctx.fillRect(-L, -L * 0.75, L * 2, L * 1.5);
  }
  drawTail(ctx, look, L, H, phase, silhouette);
  drawDorsal(ctx, look, L, H, silhouette);
  drawLowerFins(ctx, look, L, H, phase, silhouette);
  bodyPath(ctx, look, L, H, bend);
  if (silhouette) {
    ctx.fillStyle = 'rgba(10,14,20,0.92)';
    ctx.fill();
  } else {
    const back = hexToRgb(look.back);
    const side = hexToRgb(look.side);
    const belly = hexToRgb(look.belly);
    const g = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.5);
    g.addColorStop(0, css(back));
    g.addColorStop(0.42, css(mixRgb(back, side, 0.85)));
    g.addColorStop(0.62, css(side));
    g.addColorStop(1, css(belly));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawPattern(ctx, species, L, H);
    const shine = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.1);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.55, 'rgba(255,255,255,0.16)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(-L * 0.5, -H * 0.5, L, H * 0.6);
    ctx.restore();
    bodyPath(ctx, look, L, H, bend);
    ctx.strokeStyle = shadeHex(look.back, 0.45, 0.7);
    ctx.lineWidth = Math.max(0.8, L / 110);
    ctx.stroke();
  }
  drawHead(ctx, species, L, H, silhouette);
}

/** The eel: one long ribbon that ripples along its length, with a fin fringe and glowing pores. */
function drawEel(ctx, species, L, phase, opts) {
  const look = species.look;
  const silhouette = opts.silhouette === true;
  const H = L * look.body;
  const N = 22;
  const top = [];
  const bottom = [];
  for (let i = 0; i <= N; i += 1) {
    const u = i / N;
    const x = 0.5 * L - u * L;
    const wave = Math.sin(phase - u * 7) * H * 0.9 * u;
    const half = H * 0.5 * (u < 0.1 ? 0.55 + u * 4.5 : 1 - Math.pow((u - 0.1) / 0.9, 1.6) * 0.92);
    top.push([x, wave - half]);
    bottom.push([x, wave + half]);
  }
  if (opts.glow > 0 && look.glow) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.6);
    g.addColorStop(0, css(hexToRgb(look.glow), 0.3 * opts.glow));
    g.addColorStop(1, css(hexToRgb(look.glow), 0));
    ctx.fillStyle = g;
    ctx.fillRect(-L, -L * 0.6, L * 2, L * 1.2);
  }
  // Fin fringe.
  ctx.fillStyle = finFill(look, silhouette, 0.7);
  ctx.beginPath();
  ctx.moveTo(top[6][0], top[6][1]);
  for (let i = 6; i <= N; i += 1) ctx.lineTo(top[i][0], top[i][1] - H * 0.35 * (1 - i / N));
  for (let i = N; i >= 9; i -= 1) ctx.lineTo(bottom[i][0], bottom[i][1] + H * 0.3 * (1 - i / N));
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1]);
  for (const [x, y] of top) ctx.lineTo(x, y);
  for (let i = N; i >= 0; i -= 1) ctx.lineTo(bottom[i][0], bottom[i][1]);
  ctx.closePath();
  if (silhouette) {
    ctx.fillStyle = 'rgba(10,14,20,0.92)';
    ctx.fill();
    return;
  }
  const g = ctx.createLinearGradient(0, -H * 0.5, 0, H * 0.5);
  g.addColorStop(0, look.back);
  g.addColorStop(0.55, look.side);
  g.addColorStop(1, look.belly);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = shadeHex(look.back, 0.5, 0.8);
  ctx.lineWidth = Math.max(0.8, L / 160);
  ctx.stroke();
  // Glowing pores along the flank.
  ctx.fillStyle = look.glow;
  for (let i = 2; i < N - 2; i += 1) {
    const x = (top[i][0] + bottom[i][0]) / 2;
    const y = (top[i][1] + bottom[i][1]) / 2;
    ctx.beginPath();
    ctx.arc(x, y - H * 0.08, Math.max(0.9, H * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye and mouth.
  ctx.fillStyle = '#f2e7b0';
  ctx.beginPath();
  ctx.arc(0.43 * L, top[1][1] + H * 0.32, Math.max(1.4, H * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0c0d10';
  ctx.beginPath();
  ctx.arc(0.435 * L, top[1][1] + H * 0.32, Math.max(0.9, H * 0.1), 0, Math.PI * 2);
  ctx.fill();
}
