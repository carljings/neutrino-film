// sun.js: Act I. Fly upstream into the Sun; in the core four protons fuse and two neutrinos leave; then the cutaway:
// light random-walks for millennia while a neutrino crosses the Sun in 2.3 s and reaches Earth 8 min 20 s later.
import { TAU, clamp, lerp, seg, smooth, easeIn, easeOut, easeInOut, win, rng, hash, noise1, fbm2 } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, rich, zhen } from '../text.js';
import { NU_E, makeStream, alive } from '../nu.js';
import { W, H } from '../gfx.js';

export const FUSION_EVENTS = []; // { t, x, big }
export const WALK_EVENTS = []; // { t, r }: the photon's distance from the centre, 0..1, for a wandering melody
export const NU_EVENTS = []; // { t, kind }

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let GRAN, PLASMA, STARS = [], RADIAL, PROTONS = [], HELIUM = [], FOUNT = [], WALK = [];
const CC = [960, 450]; // where the hero fusion happens
const S0 = [620, 540], RS = 410, EARTH_X = 2670; // cutaway sun (world coordinates) and Earth

// Tileable granulation: bright cells, dark lanes (Voronoi F2 − F1)
function cellTexture(size, n, seed) {
  const r = rng(seed), pts = [], cs = size / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([(i + 0.15 + r() * 0.7) * cs, (j + 0.15 + r() * 0.7) * cs, r()]);
  const c = mk(size, size), g = c.getContext('2d'), img = g.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const ci = Math.floor(x / cs), cj = Math.floor(y / cs);
    let f1 = 1e9, f2 = 1e9, b = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + n) % n, jj = (cj + dj + n) % n, p = pts[jj * n + ii];
      const px = p[0] + (ci + di - ii) * cs, py = p[1] + (cj + dj - jj) * cs, dd = (x - px) ** 2 + (y - py) ** 2;
      if (dd < f1) { f2 = f1; f1 = dd; b = p[2]; } else if (dd < f2) f2 = dd;
    }
    const lane = clamp((Math.sqrt(f2) - Math.sqrt(f1)) / (cs * 0.32));
    const v = 0.58 + 0.32 * smooth(lane) + 0.1 * b, i = (y * size + x) * 4;
    d[i] = v * 255; d[i + 1] = v * 250; d[i + 2] = v * 240; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
function plasmaTexture(size, seed) {
  const c = mk(size, size), g = c.getContext('2d'), img = g.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = fbm2(x / 38, y / 38, 4, seed) * 0.5 + 0.5, i = (y * size + x) * 4, k = clamp((n - 0.35) * 1.8);
    d[i] = 255; d[i + 1] = 96 + 70 * k; d[i + 2] = 40 + 26 * k; d[i + 3] = 255 * k * k;
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function init() {
  GRAN = cellTexture(384, 30, 5);
  PLASMA = plasmaTexture(256, 9);
  const r = rng(301);
  for (let i = 0; i < 520; i++) STARS.push({ x: r() * W, y: r() * H, b: Math.pow(r(), 3), s: 0.5 + r() * 1.2 });
  RADIAL = makeStream(302, 16.0, 22.6, t => 26 + 70 * seg(t, 16.4, 22.0), { life: 1.4 });
  for (let i = 0; i < 230; i++) PROTONS.push({ x: r() * (W + 200) - 100, y: r() * (H + 200) - 100, r: 6 + Math.pow(r(), 2) * 12, s: r() * 50, k: r() });
  for (let i = 0; i < 34; i++) HELIUM.push({ x: r() * W, y: r() * H, s: r() * 50, rot: r() * TAU });
  // the fountain: fusions everywhere, each throwing out two neutrinos
  for (const e of makeStream(303, CUE.fountain[0], CUE.fountain[1] + 0.4, t => 2 + 16 * smooth(seg(t, CUE.fountain[0], CUE.fountain[0] + 2.2)))) {
    const th = e.h * TAU;
    FOUNT.push({ t: e.t, x: 100 + (e.u * 0.5 + 0.5) * (W - 200), y: 80 + e.z * (H - 160), th, th2: th + Math.PI + (e.v - 1.05) * 1.2, v: 1300 + 900 * e.b });
  }
  FUSION_EVENTS.push({ t: CUE.fuse, x: 0, big: true });
  for (const f of FOUNT) FUSION_EVENTS.push({ t: f.t, x: (f.x / W) * 2 - 1, big: false });
  NU_EVENTS.push({ t: CUE.launch, kind: 'pair' }, { t: CUE.escape, kind: 'escape' }, { t: CUE.surface, kind: 'surface' }, { t: CUE.arrive, kind: 'arrive' });
  // the photon's random walk: tiny steps, never getting far
  const rw = rng(304);
  let x = 0, y = 0;
  WALK.push([0, 0]);
  for (let i = 0; i < 5200; i++) { const a = rw() * TAU; x += Math.cos(a) * 2.3; y += Math.sin(a) * 2.3; WALK.push([x, y]); }
  let maxR = 1;
  for (const [px, py] of WALK) maxR = Math.max(maxR, Math.hypot(px, py));
  for (let t = CUE.walk + 0.3; t < CUE.escape - 0.3; t += 0.12) { const p = WALK[walkN(t)]; WALK_EVENTS.push({ t, r: Math.hypot(p[0], p[1]) / maxR }); }
}
const walkN = t => Math.min(WALK.length - 1, Math.floor(WALK.length * Math.pow(seg(t, CUE.walk, 42.8), 0.72)));

// ── the Sun seen from space ─────────────────────────────────────────────────────────────
function sunDisk(g, cx, cy, R, t, a) {
  const ctx = g.ctx;
  g.add();
  g.glow(cx, cy, R * 4.4, [255, 110, 40], 0.1 * a, 'halo');
  g.glow(cx, cy, R * 2.2, [255, 170, 90], 0.24 * a, 'halo');
  // prominences on the limb
  for (let k = 0; k < 6; k++) {
    const th = hash(k * 31 + 3) * TAU, w = 0.05 + 0.06 * hash(k * 7), h = 0.05 + 0.08 * hash(k * 5 + 1), pts = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, an = th + w * (2 * u - 1), rr = R * (1 + h * Math.sin(Math.PI * u) * (1 + 0.15 * Math.sin(t * 0.7 + k))); pts.push([cx + Math.cos(an) * rr, cy + Math.sin(an) * rr]); }
    g.glowLine(pts, [255, 96, 50], 0.45 * a, Math.max(1, R * 0.008));
  }
  g.normal(); ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  gr.addColorStop(0, '#fff7e0'); gr.addColorStop(0.5, '#ffd98a'); gr.addColorStop(0.85, '#f8a046'); gr.addColorStop(1, '#cf5a1e');
  ctx.fillStyle = gr;
  const x0 = Math.max(0, cx - R), x1 = Math.min(W, cx + R), y0 = Math.max(0, cy - R), y1 = Math.min(H, cy + R);
  if (x1 > x0 && y1 > y0) {
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.globalCompositeOperation = 'multiply';
    for (const [k, dx, dy, al] of [[1, 0, 0, 0.75], [1.41, 91, 37, 0.5]]) {
      const size = Math.max(8, GRAN.width * (R / 55 / 12.8) * k);
      const ox = cx + ((t * 4 + dx) % size), oy = cy + dy;
      ctx.globalAlpha = a * al;
      for (let j = Math.floor((y0 - oy) / size) - 1; j * size + oy < y1; j++) for (let i = Math.floor((x0 - ox) / size) - 1; i * size + ox < x1; i++) ctx.drawImage(GRAN, ox + i * size, oy + j * size, size + 0.5, size + 0.5);
    }
    ctx.globalAlpha = a;
    const lg = ctx.createRadialGradient(cx, cy, R * 0.25, cx, cy, R);
    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.75, '#f4dcc0'); lg.addColorStop(1, '#7a3a1c');
    ctx.fillStyle = lg; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  ctx.restore();
  g.add();
  g.glowArc(cx, cy, R, [255, 190, 120], 0.3 * a, Math.max(1, R * 0.012));
}

function approach(g, t) {
  const a = win(t, 16.2, 22.6, 0.8, 0.5);
  if (a <= 0) return;
  const u = seg(t, CUE.approach[0], CUE.approach[1]);
  const R = 40 * Math.pow(42, Math.pow(u, 1.6));
  const cx = lerp(560, 960, easeInOut(seg(t, 16.4, 19.6))), cy = lerp(290, 470, easeInOut(seg(t, 16.4, 19.6)));
  const zoom = 1 + 0.8 * u * u;
  for (const s of STARS) {
    const x = cx + (s.x - 960) * zoom, y = cy + (s.y - 540) * zoom;
    g.glow(x, y, s.s, [200, 215, 255], a * (0.15 + 0.6 * s.b));
  }
  sunDisk(g, cx, cy, R, t, a);
  // neutrinos pouring out of the Sun toward us
  for (const k of alive(RADIAL, t, 1.4)) {
    const age = t - k.t, th = k.h * TAU, r0 = R * (0.3 + 0.7 * Math.abs(k.u));
    const r = r0 * Math.exp(age * 3.2 * k.v) + age * 260;
    const len = Math.min(r - r0 * 0.9, 40 + r * 0.42);
    g.streak(cx + Math.cos(th) * r, cy + Math.sin(th) * r, th, len, 2 + 4 * k.b, NU_E, a * smooth(clamp(age / 0.15)) * (0.45 + 0.55 * k.b));
  }
  // white-out into the core
  const wo = win(t, 21.2, 22.8, 0.8, 0.8);
  if (wo > 0) g.glow(960, 470, 1900, [255, 236, 200], 1.4 * wo, 'halo');
}

// ── the core ────────────────────────────────────────────────────────────────────────────
const P4 = [0.5, 2.1, 3.5, 5.0]; // start angles of the four protons
function protonAt(k, t) {
  const u = seg(t, 22.4, CUE.fuse);
  const r = 330 * (1 - Math.pow(easeIn(u), 0.85)) + 6 * Math.sin(t * 3 + k);
  const th = P4[k] + 1.3 * easeIn(u) + 0.08 * Math.sin(t * 1.3 + k * 2);
  return [CC[0] + Math.cos(th) * r, CC[1] + Math.sin(th) * r * 0.86];
}
function ball(ctx, x, y, r, rgb, a) {
  const gr = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.35, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`);
  gr.addColorStop(1, `rgba(${rgb[0] * 0.35 | 0},${rgb[1] * 0.3 | 0},${rgb[2] * 0.35 | 0},${a})`);
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function helium(g, x, y, s, t, a, rot = 0) {
  const ctx = g.ctx, V = [[1, 1, 1, 1], [1, -1, -1, 0], [-1, 1, -1, 1], [-1, -1, 1, 0]];
  const ry = t * 0.9 + rot, rx = 0.5;
  const pts = V.map(([px, py, pz, p]) => {
    let X = px * Math.cos(ry) + pz * Math.sin(ry), Z = -px * Math.sin(ry) + pz * Math.cos(ry), Y = py;
    const Y2 = Y * Math.cos(rx) - Z * Math.sin(rx), Z2 = Y * Math.sin(rx) + Z * Math.cos(rx);
    return { x: x + X * s * 0.62, y: y + Y2 * s * 0.62, z: Z2, p };
  }).sort((p, q) => p.z - q.z);
  g.add(); g.glow(x, y, s * 4, [255, 220, 150], 0.35 * a, 'halo');
  g.normal();
  for (const p of pts) ball(ctx, p.x, p.y, s * (0.92 + 0.08 * p.z), p.p ? [255, 104, 70] : [160, 182, 228], a);
  g.add();
}
function core(g, t) {
  const a = win(t, 21.6, 32.6, 0.9, 1.0);
  if (a <= 0) return;
  const ctx = g.ctx;
  g.normal(); ctx.globalAlpha = a;
  const bg = ctx.createRadialGradient(CC[0], CC[1], 0, CC[0], CC[1], 1300);
  bg.addColorStop(0, '#8a3410'); bg.addColorStop(0.45, '#4a1607'); bg.addColorStop(1, '#170502');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  g.add();
  for (const [k, sp, al] of [[0, 9, 0.38], [1, -6, 0.26]]) {
    ctx.globalAlpha = a * al;
    const ox = -300 + sp * (t - 21.6) + k * 170, oy = -200 + k * 90 + 12 * Math.sin(t * 0.3 + k);
    ctx.drawImage(PLASMA, ox, oy, 2600, 1560);
  }
  const focus = 1 - 0.55 * win(t, 22.4, CUE.launch + 0.6, 0.8, 0.8);
  for (const p of PROTONS) {
    const x = p.x + 36 * noise1(t * 0.35 + p.s, 1) + 3 * noise1(t * 7 + p.s, 2), y = p.y + 36 * noise1(t * 0.35 + p.s, 3) + 3 * noise1(t * 7 + p.s, 4);
    g.glow(x, y, p.r * 1.6, [255, 110, 70], a * 0.42 * focus * (0.5 + 0.5 * p.k));
    g.glow(x, y, p.r * 0.45, [255, 232, 210], a * 0.5 * focus, 'core');
  }
  for (const h of HELIUM) g.glow(h.x + 20 * noise1(t * 0.3 + h.s, 5), h.y + 20 * noise1(t * 0.3 + h.s, 6), 16, [255, 214, 140], a * 0.4 * focus);
  // the hero fusion
  if (t < CUE.fuse) {
    for (let k = 0; k < 4; k++) {
      const p = protonAt(k, t), trail = [];
      for (let j = 0; j < 14; j++) trail.push(protonAt(k, t - j * 0.06));
      g.glowLine(trail, [255, 150, 110], a * 0.35, 2);
      g.glow(p[0], p[1], 30, [255, 120, 80], a * 0.9);
      g.glow(p[0], p[1], 9, [255, 240, 225], a, 'core');
      g.glowArc(p[0], p[1], 24, [255, 220, 200], a * 0.35 * win(t, 22.6, 25.8, 0.6, 0.6), 1.2);
    }
  } else {
    const k = t - CUE.fuse;
    g.glow(CC[0], CC[1], 420, [255, 238, 210], a * 1.5 * Math.exp(-k * 2.6), 'halo');
    g.glow(CC[0], CC[1], 140, [255, 255, 240], a * 1.2 * Math.exp(-k * 4));
    g.glowArc(CC[0], CC[1], 60 + 950 * k, [255, 220, 170], a * 0.6 * clamp(1 - k / 1.1), 3);
    // gamma rays: light and heat
    for (const th of [1.2, 3.3, 5.4]) {
      const d = 1500 * k, pts = [];
      for (let s = Math.max(0, d - 340); s <= d; s += 6) { const off = 9 * Math.sin(s / 11); pts.push([CC[0] + Math.cos(th) * s - Math.sin(th) * off, CC[1] + Math.sin(th) * s + Math.cos(th) * off]); }
      if (k < 1.4) g.glowLine(pts, [255, 214, 110], a * 0.8, 2);
    }
    // positrons
    for (const th of [2.2, 4.4]) { const d = 520 * k; if (k < 2) { g.glow(CC[0] + Math.cos(th) * d, CC[1] + Math.sin(th) * d, 14, [255, 150, 210], a * 0.9); } }
    helium(g, CC[0], CC[1], 15, t, a * smooth(clamp(k / 0.3)));
    // the two neutrinos, slow at first so we see them go
    if (t >= CUE.launch) {
      const q = t - CUE.launch, d = 34 * q + 1300 * Math.max(0, q - 0.7) ** 2;
      for (const th of [3.55, 0.42]) {
        const x = CC[0] + Math.cos(th) * (26 + d), y = CC[1] + Math.sin(th) * (26 + d);
        g.streak(x, y, th, Math.min(d + 10, 50 + d * 0.35), 9, NU_E, a);
        g.glow(x, y, 16, NU_E, a);
      }
    }
  }
  // the fountain
  for (const f of FOUNT) {
    const q = t - f.t;
    if (q < 0 || q > 1.6) continue;
    g.glow(f.x, f.y, 70, [255, 230, 190], a * 0.8 * Math.exp(-q * 5));
    for (const th of [f.th, f.th2]) {
      const d = f.v * q;
      g.streak(f.x + Math.cos(th) * d, f.y + Math.sin(th) * d, th, Math.min(d, 150), 5, NU_E, a * 0.85);
    }
  }
}

// ── the cutaway race ────────────────────────────────────────────────────────────────────
const panAt = t => 1500 * easeInOut(seg(t, 39.6, 42.6));
function nuX(t) { // world x of the escaping neutrino
  if (t < CUE.surface) return S0[0] + RS * seg(t, CUE.escape, CUE.surface);
  return S0[0] + RS + (EARTH_X - 26 - S0[0] - RS) * Math.pow(seg(t, CUE.surface, CUE.arrive), 1.35);
}
function race(g, t) {
  const a = win(t, 31.6, 43.6, 0.9, 0.9);
  if (a <= 0) return;
  const ctx = g.ctx, pan = panAt(t), zs = lerp(2.6, 1, easeInOut(seg(t, 31.6, 33.4)));
  const cx = S0[0] - pan, cy = S0[1], R = RS * zs;
  for (const s of STARS) g.glow(s.x - pan * 0.2, s.y, s.s, [200, 215, 255], a * (0.1 + 0.5 * s.b));
  g.glow(cx, cy, R * 3, [255, 110, 40], 0.08 * a, 'halo');
  g.glow(cx, cy, R * 1.7, [255, 150, 70], 0.1 * a, 'halo');
  g.normal(); ctx.save(); ctx.globalAlpha = a;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  gr.addColorStop(0, '#ffc870'); gr.addColorStop(0.1, '#f59a40'); gr.addColorStop(0.25, '#d8682a'); gr.addColorStop(0.27, '#c2541f');
  gr.addColorStop(0.68, '#8e3212'); gr.addColorStop(0.72, '#7a2a0e'); gr.addColorStop(1, '#4a1406');
  ctx.fillStyle = gr; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  // convection cells in the outer zone
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.arc(cx, cy, R * 0.71, 0, TAU, true); ctx.clip();
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a * 0.8;
  const size = GRAN.width * 0.55 * zs;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) ctx.drawImage(GRAN, cx + i * size - ((t * 6) % size), cy + j * size, size + 0.5, size + 0.5);
  ctx.restore();
  g.add();
  for (let i = 0; i < 6; i++) { const rr = R * (0.27 + 0.42 * ((i / 6 + t * 0.04) % 1)); g.glowArc(cx, cy, rr, [255, 220, 160], a * 0.06, 1.2); }
  g.glowArc(cx, cy, R * 0.25, [255, 236, 190], a * 0.22, 1);
  g.glowArc(cx, cy, R * 0.71, [255, 190, 130], a * 0.16, 1);
  g.glowArc(cx, cy, R, [255, 190, 120], a * 0.35, 2.5);
  // light's random walk
  const n = walkN(t);
  if (t > CUE.walk && n > 1) {
    ctx.globalAlpha = a * 0.85; ctx.strokeStyle = 'rgb(255,250,215)'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let i = 1; i <= n; i++) ctx.lineTo(cx + WALK[i][0] * zs, cy + WALK[i][1] * zs);
    ctx.stroke(); ctx.globalAlpha = 1;
    const h = WALK[n];
    g.glow(cx + h[0] * zs, cy + h[1] * zs, 20, [255, 236, 170], a);
  }
  // the neutrino
  if (t >= CUE.escape) {
    const x = nuX(t) - pan, d = nuX(t) - S0[0];
    g.line(S0[0] - pan, cy, x, cy, NU_E, a * 0.18, 1.2);
    g.streak(x, cy, 0, Math.min(d, t < CUE.surface ? 120 : 260), 9, NU_E, a);
    g.glow(x, cy, 18, NU_E, a);
  }
  // Earth
  const ex = EARTH_X - pan;
  if (ex < W + 60) {
    g.glow(ex, cy, 90, [90, 160, 255], a * 0.35, 'halo');
    g.normal(); ctx.globalAlpha = a;
    const eg = ctx.createRadialGradient(ex - 10, cy - 6, 2, ex, cy, 26);
    eg.addColorStop(0, '#9fd0ff'); eg.addColorStop(0.55, '#2c6fd0'); eg.addColorStop(1, '#0a2050');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, cy, 26, 0, TAU); ctx.fill();
    g.add();
  }
}

export function draw(g, t) {
  if (t < 22.8) approach(g, t);
  if (t > 21.6 && t < 32.6) core(g, t);
  if (t > 31.6) race(g, t);
}

export function overlay(ctx, t) {
  // core: the hero protons, the reaction, the Sun's output
  const pa = win(t, 22.8, 25.8, 0.5, 0.6);
  if (pa > 0) {
    for (let k = 0; k < 4; k++) { const p = protonAt(k, t); label(ctx, 'p', p[0] + 26, p[1] - 22, { size: 22, color: [255, 214, 196], alpha: pa, font: F.math }); }
    zhen(ctx, '氢核（质子）', 'HYDROGEN NUCLEI · PROTONS', 960, 150, { alpha: pa * 0.9, align: 'center' });
  }
  const ha = win(t, CUE.fuse + 0.3, 31.6, 0.4, 0.8);
  if (ha > 0) rich(ctx, [['4', 1], ['He', 0]], CC[0] + 34, CC[1] - 26, { size: 30, alpha: ha, color: [255, 226, 180] });
  const na = win(t, CUE.launch + 0.1, CUE.launch + 1.4, 0.2, 0.4);
  if (na > 0) {
    const q = t - CUE.launch, d = 34 * q + 1300 * Math.max(0, q - 0.7) ** 2;
    for (const th of [3.55, 0.42]) rich(ctx, [['ν', 0, NU_E], ['e', -1, NU_E]], CC[0] + Math.cos(th) * (26 + d) - 10, CC[1] + Math.sin(th) * (26 + d) - 26, { size: 34, alpha: na, italic: true });
  }
  const ea = win(t, 27.0, 31.4, 0.6, 0.6);
  if (ea > 0) {
    zhen(ctx, '净反应', 'NET REACTION', 960, 742, { alpha: ea * 0.75, align: 'center', zhSize: 17, enSize: 12 });
    rich(ctx, [['4 p  →  ', 0], ['4', 1], ['He  +  2 e', 0], ['+', 1], ['  +  2 ', 0], ['ν', 0, NU_E], ['e', -1, NU_E]], 960, 800, { size: 44, alpha: ea, align: 'center' });
  }
  const fa = win(t, 28.9, 31.9, 0.6, 0.6);
  if (fa > 0) {
    rich(ctx, [['≈ 2 × 10', 0], ['38', 1]], 960, 176, { size: 56, alpha: fa, align: 'center', color: [170, 228, 255] });
    zhen(ctx, '太阳每秒放出的中微子', 'NEUTRINOS LEAVING THE SUN EVERY SECOND', 960, 220, { alpha: fa * 0.9, align: 'center', zhSize: 20, enSize: 13 });
  }
  // the race
  const ra = win(t, 32.8, 43.4, 0.8, 0.6);
  if (ra <= 0) return;
  const pan = panAt(t), cx = S0[0] - pan, cy = S0[1];
  const za = ra * (1 - seg(t, 36.8, 37.6)), d = [Math.cos(-2.36), Math.sin(-2.36)];
  for (const [r, zh, en] of [[0.13, '核心', 'CORE'], [0.48, '辐射区', 'RADIATIVE ZONE'], [0.86, '对流区', 'CONVECTIVE ZONE']]) {
    const x = cx + d[0] * RS * r, y = cy + d[1] * RS * r;
    zhen(ctx, zh, en, x, y, { alpha: za * 0.8, align: 'center', zhSize: 16, enSize: 11 });
  }
  if (t > CUE.walk + 0.4) {
    const h = WALK[walkN(t)], wa = ra * (1 - seg(t, 39.4, 40.2));
    label(ctx, '光 LIGHT', cx + h[0] + 24, cy + h[1] - 18, { size: 16, color: [255, 230, 170], alpha: wa, font: F.zh, weight: 600, spacing: 2 });
    zhen(ctx, '光：约 1 万 – 17 万年才能逃出', 'LIGHT: ~10,000–170,000 YEARS TO GET OUT', cx, cy - RS - 40, { alpha: wa * win(t, 33.2, 99, 0.8, 0.1), align: 'center', zhSize: 20, enSize: 13, color: [255, 228, 180] });
  }
  if (t >= CUE.escape) {
    const x = nuX(t) - pan, q = t - CUE.escape;
    let txt;
    if (t < CUE.surface) txt = q.toFixed(1) + ' s';
    else { const s = 2.3 + (500 - 2.3) * Math.pow(seg(t, CUE.surface, CUE.arrive), 1.35); txt = `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`; }
    label(ctx, txt, x - 8, cy - 30, { size: 22, color: [170, 228, 255], alpha: ra, align: 'right', weight: 500 });
    if (t > CUE.surface) zhen(ctx, '2.3 秒冲出太阳', 'OUT OF THE SUN IN 2.3 s', S0[0] + RS - pan + 10, cy + 52, { alpha: ra * win(t, CUE.surface, 99, 0.3, 0.1), zhSize: 17, enSize: 12, color: [170, 228, 255] });
    if (t > CUE.arrive - 0.4) zhen(ctx, '地球', 'EARTH · 8 MIN 20 S', EARTH_X - pan, cy + 64, { alpha: ra * seg(t, CUE.arrive - 0.4, CUE.arrive + 0.2), align: 'center', zhSize: 18, enSize: 12 });
  }
}
