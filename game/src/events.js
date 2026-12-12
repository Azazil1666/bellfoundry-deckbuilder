// events.js — 12 flooded-foundry events, every choice priced on its label.
// effect/amt convention for run.js:
//   heal    amt = HP gained        gold   amt = gold gained (negative = pay)
//   hurt    amt = HP lost          card   amt = gold cost to gain a card (0 = free)
//   relic   amt = gold cost         upgrade amt = gold cost to upgrade a card
//   remove  amt = gold cost to remove a card from the deck
// Labels always show the price first, so the choice reads in one frame.

export const EVENTS = [
  { id: 'drowned-altar', name: 'The Drowned Altar',
    text: 'A bronze altar under clear water. Coins glint in the offering bowl, and something below is listening.',
    choices: [
      { label: 'OFFER 40 GOLD — GAIN A RELIC', detail: 'The water ripples, pleased.', effect: 'relic', amt: 40 },
      { label: 'TAKE THE COINS +45 GOLD', detail: 'The listening thing stops listening.', effect: 'gold', amt: 45 },
      { label: 'PRAY — HEAL 14 HP', detail: 'A low note, almost kind.', effect: 'heal', amt: 14 },
    ] },
  { id: 'mould-of-you', name: 'A Mould Shaped Like You',
    text: 'An open casting mould, exactly your height. The bronze inside is still liquid and still warm.',
    choices: [
      { label: 'STEP IN — LOSE 9 HP, GAIN A CARD', detail: 'It casts the best part of you.', effect: 'card', amt: 0 },
      { label: 'SMASH IT — +30 GOLD', detail: 'Bronze is bronze, even yours.', effect: 'gold', amt: 30 },
      { label: 'WALK AWAY', detail: 'Some moulds should stay empty.', effect: 'gold', amt: 0 },
    ] },
  { id: 'choir-rehearsal', name: 'Choir Rehearsal',
    text: 'Behind a flooded door, voices practise a chord that has no name. Joining would teach you something. Or cost you.',
    choices: [
      { label: 'SING ALONG — LOSE 7 HP, UPGRADE A CARD', detail: 'Your voice comes back stronger.', effect: 'upgrade', amt: 0 },
      { label: 'LISTEN — HEAL 10 HP', detail: 'The chord holds you up like hands.', effect: 'heal', amt: 10 },
      { label: 'SLIP PAST', detail: 'The rehearsal continues without you.', effect: 'gold', amt: 0 },
    ] },
  { id: 'salvage-diver', name: 'The Salvage Diver',
    text: 'A diver in a brass helmet surfaces beside you, holding a dripping crate. "Foundry rates," she bubbles.',
    choices: [
      { label: 'PAY 35 GOLD — GAIN A RELIC', detail: 'She does not haggle. The deep set the price.', effect: 'relic', amt: 35 },
      { label: 'PAY 15 GOLD — GAIN A CARD', detail: 'A card, cast thin as a wafer.', effect: 'card', amt: 15 },
      { label: 'DECLINE', detail: 'She shrugs and sinks.', effect: 'gold', amt: 0 },
    ] },
  { id: 'cracked-furnace', name: 'The Cracked Furnace',
    text: 'A furnace split down its belly, embers breathing in the floodwater. You could reforge something in the heat.',
    choices: [
      { label: 'REFORGE — UPGRADE A CARD, LOSE 6 HP', detail: 'The heat takes its fee in skin.', effect: 'upgrade', amt: 0 },
      { label: 'RAKE THE EMBERS +25 GOLD', detail: 'Half-melted coins, still spendable.', effect: 'gold', amt: 25 },
      { label: 'WARM YOUR HANDS — HEAL 8 HP', detail: 'Briefly, the foundry is kind.', effect: 'heal', amt: 8 },
    ] },
  { id: 'bell-that-rang-itself', name: 'The Bell That Rang Itself',
    text: 'A small bell on a plinth rings once as you approach, though nothing touched it. It is waiting for an answer.',
    choices: [
      { label: 'ANSWER IT — LOSE 10 HP, GAIN A RELIC', detail: 'The second ring is yours now.', effect: 'relic', amt: 0 },
      { label: 'MUFFLE IT — REMOVE A CARD', detail: 'Silence, bought with a memory.', effect: 'remove', amt: 0 },
      { label: 'BOW AND LEAVE', detail: 'It rings once more, disappointed.', effect: 'gold', amt: 0 },
    ] },
  { id: 'flooded-ledger', name: 'The Flooded Ledger',
    text: 'The pay ledger of the old foundry, pages swollen but legible. Your name is in it. So is a debt.',
    choices: [
      { label: 'SETTLE 30 GOLD — REMOVE A CARD', detail: 'The debt was never money. Now it is settled.', effect: 'remove', amt: 30 },
      { label: 'TEAR OUT YOUR PAGE +20 GOLD', detail: 'Someone else will pay. Probably.', effect: 'gold', amt: 20 },
      { label: 'READ THE LAST ENTRY — HEAL 12 HP', detail: '"We rang so the water would know our names."', effect: 'heal', amt: 12 },
    ] },
  { id: 'tide-pool-mirror', name: 'Tide-Pool Mirror',
    text: 'A still pool reflects you a moment too late. The reflection is holding a card you do not own.',
    choices: [
      { label: 'REACH IN — LOSE 8 HP, GAIN A CARD', detail: 'The reflection lets go, smiling.', effect: 'card', amt: 0 },
      { label: 'DRINK — HEAL 16 HP', detail: 'It tastes of rain and pennies.', effect: 'heal', amt: 16 },
      { label: 'BREAK THE SURFACE', detail: 'Ripples. Just ripples. Probably.', effect: 'gold', amt: 0 },
    ] },
  { id: 'apprentice-ghost', name: "The Apprentice's Ghost",
    text: 'A young ghost in a scorched apron is still sweeping the casting floor. "One more shift," he says. "Then I rest."',
    choices: [
      { label: 'HELP HIM SWEEP — HEAL 18 HP', detail: 'He rests. Some of the rest is yours.', effect: 'heal', amt: 18 },
      { label: 'ASK ABOUT THE DEEP — UPGRADE A CARD', detail: 'He shows you where the bronze is thin.', effect: 'upgrade', amt: 0 },
      { label: 'TAKE HIS BROOM +15 GOLD', detail: 'It is heavier than it looks.', effect: 'gold', amt: 15 },
    ] },
  { id: 'sunken-vault', name: 'The Sunken Vault',
    text: 'A vault door, ajar, water pouring out in a slow bronze-lit sheet. Inside: the foundry payroll, and a pressure change.',
    choices: [
      { label: 'DIVE IN — LOSE 12 HP, +70 GOLD', detail: 'Worth it. Probably worth it.', effect: 'gold', amt: 70 },
      { label: 'REACH FROM THE DOOR +30 GOLD', detail: 'Safe, shallow, sensible.', effect: 'gold', amt: 30 },
      { label: 'SEAL IT SHUT — HEAL 10 HP', detail: 'Some doors are load-bearing.', effect: 'heal', amt: 10 },
    ] },
  { id: 'wandering-tuner', name: 'The Wandering Tuner',
    text: 'An old tuner with a case of forks offers to retune your deck. "Everything here is a quarter-tone flat," she says.',
    choices: [
      { label: 'PAY 25 GOLD — UPGRADE A CARD', detail: 'A pure note, struck once.', effect: 'upgrade', amt: 25 },
      { label: 'PAY 25 GOLD — REMOVE A CARD', detail: 'The false note, filed away.', effect: 'remove', amt: 25 },
      { label: 'ASK FOR A SONG — HEAL 9 HP', detail: 'She plays the foundry back into tune.', effect: 'heal', amt: 9 },
    ] },
  { id: 'last-cast', name: 'The Last Cast',
    text: 'One crucible remains unpoured, metal mirror-bright. Whatever you cast now, the foundry will remember.',
    choices: [
      { label: 'CAST A RELIC — PAY 50 GOLD', detail: 'Your finest work. The water applauds.', effect: 'relic', amt: 50 },
      { label: 'CAST COINS +55 GOLD', detail: 'Practical. The founder would approve.', effect: 'gold', amt: 55 },
      { label: 'CAST A CARD — FREE', detail: 'Thin, bright, and entirely yours.', effect: 'card', amt: 0 },
    ] },
];

const byId = new Map(EVENTS.map((e) => [e.id, e]));
export function eventById(id) { return byId.get(id) || null; }
export function randomEvent(r, seen) {
  const seenSet = new Set(seen || []);
  const pool = EVENTS.filter((e) => !seenSet.has(e.id));
  const from = pool.length ? pool : EVENTS;
  const roll = typeof r === 'function' ? r() : Math.random();
  return from[Math.min(from.length - 1, Math.floor(roll * from.length))].id;
}
