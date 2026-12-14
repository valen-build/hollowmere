#!/usr/bin/env node
// Plays Hollowmere for real in headless Chrome with mouse and key events, the way a player would:
// begin a season, pick a spot on the map, charge a cast, wait out the nibbles, strike on the plunge,
// play each fish by its mood (give line on runs and leaps, reel when it tires), tap past the catch
// card, end the day, read the ledger, buy something at the tackle shop and head out on day two.
// Fails on any page error, or if no fish is landed.
//
//   node tools/playtest.mjs [--chrome PATH] [--fish 3] [--seconds 150] [--naive]
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, serveDir } from './cdp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : fallback;
};
const CHROME = flag('chrome', process.env.CHROME ?? '/usr/bin/google-chrome');
const WANT_FISH = Number(flag('fish', 3));
const DAY_SECONDS = Number(flag('seconds', 150));
const NAIVE = args.includes('--naive'); // a player who just holds the reel the whole fight

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const server = await serveDir(join(ROOT, 'game'));
const page = await launchChrome(CHROME, 1280, 800);
const errors = [];
page.on('Runtime.exceptionThrown', (p) => errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text));
page.on('Runtime.consoleAPICalled', (p) => {
  if (p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
});

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** A compact read of the game's state. */
const STATE = `(() => {
  const a = window.__hollowmere, s = a.scene, f = s.fight;
  return {
    screen: a.screen, mode: s.mode, minutes: Math.round(s.clock.minutes), spot: s.spot.id,
    coins: a.season?.coins ?? 0, day: a.season?.day ?? 0, logged: s.log?.entries?.length ?? 0,
    engaged: s.engaged ? s.engaged.state : null,
    fight: f ? { state: f.state, ratio: +f.ratio.toFixed(2), distance: +f.distance.toFixed(1), stamina: +f.stamina.toFixed(2), leapT: f.leapT, result: f.result, species: f.speciesId } : null,
    landed: s.landed ? { species: s.landed.entry?.speciesId ?? null, t: s.landed.t } : null,
    said: s.messages.length ? s.messages[s.messages.length - 1].text : null,
  };
})()`;
const state = () => page.evaluate(STATE);

async function toPage(lx, ly) {
  const [left, top, width, height] = await page.evaluate(`(() => { const r = document.getElementById('game').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
  return { x: left + (lx * width) / 1280, y: top + (ly * height) / 800 };
}

let mouseDown = false;
async function mouse(type, lx = 640, ly = 500) {
  const at = await toPage(lx, ly);
  await page.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
  if (type === 'mousePressed') mouseDown = true;
  if (type === 'mouseReleased') mouseDown = false;
}

async function press(lx, ly) {
  if (!mouseDown) await mouse('mousePressed', lx, ly);
}

async function release(lx, ly) {
  if (mouseDown) await mouse('mouseReleased', lx, ly);
}

async function tap(lx = 640, ly = 500) {
  await mouse('mouseMoved', lx, ly);
  await mouse('mousePressed', lx, ly);
  await sleep(40);
  await mouse('mouseReleased', lx, ly);
}

async function clickButton(id) {
  const button = await page.evaluate(`window.__hollowmere.ui.buttons.find((b) => b.id === ${JSON.stringify(id)}) ?? null`);
  check(button !== null, `no "${id}" button on the ${(await state()).screen} screen`);
  check(button.enabled, `"${id}" button is disabled`);
  await tap(button.x + button.w / 2, button.y + button.h / 2);
  await sleep(160);
}

async function key(name, code = name) {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code });
  await sleep(40);
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code });
  await sleep(120);
}

async function until(test, ms, label) {
  const start = Date.now();
  for (;;) {
    const s = await state();
    if (test(s)) return s;
    if (Date.now() - start > ms) throw new Error(`timed out waiting for ${label}: ${JSON.stringify(s)}`);
    await sleep(50);
  }
}

/** Charges a cast for `holdMs` and lets it fly; resolves once the lure is in the water. */
async function cast(holdMs) {
  await mouse('mouseMoved', 700, 500);
  await press(700, 500);
  await sleep(holdMs);
  await release(700, 500);
  return until((s) => s.mode === 'waiting', 5000, 'the lure to land');
}

/** Plays a hooked fish to the end; returns the fight's result. */
async function playFish() {
  let reelHeld = 0;
  for (;;) {
    const s = await state();
    if (s.mode !== 'fight') {
      await release();
      return s.mode === 'landed' ? 'landed' : `lost: ${s.said}`;
    }
    const f = s.fight;
    const airborne = f.state === 'leap' && f.leapT >= 0;
    const ease = !NAIVE && (f.state === 'run' || airborne || f.ratio > 0.9);
    if (ease) await release();
    else {
      await press();
      reelHeld += 1;
    }
    await sleep(45);
  }
}

const report = { casts: 0, bites: 0, strikes: 0, results: {}, landed: [], biteWaits: [] };
try {
  await page.send('Page.navigate', { url: `${server.url}/index.html` });
  await page.waitFor('!!window.__hollowmere');
  await sleep(400);
  check((await state()).screen === 'title', 'should open on the title');

  await clickButton('new');
  let s = await until((x) => x.screen === 'map', 3000, 'the lake map');
  check(s.day === 1 && s.coins > 0, 'a new season starts on day 1 with coins');
  await clickButton('spot:reeds');
  await clickButton('fish-here');
  s = await until((x) => x.screen === 'fishing' && x.mode === 'ready', 3000, 'fishing at the reeds');
  check(s.spot === 'reeds', 'fishing at the chosen spot');

  const dayStart = Date.now();
  let castNo = 0;
  while (report.landed.length < WANT_FISH && Date.now() - dayStart < DAY_SECONDS * 1000) {
    castNo += 1;
    report.casts += 1;
    await cast(350 + (castNo % 3) * 220);
    const castAt = Date.now();
    let outcome = 'no bite';
    while (Date.now() - castAt < 40000) {
      s = await state();
      if (s.engaged === 'bite') {
        report.bites += 1;
        report.biteWaits.push(+((Date.now() - castAt) / 1000).toFixed(1));
        await sleep(90);
        await tap();
        report.strikes += 1;
        await sleep(60);
        s = await state();
        if (s.mode === 'fight') outcome = await playFish();
        else outcome = `missed (${s.mode})`;
        break;
      }
      if (s.mode !== 'waiting') {
        outcome = `left waiting (${s.mode})`;
        break;
      }
      await sleep(40);
    }
    report.results[outcome] = (report.results[outcome] ?? 0) + 1;
    s = await state();
    if (s.mode === 'landed') {
      report.landed.push(s.landed?.species ?? '?');
      await sleep(600);
      await tap();
      await until((x) => x.mode === 'ready', 3000, 'back to ready after the catch card');
    } else if (s.mode === 'waiting') {
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'r', code: 'KeyR' });
      await until((x) => x.mode === 'ready', 15000, 'the retrieve');
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'r', code: 'KeyR' });
    } else await until((x) => x.mode === 'ready', 5000, 'ready after the cast');
    console.log(`cast ${castNo}: ${outcome}  (clock ${Math.floor(s.minutes / 60)}:${String(s.minutes % 60).padStart(2, '0')}, ${s.logged} in the log)`);
  }

  const before = await state();
  await key('e', 'KeyE');
  s = await until((x) => x.screen === 'ledger', 3000, 'the ledger');
  const ledger = await page.evaluate('(() => { const l = window.__hollowmere.ledger; return { fish: l.log.entries.length, summary: l.summary, purse: l.purse, tips: l.forecast.tips.length }; })()');
  check(ledger.fish === before.logged, 'the ledger lists every fish in the log');
  check(ledger.purse === s.coins, 'the purse matches the season');
  console.log('ledger:', JSON.stringify(ledger));

  await clickButton('to-shop');
  s = await until((x) => x.screen === 'shop', 3000, 'the shop');
  const offers = await page.evaluate("window.__hollowmere.ui.buttons.filter((b) => b.id.startsWith('shop:') && b.enabled).map((b) => b.id)");
  const coinsBefore = s.coins;
  let bought = null;
  for (const id of offers) {
    const owned = await page.evaluate(`window.__hollowmere.season.owned.includes(${JSON.stringify(id.slice(5))})`);
    if (owned) continue;
    await clickButton(id);
    s = await state();
    if (s.coins < coinsBefore) {
      bought = id.slice(5);
      break;
    }
  }
  console.log(`shop: ${offers.length} buttons; bought ${bought ?? 'nothing'} (${coinsBefore}c -> ${s.coins}c)`);
  if (bought) {
    const owned = await page.evaluate(`window.__hollowmere.season.owned.includes(${JSON.stringify(bought)})`);
    check(owned, 'a bought item is owned');
  }

  await clickButton('to-map');
  s = await until((x) => x.screen === 'map', 3000, 'the map on day two');
  check(s.day === 2, `the season moves to day 2 (got ${s.day})`);
  await clickButton('spot:pier');
  await clickButton('fish-here');
  s = await until((x) => x.screen === 'fishing' && x.mode === 'ready', 3000, 'fishing on day two');
  check(s.logged === 0 && s.spot === 'pier', 'day two starts with an empty log at the pier');
  await key('j', 'KeyJ');
  await until((x) => x.screen === 'almanac', 2000, 'the almanac');
  await key('j', 'KeyJ');
  await until((x) => x.screen === 'fishing', 2000, 'back from the almanac');

  // Let day two run out on its own: jump the clock to a minute before dusk closes the market.
  await page.evaluate('(() => { const s = window.__hollowmere.scene; s.clock.minutes = 21 * 60 + 29; return true; })()');
  s = await until((x) => x.screen === 'ledger', 5000, 'the day to end at dusk');
  check(s.day === 3, `settling day two moves the season to day 3 (got ${s.day})`);
  console.log('day two ended at dusk on its own; ledger shown');

  const saved = await page.evaluate("Object.keys(localStorage).length");
  check(saved > 0, 'the season is saved');
  console.log('report:', JSON.stringify(report));
  check(errors.length === 0, `page errors:\n${errors.join('\n')}`);
  check(report.landed.length > 0, 'no fish landed');
  console.log('playtest passed');
} catch (error) {
  console.error('playtest FAILED:', error.message);
  console.error('report:', JSON.stringify(report));
  if (errors.length) console.error('page errors:\n' + errors.join('\n'));
  process.exitCode = 1;
} finally {
  await page.close();
  server.close();
}
