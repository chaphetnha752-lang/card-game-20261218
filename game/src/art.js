// art.js — every picture in the game, drawn with canvas paths: the night
// festival backdrop, the wooden table, card frames, element gems, hero
// portraits and the fourteen lantern-spirit creatures. No image files.

import { ELEMENTS } from './cards.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function eyes(ctx, x, y, gap, r = 3.2, color = '#26203a') {
  circle(ctx, x - gap, y, r, color);
  circle(ctx, x + gap, y, r, color);
  circle(ctx, x - gap + r * 0.35, y - r * 0.35, r * 0.38, '#fff');
  circle(ctx, x + gap + r * 0.35, y - r * 0.35, r * 0.38, '#fff');
}
function blush(ctx, x, y, gap) {
  ellipse(ctx, x - gap, y, 6, 3.6, 'rgba(255,130,130,.55)');
  ellipse(ctx, x + gap, y, 6, 3.6, 'rgba(255,130,130,.55)');
}

// --- backdrop ---------------------------------------------------------------

export function drawBackdrop(ctx, W, H, time, dim = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#171c47'); sky.addColorStop(0.55, '#2b2a63'); sky.addColorStop(1, '#4a2c5e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // stars
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % W, y = (i * 97.7) % (H * 0.55);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.fillStyle = `rgba(255,244,214,${0.5 * tw})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // moon + halo
  const halo = ctx.createRadialGradient(W - 150, 92, 10, W - 150, 92, 130);
  halo.addColorStop(0, 'rgba(255,236,180,.5)'); halo.addColorStop(1, 'rgba(255,236,180,0)');
  ctx.fillStyle = halo; ctx.fillRect(W - 290, -40, 280, 280);
  circle(ctx, W - 150, 92, 42, '#ffeec2');
  circle(ctx, W - 166, 80, 8, '#f2dcab'); circle(ctx, W - 136, 106, 6, '#f2dcab');
  // far mountains + pagoda silhouette
  ctx.fillStyle = '#232157';
  poly(ctx, [[0, 300], [170, 190], [330, 300], [520, 205], [700, 300], [900, 185], [1100, 300], [1280, 215], [1280, 720], [0, 720]], '#232157');
  ctx.fillStyle = '#1a1845';
  const px = 92;
  ctx.fillRect(px - 26, 238, 52, 90);
  for (let i = 0; i < 3; i++) {
    const w = 84 - i * 18, y = 238 - i * 34;
    poly(ctx, [[px - w / 2, y], [px + w / 2, y], [px + w / 2 - 12, y - 16], [px - w / 2 + 12, y - 16]], '#141238');
  }
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 6; i++) ctx.fillRect(px - 16 + (i % 3) * 14, 258 + Math.floor(i / 3) * 26, 6, 8);
  // river at the bottom with lantern reflections
  const river = ctx.createLinearGradient(0, H - 130, 0, H);
  river.addColorStop(0, '#1d2a63'); river.addColorStop(1, '#131a42');
  ctx.fillStyle = river; ctx.fillRect(0, H - 130, W, 130);
  for (let i = 0; i < 46; i++) {
    const x = (i * 211.7 + Math.sin(time * 0.8 + i) * 6) % W;
    const y = H - 118 + ((i * 53.3) % 104);
    ctx.fillStyle = i % 3 ? 'rgba(255,190,110,.28)' : 'rgba(160,200,255,.25)';
    ctx.fillRect(x, y, 22 + (i % 4) * 8, 2.4);
  }
  drawLanternStrings(ctx, W, time);
  if (dim > 0) { ctx.fillStyle = `rgba(8,8,26,${dim})`; ctx.fillRect(0, 0, W, H); }
}

export function drawLantern(ctx, x, y, r, color, glow = 0.55) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 3.1);
  g.addColorStop(0, color + 'cc'); g.addColorStop(0.35, color + '44'); g.addColorStop(1, color + '00');
  ctx.globalAlpha = glow; ctx.fillStyle = g;
  ctx.fillRect(x - r * 3.1, y - r * 3.1, r * 6.2, r * 6.2);
  ctx.globalAlpha = 1;
  ellipse(ctx, x, y, r * 0.82, r, color);
  ctx.strokeStyle = 'rgba(90,40,20,.45)'; ctx.lineWidth = 1.4;
  for (const k of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(r * 0.82 * (1 - Math.abs(k) * 0.9)) + 1, r, 0, 0, Math.PI * 2);
    if (k !== 0) { ctx.beginPath(); ctx.ellipse(x + k * r * 0.8, y, r * 0.34, r * 0.97, 0, 0, Math.PI * 2); }
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(x - r * 0.34, y - r - 4, r * 0.68, 5);
  ctx.fillRect(x - r * 0.34, y + r - 1, r * 0.68, 5);
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y + r + 4); ctx.lineTo(x, y + r + 13); ctx.stroke();
  circle(ctx, x, y, r * 0.34, 'rgba(255,246,214,.85)');
}

function drawLanternStrings(ctx, W, time) {
  const colors = ['#ff9a4d', '#ff6b81', '#ffd166', '#7bd3f7', '#b5ecb0', '#d9c2ff'];
  for (let row = 0; row < 2; row++) {
    const yBase = 26 + row * 58, sag = 44 + row * 16;
    ctx.strokeStyle = 'rgba(20,16,48,.8)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 20) {
      const t = x / W;
      const y = yBase + Math.sin(t * Math.PI) * sag;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9;
      const x = t * W;
      const y = yBase + Math.sin(t * Math.PI) * sag + 22 + Math.sin(time * 1.3 + i * 1.7 + row) * 2.5;
      drawLantern(ctx, x, y, row ? 13 : 16, colors[(i + row * 3) % colors.length], 0.4);
    }
  }
}

// The wooden festival table with its woven mat, centre stage.
export function drawTable(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14;
  rr(ctx, x, y, w, h, 26);
  const wood = ctx.createLinearGradient(x, y, x, y + h);
  wood.addColorStop(0, '#7a4a28'); wood.addColorStop(0.5, '#8a5830'); wood.addColorStop(1, '#6b3f20');
  ctx.fillStyle = wood; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(60,32,12,.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 7; i++) {
    ctx.beginPath(); ctx.moveTo(x + 14, y + (h / 7) * i); ctx.lineTo(x + w - 14, y + (h / 7) * i); ctx.stroke();
  }
  rr(ctx, x + 16, y + 16, w - 32, h - 32, 20);
  const mat = ctx.createLinearGradient(x, y, x, y + h);
  mat.addColorStop(0, '#2e5e50'); mat.addColorStop(0.5, '#35705e'); mat.addColorStop(1, '#2a5547');
  ctx.fillStyle = mat; ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.5;
  rr(ctx, x + 24, y + 24, w - 48, h - 48, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(217,164,65,.35)'; ctx.lineWidth = 1.4;
  rr(ctx, x + 32, y + 32, w - 64, h - 64, 12); ctx.stroke();
  // corner studs
  for (const [cx, cy] of [[x + 16, y + 16], [x + w - 16, y + 16], [x + 16, y + h - 16], [x + w - 16, y + h - 16]]) {
    circle(ctx, cx, cy, 6, '#d9a441'); circle(ctx, cx - 2, cy - 2, 2.2, '#ffe9b0');
  }
}

// --- element gem + icons ------------------------------------------------------

export function drawElementIcon(ctx, element, x, y, r, color = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color;
  if (element === 'ember') { // flame
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.85, -r * 0.25, r * 0.7, r * 0.55, 0, r);
    ctx.bezierCurveTo(-r * 0.7, r * 0.55, -r * 0.85, -r * 0.25, 0, -r);
    ctx.fill();
    ctx.globalAlpha = 0.55; ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.25);
    ctx.bezierCurveTo(r * 0.42, r * 0.15, r * 0.34, r * 0.6, 0, r * 0.82);
    ctx.bezierCurveTo(-r * 0.34, r * 0.6, -r * 0.42, r * 0.15, 0, -r * 0.25);
    ctx.fill();
  } else if (element === 'tide') { // droplet
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.75, -r * 0.1, r * 0.8, r * 0.35, r * 0.55, r * 0.68);
    ctx.bezierCurveTo(r * 0.3, r * 1.02, -r * 0.3, r * 1.02, -r * 0.55, r * 0.68);
    ctx.bezierCurveTo(-r * 0.8, r * 0.35, -r * 0.75, -r * 0.1, 0, -r);
    ctx.fill();
    ctx.globalAlpha = 0.6; ctx.fillStyle = '#eaf7ff';
    ellipse(ctx, -r * 0.28, r * 0.42, r * 0.16, r * 0.3, '#eaf7ff', -0.4);
  } else if (element === 'bloom') { // leaf
    ctx.beginPath();
    ctx.moveTo(-r * 0.75, r * 0.8);
    ctx.bezierCurveTo(-r * 0.8, -r * 0.5, r * 0.25, -r * 0.95, r * 0.85, -r * 0.85);
    ctx.bezierCurveTo(r * 0.8, r * 0.35, r * 0.1, r * 0.85, -r * 0.75, r * 0.8);
    ctx.fill();
    ctx.globalAlpha = 0.65; ctx.lineWidth = Math.max(1.6, r * 0.16); ctx.strokeStyle = '#eaffea';
    ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.68); ctx.quadraticCurveTo(0, 0, r * 0.68, -r * 0.68); ctx.stroke();
  } else { // gale swirl
    ctx.lineWidth = Math.max(2, r * 0.3); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.68, Math.PI * 0.15, Math.PI * 1.55); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.12, r * 0.05, r * 0.34, Math.PI * 1.1, Math.PI * 2.6); ctx.stroke();
  }
  ctx.restore();
}

export function drawCostGem(ctx, x, y, r, cost, element, affordable = true) {
  const el = ELEMENTS[element];
  ctx.save();
  if (!affordable) ctx.globalAlpha = 0.55;
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  poly(ctx, [[x, y - r], [x + r * 0.82, y - r * 0.3], [x + r * 0.55, y + r * 0.85], [x - r * 0.55, y + r * 0.85], [x - r * 0.82, y - r * 0.3]],
    affordable ? el.color : '#6b6f86');
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  poly(ctx, [[x, y - r], [x + r * 0.82, y - r * 0.3], [x, y + r * 0.1], [x - r * 0.82, y - r * 0.3]], 'rgba(255,255,255,.28)');
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.82, y - r * 0.3); ctx.lineTo(x + r * 0.55, y + r * 0.85);
  ctx.lineTo(x - r * 0.55, y + r * 0.85); ctx.lineTo(x - r * 0.82, y - r * 0.3); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `900 ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(40,20,10,.65)'; ctx.lineWidth = 3;
  ctx.strokeText(String(cost), x, y + r * 0.14);
  ctx.fillText(String(cost), x, y + r * 0.14);
  ctx.restore();
}

// --- creature portraits -------------------------------------------------------
// Each spirit is drawn centred at (x,y) inside a box of half-size s.

export function drawCreature(ctx, art, element, x, y, s, time = 0) {
  const el = ELEMENTS[element];
  const bob = Math.sin(time * 2.2 + x * 0.05) * s * 0.045;
  ctx.save(); ctx.translate(x, y + bob);
  // soft glow behind the spirit
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, s * 1.25);
  g.addColorStop(0, el.light + 'aa'); g.addColorStop(1, el.light + '00');
  ctx.fillStyle = g; ctx.fillRect(-s * 1.3, -s * 1.3, s * 2.6, s * 2.6);
  const u = s / 40; // unit
  ctx.scale(u, u);
  switch (art) {
    case 'koi': {
      poly(ctx, [[-6, 26], [-30, 40], [-24, 12]], '#ff8a4d'); // tail
      ellipse(ctx, 0, 2, 21, 30, '#fff4e0', 0.5);
      ellipse(ctx, -6, -8, 12, 15, '#e8552f', 0.5);
      ellipse(ctx, 10, 14, 9, 11, '#e8552f', 0.5);
      ellipse(ctx, -24, 6, 13, 6, '#ffb37a', -0.7); // fin
      ellipse(ctx, 22, -2, 12, 6, '#ffb37a', 0.7);
      eyes(ctx, 4, -20, 8, 3.4); blush(ctx, 4, -11, 13);
      ctx.strokeStyle = '#b34a2a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(4, -13, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      break;
    }
    case 'moth': {
      ellipse(ctx, -24, -8, 20, 13, '#d9c2ff', -0.55);
      ellipse(ctx, 24, -8, 20, 13, '#d9c2ff', 0.55);
      ellipse(ctx, -20, 14, 15, 10, '#b794e8', 0.5);
      ellipse(ctx, 20, 14, 15, 10, '#b794e8', -0.5);
      circle(ctx, -27, -11, 5, '#8a5fd6'); circle(ctx, 27, -11, 5, '#8a5fd6');
      ellipse(ctx, 0, 2, 11, 24, '#f3e9ff');
      circle(ctx, 0, -20, 12, '#fff7ea');
      ctx.strokeStyle = '#6b4a9e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5, -30); ctx.quadraticCurveTo(-16, -44, -24, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5, -30); ctx.quadraticCurveTo(16, -44, 24, -40); ctx.stroke();
      circle(ctx, -25, -40, 4, '#ffd166'); circle(ctx, 25, -40, 4, '#ffd166');
      eyes(ctx, 0, -20, 5.5, 3); blush(ctx, 0, -13, 9);
      break;
    }
    case 'turtle': {
      ellipse(ctx, -26, 22, 10, 7, '#7fb069', 0.5); ellipse(ctx, 26, 22, 10, 7, '#7fb069', -0.5);
      ellipse(ctx, 0, 6, 32, 26, '#3fae5a');
      ellipse(ctx, 0, 2, 25, 19, '#57c46f');
      ctx.strokeStyle = '#2c7a3f'; ctx.lineWidth = 2.4;
      for (const [hx, hy] of [[0, -6], [-15, 4], [15, 4], [0, 12]]) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.5;
          const vx = hx + Math.cos(a) * 9, vy = hy + Math.sin(a) * 7.5;
          if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        }
        ctx.closePath(); ctx.stroke();
      }
      circle(ctx, 0, -26, 13, '#a8dba8');
      circle(ctx, 0, -40, 6, '#ff9fb2'); circle(ctx, -8, -36, 4.5, '#ffc2d1'); circle(ctx, 8, -36, 4.5, '#ffc2d1');
      eyes(ctx, 0, -27, 5.5, 3); blush(ctx, 0, -20, 10);
      break;
    }
    case 'frog': {
      ellipse(ctx, -24, 24, 13, 8, '#2f9e8f', 0.4); ellipse(ctx, 24, 24, 13, 8, '#2f9e8f', -0.4);
      ellipse(ctx, 0, 8, 27, 23, '#43c6a5');
      ellipse(ctx, 0, 16, 17, 14, '#d8f6e8');
      circle(ctx, -15, -16, 10, '#43c6a5'); circle(ctx, 15, -16, 10, '#43c6a5');
      circle(ctx, -15, -17, 6.5, '#fff'); circle(ctx, 15, -17, 6.5, '#fff');
      circle(ctx, -15, -16, 3.4, '#26203a'); circle(ctx, 15, -16, 3.4, '#26203a');
      ctx.strokeStyle = '#1d6b5c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -4, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
      blush(ctx, 0, 2, 19);
      drawLantern(ctx, 30, -22, 8, '#7bd3f7', 0.7);
      break;
    }
    case 'cat': {
      poly(ctx, [[-20, -14], [-24, -38], [-4, -26]], '#4a4470');
      poly(ctx, [[20, -14], [24, -38], [4, -26]], '#4a4470');
      poly(ctx, [[-18, -19], [-20, -32], [-8, -25]], '#ff9fb2');
      poly(ctx, [[18, -19], [20, -32], [8, -25]], '#ff9fb2');
      ellipse(ctx, 0, 16, 22, 18, '#554e80');
      circle(ctx, 0, -8, 24, '#625b92');
      circle(ctx, 0, -30, 7, '#ffeec2'); // moon mark
      circle(ctx, 3, -32, 6, '#625b92');
      eyes(ctx, 0, -8, 9, 3.6, '#ffe98a'); blush(ctx, 0, 1, 15);
      ctx.strokeStyle = '#e8e2ff'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(sgn * 12, -2 + i * 4); ctx.lineTo(sgn * 30, -6 + i * 6); ctx.stroke();
      }
      break;
    }
    case 'fox': {
      poly(ctx, [[-22, -12], [-28, -42], [-2, -26]], '#e8703a');
      poly(ctx, [[22, -12], [28, -42], [2, -26]], '#e8703a');
      poly(ctx, [[-20, -18], [-23, -34], [-7, -25]], '#5a3220');
      poly(ctx, [[20, -18], [23, -34], [7, -25]], '#5a3220');
      ellipse(ctx, 0, 18, 20, 16, '#e8703a');
      poly(ctx, [[26, 26], [44, 6], [40, 34], [24, 36]], '#e8703a'); // tail
      poly(ctx, [[38, 12], [44, 6], [42, 22]], '#fff4e0');
      circle(ctx, 0, -6, 25, '#f2834a');
      ellipse(ctx, 0, 8, 15, 12, '#fff4e0');
      poly(ctx, [[-4, 2], [4, 2], [0, 8]], '#5a3220');
      eyes(ctx, 0, -11, 10, 3.4); blush(ctx, 0, -2, 17);
      circle(ctx, 0, -28, 5, '#ffd166');
      break;
    }
    case 'crane': {
      ellipse(ctx, -26, 2, 22, 10, '#eef2ff', -0.65);
      ellipse(ctx, 26, 2, 22, 10, '#eef2ff', 0.65);
      ellipse(ctx, 0, 14, 17, 20, '#ffffff');
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(6, -18, 2, -28); ctx.stroke();
      circle(ctx, 2, -30, 11, '#ffffff');
      circle(ctx, 2, -39, 5.5, '#e8552f');
      poly(ctx, [[11, -32], [30, -27], [11, -24]], '#f2b04d');
      eyes(ctx, 0, -31, 5, 2.8);
      ctx.strokeStyle = '#8a5fd6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-6, 32); ctx.lineTo(-6, 42); ctx.moveTo(7, 32); ctx.lineTo(7, 42); ctx.stroke();
      break;
    }
    case 'crab': {
      circle(ctx, -34, -14, 13, '#e8552f'); circle(ctx, 34, -14, 13, '#e8552f');
      poly(ctx, [[-34, -26], [-24, -34], [-28, -18]], '#fff4e0');
      poly(ctx, [[34, -26], [24, -34], [28, -18]], '#fff4e0');
      ctx.strokeStyle = '#c74a26'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(sgn * 24, 12 + i * 7);
        ctx.quadraticCurveTo(sgn * 40, 16 + i * 8, sgn * 42, 28 + i * 6); ctx.stroke();
      }
      ellipse(ctx, 0, 4, 30, 23, '#f2704d');
      ellipse(ctx, 0, 12, 20, 13, '#ffb37a');
      ctx.strokeStyle = '#c74a26'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(-12, -28); ctx.moveTo(10, -16); ctx.lineTo(12, -28); ctx.stroke();
      circle(ctx, -12, -30, 6, '#fff'); circle(ctx, 12, -30, 6, '#fff');
      circle(ctx, -12, -29, 3, '#26203a'); circle(ctx, 12, -29, 3, '#26203a');
      blush(ctx, 0, 2, 19);
      drawLantern(ctx, 0, -34, 7, '#ffd166', 0.7);
      break;
    }
    case 'deer': {
      ctx.strokeStyle = '#a9743f'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sgn * 10, -28);
        ctx.quadraticCurveTo(sgn * 24, -44, sgn * 20, -52); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sgn * 17, -40); ctx.lineTo(sgn * 30, -46); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sgn * 20, -48); ctx.lineTo(sgn * 12, -56); ctx.stroke();
      }
      ellipse(ctx, -24, -14, 11, 6, '#c98d54', -0.6); ellipse(ctx, 24, -14, 11, 6, '#c98d54', 0.6);
      ellipse(ctx, 0, 20, 19, 15, '#c98d54');
      circle(ctx, 0, -8, 23, '#d9a05f');
      ellipse(ctx, 0, 6, 13, 10, '#f7e3c2');
      ellipse(ctx, 0, 0, 5, 3.6, '#5a3220');
      eyes(ctx, 0, -13, 10, 3.6); blush(ctx, 0, -4, 16);
      for (const [fx, fy] of [[-14, -30], [13, -34], [0, -38]]) {
        circle(ctx, fx, fy, 4.6, '#ff9fb2'); circle(ctx, fx, fy, 2, '#fff0f5');
      }
      break;
    }
    case 'dragonfly': {
      ellipse(ctx, -30, -16, 24, 8, 'rgba(190,230,255,.75)', -0.45);
      ellipse(ctx, 30, -16, 24, 8, 'rgba(190,230,255,.75)', 0.45);
      ellipse(ctx, -26, 4, 19, 7, 'rgba(217,194,255,.7)', 0.35);
      ellipse(ctx, 26, 4, 19, 7, 'rgba(217,194,255,.7)', -0.35);
      ellipse(ctx, 0, 8, 8, 30, '#5a8fd6');
      for (let i = 0; i < 4; i++) ellipse(ctx, 0, -2 + i * 11, 8.5 - i, 3, '#8a5fd6');
      circle(ctx, 0, -24, 12, '#7ab5e8');
      circle(ctx, -7, -26, 6, '#2b3a6e'); circle(ctx, 7, -26, 6, '#2b3a6e');
      circle(ctx, -8.5, -28, 2, '#fff'); circle(ctx, 5.5, -28, 2, '#fff');
      blush(ctx, 0, -16, 11);
      break;
    }
    case 'owl': {
      ellipse(ctx, -25, 6, 11, 20, '#a85a2e', 0.35); ellipse(ctx, 25, 6, 11, 20, '#a85a2e', -0.35);
      ellipse(ctx, 0, 4, 26, 30, '#c4743a');
      ellipse(ctx, 0, 14, 16, 18, '#f7e3c2');
      poly(ctx, [[-20, -22], [-24, -40], [-6, -30]], '#a85a2e');
      poly(ctx, [[20, -22], [24, -40], [6, -30]], '#a85a2e');
      circle(ctx, -11, -14, 10.5, '#fff4e0'); circle(ctx, 11, -14, 10.5, '#fff4e0');
      circle(ctx, -11, -14, 5, '#26203a'); circle(ctx, 11, -14, 5, '#26203a');
      circle(ctx, -12.5, -16, 1.8, '#fff'); circle(ctx, 9.5, -16, 1.8, '#fff');
      poly(ctx, [[-5, -4], [5, -4], [0, 4]], '#f2b04d');
      blush(ctx, 0, -2, 19);
      drawLantern(ctx, 30, 26, 8, '#ff9a4d', 0.7);
      break;
    }
    case 'panda': {
      circle(ctx, -20, -26, 11, '#3a3a4a'); circle(ctx, 20, -26, 11, '#3a3a4a');
      ellipse(ctx, 0, 20, 24, 17, '#ffffff');
      ellipse(ctx, -25, 12, 9, 15, '#3a3a4a', 0.5); ellipse(ctx, 25, 12, 9, 15, '#3a3a4a', -0.5);
      circle(ctx, 0, -8, 26, '#ffffff');
      ellipse(ctx, -11, -12, 8, 10, '#3a3a4a', -0.35); ellipse(ctx, 11, -12, 8, 10, '#3a3a4a', 0.35);
      circle(ctx, -11, -13, 3.2, '#fff'); circle(ctx, 11, -13, 3.2, '#fff');
      ellipse(ctx, 0, -1, 4.6, 3.4, '#3a3a4a');
      blush(ctx, 0, 3, 17);
      ctx.strokeStyle = '#3fae5a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(30, 34); ctx.lineTo(38, -16); ctx.stroke();
      ellipse(ctx, 40, -20, 9, 4.5, '#57c46f', -0.6); ellipse(ctx, 33, -8, 8, 4, '#57c46f', 0.7);
      break;
    }
    case 'serpent': {
      ctx.strokeStyle = '#2f7fe8'; ctx.lineWidth = 17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-30, 34);
      ctx.bezierCurveTo(-34, 4, 26, 16, 18, -8); ctx.stroke();
      ctx.strokeStyle = '#5ea8f2'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(-30, 34);
      ctx.bezierCurveTo(-34, 4, 26, 16, 18, -8); ctx.stroke();
      poly(ctx, [[-30, 34], [-46, 24], [-40, 42]], '#9fd4ff');
      circle(ctx, 16, -16, 17, '#3d8fe8');
      ellipse(ctx, 26, -8, 11, 8, '#9fd4ff');
      poly(ctx, [[2, -30], [-6, -46], [10, -36]], '#ffd166');
      poly(ctx, [[16, -32], [16, -50], [26, -34]], '#ffd166');
      eyes(ctx, 13, -19, 7, 3.4); blush(ctx, 16, -10, 13);
      break;
    }
    case 'dragon': {
      ellipse(ctx, -32, -10, 20, 11, '#ffb37a', -0.7);
      ellipse(ctx, 32, -10, 20, 11, '#ffb37a', 0.7);
      ctx.strokeStyle = '#e8552f'; ctx.lineWidth = 16; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26, 38); ctx.bezierCurveTo(-30, 8, 22, 22, 14, -4); ctx.stroke();
      ellipse(ctx, 2, 20, 13, 16, '#ffe3c2');
      circle(ctx, 12, -14, 19, '#f2704d');
      ellipse(ctx, 26, -6, 12, 9, '#ffb37a');
      poly(ctx, [[0, -30], [-8, -50], [10, -36]], '#ffd166');
      poly(ctx, [[18, -31], [20, -52], [30, -33]], '#ffd166');
      circle(ctx, 30, -12, 3, '#8f2b12');
      eyes(ctx, 9, -18, 8, 3.6); blush(ctx, 12, -8, 15);
      drawLantern(ctx, -34, 30, 9, '#ff6b81', 0.75);
      drawLantern(ctx, 38, 28, 7, '#ffd166', 0.75);
      break;
    }
    default: { // spell icons
      drawSpellIcon(ctx, art, el);
    }
  }
  ctx.restore();
}

function drawSpellIcon(ctx, art, el) {
  if (art === 'lantern') {
    drawLantern(ctx, 0, -2, 26, el.color, 0.9);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 34, -2 + Math.sin(a) * 34);
      ctx.lineTo(Math.cos(a) * 43, -2 + Math.sin(a) * 43);
      ctx.stroke();
    }
  } else if (art === 'rain') {
    ellipse(ctx, 0, -18, 30, 16, '#eaf4ff');
    ellipse(ctx, -18, -10, 20, 13, '#d6e9ff'); ellipse(ctx, 18, -10, 20, 13, '#d6e9ff');
    ctx.strokeStyle = '#2f7fe8'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    for (const dx of [-24, -8, 8, 24]) {
      ctx.beginPath(); ctx.moveTo(dx, 4); ctx.lineTo(dx - 5, 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(dx + 4, 26); ctx.lineTo(dx, 40); ctx.stroke();
    }
    circle(ctx, 0, 34, 5, '#8df0a0');
  } else if (art === 'gust') {
    ctx.strokeStyle = '#d9c2ff'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(2, -12, 20, Math.PI * 0.1, Math.PI * 1.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-34, 12); ctx.quadraticCurveTo(6, 2, 34, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-28, 30); ctx.quadraticCurveTo(2, 22, 26, 30); ctx.stroke();
    ellipse(ctx, -30, -26, 10, 5, '#b5ecb0', -0.6);
    ellipse(ctx, 32, -30, 10, 5, '#ff9fb2', 0.6);
  } else if (art === 'blessing') {
    drawElementIcon(ctx, 'ember', 0, 0, 34, el.color);
    ctx.fillStyle = '#ffd166';
    for (const [sx, sy] of [[-32, -24], [32, -18], [-28, 22], [30, 26]]) {
      poly(ctx, [[sx, sy - 8], [sx + 2.5, sy - 2.5], [sx + 8, sy], [sx + 2.5, sy + 2.5],
        [sx, sy + 8], [sx - 2.5, sy + 2.5], [sx - 8, sy], [sx - 2.5, sy - 2.5]], '#ffd166');
    }
  } else if (art === 'feast') {
    ellipse(ctx, 0, 22, 36, 10, '#8a5830');
    ellipse(ctx, 0, 16, 36, 10, '#a9743f');
    circle(ctx, -16, 2, 13, '#fff4e0'); circle(ctx, 2, -6, 15, '#ffe3c2'); circle(ctx, 19, 3, 12, '#fff4e0');
    circle(ctx, -16, -4, 5, '#ff6b81'); circle(ctx, 2, -14, 5.5, '#ff6b81'); circle(ctx, 19, -3, 4.5, '#57c46f');
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    for (const dx of [-14, 2, 18]) {
      ctx.beginPath(); ctx.moveTo(dx, -22);
      ctx.bezierCurveTo(dx - 6, -32, dx + 6, -38, dx, -48); ctx.stroke();
    }
  } else if (art === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 17 : 40;
      pts.push([Math.cos(a) * r, Math.sin(a) * r - 2]);
    }
    poly(ctx, pts, '#ffd166');
    circle(ctx, 0, -2, 11, '#fff3d6');
    eyes(ctx, 0, -4, 4.5, 2.4); blush(ctx, 0, 2, 8);
  }
}

// --- hero portraits -----------------------------------------------------------

export function drawHeroPortrait(ctx, side, x, y, r, time = 0) {
  ctx.save(); ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.5);
  g.addColorStop(0, side === 'player' ? 'rgba(255,190,110,.55)' : 'rgba(190,160,255,.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
  circle(ctx, 0, 0, r, side === 'player' ? '#3a2c5e' : '#2c2450');
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, Math.PI * 2); ctx.clip();
  const bg = ctx.createLinearGradient(0, -r, 0, r);
  if (side === 'player') { bg.addColorStop(0, '#5e3a6e'); bg.addColorStop(1, '#8f4a3a'); }
  else { bg.addColorStop(0, '#241d4e'); bg.addColorStop(1, '#4c2f86'); }
  ctx.fillStyle = bg; ctx.fillRect(-r, -r, r * 2, r * 2);
  circle(ctx, r * 0.55, -r * 0.55, r * 0.2, '#ffeec2');
  if (side === 'player') {
    // young lantern keeper with a topknot and a glowing lantern
    ellipse(ctx, 0, r * 0.95, r * 0.62, r * 0.5, '#2f7f8f');
    poly(ctx, [[-r * 0.3, r * 0.55], [0, r * 0.95], [r * 0.3, r * 0.55], [r * 0.42, r * 1.1], [-r * 0.42, r * 1.1]], '#35705e');
    circle(ctx, 0, -r * 0.08, r * 0.46, '#ffd9b8');
    ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.48, Math.PI, Math.PI * 2); ctx.fillStyle = '#33241e'; ctx.fill();
    circle(ctx, 0, -r * 0.62, r * 0.17, '#33241e');
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 0.14, -r * 0.66); ctx.lineTo(r * 0.2, -r * 0.78); ctx.stroke();
    eyes(ctx, 0, -r * 0.08, r * 0.17, r * 0.055);
    blush(ctx, 0, r * 0.08, r * 0.3);
    ctx.strokeStyle = '#b34a2a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    drawLantern(ctx, r * 0.66, r * 0.42 + Math.sin(time * 2) * 2, r * 0.3, '#ff9a4d', 0.85);
  } else {
    // Madame Moth: pale face, great patterned wings, antennae
    ellipse(ctx, -r * 0.72, -r * 0.25, r * 0.5, r * 0.34, '#b794e8', -0.6);
    ellipse(ctx, r * 0.72, -r * 0.25, r * 0.5, r * 0.34, '#b794e8', 0.6);
    circle(ctx, -r * 0.78, -r * 0.34, r * 0.13, '#4c2f86');
    circle(ctx, r * 0.78, -r * 0.34, r * 0.13, '#4c2f86');
    ellipse(ctx, 0, r * 1.0, r * 0.58, r * 0.55, '#4c2f86');
    circle(ctx, 0, -r * 0.05, r * 0.44, '#f6ecff');
    ctx.beginPath(); ctx.arc(0, -r * 0.16, r * 0.47, Math.PI * 0.95, Math.PI * 2.05); ctx.fillStyle = '#e8dcff'; ctx.fill();
    ctx.strokeStyle = '#8a5fd6'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r * 0.14, -r * 0.5); ctx.quadraticCurveTo(-r * 0.5, -r * 0.95, -r * 0.72, -r * 0.85); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * 0.14, -r * 0.5); ctx.quadraticCurveTo(r * 0.5, -r * 0.95, r * 0.72, -r * 0.85); ctx.stroke();
    circle(ctx, -r * 0.74, -r * 0.85, r * 0.08, '#ffd166');
    circle(ctx, r * 0.74, -r * 0.85, r * 0.08, '#ffd166');
    eyes(ctx, 0, -r * 0.05, r * 0.16, r * 0.055, '#4c2f86');
    blush(ctx, 0, r * 0.1, r * 0.28);
    ctx.strokeStyle = '#8a5fd6'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, r * 0.16, r * 0.11, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    drawLantern(ctx, -r * 0.66, r * 0.45 + Math.sin(time * 2 + 1) * 2, r * 0.27, '#d9c2ff', 0.85);
  }
  ctx.restore();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,176,.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, r - 6, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
