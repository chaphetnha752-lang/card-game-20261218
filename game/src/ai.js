// ai.js — Madame Moth's brain. She plays one action at a time so the player
// can watch each card land: remove threats, build a board, trade up with
// element advantage, and go for the hero when she smells a finish.

import { attackTargets, canAfford, elementBonus, guardsOf, legalTargets, MAX_BOARD } from './state.js';

function scorePlay(S, card) {
  const me = S.enemy, foe = S.player;
  const d = card.def;
  let s = d.cost * 2;
  if (d.kind === 'creature') {
    s += d.atk * 1.4 + d.hp;
    if (d.keywords?.includes('guard')) s += foe.board.length * 1.5;
    if (d.keywords?.includes('rush')) s += 2;
    if (me.board.length >= MAX_BOARD) return -Infinity;
  }
  switch (d.effect) {
    case 'draw1': case 'draw2': s += 4; break;
    case 'heal5': s += me.hp <= 12 ? 9 : -4; break;
    case 'heal2': s += 2; break;
    case 'nova3': s += foe.board.length >= 2 ? foe.board.length * 5 : -6; break;
    case 'pingAll': s += foe.board.filter((c) => c.hp === 1).length * 4; break;
    case 'burnFace': s += foe.hp <= 8 ? 6 : 2; break;
    case 'zap2': {
      const kill = foe.board.some((c) => c.hp <= 2 && c.atk >= 3);
      s += kill ? 8 : (foe.hp <= 2 ? 20 : -3);
      break;
    }
    case 'bounce': {
      const big = foe.board.some((c) => c.def.cost >= 4);
      s += big ? 8 : -5;
      break;
    }
    case 'buff22': s += me.board.some((c) => c.ready) ? 7 : 1; break;
    default: break;
  }
  // Festival combo: matching the element already played this turn is sweet.
  if (S.combo.element === d.element && S.combo.count === 1 && !S.combo.claimed) s += 5;
  return s;
}

function pickTarget(S, card) {
  const targets = legalTargets(S, 'enemy', card);
  if (!targets.length) return null;
  const foe = S.player;
  if (card.def.effect === 'zap2') {
    if (foe.hp <= 2) return { type: 'hero', side: 'player' };
    const killable = targets.filter((t) => t.type === 'creature' && t.side === 'player' && t.card.hp <= 2);
    if (killable.length) return killable.sort((a, b) => b.card.atk - a.card.atk)[0];
    const any = targets.filter((t) => t.type === 'creature' && t.side === 'player');
    return any.sort((a, b) => b.card.atk - a.card.atk)[0] ?? { type: 'hero', side: 'player' };
  }
  if (card.def.effect === 'bounce') {
    return targets.sort((a, b) => b.card.def.cost - a.card.def.cost)[0];
  }
  if (card.def.effect === 'buff22') {
    return targets.sort((a, b) => (b.card.ready ? 1 : 0) - (a.card.ready ? 1 : 0) || b.card.atk - a.card.atk)[0];
  }
  return targets[0];
}

function scoreAttack(S, attacker, target) {
  const foe = S.player;
  if (target.type === 'hero') {
    if (attacker.atk >= foe.hp) return 1000; // lethal
    const guardsUp = guardsOf(S, 'player').length > 0;
    return guardsUp ? -Infinity : 10 + attacker.atk * 2 + (foe.hp <= 10 ? 8 : 0);
  }
  const t = target.card;
  const dealt = attacker.atk + elementBonus(attacker, t);
  const kills = dealt >= t.hp;
  const survives = t.atk < attacker.hp;
  let s = t.atk * 2 + t.def.cost;
  if (kills && survives) s += 16;
  else if (kills) s += 8 - attacker.def.cost;
  else s -= 6;
  if (t.def.keywords?.includes('guard')) s += 4;
  return s;
}

// Returns the next single action for Madame Moth, or {type:'end'}.
export function chooseAction(S) {
  const me = S.enemy;
  // 1. Play the best affordable card, if it is worth playing.
  let best = null, bestScore = 3;
  for (const card of me.hand) {
    if (!canAfford(S, 'enemy', card)) continue;
    if (card.def.target && !legalTargets(S, 'enemy', card).length) continue;
    const s = scorePlay(S, card);
    if (s > bestScore) { bestScore = s; best = card; }
  }
  if (best) return { type: 'play', card: best, target: best.def.target ? pickTarget(S, best) : null };

  // 2. Attack with each ready creature, best trade first.
  let bestAtk = null, bestAtkScore = 4;
  for (const attacker of me.board) {
    if (!attacker.ready || attacker.sick) continue;
    for (const target of attackTargets(S, 'enemy')) {
      const s = scoreAttack(S, attacker, target);
      if (s > bestAtkScore) { bestAtkScore = s; bestAtk = { type: 'attack', card: attacker, target }; }
    }
  }
  if (bestAtk) return bestAtk;

  // 3. Spend leftover wax on anything playable rather than waste it.
  const leftover = me.hand.find((c) => canAfford(S, 'enemy', c)
    && (!c.def.target || legalTargets(S, 'enemy', c).length)
    && (c.def.kind !== 'creature' || me.board.length < MAX_BOARD)
    && c.def.effect !== 'heal5');
  if (leftover && me.wax >= 2) {
    return { type: 'play', card: leftover, target: leftover.def.target ? pickTarget(S, leftover) : null };
  }
  return { type: 'end' };
}
