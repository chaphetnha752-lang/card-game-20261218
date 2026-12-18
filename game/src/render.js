// render.js — lays out and draws the whole game on one 1280x720 canvas:
// title screen, the duel table (both hands, both boards, hero life and wax),
// win/loss screens, help overlay, floating damage text and spark bursts.
// It also publishes the click regions the input handler hit-tests against.

import { ELEMENTS, KEYWORDS } from './cards.js';
import { DIFFICULTIES, MAX_BOARD } from './state.js';
import {
  drawBackdrop, drawCostGem, drawCreature, drawElementIcon,
  drawHeroPortrait, drawLantern, drawTable, rr,
} from './art.js';

export const W = 1280, H = 720;
export const regions = [];

const TABLE = { x: 196, y: 138, w: 888, h: 360 };
const BOARD_W = 106, BOARD_H = 142;
const HAND_W = 124, HAND_H = 170;

function region(x, y, w, h, data) { regions.push({ x, y, w, h, ...data }); }

export function boardSlot(side, index, count = MAX_BOARD) {
  // Fixed five-slot grid per side, so cards sit in the same places all game;
  // a short board is centred in the grid.
  const gap = 14;
  const gridW = MAX_BOARD * BOARD_W + (MAX_BOARD - 1) * gap;
  const start = Math.floor((MAX_BOARD - count) / 2);
  const x = W / 2 - gridW / 2 + (start + index) * (BOARD_W + gap);
  const y = side === 'enemy' ? TABLE.y + 24 : TABLE.y + TABLE.h - 24 - BOARD_H;
  return { x, y, w: BOARD_W, h: BOARD_H, cx: x + BOARD_W / 2, cy: y + BOARD_H / 2 };
}

export function handSlot(index, count) {
  const spread = Math.min(129, 660 / Math.max(count, 1));
  const total = spread * (count - 1);
  const x = W / 2 - total / 2 + index * spread - HAND_W / 2;
  const tilt = count > 1 ? (index / (count - 1) - 0.5) * 0.11 : 0;
  return { x, y: H - HAND_H - 4, w: HAND_W, h: HAND_H, cx: x + HAND_W / 2, cy: H - HAND_H / 2 - 4, tilt };
}

function enemyHandSlot(index, count) {
  const spread = Math.min(52, 330 / Math.max(count, 1));
  const total = spread * (count - 1);
  return { x: W / 2 - total / 2 + index * spread - 34, y: -34, w: 68, h: 94, cx: W / 2 - total / 2 + index * spread, cy: 14 };
}

export const HERO_POS = {
  enemy: { x: 104, y: 92, r: 50 },
  player: { x: 104, y: 584, r: 54 },
};

export function anchorPos(S, anchor) {
  if (!anchor) return { x: W / 2, y: H / 2 };
  if (anchor.zone === 'hero') {
    const p = HERO_POS[anchor.side];
    return { x: p.x, y: p.y - p.r * 0.4 };
  }
  if (anchor.zone === 'board') {
    const board = S[anchor.side].board;
    const i = board.findIndex((c) => c.uid === anchor.uid);
    if (i >= 0) { const s = boardSlot(anchor.side, i, board.length); return { x: s.cx, y: s.cy }; }
    return { x: W / 2, y: anchor.side === 'enemy' ? 250 : 430 };
  }
  return { x: W / 2, y: H / 2 };
}

// --- small pieces -------------------------------------------------------------

function text(ctx, str, x, y, size, color, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function outlined(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 6); ctx.strokeStyle = 'rgba(30,16,40,.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function fitSize(ctx, str, maxW, start) {
  let size = start;
  ctx.font = `800 ${size}px Georgia, serif`;
  while (ctx.measureText(str).width > maxW && size > 8) {
    size -= 0.5;
    ctx.font = `800 ${size}px Georgia, serif`;
  }
  return size;
}
function wrap(ctx, str, maxW, size) {
  ctx.font = `600 ${size}px Georgia, serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function heartBadge(ctx, x, y, hp, maxHp, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.moveTo(0, 17);
  ctx.bezierCurveTo(-24, 0, -17, -20, -7, -20);
  ctx.bezierCurveTo(-2, -20, 0, -15, 0, -12);
  ctx.bezierCurveTo(0, -15, 2, -20, 7, -20);
  ctx.bezierCurveTo(17, -20, 24, 0, 0, 17);
  const g = ctx.createLinearGradient(0, -20, 0, 18);
  g.addColorStop(0, '#ff7a6e'); g.addColorStop(1, '#d93a30');
  ctx.fillStyle = hp <= 6 ? '#ff2e2e' : g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 2.2; ctx.stroke();
  outlined(ctx, String(hp), 0, -3, 21, '#fff');
  ctx.restore();
  text(ctx, `/ ${maxHp}`, x + 26 * scale, y + 8 * scale, 13, 'rgba(255,243,214,.85)', 'left');
}

function waxPips(ctx, x, y, wax, maxWax, label = true) {
  if (label) text(ctx, 'WAX', x, y - 15, 11, '#ffd98a', 'left', 800);
  for (let i = 0; i < 6; i++) {
    const cx = x + 10 + i * 21;
    const lit = i < wax, grown = i < maxWax;
    if (lit) drawLantern(ctx, cx, y + 6, 9, '#ffb84d', 0.75);
    else {
      ctx.globalAlpha = grown ? 0.5 : 0.22;
      drawLantern(ctx, cx, y + 6, 9, '#8a86a8', 0.12);
      ctx.globalAlpha = 1;
    }
  }
  text(ctx, `${wax}/${maxWax}`, x + 10 + 6 * 21 + 2, y + 7, 14, '#ffe9b0', 'left', 800);
}

function button(ctx, x, y, w, h, label, action, opts = {}) {
  const { fill = '#8f4a3a', glow = false, size = 19, sub = null } = opts;
  ctx.save();
  if (glow) { ctx.shadowColor = '#ffb84d'; ctx.shadowBlur = 22; }
  rr(ctx, x, y, w, h, 14);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, fill); g.addColorStop(1, shade(fill, -38));
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.4; ctx.stroke();
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 11);
  ctx.strokeStyle = 'rgba(255,233,176,.45)'; ctx.lineWidth = 1.3; ctx.stroke();
  outlined(ctx, label, x + w / 2, y + h / 2 - (sub ? 10 : 0), size, '#fff6e0');
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 15, 12.5, 'rgba(255,243,214,.9)');
  ctx.restore();
  region(x, y, w, h, { action });
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

// --- cards --------------------------------------------------------------------

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const {
    faceUp = true, affordable = true, selected = false, targetable = false,
    ready = false, dim = false, time = 0, tilt = 0, showText = true, keyHint = null,
  } = opts;
  const d = card.def, el = ELEMENTS[d.element];
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (tilt) ctx.rotate(tilt);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = selected || targetable ? el.color : 'rgba(0,0,0,.55)';
  ctx.shadowBlur = selected || targetable ? 26 : 12;
  ctx.shadowOffsetY = 5;
  rr(ctx, 0, 0, w, h, 12);
  if (!faceUp) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#4c2f86'); g.addColorStop(1, '#2c2450');
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.4; ctx.stroke();
    rr(ctx, 7, 7, w - 14, h - 14, 9);
    ctx.strokeStyle = 'rgba(217,164,65,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    drawLantern(ctx, w / 2, h / 2 - 4, Math.min(w, h) * 0.21, '#ff9a4d', 0.8);
    text(ctx, '✦ ✦ ✦', w / 2, h - 16, 11, '#ffd98a');
    ctx.restore();
    return;
  }
  const frame = ctx.createLinearGradient(0, 0, 0, h);
  frame.addColorStop(0, shade(el.color, 26)); frame.addColorStop(0.5, el.color); frame.addColorStop(1, el.dark);
  ctx.fillStyle = frame; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = selected ? '#fff3d6' : '#2c1e3a';
  ctx.lineWidth = selected ? 3.4 : 2; ctx.stroke();
  // parchment face
  rr(ctx, 5, 5, w - 10, h - 10, 9);
  const par = ctx.createLinearGradient(0, 0, 0, h);
  par.addColorStop(0, '#fff8e6'); par.addColorStop(1, '#f3e2bc');
  ctx.fillStyle = par; ctx.fill();
  // art window
  const artY = h * 0.185, artH = h * 0.44;
  rr(ctx, 10, artY, w - 20, artH, 8);
  const skyG = ctx.createLinearGradient(0, artY, 0, artY + artH);
  skyG.addColorStop(0, shade(el.dark, 30)); skyG.addColorStop(1, el.color);
  ctx.fillStyle = skyG; ctx.fill();
  ctx.save();
  rr(ctx, 10, artY, w - 20, artH, 8); ctx.clip();
  ctx.fillStyle = 'rgba(255,238,194,.9)';
  ctx.beginPath(); ctx.arc(w - 26, artY + 16, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(20,16,48,.35)';
  ctx.beginPath();
  ctx.moveTo(10, artY + artH); ctx.lineTo(w * 0.34, artY + artH * 0.55);
  ctx.lineTo(w * 0.62, artY + artH); ctx.lineTo(w * 0.82, artY + artH * 0.68);
  ctx.lineTo(w - 10, artY + artH); ctx.closePath(); ctx.fill();
  drawCreature(ctx, d.art, d.element, w / 2, artY + artH / 2 + 2, Math.min(w, artH) * 0.42, time);
  ctx.restore();
  ctx.strokeStyle = el.dark; ctx.lineWidth = 1.8;
  rr(ctx, 10, artY, w - 20, artH, 8); ctx.stroke();
  // name banner
  const nameSize = fitSize(ctx, d.name, w - 76, h * 0.085);
  text(ctx, d.name, w / 2 + 8, h * 0.093, nameSize, '#33241e', 'center', 800);
  drawElementIcon(ctx, d.element, w - 15, h * 0.093, h * 0.04, el.color);
  text(ctx, el.name.toUpperCase(), w / 2 + 9, h * 0.152, h * 0.05, el.dark, 'center', 800);
  // rules text
  if (showText && d.text) {
    const lines = wrap(ctx, d.text, w - 24, h * 0.068).slice(0, 3);
    lines.forEach((line, i) => {
      text(ctx, line, w / 2, h * 0.685 + i * h * 0.082, h * 0.068, '#4a3826', 'center', 600);
    });
  }
  if (d.keywords?.length) {
    const label = d.keywords.map((k) => k.toUpperCase()).join(' · ');
    const kw = fitSize(ctx, label, w - 30, h * 0.062);
    const bw = Math.min(w - 18, ctx.measureText(label).width + 20);
    rr(ctx, w / 2 - bw / 2, h * 0.885, bw, h * 0.085, h * 0.04);
    ctx.fillStyle = el.dark; ctx.fill();
    text(ctx, label, w / 2, h * 0.928, kw, '#ffe9b0', 'center', 800);
  }
  // cost gem, attack + health badges
  drawCostGem(ctx, 17, 19, Math.max(14, h * 0.105), d.cost, d.element, affordable);
  if (d.kind === 'creature') {
    badge(ctx, 19, h - 19, card.atk, '#f2b04d', '⚔', h);
    const hurt = card.hp < card.maxHp;
    badge(ctx, w - 19, h - 19, card.hp, hurt ? '#d93a30' : '#3fae5a', '♥', h);
  } else {
    text(ctx, 'SPELL', w / 2, h - 15, h * 0.062, el.dark, 'center', 800);
  }
  if (ready) {
    ctx.strokeStyle = 'rgba(255,217,138,.95)'; ctx.lineWidth = 2.6;
    rr(ctx, 2.5, 2.5, w - 5, h - 5, 11); ctx.stroke();
  }
  if (targetable) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 6);
    ctx.strokeStyle = `rgba(255,107,94,${pulse})`; ctx.lineWidth = 4;
    rr(ctx, 2, 2, w - 4, h - 4, 11); ctx.stroke();
    outlined(ctx, '◎', w / 2, -8, 26, '#ff6b5e');
  }
  if (dim || !affordable) {
    rr(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = dim ? 'rgba(24,20,48,.42)' : 'rgba(24,20,48,.3)';
    ctx.fill();
  }
  if (keyHint) {
    circleBadge(ctx, w - 13, 13, 11, '#33241e');
    text(ctx, keyHint, w - 13, 13.5, 12, '#ffe9b0', 'center', 800);
  }
  ctx.restore();
}

function circleBadge(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.6; ctx.stroke();
}
function badge(ctx, x, y, value, color, glyph, cardH) {
  const r = Math.max(15, cardH * 0.105);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  g.addColorStop(0, shade(color, 34)); g.addColorStop(1, shade(color, -30));
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2.2; ctx.stroke();
  text(ctx, glyph, x, y - r * 0.52, r * 0.62, 'rgba(255,255,255,.85)');
  outlined(ctx, String(value), x, y + r * 0.3, r * 1.02, '#fff');
  ctx.restore();
}

// --- hero plate -----------------------------------------------------------------

function heroPlate(ctx, S, side, targetable) {
  const h = S[side], p = HERO_POS[side];
  drawHeroPortrait(ctx, side, p.x, p.y, p.r, S.time);
  if (targetable) {
    const pulse = 0.65 + 0.35 * Math.sin(S.time * 6);
    ctx.strokeStyle = `rgba(255,107,94,${pulse})`; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2); ctx.stroke();
    outlined(ctx, '◎ ATTACK', p.x, p.y - p.r - 16, 19, '#ff8a7a');
  }
  heartBadge(ctx, p.x + p.r - 6, p.y + p.r - 14, h.hp, h.maxHp, 1.05);
  const nameY = side === 'enemy' ? p.y + p.r + 22 : p.y - p.r - 28;
  outlined(ctx, h.name, p.x, nameY, 20, '#fff6e0');
  text(ctx, h.title, p.x, nameY + 18, 10.5, 'rgba(255,243,214,.85)');
  if (side === 'player') waxPips(ctx, 16, p.y + p.r + 30, h.wax, h.maxWax);
  else waxPips(ctx, 16, nameY + 52, h.wax, h.maxWax);
  region(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, { action: 'hero', side });
}

// --- battle screen --------------------------------------------------------------

function drawBattle(ctx, S) {
  drawBackdrop(ctx, W, H, S.time);
  drawTable(ctx, TABLE.x, TABLE.y, TABLE.w, TABLE.h);

  const sel = S.selected;
  const myTurn = S.turn === 'player' && !S.busy && !S.winner;
  // Who is targetable right now?
  const targetUids = new Set();
  let targetHeroes = new Set();
  if (sel && myTurn) {
    for (const t of sel.targets ?? []) {
      if (t.type === 'creature') targetUids.add(t.card.uid);
      else targetHeroes.add(t.side);
    }
  }

  // enemy hand (backs) + deck counts
  S.enemy.hand.forEach((card, i) => {
    const s = enemyHandSlot(i, S.enemy.hand.length);
    drawCard(ctx, card, s.x, s.y, s.w, s.h, { faceUp: false, time: S.time });
  });
  deckPile(ctx, 1152, 66, S.enemy.deck.length, 'Madame Moth deck');
  deckPile(ctx, 1152, 596, S.player.deck.length, 'Your deck');

  heroPlate(ctx, S, 'enemy', targetHeroes.has('enemy'));
  heroPlate(ctx, S, 'player', targetHeroes.has('player'));

  // board slot ghosts: five places a side, so the table reads as a board
  for (const side of ['enemy', 'player']) {
    for (let i = 0; i < MAX_BOARD; i++) {
      const s = boardSlot(side, i, MAX_BOARD);
      ctx.save();
      ctx.setLineDash([6, 7]);
      ctx.strokeStyle = 'rgba(255,243,214,.28)'; ctx.lineWidth = 1.8;
      rr(ctx, s.x, s.y, s.w, s.h, 12); ctx.stroke();
      ctx.restore();
    }
    if (S[side].board.length === 0) {
      const s = boardSlot(side, 2, MAX_BOARD);
      text(ctx, side === 'enemy' ? 'her creatures' : 'your creatures', s.cx, s.cy, 13, 'rgba(255,243,214,.55)');
    }
  }
  // centre divider: round + element wheel reminder, in the gap between rows
  const midY = TABLE.y + TABLE.h / 2;
  outlined(ctx, `Round ${S.round}`, W / 2 - 196, midY, 18, '#ffe9b0');
  const wheel = ['ember', 'bloom', 'gale', 'tide', 'ember'];
  wheel.forEach((el, i) => {
    const x = W / 2 - 96 + i * 46;
    drawElementIcon(ctx, el, x, midY, 10, ELEMENTS[el].light);
    if (i < 4) text(ctx, '›', x + 23, midY, 18, '#ffd98a');
  });
  text(ctx, 'beats = +1 dmg', W / 2 + 108, midY, 12.5, 'rgba(255,243,214,.9)', 'left');

  // boards
  for (const side of ['enemy', 'player']) {
    const board = S[side].board;
    board.forEach((card, i) => {
      const s = boardSlot(side, i, board.length);
      let dx = 0, dy = 0;
      if (card.lunge > 0 && card.lungeTarget) {
        const t = anchorPos(S, card.lungeTarget);
        const k = Math.sin((0.45 - card.lunge) / 0.45 * Math.PI) * 0.34;
        dx = (t.x - s.cx) * k; dy = (t.y - s.cy) * k;
      }
      const pop = card.justPlayed > 0 ? 1 + card.justPlayed * 0.35 : 1;
      ctx.save();
      ctx.translate(s.cx + dx, s.cy + dy); ctx.scale(pop, pop); ctx.translate(-s.cx, -s.cy);
      drawCard(ctx, card, s.x, s.y, s.w, s.h, {
        time: S.time,
        selected: sel?.type === 'attacker' && sel.card.uid === card.uid,
        targetable: targetUids.has(card.uid),
        ready: side === 'player' && myTurn && card.ready && !card.sick,
        dim: side === 'player' && card.sick,
        showText: true,
      });
      ctx.restore();
      if (side === 'player' && card.sick) {
        text(ctx, '💤', s.cx, s.y - 10, 17, '#d9c2ff');
      }
      region(s.x, s.y, s.w, s.h, { action: 'board', side, card });
    });
  }

  // player hand
  S.player.hand.forEach((card, i) => {
    const s = handSlot(i, S.player.hand.length);
    const hovered = S.hoverUid === card.uid;
    const isSel = sel?.card?.uid === card.uid && sel.type !== 'attacker';
    const lift = isSel ? 44 : hovered && myTurn ? 30 : 0;
    const afford = S.player.wax >= card.def.cost;
    drawCard(ctx, card, s.x, s.y - lift, s.w, s.h, {
      time: S.time, tilt: isSel || hovered ? 0 : s.tilt,
      affordable: afford, selected: isSel, keyHint: String(i + 1),
      dim: !myTurn,
    });
    region(s.x, s.y - lift, s.w, s.h, { action: 'hand', card });
  });

  // message banner
  if (S.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, S.messageT);
    const wdt = Math.min(760, 40 + S.message.length * 8.6);
    rr(ctx, W / 2 - wdt / 2, TABLE.y + TABLE.h + 8, wdt, 34, 17);
    ctx.fillStyle = 'rgba(24,18,52,.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, S.message, W / 2, TABLE.y + TABLE.h + 25, 16.5, '#fff3d6');
    ctx.restore();
  }

  // combo meter + log
  if (S.combo.count >= 1 && S.turn === 'player') {
    const el = ELEMENTS[S.combo.element];
    drawElementIcon(ctx, S.combo.element, 104, 400, 13, el.light);
    text(ctx, S.combo.claimed ? '✦ combo lit! +1 wax' : `${el.name} ×${S.combo.count}`,
      104, 428, 15, el.light, 'center', 800);
    if (!S.combo.claimed) text(ctx, 'one more = +1 wax', 104, 449, 12, 'rgba(255,243,214,.85)');
  }
  ctx.save();
  rr(ctx, 1096, 196, 172, 128, 12);
  ctx.fillStyle = 'rgba(24,18,52,.66)'; ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.4)'; ctx.lineWidth = 1.3; ctx.stroke();
  text(ctx, 'DUEL LOG', 1182, 212, 11.5, '#ffd98a', 'center', 800);
  let logY = 234;
  for (const line of S.log.slice(0, 4)) {
    for (const l of wrap(ctx, line, 156, 11.5).slice(0, 2)) {
      if (logY > 314) break;
      text(ctx, l, 1106, logY, 11.5, 'rgba(255,243,214,.88)', 'left', 500);
      logY += 14;
    }
    logY += 5;
  }
  ctx.restore();

  // buttons
  if (myTurn) {
    const anyReady = S.player.board.some((c) => c.ready && !c.sick);
    button(ctx, 1096, 452, 172, 62, 'END TURN', 'endTurn',
      { fill: '#b34a2a', glow: !anyReady, sub: 'Space' });
  } else if (!S.winner) {
    button(ctx, 1096, 452, 172, 62, 'HER TURN…', 'none', { fill: '#4c2f86' });
  }
  button(ctx, 1096, 528, 80, 40, '? Help', 'help', { fill: '#35705e', size: 15 });
  button(ctx, 1188, 528, 80, 40, S.muted ? '🔇 Off' : '🔊 On', 'mute', { fill: '#35705e', size: 15 });
}

function deckPile(ctx, x, y, count, label) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x + i * 3, y - i * 3, 62, 86, 9);
    ctx.fillStyle = i === 0 ? '#4c2f86' : '#3a2768'; ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  drawLantern(ctx, x + 31, y + 40, 15, '#ff9a4d', 0.7);
  outlined(ctx, String(count), x + 31, y + 74, 19, '#ffe9b0');
  text(ctx, label, x + 31, y + 102, 11.5, 'rgba(255,243,214,.8)');
}

// --- title / win / loss ---------------------------------------------------------

function drawTitle(ctx, S, showcase) {
  drawBackdrop(ctx, W, H, S.time);
  drawTable(ctx, 290, 428, 700, 210);
  // fanned showcase cards on the table
  showcase.forEach((card, i) => {
    const x = W / 2 + (i - (showcase.length - 1) / 2) * 138 - 63;
    const y = 452 + Math.abs(i - (showcase.length - 1) / 2) * 12;
    drawCard(ctx, card, x, y, 126, 174, { time: S.time, tilt: (i - 2) * 0.07 });
  });
  drawLantern(ctx, 210, 300, 34, '#ff9a4d', 0.9);
  drawLantern(ctx, 1070, 300, 34, '#ff6b81', 0.9);
  drawLantern(ctx, 300, 150, 22, '#7bd3f7', 0.8);
  drawLantern(ctx, 980, 150, 22, '#b5ecb0', 0.8);
  outlined(ctx, 'KOI & CINDER', W / 2, 128, 84, '#ffe9b0');
  outlined(ctx, '✦  Festival Card Duel  ✦', W / 2, 188, 34, '#ffb37a');
  text(ctx, 'Out-play Madame Moth at the lantern festival. Spend wax, chain element combos,', W / 2, 232, 18.5, '#fff3d6');
  text(ctx, 'and snuff her lantern before she snuffs yours. Ember › Bloom › Gale › Tide › Ember.', W / 2, 258, 18.5, '#fff3d6');
  const diffs = Object.entries(DIFFICULTIES);
  diffs.forEach(([key, d], i) => {
    const x = W / 2 - 330 + i * 228;
    button(ctx, x, 292, 212, 74, `▶ ${d.label}`, `start:${key}`,
      { fill: key === 'festival' ? '#b34a2a' : '#35705e', glow: key === 'festival', size: 23, sub: d.blurb });
  });
  button(ctx, W / 2 - 110, 382, 220, 44, '? How to play', 'help', { fill: '#4c2f86', size: 18 });
  text(ctx, 'Mouse or keys 1–7 · Space ends turn · H help · M mute', W / 2, H - 18, 14, 'rgba(255,243,214,.8)');
}

function drawEnd(ctx, S, won) {
  drawBackdrop(ctx, W, H, S.time, won ? 0 : 0.45);
  drawTable(ctx, 340, 470, 600, 170);
  if (won) {
    for (let i = 0; i < 14; i++) {
      const x = 90 + ((i * 173.3) % 1100);
      const y = 120 + ((i * 97.7 + S.time * 26) % 420);
      drawLantern(ctx, x, y, 13 + (i % 3) * 5,
        ['#ff9a4d', '#ff6b81', '#ffd166', '#7bd3f7', '#b5ecb0'][i % 5], 0.85);
    }
  }
  drawHeroPortrait(ctx, won ? 'player' : 'enemy', W / 2, 238, 86, S.time);
  outlined(ctx, won ? '🏮 YOU WIN! 🏮' : 'YOUR LANTERN GOES DARK', W / 2, 388, won ? 66 : 52,
    won ? '#ffe9b0' : '#c9c2e8');
  text(ctx, won
    ? 'Madame Moth bows. The last lantern of the festival is yours.'
    : 'Madame Moth keeps the last lantern… this time. Shuffle up and duel again.',
    W / 2, 436, 19, '#fff3d6');
  const st = S.stats;
  const stats = [
    ['Rounds', st.rounds], ['Cards played', st.played],
    ['Damage dealt', st.damage], ['Your life left', Math.max(0, S.player.hp)],
  ];
  stats.forEach(([label, value], i) => {
    const x = W / 2 - 255 + i * 170;
    rr(ctx, x - 76, 492, 152, 74, 14);
    ctx.fillStyle = 'rgba(24,18,52,.78)'; ctx.fill();
    ctx.strokeStyle = 'rgba(217,164,65,.75)'; ctx.lineWidth = 1.8; ctx.stroke();
    outlined(ctx, String(value), x, 520, 34, '#ffe9b0');
    text(ctx, label, x, 548, 13.5, 'rgba(255,243,214,.9)');
  });
  button(ctx, W / 2 - 240, 596, 228, 60, '↻ Play again', `start:${S.difficulty}`,
    { fill: '#b34a2a', glow: true, size: 22 });
  button(ctx, W / 2 + 12, 596, 228, 60, 'Title screen', 'title', { fill: '#35705e', size: 22 });
}

function drawHelp(ctx, S) {
  ctx.fillStyle = 'rgba(10,8,32,.78)'; ctx.fillRect(0, 0, W, H);
  const x = 290, y = 84, w = 700, h = 552;
  rr(ctx, x, y, w, h, 20);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#fff8e6'); g.addColorStop(1, '#f3e2bc');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.stroke();
  outlined(ctx, 'How to play', W / 2, y + 44, 38, '#8f2b12');
  const lines = [
    ['Goal', 'Bring Madame Moth from her life total to 0 before she does the same to you.'],
    ['Wax', 'Your energy. It grows by 1 each round (max 6) and refills every turn. Card costs sit in the gem.'],
    ['Play', 'Click a card in your hand (or press 1–7). Targeted spells then ask you to click a target.'],
    ['Attack', 'Click a glowing creature, then an enemy creature or Madame Moth herself. Creatures rest the turn they arrive, unless they have Rush.'],
    ['Guard', 'While a Guard creature stands, attackers must fight it first.'],
    ['Elements', 'Ember beats Bloom, Bloom beats Gale, Gale beats Tide, Tide beats Ember. Beating hits deal +1 damage.'],
    ['Combo', 'Play 2 cards of the same element in one turn to light a Festival combo: +1 wax.'],
    ['Keys', '1–7 play a card · Space end turn · Esc cancel · H help · M mute · R restart.'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 96 + i * 54;
    text(ctx, head, x + 36, ly, 17, '#8f2b12', 'left', 800);
    wrap(ctx, body, w - 190, 15.5).slice(0, 2).forEach((l, j) => {
      text(ctx, l, x + 150, ly + j * 19 - (j ? 0 : 0), 15.5, '#4a3826', 'left', 500);
    });
  });
  button(ctx, W / 2 - 100, y + h - 62, 200, 46, 'Close (H)', 'help', { fill: '#b34a2a', size: 18 });
}

// --- effects --------------------------------------------------------------------

function drawFx(ctx, S) {
  for (const p of S.particles) {
    const pos = anchorPos(S, p.anchor);
    for (let i = 0; i < p.n; i++) {
      const a = (i / p.n) * Math.PI * 2 + p.seed;
      const dist = p.t * (90 + (i % 5) * 26);
      const x = pos.x + Math.cos(a) * dist;
      const y = pos.y + Math.sin(a) * dist - p.t * 46;
      ctx.globalAlpha = Math.max(0, 1 - p.t / 0.8);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(x, y, 3.4 - p.t * 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of S.fx) {
    const pos = anchorPos(S, f.anchor);
    const rise = f.t * 52;
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.ttl);
    outlined(ctx, f.text, pos.x, pos.y - 34 - rise, f.big ? 34 : 24, f.color);
  }
  ctx.globalAlpha = 1;
  if (S.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${S.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// --- entry ------------------------------------------------------------------------

export function render(ctx, S, showcase) {
  regions.length = 0;
  ctx.save();
  if (S.shake > 0) {
    const k = S.shake * 14;
    ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
  }
  if (S.screen === 'title') drawTitle(ctx, S, showcase);
  else if (S.screen === 'battle') drawBattle(ctx, S);
  else drawEnd(ctx, S, S.screen === 'win');
  drawFx(ctx, S);
  ctx.restore();
  if (S.help) drawHelp(ctx, S);
}

export { KEYWORDS };
