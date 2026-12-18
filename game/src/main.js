// main.js — boots Koi & Cinder: the render loop, mouse and keyboard input,
// Madame Moth's animated turn, sound hooks, and staged screenshot scenes
// (?shot=title|battle|win|loss) that pose real game states for the camera.

import { makeCard } from './cards.js';
import {
  attack, attackTargets, canAfford, createState, endTurn,
  legalTargets, needsTarget, newGame, playCard,
} from './state.js';
import { chooseAction } from './ai.js';
import { H, W, regions, render } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const S = createState();

const showcase = ['festival-dragon', 'ember-koi', 'bamboo-panda', 'river-serpent', 'gale-crane']
  .map((id) => makeCard(id));

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// --- player actions -----------------------------------------------------------

function complain(why) {
  S.message = why; S.messageT = 2.6; sfx.error();
}

function tryPlayHand(card) {
  if (S.turn !== 'player' || S.busy || S.winner) return;
  if (S.selected?.card?.uid === card.uid) { S.selected = null; return; }
  if (!canAfford(S, 'player', card)) {
    complain(`${card.def.name} costs ${card.def.cost} wax — you have ${S.player.wax}.`);
    return;
  }
  if (needsTarget(card)) {
    const targets = legalTargets(S, 'player', card);
    if (!targets.length) { complain(`${card.def.name} has no valid target right now.`); return; }
    S.selected = { type: 'spell', card, targets };
    S.message = `Choose a target for ${card.def.name} (Esc to cancel).`;
    S.messageT = 3;
    sfx.select();
    return;
  }
  resolvePlay('player', card, null);
}

function resolvePlay(side, card, target) {
  const comboBefore = S.combo.claimed;
  const res = playCard(S, side, card, target);
  if (!res.ok) { if (side === 'player') complain(res.why); return false; }
  S.selected = null;
  if (S.combo.claimed && !comboBefore) sfx.combo();
  else if (card.def.kind === 'spell') sfx.spell();
  else sfx.play();
  if (card.def.effect?.startsWith('heal')) sfx.heal();
  afterAction();
  return true;
}

function resolveAttack(side, attacker, target) {
  const res = attack(S, side, attacker, target);
  if (!res.ok) { if (side === 'player') complain(res.why); return false; }
  S.selected = null;
  sfx.attack();
  setTimeout(() => sfx.hurt(), 120);
  afterAction();
  return true;
}

function afterAction() {
  if (S.winner === 'player') sfx.win();
  else if (S.winner === 'enemy') sfx.loss();
}

function clickBoard(side, card) {
  if (S.turn !== 'player' || S.busy || S.winner) return;
  const sel = S.selected;
  if (sel?.targets) {
    const target = sel.targets.find((t) => t.type === 'creature' && t.card.uid === card.uid);
    if (target) {
      if (sel.type === 'spell') resolvePlay('player', sel.card, target);
      else resolveAttack('player', sel.card, target);
      return;
    }
  }
  if (side === 'player') {
    if (card.sick) { complain(`${card.def.name} just arrived — it can attack next turn (Rush creatures attack at once).`); return; }
    if (!card.ready) { complain(`${card.def.name} has already attacked this turn.`); return; }
    const targets = attackTargets(S, 'player');
    S.selected = { type: 'attacker', card, targets };
    S.message = targets.some((t) => t.card?.def.keywords?.includes('guard'))
      ? 'A Guard blocks the way — your creature must fight it first.'
      : `Choose who ${card.def.name} attacks.`;
    S.messageT = 3;
    sfx.select();
  }
}

function clickHero(side) {
  if (S.turn !== 'player' || S.busy || S.winner || !S.selected?.targets) return;
  const target = S.selected.targets.find((t) => t.type === 'hero' && t.side === side);
  if (!target) return;
  if (S.selected.type === 'spell') resolvePlay('player', S.selected.card, target);
  else resolveAttack('player', S.selected.card, target);
}

function playerEndTurn() {
  if (S.turn !== 'player' || S.busy || S.winner) return;
  S.selected = null;
  endTurn(S, 'player');
  sfx.turn();
  runEnemyTurn();
}

// Madame Moth acts one visible step at a time.
function runEnemyTurn() {
  S.busy = true;
  const step = () => {
    if (S.winner) { S.busy = false; return; }
    const action = chooseAction(S);
    if (action.type === 'end') {
      endTurn(S, 'enemy');
      S.busy = false;
      sfx.turn();
      return;
    }
    if (action.type === 'play') resolvePlay('enemy', action.card, action.target);
    else resolveAttack('enemy', action.card, action.target);
    setTimeout(step, 820);
  };
  setTimeout(step, 700);
}

function startGame(difficulty) {
  newGame(S, difficulty);
  sfx.turn();
}

// --- input ----------------------------------------------------------------------

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}
function regionAt(x, y) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

canvas.addEventListener('click', (event) => {
  const { x, y } = canvasPos(event);
  const r = regionAt(x, y);
  if (S.help) {
    if (r?.action === 'help') S.help = false;
    return;
  }
  if (!r) { S.selected = null; return; }
  if (r.action.startsWith('start:')) startGame(r.action.slice(6));
  else if (r.action === 'title') { S.screen = 'title'; S.winner = null; }
  else if (r.action === 'help') S.help = true;
  else if (r.action === 'mute') { setMuted(!isMuted()); S.muted = isMuted(); }
  else if (r.action === 'endTurn') playerEndTurn();
  else if (r.action === 'hand') tryPlayHand(r.card);
  else if (r.action === 'board') clickBoard(r.side, r.card);
  else if (r.action === 'hero') clickHero(r.side);
});

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = canvasPos(event);
  const r = regionAt(x, y);
  S.hoverUid = r?.action === 'hand' ? r.card.uid : null;
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { S.help = !S.help; return; }
  if (key === 'm') { setMuted(!isMuted()); S.muted = isMuted(); return; }
  if (key === 'escape') { S.selected = null; S.help = false; return; }
  if (S.help) return;
  if (S.screen === 'title') {
    if (key === 'enter' || key === ' ') startGame('festival');
    return;
  }
  if (S.screen !== 'battle') {
    if (key === 'enter' || key === 'r') startGame(S.difficulty);
    return;
  }
  if (key === 'r') { startGame(S.difficulty); return; }
  if (key === ' ') { event.preventDefault(); playerEndTurn(); return; }
  const n = Number.parseInt(key, 10);
  if (n >= 1 && n <= S.player.hand.length) tryPlayHand(S.player.hand[n - 1]);
});

// --- staged scenes for screenshots (real states, posed) -------------------------

function stageBattle() {
  let seed = 42;
  const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  newGame(S, 'festival', rng);
  const put = (side, id, opts = {}) => {
    const card = makeCard(id);
    Object.assign(card, { sick: false, ready: side === 'player', justPlayed: 0 }, opts);
    S[side].board.push(card);
    return card;
  };
  S.player.board = []; S.enemy.board = [];
  const fox = put('player', 'cinder-fox');
  put('player', 'moss-turtle');
  put('player', 'ember-owl', { hp: 3 });
  put('enemy', 'lantern-crab', { hp: 3 });
  put('enemy', 'gale-crane');
  put('enemy', 'bloom-deer', { hp: 4 });
  S.player.hand = ['festival-dragon', 'spark-lantern', 'tide-frog', 'ember-koi', 'ember-blessing']
    .map((id) => makeCard(id));
  S.enemy.hand = ['moon-cat', 'healing-rain', 'river-serpent', 'paper-moth'].map((id) => makeCard(id));
  S.player.hp = 18; S.enemy.hp = 14;
  S.round = 5; S.stats.rounds = 5; S.stats.played = 9; S.stats.damage = 10;
  S.player.wax = 5; S.player.maxWax = 5;
  S.enemy.wax = 1; S.enemy.maxWax = 5;
  S.combo = { element: 'ember', count: 1, claimed: false };
  S.selected = { type: 'attacker', card: fox, targets: attackTargets(S, 'player') };
  S.message = 'Cinder Fox attacks — Lantern Crab (Guard) blocks the way. Ember beats Bloom +1!';
  S.messageT = 99;
  S.log = ['Madame Moth plays Bloom Deer.', 'You play Ember Owl, draw a card.', 'Gale Crane hits Moss Turtle for 3.'];
}

function stageEnd(won) {
  stageBattle();
  S.selected = null;
  S.player.hp = won ? 9 : 0;
  S.enemy.hp = won ? 0 : 11;
  S.winner = won ? 'player' : 'enemy';
  S.screen = won ? 'win' : 'loss';
  S.stats = { played: 16, damage: won ? 24 : 13, rounds: 8, taken: won ? 15 : 24 };
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'battle') stageBattle();
else if (shot === 'win') stageEnd(true);
else if (shot === 'loss') stageEnd(false);

// --- loop -------------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  S.time += dt;
  if (S.messageT > 0 && S.messageT < 90) S.messageT -= dt;
  S.shake = Math.max(0, S.shake - dt * 1.6);
  S.flash = Math.max(0, S.flash - dt * 1.8);
  S.fx = S.fx.filter((f) => (f.t += dt) < f.ttl);
  S.particles = S.particles.filter((p) => (p.t += dt) < 0.85);
  for (const side of ['player', 'enemy']) {
    for (const card of [...S[side].board, ...S[side].hand]) {
      if (card.justPlayed > 0) card.justPlayed -= dt;
      if (card.lunge > 0) card.lunge -= dt;
    }
  }
  render(ctx, S, showcase);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for automated play-testing and screenshot staging.
window.__game = { S, startGame, tryPlayHand, clickBoard, clickHero, playerEndTurn, stageBattle };
