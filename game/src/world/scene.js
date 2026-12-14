// One fishing session at a spot: the moment-to-moment rules. The angler charges a cast (hold),
// lets it fly (release), waits while the lure settles, strikes (tap) when the float goes under,
// fights the fish (hold to reel, let go to give line) and lands it into the creel and the day's log.
// Holding while waiting reels the lure back in. The scene only changes state and pushes events;
// the painter and the sound read them.
import { STEP, WATER_Y, depthToY, fitDepthTo, metresToX } from '../config.js';
import { approach, clamp } from '../core/mathx.js';
import { createRandom, seedFrom } from '../core/rng.js';
import { recordCast, recordCatch, recordLoss } from './catch-log.js';
import { advanceClock, createClock, skyAt } from './clock.js';
import { createFight, stepFight } from './fight.js';
import { createSchool, scareFish, scareNear, stepSchool } from './fish-school.js';
import { castReach, lureDepth } from './gear.js';
import { rodGeometry } from './rig.js';
import { creelCapacity, dayEndMinutes, equippedGear } from './season.js';
import { speciesById } from './species.js';
import { bedDepthAt, sceneryFor, spotById } from './spots.js';
import { weatherForDay } from './weather.js';

const HOLD_TO_RETRIEVE = 0.28;
const RETRIEVE_SPEED = 4.6;

/** A new session at `spotId` on the season's current day, starting at `minutes`. */
export function createScene(season, spotId, minutes, log, seed = seedFrom(season.seed, season.day, spotId, minutes)) {
  const spot = spotById(spotId);
  fitDepthTo(Math.max(...spot.bed.map(([, depth]) => depth)));
  const weather = weatherForDay(season.seed, season.day);
  const scene = {
    season,
    spot,
    scenery: sceneryFor(spot),
    weather,
    clock: createClock(minutes),
    sky: null,
    log,
    rng: createRandom(seed),
    gear: equippedGear(season),
    mode: 'ready',
    cast: { power: 0, rising: true, t: 0, duration: 1, from: { x: 0, y: 0 }, toM: 0 },
    lure: { m: 0, depth: 0, inWater: false, settled: false, baited: true, twitchT: 0, bob: 0, bobTarget: 0, pull: 0, top: { x: 0, y: 0 }, hook: { x: 0, y: 0 } },
    fish: [],
    engaged: null,
    fight: null,
    landed: null,
    holdT: 0,
    messages: [],
    events: [],
    restockT: 3,
    time: 0,
    duskWarned: false,
    ended: false,
  };
  scene.sky = skyAt(scene.clock.minutes, weather);
  scene.fish = createSchool(scene);
  return scene;
}

export function pushMessage(scene, text, tone = 'info', sub = '') {
  scene.messages.push({ text, sub, tone, life: 3.2 });
  if (scene.messages.length > 2) scene.messages.shift();
}

export function creelCount(scene) {
  return scene.log.entries.length;
}

export function creelFull(scene) {
  return creelCount(scene) >= creelCapacity(scene.season);
}

/** Re-reads the equipped tackle (after a lure change). */
export function refreshGear(scene) {
  scene.gear = equippedGear(scene.season);
}

/** Starts the cast: the lure leaves the rod tip on an arc to a point `power` of the way to full reach. */
function releaseCast(scene) {
  const cast = scene.cast;
  const reach = castReach(scene.gear.rod, scene.gear.lure);
  cast.toM = 2 + cast.power * (reach - 2);
  cast.duration = 0.55 + 0.45 * cast.power;
  scene.mode = 'flying';
  // The lure leaves the tip as the rod comes forward, not from over the shoulder.
  cast.t = 0.2;
  const rod = rodGeometry(scene);
  cast.from = { x: rod.straight.x, y: rod.straight.y };
  cast.t = 0;
  recordCast(scene.log, scene.gear.lure);
  scene.lure.baited = true;
  scene.events.push({ type: 'cast', power: cast.power });
}

/** A tap while the lure is in the water: hook a biting fish, spook a nibbling one, or twitch the lure. */
function strike(scene) {
  const fish = scene.engaged;
  if (fish !== null && fish.state === 'bite') {
    scene.fish = scene.fish.filter((one) => one !== fish);
    scene.engaged = null;
    scene.fight = createFight(fish, scene.gear, scene.lure.m, fish.depth);
    scene.mode = 'fight';
    scene.events.push({ type: 'hook', speciesId: fish.species.id });
    pushMessage(scene, 'Fish on!', 'good', fish.species.name);
    return;
  }
  if (fish !== null) {
    pushMessage(scene, 'Too early!', 'bad', `The ${fish.species.name} spooked.`);
    recordLoss(scene.log, fish.species.id, 'spooked', scene.clock.minutes);
    scareFish(scene, fish);
    scene.events.push({ type: 'spook' });
    return;
  }
  if (scene.gear.lure.twitch) {
    scene.lure.twitchT = 1.6;
    scene.lure.m = Math.max(1, scene.lure.m - 0.45);
    scene.events.push({ type: 'twitch' });
  } else {
    scareNear(scene, metresToX(scene.lure.m), 60);
    scene.events.push({ type: 'jerk' });
  }
}

function endFight(scene) {
  const fight = scene.fight;
  const species = speciesById(fight.speciesId);
  if (fight.result === 'landed') {
    const entry = recordCatch(scene.log, scene.season, { speciesId: fight.speciesId, weight: fight.weight }, scene.clock.minutes, scene.spot.id);
    scene.landed = { entry, t: 0 };
    scene.mode = 'landed';
  } else {
    const words = { snapped: ['Line snapped!', `The ${species.name} was too strong for it.`], threw: ['It threw the hook.', 'Slack line lets a fish shake free.'], snagged: ['Snagged!', 'It wrapped the line around a drowned branch.'] };
    const [text, sub] = words[fight.result];
    pushMessage(scene, text, 'bad', sub);
    recordLoss(scene.log, fight.speciesId, fight.result, scene.clock.minutes);
    scene.mode = 'ready';
    scene.lure.inWater = false;
  }
  scene.fight = null;
}

/** Where the lure and its float sit this step, for the line, the painter and the fish. */
function placeLure(scene) {
  const lure = scene.lure;
  if (scene.mode === 'flying') {
    const cast = scene.cast;
    const t = clamp(cast.t / cast.duration, 0, 1);
    const toX = metresToX(cast.toM);
    const x = cast.from.x + (toX - cast.from.x) * t;
    const y = cast.from.y + (WATER_Y - cast.from.y) * t - Math.sin(t * Math.PI) * (70 + 150 * cast.power);
    lure.top = { x, y };
    lure.hook = { x, y };
    return;
  }
  const x = metresToX(lure.m);
  const floatY = WATER_Y - 3 + lure.bob + Math.sin(scene.time * 2.2) * 1.2;
  lure.top = scene.gear.lure.id === 'worm' ? { x, y: floatY } : { x, y: WATER_Y + (scene.gear.lure.depth === 'surface' ? lure.bob * 0.4 : 0) };
  lure.hook = { x, y: depthToY(lure.depth) };
}

/**
 * One fixed step. `input`: { pressed, down, released, retrieve } for the main button (mouse or
 * Space) and the reel-in key.
 */
export function stepScene(scene, input, dt = STEP) {
  scene.time += dt;
  const lure = scene.lure;
  if (scene.mode !== 'landed') advanceClock(scene.clock, dt);
  scene.sky = skyAt(scene.clock.minutes, scene.weather);
  for (const message of scene.messages) message.life -= dt;
  scene.messages = scene.messages.filter((message) => message.life > 0);
  lure.twitchT = Math.max(0, lure.twitchT - dt);

  const end = dayEndMinutes(scene.season);
  if (!scene.duskWarned && scene.clock.minutes > end - 45) {
    scene.duskWarned = true;
    pushMessage(scene, 'The day is nearly done', 'info', 'Last casts: the market closes soon.');
  }

  switch (scene.mode) {
    case 'ready':
      if (input.pressed) {
        if (creelFull(scene)) pushMessage(scene, 'Creel full!', 'info', 'Press E to sell your catch at market.');
        else {
          scene.mode = 'charging';
          scene.cast.power = 0;
          scene.cast.rising = true;
        }
      }
      break;
    case 'charging': {
      const cast = scene.cast;
      cast.power += (cast.rising ? 1 : -1) * dt / 1.05;
      if (cast.power >= 1) {
        cast.power = 1;
        cast.rising = false;
      } else if (cast.power <= 0.12 && !cast.rising) cast.rising = true;
      if (!input.down) releaseCast(scene);
      break;
    }
    case 'flying':
      scene.cast.t += dt;
      if (scene.cast.t >= scene.cast.duration) {
        scene.mode = 'waiting';
        lure.m = scene.cast.toM;
        lure.depth = 0;
        lure.inWater = true;
        lure.settled = false;
        lure.bob = 0;
        scene.holdT = 0;
        scene.events.push({ type: 'land', x: metresToX(lure.m) });
        scareNear(scene, metresToX(lure.m), 70);
      }
      break;
    case 'waiting':
    case 'retrieving': {
      const bed = bedDepthAt(scene.spot, lure.m);
      const want = lureDepth(scene.gear.lure, bed);
      if (scene.mode === 'waiting') {
        lure.depth = approach(lure.depth, want, 1.6, dt);
        lure.settled = Math.abs(lure.depth - want) < 0.05;
        if (input.pressed) {
          scene.holdT = 0;
          strike(scene);
          if (scene.mode === 'fight') break;
        }
        if (input.down) scene.holdT += dt;
        if ((input.down && scene.holdT > HOLD_TO_RETRIEVE) || input.retrieve) scene.mode = 'retrieving';
      } else {
        lure.m -= RETRIEVE_SPEED * dt;
        lure.depth = approach(lure.depth, Math.min(want, 0.4 + lure.m * 0.12), 1.4, dt);
        lure.settled = false;
        if (scene.engaged !== null) scareFish(scene, scene.engaged);
        if (scene.gear.lure.twitch) lure.twitchT = 1.2;
        if (lure.m <= 0.6) {
          scene.mode = 'ready';
          lure.inWater = false;
          scene.events.push({ type: 'retrieved' });
        } else if (!input.down && !input.retrieve) scene.mode = 'waiting';
      }
      // The float: a dip for a nibble, a plunge for a bite.
      const fish = scene.engaged;
      lure.bobTarget = fish === null ? 0 : fish.state === 'nibble' ? 6 : fish.state === 'bite' ? 18 : 0;
      lure.bob = approach(lure.bob, lure.bobTarget, lure.bobTarget > lure.bob ? 140 : 40, dt);
      lure.pull = fish !== null && fish.state === 'bite' ? 0.35 : fish !== null && fish.state === 'nibble' ? 0.12 : 0;
      break;
    }
    case 'fight': {
      const events = [];
      stepFight(scene.fight, dt, input.down || input.retrieve, scene.spot, scene.rng, events);
      for (const event of events) scene.events.push(event);
      if (scene.fight.result !== null) endFight(scene);
      break;
    }
    case 'landed':
      scene.landed.t += dt;
      if (input.pressed && scene.landed.t > 0.4) {
        scene.mode = 'ready';
        scene.landed = null;
        lure.inWater = false;
        if (creelFull(scene)) pushMessage(scene, 'Creel full!', 'info', 'Press E to sell your catch at market.');
      }
      break;
    default:
      break;
  }

  stepSchool(scene, dt);
  placeLure(scene);
  if (scene.clock.minutes >= end && (scene.mode === 'ready' || scene.mode === 'waiting' || scene.mode === 'charging')) scene.ended = true;
}

/** Changes the lure while it is out of the water. Returns false mid-cast. */
export function switchLure(scene, lureId) {
  if (scene.mode !== 'ready' || !scene.season.owned.includes(lureId)) return false;
  scene.season.lure = lureId;
  refreshGear(scene);
  return true;
}
