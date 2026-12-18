// audio.js — tiny synthesized sounds (WebAudio, no files): card snaps,
// lantern chimes, combat thumps and a soft festival pluck for the combo.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const g = a.createGain(); g.gain.value = gain;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  draw() { noise(0.12, 0.05); },
  play() { noise(0.08, 0.09); tone(520, 0.14, 'triangle', 0.1, 780); },
  spell() { tone(880, 0.3, 'sine', 0.1, 1320); tone(1320, 0.35, 'sine', 0.06, 1760, 0.08); },
  attack() { noise(0.16, 0.14); tone(160, 0.2, 'square', 0.06, 70); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.07, 110); },
  heal() { tone(660, 0.25, 'sine', 0.08, 990); },
  combo() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, null, i * 0.07)); },
  select() { tone(740, 0.07, 'triangle', 0.05); },
  error() { tone(180, 0.16, 'square', 0.05, 140); },
  turn() { tone(392, 0.18, 'triangle', 0.08); tone(587, 0.22, 'triangle', 0.08, null, 0.1); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.13)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.1, null, i * 0.18)); },
};
