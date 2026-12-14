// The title: the lake at dusk behind the name, the season to continue or begin, and how to play.
import { BRASS, CREAM, VIEW_W } from '../config.js';
import { button, panel, text } from './ui.js';

export function drawTitle(ctx, ui, saved, time) {
  const glow = 0.6 + Math.sin(time * 1.5) * 0.15;
  text(ctx, 'HOLLOWMERE', VIEW_W / 2, 176, { size: 92, weight: 'bold', font: 'serif', align: 'center', color: CREAM, shadow: `rgba(255,170,80,${glow.toFixed(2)})` });
  text(ctx, 'a lakeside fishing almanac', VIEW_W / 2, 220, { size: 26, font: 'serif', align: 'center', color: BRASS, shadow: true });
  const bx = VIEW_W / 2 - 160;
  if (saved) {
    button(ctx, ui, 'continue', `Continue · Day ${saved.day}`, bx, 262, 320, 52, 'brass', 22);
    button(ctx, ui, 'new', 'New season', bx, 326, 320, 44, 'plain', 18);
  } else button(ctx, ui, 'new', 'Begin the season', bx, 270, 320, 56, 'brass', 22);
  panel(ctx, 40, 610, 560, 150, 'glass', 12);
  const lines = [
    ['Hold & release', 'charge a cast, let it fly'],
    ['Tap', 'strike when the float plunges (not on a nibble)'],
    ['Hold / let go', 'reel in / give line when it runs or leaps'],
    ['1-5 · M · J · E', 'lures · lake map · almanac · end the day'],
  ];
  lines.forEach(([key, what], index) => {
    text(ctx, key, 60, 646 + index * 30, { size: 17, weight: 'bold', color: BRASS });
    text(ctx, what, 230, 646 + index * 30, { size: 17, color: CREAM });
  });
}
