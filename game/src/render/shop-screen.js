// The tackle shop between days: rods, lines, lures and upgrades on cards with their numbers and
// prices, and a diagram of your cast so you can see what a new rod or lure does to it.
import { BRASS, CREAM, VIEW_H, VIEW_W } from '../config.js';
import { LINES, LURES, RODS, UPGRADES, castReach, gearById } from '../world/gear.js';
import { shopState } from '../world/shop.js';
import { drawLureShape } from './angler.js';
import { button, coinIcon, panel, roundRect, text } from './ui.js';

function drawShopRoom(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#4a3020');
  g.addColorStop(1, '#2a1a10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW_H);
    ctx.stroke();
  }
  const lamp = ctx.createRadialGradient(VIEW_W / 2, 0, 20, VIEW_W / 2, 0, 700);
  lamp.addColorStop(0, 'rgba(255,200,120,0.25)');
  lamp.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawItemIcon(ctx, item, x, y, time) {
  ctx.save();
  if (RODS.includes(item)) {
    ctx.strokeStyle = item.colour;
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 24);
    ctx.quadraticCurveTo(x, y - 4 + (item.length - 128) * -0.1, x + 28, y - 26);
    ctx.stroke();
    ctx.fillStyle = '#c9ccd2';
    ctx.beginPath();
    ctx.arc(x - 16, y + 18, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (LINES.includes(item)) {
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(x - 22, y - 20, 44, 40);
    ctx.fillStyle = item.colour;
    ctx.fillRect(x - 18, y - 14, 36, 28);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    for (let k = -12; k <= 12; k += 4) {
      ctx.beginPath();
      ctx.moveTo(x - 18, y + k);
      ctx.lineTo(x + 18, y + k + 1);
      ctx.stroke();
    }
  } else if (LURES.includes(item)) {
    ctx.translate(x, y);
    ctx.scale(2.2, 2.2);
    drawLureShape(ctx, item.id, 0, -2, time);
  } else if (item.id === 'cooler') {
    ctx.fillStyle = '#3c7bb0';
    ctx.fillRect(x - 24, y - 14, 48, 32);
    ctx.fillStyle = '#e8eef4';
    ctx.fillRect(x - 26, y - 20, 52, 9);
    ctx.fillRect(x - 6, y - 26, 12, 6);
  } else if (item.id === 'lantern') {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 30);
    glow.addColorStop(0, 'rgba(255,210,120,0.8)');
    glow.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 30, y - 30, 60, 60);
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(x - 10, y - 22, 20, 5);
    ctx.fillRect(x - 10, y + 14, 20, 5);
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(x - 8, y - 17, 16, 31);
  } else if (item.id === 'boat') {
    ctx.fillStyle = '#a04a30';
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 4);
    ctx.lineTo(x + 30, y - 6);
    ctx.quadraticCurveTo(x + 26, y + 14, x + 14, y + 16);
    ctx.lineTo(x - 22, y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 2);
    ctx.lineTo(x - 30, y + 22);
    ctx.stroke();
  }
  ctx.restore();
}

function statLine(item) {
  if (RODS.includes(item)) return `Reach ${item.reach} m · strike window ${item.hookWindow.toFixed(2)} s`;
  if (LINES.includes(item)) return `Holds ${item.strength} kg of pull`;
  if (LURES.includes(item)) {
    const depth = item.depth === 'surface' ? 'surface' : item.depth === 'bottom' ? 'on the bottom' : `${item.depth} m deep`;
    return `Fishes ${depth} · cast ${item.cast >= 0 ? '+' : ''}${item.cast} m`;
  }
  return item.note;
}

function drawItemCard(ctx, ui, season, item, x, y, w, time) {
  const state = shopState(season, item);
  panel(ctx, x, y, w, 80, 'glass', 10);
  if (state === 'equipped' || state === 'owned') {
    roundRect(ctx, x, y, w, 80, 10);
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  drawItemIcon(ctx, item, x + 42, y + 40, time);
  text(ctx, item.name, x + 84, y + 28, { size: 19, weight: 'bold', font: 'serif', color: CREAM, maxWidth: w - 214 });
  text(ctx, statLine(item), x + 84, y + 50, { size: 14, color: BRASS, maxWidth: w - 210 });
  text(ctx, UPGRADES.includes(item) ? '' : item.note, x + 84, y + 70, { size: 13, color: 'rgba(255,244,220,0.7)', maxWidth: w - 210 });
  const bx = x + w - 118;
  const by = y + 22;
  if (state === 'equipped') text(ctx, 'In use', bx + 52, by + 23, { size: 17, weight: 'bold', align: 'center', color: '#bff5b0' });
  else if (state === 'owned') text(ctx, 'Owned', bx + 52, by + 23, { size: 17, weight: 'bold', align: 'center', color: '#bff5b0' });
  else if (state === 'equip') button(ctx, ui, `shop:${item.id}`, 'Use', bx, by, 104, 36, 'plain', 17);
  else button(ctx, ui, `shop:${item.id}`, `${item.price}c`, bx, by, 104, 36, state === 'buy' ? 'brass' : 'off', 17);
}

/** How far each rod casts with your lure: three arcs over the water from the dock. */
function drawCastDiagram(ctx, season, x, y, w, h) {
  panel(ctx, x, y, w, h, 'paper', 12);
  text(ctx, 'Your cast', x + 18, y + 32, { size: 22, weight: 'bold', font: 'serif', color: '#2b1d12' });
  const lure = gearById(season.lure);
  const line = gearById(season.line);
  text(ctx, `with the ${lure.name}`, x + w - 18, y + 32, { size: 15, align: 'right', color: '#6b5134' });
  const waterY = y + h - 54;
  const g = ctx.createLinearGradient(0, waterY, 0, y + h - 12);
  g.addColorStop(0, '#5f9ab8');
  g.addColorStop(1, '#2f5a78');
  ctx.fillStyle = g;
  ctx.fillRect(x + 14, waterY, w - 28, 42);
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x + 14, waterY - 6, 40, 8);
  const scale = (w - 90) / 52;
  const ox = x + 52;
  RODS.forEach((rod, index) => {
    const reach = castReach(rod, lure);
    const ex = ox + reach * scale;
    const mine = season.rod === rod.id;
    const owned = season.owned.includes(rod.id);
    ctx.strokeStyle = mine ? '#c0392b' : owned ? '#6b5134' : 'rgba(107,81,52,0.45)';
    ctx.lineWidth = mine ? 3 : 2;
    ctx.setLineDash(owned ? [] : [5, 5]);
    ctx.beginPath();
    ctx.moveTo(ox, waterY - 8);
    ctx.quadraticCurveTo((ox + ex) / 2, waterY - 70 - index * 26, ex, waterY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(ex, waterY, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${reach} m`, ex, waterY - 10, { size: 14, weight: 'bold', align: 'center', color: mine ? '#c0392b' : '#4a3523' });
    text(ctx, rod.name, (ox + ex) / 2, waterY - 52 - index * 26, { size: 12, align: 'center', color: mine ? '#c0392b' : '#6b5134' });
  });
  text(ctx, `Line: ${line.name}, holds ${line.strength} kg`, x + 18, y + 60, { size: 15, color: '#2b1d12' });
}

export function drawShop(ctx, season, ui, time) {
  drawShopRoom(ctx);
  text(ctx, 'Hollowmere Tackle & Bait', 44, 68, { size: 38, weight: 'bold', font: 'serif', color: CREAM, shadow: true });
  text(ctx, `Morning of Day ${season.day}: kit out before you head down to the water.`, 46, 96, { size: 16, color: 'rgba(255,244,220,0.75)' });
  coinIcon(ctx, VIEW_W - 190, 58, 16);
  text(ctx, `${season.coins}c`, VIEW_W - 166, 68, { size: 32, weight: 'bold', color: BRASS, shadow: true });
  const columns = [
    { title: 'Rods', items: RODS, x: 36, y: 118 },
    { title: 'Lines', items: LINES, x: 446, y: 118 },
    { title: 'Lures', items: LURES, x: 856, y: 118 },
    { title: 'Upgrades', items: UPGRADES, x: 36, y: 412 },
  ];
  for (const column of columns) {
    text(ctx, column.title.toUpperCase(), column.x + 4, column.y + 6, { size: 15, weight: 'bold', color: BRASS });
    column.items.forEach((item, index) => drawItemCard(ctx, ui, season, item, column.x, column.y + 16 + index * 88, 390, time));
  }
  drawCastDiagram(ctx, season, 446, 428, 390, 262);
  text(ctx, 'Rods reach further. Lines hold more pull. Lures pick the depth, and the fish.', 46, VIEW_H - 40, { size: 16, color: 'rgba(255,244,220,0.75)' });
  button(ctx, ui, 'to-map', 'Down to the water  →', VIEW_W - 310, VIEW_H - 74, 274, 48, 'brass', 19);
}
