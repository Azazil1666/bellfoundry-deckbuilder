// Input: clicks land on the buttons render.js laid out this frame; keys mirror
// the same actions. One dispatch table, so mouse and keyboard can never drift.
import { cardById } from './cards.js';
import { playCard, endTurn } from './combat.js';
import {
  createRun, startRun, chooseNode, afterCombat, applyReward,
  restAction, shopAction, eventAction, continueRun,
} from './run.js';
import { bell, thud, chime } from './audio.js';

const firstAlive = (state) =>
  state.combat ? state.combat.enemies.findIndex((e) => e.hp > 0) : -1;

function needsTarget(card) {
  return !!card && card.dmg > 0 && !card.all;
}

// After any combat action, a finished fight hands over to the reward flow.
export function checkCombatEnd(state) {
  const c = state.combat;
  if (state.screen === 'combat' && c && (c.over || state.hp <= 0 ||
      (c.enemies.length && c.enemies.every((e) => e.hp <= 0)))) {
    afterCombat(state);
    if (state.screen === 'reward') chime();
    else thud();
    return true;
  }
  return false;
}

function tryPlay(state, handIdx, targetIdx) {
  const c = state.combat;
  if (!c || c.over) return false;
  const before = c.hand.length;
  const card = cardById(c.hand[handIdx]);
  const result = playCard(state, handIdx, targetIdx);
  const played = result === true || c.hand.length < before;
  if (played) {
    c.selected = null;
    bell(card && card.school === 'Bell' ? 523 : card && card.school === 'Drown' ? 294 : 392, 0.18);
    checkCombatEnd(state);
  }
  return played;
}

function clickCard(state, handIdx) {
  const c = state.combat;
  if (!c || c.over || handIdx < 0 || handIdx >= c.hand.length) return;
  const card = cardById(c.hand[handIdx]);
  if (!needsTarget(card)) { tryPlay(state, handIdx, Math.max(0, firstAlive(state))); return; }
  if (c.selected === handIdx) { // second click: swing at the first living enemy
    const t = firstAlive(state);
    if (t >= 0) tryPlay(state, handIdx, t);
    return;
  }
  c.selected = handIdx;
  bell(880, 0.06);
}

function usePotion(state, idx) {
  const potion = state.potions[idx];
  if (!potion) return;
  state.potions[idx] = null;
  const heal = potion.heal || 12;
  state.hp = Math.min(state.maxHp, state.hp + heal);
  state.message = `${potion.name || 'Tonic'}: healed ${heal} → ${state.hp}/${state.maxHp} HP.`;
  chime();
}

function restart(state) {
  const fresh = createRun(state.seed, state.ascension);
  Object.assign(state, fresh);
  startRun(state);
}

export function dispatch(state, action, arg) {
  switch (action) {
    case 'start': startRun(state); bell(392, 0.15); break;
    case 'node': chooseNode(state, arg); thud(); break;
    case 'card': clickCard(state, arg); break;
    case 'enemy': {
      const c = state.combat;
      if (c && c.selected != null) tryPlay(state, c.selected, arg);
      break;
    }
    case 'endTurn':
      if (state.screen === 'combat' && state.combat && !state.combat.over) {
        endTurn(state); thud(); checkCombatEnd(state);
      }
      break;
    case 'reward': applyReward(state, arg); chime(); break;
    case 'restHeal': restAction(state, 'heal'); chime(); break;
    case 'restUpgrade': restAction(state, 'upgrade'); bell(659, 0.15); break;
    case 'restRelic': restAction(state, 'relic'); bell(784, 0.15); break;
    case 'shopCard': shopAction(state, 'card', arg); bell(1046, 0.08); break;
    case 'shopRelic': shopAction(state, 'relic'); bell(784, 0.12); break;
    case 'shopLeave': shopAction(state, 'leave'); break;
    case 'eventChoice': eventAction(state, arg); bell(440, 0.1); break;
    case 'continue': continueRun(state); break;
    case 'restart': restart(state); break;
    case 'mapToggle': state.showMap = !state.showMap; break;
    case 'potion': usePotion(state, arg); break;
  }
  return state;
}

export function handleClick(state, x, y) {
  const buttons = state.buttons || [];
  for (let i = buttons.length - 1; i >= 0; i--) { // topmost first
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      dispatch(state, b.action, b.arg);
      return b;
    }
  }
  // Clicking empty water puts a selected card back down.
  if (state.combat) state.combat.selected = null;
  return null;
}

export function handleKey(state, key) {
  if (!key) return state;
  const k = key.length === 1 ? key.toLowerCase() : key;
  if (k >= '1' && k <= '9') { clickCard(state, Number(k) - 1); return state; }
  switch (k) {
    case 'e':
      if (state.screen === 'combat') dispatch(state, 'endTurn');
      break;
    case 'Enter':
      if (state.screen === 'combat') dispatch(state, 'endTurn');
      else if (state.screen === 'title') dispatch(state, 'start');
      else if (state.screen === 'summary') dispatch(state, 'restart');
      else dispatch(state, 'continue');
      break;
    case ' ':
    case 'Spacebar':
      if (state.screen === 'title') dispatch(state, 'start');
      else if (state.screen === 'summary') dispatch(state, 'restart');
      break;
    case 'm': dispatch(state, 'mapToggle'); break;
    case 'r':
      if (state.screen === 'summary' || state.screen === 'title') dispatch(state, 'restart');
      break;
  }
  return state;
}
