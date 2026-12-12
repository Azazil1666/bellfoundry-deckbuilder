// combat.js — the ringing engine. One tension drives every fight:
// each card played RINGS (+1 Echo, +1 Choir). Echo >= 2 makes cards
// cost 1 less; Echo >= 3 adds +Echo damage. But when the Choir meter
// fills, the Drowned Choir sings and every enemy gains +2 Strength.
// Fast combo turns vs waking the rival — readable in a single frame.
//
// Contract notes for the other teams:
// - playCard/endTurn return true when they acted, false when refused.
// - When the last enemy dies, combat.over = true and screen STAYS
//   'combat'; input.js then calls run.afterCombat(state) to transition.
// - Player death sets screen 'summary', won = false immediately.
// - Extra state written here: state.weakTurns, state.str,
//   combat.cardsThisTurn, combat.isElite, combat.isBoss.

import { cardById } from './cards.js';
import { enemyById } from './enemies.js';
import { hasHook } from './relics.js';
import { shuffle } from './config.js';

const SPOTS = { 1: [860], 2: [750, 985], 3: [640, 820, 1010] };

function rngOf(state) { return typeof state.r === 'function' ? state.r : Math.random; }
function floater(state, x, y, text, color) {
  state.combat.floaters.push({ x, y, text: String(text), color: color || '#f5d98b', t: 0 });
}
function ring(state, x, y, color) {
  state.combat.rings.push({ x, y, r: 12, t: 0, color: color || '#e8b34b' });
}
function log(state, line) {
  state.combat.log.push(line);
  if (state.combat.log.length > 40) state.combat.log.shift();
}
function alive(state) { return state.combat.enemies.filter((e) => e.hp > 0); }

export function rollIntent(state, enemy) {
  const def = enemyById(enemy.defId);
  const table = (def && def.intents && def.intents.length)
    ? def.intents : [{ kind: 'attack', amt: 6, label: 'Attack 6' }];
  const r = rngOf(state);
  const base = table[Math.min(table.length - 1, Math.floor(r() * table.length))];
  const ascBonus = base.kind === 'attack' ? Math.floor((state.ascension || 0) / 3) : 0;
  const amt = base.amt + ascBonus;
  const label = ascBonus && /\d+\s*$/.test(base.label)
    ? base.label.replace(/\d+\s*$/, String(amt)) : base.label;
  enemy.intent = { kind: base.kind, amt, label };
  return enemy.intent;
}

export function drawCards(state, n) {
  const c = state.combat;
  const r = rngOf(state);
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = shuffle(r, c.discard.slice());
      c.discard = [];
      log(state, 'Discard reshuffled into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function startCombat(state, enemyDefIds, isElite, isBoss) {
  const r = rngOf(state);
  const ids = (enemyDefIds && enemyDefIds.length ? enemyDefIds : ['silt-crab']).slice(0, 3);
  const xs = SPOTS[ids.length] || SPOTS[1];
  const asc = state.ascension || 0;
  const enemies = ids.map((defId, i) => {
    const def = enemyById(defId) || { name: defId, hp: 30, tier: 'normal', shape: 'bell', hue: 45 };
    const maxHp = Math.round(def.hp * (1 + 0.04 * asc));
    return {
      defId, name: def.name, hp: maxHp, maxHp, block: 0, str: 0, weak: 0, vuln: 0,
      intent: { kind: 'attack', amt: 0, label: '' },
      x: xs[i], y: 300 + (i % 2) * 26 - (ids.length === 3 && i === 1 ? 34 : 0),
      scale: def.tier === 'boss' ? 1.65 : def.tier === 'elite' ? 1.28 : def.shape === 'slug' ? 0.92 : 1,
      shape: def.shape, hue: def.hue, tier: def.tier,
    };
  });
  state.weakTurns = 0;
  state.str = hasHook(state, 'start_str') ? 1 : 0;
  state.block = hasHook(state, 'start_block') ? 12 : 0;
  state.combat = {
    enemies,
    hand: [], drawPile: shuffle(r, (state.deck || []).slice()), discard: [], exhaustPile: [],
    energy: 0, maxEnergy: 3 + (hasHook(state, 'plus_energy') ? 1 : 0),
    echo: hasHook(state, 'start_echo') ? 2 : 0,
    choir: 0, choirMax: 8 + (hasHook(state, 'choir_slower') ? 4 : 0),
    turn: 1, log: [], floaters: [], rings: [], selected: -1, over: false,
    cardsThisTurn: 0, isElite: !!isElite, isBoss: !!isBoss, secondWindUsed: false,
  };
  state.screen = 'combat';
  state.combat.energy = state.combat.maxEnergy;
  enemies.forEach((e) => rollIntent(state, e));
  drawCards(state, 5 + (hasHook(state, 'draw_first') ? 2 : 0));
  const lead = enemies[0];
  state.message = isBoss ? `${lead.name} — ring it down.`
    : isElite ? `ELITE — ${lead.name}. Relic guaranteed.`
    : `${lead.name}${enemies.length > 1 ? ` and ${enemies.length - 1} more` : ''} — intents shown, plan the ring.`;
  log(state, `Combat begins: ${enemies.map((e) => e.name).join(', ')}.`);
  return state.combat;
}

// Effective cost: Echo >= 2 discounts by 1 (Echo is NOT consumed — it is
// a ringing state, decaying 1/turn unless a relic holds it). The
// first-card-free relics zero the first card of each turn.
export function effectiveCost(state, card) {
  const c = typeof card === 'string' ? cardById(card) : card;
  if (!c) return 99;
  const combat = state.combat;
  if (combat && combat.cardsThisTurn === 0 && hasHook(state, 'first_card_free')) return 0;
  let cost = c.cost || 0;
  if (combat && combat.echo >= 2) cost -= 1;
  return Math.max(0, cost);
}

function damageEnemy(state, enemy, raw, sourceLabel) {
  if (enemy.hp <= 0) return 0;
  let dmg = Math.max(0, Math.floor(raw));
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp = Math.max(0, enemy.hp - through);
  floater(state, enemy.x, enemy.y - 96 * enemy.scale,
    through > 0 ? `-${through}` : 'BLOCKED', through > 0 ? '#ff6b5e' : '#9fd8e8');
  ring(state, enemy.x, enemy.y - 30);
  if (enemy.hp <= 0) {
    state.stats.kills = (state.stats.kills || 0) + 1;
    floater(state, enemy.x, enemy.y - 140 * enemy.scale, 'SHATTERED', '#f5d98b');
    log(state, `${enemy.name} shatters${sourceLabel ? ` (${sourceLabel})` : ''}.`);
  }
  return through;
}

function checkVictory(state) {
  const c = state.combat;
  if (c.over || alive(state).length > 0) return false;
  c.over = true;
  state.message = 'VICTORY — the ring fades, the water settles.';
  if (hasHook(state, 'heal_combat_end')) {
    state.hp = Math.min(state.maxHp, state.hp + 6);
    log(state, 'Drowned Compass: +6 HP.');
  }
  log(state, 'All enemies shattered. Victory.');
  return true;
}

function wakeChoir(state) {
  const c = state.combat;
  c.choir = 0;
  alive(state).forEach((e) => {
    e.str += 2;
    floater(state, e.x, e.y - 150 * e.scale, '+2 STR', '#c9a7ff');
  });
  if (hasHook(state, 'choir_gift')) {
    c.energy += 2;
    log(state, 'Choir Loft Key: +2 energy as they sing.');
  }
  state.message = 'THE CHOIR SINGS — every enemy +2 STR.';
  log(state, 'THE CHOIR SINGS. All enemies gain +2 Strength.');
  ring(state, 640, 260, '#c9a7ff');
}

export function playCard(state, handIdx, targetIdx) {
  const c = state.combat;
  if (!c || c.over || state.screen !== 'combat') return false;
  const cardId = c.hand[handIdx];
  const card = cardId ? cardById(cardId) : null;
  if (!card) return false;
  const cost = effectiveCost(state, card);
  if (cost > c.energy) {
    state.message = `Not enough energy — ${card.name} costs ${cost}, you have ${c.energy}.`;
    return false;
  }
  // Resolve target: explicit index, else first living enemy.
  let target = c.enemies[targetIdx];
  if (!target || target.hp <= 0) target = alive(state)[0] || null;

  c.hand.splice(handIdx, 1);
  c.energy -= cost;
  c.cardsThisTurn += 1;
  state.stats.cardsPlayed = (state.stats.cardsPlayed || 0) + 1;
  state.stats.rings = (state.stats.rings || 0) + 1;
  c.selected = -1;

  // The ring: Echo grows, the Choir stirs. Echo bonus uses the Echo
  // count BEFORE this card's ring, so a chain visibly builds.
  const echoBefore = c.echo;
  const echoBonus = echoBefore >= 3
    ? Math.min(echoBefore, 10) * (hasHook(state, 'echo_damage') ? 2 : 1) : 0;
  c.echo += 1 + (card.echoGain || 0);
  c.choir += 1;

  if (card.block) {
    state.block += card.block;
    floater(state, 250, 300, `+${card.block} BLOCK`, '#9fd8e8');
  }
  if (card.heal) {
    state.hp = Math.min(state.maxHp, state.hp + card.heal);
    floater(state, 250, 250, `+${card.heal} HP`, '#8fe8a8');
  }
  if (card.str) {
    state.str = (state.str || 0) + card.str;
    floater(state, 250, 350, `+${card.str} STR`, '#f5d98b');
  }
  if (card.energy) c.energy += card.energy;

  const targets = card.all ? alive(state) : (target ? [target] : []);
  if (card.dmg) {
    let raw = card.dmg + (state.str || 0) + echoBonus;
    if (state.weakTurns > 0) raw = Math.floor(raw * 0.75);
    targets.forEach((e) => damageEnemy(state, e, raw, card.name));
  }
  targets.forEach((e) => {
    if (e.hp <= 0) return;
    if (card.weak) { e.weak += card.weak; floater(state, e.x, e.y - 170 * e.scale, `WEAK ${card.weak}`, '#c9a7ff'); }
    if (card.vuln) { e.vuln += card.vuln; floater(state, e.x, e.y - 170 * e.scale, `VULN ${card.vuln}`, '#ffb35e'); }
  });
  if (card.draw) drawCards(state, card.draw);

  if (card.exhaust) {
    c.exhaustPile.push(cardId);
    if (hasHook(state, 'exhaust_draw')) drawCards(state, 1);
  } else {
    c.discard.push(cardId);
  }
  log(state, `Played ${card.name} (${cost} energy). Echo x${c.echo}, Choir ${c.choir}/${c.choirMax}.`);

  if (checkVictory(state)) return true;
  if (c.choir >= c.choirMax) wakeChoir(state);
  else if (c.choirMax - c.choir <= 2) {
    state.message = `CHOIR WAKES IN ${c.choirMax - c.choir} RING${c.choirMax - c.choir === 1 ? '' : 'S'} — ECHO x${c.echo}.`;
  } else {
    state.message = `ECHO x${c.echo}${c.echo >= 2 ? ' — cards cost 1 less' : ''}${c.echo >= 3 ? `, +${Math.min(c.echo, 10)} damage` : ''}.`;
  }
  return true;
}

function hurtPlayer(state, raw, source) {
  let dmg = Math.max(0, Math.floor(raw));
  const blocked = Math.min(state.block, dmg);
  state.block -= blocked;
  const through = dmg - blocked;
  state.hp -= through;
  floater(state, 250, 280, through > 0 ? `-${through}` : 'BLOCKED',
    through > 0 ? '#ff6b5e' : '#9fd8e8');
  ring(state, 250, 320, '#ff6b5e');
  log(state, `${source} hits for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (state.hp <= 0 && hasHook(state, 'second_wind') && !state.combat.secondWindUsed) {
    state.combat.secondWindUsed = true;
    state.hp = 1;
    state.message = 'SECOND MOULD — cast again at 1 HP.';
    log(state, 'Second Mould: survived lethal damage at 1 HP.');
  }
  return through;
}

export function endTurn(state) {
  const c = state.combat;
  if (!c || c.over || state.screen !== 'combat') return false;

  // Discard the hand; last turn's Weak on the player expires now (it
  // already taxed the turn just played).
  c.discard.push(...c.hand);
  c.hand = [];
  c.selected = -1;
  if (state.weakTurns > 0) state.weakTurns -= 1;

  // Enemies act on the intents they showed all turn — no surprises.
  for (const e of alive(state)) {
    e.block = 0; // their block guarded your turn; it falls now
    const it = e.intent || { kind: 'attack', amt: 0 };
    if (it.kind === 'attack') {
      let raw = it.amt + e.str;
      if (e.weak > 0) raw = Math.floor(raw * 0.75);
      hurtPlayer(state, raw, e.name);
      if (hasHook(state, 'barnacles') && e.hp > 0) {
        damageEnemy(state, e, 3, 'Barnacles');
      }
    } else if (it.kind === 'block') {
      e.block += it.amt;
      floater(state, e.x, e.y - 110 * e.scale, `+${it.amt} BLOCK`, '#9fd8e8');
      log(state, `${e.name} braces for ${it.amt} Block.`);
    } else if (it.kind === 'buff') {
      e.str += it.amt;
      floater(state, e.x, e.y - 110 * e.scale, `+${it.amt} STR`, '#c9a7ff');
      log(state, `${e.name} gathers strength (+${it.amt} STR).`);
    } else if (it.kind === 'debuff') {
      let turns = it.amt - (hasHook(state, 'weak_guard') ? 1 : 0);
      turns = Math.max(0, turns);
      state.weakTurns = (state.weakTurns || 0) + turns;
      floater(state, 250, 230, turns > 0 ? `WEAK ${turns}` : 'WEAK RESISTED', '#c9a7ff');
      log(state, `${e.name} sings you weak (${turns} turn${turns === 1 ? '' : 's'}).`);
    }
    if (state.hp <= 0) break;
  }

  if (checkVictory(state)) return true; // barnacles finished the job
  if (state.hp <= 0) {
    state.hp = 0;
    c.over = true;
    state.won = false;
    state.screen = 'summary';
    state.message = 'The bell tolls once, for you.';
    log(state, 'You drown. The foundry keeps your ring.');
    return true;
  }

  // New player turn: statuses tick, Echo fades, energy and hand refill.
  alive(state).forEach((e) => {
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
    rollIntent(state, e);
  });
  if (!hasHook(state, 'block_persist')) state.block = 0;
  if (!hasHook(state, 'echo_persists')) c.echo = Math.max(0, c.echo - 1);
  c.turn += 1;
  c.cardsThisTurn = 0;
  c.energy = c.maxEnergy;
  drawCards(state, 5);
  const incoming = alive(state)
    .filter((e) => e.intent.kind === 'attack')
    .reduce((sum, e) => sum + e.intent.amt + e.str, 0);
  state.message = incoming > 0
    ? `Turn ${c.turn} — ${incoming} damage incoming. ECHO x${c.echo}, CHOIR ${c.choir}/${c.choirMax}.`
    : `Turn ${c.turn} — a breath of quiet water. ECHO x${c.echo}.`;
  log(state, `Turn ${c.turn} begins.`);
  return true;
}
