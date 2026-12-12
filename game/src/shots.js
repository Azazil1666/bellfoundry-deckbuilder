// Screenshot scenes (?shot=cover|reward|map|boss): deterministic crisis states
// built from the game's own data and combat setup, so every frame is a real
// render of a state a player could actually reach. Cover = mid-combat, three
// intents up, Echo ringing, the Choir two rings from waking, map strip live.
import { rng } from './config.js';
import { CARDS, STARTER_DECK, rewardPool } from './cards.js';
import { ENEMIES, encounterFor } from './enemies.js';
import { RELICS } from './relics.js';
import { startCombat } from './combat.js';
import { createRun, startRun } from './run.js';
import { generateMap, nodeById } from './map.js';

const asId = (x) => (x && typeof x === 'object' ? x.id : x);
const relicIds = (n, from = 0) => RELICS.slice(from, from + n).map(asId).filter(Boolean);

// Real cards, chosen by school so the fan shows the three colours of the game.
function handBySchool() {
  const pick = (school, skip = 0) => {
    const pool = CARDS.filter((c) => c.school === school);
    const c = pool[skip % Math.max(1, pool.length)] || CARDS[skip % CARDS.length];
    return c.id;
  };
  return [pick('Strike', 1), pick('Bell', 2), pick('Drown', 1), pick('Bell', 5), pick('Strike', 4)];
}

function deckOf18(state) {
  const extra = [];
  const pool = (rewardPool(state.r, 2) || []).map(asId).filter(Boolean);
  let i = 0;
  while (state.deck.length + extra.length < 18) {
    extra.push(pool[i % Math.max(1, pool.length)] || CARDS[(i * 7) % CARDS.length].id);
    i++;
  }
  return [...STARTER_DECK, ...extra].slice(0, 18);
}

function setIntent(enemy, kind, dmg, label) {
  enemy.intent = {
    kind, type: kind, dmg: dmg || 0, value: dmg || 0, label, text: label,
  };
}

function stageCombat(state, defIds, isElite, isBoss) {
  startCombat(state, defIds, isElite, isBoss);
  state.screen = 'combat';
  state._rewardDone = false;
  return state.combat;
}

function coverShot(state) {
  state.act = 2; state.room = 9; state.ascension = 4;
  state.map = generateMap(rng(90210), 2);
  markPath(state, 8);
  state.hp = 23; state.maxHp = 70; state.gold = 143;
  state.deck = deckOf18(state);
  state.relics = relicIds(4);
  state.potions = [
    { id: 'bronze-tonic', name: 'Bronze Tonic', heal: 12 },
    { id: 'bronze-tonic', name: 'Bronze Tonic', heal: 12 }, null,
  ];
  let defIds = (encounterFor(2, 8, rng(4242), false, false) || []).map(asId).filter(Boolean);
  while (defIds.length < 3) defIds.push(ENEMIES[(defIds.length * 5 + 8) % ENEMIES.length].id);
  const c = stageCombat(state, defIds.slice(0, 3), false, false);
  state.block = 6; // after stageCombat: startCombat resets block from relics
  c.enemies.forEach((e, i) => {
    e.hp = [31, 18, 44][i] || e.hp;
    e.maxHp = Math.max(e.maxHp || e.hp, e.hp);
  });
  if (c.enemies[0]) setIntent(c.enemies[0], 'attack', 14, '⚔ 14');
  if (c.enemies[1]) setIntent(c.enemies[1], 'attack', 9, '⚔ 9');
  if (c.enemies[2]) setIntent(c.enemies[2], 'buff', 0, '☠ +STR');
  c.hand = handBySchool();
  c.drawPile = state.deck.slice(0, 9);
  c.discard = state.deck.slice(9, 13);
  c.energy = 1; c.maxEnergy = 3;
  c.echo = 3; c.choir = 6; c.choirMax = 8; // WAKES IN 2 RINGS
  c.turn = 4; c.selected = 1; c.over = false;
  const ex = (c.enemies[0] && c.enemies[0].x) || 820;
  const ey = (c.enemies[0] && c.enemies[0].y) || 240;
  c.rings = [
    { x: ex - 60, y: ey + 30, r: 46, maxR: 190, t: 0.25 },
    { x: ex - 60, y: ey + 30, r: 96, maxR: 230, t: 0.5 },
    { x: 640, y: 470, r: 60, maxR: 200, t: 0.35 },
  ];
  c.floaters = [
    { x: ex, y: ey - 90, text: '-12', color: '#ffd76a', t: 0.2 },
    { x: 492, y: 322, text: 'ECHO ×3', color: '#ffb347', t: 0.35 },
    { x: 300, y: 430, text: '+6 BLOCK', color: '#9fd8ff', t: 0.45 },
  ];
  c.log = ['Echo ×3 — next card −1⚡, +3 dmg.', 'CHOIR WAKES IN 2 RINGS.'];
  state.message = 'ECHO ×3 — next card −1⚡ +3 dmg · CHOIR WAKES IN 2 RINGS';
  state.showMap = false;
  return state;
}

// Light a visited bronze path up to the given row.
function markPath(state, upToRow) {
  let node = state.map.nodes.filter((n) => n.row === 0)
    .sort((a, b) => Math.abs(a.col - 2) - Math.abs(b.col - 2))[0];
  while (node && node.row <= upToRow) {
    node.visited = true;
    node.done = node.row < upToRow;
    state.map.currentId = node.id;
    if (node.row === upToRow || !node.next.length) break;
    node = node.next.map((id) => nodeById(state.map, id)).filter(Boolean)
      .sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col))[0];
  }
}

function rewardShot(state) {
  state.act = 2; state.room = 6; state.hp = 41; state.gold = 128;
  state.deck = deckOf18(state);
  state.relics = relicIds(3, 4);
  const cards = (rewardPool(rng(777), 2) || []).map(asId).filter(Boolean).slice(0, 3);
  while (cards.length < 3) cards.push(CARDS[cards.length * 11 % CARDS.length].id);
  const relic = relicIds(1, 7)[0] || null;
  if (relic && !state.relics.includes(relic)) state.relics.push(relic);
  state.reward = { cards, gold: 37, relic, isElite: true, isBoss: false };
  state.screen = 'reward';
  state.message = 'Elite spoils: +37 gold and a relic. Take a card, or skip for +5 gold.';
  return state;
}

function mapShot(state) {
  state.act = 2; state.room = 9; state.ascension = 4;
  state.hp = 47; state.gold = 143;
  state.deck = deckOf18(state);
  state.relics = relicIds(4);
  state.map = generateMap(rng(90210), 2);
  markPath(state, 8);
  state.screen = 'map';
  state.showMap = true;
  state.message = 'ACT II · ROOM 9/15 · ASCENSION 4 — the bell is six rooms up.';
  return state;
}

function bossShot(state) {
  state.act = 3; state.room = 15; state.ascension = 4;
  state.map = generateMap(rng(31337), 3);
  markPath(state, 14);
  state.hp = 34; state.maxHp = 70; state.gold = 211;
  state.deck = deckOf18(state);
  state.relics = relicIds(6);
  let defIds = (encounterFor(3, 14, rng(666), false, true) || []).map(asId).filter(Boolean);
  if (!defIds.length) defIds = [ENEMIES[ENEMIES.length - 1].id];
  const c = stageCombat(state, defIds, false, true);
  state.block = 9; // after stageCombat: startCombat resets block from relics
  c.enemies.forEach((e, i) => {
    e.hp = i === 0 ? 187 : Math.min(e.hp, 26);
    e.maxHp = Math.max(e.maxHp || e.hp, e.hp);
  });
  if (c.enemies[0]) setIntent(c.enemies[0], 'attack', 21, '⚔ 21');
  if (c.enemies[1]) setIntent(c.enemies[1], 'attack', 8, '⚔ 8');
  c.hand = handBySchool();
  c.drawPile = state.deck.slice(0, 8);
  c.discard = state.deck.slice(8, 14);
  c.energy = 2; c.maxEnergy = 3;
  c.echo = 2; c.choir = 8; c.choirMax = 8; // awake
  c.turn = 6; c.selected = 0; c.over = false;
  const ex = (c.enemies[0] && c.enemies[0].x) || 840;
  const ey = (c.enemies[0] && c.enemies[0].y) || 230;
  c.rings = [
    { x: ex, y: ey, r: 80, maxR: 260, t: 0.4 },
    { x: ex, y: ey, r: 150, maxR: 300, t: 0.65 },
  ];
  c.floaters = [
    { x: ex - 40, y: ey - 110, text: '-18', color: '#ffd76a', t: 0.15 },
    { x: 590, y: 200, text: 'THE CHOIR SINGS', color: '#ff5a4e', t: 0.3 },
    { x: 320, y: 420, text: '-7', color: '#ff8a7a', t: 0.5 },
  ];
  c.log = ['THE CHOIR IS AWAKE — every enemy +2 STR.', 'The Drowned Bell tolls for 21.'];
  state.message = 'THE CHOIR IS AWAKE — every enemy gains strength.';
  state.showMap = false;
  return state;
}

export function applyShot(state, name) {
  const fresh = createRun(20261212, name === 'map' || name === 'cover' || name === 'boss' ? 4 : 0);
  Object.assign(state, fresh);
  startRun(state);
  switch (name) {
    case 'reward': return rewardShot(state);
    case 'map': return mapShot(state);
    case 'boss': return bossShot(state);
    case 'cover':
    default: return coverShot(state);
  }
}
