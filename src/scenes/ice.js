// ice.js: Act V, today. IceCube: 86 strings of 60 optical modules in a cubic kilometre of Antarctic ice, 1,450–2,450 m
// down. A high-energy muon track crosses it; the modules light in time order (red early → blue late), as in IceCube's displays.
import { clamp, lerp, seg, win, rng, camera, sub, add, mul, dot, len, norm } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, label, duo } from '../text.js';
import { NU_E } from '../nu.js';

export const DOM_EVENTS = []; // { t, k } k = 0..1 in time order
const [I0, I1] = CUE.ice;
const A = [-0.95, 0.62, 0.45], B = [0.9, -0.62, -0.35], DIR = norm(sub(B, A)), TL = len(sub(B, A));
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
  const keep = hex.slice(5);
  for (const [q, r] of keep) STRINGS.push([0.125 * (q + r / 2) * 1.0, 0.125 * (r * Math.sqrt(3) / 2)]);
  const rr = rng(2017);
  for (const [x, z] of STRINGS) for (let k = 0; k < 60; k++) {
    const p = [x, 0.5 - k / 59, z], X = sub(p, A), s = dot(X, DIR), d = len(sub(X, mul(DIR, s)));
    const dom = { p, hit: null };
    if (s > -0.05 && s < TL + 0.05 && d < 0.16) {
      const q = Math.exp(-d / 0.055) * (0.6 + 0.6 * rr());
      if (q > 0.05) dom.hit = { t: CUE.track + (s / TL) * 1.1 + d * 2.2, q };
    }
    DOMS.push(dom);
  }
  const hits = DOMS.filter(d => d.hit).map(d => d.hit).sort((a, b) => a.t - b.t);
  const t0 = hits[0].t, t1 = hits[hits.length - 1].t;
  hits.forEach(h => { h.k = (h.t - t0) / (t1 - t0); });
  let last = -1;
  for (const h of hits) if (h.t - last > 0.035 && h.q > 0.25) { DOM_EVENTS.push({ t: h.t, k: h.k, q: h.q }); last = h.t; }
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
    if (d.hit) {
      const q = t - d.hit.t;
      if (q >= 0) {
        const k = Math.exp(-q / 2.6) * 0.85 + 0.15, c = rainbow(d.hit.k);
        g.glow(p.x, p.y, (4 + 22 * Math.sqrt(d.hit.q)) * (p.s / 520), c, a * k * (0.5 + 0.6 * d.hit.q));
      }
    }
  }
  // the muon track and, before it, the neutrino that made it
  const q = t - CUE.track;
  if (q > -0.8 && q < 0) {
    const s = (q + 0.8) / 0.8, P0 = add(A, mul(DIR, -2.2 * (1 - s))), P1 = add(A, mul(DIR, -2.2 * (1 - s) - 0.4));
    const p0 = cam.project(P0), p1 = cam.project(P1);
    if (p0 && p1) g.streak(p0.x, p0.y, Math.atan2(p0.y - p1.y, p0.x - p1.x), Math.hypot(p0.x - p1.x, p0.y - p1.y), 6, NU_E, a * 0.9);
  }
  if (q >= 0 && q < 3) {
    const head = add(A, mul(DIR, Math.min(TL, (q / 1.1) * TL))), ph = cam.project(head), pa = cam.project(A);
    if (ph && pa) g.glowLine([[pa.x, pa.y], [ph.x, ph.y]], [255, 255, 255], a * 0.6 * Math.exp(-q * 0.8), 1.6);
    if (ph && q < 1.2) g.glow(ph.x, ph.y, 30, [255, 255, 255], a);
  }
}

export function overlay(ctx, t) {
  const a = win(t, I0 + 0.6, I1 + 0.4, 0.8, 0.9);
  if (a <= 0) return;
  duo(ctx, '冰立方中微子天文台 · 南极', 'ICECUBE · SOUTH POLE', 140, 150, { alpha: a, zhSize: 26, enSize: 14 });
  label(ctx, '1 立方公里冰 · 5,160 个光学传感器 · 深 1,450–2,450 米', 140, 230, { size: 15, font: F.zh, alpha: a * 0.75, spacing: 2 });
  label(ctx, '1 km³ OF ICE · 5,160 OPTICAL SENSORS · 1,450–2,450 m DEEP', 140, 256, { size: 12, alpha: a * 0.6, spacing: 2 });
  const ba = win(t, CUE.track + 1.4, I1 + 0.4, 0.8, 0.9) * a;
  duo(ctx, '2017 · 追到 40 亿光年外的耀变体', 'TRACED TO A BLAZAR ~4 BILLION LIGHT-YEARS AWAY', 140, 760, { alpha: ba, zhSize: 22, enSize: 12, color: [170, 228, 255] });
  label(ctx, 'TXS 0506+056', 140, 818, { size: 14, alpha: ba * 0.7, spacing: 3 });
  label(ctx, '颜色 = 到达时间 · COLOUR = ARRIVAL TIME', 1780, 760, { size: 12, alpha: a * seg(t, CUE.track + 0.8, CUE.track + 1.6) * 0.6, align: 'right', font: F.zh, spacing: 1 });
}
