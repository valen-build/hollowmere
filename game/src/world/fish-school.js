// The fish under the surface: who swims at this spot at this hour, how they cruise, and how one of
// them notices the lure, comes to look, nibbles, and bites. A bite stays open for the rod's hook
// window; strike too early and the fish spooks, too late and it steals the bait.
import { DOCK_END_X, VIEW_W, depthToY, metresToX, xToMetres } from '../config.js';
import { approach, clamp } from '../core/mathx.js';
import { phaseOf } from './clock.js';
import { SPECIES, fishDrawLength, rollWeight } from './species.js';
import { bedDepthAt, speciesActivity } from './spots.js';

let nextFishId = 1;

/** The species table for spawning at the scene's spot and hour. */
function spawnTable(scene) {
  const rows = [];
  for (const species of SPECIES) {
    const keen = speciesActivity(species, scene.spot, scene.clock.minutes, scene.weather);
    if (keen > 0.03) rows.push([species, keen]);
  }
  return rows;
}

/** How many fish the water holds now: busier at the good hours and in rain. */
export function schoolSize(scene) {
  const total = spawnTable(scene).reduce((sum, [, keen]) => sum + keen, 0);
  return clamp(Math.round(2 + total * 0.32), 3, 7);
}

/** A new fish of the spot, swimming in from an edge or placed in the water already. */
export function spawnFish(scene, fromEdge, forcedSpecies = null) {
  const rng = scene.rng;
  const table = spawnTable(scene);
  if (table.length === 0) return null;
  const species = forcedSpecies ?? rng.weighted(table);
  const weight = rollWeight(species, rng);
  const dir = fromEdge ? -1 : rng.chance(0.5) ? 1 : -1;
  const x = fromEdge ? VIEW_W + 60 : rng.range(DOCK_END_X + 80, VIEW_W - 60);
  const fish = {
    id: nextFishId++,
    species,
    weight,
    len: fishDrawLength(species, weight),
    x,
    depth: 1,
    dir,
    speed: rng.range(22, 42) * (species.look.tail === 'eel' ? 0.7 : 1),
    state: 'cruise',
    timer: rng.range(2, 6),
    phase: rng.range(0, 6.28),
    targetDepth: 1,
    nibblesLeft: 0,
    wary: false,
  };
  pickCruiseDepth(scene, fish);
  fish.depth = fish.targetDepth;
  return fish;
}

function pickCruiseDepth(scene, fish) {
  const bed = bedDepthAt(scene.spot, Math.max(0, xToMetres(fish.x)));
  const [low, high] = fish.species.depth;
  const top = Math.min(low, bed - 0.4);
  const bottom = Math.min(high, bed - 0.25);
  fish.targetDepth = fish.species.bottom ? bottom - scene.rng.range(0, 0.6) : scene.rng.range(Math.max(0.3, top), Math.max(0.35, bottom));
}

export function createSchool(scene) {
  const fish = [];
  const count = schoolSize(scene);
  for (let index = 0; index < count; index += 1) {
    const one = spawnFish(scene, false);
    if (one) fish.push(one);
  }
  return fish;
}

/** Where a fish's mouth is: the front end of its body. */
export function mouthOf(fish) {
  return { x: fish.x + fish.dir * fish.len * 0.5, y: depthToY(fish.depth) + fish.len * 0.03 };
}

/** How keen a cruising fish is on the lure now, per second. */
function interestRate(scene, fish) {
  const lure = scene.gear.lure;
  const species = fish.species;
  let rate = 0.34 * (species.lures[lure.id] ?? 0) * (species.hours[phaseOf(scene.clock.minutes)] ?? 0) * scene.weather.bite;
  if (species.fight.shy) rate *= 1 - scene.gear.line.visibility * 0.75;
  if (lure.id === 'glow') rate *= scene.sky.light < 0.4 ? 1.5 : 0.55;
  if (scene.lure.twitchT > 0) rate *= 2.2;
  return rate;
}

/** How long the float stays down on a bite: the rod's hook window; a pike hangs on to the lure a little longer. */
function biteWindow(scene, fish) {
  return scene.gear.rod.hookWindow * (fish.species.id === 'pike' ? 1.15 : 1);
}

function lurePoint(scene) {
  return { x: metresToX(scene.lure.m), depth: scene.lure.depth };
}

/** Advances every fish; returns nothing, but pushes 'nibble', 'bite', 'stolen' and 'spook' events. */
export function stepSchool(scene, dt) {
  const rng = scene.rng;
  const lure = scene.lure;
  const fishing = scene.mode === 'waiting' && lure.settled && lure.baited;
  for (const fish of scene.fish) {
    fish.phase += dt * (fish.state === 'flee' ? 16 : fish.state === 'curious' ? 9 : 5);
    fish.timer -= dt;
    if (fish.state === 'cruise') {
      fish.x += fish.dir * fish.speed * dt;
      fish.depth = approach(fish.depth, fish.targetDepth, 0.35, dt);
      if (fish.timer <= 0) {
        fish.timer = rng.range(2.5, 7);
        if (rng.chance(0.4)) fish.dir = -fish.dir;
        pickCruiseDepth(scene, fish);
      }
      if (fish.x < DOCK_END_X + 40 && fish.dir < 0) fish.dir = 1;
      if (fishing && scene.engaged === null) {
        const at = lurePoint(scene);
        if (Math.abs(fish.x - at.x) < 270 && Math.abs(fish.depth - at.depth) < 2.1 && rng.chance(interestRate(scene, fish) * dt)) {
          scene.engaged = fish;
          fish.state = 'curious';
          const [low, high] = fish.species.fight.nibbles;
          fish.nibblesLeft = rng.int(low, high);
          fish.wary = rng.chance(0.15);
        }
      }
    } else if (fish.state === 'curious') {
      const at = lurePoint(scene);
      const wantX = at.x - fish.dir * fish.len * 0.5;
      fish.dir = at.x >= fish.x ? 1 : -1;
      fish.x = approach(fish.x, at.x - fish.dir * fish.len * 0.5, 62, dt);
      fish.depth = approach(fish.depth, at.depth, 0.9, dt);
      if (Math.abs(fish.x - wantX) < 3 && Math.abs(fish.depth - at.depth) < 0.12) {
        if (fish.wary) {
          fish.state = 'cruise';
          fish.dir = -fish.dir;
          fish.timer = rng.range(3, 6);
          scene.engaged = null;
        } else if (fish.nibblesLeft > 0) {
          fish.state = 'nibble';
          fish.timer = 0.28;
          fish.nibblesLeft -= 1;
          scene.events.push({ type: 'nibble' });
        } else {
          fish.state = 'bite';
          fish.timer = biteWindow(scene, fish);
          scene.events.push({ type: 'bite' });
        }
      }
    } else if (fish.state === 'nibble') {
      if (fish.timer <= 0) {
        fish.state = 'hover';
        fish.timer = rng.range(0.5, 1.25);
      }
    } else if (fish.state === 'hover') {
      if (fish.timer <= 0) {
        if (fish.nibblesLeft > 0) {
          fish.state = 'nibble';
          fish.timer = 0.28;
          fish.nibblesLeft -= 1;
          scene.events.push({ type: 'nibble' });
        } else {
          fish.state = 'bite';
          fish.timer = biteWindow(scene, fish);
          scene.events.push({ type: 'bite' });
        }
      }
    } else if (fish.state === 'bite') {
      if (fish.timer <= 0) {
        scene.events.push({ type: 'stolen', speciesId: fish.species.id });
        scareFish(scene, fish);
      }
    } else if (fish.state === 'flee') {
      fish.x += fish.dir * 190 * dt;
      fish.depth = approach(fish.depth, fish.targetDepth, 1.2, dt);
      if (fish.timer <= 0) {
        fish.state = 'cruise';
        fish.timer = rng.range(3, 6);
      }
    }
    const bed = bedDepthAt(scene.spot, Math.max(0, xToMetres(fish.x)));
    fish.depth = clamp(fish.depth, 0.15, bed - 0.15);
  }
  // Fish that swam off the right edge leave; new ones come in to keep the water stocked.
  scene.fish = scene.fish.filter((fish) => fish.x < VIEW_W + 120 || fish === scene.engaged);
  scene.restockT -= dt;
  if (scene.restockT <= 0) {
    scene.restockT = rng.range(2, 5);
    if (scene.fish.length < schoolSize(scene)) {
      const one = spawnFish(scene, true);
      if (one) scene.fish.push(one);
    }
  }
}

/** Sends a fish darting away (and frees the lure for another). */
export function scareFish(scene, fish) {
  // A spooked fish bolts for open water, away from the bank.
  fish.state = 'flee';
  fish.dir = 1;
  fish.timer = 2.2;
  fish.targetDepth = Math.min(fish.depth + 0.8, fish.species.depth[1]);
  if (scene.engaged === fish) scene.engaged = null;
}

/** Scares every fish within `radius` pixels of x: what a strike at nothing, or a splash, does nearby. */
export function scareNear(scene, x, radius) {
  for (const fish of scene.fish) {
    if (fish.state !== 'flee' && Math.abs(fish.x - x) < radius && fish !== scene.engaged) {
      fish.state = 'flee';
      fish.dir = fish.x >= x ? 1 : -1;
      fish.timer = 1.4;
    }
  }
}
