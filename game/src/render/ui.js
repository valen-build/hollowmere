// Drawing helpers every screen shares: rounded panels in three finishes (night glass, parchment,
// planed wood), text with a soft shadow, bars, clickable buttons, and small icons for the HUD.
import { BRASS, CREAM, FONT_SANS, FONT_SERIF, GLASS, INK, PAPER, PAPER_EDGE } from '../config.js';

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** A panel: 'glass' (the HUD's dark glass with brass trim), 'paper' (parchment) or 'wood'. */
export function panel(ctx, x, y, w, h, finish = 'glass', radius = 12) {
  ctx.save();
  if (finish === 'paper') {
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    roundRect(ctx, x, y, w, h, radius);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#f7ebcb');
    g.addColorStop(1, PAPER);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = PAPER_EDGE;
    ctx.lineWidth = 2;
    ctx.stroke();
    roundRect(ctx, x + 6, y + 6, w - 12, h - 12, Math.max(2, radius - 5));
    ctx.strokeStyle = 'rgba(150,110,60,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (finish === 'wood') {
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, x, y, w, h, radius);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#7a5233');
    g.addColorStop(1, '#5a3a22');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#2e1d10';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    roundRect(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.strokeStyle = 'rgba(40,24,12,0.22)';
    ctx.lineWidth = 1;
    for (let gy = y + 9; gy < y + h; gy += 11) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.bezierCurveTo(x + w * 0.3, gy + 3, x + w * 0.6, gy - 3, x + w, gy + 1);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    roundRect(ctx, x, y, w, h, radius);
    ctx.fillStyle = GLASS;
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,194,122,0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** Text with optional shadow. opts: size, color, align, baseline, font ('serif'|'sans'), weight, shadow, maxWidth. */
export function text(ctx, str, x, y, opts = {}) {
  const size = opts.size ?? 18;
  ctx.save();
  ctx.font = `${opts.style === 'italic' ? 'italic ' : ''}${opts.weight ?? 'normal'} ${size}px ${opts.font === 'serif' ? FONT_SERIF : FONT_SANS}`;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.shadow !== false && opts.shadow !== undefined) {
    ctx.shadowColor = typeof opts.shadow === 'string' ? opts.shadow : 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
  }
  ctx.fillStyle = opts.color ?? CREAM;
  if (opts.maxWidth) ctx.fillText(str, x, y, opts.maxWidth);
  else ctx.fillText(str, x, y);
  ctx.restore();
}

export function measure(ctx, str, size, font = 'sans', weight = 'normal') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font === 'serif' ? FONT_SERIF : FONT_SANS}`;
  const width = ctx.measureText(str).width;
  ctx.restore();
  return width;
}

/** A horizontal bar filled to `frac` (0..1). */
export function bar(ctx, x, y, w, h, frac, color, back = 'rgba(255,255,255,0.12)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  if (f > 0) {
    roundRect(ctx, x, y, Math.max(h, w * f), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/**
 * A clickable button: drawn here and registered in `ui.buttons` for this frame's clicks.
 * style: 'brass' (primary), 'plain', 'ink' (on parchment) or 'off'.
 */
export function button(ctx, ui, id, label, x, y, w, h, style = 'brass', size = 18) {
  const hot = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h && style !== 'off';
  ui.buttons.push({ id, x, y, w, h, enabled: style !== 'off' });
  ctx.save();
  roundRect(ctx, x, y, w, h, 9);
  if (style === 'brass') {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, hot ? '#ffe2a2' : '#f2cf86');
    g.addColorStop(1, hot ? '#d9a650' : '#c79443');
    ctx.fillStyle = g;
  } else if (style === 'ink') ctx.fillStyle = hot ? '#4a3523' : '#3a2818';
  else if (style === 'off') ctx.fillStyle = 'rgba(120,110,100,0.35)';
  else ctx.fillStyle = hot ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)';
  ctx.fill();
  ctx.strokeStyle = style === 'brass' ? '#7a5424' : 'rgba(232,194,122,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, align: 'center', baseline: 'middle', weight: 'bold', color: style === 'brass' ? INK : style === 'off' ? 'rgba(60,50,40,0.7)' : CREAM });
}

/** A coin: brass disc with a fish stamped on it. */
export function coinIcon(ctx, x, y, r) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#fff0b8');
  g.addColorStop(1, '#c7902f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5418';
  ctx.lineWidth = Math.max(1, r / 6);
  ctx.stroke();
  ctx.fillStyle = '#8a5f1c';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.08, y, r * 0.42, r * 0.22, 0, 0, Math.PI * 2);
  ctx.moveTo(x - r * 0.3, y);
  ctx.lineTo(x - r * 0.58, y - r * 0.22);
  ctx.lineTo(x - r * 0.58, y + r * 0.22);
  ctx.fill();
  ctx.restore();
}

/** Weather and time icons for the HUD. kind: 'sun', 'moon', 'cloud', 'rain', 'mist'. */
export function weatherIcon(ctx, kind, x, y, r) {
  ctx.save();
  if (kind === 'sun') {
    ctx.fillStyle = '#ffd36a';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd36a';
    ctx.lineWidth = Math.max(1.5, r / 7);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      ctx.stroke();
    }
  } else if (kind === 'moon') {
    ctx.fillStyle = '#e8eefc';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x + r * 0.35, y - r * 0.2, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = kind === 'rain' ? '#aeb8c6' : '#d8dee6';
    ctx.beginPath();
    ctx.arc(x - r * 0.35, y + r * 0.05, r * 0.42, 0, Math.PI * 2);
    ctx.arc(x + r * 0.05, y - r * 0.2, r * 0.52, 0, Math.PI * 2);
    ctx.arc(x + r * 0.45, y + r * 0.08, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - r * 0.75, y + r * 0.05, r * 1.55, r * 0.4);
    if (kind === 'rain') {
      ctx.strokeStyle = '#7fb6ff';
      ctx.lineWidth = Math.max(1.2, r / 8);
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - r * 0.45 + i * r * 0.42, y + r * 0.6);
        ctx.lineTo(x - r * 0.6 + i * r * 0.42, y + r * 0.95);
        ctx.stroke();
      }
    }
    if (kind === 'mist') {
      ctx.strokeStyle = '#e6ebf0';
      ctx.lineWidth = Math.max(1.5, r / 7);
      for (let i = 0; i < 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x - r * 0.8, y + r * 0.7 + i * r * 0.28);
        ctx.lineTo(x + r * 0.8, y + r * 0.7 + i * r * 0.28);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** Wraps `str` to lines no wider than `width` at `size`. */
export function wrapLines(ctx, str, width, size, font = 'sans') {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (measure(ctx, next, size, font) > width && line !== '') {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line !== '') lines.push(line);
  return lines;
}

export { BRASS, INK, PAPER };
