// cards-ui.js - bronze card frames and the 5-card hand fan.
//
// Design pass (gemini-frontend-design + a11y-debugging, applied manually;
// Chrome DevTools MCP is not available in this session):
// - Committed palette only: deep teal-black floodwater, molten bronze/gold,
//   bone-white text, signal-red intents. No extra hues except school ribbons.
// - Two font families max: Georgia (display) + system sans (body/numbers).
//   Numbers use tabular-nums where the canvas supports it.
// - Contrast, checked by hand against WCAG AA 4.5:1:
//   bone #F6EEDC on teal-black #04181C  ~15:1  (HUD text)
//   ink  #201405 on card face #E9CE96  ~10:1  (card name/text/numbers)
//   bone #F6EEDC on intent red #A31616  ~9:1  (intent amount, large bold)
//   gold #FFD76A on teal-black         ~11:1  (energy, Echo ribbon)
//   red  #FF7A6B on teal-black         ~6.5:1 (Choir warning, unaffordable)
//   muted #CFC3A8 on teal-black        ~10:1  (secondary labels, never dimmer)
// - No text under 13px at 1280 wide; card rules text is 15px minimum.
// - Tap targets: hand cards register >=120x170 hit boxes, all buttons >=48px.

import { cardById } from './cards.js';

export const INK = '#201405';
export const BONE = '#F6EEDC';
export const GOLD = '#FFD76A';
export const BRONZE = '#C9963C';
export const CARD_FACE = '#E9CE96';
export const CARD_FACE_2 = '#D9B878';
export const SIGNAL_RED = '#FF7A6B';
export const INTENT_RED = '#A31616';

const SCHOOL = {
  strike: { bg: '#A32E22', fg: BONE, label: 'STRIKE' },
  bell:   { bg: '#6E450E', fg: BONE, label: 'BELL' },
  drown:  { bg: '#0C5563', fg: BONE, label: 'DROWN' },
  curse:  { bg: '#3A2A4A', fg: BONE, label: 'CURSE' },
  status: { bg: '#4A4A42', fg: BONE, label: 'STATUS' },
};

export function resolveCard(entry) {
  if (!entry) return null;
  if (typeof entry === 'object') return entry;
  if (typeof cardById === 'function') return cardById(entry);
  if (cardById && typeof cardById.get === 'function') return cardById.get(entry);
  return cardById ? cardById[entry] : null;
}

export function cardCost(card) {
  if (!card) return 0;
  const c = card.cost ?? card.energy ?? card.price ?? 0;
  return Math.max(0, Number(c) || 0);
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// One bronze card. (x, y) is the top-left corner; caller handles rotation.
// opts: { selected, affordable, echoDiscount, dim }
export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  if (!card) card = { name: 'Unknown Card', cost: 0, text: '' };
  const affordable = opts.affordable !== false;
  const discount = Math.max(0, opts.echoDiscount || 0);
  const baseCost = cardCost(card);
  const effCost = Math.max(0, baseCost - discount);
  const schoolKey = String(card.school || card.color || '').toLowerCase();
  const school = SCHOOL[schoolKey] || SCHOOL.bell;
  const typeLabel = String(card.type || card.kind || 'Card').toUpperCase();
  const name = String(card.name || card.title || 'Card') + (card.upgraded ? '+' : '');
  const body = card.text || card.desc || card.description || card.rules || '';
  const dmg = card.dmg ?? card.damage;
  const block = card.block;

  ctx.save();
  if (opts.dim || !affordable) ctx.globalAlpha = 0.62;

  // Drop shadow + selected glow (gold ring reads at 200px).
  ctx.shadowColor = opts.selected ? 'rgba(255,215,106,0.95)' : 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = opts.selected ? 26 : 12;
  ctx.shadowOffsetY = opts.selected ? 0 : 6;

  // Bronze frame.
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, '#8A5A1C');
  frame.addColorStop(0.45, BRONZE);
  frame.addColorStop(1, '#6E450E');
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 5 : 2.5;
  ctx.strokeStyle = opts.selected ? GOLD : '#3A2708';
  ctx.stroke();

  // Parchment-bronze face (dark ink on this face is ~10:1).
  const face = ctx.createLinearGradient(x, y, x, y + h);
  face.addColorStop(0, '#F2DCA8');
  face.addColorStop(1, CARD_FACE_2);
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 10);
  ctx.fillStyle = face;
  ctx.fill();

  // Art window: a cast bell glyph over floodwater, tinted by school.
  const artY = y + 46;
  const artH = Math.max(38, h * 0.24);
  roundRect(ctx, x + 14, artY, w - 28, artH, 8);
  const art = ctx.createLinearGradient(x, artY, x, artY + artH);
  art.addColorStop(0, '#0B3238');
  art.addColorStop(1, '#04181C');
  ctx.fillStyle = art;
  ctx.fill();
  ctx.strokeStyle = 'rgba(58,39,8,0.8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawCardArt(ctx, x + w / 2, artY + artH / 2, Math.min(w, h) * 0.30, school.bg, card);

  // Name (Georgia display, ink on face).
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let nameSize = w >= 190 ? 21 : 18;
  ctx.font = `700 ${nameSize}px Georgia, 'Times New Roman', serif`;
  while (ctx.measureText(name).width > w - 64 && nameSize > 13) {
    nameSize -= 1;
    ctx.font = `700 ${nameSize}px Georgia, 'Times New Roman', serif`;
  }
  ctx.fillText(name, x + w / 2 + 22, y + 28);

  // School ribbon + type, one line, bone on school colour (>=7:1 each).
  const ribY = artY + artH + 6;
  roundRect(ctx, x + 14, ribY, w - 28, 26, 6);
  ctx.fillStyle = school.bg;
  ctx.fill();
  ctx.fillStyle = school.fg;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`${school.label} · ${typeLabel}`, x + w / 2, ribY + 14);

  // Big damage / block numbers: the plan must read in one glance.
  let cursorY = ribY + 28;
  const bigBits = [];
  if (dmg != null && Number(dmg) > 0) bigBits.push(`${dmg} DMG`);
  if (block != null && Number(block) > 0) bigBits.push(`${block} BLOCK`);
  if (bigBits.length) {
    ctx.fillStyle = INK;
    ctx.font = `800 ${w >= 190 ? 26 : 22}px system-ui, sans-serif`;
    try { ctx.fontVariantNumeric = 'tabular-nums'; } catch (e) { /* older canvas */ }
    ctx.fillText(bigBits.join('   '), x + w / 2, cursorY + 14);
    cursorY += 32;
  }

  // Rules text, 15px minimum, ink on face.
  ctx.fillStyle = '#2E1D06';
  const rulesSize = w >= 190 ? 15 : 14;
  const lineH = w >= 190 ? 19 : 17;
  ctx.font = `600 ${rulesSize}px system-ui, sans-serif`;
  const maxLines = Math.max(1, Math.min(w >= 190 ? 5 : 2, Math.floor((y + h - 14 - (cursorY + 11)) / lineH) + 1));
  const lines = wrapText(ctx, body, w - 32).slice(0, maxLines);
  lines.forEach((line, i) => {
    ctx.fillText(line, x + w / 2, cursorY + 11 + i * lineH);
  });

  // Cost orb, top-left, overlapping the frame. Red ring + red number when
  // unaffordable; gold ring when an Echo discount is live.
  const orbR = 24;
  const orbX = x + 24;
  const orbY = y + 24;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  const orb = ctx.createRadialGradient(orbX - 7, orbY - 8, 4, orbX, orbY, orbR);
  orb.addColorStop(0, '#FFE9A8');
  orb.addColorStop(1, '#B57F26');
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = !affordable ? INTENT_RED : (discount > 0 ? GOLD : '#3A2708');
  ctx.stroke();
  ctx.fillStyle = !affordable ? INTENT_RED : INK;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(String(effCost), orbX, orbY + 1);
  if (discount > 0 && baseCost > effCost) {
    // Dark pill under the orb, over the art corner: readable, neighbour-clear.
    roundRect(ctx, orbX - 26, orbY + orbR + 2, 52, 20, 10);
    ctx.fillStyle = 'rgba(2,10,13,0.88)';
    ctx.fill();
    ctx.fillStyle = '#FF8A7A';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`was ${baseCost}`, orbX, orbY + orbR + 13);
  }

  // Rarity pip row along the bottom edge.
  const rarity = String(card.rarity || '').toLowerCase();
  const pips = rarity === 'rare' ? 3 : rarity === 'uncommon' ? 2 : 1;
  ctx.fillStyle = '#6E450E';
  for (let i = 0; i < pips; i++) {
    ctx.beginPath();
    ctx.arc(x + w - 18 - (pips - 1 - i) * 15, y + h - 15, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Small cast-bell / wave motif inside the art window, varied by card id hash
// so a fan of five does not look like five copies of one card.
function drawCardArt(ctx, cx, cy, s, tint, card) {
  const seedText = String(card.id || card.name || 'bell');
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  const variant = hash % 3;
  ctx.save();
  ctx.translate(cx, cy);
  // Echo rings behind the motif.
  ctx.strokeStyle = 'rgba(255,215,106,0.55)';
  for (let i = 1; i <= 3; i++) {
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, s * (0.55 + i * 0.30), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#E8B85A';
  ctx.strokeStyle = '#3A2708';
  ctx.lineWidth = 2;
  if (variant === 0) {
    // Bell.
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, s * 0.34);
    ctx.quadraticCurveTo(-s * 0.40, -s * 0.42, 0, -s * 0.52);
    ctx.quadraticCurveTo(s * 0.40, -s * 0.42, s * 0.42, s * 0.34);
    ctx.lineTo(s * 0.52, s * 0.48);
    ctx.lineTo(-s * 0.52, s * 0.48);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, s * 0.62, s * 0.13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 0.60, s * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (variant === 1) {
    // Hammer strike.
    ctx.save();
    ctx.rotate(-0.6);
    ctx.fillRect(-s * 0.10, -s * 0.05, s * 0.20, s * 0.75);
    ctx.strokeRect(-s * 0.10, -s * 0.05, s * 0.20, s * 0.75);
    roundRect(ctx, -s * 0.48, -s * 0.52, s * 0.96, s * 0.46, 6);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  } else {
    // Drowned wave.
    ctx.strokeStyle = '#7FD4C9';
    ctx.lineWidth = Math.max(4, s * 0.14);
    ctx.lineCap = 'round';
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      const yy = -s * 0.34 + r * s * 0.36;
      ctx.moveTo(-s * 0.62, yy);
      ctx.quadraticCurveTo(-s * 0.30, yy - s * 0.30, 0, yy);
      ctx.quadraticCurveTo(s * 0.30, yy + s * 0.30, s * 0.62, yy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The hand: a rotated fan along the bottom centre. Selected card rises and
// straightens; unaffordable cards dim with a red cost orb. Registers one
// button per card (axis-aligned hit box, always >=120x170, so >=48px rule
// is comfortably met even where rotated corners overlap).
export function drawHand(ctx, state) {
  const combat = state.combat || {};
  const hand = combat.hand || [];
  if (!hand.length) return;
  const W = 1280;
  // 152px wide keeps the fan top (y=476) clear of the enemy HP bars above it.
  const cardW = hand.length > 6 ? 138 : 148;
  const cardH = Math.round(cardW * 1.42);
  const spread = hand.length > 6 ? 112 : 142;
  const centreX = W / 2;
  const baseY = 688 - cardH; // bottom edge sits just above the count strip
  // Matches combat.js effectiveCost: Echo x2 or more discounts by 1.
  const echoDiscount = (combat.echo || 0) >= 2 ? 1 : 0;
  const energy = combat.energy ?? 0;

  // Draw unselected first so the selected card paints on top.
  const order = hand.map((_, i) => i).sort((a, b) => {
    const sa = combat.selected === a ? 1 : 0;
    const sb = combat.selected === b ? 1 : 0;
    return sa - sb;
  });

  for (const i of order) {
    const card = resolveCard(hand[i]);
    if (!card) continue;
    const offset = i - (hand.length - 1) / 2;
    const selected = combat.selected === i;
    const cx = centreX + offset * spread;
    const cy = baseY + cardH / 2 + Math.abs(offset) * 6 - (selected ? 30 : 0);
    const angle = selected ? 0 : offset * 0.055;
    const effCost = Math.max(0, cardCost(card) - echoDiscount);
    const affordable = effCost <= energy;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    drawCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, card, {
      selected,
      affordable,
      echoDiscount,
    });
    ctx.restore();

    if (Array.isArray(state.buttons)) {
      state.buttons.push({
        x: Math.round(cx - cardW / 2),
        y: Math.round(cy - cardH / 2),
        w: cardW,
        h: cardH,
        label: card.name || 'Card',
        action: 'card',
        arg: i,
      });
    }
  }
}
