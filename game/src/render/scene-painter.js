// Paints one fishing scene, back to front: sky and far shore, the far lake, the underwater cutaway
// and its bed, the fish (fading with depth), the murk, the surface, the spot's scenery, the dock or
// boat, the hooked fish (always clear, it is the star), the angler, the line, effects, weather and
// the HUD.
import { VIEW_H, VIEW_W, WATER_Y, depthToY } from '../config.js';
import { clamp } from '../core/mathx.js';
import { drawAngler, drawCastPreview, drawLine } from './angler.js';
import { drawFish } from './fish-art.js';
import { drawHud } from './hud.js';
import { drawBiteMarks, drawFxOver, drawFxUnder } from './particles.js';
import { drawBuoy, drawDock, drawDockPilings, drawDrownedTrees, drawLilyPads, drawPierPosts, drawReeds, drawRowboat } from './scenery.js';
import { drawBirds, drawClouds, drawFarShore, drawMoon, drawSkyGradient, drawStars, drawSun } from './sky.js';
import { drawFarLake, drawLakeBed, drawMist, drawMurk, drawRain, drawSurfaceLine, drawUnderwater } from './water.js';
import { speciesById } from '../world/species.js';

function drawSchool(ctx, scene) {
  const glow = clamp(1 - scene.sky.light * 1.4, 0, 1);
  for (const fish of scene.fish) {
    const y = depthToY(fish.depth);
    const alpha = clamp(1.05 - fish.depth * 0.075, 0.4, 1);
    drawFish(ctx, fish.species, fish.x, y, fish.len, fish.dir, 0, { phase: fish.phase, alpha, glow });
  }
}

function drawHookedFish(ctx, scene) {
  const fight = scene.fight;
  if (scene.mode !== 'fight' || !fight) return;
  const species = speciesById(fight.speciesId);
  const thrash = fight.state === 'tire' || fight.state === 'spent' ? 0.04 : 0.16;
  drawFish(ctx, species, fight.body.x, fight.body.y, fight.len, -1, fight.body.angle + Math.sin(fight.phase * 0.5) * thrash, { phase: fight.phase, glow: clamp(1 - scene.sky.light * 1.4, 0, 1) });
}

function creelView(scene) {
  return { count: scene.log.entries.length, colours: scene.log.entries.map((entry) => speciesById(entry.speciesId).look.fin) };
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H * 0.45, VIEW_H * 0.45, VIEW_W / 2, VIEW_H * 0.45, VIEW_H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** Everything but the HUD: what a catch card or a pause screen is drawn over. */
export function drawSceneWorld(ctx, scene, fx) {
  const sky = scene.sky;
  drawSkyGradient(ctx, sky);
  drawStars(ctx, sky, scene.time);
  drawSun(ctx, sky, scene.clock.minutes, scene.weather);
  drawMoon(ctx, sky, scene.clock.minutes);
  drawClouds(ctx, sky, scene.weather, scene.time);
  drawBirds(ctx, scene.clock.minutes, scene.time);
  drawFarShore(ctx, sky, scene.clock.minutes);
  drawFarLake(ctx, scene);
  drawUnderwater(ctx, scene);
  drawLakeBed(ctx, scene);
  drawDockPilings(ctx, scene);
  if (scene.spot.scenery === 'pier') drawPierPosts(ctx, scene);
  if (scene.spot.scenery === 'wood') drawDrownedTrees(ctx, scene);
  drawSchool(ctx, scene);
  drawFxUnder(ctx, fx);
  drawMurk(ctx, scene);
  drawSurfaceLine(ctx, scene);
  drawBuoy(ctx, scene);
  drawLilyPads(ctx, scene);
  drawReeds(ctx, scene);
  drawRowboat(ctx, scene);
  drawDock(ctx, scene, creelView(scene));
  drawHookedFish(ctx, scene);
  drawAngler(ctx, scene);
  drawLine(ctx, scene);
  drawCastPreview(ctx, scene);
  drawFxOver(ctx, fx);
  drawBiteMarks(ctx, fx);
  drawRain(ctx, scene);
  drawMist(ctx, scene);
  drawVignette(ctx);
}

export function drawScene(ctx, scene, fx) {
  drawSceneWorld(ctx, scene, fx);
  drawHud(ctx, scene);
}
