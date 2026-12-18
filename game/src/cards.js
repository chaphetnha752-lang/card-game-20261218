// cards.js — the festival card pool: four elements, twenty original cards.
// Element wheel: Ember beats Bloom, Bloom beats Gale, Gale beats Tide,
// Tide beats Ember. Attacking a creature your element beats deals +1 damage.

export const ELEMENTS = {
  ember: { name: 'Ember', color: '#e8552f', light: '#ffb37a', dark: '#8f2b12', beats: 'bloom' },
  tide:  { name: 'Tide',  color: '#2f7fe8', light: '#9fd4ff', dark: '#174a8f', beats: 'ember' },
  bloom: { name: 'Bloom', color: '#3fae5a', light: '#b5ecb0', dark: '#1d6331', beats: 'gale' },
  gale:  { name: 'Gale',  color: '#8a5fd6', light: '#d9c2ff', dark: '#4c2f86', beats: 'tide' },
};

export const KEYWORDS = {
  rush:  'Rush — can attack the turn it is played.',
  guard: 'Guard — enemies must attack this first.',
};

// kind: 'creature' (atk/hp on the board) or 'spell' (one-shot effect).
// effect names are resolved by the engine in state.js.
export const CARD_POOL = [
  { id: 'ember-koi',      name: 'Ember Koi',      element: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'koi',       keywords: ['rush'],  text: 'Rush' },
  { id: 'paper-moth',     name: 'Paper Moth',     element: 'gale',  kind: 'creature', cost: 2, atk: 1, hp: 2, art: 'moth',      keywords: [],        text: 'On play: draw a card', effect: 'draw1' },
  { id: 'moss-turtle',    name: 'Moss Turtle',    element: 'bloom', kind: 'creature', cost: 2, atk: 1, hp: 5, art: 'turtle',    keywords: ['guard'], text: 'Guard' },
  { id: 'tide-frog',      name: 'Tide Frog',      element: 'tide',  kind: 'creature', cost: 2, atk: 2, hp: 3, art: 'frog',      keywords: [],        text: 'On play: heal your hero 2', effect: 'heal2' },
  { id: 'moon-cat',       name: 'Moon Cat',       element: 'gale',  kind: 'creature', cost: 2, atk: 3, hp: 1, art: 'cat',       keywords: ['rush'],  text: 'Rush' },
  { id: 'cinder-fox',     name: 'Cinder Fox',     element: 'ember', kind: 'creature', cost: 3, atk: 4, hp: 2, art: 'fox',       keywords: [],        text: 'Nine sparks, one grin.' },
  { id: 'gale-crane',     name: 'Gale Crane',     element: 'gale',  kind: 'creature', cost: 3, atk: 3, hp: 3, art: 'crane',     keywords: ['rush'],  text: 'Rush' },
  { id: 'lantern-crab',   name: 'Lantern Crab',   element: 'tide',  kind: 'creature', cost: 3, atk: 2, hp: 4, art: 'crab',      keywords: ['guard'], text: 'Guard' },
  { id: 'bloom-deer',     name: 'Bloom Deer',     element: 'bloom', kind: 'creature', cost: 3, atk: 2, hp: 5, art: 'deer',      keywords: [],        text: 'On play: +1/+1 to a friend', effect: 'buffFriend' },
  { id: 'storm-dragonfly',name: 'Storm Dragonfly',element: 'gale',  kind: 'creature', cost: 4, atk: 4, hp: 3, art: 'dragonfly', keywords: [],        text: 'On play: 1 damage to all enemy creatures', effect: 'pingAll' },
  { id: 'ember-owl',      name: 'Ember Owl',      element: 'ember', kind: 'creature', cost: 4, atk: 3, hp: 5, art: 'owl',       keywords: [],        text: 'On play: draw a card', effect: 'draw1' },
  { id: 'bamboo-panda',   name: 'Bamboo Panda',   element: 'bloom', kind: 'creature', cost: 4, atk: 3, hp: 6, art: 'panda',     keywords: ['guard'], text: 'Guard' },
  { id: 'river-serpent',  name: 'River Serpent',  element: 'tide',  kind: 'creature', cost: 5, atk: 5, hp: 5, art: 'serpent',   keywords: [],        text: 'The river remembers.' },
  { id: 'festival-dragon',name: 'Festival Dragon',element: 'ember', kind: 'creature', cost: 6, atk: 7, hp: 6, art: 'dragon',    keywords: [],        text: 'On play: 2 damage to the enemy hero', effect: 'burnFace' },
  { id: 'spark-lantern',  name: 'Spark Lantern',  element: 'ember', kind: 'spell',    cost: 1, art: 'lantern',  text: 'Deal 2 damage to any creature or hero', effect: 'zap2', target: 'any' },
  { id: 'healing-rain',   name: 'Healing Rain',   element: 'tide',  kind: 'spell',    cost: 2, art: 'rain',     text: 'Heal your hero for 5', effect: 'heal5' },
  { id: 'gust-charm',     name: 'Gust Charm',     element: 'gale',  kind: 'spell',    cost: 2, art: 'gust',     text: 'Return an enemy creature to its hand', effect: 'bounce', target: 'enemyCreature' },
  { id: 'ember-blessing', name: 'Ember Blessing', element: 'ember', kind: 'spell',    cost: 2, art: 'blessing', text: 'Give a friendly creature +2/+2', effect: 'buff22', target: 'friendlyCreature' },
  { id: 'festival-feast', name: 'Festival Feast', element: 'bloom', kind: 'spell',    cost: 3, art: 'feast',    text: 'Draw 2 cards', effect: 'draw2' },
  { id: 'star-wish',      name: 'Star Wish',      element: 'gale',  kind: 'spell',    cost: 5, art: 'star',     text: 'Deal 3 damage to all enemy creatures', effect: 'nova3' },
];

const BY_ID = new Map(CARD_POOL.map((c) => [c.id, c]));
export function cardDef(id) { return BY_ID.get(id); }

// A balanced 24-card festival deck: cheap openers, guards, removal, finishers.
export const DECK_RECIPE = [
  'ember-koi', 'ember-koi', 'moon-cat', 'spark-lantern',
  'paper-moth', 'moss-turtle', 'tide-frog', 'tide-frog',
  'cinder-fox', 'gale-crane', 'lantern-crab', 'bloom-deer',
  'gust-charm', 'ember-blessing', 'healing-rain',
  'storm-dragonfly', 'ember-owl', 'bamboo-panda',
  'festival-feast', 'river-serpent', 'river-serpent',
  'star-wish', 'festival-dragon', 'spark-lantern',
];

let uid = 1;
export function makeCard(id) {
  const def = cardDef(id);
  return {
    uid: uid++, id, def,
    atk: def.atk ?? 0, hp: def.hp ?? 0, maxHp: def.hp ?? 0,
    ready: false, sick: true, justPlayed: 0,
  };
}

export function shuffledDeck(rng) {
  const deck = DECK_RECIPE.map(makeCard);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
