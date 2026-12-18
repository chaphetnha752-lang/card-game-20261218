// state.js — the duel engine: heroes, wax (energy), hands, boards, combat,
// element advantage, the same-element Festival combo, and win/loss checks.
// Rendering and input live elsewhere; this file only changes the game state
// and records floating-text effects for the renderer to show.

import { ELEMENTS, makeCard, shuffledDeck } from './cards.js';

export const MAX_BOARD = 5;
export const MAX_HAND = 7;
export const MAX_WAX = 6;

export const DIFFICULTIES = {
  cozy:        { label: 'Cozy',        enemyHp: 20, enemyHand: 4, blurb: 'A gentle first duel' },
  festival:    { label: 'Festival',    enemyHp: 24, enemyHand: 5, blurb: 'The real lantern duel' },
  grandmaster: { label: 'Grandmaster', enemyHp: 28, enemyHand: 6, blurb: 'Madame Moth holds back nothing' },
};

function hero(name, title, hp) {
  return { name, title, hp, maxHp: hp, wax: 0, maxWax: 0, deck: [], hand: [], board: [], fatigue: 0 };
}

export function createState() {
  return {
    screen: 'title', difficulty: 'festival', help: false, muted: false,
    player: hero('You', 'Lantern Keeper', 24),
    enemy: hero('Madame Moth', 'Keeper of the Last Lantern', 24),
    turn: 'player', round: 1, busy: false, winner: null,
    selected: null, hoverUid: null, message: '', messageT: 0,
    fx: [], particles: [], shake: 0, flash: 0, time: 0,
    combo: { element: null, count: 0, claimed: false },
    stats: { played: 0, damage: 0, rounds: 1, taken: 0 },
    log: [],
  };
}

export function other(side) { return side === 'player' ? 'enemy' : 'player'; }
export function heroOf(S, side) { return S[side]; }

function say(S, text) { S.message = text; S.messageT = 3.2; }
function log(S, text) { S.log.unshift(text); S.log = S.log.slice(0, 5); }

export function floatText(S, anchor, text, color, big = false) {
  S.fx.push({ anchor, text, color, big, t: 0, ttl: big ? 1.5 : 1.1 });
}
export function burst(S, anchor, color, n = 16) {
  S.particles.push({ anchor, color, n, t: 0, seed: Math.random() * 1000 });
}

export function newGame(S, difficulty, rng = Math.random) {
  const d = DIFFICULTIES[difficulty];
  S.difficulty = difficulty;
  S.player = hero('You', 'Lantern Keeper', 24);
  S.enemy = hero('Madame Moth', 'Keeper of the Last Lantern', d.enemyHp);
  S.player.deck = shuffledDeck(rng);
  S.enemy.deck = shuffledDeck(rng);
  S.screen = 'battle'; S.winner = null; S.busy = false;
  S.turn = 'player'; S.round = 1; S.selected = null; S.fx = []; S.particles = [];
  S.combo = { element: null, count: 0, claimed: false };
  S.stats = { played: 0, damage: 0, rounds: 1, taken: 0 };
  S.log = [];
  drawCards(S, 'player', 5, true);
  drawCards(S, 'enemy', d.enemyHand, true);
  startTurn(S, 'player', true);
  say(S, 'Your turn — click a glowing card to play it.');
  log(S, 'The festival duel begins!');
  return S;
}

export function drawCards(S, side, n, silent = false) {
  const h = heroOf(S, side);
  for (let i = 0; i < n; i++) {
    if (h.deck.length === 0) {
      h.fatigue += 1;
      damageHero(S, side, h.fatigue, 'fatigue');
      if (!silent) say(S, `${h.name} is out of cards — fatigue ${h.fatigue}!`);
      continue;
    }
    const card = h.deck.pop();
    card.justPlayed = 0.45;
    if (h.hand.length >= MAX_HAND) {
      floatText(S, { side, zone: 'hero' }, 'Hand full — card burned', '#ffd9a0');
      log(S, `${h.name}'s hand was full; a card burned.`);
    } else {
      h.hand.push(card);
    }
  }
}

export function startTurn(S, side, first = false) {
  const h = heroOf(S, side);
  S.turn = side;
  if (side === 'player' && !first) { S.round += 1; S.stats.rounds = S.round; }
  h.maxWax = Math.min(MAX_WAX, Math.max(h.maxWax, side === 'player' ? S.round : S.round));
  h.wax = h.maxWax;
  for (const c of h.board) { c.ready = true; c.sick = false; }
  S.combo = { element: null, count: 0, claimed: false };
  if (!first) drawCards(S, side, 1);
  if (side === 'player') say(S, `Round ${S.round} — your turn. ${h.wax} wax to spend.`);
  else say(S, 'Madame Moth is choosing her cards…');
}

export function endTurn(S, side) {
  if (S.winner) return;
  S.selected = null;
  startTurn(S, other(side));
}

export function damageHero(S, side, amount, source = '') {
  const h = heroOf(S, side);
  h.hp -= amount;
  floatText(S, { side, zone: 'hero' }, `-${amount}`, '#ff6b5e', amount >= 4);
  burst(S, { side, zone: 'hero' }, '#ff9a5e', 14);
  if (side === 'enemy') S.stats.damage += amount; else S.stats.taken += amount;
  if (source) log(S, `${h.name} takes ${amount} (${source}).`);
  checkWinner(S);
}

export function healHero(S, side, amount) {
  const h = heroOf(S, side);
  const real = Math.min(amount, h.maxHp - h.hp);
  h.hp += real;
  if (real > 0) floatText(S, { side, zone: 'hero' }, `+${real}`, '#8df0a0');
  burst(S, { side, zone: 'hero' }, '#8df0a0', 10);
}

function damageCreature(S, side, card, amount) {
  card.hp -= amount;
  floatText(S, { side, zone: 'board', uid: card.uid }, `-${amount}`, '#ff6b5e', amount >= 4);
  burst(S, { side, zone: 'board', uid: card.uid }, ELEMENTS[card.def.element].light, 12);
}

export function sweepDead(S) {
  for (const side of ['player', 'enemy']) {
    const h = heroOf(S, side);
    const dead = h.board.filter((c) => c.hp <= 0);
    for (const c of dead) {
      floatText(S, { side, zone: 'board', uid: c.uid }, '✦', ELEMENTS[c.def.element].light, true);
      log(S, `${c.def.name} fades into sparks.`);
    }
    h.board = h.board.filter((c) => c.hp > 0);
  }
  checkWinner(S);
}

export function checkWinner(S) {
  if (S.winner) return;
  if (S.enemy.hp <= 0 && S.player.hp > 0) finish(S, 'player');
  else if (S.player.hp <= 0) finish(S, 'enemy');
}

function finish(S, winner) {
  S.winner = winner;
  S.screen = winner === 'player' ? 'win' : 'loss';
  S.selected = null; S.busy = false;
  log(S, winner === 'player' ? 'Madame Moth bows to you!' : 'Your lantern goes dark…');
}

// --- playing cards -----------------------------------------------------------

export function canAfford(S, side, card) { return heroOf(S, side).wax >= card.def.cost; }

export function needsTarget(card) { return Boolean(card.def.target); }

export function legalTargets(S, side, card) {
  const foe = other(side);
  const out = [];
  const t = card.def.target;
  if (t === 'any') {
    out.push({ type: 'hero', side: foe }, { type: 'hero', side });
    for (const c of heroOf(S, foe).board) out.push({ type: 'creature', side: foe, card: c });
    for (const c of heroOf(S, side).board) out.push({ type: 'creature', side, card: c });
  } else if (t === 'enemyCreature') {
    for (const c of heroOf(S, foe).board) out.push({ type: 'creature', side: foe, card: c });
  } else if (t === 'friendlyCreature') {
    for (const c of heroOf(S, side).board) out.push({ type: 'creature', side, card: c });
  }
  return out;
}

function trackCombo(S, side, card) {
  if (S.combo.element === card.def.element) S.combo.count += 1;
  else S.combo = { element: card.def.element, count: 1, claimed: false };
  if (S.combo.count >= 2 && !S.combo.claimed) {
    S.combo.claimed = true;
    const el = ELEMENTS[card.def.element];
    floatText(S, { side, zone: 'hero' }, `Festival combo! +1 wax`, el.light, true);
    heroOf(S, side).wax += 1;
    burst(S, { side, zone: 'hero' }, el.color, 26);
    log(S, `${heroOf(S, side).name} lights a ${el.name} combo (+1 wax).`);
    if (side === 'player') say(S, `${el.name} combo! Two ${el.name} cards in a turn: +1 wax.`);
  }
}

// target: {type:'hero'|'creature', side, card?} for targeted spells.
export function playCard(S, side, card, target = null) {
  const h = heroOf(S, side);
  const foe = other(side);
  if (!canAfford(S, side, card)) return { ok: false, why: 'Not enough wax.' };
  if (card.def.kind === 'creature' && h.board.length >= MAX_BOARD) {
    return { ok: false, why: 'Your side of the table is full (5).' };
  }
  if (needsTarget(card) && !target) return { ok: false, why: 'Choose a target.' };
  h.wax -= card.def.cost;
  h.hand = h.hand.filter((c) => c.uid !== card.uid);
  if (side === 'player') S.stats.played += 1;
  log(S, `${h.name} plays ${card.def.name}.`);
  trackCombo(S, side, card);

  if (card.def.kind === 'creature') {
    card.hp = card.maxHp; card.atk = card.def.atk;
    card.sick = !card.def.keywords?.includes('rush');
    card.ready = !card.sick;
    card.justPlayed = 0.5;
    h.board.push(card);
    burst(S, { side, zone: 'board', uid: card.uid }, ELEMENTS[card.def.element].color, 18);
  }
  applyEffect(S, side, card, target, foe);
  sweepDead(S);
  return { ok: true };
}

function applyEffect(S, side, card, target, foe) {
  const h = heroOf(S, side);
  switch (card.def.effect) {
    case 'draw1': drawCards(S, side, 1); break;
    case 'draw2': drawCards(S, side, 2); break;
    case 'heal2': healHero(S, side, 2); break;
    case 'heal5': healHero(S, side, 5); break;
    case 'burnFace': damageHero(S, foe, 2, card.def.name); break;
    case 'pingAll':
      for (const c of [...heroOf(S, foe).board]) damageCreature(S, foe, c, 1);
      break;
    case 'nova3':
      S.shake = Math.max(S.shake, 0.35); S.flash = 0.5;
      for (const c of [...heroOf(S, foe).board]) damageCreature(S, foe, c, 3);
      break;
    case 'buffFriend': {
      const friends = h.board.filter((c) => c.uid !== card.uid);
      if (friends.length) {
        const f = friends.reduce((a, b) => (b.atk + b.hp > a.atk + a.hp ? b : a));
        f.atk += 1; f.hp += 1; f.maxHp += 1;
        floatText(S, { side, zone: 'board', uid: f.uid }, '+1/+1', '#8df0a0');
      }
      break;
    }
    case 'zap2':
      if (target?.type === 'hero') damageHero(S, target.side, 2, card.def.name);
      else if (target) damageCreature(S, target.side, target.card, 2);
      break;
    case 'bounce':
      if (target) {
        const th = heroOf(S, target.side);
        th.board = th.board.filter((c) => c.uid !== target.card.uid);
        const back = makeCard(target.card.id);
        if (th.hand.length < MAX_HAND) th.hand.push(back);
        floatText(S, { side: target.side, zone: 'hero' }, 'Bounced!', '#d9c2ff');
        log(S, `${target.card.def.name} is blown back to hand.`);
      }
      break;
    case 'buff22':
      if (target) {
        target.card.atk += 2; target.card.hp += 2; target.card.maxHp += 2;
        floatText(S, { side, zone: 'board', uid: target.card.uid }, '+2/+2', '#ffb37a', true);
        burst(S, { side, zone: 'board', uid: target.card.uid }, '#e8552f', 20);
      }
      break;
    default: break;
  }
}

// --- combat ------------------------------------------------------------------

export function guardsOf(S, side) {
  return heroOf(S, side).board.filter((c) => c.def.keywords?.includes('guard'));
}

// Who may this attacker hit? Guards first; otherwise any creature or the hero.
export function attackTargets(S, side) {
  const foe = other(side);
  const guards = guardsOf(S, foe);
  if (guards.length) return guards.map((c) => ({ type: 'creature', side: foe, card: c }));
  return [
    ...heroOf(S, foe).board.map((c) => ({ type: 'creature', side: foe, card: c })),
    { type: 'hero', side: foe },
  ];
}

export function elementBonus(attacker, defender) {
  return ELEMENTS[attacker.def.element].beats === defender.def.element ? 1 : 0;
}

export function attack(S, side, attacker, target) {
  const foe = other(side);
  if (!attacker.ready || attacker.sick) return { ok: false, why: 'That creature cannot attack yet.' };
  attacker.ready = false;
  attacker.lunge = 0.45;
  attacker.lungeTarget = target.type === 'hero'
    ? { side: foe, zone: 'hero' }
    : { side: foe, zone: 'board', uid: target.card.uid };
  if (target.type === 'hero') {
    log(S, `${attacker.def.name} strikes ${heroOf(S, foe).name} for ${attacker.atk}.`);
    damageHero(S, foe, attacker.atk, attacker.def.name);
  } else {
    const bonus = elementBonus(attacker, target.card);
    const dealt = attacker.atk + bonus;
    if (bonus) {
      floatText(S, { side: foe, zone: 'board', uid: target.card.uid },
        `${ELEMENTS[attacker.def.element].name} beats ${ELEMENTS[target.card.def.element].name} +1`,
        ELEMENTS[attacker.def.element].light);
    }
    log(S, `${attacker.def.name} hits ${target.card.def.name} for ${dealt}.`);
    damageCreature(S, foe, target.card, dealt);
    if (target.card.atk > 0) damageCreature(S, side, attacker, target.card.atk);
    S.shake = Math.max(S.shake, 0.18);
  }
  sweepDead(S);
  return { ok: true };
}
