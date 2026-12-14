// Boot: size the canvas to the window (letterboxed, sharp on high-DPI screens), wire up input and
// sound, and run the loop: fixed 1/60 s steps of the rules, one paint per frame.
//
// ?shot=<name> stages a screenshot scene instead (see shots.js), paints it and sets
// window.__shotReady for the screenshot tool.
import { STEP, VIEW_H, VIEW_W } from './config.js';
import { createAudio } from './core/audio.js';
import { createInput } from './core/input.js';
import { createApp, drawApp, stepApp } from './app.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function fitCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  scale = Math.min(w / VIEW_W, h / VIEW_H);
  offsetX = (w - VIEW_W * scale) / 2;
  offsetY = (h - VIEW_H * scale) / 2;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offsetX * dpr, offsetY * dpr);
}

function toLogical(clientX, clientY) {
  return { x: (clientX - offsetX) / scale, y: (clientY - offsetY) / scale };
}

function clearFrame() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a0e16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
}

function runShot(name) {
  const shot = stageShot(name);
  let painted = 0;
  function paint() {
    clearFrame();
    shot.paint(ctx);
    ctx.restore();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const audio = createAudio();
  const input = createInput(canvas, toLogical);
  const app = createApp(audio);
  window.__hollowmere = app;
  let last = performance.now();
  let carry = 0;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    carry += elapsed;
    const steps = Math.floor(carry / STEP);
    carry -= steps * STEP;
    stepApp(app, input.frame(), steps);
    clearFrame();
    drawApp(ctx, app);
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) runShot(shotName);
else runGame();
