// Boot and the one loop. Fixed 1280×720 logical field scaled to fit the
// window; render.js paints and lays out buttons, input.js dispatches clicks
// and keys against them. ?seed=N fixes the run; ?shot=cover|reward|map|boss
// stages a deterministic screenshot state and freezes the clock.
import { W, H } from './config.js';
import { createRun } from './run.js';
import { draw } from './render.js';
import { handleClick, handleKey, checkCombatEnd } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

function parseSeed(raw) {
  if (raw == null || raw === '') return Math.floor(Math.random() * 4294967296);
  const n = Number.parseInt(raw, 10);
  if (Number.isInteger(n) && String(n) === raw.trim()) return n;
  let h = 2166136261; // FNV-1a, so shared seed words work too
  for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const seed = parseSeed(params.get('seed'));
const ascension = Math.max(0, Math.min(10, Number.parseInt(params.get('asc') ?? '0', 10) || 0));

let canvas = document.getElementById('game');
if (!canvas) {
  canvas = document.createElement('canvas');
  canvas.id = 'game';
  document.body.appendChild(canvas);
}
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const state = createRun(seed, ascension);
if (shot) {
  applyShot(state, shot);
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
}
window.__bellfoundry = state;

function fit() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (W / rect.width);
  const y = (event.clientY - rect.top) * (H / rect.height);
  handleClick(state, x, y);
});

window.addEventListener('keydown', (event) => {
  if ([' ', 'Enter', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  if (!event.repeat) handleKey(state, event.key);
});

// Cosmetic motion only: rings expand, damage numbers rise and fade. Rules
// never wait on this clock, and shot mode holds it still for the camera.
function advanceFx(dt) {
  const c = state.combat;
  if (!c) return;
  if (Array.isArray(c.rings)) {
    for (const ring of c.rings) { ring.r = (ring.r || 0) + dt * 300; ring.t = (ring.t || 0) + dt; }
    c.rings = c.rings.filter((ring) => ring.r < (ring.maxR || 240));
  }
  if (Array.isArray(c.floaters)) {
    for (const f of c.floaters) { f.t = (f.t || 0) + dt; f.y = (f.y || 0) - dt * 34; }
    c.floaters = c.floaters.filter((f) => f.t < 1.4);
  }
}

let last = performance.now();
let painted = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!shot) {
    state.time += dt;
    advanceFx(dt);
    checkCombatEnd(state); // safety net if a fight ended outside input
  }
  draw(ctx, state);
  if (shot && ++painted >= 2) window.__shotReady = true;
}
requestAnimationFrame(frame);
