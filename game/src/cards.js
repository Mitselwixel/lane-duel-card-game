// Emberfall Duel — card pool, elements and deck recipes.
// Every name, creature and tactic here is original to this game.
//
// Card fields:
//   id, name, el (element), cost, atk, hp   — units
//   kind: 'tactic', target: 'enemy' | 'ally' | 'none'  — one-shot tactics
//   kw: keywords — shield | pierce | venom | drain | splash | rush
//   onPlay: { draw, heal, burn, energy, buffAllies, shieldAllies }
//   text: rules text shown on the card face
//   icon: emblem drawn in the card art window

export const ELEMENTS = {
  ember: { name: 'Ember', glyph: 'flame', hue: 18,  deep: '#3a0d05', mid: '#a83208', bright: '#ff9a3c', ink: '#ffe3c2' },
  tide:  { name: 'Tide',  glyph: 'wave',  hue: 205, deep: '#04182e', mid: '#0d5a8a', bright: '#4fc3ff', ink: '#d8f2ff' },
  grove: { name: 'Grove', glyph: 'leaf',  hue: 128, deep: '#06240f', mid: '#1d7a3a', bright: '#7fe08a', ink: '#e2ffd9' },
  storm: { name: 'Storm', glyph: 'bolt',  hue: 262, deep: '#1c0a38', mid: '#5b2ea6', bright: '#c99aff', ink: '#f0e4ff' },
};

export const KEYWORDS = {
  shield: { label: 'Aegis',  text: 'Aegis: ignores the first damage it takes.' },
  pierce: { label: 'Pierce', text: 'Pierce: excess damage hits the enemy hero.' },
  venom:  { label: 'Venom',  text: 'Venom: destroys any unit it damages.' },
  drain:  { label: 'Drain',  text: 'Drain: heals your hero for damage dealt.' },
  splash: { label: 'Splash', text: 'Splash: also deals 1 to neighbouring lanes.' },
  rush:   { label: 'Rush',   text: 'Rush: attacks the turn it is played.' },
};

const U = (id, name, el, cost, atk, hp, icon, text, extra = {}) =>
  ({ id, name, el, cost, atk, hp, icon, text, kind: 'unit', kw: [], ...extra });
const T = (id, name, el, cost, icon, target, text, extra = {}) =>
  ({ id, name, el, cost, atk: 0, hp: 0, icon, target, text, kind: 'tactic', kw: [], ...extra });

export const POOL = [
  // ---- Ember: burn, pierce, raw aggression -------------------------------
  U('cinder_imp',   'Cinder Imp',      'ember', 1, 2, 1, 'flame',  'Rush.', { kw: ['rush'] }),
  U('ash_hound',    'Ash Hound',       'ember', 2, 3, 2, 'fang',   'Pierce.', { kw: ['pierce'] }),
  U('magma_brute',  'Magma Brute',     'ember', 4, 5, 4, 'claw',   'Pierce.', { kw: ['pierce'] }),
  U('pyre_acolyte', 'Pyre Acolyte',    'ember', 3, 3, 3, 'eye',    'On play: burn 2.', { onPlay: { burn: 2 } }),
  U('ember_drake',  'Ember Drake',     'ember', 6, 7, 5, 'wing',   'Pierce. Splash.', { kw: ['pierce', 'splash'] }),
  U('crown_of_ash', 'Crown of Ash',    'ember', 8, 9, 8, 'crown',  'Pierce. On play: burn 3.', { kw: ['pierce'], onPlay: { burn: 3 } }),
  T('searing_brand','Searing Brand',   'ember', 2, 'flame', 'enemy', 'Deal 3 damage to an enemy unit.', { damage: 3 }),
  T('wildfire',     'Wildfire',        'ember', 5, 'flame', 'none',  'Deal 2 damage to every enemy unit.', { damageAll: 2 }),

  // ---- Tide: draw, aegis, drain ------------------------------------------
  U('mist_sprite',  'Mist Sprite',     'tide', 1, 1, 2, 'drop',    'On play: draw a card.', { onPlay: { draw: 1 } }),
  U('pearl_warden', 'Pearl Warden',    'tide', 2, 2, 4, 'shield',  'Aegis.', { kw: ['shield'] }),
  U('undertow_eel', 'Undertow Eel',    'tide', 3, 4, 3, 'wave',    'Drain.', { kw: ['drain'] }),
  U('tide_oracle',  'Tide Oracle',     'tide', 4, 3, 5, 'eye',     'On play: draw 2 cards.', { onPlay: { draw: 2 } }),
  U('abyss_leviathan','Abyss Leviathan','tide', 7, 7, 9, 'wave',   'Aegis. Drain.', { kw: ['shield', 'drain'] }),
  T('healing_rain', 'Healing Rain',    'tide', 2, 'drop', 'none',   'Restore 6 life to your hero.', { heal: 6 }),
  T('second_wind',  'Second Wind',     'tide', 3, 'wave', 'ally',   'Give an ally +2/+3 and Aegis.', { buff: [2, 3], grantShield: true }),

  // ---- Grove: bulk, venom, growth ----------------------------------------
  U('thorn_sprite', 'Thorn Sprite',    'grove', 1, 1, 1, 'leaf',   'Venom.', { kw: ['venom'] }),
  U('mossback',     'Mossback Elder',  'grove', 3, 2, 7, 'leaf',   'On play: restore 3 life.', { onPlay: { heal: 3 } }),
  U('briar_stag',   'Briar Stag',      'grove', 4, 4, 6, 'antler', 'On play: allies get +1/+1.', { onPlay: { buffAllies: 1 } }),
  U('venom_mamba',  'Venom Mamba',     'grove', 4, 3, 4, 'fang',   'Venom. Rush.', { kw: ['venom', 'rush'] }),
  U('heartwood',    'Heartwood Titan', 'grove', 7, 6, 11, 'crown', 'On play: restore 5 life.', { onPlay: { heal: 5 } }),
  T('overgrowth',   'Overgrowth',      'grove', 3, 'leaf', 'none',  'Your units get +1/+2.', { buffAll: [1, 2] }),
  T('root_snare',   'Root Snare',      'grove', 2, 'leaf', 'enemy', 'Deal 2 damage and exhaust an enemy unit.', { damage: 2, exhaust: true }),

  // ---- Storm: rush, splash, tempo ----------------------------------------
  U('spark_fox',    'Spark Fox',       'storm', 1, 2, 1, 'bolt',   'Rush.', { kw: ['rush'] }),
  U('gale_duelist', 'Gale Duelist',    'storm', 2, 3, 2, 'wing',   'Rush.', { kw: ['rush'] }),
  U('thunder_roc',  'Thunder Roc',     'storm', 5, 5, 5, 'wing',   'Splash.', { kw: ['splash'] }),
  U('storm_herald', 'Storm Herald',    'storm', 4, 4, 4, 'bolt',   'On play: gain 2 energy.', { onPlay: { energy: 2 } }),
  U('tempest_lord', 'Tempest Lord',    'storm', 8, 8, 8, 'crown',  'Rush. Splash.', { kw: ['rush', 'splash'] }),
  T('chain_lightning','Chain Lightning','storm', 4, 'bolt', 'enemy','Deal 4 to an enemy unit, 1 to its neighbours.', { damage: 4, splashDamage: 1 }),
  T('tailwind',     'Tailwind',        'storm', 1, 'wing', 'none',  'Draw a card. Your units are ready to attack.', { draw: 1, readyAll: true }),
];

export const BY_ID = Object.fromEntries(POOL.map(c => [c.id, c]));

// Deck recipes: [cardId, copies]. 26 cards each. The player's deck leans
// balanced; the AI deck shifts with difficulty (see main.js).
export const PLAYER_DECK = [
  ['cinder_imp', 2], ['ash_hound', 2], ['pyre_acolyte', 1], ['magma_brute', 1], ['ember_drake', 1],
  ['mist_sprite', 2], ['pearl_warden', 2], ['undertow_eel', 1], ['tide_oracle', 1],
  ['thorn_sprite', 2], ['mossback', 1], ['briar_stag', 1], ['venom_mamba', 1],
  ['spark_fox', 2], ['gale_duelist', 1], ['storm_herald', 1], ['thunder_roc', 1],
  ['searing_brand', 1], ['healing_rain', 1], ['chain_lightning', 1],
]; // 26

export const AI_DECKS = {
  squire: [
    ['cinder_imp', 2], ['ash_hound', 1], ['mist_sprite', 2], ['pearl_warden', 1],
    ['thorn_sprite', 2], ['mossback', 1], ['spark_fox', 2], ['gale_duelist', 1],
    ['pyre_acolyte', 1], ['undertow_eel', 1], ['briar_stag', 1], ['storm_herald', 1],
    ['magma_brute', 1], ['tide_oracle', 1], ['venom_mamba', 1], ['thunder_roc', 1],
    ['searing_brand', 1], ['healing_rain', 1], ['root_snare', 1], ['tailwind', 1],
  ], // 24
  knight: [
    ['cinder_imp', 2], ['ash_hound', 2], ['pyre_acolyte', 1], ['magma_brute', 1], ['ember_drake', 1],
    ['mist_sprite', 1], ['pearl_warden', 2], ['undertow_eel', 1], ['tide_oracle', 1],
    ['thorn_sprite', 2], ['briar_stag', 1], ['venom_mamba', 1], ['mossback', 1],
    ['spark_fox', 1], ['gale_duelist', 2], ['storm_herald', 1], ['thunder_roc', 1],
    ['searing_brand', 1], ['healing_rain', 1], ['second_wind', 1], ['root_snare', 1],
  ], // 26
  warlord: [
    ['cinder_imp', 2], ['ash_hound', 2], ['pyre_acolyte', 2], ['magma_brute', 1], ['ember_drake', 1], ['crown_of_ash', 1],
    ['pearl_warden', 2], ['undertow_eel', 1], ['tide_oracle', 1], ['abyss_leviathan', 1],
    ['thorn_sprite', 1], ['briar_stag', 1], ['venom_mamba', 1], ['heartwood', 1],
    ['spark_fox', 1], ['gale_duelist', 1], ['storm_herald', 1], ['thunder_roc', 1], ['tempest_lord', 1],
    ['searing_brand', 1], ['wildfire', 1], ['chain_lightning', 1], ['overgrowth', 1],
  ], // 27
};

export const DIFFICULTIES = {
  squire:  { label: 'Squire',  blurb: 'A gentler rival. 24 life.', aiLife: 24 },
  knight:  { label: 'Knight',  blurb: 'An even duel. 27 life.',    aiLife: 27 },
  warlord: { label: 'Warlord', blurb: 'A ruthless deck. 32 life.', aiLife: 32 },
};

// One-line flavour, shown under the rules text on the card face.
export const FLAVOR = {
  cinder_imp: 'It giggles before it bites.',
  ash_hound: 'It tracks by the smell of smoke.',
  magma_brute: 'The mountain learned to walk.',
  pyre_acolyte: 'Every prayer ends in sparks.',
  ember_drake: 'Its shadow arrives before the fire.',
  crown_of_ash: 'Heavy is the head that burns.',
  searing_brand: 'A signature, written in pain.',
  wildfire: 'The forest remembers being ash.',
  mist_sprite: 'Half fog, half secret.',
  pearl_warden: 'She guards the drowned gate.',
  undertow_eel: 'The river takes its tithe.',
  tide_oracle: 'She reads tomorrow in the foam.',
  abyss_leviathan: 'The deep keeps its own counsel.',
  healing_rain: 'Soft rain on old wounds.',
  second_wind: 'Breathe. Stand. Strike.',
  thorn_sprite: 'Small, green and unforgiving.',
  mossback: 'Older than the road it blocks.',
  briar_stag: 'The grove walks with him.',
  venom_mamba: 'One kiss is plenty.',
  heartwood: 'Cut him and the forest bleeds sap.',
  overgrowth: 'Spring, arriving all at once.',
  root_snare: 'The ground itself says no.',
  spark_fox: 'Gone before the thunder speaks.',
  gale_duelist: 'She fences with the weather.',
  thunder_roc: 'Its wingbeats are the storm.',
  storm_herald: 'He knocks before the lightning.',
  tempest_lord: 'Crowned by a hundred gales.',
  chain_lightning: 'It never strikes just once.',
  tailwind: 'The wind chooses a side.',
};
