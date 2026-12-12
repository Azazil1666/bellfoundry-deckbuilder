// Run flow: one descent of the flooded foundry-tower. Owns the state object,
// room dispatch, rewards, rest-forge, shop and events. Combat itself lives in
// combat.js; this file only decides what happens before and after a fight.
import { rng } from './config.js';
import { STARTER_DECK, cardById, rewardPool } from './cards.js';
import { encounterFor } from './enemies.js';
import { randomRelic, relicById } from './relics.js';
import { EVENTS } from './events.js';
import { startCombat } from './combat.js';
import { generateMap, nodeById, availableNodes } from './map.js';

const asId = (x) => (x && typeof x === 'object' ? x.id : x);
const asIds = (xs) => (Array.isArray(xs) ? xs.map(asId).filter(Boolean) : []);
const clampHp = (s) => { s.hp = Math.max(0, Math.min(s.maxHp, s.hp)); };

function makeRng(seed) {
  const r = rng(seed);
  return typeof r === 'function' ? r : r && r.next ? () => r.next() : () => Math.random();
}

function freshRelic(state) {
  for (let tries = 0; tries < 8; tries++) {
    let id = null;
    try { id = asId(randomRelic(state.r, state.relics)); }
    catch { try { id = asId(randomRelic(state.r)); } catch { id = null; } }
    if (id && !state.relics.includes(id)) return id;
    if (id && tries === 7) return id;
  }
  return null;
}

export function createRun(seed = 1, ascension = 0) {
  const r = makeRng(seed);
  const state = {
    seed, r, screen: 'title',
    act: 1, room: 0,
    map: generateMap(r, 1),
    hp: 70, maxHp: 70, block: 0, gold: 99,
    deck: [...STARTER_DECK],
    relics: [],
    potions: [{ id: 'bronze-tonic', name: 'Bronze Tonic', heal: 12 }, null, null],
    ascension, combat: null, reward: null, shop: null, event: null, rest: null,
    message: '', buttons: [], time: 0,
    stats: { roomsCleared: 0, fightsWon: 0, elitesSlain: 0, goldEarned: 0, cardsTaken: 0 },
    won: false, weakTurns: 0, showMap: false,
    upgradedIds: [], lastNodeType: null, _rewardDone: true,
  };
  return state;
}

export function startRun(state) {
  state.screen = 'map';
  state.showMap = true;
  state.message = 'ACT I — choose your first room. The Choir is listening.';
  return state;
}

export function chooseNode(state, id) {
  const node = nodeById(state.map, id);
  if (!node || node.done) return state;
  if (!availableNodes(state).some((n) => n.id === id)) return state;
  state.map.currentId = id;
  node.visited = true;
  state.room = node.row + 1; // rooms read 1..15 in the HUD
  state.lastNodeType = node.type;
  state.showMap = false;
  state._rewardDone = false;
  state.stats.roomsCleared++;

  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    const isElite = node.type === 'elite', isBoss = node.type === 'boss';
    const defIds = asIds(encounterFor(state.act, node.row, state.r, isElite, isBoss));
    startCombat(state, defIds, isElite, isBoss);
    state.screen = 'combat';
    state.message = isBoss ? 'THE DROWNED BELL TOLLS.' :
      isElite ? '⚠ ELITE — a relic is guaranteed.' : '';
  } else if (node.type === 'rest') {
    state.screen = 'rest';
    state.rest = { heal: 12, relicCost: 20 };
    state.message = 'The rest-forge. Priced choices, no free mercy.';
  } else if (node.type === 'shop') {
    state.screen = 'shop';
    state.shop = makeShop(state);
    state.message = 'The salvage stall. Everything here was someone else\'s.';
  } else { // event
    state.screen = 'event';
    const ev = EVENTS[Math.floor(state.r() * EVENTS.length)] || EVENTS[0];
    state.event = { ...ev, done: false, result: '' };
    state.message = '';
  }
  return state;
}

function makeShop(state) {
  const pool = asIds(rewardPool(state.r, state.act));
  const cards = pool.slice(0, 4).map((id, i) => ({
    id, price: 45 + Math.floor(state.r() * 40) + i * 5, sold: false,
  }));
  const relicId = freshRelic(state);
  return {
    cards,
    relic: relicId ? { id: relicId, price: 140 + Math.floor(state.r() * 60), sold: false } : null,
  };
}

// Called when a fight ends (input.js watches combat.over). Death ends the run;
// victory pays gold, drafts 3 cards, elites/bosses guarantee a relic.
export function afterCombat(state) {
  if (state._rewardDone) return state;
  state._rewardDone = true;
  const node = nodeById(state.map, state.map.currentId);
  if (node) node.done = true;
  if (state.hp <= 0) {
    state.hp = 0; state.won = false; state.screen = 'summary';
    state.message = 'The water takes another apprentice.';
    return state;
  }
  state.stats.fightsWon++;
  const isElite = state.lastNodeType === 'elite';
  const isBoss = state.lastNodeType === 'boss';
  if (isElite) state.stats.elitesSlain++;
  const gold = 12 + Math.floor(state.r() * 14) + (isElite ? 25 : 0) + (isBoss ? 60 : 0);
  state.gold += gold;
  state.stats.goldEarned += gold;
  let cards = asIds(rewardPool(state.r, state.act)).slice(0, 3);
  while (cards.length < 3 && state.deck.length) cards.push(state.deck[cards.length % state.deck.length]);
  const relic = (isElite || isBoss) ? freshRelic(state) : null;
  if (relic) state.relics.push(relic);
  state.reward = { cards, gold, relic, isElite, isBoss };
  state.screen = 'reward';
  state.message = isBoss ? 'The bell cracks. Something below stops singing.' :
    `Spoils: +${gold} gold. Take a card, or skip for +5 gold.`;
  return state;
}

export function applyReward(state, idx) {
  if (state.screen !== 'reward' || !state.reward) return state;
  const wasBoss = state.reward.isBoss;
  if (idx === 'skip' || idx == null || !state.reward.cards[idx]) {
    state.gold += 5; state.stats.goldEarned += 5;
    state.message = 'Skipped. +5 gold, deck stays lean.';
  } else {
    state.deck.push(state.reward.cards[idx]);
    state.stats.cardsTaken++;
    const c = cardById(state.reward.cards[idx]);
    state.message = `Cast into the deck: ${c ? c.name : state.reward.cards[idx]}.`;
  }
  state.reward = null;
  state.combat = null;
  if (wasBoss && state.act >= 3) {
    state.won = true; state.screen = 'summary';
    state.message = 'The Drowned Bell rings clear. The Choir sleeps.';
  } else if (wasBoss) {
    state.act++;
    state.hp += Math.floor(state.maxHp * 0.3); clampHp(state);
    state.map = generateMap(state.r, state.act);
    state.room = 0; state.screen = 'map'; state.showMap = true;
    state.message = `ACT ${['', 'I', 'II', 'III'][state.act]} — the water is deeper here. Healed 30%.`;
  } else {
    state.screen = 'map'; state.showMap = true;
  }
  return state;
}

function backToMap(state) {
  const node = nodeById(state.map, state.map.currentId);
  if (node) node.done = true;
  state._rewardDone = true;
  state.screen = 'map'; state.showMap = true;
  return state;
}

export function restAction(state, kind) {
  if (state.screen !== 'rest') return state;
  if (kind === 'heal') {
    state.hp += 12; clampHp(state);
    state.message = `Forge-warmth. Healed 12 → ${state.hp}/${state.maxHp} HP.`;
  } else if (kind === 'upgrade') {
    // Temper the dearest untempered card in the deck.
    const candidates = state.deck.filter((id) => !state.upgradedIds.includes(id));
    const pick = candidates.sort((a, b) =>
      ((cardById(b) || {}).cost || 0) - ((cardById(a) || {}).cost || 0))[0];
    if (pick) {
      state.upgradedIds.push(pick);
      const c = cardById(pick);
      state.message = `Tempered: ${c ? c.name : pick} + (rings harder from now on).`;
    } else state.message = 'Every card already tempered.';
  } else if (kind === 'relic') {
    if (state.gold < 20) { state.message = 'Casting a relic costs 20 gold. You are short.'; return state; }
    const id = freshRelic(state);
    if (!id) { state.message = 'The mould comes up empty.'; return state; }
    state.gold -= 20; state.relics.push(id);
    const rl = relicById(id);
    state.message = `Cast for 20 gold: ${rl ? rl.name : id}.`;
  } else return state;
  return backToMap(state);
}

export function shopAction(state, kind, idx) {
  if (state.screen !== 'shop' || !state.shop) return state;
  if (kind === 'leave') { state.shop = null; return backToMap(state); }
  if (kind === 'card') {
    const item = state.shop.cards[idx];
    if (!item || item.sold) return state;
    if (state.gold < item.price) { state.message = `Need ${item.price} gold. The stallkeeper shakes her head.`; return state; }
    state.gold -= item.price; item.sold = true;
    state.deck.push(item.id); state.stats.cardsTaken++;
    const c = cardById(item.id);
    state.message = `Bought ${c ? c.name : item.id} for ${item.price} gold.`;
  } else if (kind === 'relic') {
    const item = state.shop.relic;
    if (!item || item.sold) return state;
    if (state.gold < item.price) { state.message = `Need ${item.price} gold for that relic.`; return state; }
    state.gold -= item.price; item.sold = true;
    state.relics.push(item.id);
    const rl = relicById(item.id);
    state.message = `Bought ${rl ? rl.name : item.id} for ${item.price} gold.`;
  }
  return state;
}

export function eventAction(state, idx) {
  if (state.screen !== 'event' || !state.event || state.event.done) return state;
  const choices = state.event.choices || [];
  const choice = choices[idx];
  if (choice == null) return state;
  const label = typeof choice === 'string' ? choice : choice.label || choice.text || '';
  const notes = [];
  // events.js convention: effect is a string kind, amt is the price/gain
  // (gold amt = gold gained, negative pays; card/relic/upgrade/remove amt =
  // gold cost). HP loss rides in the label ("LOSE 9 HP, GAIN A CARD").
  if (typeof choice.effect === 'string') {
    const amt = choice.amt || 0;
    const cost = ['card', 'relic', 'upgrade', 'remove'].includes(choice.effect) ? amt : 0;
    if (cost > 0 && state.gold < cost) {
      state.message = `That costs ${cost} gold. You have ${state.gold}. Choose again.`;
      return state;
    }
    if (cost > 0) { state.gold -= cost; notes.push(`-${cost} gold`); }
    const hurt = /LOSE (\d+) HP/.exec(label);
    if (hurt) { state.hp -= Number(hurt[1]); notes.push(`-${hurt[1]} HP`); }
    if (choice.effect === 'gold' && amt) {
      state.gold = Math.max(0, state.gold + amt);
      notes.push(`${amt > 0 ? '+' : ''}${amt} gold`);
    } else if (choice.effect === 'heal' && amt) {
      state.hp += amt; notes.push(`healed ${amt}`);
    } else if (choice.effect === 'hurt' && amt) {
      state.hp -= amt; notes.push(`-${amt} HP`);
    } else if (choice.effect === 'card') {
      const pool = asIds(rewardPool(state.r, state.act));
      const id = pool[0] || state.deck[0];
      if (id) { state.deck.push(id); const c = cardById(id); notes.push(`gained ${c ? c.name : id}`); }
    } else if (choice.effect === 'relic') {
      const id = freshRelic(state);
      if (id) { state.relics.push(id); const rl = relicById(id); notes.push(`gained ${rl ? rl.name : id}`); }
    } else if (choice.effect === 'upgrade') {
      const pick = state.deck.filter((id) => !state.upgradedIds.includes(id))
        .sort((a, b) => ((cardById(b) || {}).cost || 0) - ((cardById(a) || {}).cost || 0))[0];
      if (pick) { state.upgradedIds.push(pick); const c = cardById(pick); notes.push(`tempered ${c ? c.name : pick}`); }
    } else if (choice.effect === 'remove' && state.deck.length > 1) {
      // Shed the cheapest card (a starter basic first) — deck thinning.
      const at = state.deck.map((id, i) => [((cardById(id) || {}).cost || 0), i])
        .sort((a, b) => a[0] - b[0])[0][1];
      const [gone] = state.deck.splice(at, 1);
      const c = cardById(gone); notes.push(`removed ${c ? c.name : gone}`);
    }
  }
  clampHp(state);
  state.event.done = true;
  state.event.result = choice.detail
    ? `${choice.detail}${notes.length ? ' (' + notes.join(', ') + ')' : ''}`
    : `${label}${notes.length ? ' — ' + notes.join(', ') + '.' : '.'}`;
  state.message = state.event.result;
  if (state.hp <= 0) { state.won = false; state.screen = 'summary'; }
  return state;
}

// 'continue' button: leave a finished event/rest/shop for the map.
export function continueRun(state) {
  if (state.screen === 'event' || state.screen === 'rest' || state.screen === 'shop') {
    state.event = null; state.shop = null; state.rest = null;
    return backToMap(state);
  }
  if (state.screen === 'reward') return applyReward(state, 'skip');
  return state;
}
