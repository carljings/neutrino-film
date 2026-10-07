// ice.js: Act V, today. IceCube: 86 strings of 60 optical modules in a cubic kilometre of Antarctic ice, 1,450–2,450 m
// down. Two high-energy muon tracks cross it; the modules light in time order (red early → blue late), as in IceCube's
// displays. Then the 2026 Nobel Prize in Physics, awarded to IceCube's pioneer Francis Halzen.
import { clamp, lerp, seg, win, rng, camera, sub, add, mul, dot, len, norm } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, label, duo } from '../text.js';
import { NU_E } from '../nu.js';

export const DOM_EVENTS = []; // { t, k, q } k = 0..1 in time order within its track
const [I0, I1] = CUE.ice;
const TRACKS = [
  { t: CUE.track, A: [-0.95, 0.62, 0.45], B: [0.9, -0.62, -0.35] },
  { t: CUE.track2, A: [0.85, 0.66, 0.55], B: [-0.8, -0.58, -0.45] },
].map(tr => ({ ...tr, DIR: norm(sub(tr.B, tr.A)), TL: len(sub(tr.B, tr.A)) }));
let STRINGS = [], DOMS = [];

const rainbow = k => {
  const stops = [[255, 70, 60], [255, 160, 50], [250, 230, 70], [90, 230, 120], [70, 170, 255], [140, 110, 255]];
  const x = clamp(k) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
  return stops[i].map((v, j) => lerp(v, stops[i + 1][j], f));
};

export function init() {
  const hex = [];
  for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) if (Math.abs(q + r) <= 5) hex.push([q, r]);
  hex.sort((p, q) => (Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[0] + q[1])) - (Math.abs(p[0]) + Math.abs(p[1]) + Math.abs(p[0] + p[1])));
  for (const [q, r] of hex.slice(5)) STRINGS.push([0.125 * (q + r / 2), 0.125 * (r * Math.sqrt(3) / 2)]);
  for (const [x, z] of STRINGS) for (let k = 0; k < 60; k++) DOMS.push({ p: [x, 0.5 - k / 59, z], hits: [] });
  TRACKS.forEach((tr, i) => {
    const rr = rng(2017 + i), hits = [];
    for (const dom of DOMS) {
      const X = sub(dom.p, tr.A), s = dot(X, tr.DIR), d = len(sub(X, mul(tr.DIR, s)));
      if (s <= -0.05 || s >= tr.TL + 0.05 || d >= 0.16) continue;
      const q = Math.exp(-d / 0.055) * (0.6 + 0.6 * rr());
      if (q > 0.05) { const h = { t: tr.t + (s / tr.TL) * 1.1 + d * 2.2, q }; dom.hits.push(h); hits.push(h); }
    }
    hits.sort((a, b) => a.t - b.t);
    const t0 = hits[0].t, t1 = hits[hits.length - 1].t;
    hits.forEach(h => { h.k = (h.t - t0) / (t1 - t0); });
    let last = -1;
    for (const h of hits) if (h.t - last > 0.035 && h.q > 0.25) { DOM_EVENTS.push({ t: h.t, k: h.k, q: h.q }); last = h.t; }
  });
  DOM_EVENTS.sort((a, b) => a.t - b.t);
}

const camAt = t => {
  const ph = 0.75 + 0.06 * (t - I0);
  return camera([2.1 * Math.sin(ph), 0.42, 2.1 * Math.cos(ph)], [0, -0.04, 0], { fov: 46 });
};

export function draw(g, t) {
  const a = win(t, I0, I1 + 0.4, 0.9, 1.0);
  if (a <= 0) return;
  const ctx = g.ctx, cam = camAt(t);
  g.normal(); ctx.globalAlpha = a;
  const bg = ctx.createLinearGradient(0, 0, 0, 1080);
  bg.addColorStop(0, '#0a2440'); bg.addColorStop(0.5, '#05152a'); bg.addColorStop(1, '#020812');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1920, 1080);
  g.add();
  g.glow(960, 120, 900, [80, 150, 220], 0.12 * a, 'halo');
  // a warm glow for the prize
  const na = win(t, CUE.nobel[0], CUE.nobel[1] + 0.4, 0.9, 0.9);
  if (na > 0) g.glow(420, 300, 700, [255, 190, 100], 0.1 * a * na, 'halo');
  // cables
  for (const [x, z] of STRINGS) {
    const p0 = cam.project([x, 0.62, z]), p1 = cam.project([x, -0.52, z]);
    if (p0 && p1) g.line(p0.x, p0.y, p1.x, p1.y, [120, 160, 200], a * 0.07, 1);
  }
  // modules
  const focus = 2.1;
  for (const d of DOMS) {
    const p = cam.project(d.p);
    if (!p) continue;
    const fog = Math.exp(-(p.z - 1.2) / 2.2);
    g.dof(p, 0.004, [150, 190, 235], a * 0.2 * fog, focus, 5, 0.6);
    for (const h of d.hits) {
      const q = t - h.t;
      if (q < 0) continue;
      const k = Math.exp(-q / 2.6) * 0.85 + 0.15, c = rainbow(h.k);
      g.glow(p.x, p.y, (4 + 22 * Math.sqrt(h.q)) * (p.s / 520), c, a * k * (0.5 + 0.6 * h.q));
    }
  }
  // each muon track and, before it, the neutrino that made it
  for (const tr of TRACKS) {
    const q = t - tr.t;
    if (q > -0.8 && q < 0) {
      const s = (q + 0.8) / 0.8, P0 = add(tr.A, mul(tr.DIR, -2.2 * (1 - s))), P1 = add(tr.A, mul(tr.DIR, -2.2 * (1 - s) - 0.4));
      const p0 = cam.project(P0), p1 = cam.project(P1);
      if (p0 && p1) g.streak(p0.x, p0.y, Math.atan2(p0.y - p1.y, p0.x - p1.x), Math.hypot(p0.x - p1.x, p0.y - p1.y), 6, NU_E, a * 0.9);
    }
    if (q >= 0 && q < 3) {
      const head = add(tr.A, mul(tr.DIR, Math.min(tr.TL, (q / 1.1) * tr.TL))), ph = cam.project(head), pa = cam.project(tr.A);
      if (ph && pa) g.glowLine([[pa.x, pa.y], [ph.x, ph.y]], [255, 255, 255], a * 0.6 * Math.exp(-q * 0.8), 1.6);
      if (ph && q < 1.2) g.glow(ph.x, ph.y, 30, [255, 255, 255], a);
    }
  }
}

export function overlay(ctx, t) {
  const a = win(t, I0 + 0.6, I1 + 0.4, 0.8, 0.9);
  if (a <= 0) return;
  const ia = a * win(t, I0, CUE.nobel[0] - 0.1, 0.1, 0.7);
  duo(ctx, '冰立方中微子天文台 · 南极', 'ICECUBE · SOUTH POLE', 140, 150, { alpha: ia, zhSize: 26, enSize: 14 });
  label(ctx, '1 立方公里冰 · 5,160 个光学传感器 · 深 1,450–2,450 米', 140, 230, { size: 15, font: F.zh, alpha: ia * 0.75, spacing: 2 });
  label(ctx, '1 km³ OF ICE · 5,160 OPTICAL SENSORS · 1,450–2,450 m DEEP', 140, 256, { size: 12, alpha: ia * 0.6, spacing: 2 });
  const ba = win(t, CUE.track + 1.4, CUE.nobel[0], 0.8, 0.7) * a;
  duo(ctx, '2017 · 追到 40 亿光年外的耀变体', 'TRACED TO A BLAZAR ~4 BILLION LIGHT-YEARS AWAY', 140, 760, { alpha: ba, zhSize: 22, enSize: 12, color: [170, 228, 255] });
  label(ctx, 'TXS 0506+056', 140, 818, { size: 14, alpha: ba * 0.7, spacing: 3 });
  label(ctx, '颜色 = 到达时间 · COLOUR = ARRIVAL TIME', 1780, 760, { size: 12, alpha: a * seg(t, CUE.track + 0.8, CUE.track + 1.6) * 0.6, align: 'right', font: F.zh, spacing: 1 });
  // the prize
  const n0 = CUE.nobel[0], na = a * win(t, n0, CUE.nobel[1] + 0.4, 0.8, 0.9);
  if (na <= 0) return;
  const k1 = seg(t, n0, n0 + 0.8), k2 = seg(t, n0 + 0.6, n0 + 1.4), k3 = seg(t, n0 + 1.2, n0 + 2.0);
  label(ctx, '2026', 140, 196, { size: 64, font: F.math, color: [255, 214, 140], alpha: na * k1, spacing: 4 });
  duo(ctx, '诺贝尔物理学奖', 'NOBEL PRIZE IN PHYSICS', 300, 168, { alpha: na * k1, zhSize: 30, enSize: 14, color: [255, 222, 160] });
  duo(ctx, '弗朗西斯·哈尔岑', 'FRANCIS HALZEN · UNIVERSITY OF WISCONSIN–MADISON', 140, 290, { alpha: na * k2, zhSize: 26, enSize: 13 });
  label(ctx, '“对冰立方中微子天文台的决定性贡献，', 140, 380, { size: 18, font: F.zh, weight: 600, color: [214, 206, 192], alpha: na * k3 * 0.9, spacing: 2 });
  label(ctx, '以及发现来自天体的高能中微子”', 158, 412, { size: 18, font: F.zh, weight: 600, color: [214, 206, 192], alpha: na * k3 * 0.9, spacing: 2 });
  label(ctx, '“FOR DECISIVE CONTRIBUTIONS TO THE ICECUBE NEUTRINO OBSERVATORY', 140, 448, { size: 12, alpha: na * k3 * 0.65, spacing: 2 });
  label(ctx, 'AND THE DISCOVERY OF HIGH-ENERGY NEUTRINOS OF ASTROPHYSICAL ORIGIN”', 140, 470, { size: 12, alpha: na * k3 * 0.65, spacing: 2 });
}
