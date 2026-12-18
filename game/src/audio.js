// Emberfall Duel — synthesized sound. No audio assets: every effect is a
// few oscillators / filtered noise bursts shaped with gain envelopes.

let ctx = null;
let muted = false;
try { muted = localStorage.getItem('emberfall-muted') === '1'; } catch { /* private mode */ }

export const isMuted = () => muted;
export function setMuted(v) {
  muted = v;
  try { localStorage.setItem('emberfall-muted', v ? '1' : '0'); } catch { /* ignore */ }
}

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// One shaped tone. type/freq glide to freqEnd over dur seconds.
function tone({ type = 'sine', freq = 440, end = null, dur = 0.15, gain = 0.16, delay = 0 }) {
  const c = ac(); if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

// Filtered noise burst (whooshes, hits, shatters).
function noise({ dur = 0.2, gain = 0.2, from = 3000, to = 300, delay = 0, q = 0.8 }) {
  const c = ac(); if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
}

const seq = (notes, step, opts = {}) =>
  notes.forEach((f, i) => tone({ freq: f, delay: i * step, ...opts }));

export const sfx = {
  click:   () => tone({ type: 'triangle', freq: 660, end: 520, dur: 0.07, gain: 0.08 }),
  select:  () => tone({ type: 'triangle', freq: 520, end: 780, dur: 0.09, gain: 0.09 }),
  error:   () => tone({ type: 'square', freq: 160, end: 110, dur: 0.16, gain: 0.07 }),
  draw:    () => noise({ dur: 0.14, gain: 0.1, from: 2400, to: 900 }),
  play:    () => { noise({ dur: 0.16, gain: 0.16, from: 1200, to: 300 }); tone({ type: 'sine', freq: 180, end: 70, dur: 0.18, gain: 0.2 }); },
  tactic:  () => { seq([523, 659, 784], 0.07, { type: 'triangle', dur: 0.22, gain: 0.12 }); },
  whoosh:  () => noise({ dur: 0.22, gain: 0.18, from: 500, to: 3400, q: 1.6 }),
  hit:     () => { noise({ dur: 0.16, gain: 0.26, from: 1800, to: 200 }); tone({ type: 'sine', freq: 140, end: 55, dur: 0.2, gain: 0.26 }); },
  heroHit: () => { noise({ dur: 0.28, gain: 0.3, from: 900, to: 120 }); tone({ type: 'sawtooth', freq: 110, end: 45, dur: 0.32, gain: 0.16 }); },
  shield:  () => { tone({ type: 'sine', freq: 1180, end: 1560, dur: 0.18, gain: 0.12 }); tone({ type: 'sine', freq: 1770, dur: 0.24, gain: 0.07, delay: 0.02 }); },
  death:   () => { noise({ dur: 0.4, gain: 0.2, from: 2600, to: 140, q: 0.5 }); tone({ type: 'triangle', freq: 320, end: 60, dur: 0.42, gain: 0.14 }); },
  heal:    () => seq([392, 494, 587, 784], 0.09, { type: 'sine', dur: 0.3, gain: 0.1 }),
  buff:    () => seq([440, 554, 659], 0.08, { type: 'triangle', dur: 0.24, gain: 0.11 }),
  burn:    () => noise({ dur: 0.35, gain: 0.2, from: 600, to: 2400, q: 0.6 }),
  turn:    () => seq([392, 523], 0.1, { type: 'triangle', dur: 0.22, gain: 0.1 }),
  fatigue: () => tone({ type: 'sawtooth', freq: 220, end: 90, dur: 0.35, gain: 0.12 }),
  win:     () => seq([523, 659, 784, 1047, 784, 1047], 0.14, { type: 'triangle', dur: 0.42, gain: 0.15 }),
  lose:    () => seq([392, 370, 311, 262], 0.2, { type: 'triangle', dur: 0.5, gain: 0.15 }),
};
