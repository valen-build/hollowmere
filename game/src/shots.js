// The screenshot scenes behind ?shot=cover|catch|ledger|shop|map|almanac|title. Each one sets up a
// season and a day with the game's own rules (catches go through the real log, values and the
// almanac; the fight is a real fight state placed mid-leap; the ledger is the real settlement) and
// paints it with the game's own painters, from fixed seeds, so the same name always gives the same
// frame.
import { createDayLog, recordCast, recordCatch, recordLoss, settleDay } from './world/catch-log.js';
import { skyAt } from './world/clock.js';
import { createFight, placeFish } from './world/fight.js';
import { forecastFor } from './world/forecast.js';
import { gearById } from './world/gear.js';
import { createScene } from './world/scene.js';
import { newSeason } from './world/season.js';
import { fishDrawLength, speciesById } from './world/species.js';
import { WEATHER } from './world/weather.js';
import { drawAlmanac } from './render/almanac-screen.js';
import { drawCatchCard } from './render/catch-card.js';
import { drawLakeMap } from './render/lake-map.js';
import { drawLedger } from './render/ledger-screen.js';
import { createFx, ripple, splash, stepFx } from './render/particles.js';
import { drawScene, drawSceneWorld } from './render/scene-painter.js';
import { drawShop } from './render/shop-screen.js';
import { drawTitle } from './render/title-screen.js';

const SEASON_SEED = 20261213;
const NO_UI = () => ({ mouse: { x: -1, y: -1 }, buttons: [] });

/** Day 4 at the Reed Shallows: what was landed before dusk, in the order it was caught. */
const DAY4_MORNING = [
  ['trout', 1.84, 372],
  ['perch', 0.62, 425],
  ['sunfish', 0.31, 520],
  ['rudd', 0.88, 685],
  ['bass', 2.06, 1010],
  ['perch', 0.95, 1100],
];
const DAY4_EVENING = [
  ['pike', 5.62, 1142],
  ['bream', 1.31, 1188],
  ['eel', 0.92, 1255],
];

/** The season as it stands on the morning of `day`, with what earlier days put in the almanac. */
function seasonOnDay(day) {
  const season = newSeason(SEASON_SEED);
  season.day = day;
  season.coins = 318;
  season.owned.push('ash', 'braid', 'spinner', 'frog');
  Object.assign(season, { rod: 'ash', line: 'braid', lure: 'frog' });
  season.journal = { sunfish: { caught: 6, best: 0.41 }, perch: { caught: 5, best: 0.88 }, rudd: { caught: 3, best: 1.02 }, bream: { caught: 4, best: 1.9 }, trout: { caught: 1, best: 2.38 } };
  season.lifetime = { fish: 19, earned: 512, heaviest: 2.38 };
  return season;
}

function landAll(log, season, rows, spotId) {
  for (const [speciesId, weight, minutes] of rows) recordCatch(log, season, { speciesId, weight }, minutes, spotId);
}

function day4Log(season, evening) {
  const log = createDayLog(4, 'clear', 'reeds');
  landAll(log, season, DAY4_MORNING, 'reeds');
  recordLoss(log, 'sunfish', 'threw', 610);
  recordLoss(log, 'pike', 'snapped', 1050);
  if (evening) landAll(log, season, DAY4_EVENING, 'reeds');
  for (let i = 0; i < 12; i += 1) recordCast(log, gearById('worm'));
  for (let i = 0; i < 19; i += 1) recordCast(log, gearById('frog'));
  return log;
}

function clearDay(scene) {
  scene.weather = WEATHER.clear;
  scene.sky = skyAt(scene.clock.minutes, scene.weather);
}

/** The cover: dusk on Day 4, a Marsh Pike clearing the water on the line, the day's log beside it. */
function coverShot() {
  const season = seasonOnDay(4);
  const log = day4Log(season, false);
  const scene = createScene(season, 'reeds', 1142, log, 41);
  clearDay(scene);
  scene.time = 14.2;
  const pike = speciesById('pike');
  const fish = { species: pike, weight: 5.62, len: fishDrawLength(pike, 5.62) };
  const fight = createFight(fish, scene.gear, 14.5, 0.2);
  Object.assign(fight, { state: 'leap', stateT: 0.5, leapT: 0.42, leapHeight: 92, stamina: 0.58, phase: 2.2, time: 9.4 });
  fight.tension = fight.strength * 0.74;
  fight.ratio = 0.74;
  placeFish(fight);
  scene.fight = fight;
  scene.mode = 'fight';
  scene.fish = scene.fish.slice(0, 4);
  const fx = createFx(3);
  splash(fx, fight.body.x + 8, fight.len * 0.8);
  ripple(fx, fight.body.x - 30, 40);
  for (let i = 0; i < 12; i += 1) stepFx(fx, 1 / 60);
  return { paint: (ctx) => drawScene(ctx, scene, fx) };
}

/** A catch card at misty dawn on Day 2: the first Speckled Trout. */
function catchShot() {
  const season = seasonOnDay(2);
  season.journal = { sunfish: { caught: 3, best: 0.33 }, perch: { caught: 2, best: 0.51 } };
  season.owned = ['willow', 'mono', 'worm', 'spinner'];
  Object.assign(season, { rod: 'willow', line: 'mono', lure: 'spinner' });
  const log = createDayLog(2, 'mist', 'reeds');
  landAll(log, season, [['perch', 0.44, 352], ['sunfish', 0.27, 381]], 'reeds');
  const scene = createScene(season, 'reeds', 408, log, 12);
  scene.weather = WEATHER.mist;
  scene.sky = skyAt(scene.clock.minutes, scene.weather);
  scene.time = 6.5;
  const entry = recordCatch(log, season, { speciesId: 'trout', weight: 2.38 }, 408, 'reeds');
  scene.landed = { entry, t: 1.5 };
  scene.mode = 'landed';
  const fx = createFx(5);
  return {
    paint: (ctx) => {
      drawScene(ctx, scene, fx);
      drawCatchCard(ctx, scene);
    },
  };
}

/** The ledger at the end of Day 4: the whole day sold at market, and tomorrow's forecast. */
function ledgerShot() {
  const season = seasonOnDay(4);
  const log = day4Log(season, true);
  const summary = settleDay(season, log);
  const scene = createScene(season, 'reeds', 1270, log, 77);
  clearDay(scene);
  scene.time = 30;
  const view = { day: 4, log, summary, purse: season.coins, forecast: forecastFor(season) };
  const fx = createFx(9);
  return {
    paint: (ctx) => {
      drawSceneWorld(ctx, scene, fx);
      drawLedger(ctx, view, NO_UI());
    },
  };
}

/** The tackle shop on the morning of Day 5, with Day 4's takings in the purse. */
function shopShot() {
  const season = seasonOnDay(4);
  settleDay(season, day4Log(season, true));
  season.owned.push('cooler');
  season.coins -= 150;
  return { paint: (ctx) => drawShop(ctx, season, { mouse: { x: 1180, y: 290 }, buttons: [] }, 2.4) };
}

function mapShot() {
  const season = seasonOnDay(4);
  return { paint: (ctx) => drawLakeMap(ctx, { season, minutes: 1100, weather: WEATHER.clear, selected: 'wood', travelling: true, here: 'reeds' }, NO_UI(), 3) };
}

function almanacShot() {
  const season = seasonOnDay(4);
  landAll(day4Log(season, true), season, [], 'reeds');
  return { paint: (ctx) => drawAlmanac(ctx, season, NO_UI(), 1.2) };
}

function titleShot() {
  const season = seasonOnDay(1);
  const scene = createScene(season, 'reeds', 1145, createDayLog(1, 'clear', 'reeds'), 99);
  clearDay(scene);
  scene.time = 8;
  const fx = createFx(1);
  return {
    paint: (ctx) => {
      drawSceneWorld(ctx, scene, fx);
      drawTitle(ctx, NO_UI(), null, 0.6);
    },
  };
}

const SHOTS = { cover: coverShot, catch: catchShot, ledger: ledgerShot, shop: shopShot, map: mapShot, almanac: almanacShot, title: titleShot };

export function stageShot(name) {
  return (SHOTS[name] ?? coverShot)();
}
