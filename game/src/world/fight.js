// The fight on the line. A hooked fish cycles through moods: it RUNS (pulls hard and takes line),
// TIRES (comes in easily), SHAKES its head (keep the line tight or it throws the hook), DIVES for
// the bottom (snags in the Sunken Wood) and LEAPS (ease off or it tears free). Holding the reel
// pulls it in and raises tension; letting go gives line against the drag. Tension over the line's
// strength for a moment snaps it; slack for too long lets the fish throw the hook. Tension in the
// working band tires the fish fastest. Reading the fish, not mashing the button, lands it.
import { WATER_Y, depthToY, metresToX } from '../config.js';
import { approach, clamp } from '../core/mathx.js';
import { bedDepthAt } from './spots.js';

const REEL_SPEED = 2.4;
const REEL_LOAD = 0.75;
const DRAG_SHARE = 0.55;
const SNAP_AFTER = 0.45;
const RUN_SURGE = 1.5;

/** What each mood pulls with and how fast the fish swims off in it. */
const MOODS = {
  run: { pull: 1, speed: 2.3, label: 'RUN', hint: 'Let it run: ease off the reel' },
  dive: { pull: 0.95, speed: 0.9, label: 'DIVE', hint: 'Diving for cover: keep it coming' },
  shake: { pull: 0.6, speed: 0.3, label: 'HEAD SHAKE', hint: 'Keep the line tight' },
  leap: { pull: 0.45, speed: 0.6, label: 'LEAP', hint: 'Leaping! Ease off' },
  tire: { pull: 0.14, speed: 0.25, label: 'TIRED', hint: 'It tires: reel now!' },
  spent: { pull: 0.08, speed: 0, label: 'SPENT', hint: 'Spent: bring it in' },
};

export function moodOf(fight) {
  return MOODS[fight.state];
}

export function createFight(fish, gear, metres, depth) {
  return {
    species: fish.species,
    speciesId: fish.species.id,
    weight: fish.weight,
    len: fish.len,
    distance: metres,
    depth,
    stamina: 1,
    tension: 0,
    ratio: 0,
    state: 'run',
    stateT: 1.1,
    strain: 0,
    slack: 0,
    snagT: 0,
    leapT: -1,
    leapHeight: 0,
    dir: 1,
    phase: 0,
    time: 0,
    reeling: false,
    result: null,
    strength: gear.line.strength,
    reach: gear.rod.reach,
    mouth: { x: metresToX(metres), y: depthToY(depth) },
    body: { x: metresToX(metres), y: depthToY(depth), angle: 0 },
  };
}

/**
 * Where to draw the hooked fish (head toward the angler, tilted as it thrashes or arcs through a
 * leap) and where the line meets its mouth.
 */
export function placeFish(fight) {
  const x = metresToX(fight.distance);
  let y = depthToY(fight.depth);
  let angle = Math.sin(fight.phase) * (fight.state === 'tire' ? 0.05 : 0.12);
  if (fight.leapT >= 0) {
    y = WATER_Y - Math.sin(fight.leapT * Math.PI) * fight.leapHeight;
    angle = (0.5 - fight.leapT) * 1.6;
  }
  fight.body = { x, y, angle };
  fight.mouth = { x: x - fight.len * 0.48 * Math.cos(angle), y: y - fight.len * 0.48 * Math.sin(angle) };
}

function nextMood(fight, spot, rng) {
  const species = fight.species;
  const s = fight.stamina;
  if (s < 0.06) return ['spent', 99];
  const bed = bedDepthAt(spot, Math.max(0, fight.distance));
  const options = [
    ['run', 0.25 + 0.9 * s],
    ['tire', 0.9],
    ['shake', species.fight.shakes ? 0.7 : 0.22],
    ['dive', species.fight.dives ? 0.65 : bed > 3 ? 0.1 : 0],
  ];
  if (species.fight.leaps && s > 0.2 && fight.state !== 'leap') options.push(['leap', 0.55]);
  const mood = rng.weighted(options);
  const time = mood === 'run' ? rng.range(0.9, 1.9) * (0.5 + s) : mood === 'tire' ? rng.range(1.1, 2.3) : mood === 'shake' ? rng.range(0.8, 1.4) : mood === 'dive' ? rng.range(1.2, 2) : 1.05;
  return [mood, time];
}

/**
 * One step of the fight. `reeling`: whether the reel is held. Pushes events onto `events`
 * ('mood', 'leap', 'splash', 'snap', 'threw', 'snagged', 'landed') and sets `fight.result` when it ends.
 */
export function stepFight(fight, dt, reeling, spot, rng, events) {
  if (fight.result !== null) return;
  fight.time += dt;
  fight.reeling = reeling;
  const species = fight.species;
  const mood = MOODS[fight.state];
  fight.phase += dt * (fight.state === 'tire' || fight.state === 'spent' ? 6 : 18);

  // The pull of the fish, and what the line feels.
  let pull = fight.weight * species.fight.power * mood.pull * (0.4 + 0.6 * fight.stamina);
  if (fight.state === 'shake') pull *= 0.7 + 0.6 * Math.abs(Math.sin(fight.time * 14));
  const swim = mood.speed * (0.4 + 0.6 * fight.stamina);
  const drag = DRAG_SHARE * fight.strength;
  if (reeling) {
    // Cranking against a run takes the fish's surge on top of its pull; against a leap, its whole weight in the air.
    const surge = fight.state === 'run' ? RUN_SURGE - 1 : fight.state === 'leap' && fight.leapT >= 0 ? 1.4 : 0;
    fight.tension = pull * (1 + surge) + REEL_LOAD;
    fight.distance += (swim - REEL_SPEED) * dt;
  } else {
    fight.tension = Math.min(pull, drag) * 0.9;
    fight.distance += swim * dt * (pull > drag ? 1 : 0.65);
  }
  fight.distance = Math.max(0, fight.distance);
  fight.ratio = fight.tension / fight.strength;
  fight.dir = reeling && swim < REEL_SPEED ? -1 : 1;

  // The fish tires fastest in the working band of tension.
  const working = Math.min(fight.ratio, 1.1);
  const effort = fight.state === 'run' || fight.state === 'dive' || fight.state === 'leap' ? 0.05 : 0;
  fight.stamina = Math.max(0, fight.stamina - ((0.03 + effort + 0.16 * working) * dt) / (species.fight.stamina * (0.7 + fight.weight / 10)));

  // Too much tension snaps the line; too little lets the fish throw the hook.
  if (fight.ratio > 1) fight.strain += dt * (1 + (fight.ratio - 1) * 4);
  else fight.strain = Math.max(0, fight.strain - dt * 1.5);
  // A fish swimming off (run, dive) keeps the line tight against the drag; one that shakes, leaps or
  // drifts while the reel stands still gets slack line, and enough slack lets it throw the hook.
  const takingLine = fight.state === 'run' || fight.state === 'dive';
  if (!reeling && !takingLine) fight.slack += dt;
  else fight.slack = Math.max(0, fight.slack - dt * 2);
  const slackLimit = fight.state === 'shake' ? 0.9 : fight.state === 'leap' ? 1.6 : 2.4;

  // Depth: runs hold the fish's depth, dives head for the bed, a tired fish comes up, a leap breaks the surface.
  const bed = bedDepthAt(spot, Math.max(0, fight.distance));
  let target = (species.depth[0] + species.depth[1]) / 2;
  if (fight.state === 'dive') target = bed - 0.25;
  if (fight.state === 'tire' || fight.state === 'spent') target = Math.max(0.35, fight.depth - 0.8);
  if (fight.state === 'leap') target = 0;
  target = Math.min(target, 0.4 + fight.distance * 0.35);
  fight.depth = clamp(approach(fight.depth, target, fight.state === 'leap' ? 4 : 1.1, dt), 0.1, bed - 0.15);

  // A leap: once at the surface the fish clears the water in an arc and falls back with a splash.
  if (fight.state === 'leap') {
    if (fight.leapT < 0 && fight.depth <= 0.3) {
      fight.leapT = 0;
      fight.leapHeight = 55 + Math.min(45, fight.len * 0.25);
      events.push({ type: 'leap' });
    }
    if (fight.leapT >= 0) {
      fight.leapT += dt / 0.85;
      if (fight.leapT >= 1) {
        fight.leapT = -1;
        events.push({ type: 'splash', x: metresToX(fight.distance), size: fight.len });
        fight.state = 'run';
        fight.stateT = rng.range(0.6, 1.2);
      }
    }
  }

  // Snags: a diving fish that reaches the drowned logs wraps the line unless you keep it coming.
  if (spot.scenery === 'wood' && fight.state === 'dive' && !reeling && fight.depth >= bed - 0.4) fight.snagT += dt;
  else fight.snagT = Math.max(0, fight.snagT - dt);

  fight.stateT -= dt;
  if (fight.stateT <= 0 && fight.leapT < 0) {
    const [moodName, time] = nextMood(fight, spot, rng);
    fight.state = moodName;
    fight.stateT = time;
    events.push({ type: 'mood', mood: moodName });
  }

  placeFish(fight);

  if (fight.strain > SNAP_AFTER) fight.result = 'snapped';
  else if (fight.slack > slackLimit) fight.result = 'threw';
  else if (fight.snagT > 1.3) fight.result = 'snagged';
  else if (fight.distance > fight.reach + 16) fight.result = 'snapped';
  else if (fight.distance <= 0.6) fight.result = 'landed';
  if (fight.result !== null) events.push({ type: fight.result });
}
