// relics.js — 30 cast-bronze relics that bend the rules of the descent.
// hook is the machine-readable rule; combat.js / run.js switch on it:
//   first_card_free  first card each turn costs 0
//   echo_persists    Echo never decays at end of turn
//   choir_slower     Choir meter is 4 rings longer (wakes later)
//   plus_energy      +1 energy every turn
//   start_block      begin each combat with 12 Block
//   start_echo       begin each combat at Echo x2
//   draw_first       draw 2 extra cards on turn 1
//   heal_combat_end  heal 6 after every combat won
//   heal_rest        rest-forge heals 12 extra (run.js)
//   start_str        begin each combat with +1 Strength
//   echo_damage      Echo damage bonus is doubled
//   barnacles        attackers take 3 damage back (thorns)
//   block_persist    Block does not reset between turns
//   gold_bonus       +25% gold from combat rewards (run.js)
//   shop_discount    shop prices -20% (run.js)
//   max_hp           +12 max HP on pickup (run.js, heal 12 too)
//   exhaust_draw     draw 1 whenever a card exhausts
//   weak_guard       Weak on you lasts 1 turn less (min 0)
//   choir_gift       when the Choir sings, gain 2 energy instead of nothing
//   second_wind      once per combat, survive lethal at 1 HP (combat.js)

export const RELICS = [
  { id: 'tuning-fork', name: 'Tuning Fork', rarity: 'common', hook: 'start_echo',
    text: 'Begin each combat at ECHO x2. The first ring is already in the air.' },
  { id: 'cork-float', name: 'Cork Float', rarity: 'common', hook: 'start_block',
    text: 'Begin each combat with 12 Block. It bobs. You bob with it.' },
  { id: 'apprentice-apron', name: "Apprentice's Apron", rarity: 'common', hook: 'max_hp',
    text: '+12 max HP. Scorched, patched, and somehow still warm.' },
  { id: 'spare-tongue', name: 'Spare Bell Tongue', rarity: 'common', hook: 'draw_first',
    text: 'Draw 2 extra cards on the first turn of each combat.' },
  { id: 'pilgrim-bowl', name: 'Pilgrim Bowl', rarity: 'common', hook: 'heal_rest',
    text: 'Rest-forge heals 12 extra HP. Someone always leaves soup.' },
  { id: 'greased-pulley', name: 'Greased Pulley', rarity: 'common', hook: 'shop_discount',
    text: 'Shop prices are 20% lower. The merchant hates this pulley.' },
  { id: 'barnacle-mail', name: 'Barnacle Mail', rarity: 'common', hook: 'barnacles',
    text: 'Attackers take 3 damage back. The barnacles object to being hit.' },
  { id: 'echo-jar', name: 'Echo Jar', rarity: 'uncommon', hook: 'echo_persists',
    text: 'Echo never fades. Every ring you have rung this combat still counts.' },
  { id: 'felt-hammer', name: 'Felt Hammer', rarity: 'uncommon', hook: 'choir_slower',
    text: 'The Choir wakes 4 rings later. Soft strikes, longer silence.' },
  { id: 'foundry-heart', name: 'Foundry Heart', rarity: 'rare', hook: 'plus_energy',
    text: '+1 energy every turn. It beats in time with the furnace.' },
  { id: 'first-light-clapper', name: 'First-Light Clapper', rarity: 'rare', hook: 'first_card_free',
    text: 'The first card you play each turn costs 0.' },
  { id: 'bronze-lung', name: 'Bronze Lung', rarity: 'uncommon', hook: 'start_str',
    text: 'Begin each combat with +1 Strength. Breathe in bronze, breathe out force.' },
  { id: 'resonant-crucible', name: 'Resonant Crucible', rarity: 'rare', hook: 'echo_damage',
    text: 'Echo damage bonus is doubled. The metal remembers every note.' },
  { id: 'tide-anchor', name: 'Tide Anchor', rarity: 'uncommon', hook: 'block_persist',
    text: 'Your Block does not reset between turns. Hold fast.' },
  { id: 'salvage-ledger', name: 'Salvage Ledger', rarity: 'common', hook: 'gold_bonus',
    text: '+25% gold from combat. Every drowned coin, accounted for.' },
  { id: 'ash-sieve', name: 'Ash Sieve', rarity: 'uncommon', hook: 'exhaust_draw',
    text: 'Draw 1 card whenever a card exhausts. Nothing is wasted.' },
  { id: 'wax-earplugs', name: 'Wax Earplugs', rarity: 'common', hook: 'weak_guard',
    text: 'Weak on you lasts 1 turn less. You simply do not hear the insult.' },
  { id: 'choir-loft-key', name: 'Choir Loft Key', rarity: 'rare', hook: 'choir_gift',
    text: 'When the Choir sings, gain 2 energy. Sing along, louder.' },
  { id: 'second-mould', name: 'Second Mould', rarity: 'rare', hook: 'second_wind',
    text: 'Once per combat, survive lethal damage at 1 HP. Cast again.' },
  { id: 'drowned-compass', name: 'Drowned Compass', rarity: 'common', hook: 'heal_combat_end',
    text: 'Heal 6 HP after every combat. North is wherever you are still alive.' },
  { id: 'molten-seal', name: 'Molten Seal', rarity: 'uncommon', hook: 'start_echo',
    text: 'Begin each combat at ECHO x2. The seal is still ringing.' },
  { id: 'keel-plate', name: 'Keel Plate', rarity: 'uncommon', hook: 'start_block',
    text: 'Begin each combat with 12 Block. Torn from a ship that rang once.' },
  { id: 'foremans-gloves', name: "Foreman's Gloves", rarity: 'uncommon', hook: 'start_str',
    text: 'Begin each combat with +1 Strength. The shift never really ended.' },
  { id: 'silent-rope', name: 'Silent Rope', rarity: 'uncommon', hook: 'choir_slower',
    text: 'The Choir wakes 4 rings later. The rope makes no sound at all.' },
  { id: 'glass-bell', name: 'Glass Bell', rarity: 'rare', hook: 'echo_persists',
    text: 'Echo never fades. Fragile, transparent, and impossible to unring.' },
  { id: 'bellows-of-dawn', name: 'Bellows of Dawn', rarity: 'rare', hook: 'plus_energy',
    text: '+1 energy every turn. It pumps light into the furnace.' },
  { id: 'undertow-charm', name: 'Undertow Charm', rarity: 'common', hook: 'barnacles',
    text: 'Attackers take 3 damage back. The current pulls both ways.' },
  { id: 'cartographers-bell', name: "Cartographer's Bell", rarity: 'common', hook: 'draw_first',
    text: 'Draw 2 extra cards on the first turn. The map unfolds faster.' },
  { id: 'widows-thimble', name: "Widow's Thimble", rarity: 'common', hook: 'heal_rest',
    text: 'Rest-forge heals 12 extra HP. She mended sails and founders alike.' },
  { id: 'the-unrung', name: 'The Unrung', rarity: 'rare', hook: 'first_card_free',
    text: 'The first card you play each turn costs 0. It waits. It has always waited.' },
];

const byId = new Map(RELICS.map((r) => [r.id, r]));
export function relicById(id) { return byId.get(id) || null; }
export function hasHook(state, hook) {
  return (state.relics || []).some((id) => { const r = byId.get(id); return r && r.hook === hook; });
}

// randomRelic(r, ownedIds) -> a relic id the player does not own yet,
// weighted common > uncommon > rare. Returns null when the pool is dry.
export function randomRelic(r, owned) {
  const ownedSet = new Set(owned || []);
  const pool = RELICS.filter((x) => !ownedSet.has(x.id));
  if (!pool.length) return null;
  const roll = typeof r === 'function' ? r() : Math.random();
  const tier = roll < 0.55 ? 'common' : roll < 0.87 ? 'uncommon' : 'rare';
  const inTier = pool.filter((x) => x.rarity === tier);
  const from = inTier.length ? inTier : pool;
  const pickRoll = typeof r === 'function' ? r() : Math.random();
  return from[Math.min(from.length - 1, Math.floor(pickRoll * from.length))].id;
}
