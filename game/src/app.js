// The game's screens and the moves between them: title, lake map, fishing, the catch card, the
// end-of-day ledger, the tackle shop and the almanac. A day runs: pick a spot on the map, fish
// until dark (or the creel is full, or you call it a day), sell at market, kit out, sleep.
import { DAY_START, STEP, TRAVEL_MINUTES } from './config.js';
import { seedFrom } from './core/rng.js';
import { createDayLog, settleDay } from './world/catch-log.js';
import { forecastFor } from './world/forecast.js';
import { LURES, gearById } from './world/gear.js';
import { createScene, pushMessage, refreshGear, stepScene, switchLure } from './world/scene.js';
import { loadSeason, newSeason, owns, storeSeason } from './world/season.js';
import { buyItem, equipItem } from './world/shop.js';
import { spotById } from './world/spots.js';
import { weatherForDay } from './world/weather.js';
import { drawAlmanac } from './render/almanac-screen.js';
import { drawCatchCard } from './render/catch-card.js';
import { drawLakeMap } from './render/lake-map.js';
import { drawLedger } from './render/ledger-screen.js';
import { createFx, fxAmbient, fxForEvent, stepFx } from './render/particles.js';
import { drawScene, drawSceneWorld } from './render/scene-painter.js';
import { drawShop } from './render/shop-screen.js';
import { drawTitle } from './render/title-screen.js';
import { panel, text } from './render/ui.js';
import { VIEW_H, VIEW_W } from './config.js';

export function createApp(audio) {
  const saved = loadSeason();
  const demoSeason = newSeason(7);
  demoSeason.owned.push('frog', 'ash', 'braid');
  Object.assign(demoSeason, { rod: 'ash', line: 'braid', lure: 'frog' });
  const backdrop = createScene(demoSeason, 'reeds', 19 * 60 + 5, createDayLog(1, 'clear', 'reeds'), 99);
  return {
    screen: 'title',
    saved,
    season: saved,
    scene: backdrop,
    fx: createFx(),
    log: null,
    ledger: null,
    map: { selected: saved ? saved.lastSpot : 'pier', travelling: false },
    almanacFrom: 'map',
    paused: false,
    time: 0,
    audio,
    ui: { mouse: { x: 0, y: 0 }, buttons: [] },
  };
}

function startSeason(app, season) {
  app.season = season;
  storeSeason(season);
  app.map = { selected: season.lastSpot, travelling: false };
  app.screen = 'map';
}

function startFishing(app, spotId) {
  const season = app.season;
  season.lastSpot = spotId;
  if (app.map.travelling) {
    const minutes = app.scene.clock.minutes;
    if (spotId !== app.scene.spot.id) {
      app.scene = createScene(season, spotId, minutes + TRAVEL_MINUTES, app.log, seedFrom(season.seed, season.day, spotId, Math.round(minutes)));
      if (!app.log.spots.includes(spotId)) app.log.spots.push(spotId);
      app.fx = createFx();
    }
  } else {
    const weather = weatherForDay(season.seed, season.day);
    app.log = createDayLog(season.day, weather.id, spotId);
    app.scene = createScene(season, spotId, DAY_START, app.log);
    app.fx = createFx();
    pushMessage(app.scene, `Day ${season.day}: ${spotById(spotId).name}`, 'info', weather.note);
  }
  app.map.travelling = false;
  app.screen = 'fishing';
}

function endDay(app) {
  const season = app.season;
  const day = season.day;
  const summary = settleDay(season, app.log);
  storeSeason(season);
  app.ledger = { day, log: app.log, summary, purse: season.coins, forecast: forecastFor(season) };
  app.screen = 'ledger';
}

function clicked(app, input) {
  for (const click of input.clicks) {
    for (const b of app.ui.buttons) {
      if (b.enabled && click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) return b.id;
    }
  }
  return null;
}

function stepFishing(app, input, steps) {
  const scene = app.scene;
  for (const key of input.hits) {
    const index = Number.parseInt(key, 10);
    if (index >= 1 && index <= LURES.length) {
      const lure = LURES[index - 1];
      if (!owns(app.season, lure.id)) pushMessage(scene, `No ${lure.name} yet`, 'info', `${lure.price}c at the tackle shop.`);
      else if (switchLure(scene, lure.id)) pushMessage(scene, lure.name, 'info', lure.note);
    }
    if (key === 'escape' || key === 'p') app.paused = !app.paused;
    if (key === 'j' && scene.mode !== 'fight') {
      app.almanacFrom = 'fishing';
      app.screen = 'almanac';
      return;
    }
    if (key === 'm' && scene.mode === 'ready') {
      app.map = { selected: scene.spot.id, travelling: true };
      app.screen = 'map';
      return;
    }
    if (key === 'e' && (scene.mode === 'ready' || scene.mode === 'waiting')) {
      endDay(app);
      return;
    }
  }
  if (app.paused) return;
  for (let i = 0; i < steps; i += 1) {
    stepScene(scene, { pressed: i === 0 && input.pressed, down: input.down, released: input.released, retrieve: input.retrieve }, STEP);
    for (const event of scene.events) {
      fxForEvent(app.fx, event, scene);
      app.audio.play(event);
    }
    scene.events.length = 0;
    fxAmbient(app.fx, scene, STEP);
    stepFx(app.fx, STEP);
    if (scene.ended) {
      endDay(app);
      return;
    }
  }
  const fight = scene.mode === 'fight' ? scene.fight : null;
  app.audio.update(steps * STEP, fight !== null && fight.reeling, fight ? fight.ratio : 0, scene.sky.light);
}

/** One frame of the app: `steps` fixed steps of simulation and this frame's input. */
export function stepApp(app, input, steps) {
  app.time += steps * STEP;
  app.ui.mouse = input.mouse;
  if (input.pressed || input.clicks.length > 0) app.audio.unlock();
  const id = clicked(app, input);
  if (id !== null && app.screen !== 'fishing') app.audio.play({ type: 'click' });
  switch (app.screen) {
    case 'title':
      for (let i = 0; i < steps; i += 1) stepScene(app.scene, { pressed: false, down: false, released: false, retrieve: false }, STEP);
      app.scene.events.length = 0;
      if (id === 'continue' && app.saved) startSeason(app, app.saved);
      else if (id === 'new' || (!app.saved && input.hits.includes('enter'))) startSeason(app, newSeason(seedFrom('season', Date.now())));
      break;
    case 'map':
      if (id !== null && id.startsWith('spot:')) app.map.selected = id.slice(5);
      else if (id === 'fish-here') startFishing(app, app.map.selected);
      else if (id === 'almanac' || input.hits.includes('j')) {
        app.almanacFrom = 'map';
        app.screen = 'almanac';
      } else if (input.hits.includes('escape') && app.map.travelling) {
        app.map.travelling = false;
        app.screen = 'fishing';
      }
      break;
    case 'fishing':
      stepFishing(app, input, steps);
      break;
    case 'ledger':
      if (id === 'to-shop' || input.hits.includes('enter')) app.screen = 'shop';
      break;
    case 'shop':
      if (id !== null && id.startsWith('shop:')) {
        const item = gearById(id.slice(5));
        if (owns(app.season, item.id)) equipItem(app.season, item);
        else if (buyItem(app.season, item)) app.audio.play({ type: 'coin' });
        storeSeason(app.season);
      } else if (id === 'to-map' || input.hits.includes('enter')) {
        app.map = { selected: app.season.lastSpot, travelling: false };
        app.screen = 'map';
      }
      break;
    case 'almanac':
      if (id === 'close' || input.hits.includes('j') || input.hits.includes('escape')) {
        app.screen = app.almanacFrom;
        if (app.screen === 'fishing') refreshGear(app.scene);
      }
      break;
    default:
      break;
  }
}

export function drawApp(ctx, app) {
  app.ui.buttons = [];
  switch (app.screen) {
    case 'title':
      drawSceneWorld(ctx, app.scene, app.fx);
      drawTitle(ctx, app.ui, app.saved, app.time);
      break;
    case 'map': {
      const travelling = app.map.travelling;
      const minutes = travelling ? app.scene.clock.minutes : DAY_START;
      drawLakeMap(ctx, { season: app.season, minutes, weather: weatherForDay(app.season.seed, app.season.day), selected: app.map.selected, travelling, here: travelling ? app.scene.spot.id : null }, app.ui, app.time);
      break;
    }
    case 'fishing':
      drawScene(ctx, app.scene, app.fx);
      drawCatchCard(ctx, app.scene);
      if (app.paused) {
        ctx.fillStyle = 'rgba(6,10,18,0.55)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        panel(ctx, VIEW_W / 2 - 200, VIEW_H / 2 - 70, 400, 140, 'glass', 14);
        text(ctx, 'Paused', VIEW_W / 2, VIEW_H / 2 - 10, { size: 40, weight: 'bold', font: 'serif', align: 'center' });
        text(ctx, 'Press Esc or P to fish on', VIEW_W / 2, VIEW_H / 2 + 30, { size: 18, align: 'center' });
      }
      break;
    case 'ledger':
      drawSceneWorld(ctx, app.scene, app.fx);
      drawLedger(ctx, app.ledger, app.ui);
      break;
    case 'shop':
      drawShop(ctx, app.season, app.ui, app.time);
      break;
    case 'almanac':
      drawAlmanac(ctx, app.season, app.ui, app.time);
      break;
    default:
      break;
  }
}
