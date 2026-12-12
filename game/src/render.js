// render.js - every screen of BELLFOUNDRY, painted on canvas 2D.
//
// Visual direction (gemini-frontend-design): one committed palette drawn
// from the subject's materials - deep teal-black floodwater, molten
// bronze/gold, bone-white text, signal-red intents. Two font families only
// (Georgia display + system sans), tabular numbers, no text under 13px at
// 1280 wide, card text 15px+. Painted depth: layered foundry silhouettes,
// hanging bells, god-ray shafts, a water reflection band - never flat.
//
// Accessibility (a11y-debugging, applied manually - no DevTools MCP here):
// contrast pairs are listed in cards-ui.js and all clear WCAG AA 4.5:1;
// every button registers a hit box at least 48px tall (most are 56-72px);
// critical numbers (intent amount, HP, energy) are text, never emoji-only.
// The cover frame must read at 200px: 5-card fan + gold Echo rings + red
// intent numbers + HP/energy + map strip + count strip, all oversized.

import { W, H, PALETTE, COUNT_STRIP } from './config.js';
import { drawCard, drawHand, resolveCard, INK, BONE, GOLD, BRONZE, SIGNAL_RED, INTENT_RED } from './cards-ui.js';
import { relicById } from './relics.js';
import { EVENTS } from './events.js';

// Brightened text-safe variants win over the base palette: config red/gold
// are fills, these are the same hues lifted to clear 4.5:1 as text on dark.
const P = Object.assign({}, PALETTE || {}, {
  bg: '#04181C', deep: '#020E11', bronze: BRONZE, gold: GOLD,
  bone: BONE, muted: '#CFC3A8', red: SIGNAL_RED, intent: INTENT_RED, ink: INK,
});

const COUNT = COUNT_STRIP || '72 CARDS · 24 ENEMIES · 3 ACTS · 30 RELICS · 12 EVENTS · ASCENSION 10';
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const GROUND_Y = 452;

// ---------- small helpers ----------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, opts = {}) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = 'middle';
  const family = opts.serif ? "Georgia, 'Times New Roman', serif" : 'system-ui, sans-serif';
  ctx.font = `${opts.weight || 700} ${Math.max(13, size)}px ${family}`;
  try { ctx.fontVariantNumeric = 'tabular-nums'; } catch (e) { /* older canvas */ }
  if (opts.shadow) { ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 6; }
  ctx.fillText(String(str), x, y);
  ctx.restore();
}

function wrap(ctx, str, maxWidth, size, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  const words = String(str || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines;
}

// Deterministic pseudo-random from an integer seed (screenshot-stable).
function prand(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function resolveRelic(entry) {
  if (!entry) return null;
  if (typeof entry === 'object') return entry;
  if (typeof relicById === 'function') return relicById(entry);
  if (relicById && typeof relicById.get === 'function') return relicById.get(entry);
  return relicById ? relicById[entry] : null;
}

function resolveEvent(state) {
  const ev = state.event;
  if (!ev) return null;
  if (ev.choices || ev.name || ev.title) return ev; // run.js spreads the def in
  const defId = ev.defId || ev.id;
  if (Array.isArray(EVENTS)) return EVENTS.find((e) => e && e.id === defId) || null;
  if (EVENTS && typeof EVENTS.get === 'function') return EVENTS.get(defId);
  return EVENTS ? EVENTS[defId] : null;
}

// Draw a button and register its hit box. Height floored at 52px so the
// 48px tap-target rule always holds. kind: 'primary' | 'ghost' | 'danger'.
function button(ctx, state, x, y, w, h, label, action, arg, kind = 'primary', sub = '') {
  h = Math.max(52, h);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 12);
  if (kind === 'primary') {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#E8B85A');
    g.addColorStop(1, '#B57F26');
    ctx.fillStyle = g;
  } else if (kind === 'danger') {
    ctx.fillStyle = P.intent;
  } else {
    ctx.fillStyle = 'rgba(4,24,28,0.92)';
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = kind === 'ghost' ? P.bronze : '#3A2708';
  ctx.stroke();
  ctx.restore();
  const fg = kind === 'primary' ? P.ink : P.bone; // ink on bronze ~7:1, bone on dark/red ~9:1+
  if (sub) {
    text(ctx, label, x + w / 2, y + h / 2 - 13, 21, fg, { weight: 800 });
    text(ctx, sub, x + w / 2, y + h / 2 + 15, 15, fg, { weight: 600 });
  } else {
    text(ctx, label, x + w / 2, y + h / 2 + 1, 21, fg, { weight: 800 });
  }
  state.buttons.push({ x, y, w, h, label, action, arg });
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 24;
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(3,20,24,0.94)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = P.bronze;
  ctx.stroke();
  ctx.restore();
}

function plate(ctx, x, y, w, h) {
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(2,14,17,0.88)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(201,150,60,0.8)';
  ctx.stroke();
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.save();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.75)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(246,238,220,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const fw = Math.max(0, Math.min(1, frac || 0)) * (w - 4);
  if (fw > 2) {
    rr(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

// ---------- painted background ----------

function actPalette(act) {
  if (act >= 3) return { sky: '#160B10', mid: '#2A1216', far: '#1C0E14', ray: 'rgba(255,150,90,0.10)', water: '#1E0E12' };
  if (act === 2) return { sky: '#06121E', mid: '#0C2436', far: '#081A28', ray: 'rgba(140,210,255,0.10)', water: '#081A26' };
  return { sky: '#04181C', mid: '#0B3238', far: '#062228', ray: 'rgba(255,215,106,0.10)', water: '#06262C' };
}

function drawBellSilhouette(ctx, cx, topY, s, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.05);
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, topY); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.42, topY + s * 0.86);
  ctx.quadraticCurveTo(cx - s * 0.40, topY + s * 0.06, cx, topY - s * 0.06);
  ctx.quadraticCurveTo(cx + s * 0.40, topY + s * 0.06, cx + s * 0.42, topY + s * 0.86);
  ctx.lineTo(cx + s * 0.54, topY + s);
  ctx.lineTo(cx - s * 0.54, topY + s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath(); ctx.arc(cx, topY + s * 1.14, s * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, state) {
  const pal = actPalette(state.act || 1);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, pal.sky);
  sky.addColorStop(0.62, pal.mid);
  sky.addColorStop(1, P.deep);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Far foundry arches.
  ctx.fillStyle = pal.far;
  for (let i = 0; i < 7; i++) {
    const ax = i * 200 - 40;
    ctx.beginPath();
    ctx.moveTo(ax, GROUND_Y);
    ctx.lineTo(ax, 210);
    ctx.quadraticCurveTo(ax + 85, 110, ax + 170, 210);
    ctx.lineTo(ax + 170, GROUND_Y);
    ctx.lineTo(ax + 132, GROUND_Y);
    ctx.lineTo(ax + 132, 235);
    ctx.quadraticCurveTo(ax + 85, 165, ax + 38, 235);
    ctx.lineTo(ax + 38, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  // Furnace glow windows in the far layer.
  for (let i = 0; i < 26; i++) {
    ctx.save();
    ctx.globalAlpha = 0.25 + prand(i * 3 + 3) * 0.5;
    ctx.fillStyle = '#E8893A';
    ctx.fillRect(prand(i * 3 + 1) * W, 150 + prand(i * 3 + 2) * 250, 7, 11);
    ctx.restore();
  }
  // God-ray shafts from the broken roof.
  ctx.save();
  ctx.fillStyle = pal.ray;
  for (let i = 0; i < 4; i++) {
    const rx = 180 + i * 300 + prand(i + 40) * 90;
    ctx.beginPath();
    ctx.moveTo(rx, 0); ctx.lineTo(rx + 90, 0);
    ctx.lineTo(rx + 300, GROUND_Y); ctx.lineTo(rx + 60, GROUND_Y);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Hanging bells, two depth layers.
  for (let i = 0; i < 6; i++) {
    drawBellSilhouette(ctx, 90 + i * 220 + prand(i + 7) * 60, 60 + prand(i + 13) * 70,
      64 + prand(i + 21) * 40, pal.far, 0.95);
  }
  for (let i = 0; i < 4; i++) {
    drawBellSilhouette(ctx, 200 + i * 320 + prand(i + 31) * 70, 26 + prand(i + 37) * 40,
      110 + prand(i + 41) * 50, '#02090B', 0.9);
  }
  // Mid columns framing the stage.
  ctx.fillStyle = '#031114';
  [0, 58, W - 92, W - 34].forEach((cx) => ctx.fillRect(cx, 0, 34, GROUND_Y + 40));
  ctx.fillStyle = 'rgba(201,150,60,0.35)';
  [58, W - 92].forEach((cx) => ctx.fillRect(cx + 32, 0, 2, GROUND_Y + 40));

  // Floodwater band with reflection streaks.
  const water = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  water.addColorStop(0, pal.water);
  water.addColorStop(0.25, '#04141A');
  water.addColorStop(1, '#01070A');
  ctx.fillStyle = water;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = 'rgba(255,215,106,0.5)';
  ctx.fillRect(0, GROUND_Y, W, 2);
  for (let i = 0; i < 70; i++) {
    ctx.save();
    ctx.globalAlpha = 0.10 + prand(i * 5 + 5) * 0.30;
    ctx.fillStyle = i % 4 === 0 ? '#E8893A' : '#9AD8CE';
    ctx.fillRect(prand(i * 5 + 2) * W, GROUND_Y + 8 + prand(i * 5 + 3) * 190,
      18 + prand(i * 5 + 4) * 70, 2.5);
    ctx.restore();
  }
  // Stage plinth the fighters stand on.
  ctx.save();
  ctx.fillStyle = 'rgba(2,12,15,0.85)';
  ctx.beginPath();
  ctx.ellipse(W / 2, GROUND_Y + 16, 560, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,150,60,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// ---------- figures ----------

function eyes(ctx, x, y, gap, r, color) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  [-gap / 2, gap / 2].forEach((dx) => {
    ctx.beginPath(); ctx.arc(x + dx, y, r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

// Bold silhouettes, one per enemy shape. (x, y) = ground centre, s = scale.
function drawEnemyFigure(ctx, e, x, y, s) {
  const shape = String(e.shape || 'bell').toLowerCase();
  const body = ctx.createLinearGradient(x, y - 220 * s, x, y);
  body.addColorStop(0, '#16424A');
  body.addColorStop(1, '#04181C');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = body;
  ctx.strokeStyle = 'rgba(232,184,90,0.85)';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  const fillStroke = () => { ctx.fill(); ctx.stroke(); };

  if (shape === 'crab') {
    ctx.lineWidth = 9; ctx.strokeStyle = '#0B3238'; ctx.lineCap = 'round';
    [-1, 1].forEach((d) => {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(d * 62, -52 + i * 8);
        ctx.lineTo(d * (118 + i * 14), -26 + i * 16);
        ctx.lineTo(d * (132 + i * 16), 0);
        ctx.stroke();
      }
    });
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(232,184,90,0.85)';
    ctx.beginPath(); ctx.ellipse(0, -72, 96, 58, 0, 0, Math.PI * 2); fillStroke();
    [-1, 1].forEach((d) => {
      ctx.beginPath(); ctx.arc(d * 128, -118, 40, 0, Math.PI * 2); fillStroke();
      ctx.beginPath();
      ctx.moveTo(d * 128, -158); ctx.lineTo(d * 168, -196); ctx.lineTo(d * 146, -128);
      ctx.closePath(); fillStroke();
    });
    ctx.strokeStyle = 'rgba(232,184,90,0.5)';
    ctx.beginPath(); ctx.arc(0, -72, 58, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    eyes(ctx, 0, -104, 52, 7, '#FFD76A');
  } else if (shape === 'eel') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0E3A42'; ctx.lineWidth = 52;
    ctx.beginPath();
    ctx.moveTo(-120, -16);
    ctx.quadraticCurveTo(-40, -120, 30, -66);
    ctx.quadraticCurveTo(84, -24, 78, -128);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,184,90,0.55)'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-120, -34);
    ctx.quadraticCurveTo(-40, -138, 30, -84);
    ctx.quadraticCurveTo(84, -42, 78, -146);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(84, -150, 44, 34, -0.4, 0, Math.PI * 2); fillStroke();
    ctx.fillStyle = '#F6EEDC';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(96 + i * 12, -128); ctx.lineTo(102 + i * 12, -106); ctx.lineTo(108 + i * 12, -128);
      ctx.closePath(); ctx.fill();
    }
    eyes(ctx, 78, -162, 34, 6, '#FF7A6B');
  } else if (shape === 'choir') {
    [-78, 0, 78].forEach((dx, i) => {
      const hgt = i === 1 ? 232 : 196;
      ctx.beginPath();
      ctx.moveTo(dx - 46, 0);
      ctx.quadraticCurveTo(dx - 40, -hgt * 0.72, dx, -hgt);
      ctx.quadraticCurveTo(dx + 40, -hgt * 0.72, dx + 46, 0);
      ctx.quadraticCurveTo(dx, 14, dx - 46, 0);
      fillStroke();
      ctx.fillStyle = '#02090B';
      ctx.beginPath(); ctx.ellipse(dx, -hgt + 34, 21, 27, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      eyes(ctx, dx, -hgt + 30, 18, 4.5, '#FFD76A');
      ctx.save();
      ctx.strokeStyle = 'rgba(255,215,106,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(dx, -hgt + 78, 15, 0, Math.PI); ctx.stroke();
      ctx.restore();
    });
  } else if (shape === 'golem') {
    rr(ctx, -72, -196, 144, 140, 18); fillStroke();
    rr(ctx, -40, -258, 80, 66, 12); fillStroke();
    [-1, 1].forEach((d) => {
      rr(ctx, d > 0 ? 74 : -128, -190, 54, 128, 16); fillStroke();
      ctx.beginPath(); ctx.arc(d * 101, -44, 34, 0, Math.PI * 2); fillStroke();
      rr(ctx, d > 0 ? 12 : -62, -58, 50, 58, 10); fillStroke();
    });
    ctx.save();
    ctx.strokeStyle = '#FF9A3C'; ctx.lineWidth = 4;
    ctx.shadowColor = '#FF9A3C'; ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-30, -170); ctx.lineTo(6, -128); ctx.lineTo(-14, -92); ctx.lineTo(26, -64);
    ctx.stroke();
    ctx.restore();
    eyes(ctx, 0, -228, 40, 7, '#FF9A3C');
  } else if (shape === 'wraith') {
    ctx.beginPath();
    ctx.moveTo(-64, 0);
    ctx.quadraticCurveTo(-84, -150, -30, -216);
    ctx.quadraticCurveTo(0, -252, 34, -214);
    ctx.quadraticCurveTo(84, -146, 62, 0);
    ctx.quadraticCurveTo(40, -26, 20, 0);
    ctx.quadraticCurveTo(0, -26, -20, 0);
    ctx.quadraticCurveTo(-42, -26, -64, 0);
    fillStroke();
    ctx.fillStyle = '#01070A';
    ctx.beginPath(); ctx.ellipse(2, -196, 30, 40, 0, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, 2, -202, 28, 6, '#9AD8CE');
    ctx.strokeStyle = 'rgba(154,216,206,0.7)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    [-1, 1].forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(d * 52, -120);
      ctx.quadraticCurveTo(d * 104, -96, d * 112, -52);
      ctx.stroke();
    });
  } else if (shape === 'slug') {
    ctx.beginPath();
    ctx.moveTo(-128, 0);
    ctx.quadraticCurveTo(-130, -72, -40, -88);
    ctx.quadraticCurveTo(70, -104, 112, -52);
    ctx.quadraticCurveTo(134, -20, 118, 0);
    ctx.closePath(); fillStroke();
    ctx.strokeStyle = 'rgba(232,184,90,0.8)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    [-24, 26].forEach((dx) => {
      ctx.beginPath();
      ctx.moveTo(84 + dx * 0.4, -84);
      ctx.quadraticCurveTo(96 + dx, -140, 104 + dx, -168);
      ctx.stroke();
      ctx.fillStyle = '#FFD76A';
      ctx.beginPath(); ctx.arc(104 + dx, -174, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#201405';
      ctx.beginPath(); ctx.arc(104 + dx, -174, 4.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(154,216,206,0.5)';
    [-70, -16, 38].forEach((dx, i) => {
      ctx.beginPath(); ctx.arc(dx, -52 - i * 8, 13 - i * 2, 0, Math.PI * 2); ctx.fill();
    });
  } else if (shape === 'knight') {
    ctx.beginPath();
    ctx.moveTo(-52, 0); ctx.lineTo(-44, -150); ctx.lineTo(44, -150); ctx.lineTo(52, 0);
    ctx.closePath(); fillStroke();
    ctx.beginPath(); ctx.arc(0, -186, 46, Math.PI, 0); ctx.lineTo(46, -146); ctx.lineTo(-46, -146);
    ctx.closePath(); fillStroke();
    ctx.fillStyle = INTENT_RED;
    ctx.beginPath();
    ctx.moveTo(0, -232);
    ctx.quadraticCurveTo(70, -252, 92, -196);
    ctx.quadraticCurveTo(48, -214, 6, -206);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#01070A';
    ctx.fillRect(-32, -192, 64, 10);
    eyes(ctx, 0, -187, 34, 4.5, '#FF7A6B');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-118, -158); ctx.lineTo(-58, -158); ctx.lineTo(-58, -66);
    ctx.quadraticCurveTo(-88, -30, -118, -66);
    ctx.closePath(); fillStroke();
    ctx.strokeStyle = '#E8B85A'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-88, -150); ctx.lineTo(-88, -58); ctx.stroke();
    ctx.strokeStyle = '#D8DEE2'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(66, -120); ctx.lineTo(128, -206); ctx.stroke();
    ctx.strokeStyle = '#E8B85A'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(48, -104); ctx.lineTo(84, -136); ctx.stroke();
  } else {
    // bell (default + bosses): a drowned bell with rope arms.
    ctx.lineWidth = 10; ctx.strokeStyle = '#0B3238'; ctx.lineCap = 'round';
    [-1, 1].forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(d * 78, -128);
      ctx.quadraticCurveTo(d * 140, -92, d * 132, -30);
      ctx.stroke();
      ctx.fillStyle = '#16424A';
      ctx.beginPath(); ctx.arc(d * 132, -24, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(232,184,90,0.85)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.lineWidth = 10; ctx.strokeStyle = '#0B3238';
    });
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(232,184,90,0.9)';
    const bellGrad = ctx.createLinearGradient(0, -260, 0, 0);
    bellGrad.addColorStop(0, '#8A5A1C');
    bellGrad.addColorStop(0.55, '#5E3E12');
    bellGrad.addColorStop(1, '#2E1D06');
    ctx.fillStyle = bellGrad;
    ctx.beginPath();
    ctx.moveTo(-92, -26);
    ctx.quadraticCurveTo(-88, -196, 0, -238);
    ctx.quadraticCurveTo(88, -196, 92, -26);
    ctx.lineTo(112, 2);
    ctx.lineTo(-112, 2);
    ctx.closePath(); fillStroke();
    ctx.strokeStyle = 'rgba(255,215,106,0.75)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-88, -64); ctx.quadraticCurveTo(0, -40, 88, -64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-72, -168); ctx.quadraticCurveTo(0, -146, 72, -168); ctx.stroke();
    ctx.strokeStyle = 'rgba(2,9,11,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, -228); ctx.lineTo(10, -176); ctx.lineTo(38, -132); ctx.lineTo(18, -84);
    ctx.stroke();
    ctx.fillStyle = '#E8B85A';
    ctx.beginPath(); ctx.arc(0, 16, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3A2708'; ctx.lineWidth = 3; ctx.stroke();
    eyes(ctx, 0, -128, 56, 8, '#FF7A6B');
  }
  ctx.restore();
}

function drawPlayer(ctx, state, x, y) {
  ctx.save();
  ctx.translate(x, y);
  const cloak = ctx.createLinearGradient(0, -220, 0, 0);
  cloak.addColorStop(0, '#7A4D12');
  cloak.addColorStop(1, '#2E1D06');
  ctx.fillStyle = cloak;
  ctx.strokeStyle = 'rgba(255,215,106,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-54, 0);
  ctx.quadraticCurveTo(-58, -140, -26, -196);
  ctx.quadraticCurveTo(0, -228, 28, -196);
  ctx.quadraticCurveTo(58, -138, 54, 0);
  ctx.quadraticCurveTo(0, 14, -54, 0);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#120B04';
  ctx.beginPath(); ctx.ellipse(2, -186, 27, 34, 0, 0, Math.PI * 2); ctx.fill();
  eyes(ctx, 2, -190, 24, 5, '#FFD76A');
  ctx.strokeStyle = '#D8B878'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(40, -128); ctx.lineTo(96, -196); ctx.stroke();
  ctx.fillStyle = '#E8B85A'; ctx.strokeStyle = '#3A2708'; ctx.lineWidth = 2.5;
  rr(ctx, 72, -232, 58, 40, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.65)'; ctx.lineWidth = 3;
  [30, 52].forEach((r) => {
    ctx.beginPath(); ctx.arc(101, -212, r, -0.9, 0.9); ctx.stroke();
  });
  ctx.fillStyle = '#C9963C';
  ctx.beginPath();
  ctx.moveTo(-66, -66);
  ctx.quadraticCurveTo(-64, -104, -48, -110);
  ctx.quadraticCurveTo(-32, -104, -30, -66);
  ctx.lineTo(-24, -56); ctx.lineTo(-72, -56);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  const hp = state.hp ?? 0;
  const maxHp = state.maxHp ?? 1;
  plate(ctx, x - 86, y + 22, 172, 62);
  text(ctx, `HP ${hp}/${maxHp}`, x, y + 42, 22, hp <= maxHp * 0.3 ? P.red : P.bone, { weight: 800 });
  text(ctx, state.block > 0 ? `BLOCK ${state.block}` : 'THE FOUNDER', x, y + 66, 14, P.gold, { weight: 700 });
  bar(ctx, x - 72, y + 76, 144, 10, hp / maxHp, hp <= maxHp * 0.3 ? INTENT_RED : '#3FA66A');
}

// Intent bubble: red pill, amount as TEXT (never emoji-only). Long flavour
// labels from enemies.js ("Claw Snap 10") are shortened to the kind word so
// the number stays the loudest thing in the frame.
function drawIntent(ctx, e, x, y) {
  const intent = e.intent || {};
  const kind = String(intent.kind || 'attack').toLowerCase();
  const amt = intent.amt ?? intent.amount ?? intent.value ?? intent.dmg;
  let glyph = '⚔';
  let main = amt != null && amt !== 0 ? String(amt) : '';
  let label = 'ATK';
  if (kind.includes('block') || kind.includes('defend') || kind.includes('shield')) {
    glyph = '🛡'; label = 'BLOCK';
  } else if (kind.includes('buff') || kind.includes('strength') || kind === 'str') {
    glyph = '☠'; main = amt ? `+${amt}` : ''; label = 'STR';
  } else if (kind.includes('debuff') || kind.includes('curse') || kind.includes('weak')) {
    glyph = '☠'; label = 'CURSE';
  } else if (kind.includes('heal')) {
    glyph = '+'; label = 'HEAL';
  } else if (kind.includes('sleep') || kind.includes('stun') || kind.includes('wait')) {
    glyph = '…'; main = ''; label = 'WAITING';
  }
  const labelText = [glyph, main, label].filter(Boolean).join(' ');
  ctx.save();
  ctx.font = '800 26px system-ui, sans-serif';
  const tw = Math.max(96, ctx.measureText(labelText).width + 36);
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 10;
  rr(ctx, x - tw / 2, y - 26, tw, 52, 26);
  ctx.fillStyle = P.intent;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = P.bone;
  ctx.stroke();
  ctx.restore();
  text(ctx, labelText, x, y + 1, 26, P.bone, { weight: 800 });
}

function statusLine(e) {
  const bits = [];
  if (e.block > 0) bits.push(`BLOCK ${e.block}`);
  if (e.str > 0) bits.push(`STR +${e.str}`);
  if (e.weak > 0) bits.push(`WEAK ${e.weak}`);
  if (e.vuln > 0) bits.push(`VULN ${e.vuln}`);
  return bits.join(' · ');
}

// ---------- shared HUD ----------

function bossDistance(state) {
  const nodes = (state.map && state.map.nodes) || [];
  if (!nodes.length) return null;
  const maxRow = Math.max(...nodes.map((n) => n.row || 0));
  const cur = nodes.find((n) => n.id === (state.map && state.map.currentId));
  const row = cur ? cur.row : Math.max(0, (state.room || 1) - 1);
  return Math.max(0, maxRow - row);
}

function roomTotal(state) {
  const nodes = (state.map && state.map.nodes) || [];
  return nodes.length ? Math.max(...nodes.map((n) => (n.row || 0) + 1)) : 15;
}

function drawTopBar(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,12,15,0.92)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = P.bronze;
  ctx.fillRect(0, 56, W, 2.5);
  ctx.restore();
  const act = ROMAN[(state.act || 1) - 1] || String(state.act || 1);
  const bossIn = bossDistance(state);
  const left = `ACT ${act} · ROOM ${state.room || 1}/${roomTotal(state)}` +
    (bossIn != null ? ` · BOSS IN ${bossIn}` : '');
  text(ctx, left, 24, 29, 21, P.bone, { align: 'left', weight: 800, shadow: true });

  const hp = state.hp ?? 0;
  const maxHp = state.maxHp ?? 1;
  text(ctx, `HP ${hp}/${maxHp}`, W / 2 - 118, 29, 22, hp <= maxHp * 0.3 ? P.red : P.bone, { align: 'right', weight: 800 });
  bar(ctx, W / 2 - 104, 19, 208, 20, hp / maxHp, hp <= maxHp * 0.3 ? INTENT_RED : '#3FA66A');
  if (state.block > 0) text(ctx, `BLOCK ${state.block}`, W / 2 + 118, 29, 18, '#9AD8CE', { align: 'left', weight: 800 });

  text(ctx, `${state.gold ?? 0} GOLD · DECK ${(state.deck || []).length}`,
    W - 24, 29, 20, P.gold, { align: 'right', weight: 800 });
}

function drawRelicRow(ctx, state, x, y, alignRight) {
  const relics = (state.relics || []).map(resolveRelic).filter(Boolean);
  relics.slice(0, 12).forEach((relic, i) => {
    const cx = alignRight ? x - i * 42 : x + i * 42;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, y, 18, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(cx - 5, y - 6, 3, cx, y, 18);
    g.addColorStop(0, '#FFE9A8'); g.addColorStop(1, '#8A5A1C');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#3A2708'; ctx.stroke();
    ctx.restore();
    const glyph = relic.icon || relic.glyph || String(relic.name || '?').charAt(0).toUpperCase();
    text(ctx, glyph, cx, y + 1, 17, P.ink, { weight: 800 });
  });
  if (relics.length > 12) {
    text(ctx, `+${relics.length - 12}`, alignRight ? x - 12 * 42 : x + 12 * 42, y, 16, P.bone, { weight: 800 });
  }
}

function drawCountStrip(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,10,13,0.95)';
  ctx.fillRect(0, H - 28, W, 28);
  ctx.fillStyle = P.bronze;
  ctx.fillRect(0, H - 28, W, 2);
  ctx.restore();
  text(ctx, COUNT, W / 2, H - 13, 16, P.muted, { weight: 700 });
}

// Mini map strip: the road ahead as dots, visited lit bronze, boss bell last.
function drawMiniMap(ctx, state, x, y) {
  const nodes = (state.map && state.map.nodes) || [];
  if (!nodes.length) return;
  const rows = [...new Set(nodes.map((n) => n.row || 0))].sort((a, b) => a - b);
  const step = Math.min(24, 336 / Math.max(1, rows.length - 1));
  rows.forEach((row, i) => {
    const rowNodes = nodes.filter((n) => (n.row || 0) === row);
    const isBoss = rowNodes.some((n) => String(n.type).toLowerCase().includes('boss'));
    const visited = rowNodes.some((n) => n.visited || n.done);
    const current = rowNodes.some((n) => n.id === state.map.currentId);
    const cx = x + i * step;
    if (i > 0) {
      ctx.save();
      ctx.strokeStyle = visited ? P.gold : 'rgba(207,195,168,0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - step, y); ctx.lineTo(cx, y); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, y, isBoss ? 13 : 8, 0, Math.PI * 2);
    ctx.fillStyle = current ? P.gold : visited ? P.bronze : '#0B3238';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isBoss ? P.red : P.bone;
    ctx.stroke();
    ctx.restore();
    if (isBoss) text(ctx, 'BOSS', cx, y - 24, 13, P.red, { weight: 800 });
  });
}

// ---------- combat ----------

const SHAPE_H = { crab: 200, eel: 190, bell: 262, choir: 238, golem: 262, wraith: 256, slug: 190, knight: 256 };

function drawRings(ctx, combat) {
  (combat.rings || []).forEach((ring) => {
    const maxR = ring.maxR || 240;
    const fade = Math.max(0, 1 - (ring.r || 0) / maxR);
    ctx.save();
    [1, 0.72, 0.45].forEach((k, i) => {
      ctx.globalAlpha = fade * (0.95 - i * 0.25);
      ctx.strokeStyle = i === 0 ? '#FFD76A' : '#C9963C';
      ctx.lineWidth = 6 - i * 1.5;
      ctx.shadowColor = 'rgba(255,215,106,0.8)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(ring.x || 0, ring.y || 0, Math.max(4, (ring.r || 30) * k), 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  });
}

function drawFloaters(ctx, combat) {
  (combat.floaters || []).forEach((f) => {
    const t = f.t || 0;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, 1.15 - t / 1.4));
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(2,10,13,0.9)';
    ctx.strokeText(String(f.text || ''), f.x || 0, f.y || 0);
    ctx.fillStyle = f.color || GOLD;
    ctx.fillText(String(f.text || ''), f.x || 0, f.y || 0);
    ctx.restore();
  });
}

function drawCombat(ctx, state) {
  const c = state.combat || { enemies: [], hand: [] };
  drawTopBar(ctx, state);
  drawMiniMap(ctx, state, 40, 88);
  drawRelicRow(ctx, state, W - 46, 88, true);

  // Echo ribbon, top centre: the mechanic-as-line, always on screen.
  const echo = c.echo || 0;
  plate(ctx, 420, 66, 400, 46);
  const echoText = echo >= 3 ? `ECHO ×${echo} · NEXT CARD -1⚡ +${echo} DMG`
    : echo >= 2 ? `ECHO ×${echo} · NEXT CARD -1⚡`
    : echo === 1 ? 'ECHO ×1 · RING AGAIN TO DISCOUNT'
    : 'ECHO ×0 · PLAY A CARD TO RING';
  text(ctx, echoText, 620, 90, 20, P.gold, { weight: 800 });

  // Choir meter, top-left under the map strip: the rival, in signal red.
  const choirMax = c.choirMax || 8;
  const wakesIn = Math.max(0, choirMax - (c.choir || 0));
  plate(ctx, 24, 116, 336, 56);
  text(ctx, wakesIn === 0 ? 'THE CHOIR IS AWAKE' : `CHOIR WAKES IN ${wakesIn} RING${wakesIn === 1 ? '' : 'S'}`,
    192, 136, 20, P.red, { weight: 800 });
  bar(ctx, 44, 150, 296, 12, (c.choir || 0) / choirMax, INTENT_RED);

  // No log line here: it collided with enemy names under the ribbon; the
  // Echo ribbon + Choir meter already carry the turn's state.

  drawRings(ctx, c);
  drawPlayer(ctx, state, 185, 438);

  // Enemies, big, with intent bubble, name/status, HP bar + numbers.
  const enemies = c.enemies || [];
  enemies.forEach((e, i) => {
    if (e.hp <= 0) return;
    const x = e.x || (640 + i * 190);
    const ground = c.isBoss && i === 0 ? 452 : 438;
    const s = Math.min(1.38, (e.scale || 1) * 0.9);
    const figH = (SHAPE_H[String(e.shape || 'bell').toLowerCase()] || 240) * s;
    if (c.selected != null && c.selected >= 0 && !c.over) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,215,106,0.85)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.ellipse(x, ground + 6, 118 * s, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawEnemyFigure(ctx, e, x, ground, s);
    const intentY = Math.max(150, ground - figH - 36);
    drawIntent(ctx, e, x, intentY);
    text(ctx, String(e.name || 'Enemy').toUpperCase(), x, intentY - 44, 17, P.bone, { weight: 800, shadow: true });
    // HP bar with numbers (and status) inside, directly under the feet and
    // clear of the hand fan top edge.
    const status = statusLine(e);
    bar(ctx, x - 104, ground + 8, 208, 26, e.hp / (e.maxHp || 1),
      e.hp <= (e.maxHp || 1) * 0.3 ? INTENT_RED : '#B63A2E');
    text(ctx, `HP ${e.hp}/${e.maxHp}${status ? ' · ' + status : ''}`, x, ground + 22, 16, P.bone, { weight: 800, shadow: true });
    state.buttons.push({
      x: Math.round(x - 112), y: Math.round(intentY - 64),
      w: 224, h: Math.round(ground - intentY + 104),
      label: e.name || 'Enemy', action: 'enemy', arg: i,
    });
  });

  drawFloaters(ctx, c);

  // Energy orbs + counter, bottom-left, oversized for the 200px gate.
  const energy = c.energy ?? 0;
  const maxEnergy = c.maxEnergy ?? 3;
  text(ctx, `ENERGY ⚡${energy}/${maxEnergy}`, 28, 592, 21, P.gold, { align: 'left', weight: 800, shadow: true });
  for (let i = 0; i < maxEnergy; i++) {
    const cx = 56 + i * 54;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, 634, 23, 0, Math.PI * 2);
    if (i < energy) {
      const g = ctx.createRadialGradient(cx - 7, 626, 4, cx, 634, 23);
      g.addColorStop(0, '#FFE9A8'); g.addColorStop(1, '#B57F26');
      ctx.fillStyle = g;
      ctx.shadowColor = 'rgba(255,215,106,0.8)'; ctx.shadowBlur = 14;
    } else {
      ctx.fillStyle = 'rgba(4,24,28,0.9)';
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = i < energy ? '#3A2708' : 'rgba(207,195,168,0.6)';
    ctx.stroke();
    ctx.restore();
    text(ctx, '⚡', cx, 635, 20, i < energy ? P.ink : P.muted, { weight: 800 });
  }
  text(ctx, `DRAW ${(c.drawPile || []).length}`, 28, 674, 16, P.bone, { align: 'left', weight: 700, shadow: true });

  // Potions (castings), three slots above the energy orbs.
  (state.potions || []).slice(0, 3).forEach((potion, i) => {
    const cx = 56 + i * 58;
    const cy = 548;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fillStyle = potion ? '#0C5563' : 'rgba(4,24,28,0.75)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = potion ? P.gold : 'rgba(207,195,168,0.45)';
    ctx.stroke();
    ctx.restore();
    text(ctx, potion ? '+' : '·', cx, cy + 1, 22, potion ? P.bone : P.muted, { weight: 800 });
    if (potion) {
      state.buttons.push({ x: cx - 26, y: cy - 26, w: 52, h: 52, label: potion.name || 'Potion', action: 'potion', arg: i });
    }
  });

  // End turn, big, bottom-right. Turn counter + discard beneath it.
  text(ctx, `TURN ${c.turn || 1}`, W - 114, 496, 18, P.muted, { weight: 800, shadow: true });
  if (!c.over) button(ctx, state, W - 212, 516, 188, 72, 'END TURN', 'endTurn', undefined, 'primary');
  text(ctx, `DISCARD ${(c.discard || []).length}`, W - 28, 618, 16, P.bone, { align: 'right', weight: 700, shadow: true });
  if (c.isBoss) text(ctx, 'BOSS', W - 114, 468, 20, P.red, { weight: 800, shadow: true });
  else if (c.isElite) text(ctx, '⚠ ELITE', W - 114, 468, 20, P.red, { weight: 800, shadow: true });

  drawHand(ctx, state);

  if (c.over) {
    ctx.save();
    ctx.fillStyle = 'rgba(2,10,13,0.55)';
    ctx.fillRect(0, 56, W, H - 84);
    ctx.restore();
    panel(ctx, W / 2 - 270, 210, 540, 230);
    text(ctx, 'VICTORY', W / 2, 272, 58, P.gold, { serif: true, weight: 700, shadow: true });
    text(ctx, 'The ring fades. The water settles.', W / 2, 322, 18, P.bone, { weight: 600 });
    button(ctx, state, W / 2 - 150, 352, 300, 64, 'CLAIM SPOILS', 'continue', undefined, 'primary');
  }
}

// ---------- title ----------

function drawTitle(ctx, state) {
  drawBellSilhouette(ctx, W / 2, 66, 210, 'rgba(2,9,11,0.85)', 1);
  ctx.save();
  [150, 215, 285].forEach((r, i) => {
    ctx.globalAlpha = 0.5 - i * 0.13;
    ctx.strokeStyle = '#C9963C';
    ctx.lineWidth = 5 - i;
    ctx.beginPath(); ctx.arc(W / 2, 196, r, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.restore();
  text(ctx, 'BELLFOUNDRY', W / 2, 196, 96, P.gold, { serif: true, weight: 700, shadow: true });
  text(ctx, 'Ring the Drowned Bell', W / 2, 262, 32, P.bone, { serif: true, weight: 600, shadow: true });
  text(ctx, 'Every card rings. Echo makes the next card cheaper and harder -',
    W / 2, 306, 19, P.muted, { weight: 600, shadow: true });
  text(ctx, 'but every ring wakes the Drowned Choir.',
    W / 2, 334, 19, P.muted, { weight: 600, shadow: true });
  button(ctx, state, W / 2 - 170, 372, 340, 72, 'BEGIN THE DESCENT', 'start', undefined, 'primary');
  const bits = [];
  if (state.ascension) bits.push(`ASCENSION ${state.ascension}`);
  if (state.seed != null) bits.push(`SEED ${state.seed}`);
  bits.push('KEYS 1-5 CARDS · E END TURN · M MAP');
  text(ctx, bits.join('  ·  '), W / 2, 472, 15, P.muted, { weight: 700, shadow: true });
  // A small fan of real starter cards along the bottom.
  const deck = state.deck || [];
  [0, 2, 4].forEach((deckIdx, i) => {
    const card = resolveCard(deck[deckIdx]);
    if (!card) return;
    ctx.save();
    ctx.translate(W / 2 + (i - 1) * 196, 592);
    ctx.rotate((i - 1) * 0.07);
    drawCard(ctx, -72, -102, 144, 204, card, {});
    ctx.restore();
  });
}

// ---------- map ----------

const NODE_STYLE = {
  combat: { glyph: '⚔', label: 'FIGHT', color: '#0B3238' },
  elite: { glyph: '⚠', label: 'ELITE - RELIC', color: '#5E1A14' },
  rest: { glyph: '🔥', label: 'REST-FORGE', color: '#6E450E' },
  shop: { glyph: '🛒', label: 'SHOP', color: '#0C5563' },
  event: { glyph: '?', label: 'EVENT', color: '#3A2A4A' },
  boss: { glyph: '🔔', label: 'BOSS', color: '#A31616' },
  treasure: { glyph: '◆', label: 'TREASURE', color: '#6E450E' },
};

function drawMap(ctx, state, interactive = true) {
  drawTopBar(ctx, state);
  drawRelicRow(ctx, state, W - 46, 88, true);
  const act = ROMAN[(state.act || 1) - 1] || String(state.act || 1);
  text(ctx, `ACT ${act} · ROOM ${state.room || 1}/${roomTotal(state)} · ASCENSION ${state.ascension || 0}`,
    40, 88, 22, P.bone, { align: 'left', weight: 800, shadow: true });
  if (state.message) {
    text(ctx, state.message, 40, 122, 16, P.muted, { align: 'left', weight: 600, shadow: true });
  }

  const nodes = (state.map && state.map.nodes) || [];
  if (!nodes.length) {
    text(ctx, 'No map yet. The water is still.', W / 2, 360, 22, P.bone, { weight: 700 });
    return;
  }
  const maxRow = Math.max(...nodes.map((n) => n.row || 0));
  const maxCol = Math.max(...nodes.map((n) => n.col || 0), 4);
  const pos = (n) => ({
    x: 300 + (n.col || 0) * (560 / Math.max(1, maxCol)),
    y: 640 - ((n.row || 0) / Math.max(1, maxRow)) * 492,
  });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const current = byId.get(state.map.currentId);
  const available = new Set(
    (current ? (current.next || []) : nodes.filter((n) => (n.row || 0) === 0).map((n) => n.id))
      .filter((id) => { const n = byId.get(id); return n && !n.done; }),
  );

  // Edges first: lit bronze where the road was walked, faint where it waits.
  nodes.forEach((n) => {
    const a = pos(n);
    (n.next || []).forEach((nextId) => {
      const m = byId.get(nextId);
      if (!m) return;
      const b = pos(m);
      const walked = (n.visited || n.done) && (m.visited || m.done);
      ctx.save();
      ctx.strokeStyle = walked ? P.gold : 'rgba(207,195,168,0.32)';
      ctx.lineWidth = walked ? 4.5 : 2.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
    });
  });

  nodes.forEach((n) => {
    const { x, y } = pos(n);
    const style = NODE_STYLE[String(n.type || 'combat').toLowerCase()] || NODE_STYLE.combat;
    const isCurrent = n.id === state.map.currentId;
    const isAvailable = available.has(n.id);
    const r = String(n.type).toLowerCase() === 'boss' ? 27 : 19;
    if (isAvailable) {
      ctx.save();
      ctx.strokeStyle = P.gold;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = 'rgba(255,215,106,0.9)';
      ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(x, y, r + 9, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = isCurrent ? P.gold : n.done ? '#6E450E' : n.visited ? P.bronze : style.color;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isAvailable || isCurrent ? P.bone : 'rgba(246,238,220,0.6)';
    ctx.stroke();
    ctx.restore();
    text(ctx, n.done ? '✓' : style.glyph, x, y + 1, r > 22 ? 24 : 18,
      isCurrent ? P.ink : P.bone, { weight: 800 });
    if (isAvailable || String(n.type).toLowerCase() === 'boss') {
      text(ctx, style.label, x + r + 14, y, 14,
        String(n.type).toLowerCase() === 'boss' ? P.red : P.gold,
        { align: 'left', weight: 800, shadow: true });
    }
    if (interactive && isAvailable) {
      // 56x56 hit box: comfortably over the 48px tap-target floor.
      state.buttons.push({ x: x - 28, y: y - 28, w: 56, h: 56, label: style.label, action: 'node', arg: n.id });
    }
  });

  // Legend, right side.
  const legend = ['combat', 'elite', 'rest', 'shop', 'event', 'boss'];
  panel(ctx, 1010, 150, 232, 300);
  text(ctx, 'THE ROAD UP', 1126, 182, 18, P.gold, { weight: 800 });
  legend.forEach((key, i) => {
    const style = NODE_STYLE[key];
    const y = 222 + i * 38;
    ctx.save();
    ctx.beginPath(); ctx.arc(1046, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = style.color; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(246,238,220,0.7)'; ctx.stroke();
    ctx.restore();
    text(ctx, style.glyph, 1046, y + 1, 15, P.bone, { weight: 800 });
    text(ctx, style.label, 1074, y, 15, P.bone, { align: 'left', weight: 700 });
  });
  text(ctx, 'Gold ring = you can', 1126, 462, 14, P.muted, { weight: 600 });
  text(ctx, 'enter this room now', 1126, 482, 14, P.muted, { weight: 600 });
}

// ---------- reward / rest / shop / event / summary ----------

function screenHeading(ctx, state, title, sub) {
  drawTopBar(ctx, state);
  drawRelicRow(ctx, state, W - 46, 88, true);
  text(ctx, title, W / 2, 104, 44, P.gold, { serif: true, weight: 700, shadow: true });
  if (sub) text(ctx, sub, W / 2, 142, 18, P.bone, { weight: 600, shadow: true });
}

function drawReward(ctx, state) {
  const reward = state.reward || { cards: [], gold: 0 };
  const relic = resolveRelic(reward.relic);
  screenHeading(ctx, state,
    reward.isBoss ? 'THE BELL IS YOURS' : reward.isElite ? 'ELITE SPOILS' : 'SPOILS OF THE RING',
    `+${reward.gold || 0} GOLD${relic ? ` · RELIC: ${String(relic.name).toUpperCase()}` : ''} · TAKE A CARD, OR SKIP FOR +5 GOLD`);
  const cards = (reward.cards || []).slice(0, 3);
  cards.forEach((entry, i) => {
    const card = resolveCard(entry);
    if (!card) return;
    const w = 216; const h = 307;
    const x = W / 2 + (i - (cards.length - 1) / 2) * 264 - w / 2;
    const y = 172;
    drawCard(ctx, x, y, w, h, card, {});
    button(ctx, state, x + 18, y + h + 14, w - 36, 56, 'TAKE', 'reward', i, 'primary');
    state.buttons.push({ x, y, w, h, label: card.name || 'Card', action: 'reward', arg: i });
  });
  button(ctx, state, W / 2 - 160, 596, 320, 60, 'SKIP +5 GOLD', 'reward', 'skip', 'ghost');
}

function drawRest(ctx, state) {
  const rest = state.rest || { heal: 12, relicCost: 20 };
  screenHeading(ctx, state, 'THE REST-FORGE',
    `HP ${state.hp}/${state.maxHp} · ${state.gold ?? 0} GOLD · ONE CHOICE, THEN THE ROAD`);
  drawBellSilhouette(ctx, 240, 210, 150, 'rgba(2,9,11,0.8)', 1);
  drawPlayer(ctx, state, 240, 520);
  const bx = 470; const bw = 560;
  button(ctx, state, bx, 196, bw, 84, `HEAL ${rest.heal || 12} HP`, 'restHeal', undefined, 'primary',
    `Rest by the forge. HP ${state.hp} to ${Math.min(state.maxHp, state.hp + (rest.heal || 12))}.`);
  button(ctx, state, bx, 300, bw, 84, 'UPGRADE A CARD', 'restUpgrade', undefined, 'primary',
    'Temper your dearest card. It rings harder from now on.');
  const cost = rest.relicCost || 20;
  button(ctx, state, bx, 404, bw, 84, `CAST A RELIC -${cost} GOLD`, 'restRelic', undefined,
    (state.gold ?? 0) >= cost ? 'primary' : 'ghost',
    (state.gold ?? 0) >= cost ? 'Pour bronze, gain a relic that bends the rules.' : `You hold ${state.gold ?? 0} gold. Not enough bronze.`);
  if (state.message) text(ctx, state.message, W / 2, 548, 17, P.muted, { weight: 600, shadow: true });
}

function drawShop(ctx, state) {
  const shop = state.shop || { cards: [], relic: null };
  screenHeading(ctx, state, 'THE SALVAGE STALL',
    `${state.gold ?? 0} GOLD IN HAND · EVERYTHING HERE WAS SOMEONE ELSE'S`);
  const cards = (shop.cards || []).slice(0, 4);
  cards.forEach((item, i) => {
    const card = resolveCard(item.id ?? item);
    if (!card) return;
    const w = 196; const h = 278;
    const x = W / 2 + (i - (cards.length - 1) / 2) * 238 - w / 2;
    const y = 166;
    drawCard(ctx, x, y, w, h, card, { dim: item.sold, affordable: (state.gold ?? 0) >= item.price });
    if (item.sold) {
      text(ctx, 'SOLD', x + w / 2, y + h / 2, 34, P.red, { weight: 800, shadow: true });
      button(ctx, state, x + 14, y + h + 12, w - 28, 54, 'SOLD', 'shopCard', i, 'ghost');
    } else {
      button(ctx, state, x + 14, y + h + 12, w - 28, 54, `BUY ${item.price} GOLD`, 'shopCard', i,
        (state.gold ?? 0) >= item.price ? 'primary' : 'ghost');
    }
  });
  const relicItem = shop.relic;
  const relic = relicItem ? resolveRelic(relicItem.id ?? relicItem) : null;
  if (relic) {
    panel(ctx, 300, 534, 520, 96);
    text(ctx, `RELIC: ${String(relic.name).toUpperCase()}`, 330, 562, 20, P.gold, { align: 'left', weight: 800 });
    wrap(ctx, relic.text || '', 460, 15).slice(0, 2).forEach((line, i) => {
      text(ctx, line, 330, 590 + i * 20, 15, P.bone, { align: 'left', weight: 600 });
    });
    if (relicItem.sold) {
      button(ctx, state, 846, 556, 200, 56, 'SOLD', 'shopRelic', undefined, 'ghost');
    } else {
      button(ctx, state, 846, 556, 200, 56, `BUY ${relicItem.price} GOLD`, 'shopRelic', undefined,
        (state.gold ?? 0) >= relicItem.price ? 'primary' : 'ghost');
    }
  }
  button(ctx, state, W - 252, 640, 220, 52, 'LEAVE THE STALL', 'shopLeave', undefined, 'ghost');
  if (state.message) text(ctx, state.message, 40, 666, 15, P.muted, { align: 'left', weight: 600, shadow: true });
}

function drawEvent(ctx, state) {
  const ev = resolveEvent(state) || { name: 'A Flooded Door', text: '', choices: [] };
  screenHeading(ctx, state, String(ev.name || ev.title || 'EVENT').toUpperCase(), '');
  panel(ctx, W / 2 - 420, 150, 840, 470);
  const bodyLines = wrap(ctx, ev.text || ev.desc || '', 740, 19).slice(0, 4);
  bodyLines.forEach((line, i) => {
    text(ctx, line, W / 2, 196 + i * 27, 19, P.bone, { weight: 600 });
  });
  const choicesY = 196 + bodyLines.length * 27 + 26;
  if (state.event && state.event.done) {
    wrap(ctx, state.event.result || state.message || '', 720, 19).slice(0, 3).forEach((line, i) => {
      text(ctx, line, W / 2, choicesY + 30 + i * 27, 19, P.gold, { weight: 700 });
    });
    button(ctx, state, W / 2 - 160, 516, 320, 64, 'BACK TO THE ROAD', 'continue', undefined, 'primary');
    return;
  }
  (ev.choices || []).slice(0, 4).forEach((choice, i) => {
    const label = typeof choice === 'string' ? choice : (choice.label || choice.text || 'Choose');
    const detail = typeof choice === 'object' ? (choice.detail || '') : '';
    button(ctx, state, W / 2 - 340, choicesY + i * 92, 680, 80, label, 'eventChoice', i,
      i === 0 ? 'primary' : 'ghost', detail);
  });
}

function drawSummary(ctx, state) {
  drawTopBar(ctx, state);
  const won = !!state.won;
  drawBellSilhouette(ctx, W / 2, 90, 170, 'rgba(2,9,11,0.85)', 1);
  text(ctx, won ? 'THE BELL RINGS TRUE' : 'THE WATER TAKES YOU', W / 2, 196, 56,
    won ? P.gold : P.red, { serif: true, weight: 700, shadow: true });
  text(ctx, won ? 'You rang the Drowned Bell and lived to hear it.'
    : 'Another apprentice, folded into the flood.',
    W / 2, 242, 19, P.bone, { weight: 600, shadow: true });
  const stats = state.stats || {};
  const rows = [
    ['ACT REACHED', `${ROMAN[(state.act || 1) - 1] || state.act} · ROOM ${state.room || 0}/${roomTotal(state)}`],
    ['ROOMS CLEARED', stats.roomsCleared ?? 0],
    ['FIGHTS WON', stats.fightsWon ?? 0],
    ['ELITES SLAIN', stats.elitesSlain ?? 0],
    ['CARDS TAKEN', stats.cardsTaken ?? 0],
    ['GOLD EARNED', stats.goldEarned ?? 0],
    ['DECK / RELICS', `${(state.deck || []).length} / ${(state.relics || []).length}`],
    ['ASCENSION · SEED', `${state.ascension || 0} · ${state.seed ?? '-'}`],
  ];
  panel(ctx, W / 2 - 320, 278, 640, 252);
  rows.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = W / 2 - 290 + col * 320;
    const y = 322 + row * 56;
    text(ctx, label, x, y - 12, 14, P.muted, { align: 'left', weight: 700 });
    text(ctx, String(value), x, y + 14, 24, P.bone, { align: 'left', weight: 800 });
  });
  drawRelicRow(ctx, state, W / 2 - ((Math.min(12, (state.relics || []).length) - 1) * 42) / 2, 562, false);
  button(ctx, state, W / 2 - 170, 596, 340, 64, 'RING AGAIN', 'restart', undefined, 'primary');
}

// ---------- entry point ----------

export function draw(ctx, state) {
  state.buttons = [];
  drawBackground(ctx, state);
  switch (state.screen) {
    case 'title': drawTitle(ctx, state); break;
    case 'map': drawMap(ctx, state, true); break;
    case 'reward': drawReward(ctx, state); break;
    case 'rest': drawRest(ctx, state); break;
    case 'shop': drawShop(ctx, state); break;
    case 'event': drawEvent(ctx, state); break;
    case 'summary': drawSummary(ctx, state); break;
    case 'combat':
    default:
      if (state.showMap) {
        drawMap(ctx, state, false);
        button(ctx, state, W - 252, 640, 220, 52, 'CLOSE MAP (M)', 'mapToggle', undefined, 'ghost');
      } else {
        drawCombat(ctx, state);
      }
      break;
  }
  drawCountStrip(ctx);
}
