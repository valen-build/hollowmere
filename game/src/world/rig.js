// The angler's rig as geometry both the rules and the painter use: where the angler stands, the
// angle the rod is held at in each moment of play, how far it bends under load, and its tip.
import { DOCK_TOP_Y, WATER_Y } from '../config.js';
import { clamp } from '../core/mathx.js';

/** Where the angler's feet are: on the dock, or standing in the rowboat. */
export function anglerFeet(spot) {
  return spot.platform === 'boat' ? { x: 178, y: WATER_Y - 12 } : { x: 168, y: DOCK_TOP_Y };
}

/**
 * The rod for this moment: its butt (the hands), its straight tip, its bent tip and the curve's
 * control point. `toward` is the point the line pulls at; `load` (0..1.4) bends the rod toward it.
 */
export function rodGeometry(scene) {
  const feet = anglerFeet(scene.spot);
  const hands = { x: feet.x + 18, y: feet.y - 60 };
  const length = scene.gear.rod.length;
  let angle = -1.02;
  let load = 0;
  const mode = scene.mode;
  if (mode === 'charging') angle = -1.05 - scene.cast.power * 0.95;
  else if (mode === 'flying') angle = -1.9 + Math.min(1, scene.cast.t / 0.18) * 1.35;
  else if (mode === 'waiting' || mode === 'retrieving') {
    angle = mode === 'retrieving' ? -0.5 : -0.62;
    load = scene.lure.pull;
  } else if (mode === 'fight' && scene.fight) {
    load = clamp(scene.fight.ratio, 0, 1.4);
    angle = -0.95 + load * 0.28;
  }
  const straight = { x: hands.x + Math.cos(angle) * length, y: hands.y + Math.sin(angle) * length };
  const toward = lineTarget(scene) ?? straight;
  const dx = toward.x - straight.x;
  const dy = toward.y - straight.y;
  const dist = Math.hypot(dx, dy) || 1;
  const bend = load * length * 0.3;
  const tip = { x: straight.x + (dx / dist) * bend, y: straight.y + (dy / dist) * bend + load * length * 0.12 };
  const control = { x: hands.x + (straight.x - hands.x) * 0.62, y: hands.y + (straight.y - hands.y) * 0.62 };
  return { hands, straight, tip, control, angle, length, load };
}

/** The point the line runs to from the rod tip: the lure in flight or in the water, or the hooked fish's mouth. */
export function lineTarget(scene) {
  if (scene.mode === 'fight' && scene.fight) return scene.fight.mouth;
  if (scene.mode === 'flying' || scene.mode === 'waiting' || scene.mode === 'retrieving') return scene.lure.top;
  return null;
}
