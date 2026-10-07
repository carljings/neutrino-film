// score.js: the soundtrack of "ν", synthesized offline with Web Audio from the same events as the picture.
// What is heard is what is shown: each fusion, each photomultiplier in a Cherenkov ring, each of the 25 supernova
// neutrinos rings once; while one neutrino flies to Earth, its electron, muon and tau chances are three notes whose
// loudness follows the oscillation probabilities.
import { DUR, CUE } from './timeline.js';
import { rng } from './lib.js';
import { PASS_EVENTS, SPARK_EVENTS } from './scenes/rain.js';
import { FUSION_EVENTS, WALK_EVENTS } from './scenes/sun.js';
import { DECADE_EVENTS } from './scenes/lead.js';
import { TYPE_EVENTS, TICK_EVENTS } from './scenes/history.js';
import { HIT_EVENTS } from './scenes/superk.js';
import { COUNT_EVENTS } from './scenes/missing.js';
import { DETECT_EVENTS, flightP } from './scenes/flavor.js';
import { MASS_EVENTS } from './scenes/mass.js';
import { NOVA_EVENTS } from './scenes/nova.js';
import { DOM_EVENTS } from './scenes/ice.js';

const SR = 48000;
const midi = n => 440 * 2 ** ((n - 69) / 12);
// D major pentatonic for light and discovery, D minor pentatonic for the mystery
const MAJ = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93];
const MIN = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84];

let ctx, master, music, sfx, revIn, noiseBuf, R;

function makeIR(seconds, decay) {
  const len = Math.floor(SR * seconds), buf = ctx.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) { const t = i / SR, k = Math.min(0.95, 0.15 + t * 0.35); lp = lp * k + (R() * 2 - 1) * (1 - k); d[i] = (t < 0.02 ? 0 : lp) * Math.exp((-6.9 * t) / decay); }
  }
  return buf;
}
function makeNoise() {
  const len = SR * 4, buf = ctx.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = R() * 2 - 1; }
  return buf;
}
function out(bus, pan = 0, send = 0.3) {
  const g = ctx.createGain(), p = ctx.createStereoPanner();
  g.gain.value = 0;
  p.pan.value = Math.max(-1, Math.min(1, pan));
  g.connect(p); p.connect(bus);
  if (send > 0) { const s = ctx.createGain(); s.gain.value = send; p.connect(s); s.connect(revIn); }
  return g;
}
function adsr(param, t0, t1, a, peak, r, sus = peak) {
  param.setValueAtTime(0, t0);
  param.linearRampToValueAtTime(peak, t0 + a);
  param.linearRampToValueAtTime(sus, Math.max(t0 + a + 0.01, t1));
  param.linearRampToValueAtTime(0, t1 + r);
}
function perc(param, t0, peak, decay, attack = 0.003) {
  param.setValueAtTime(0, t0);
  param.linearRampToValueAtTime(peak, t0 + attack);
  param.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
}

// ── instruments ──────────────────────────────────────────────────────────────────────────
function pad(t0, t1, notes, { gain = 0.03, cutoff = 1400, attack = 2, release = 3, pan = 0.4, detune = 7, bus = music, send = 0.55, wave = 'sawtooth' } = {}) {
  notes.forEach((n, i) => {
    const f = midi(n), o = out(bus, (i % 2 ? 1 : -1) * pan * ((i + 1) / notes.length), send);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6;
    lp.frequency.setValueAtTime(cutoff * 0.5, t0); lp.frequency.linearRampToValueAtTime(cutoff, t0 + attack * 1.5);
    lp.connect(o);
    for (const d of [-detune, detune]) { const os = ctx.createOscillator(); os.type = wave; os.frequency.value = f; os.detune.value = d + (R() - 0.5) * 3; os.connect(lp); os.start(t0); os.stop(t1 + release + 0.1); }
    adsr(o.gain, t0, t1, attack, gain, release);
  });
}
function bell(t, n, { gain = 0.08, decay = 2.6, ratio = 3.5, index = 2.2, pan = 0, bus = music, send = 0.55, f = null } = {}) {
  const fr = f || midi(n), o = out(bus, pan, send);
  const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain();
  mg.gain.value = 0; car.frequency.value = fr; mod.frequency.value = fr * ratio;
  perc(mg.gain, t, fr * index, decay * 0.5);
  mod.connect(mg); mg.connect(car.frequency); car.connect(o);
  const p2 = ctx.createOscillator(), g2 = ctx.createGain(); g2.gain.value = 0; p2.frequency.value = fr * 2.005; p2.connect(g2); g2.connect(o); perc(g2.gain, t, 0.25, decay * 0.4);
  perc(o.gain, t, gain, decay);
  for (const x of [car, mod, p2]) { x.start(t); x.stop(t + decay + 0.2); }
}
function pluck(t, n, { gain = 0.06, decay = 1.2, pan = 0, bright = 3200, bus = music, send = 0.35, f = null } = {}) {
  const fr = f || midi(n), o = out(bus, pan, send);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(bright, t); lp.frequency.exponentialRampToValueAtTime(Math.max(200, fr * 1.2), t + decay * 0.5);
  lp.connect(o);
  for (const [type, g] of [['triangle', 1], ['sawtooth', 0.35]]) { const os = ctx.createOscillator(), gg = ctx.createGain(); os.type = type; os.frequency.value = fr; gg.gain.value = g; os.connect(gg); gg.connect(lp); os.start(t); os.stop(t + decay + 0.1); }
  perc(o.gain, t, gain, decay);
}
function noise(t, dur, { type = 'bandpass', f0 = 1000, f1 = null, q = 1, gain = 0.1, attack = 0.01, release = null, pan = 0, bus = sfx, send = 0.3, shape = 'perc' } = {}) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const o = out(bus, pan, send);
  src.connect(fl); fl.connect(o);
  if (shape === 'perc') perc(o.gain, t, gain, dur, attack);
  else adsr(o.gain, t, t + dur - (release ?? dur * 0.4), attack, gain, release ?? dur * 0.4);
  src.start(t, R() * 3); src.stop(t + dur + (release ?? 0) + 0.2);
}
function kick(t, { gain = 0.3, f0 = 110, f1 = 40, decay = 0.4, bus = music, send = 0.08 } = {}) {
  const os = ctx.createOscillator(), o = out(bus, 0, send);
  os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(f1, t + 0.14);
  os.connect(o); perc(o.gain, t, gain, decay); os.start(t); os.stop(t + decay + 0.1);
}
function drone(t0, t1, n, { gain = 0.05, attack = 2, release = 3, bus = music, send = 0.4, wave = 'sine' } = {}) {
  const os = ctx.createOscillator(), o = out(bus, 0, send); os.type = wave; os.frequency.value = midi(n);
  os.connect(o); adsr(o.gain, t0, t1, attack, gain, release); os.start(t0); os.stop(t1 + release + 0.1);
}
function ping(t, f, { gain = 0.05, decay = 0.4, pan = 0, send = 0.45 } = {}) {
  const os = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), o = out(sfx, pan, send);
  mg.gain.value = 0; os.frequency.value = f; mod.frequency.value = f * 2.76; perc(mg.gain, t, f * 1.1, decay * 0.6);
  mod.connect(mg); mg.connect(os.frequency); os.connect(o); perc(o.gain, t, gain, decay);
  os.start(t); mod.start(t); os.stop(t + decay + 0.1); mod.stop(t + decay + 0.1);
}
function zip(t, f0, f1, dur, { gain = 0.04, pan = 0, send = 0.4 } = {}) { // a gliding sine: a neutrino leaving
  const os = ctx.createOscillator(), o = out(sfx, pan, send);
  os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(f1, t + dur);
  os.connect(o); adsr(o.gain, t, t + dur * 0.6, dur * 0.2, gain, dur * 0.4); os.start(t); os.stop(t + dur + 0.2);
}
function boom(t, gain = 0.4) {
  kick(t, { gain, f0: 70, f1: 28, decay: 2.2, send: 0.25 });
  noise(t, 2.6, { type: 'lowpass', f0: 600, f1: 80, q: 0.5, gain: gain * 0.35, send: 0.5 });
}

const CH = {
  Dm9: [38, 45, 53, 57, 64], Bbmaj7: [46, 50, 53, 57, 62], Fmaj7: [41, 48, 52, 57, 64], C: [48, 52, 55, 60, 67],
  Gm9: [43, 50, 53, 57, 58], A7sus: [45, 52, 55, 57, 62], Dmaj9: [38, 45, 54, 57, 64], Bm7: [47, 54, 57, 62, 66],
  Gmaj7: [43, 50, 54, 59, 62], A: [45, 52, 57, 61, 64], Dm: [38, 45, 50, 53, 57], Em7: [40, 47, 55, 59, 62],
};
const seq = (list, opts) => list.forEach(([t0, t1, ch], i) => pad(t0, t1, CH[ch], typeof opts === 'function' ? opts(i) : opts));

export async function renderScore() {
  R = rng(1956);
  ctx = new OfflineAudioContext(2, Math.ceil(SR * DUR), SR);
  noiseBuf = makeNoise();
  master = ctx.createGain(); master.gain.value = 1.0; master.connect(ctx.destination);
  const verb = ctx.createConvolver(); verb.buffer = makeIR(5.5, 4.6);
  revIn = ctx.createGain(); revIn.gain.value = 0.8; revIn.connect(verb); verb.connect(master);
  music = ctx.createGain(); music.gain.value = 1.0; music.connect(master);
  sfx = ctx.createGain(); sfx.gain.value = 1.0; sfx.connect(master);

  // ── Prologue: single ghosts, then a downpour; the title out of sparks
  drone(0.4, 16.6, 26, { gain: 0.05, attack: 4, release: 2 });
  pad(1.0, 12.4, CH.Dm9, { gain: 0.012, cutoff: 900, attack: 4, release: 2 });
  for (const e of PASS_EVENTS) { ping(e.t, 1600 + 1400 * (e.pan * 0.5 + 0.5), { gain: 0.035 * e.b, decay: 0.5, pan: e.pan, send: 0.6 }); noise(e.t - 0.1, 0.25, { type: 'bandpass', f0: 3000, f1: 900, q: 1.5, gain: 0.012 * e.b, pan: e.pan }); }
  noise(4.0, 8.8, { type: 'highpass', f0: 3500, gain: 0.02, shape: 'swell', attack: 7, release: 1.4, send: 0.5 });
  boom(12.7, 0.3);
  bell(12.75, 74, { gain: 0.07, decay: 5 }); bell(12.8, 81, { gain: 0.05, decay: 5 });
  pad(12.6, 16.8, CH.Dmaj9, { gain: 0.018, cutoff: 2200, attack: 0.8, release: 2 });
  for (const e of SPARK_EVENTS.filter(e => !e.end)) bell(e.t, MAJ[7 + Math.floor((e.x * 0.5 + 0.5) * 6)], { gain: 0.012, decay: 1.4, ratio: 2.76, index: 0.8, pan: e.x * 0.8, send: 0.6 });

  // ── I · Born: into the Sun, the fusion, the race
  noise(16.4, 5.6, { type: 'bandpass', f0: 300, f1: 5000, q: 0.8, gain: 0.05, shape: 'swell', attack: 5, release: 0.6, send: 0.5 });
  seq([[16.4, 19.4, 'Bbmaj7'], [19.4, 22.0, 'Gm9']], { gain: 0.016, cutoff: 1600, attack: 1.5, release: 1.2 });
  drone(16.4, 22.0, 38, { gain: 0.04, attack: 2, release: 0.8 });
  boom(21.9, 0.35); noise(21.6, 1.6, { type: 'highpass', f0: 2000, gain: 0.05, shape: 'swell', attack: 0.4, release: 1.0, send: 0.7 });
  seq([[22.2, 26.6, 'Dm9'], [26.6, 31.8, 'Bbmaj7']], { gain: 0.017, cutoff: 1300, attack: 1.4, release: 1.2 });
  for (let t = 22.4; t < 26.5; t += 1.0) kick(t, { gain: 0.07 + (t - 22.4) * 0.02, f0: 80, f1: 38, decay: 0.5 });
  for (const e of FUSION_EVENTS) {
    if (e.big) { boom(e.t, 0.5); bell(e.t + 0.02, 74, { gain: 0.08, decay: 5 }); bell(e.t + 0.05, 81, { gain: 0.06, decay: 5 }); bell(e.t + 0.08, 86, { gain: 0.04, decay: 5 }); }
    else { ping(e.t, 900 + 700 * (e.x * 0.5 + 0.5), { gain: 0.022, decay: 0.3, pan: e.x * 0.8 }); zip(e.t + 0.02, 1200, 4000, 0.4, { gain: 0.008, pan: e.x }); }
  }
  zip(CUE.launch, 500, 3200, 1.6, { gain: 0.05, pan: -0.5 }); zip(CUE.launch + 0.03, 520, 3300, 1.6, { gain: 0.05, pan: 0.5 });
  seq([[31.8, 37.2, 'Fmaj7'], [37.2, 42.4, 'Dm9']], { gain: 0.016, cutoff: 1400, attack: 1.6, release: 1.4 });
  let wi = 4;
  for (const e of WALK_EVENTS) { wi = Math.max(0, Math.min(MIN.length - 1, wi + (R() < 0.5 ? -1 : 1))); pluck(e.t, MIN[wi], { gain: 0.03, decay: 0.5, pan: (R() - 0.5) * 0.8, bright: 2600 }); }
  bell(CUE.escape, 86, { gain: 0.06, decay: 3 });
  zip(CUE.escape, midi(74), midi(86), CUE.surface - CUE.escape, { gain: 0.03 });
  bell(CUE.surface, 81, { gain: 0.06, decay: 3 });
  noise(CUE.surface, CUE.arrive - CUE.surface, { type: 'bandpass', f0: 600, f1: 6000, q: 0.9, gain: 0.04, shape: 'swell', attack: 2, release: 0.4 });
  bell(CUE.arrive, 74, { gain: 0.06, decay: 4 }); bell(CUE.arrive + 0.06, 78, { gain: 0.04, decay: 4 });

  // ── II · Through: the Earth, the atoms, the wall
  seq([[42.4, 47.6, 'Bbmaj7'], [47.6, 51.6, 'Gm9'], [51.6, 55.0, 'A7sus']], { gain: 0.018, cutoff: 1700, attack: 1.4, release: 1.4 });
  drone(42.6, 55, 38, { gain: 0.035, attack: 2, release: 2 });
  const arp = [62, 69, 76, 74, 69, 65, 72, 69];
  for (let i = 0, t = 43.0; t < 54.6; i++, t += 0.5) pluck(t, arp[i % arp.length] + (t > 47.6 ? -2 : 0), { gain: 0.022, decay: 0.8, pan: i % 2 ? 0.3 : -0.3, bright: 2400 });
  for (let t = 48.0; t < 54.8; t += 0.55 * 6) zip(t, 300, 2400, 1.0, { gain: 0.02, pan: 0.4 });
  seq([[54.4, 59.2, 'Dm9']], { gain: 0.014, cutoff: 1000, attack: 1.4, release: 1.2 });
  for (let i = 0; i < 26; i++) ping(54.6 + i * 0.19 + R() * 0.1, 2000 + R() * 2400, { gain: 0.012, decay: 0.3, pan: R() * 2 - 1 });
  const deca = [62, 66, 69, 74, 81];
  for (const e of DECADE_EVENTS) { bell(e.t, deca[e.i], { gain: 0.05 + e.i * 0.008, decay: 3 }); kick(e.t, { gain: 0.06 + 0.03 * e.i, f0: 90, f1: 40, decay: 0.5 }); }
  seq([[59.2, 63.4, 'Gm9'], [63.4, 67.2, 'Dmaj9']], i => ({ gain: 0.017 + i * 0.005, cutoff: 1500 + i * 900, attack: 1.0, release: 1.6 }));
  noise(59.4, 4.0, { type: 'bandpass', f0: 400, f1: 3000, q: 0.8, gain: 0.03, shape: 'swell', attack: 3.6, release: 0.4 });

  // ── III · Caught: Pauli, the wait, the telegram; underground; the rings
  seq([[67.0, 72.0, 'Dm9'], [72.0, 77.0, 'Bbmaj7'], [77.0, 80.8, 'Fmaj7']], { gain: 0.015, cutoff: 1200, attack: 1.6, release: 1.4 });
  [62, 65, 69, 67, 65, 64, 62, 57].forEach((n, i) => pluck(67.4 + i * 0.75, n + 12, { gain: 0.03, decay: 1.6, bright: 1800, pan: -0.2 }));
  for (const e of TICK_EVENTS) noise(e.t, 0.04, { type: 'highpass', f0: 5000, gain: 0.02, send: 0.1 });
  boom(CUE.detect, 0.3); bell(CUE.detect, 74, { gain: 0.07, decay: 4 }); bell(CUE.detect + 0.35, 81, { gain: 0.06, decay: 4 }); bell(CUE.detect + 0.4, 78, { gain: 0.04, decay: 4 });
  for (const e of TYPE_EVENTS) noise(e.t, 0.03, { type: 'bandpass', f0: 2400 + R() * 600, q: 3, gain: 0.03, send: 0.08, pan: -0.3 + R() * 0.3 });
  noise(80.4, 5.6, { type: 'lowpass', f0: 300, f1: 90, q: 0.5, gain: 0.06, shape: 'swell', attack: 2, release: 1.2, send: 0.3 });
  zip(80.6, midi(57), midi(38), 5.0, { gain: 0.03, send: 0.2 });
  seq([[85.6, 91.4, 'Dmaj9'], [91.4, 95.8, 'Gmaj7'], [95.8, 100.2, 'Bm7']], { gain: 0.016, cutoff: 1500, attack: 2.0, release: 1.8, send: 0.8 });
  drone(85.6, 100, 38, { gain: 0.03, attack: 3, release: 2 });
  zip(CUE.event1 - 0.9, 400, 2000, 0.9, { gain: 0.025, pan: -0.4 }); zip(CUE.event2 - 0.9, 400, 2000, 0.9, { gain: 0.02, pan: 0.4 });
  kick(CUE.event1, { gain: 0.18, f0: 120, f1: 45, decay: 0.8 }); kick(CUE.event2, { gain: 0.12, f0: 120, f1: 45, decay: 0.8 });
  for (const e of HIT_EVENTS) { const i = Math.floor((e.x * 0.5 + 0.5) * 6); ping(e.t, midi(MAJ[6 + i] + (e.ev ? 0 : 0)), { gain: 0.03 * Math.min(1, 0.4 + e.q), decay: 0.9, pan: e.x * 0.9, send: 0.6 }); }

  // ── IV · Change: a third; thirty years; the answer heard; all three counted; the mass
  pad(99.8, 105.2, CH.Dm, { gain: 0.016, cutoff: 900, attack: 1.6, release: 1.0 });
  for (let t = 100.2; t < 109.4; t += 1.0) pluck(t, 50, { gain: 0.03, decay: 0.15, bright: 900, send: 0.15 });
  for (const e of COUNT_EVENTS) bell(e.t, 86, { gain: 0.04, decay: 2, ratio: 2.76, index: 1 });
  pad(105.2, 109.6, [46, 57, 58, 64], { gain: 0.016, cutoff: 1100, attack: 1.4, release: 1.4 });
  seq([[109.8, 114.2, 'Dmaj9'], [114.2, 119.6, 'Bm7']], { gain: 0.014, cutoff: 1400, attack: 1.4, release: 1.4 });
  // the three flavour voices: D5 (electron), F#5 (muon), A5 (tau)
  [74, 78, 81].forEach((n, k) => {
    const o = out(music, (k - 1) * 0.5, 0.5), os = ctx.createOscillator(), tri = ctx.createOscillator(), tg = ctx.createGain();
    os.frequency.value = midi(n); tri.type = 'triangle'; tri.frequency.value = midi(n) * 2; tg.gain.value = 0.15;
    os.connect(o); tri.connect(tg); tg.connect(o);
    o.gain.setValueAtTime(0, CUE.flight[0] - 0.3);
    for (let t = CUE.flight[0] - 0.2; t <= CUE.flight[1] + 0.8; t += 0.04) {
      const env = Math.min(1, (t - CUE.flight[0] + 0.2) / 0.5) * Math.min(1, (CUE.flight[1] + 0.8 - t) / 0.6);
      o.gain.linearRampToValueAtTime(0.05 * flightP(Math.min(t, CUE.flight[1]))[k] * Math.max(0, env), t);
    }
    o.gain.linearRampToValueAtTime(0, CUE.flight[1] + 1.0);
    for (const x of [os, tri]) { x.start(CUE.flight[0] - 0.3); x.stop(CUE.flight[1] + 1.2); }
  });
  seq([[119.8, 124.0, 'Gmaj7'], [124.0, 127.8, 'A'], [127.8, 132.0, 'Dmaj9']], { gain: 0.016, cutoff: 1700, attack: 1.2, release: 1.4 });
  for (let t = 120.0; t < 131.6; t += 0.5) kick(t, { gain: 0.035, f0: 90, f1: 42, decay: 0.3 });
  for (const e of DETECT_EVENTS) {
    if (e.det === 0) { if (e.seen) bell(e.t, 86, { gain: 0.035, decay: 1.4, pan: 0.5, ratio: 2.76, index: 1 }); else noise(e.t, 0.05, { type: 'bandpass', f0: 1500, q: 2, gain: 0.008, pan: 0.5 }); }
    else bell(e.t, [86, 90, 93][e.f], { gain: 0.035, decay: 1.4, pan: 0.5, ratio: 2.76, index: 1 });
  }
  seq([[131.8, 136.2, 'Bm7'], [136.2, 141.0, 'Gmaj7']], { gain: 0.014, cutoff: 1300, attack: 1.4, release: 1.4 });
  for (const e of MASS_EVENTS) {
    if (e.i < 3) bell(e.t, [38, 50, 62][e.i], { gain: 0.09, decay: 4.5, ratio: 1.41, index: 1.4 });
    else { zip(e.t - 0.2, midi(62), midi(98), 1.2, { gain: 0.02 }); ping(e.t + 1.0, midi(98), { gain: 0.04, decay: 2.5, send: 0.8 }); }
  }

  // ── V · Messengers: the burst, the two dozen, the light; the ice
  drone(140.8, 143.3, 33, { gain: 0.06, attack: 2, release: 0.1 });
  noise(140.8, 2.4, { type: 'lowpass', f0: 200, f1: 1200, q: 0.7, gain: 0.05, shape: 'swell', attack: 2.3, release: 0.05 });
  boom(CUE.burst, 0.6);
  noise(CUE.burst, 3.5, { type: 'highpass', f0: 3000, gain: 0.06, shape: 'perc', send: 0.8 });
  bell(CUE.burst + 0.05, 74, { gain: 0.06, decay: 5 }); bell(CUE.burst + 0.08, 86, { gain: 0.05, decay: 5 });
  pad(144.0, 147.2, CH.Bm7, { gain: 0.012, cutoff: 1000, attack: 1.4, release: 1.0 });
  for (const e of NOVA_EVENTS) ping(e.t, midi([86, 81, 78][e.det]), { gain: 0.05, decay: 1.4, pan: (e.det - 1) * 0.6, send: 0.7 });
  pad(CUE.light, 155.6, CH.Dmaj9, { gain: 0.022, cutoff: 2400, attack: 0.6, release: 2 });
  noise(CUE.light, 3, { type: 'bandpass', f0: 800, f1: 300, q: 0.6, gain: 0.05, send: 0.6 });
  kick(CUE.light, { gain: 0.25, f0: 80, f1: 32, decay: 1.6 });
  seq([[155.4, 159.4, 'Gmaj7'], [159.4, 161.8, 'Em7']], { gain: 0.016, cutoff: 1800, attack: 1.2, release: 1.2 });
  zip(CUE.track - 0.8, 300, 1800, 0.8, { gain: 0.025 }); zip(CUE.track2 - 0.8, 300, 1800, 0.8, { gain: 0.022, pan: 0.3 });
  // the 2026 Nobel Prize: a bright, rising fanfare of bells over a warm chord
  pad(CUE.nobel[0], CUE.nobel[1], CH.Dmaj9, { gain: 0.022, cutoff: 2600, attack: 0.8, release: 1.6 });
  kick(CUE.nobel[0], { gain: 0.15, f0: 80, f1: 34, decay: 1.4 });
  [74, 78, 81, 86, 90].forEach((n, i) => bell(CUE.nobel[0] + 0.05 + i * 0.16, n, { gain: 0.055 - i * 0.005, decay: 4, pan: (i - 2) * 0.25 }));
  noise(CUE.nobel[0], 3.5, { type: 'highpass', f0: 6000, gain: 0.012, shape: 'swell', attack: 0.6, release: 2.5, send: 0.8 });
  for (const e of DOM_EVENTS) pluck(e.t, MAJ[Math.min(MAJ.length - 1, Math.floor(e.k * 11))] + 12, { gain: 0.028 * Math.min(1, e.q + 0.3), decay: 1.0, pan: e.k * 1.4 - 0.7, bright: 4200 });

  // ── Finale: the universe full of them; questions; the title; a long, resolved ending
  const E = CUE.end[0], T = CUE.title2[0];
  seq([[166.0, 171.4, 'Bm7'], [171.4, 176.2, 'Gmaj7'], [176.2, 180.6, 'A7sus']], i => ({ gain: 0.02 + i * 0.003, cutoff: 1600 + i * 300, attack: 1.6, release: 1.6 }));
  pad(180.6, DUR - 3.2, CH.Dmaj9, { gain: 0.026, cutoff: 2200, attack: 1.4, release: 3.0 });
  pad(184.0, DUR - 3.0, [62, 69, 74, 78], { gain: 0.012, cutoff: 3000, attack: 3.0, release: 3.0, pan: 0.6 });
  drone(166.2, DUR - 3.0, 26, { gain: 0.05, attack: 3, release: 2.8 });
  [[167.0, 78], [169.0, 81], [171.6, 76], [173.6, 74], [176.4, 73], [178.4, 76]].forEach(([t, n]) => bell(t, n, { gain: 0.04, decay: 4, ratio: 2.76, index: 1 }));
  boom(E + 0.5, 0.25);
  bell(E + 0.6, 74, { gain: 0.07, decay: 6 }); bell(E + 0.65, 81, { gain: 0.05, decay: 6 }); bell(E + 0.7, 86, { gain: 0.035, decay: 6 });
  for (const e of SPARK_EVENTS.filter(e => e.end)) bell(e.t, MAJ[7 + Math.floor((e.x * 0.5 + 0.5) * 6)], { gain: 0.009, decay: 1.6, ratio: 2.76, index: 0.8, pan: e.x * 0.8, send: 0.6 });
  noise(E, 7.0, { type: 'highpass', f0: 3500, gain: 0.014, shape: 'swell', attack: 1.4, release: 4.5, send: 0.5 });
  // the title, the counter, and the closing line, each with its own bell
  bell(T + 0.5, 78, { gain: 0.05, decay: 6, pan: -0.2 });
  [86, 90, 93].forEach((n, i) => bell(T + 1.9 + i * 0.12, n, { gain: 0.022, decay: 3, ratio: 2.76, index: 0.8, pan: (i - 1) * 0.4 }));
  bell(186.5, 74, { gain: 0.06, decay: 7 }); bell(186.55, 69, { gain: 0.04, decay: 7 });
  kick(186.5, { gain: 0.12, f0: 60, f1: 30, decay: 2.5 });
  // single ghosts again, as at the very start
  for (const e of PASS_EVENTS.slice(0, 4)) ping(e.t + 182.8, 1600 + 1400 * (e.pan * 0.5 + 0.5), { gain: 0.02 * e.b, decay: 0.6, pan: e.pan, send: 0.7 });

  return ctx.startRendering();
}

// 16-bit PCM WAV
export function toWav(buf) {
  const n = buf.length, ch = buf.numberOfChannels, o = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (p, s) => { for (let i = 0; i < s.length; i++) o.setUint8(p + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); o.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); o.setUint32(16, 16, true);
  o.setUint16(20, 1, true); o.setUint16(22, ch, true); o.setUint32(24, buf.sampleRate, true); o.setUint32(28, buf.sampleRate * ch * 2, true);
  o.setUint16(32, ch * 2, true); o.setUint16(34, 16, true); w(36, 'data'); o.setUint32(40, n * ch * 2, true);
  const data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c));
  let p = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); o.setInt16(p, v < 0 ? v * 0x8000 : v * 0x7fff, true); p += 2; }
  return new Blob([o.buffer], { type: 'audio/wav' });
}
