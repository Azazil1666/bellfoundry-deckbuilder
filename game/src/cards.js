// BELLFOUNDRY — the card pool: exactly 72 original cards in three schools.
// Strike = hammers, slag and raw damage. Bell = Echo / Resonate / Toll combos.
// Drown = Weak, Submerge and dragging things under. Keywords cross-reference:
// Echo stacks make the next card cheaper and harder; Resonate pays per Echo;
// Submerge rewards a quiet turn; Toll cashes Echo in. Every ring also feeds
// the Choir meter, so card text argues with itself on purpose.
//
// Field contract (combat.js reads these, nothing else):
//   id, name, cost 0-3, school, type, rarity, text,
//   dmg, block, draw, energy, echoGain, weak, vuln, str, heal,
//   all (hits every enemy), exhaust (removed for the rest of the fight).

const base = {
  dmg: 0, block: 0, draw: 0, energy: 0, echoGain: 0,
  weak: 0, vuln: 0, str: 0, heal: 0, all: false, exhaust: false,
};
const c = (id, name, cost, school, type, rarity, text, fx = {}) =>
  ({ id, name, cost, school, type, rarity, text, ...base, ...fx });

export const CARDS = [
  // ---- STRIKE (24): the founder's hammer ---------------------------------
  c('bronze-strike', 'Bronze Strike', 1, 'Strike', 'attack', 'starter',
    'Deal 6 damage. The first ring is always honest.', { dmg: 6 }),
  c('foundry-guard', 'Foundry Guard', 1, 'Strike', 'skill', 'starter',
    'Gain 5 Block. Stand where the mould stood.', { block: 5 }),
  c('hammerfall', 'Hammerfall', 1, 'Strike', 'attack', 'common',
    'Deal 9 damage.', { dmg: 9 }),
  c('slag-splash', 'Slag Splash', 1, 'Strike', 'attack', 'common',
    'Deal 5 damage to ALL enemies. Apply 1 Weak.', { dmg: 5, weak: 1, all: true }),
  c('rivet-jab', 'Rivet Jab', 0, 'Strike', 'attack', 'common',
    'Deal 4 damage. Draw 1 card. Cheap rings still wake the Choir.', { dmg: 4, draw: 1 }),
  c('anvil-stance', 'Anvil Stance', 1, 'Strike', 'skill', 'common',
    'Gain 8 Block.', { block: 8 }),
  c('quench-strike', 'Quench Strike', 1, 'Strike', 'attack', 'common',
    'Deal 7 damage. Gain 4 Block as the steam clears.', { dmg: 7, block: 4 }),
  c('ingot-throw', 'Ingot Throw', 1, 'Strike', 'attack', 'common',
    'Deal 8 damage. Apply 1 Vulnerable.', { dmg: 8, vuln: 1 }),
  c('bellows-breath', 'Bellows Breath', 0, 'Strike', 'skill', 'common',
    'Gain 1 Energy. Draw 1 card. Exhaust.', { energy: 1, draw: 1, exhaust: true }),
  c('pinion-strike', 'Pinion Strike', 1, 'Strike', 'attack', 'common',
    'Deal 6 damage. Apply 1 Weak.', { dmg: 6, weak: 1 }),
  c('counterweight', 'Counterweight', 1, 'Strike', 'skill', 'common',
    'Gain 6 Block. Draw 1 card.', { block: 6, draw: 1 }),
  c('crucible-edge', 'Crucible Edge', 2, 'Strike', 'attack', 'uncommon',
    'Deal 12 damage. Resonate: +2 damage per Echo stack.', { dmg: 12 }),
  c('twin-hammers', 'Twin Hammers', 2, 'Strike', 'attack', 'uncommon',
    'Deal 5 damage to ALL enemies, twice the noise, twice the Echo.',
    { dmg: 5, all: true, echoGain: 1 }),
  c('tempered-guard', 'Tempered Guard', 2, 'Strike', 'skill', 'uncommon',
    'Gain 11 Block.', { block: 11 }),
  c('spark-shower', 'Spark Shower', 1, 'Strike', 'attack', 'uncommon',
    'Deal 3 damage to ALL enemies. Apply 1 Weak to ALL.',
    { dmg: 3, weak: 1, all: true }),
  c('forge-rhythm', 'Forge Rhythm', 1, 'Strike', 'power', 'uncommon',
    'Gain 2 Strength. The hammer keeps time so you do not have to.', { str: 2 }),
  c('slag-armor', 'Slag Armor', 1, 'Strike', 'skill', 'uncommon',
    'Gain 7 Block. Heal 3. It cools into the shape of you.', { block: 7, heal: 3 }),
  c('overheat', 'Overheat', 2, 'Strike', 'attack', 'uncommon',
    'Deal 14 damage. Toll: spend all Echo, +3 damage each.', { dmg: 14 }),
  c('slag-tide', 'Slag Tide', 2, 'Strike', 'attack', 'uncommon',
    'Deal 6 damage to ALL enemies. Gain 5 Block.', { dmg: 6, block: 5, all: true }),
  c('molten-arc', 'Molten Arc', 3, 'Strike', 'attack', 'rare',
    'Deal 16 damage to ALL enemies.', { dmg: 16, all: true }),
  c('founders-blow', "Founder's Blow", 2, 'Strike', 'attack', 'rare',
    'Deal 20 damage. One swing, cast before you were born.', { dmg: 20 }),
  c('adamant-pour', 'Adamant Pour', 2, 'Strike', 'skill', 'rare',
    'Gain 18 Block. Draw 2 cards.', { block: 18, draw: 2 }),
  c('white-hot-rage', 'White-Hot Rage', 1, 'Strike', 'power', 'rare',
    'Gain 3 Strength and 1 Energy. The Choir hears this one.', { str: 3, energy: 1 }),
  c('hammer-of-hours', 'Hammer of Hours', 2, 'Strike', 'attack', 'rare',
    'Deal 11 damage. Draw 2 cards. Gain 1 Echo.', { dmg: 11, draw: 2, echoGain: 1 }),

  // ---- BELL (24): Echo, Resonate, Toll -----------------------------------
  c('first-toll', 'First Toll', 1, 'Bell', 'skill', 'starter',
    'Gain 2 Echo. Gain 3 Block. Somewhere below, something turns over.',
    { echoGain: 2, block: 3 }),
  c('chime-cut', 'Chime Cut', 1, 'Bell', 'attack', 'common',
    'Deal 6 damage. Gain 1 Echo.', { dmg: 6, echoGain: 1 }),
  c('bronze-peal', 'Bronze Peal', 1, 'Bell', 'attack', 'common',
    'Deal 5 damage to ALL enemies. Gain 1 Echo.', { dmg: 5, echoGain: 1, all: true }),
  c('listen-deep', 'Listen Deep', 1, 'Bell', 'skill', 'common',
    'Draw 2 cards. Gain 1 Echo.', { draw: 2, echoGain: 1 }),
  c('tolling-guard', 'Tolling Guard', 1, 'Bell', 'skill', 'common',
    'Gain 7 Block. Gain 1 Echo.', { block: 7, echoGain: 1 }),
  c('resonant-jab', 'Resonant Jab', 0, 'Bell', 'attack', 'common',
    'Deal 4 damage. Gain 1 Echo. Resonate: free while Echo rings.',
    { dmg: 4, echoGain: 1 }),
  c('echo-step', 'Echo Step', 1, 'Bell', 'skill', 'common',
    'Gain 4 Block. Draw 1 card. Gain 1 Echo.', { block: 4, draw: 1, echoGain: 1 }),
  c('choir-ward', 'Choir Ward', 1, 'Bell', 'skill', 'common',
    'Gain 6 Block. Apply 1 Weak. Sing softer than they do.', { block: 6, weak: 1 }),
  c('peal-and-parry', 'Peal and Parry', 1, 'Bell', 'attack', 'common',
    'Deal 5 damage. Gain 5 Block.', { dmg: 5, block: 5 }),
  c('undertoll', 'Undertoll', 1, 'Bell', 'attack', 'common',
    'Deal 7 damage. Apply 1 Weak. Gain 1 Echo.', { dmg: 7, weak: 1, echoGain: 1 }),
  c('bell-note', 'Bell Note', 2, 'Bell', 'attack', 'uncommon',
    'Deal 9 damage. Gain 2 Echo.', { dmg: 9, echoGain: 2 }),
  c('harmonic-strike', 'Harmonic Strike', 1, 'Bell', 'attack', 'uncommon',
    'Deal 8 damage. Resonate: +3 damage per Echo stack, then Echo fades.',
    { dmg: 8 }),
  c('deafening-peal', 'Deafening Peal', 2, 'Bell', 'attack', 'uncommon',
    'Deal 7 damage to ALL enemies. Apply 2 Weak to ALL.',
    { dmg: 7, weak: 2, all: true }),
  c('second-ring', 'Second Ring', 1, 'Bell', 'skill', 'uncommon',
    'Draw 2 cards. Gain 1 Energy and 1 Echo.', { draw: 2, energy: 1, echoGain: 1 }),
  c('bronze-choir', 'Bronze Choir', 2, 'Bell', 'power', 'uncommon',
    'Gain 2 Strength. Your Echo never fades at end of turn.', { str: 2 }),
  c('toll-of-dawn', 'Toll of Dawn', 2, 'Bell', 'skill', 'uncommon',
    'Heal 6. Gain 6 Block. Gain 1 Echo.', { heal: 6, block: 6, echoGain: 1 }),
  c('shattering-note', 'Shattering Note', 2, 'Bell', 'attack', 'uncommon',
    'Deal 13 damage. Apply 2 Vulnerable.', { dmg: 13, vuln: 2 }),
  c('ring-true', 'Ring True', 2, 'Bell', 'attack', 'uncommon',
    'Deal 10 damage. Gain 5 Block and 1 Echo.', { dmg: 10, block: 5, echoGain: 1 }),
  c('cathedral-fall', 'Cathedral Fall', 3, 'Bell', 'attack', 'rare',
    'Deal 18 damage to ALL enemies. Gain 2 Echo.', { dmg: 18, echoGain: 2, all: true }),
  c('perfect-pitch', 'Perfect Pitch', 1, 'Bell', 'power', 'rare',
    'Gain 1 Strength. Resonate cards also draw 1 card.', { str: 1, draw: 1 }),
  c('endless-echo', 'Endless Echo', 2, 'Bell', 'skill', 'rare',
    'Gain 3 Echo. Draw 2 cards. The ring refuses to end.',
    { echoGain: 3, draw: 2 }),
  c('grand-toll', 'Grand Toll', 2, 'Bell', 'attack', 'rare',
    'Deal 15 damage. Gain 3 Echo. Toll the deep bell once, loudly.',
    { dmg: 15, echoGain: 3 }),
  c('bellheart', 'Bellheart', 2, 'Bell', 'skill', 'rare',
    'Heal 10. Gain 10 Block. Exhaust.', { heal: 10, block: 10, exhaust: true }),
  c('mute-the-choir', 'Mute the Choir', 2, 'Bell', 'skill', 'rare',
    'Apply 3 Weak and 2 Vulnerable to ALL enemies. Silence, bought dearly.',
    { weak: 3, vuln: 2, all: true }),

  // ---- DROWN (24): Weak, Submerge, the cold water ------------------------
  c('cold-undertow', 'Cold Undertow', 1, 'Drown', 'attack', 'starter',
    'Deal 5 damage. Apply 1 Weak. The water pulls first.', { dmg: 5, weak: 1 }),
  c('silt-guard', 'Silt Guard', 1, 'Drown', 'skill', 'common',
    'Gain 6 Block. Heal 2.', { block: 6, heal: 2 }),
  c('drag-under', 'Drag Under', 1, 'Drown', 'attack', 'common',
    'Deal 7 damage. Apply 1 Weak.', { dmg: 7, weak: 1 }),
  c('black-water', 'Black Water', 1, 'Drown', 'attack', 'common',
    'Deal 5 damage to ALL enemies. Apply 1 Weak to ALL.',
    { dmg: 5, weak: 1, all: true }),
  c('breath-held', 'Breath Held', 1, 'Drown', 'skill', 'common',
    'Gain 8 Block. Submerge: if you played no attack this turn, draw 1 card.',
    { block: 8, draw: 1 }),
  c('drowned-hand', 'Drowned Hand', 1, 'Drown', 'attack', 'common',
    'Deal 8 damage. Apply 1 Vulnerable.', { dmg: 8, vuln: 1 }),
  c('undertow-step', 'Undertow Step', 1, 'Drown', 'skill', 'common',
    'Draw 2 cards. Apply 1 Weak. Move where the current already went.',
    { draw: 2, weak: 1 }),
  c('barnacle-coat', 'Barnacle Coat', 1, 'Drown', 'skill', 'common',
    'Gain 7 Block. Attackers take 2 damage from the shell.', { block: 7 }),
  c('cold-current', 'Cold Current', 1, 'Drown', 'attack', 'common',
    'Deal 6 damage. Draw 1 card.', { dmg: 6, draw: 1 }),
  c('wreckers-lantern', "Wrecker's Lantern", 1, 'Drown', 'skill', 'common',
    'Heal 4. Gain 4 Block. Draw 1 card.', { heal: 4, block: 4, draw: 1 }),
  c('submerge', 'Submerge', 2, 'Drown', 'skill', 'uncommon',
    'Gain 10 Block. Heal 3. Submerge: the Choir meter does not advance.',
    { block: 10, heal: 3 }),
  c('pressure-drop', 'Pressure Drop', 1, 'Drown', 'attack', 'uncommon',
    'Deal 11 damage. Apply 2 Vulnerable.', { dmg: 11, vuln: 2 }),
  c('silt-bloom', 'Silt Bloom', 1, 'Drown', 'skill', 'uncommon',
    'Heal 7. Draw 1 card. Something down here still flowers.', { heal: 7, draw: 1 }),
  c('riptide', 'Riptide', 2, 'Drown', 'attack', 'uncommon',
    'Deal 9 damage to ALL enemies.', { dmg: 9, all: true }),
  c('grave-current', 'Grave Current', 2, 'Drown', 'power', 'uncommon',
    'Gain 2 Strength. Weak you apply lasts 1 extra turn.', { str: 2 }),
  c('floodgate', 'Floodgate', 2, 'Drown', 'skill', 'uncommon',
    'Gain 12 Block. Apply 2 Weak to ALL enemies.', { block: 12, weak: 2, all: true }),
  c('drowned-choir-song', 'Drowned Choir Song', 2, 'Drown', 'attack', 'uncommon',
    'Deal 8 damage to ALL enemies. Gain 1 Echo. Sing it back at them.',
    { dmg: 8, echoGain: 1, all: true }),
  c('abyssal-grip', 'Abyssal Grip', 2, 'Drown', 'attack', 'uncommon',
    'Deal 14 damage. Apply 2 Weak.', { dmg: 14, weak: 2 }),
  c('leviathan-bell', 'Leviathan Bell', 3, 'Drown', 'attack', 'rare',
    'Deal 22 damage. Gain 2 Echo. Something vast answers from below.',
    { dmg: 22, echoGain: 2 }),
  c('sunken-cathedral', 'Sunken Cathedral', 2, 'Drown', 'skill', 'rare',
    'Gain 16 Block. Heal 6.', { block: 16, heal: 6 }),
  c('tide-that-answers', 'Tide That Answers', 3, 'Drown', 'attack', 'rare',
    'Deal 12 damage to ALL enemies. Apply 2 Weak to ALL.',
    { dmg: 12, weak: 2, all: true }),
  c('last-breath', 'Last Breath', 2, 'Drown', 'skill', 'rare',
    'Heal 12. Draw 3 cards. Exhaust. Spend it well.', { heal: 12, draw: 3, exhaust: true }),
  c('drown-the-sun', 'Drown the Sun', 2, 'Drown', 'attack', 'rare',
    'Deal 17 damage. Apply 3 Vulnerable.', { dmg: 17, vuln: 3 }),
  c('stillwater-mirror', 'Stillwater Mirror', 1, 'Drown', 'power', 'rare',
    'Gain 1 Strength. Submerge: Block you gain also heals 1.', { str: 1, heal: 1 }),
];

const BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export function cardById(id) {
  return BY_ID.get(id);
}

// The 10-card starting deck: 4 strikes, 4 guards, 1 Bell, 1 Drown.
export const STARTER_DECK = [
  'bronze-strike', 'bronze-strike', 'bronze-strike', 'bronze-strike',
  'foundry-guard', 'foundry-guard', 'foundry-guard', 'foundry-guard',
  'first-toll',
  'cold-undertow',
];

// Three distinct non-starter reward choices. Rarity odds improve by act:
// act 1 mostly commons, act 3 a real chance at rares. `rand` is a seeded
// rng function from config.js, so reward screens are reproducible per seed.
export function rewardPool(rand, act = 1) {
  const weights = act >= 3
    ? { common: 40, uncommon: 38, rare: 22 }
    : act === 2
      ? { common: 52, uncommon: 34, rare: 14 }
      : { common: 64, uncommon: 28, rare: 8 };
  const pool = CARDS.filter((card) => card.rarity !== 'starter');
  const chosen = [];
  let guard = 0;
  while (chosen.length < 3 && guard++ < 200) {
    const roll = rand() * 100;
    const rarity = roll < weights.rare ? 'rare'
      : roll < weights.rare + weights.uncommon ? 'uncommon' : 'common';
    const tier = pool.filter(
      (card) => card.rarity === rarity && !chosen.includes(card));
    if (tier.length === 0) continue;
    chosen.push(tier[Math.floor(rand() * tier.length) % tier.length]);
  }
  // Deterministic fallback, unreachable with 68 non-starter cards.
  for (const card of pool) {
    if (chosen.length >= 3) break;
    if (!chosen.includes(card)) chosen.push(card);
  }
  return chosen;
}
