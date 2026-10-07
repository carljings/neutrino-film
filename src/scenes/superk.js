// superk.js: Act III, second shot. Down a kilometre of rock (cosmic rays stop, neutrinos do not) into Super-Kamiokande:
// a tank of water walled with ~11,000 photomultipliers. Two neutrinos interact; their Cherenkov cones light rings of tubes.
import { TAU, clamp, lerp, seg, smooth, easeIn, easeOut, easeInOut, win, rng, hash, noise1, camera, norm, sub, add, mul, dot, len } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, zhen } from '../text.js';
import { NU_E, makeStream, alive, randDir } from '../nu.js';
import { W, H } from '../gfx.js';

export const HIT_EVENTS = []; // { t, x (pan -1..1), q, ev }
const RC = 16.9, HC = 18.1, PR = 0.254, CH = [90, 170, 255];
const THETA_C = Math.acos(1 / 1.33);
let PMTS = [], SPR, MUONS = [], NUS = [];
const [D0, D1] = CUE.descent, [K0, K1] = CUE.tank;
const EVENTS = [
  { t: CUE.event1, V: [-2.5, -3.5, -7], D: norm([0.16, -0.06, -1]), L: 3.4, from: norm([0.55, -0.08, -0.83]), fuzz: 0 },
  { t: CUE.event2, V: [4.5, 3.5, -9.5], D: norm([0.12, 0.3, -1]), L: 1.2, from: norm([-0.4, 0.25, -0.88]), fuzz: 1 },
];

function pmtSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d');
  const rim = g.createRadialGradient(48, 48, 30, 48, 48, 48);
  rim.addColorStop(0, 'rgba(255,226,150,1)'); rim.addColorStop(0.6, 'rgba(226,168,74,1)'); rim.addColorStop(1, 'rgba(80,50,14,0)');
  g.fillStyle = rim; g.beginPath(); g.arc(48, 48, 48, 0, TAU); g.fill();
  const face = g.createRadialGradient(40, 38, 4, 48, 48, 38);
  face.addColorStop(0, 'rgba(255,246,214,1)'); face.addColorStop(0.2, 'rgba(214,156,70,1)'); face.addColorStop(0.7, 'rgba(96,62,22,1)'); face.addColorStop(1, 'rgba(160,112,46,1)');
  g.fillStyle = face; g.beginPath(); g.arc(48, 48, 38, 0, TAU); g.fill();
  return c;
}

export function init() {
  SPR = pmtSprite();
  const nc = 150, sp = (TAU * RC) / nc;
  for (let j = 0; ; j++) { const y = -HC + 0.5 + j * sp; if (y > HC - 0.4) break; for (let i = 0; i < nc; i++) { const a = (i + (j % 2) * 0.5) / nc * TAU; PMTS.push({ p: [RC * Math.cos(a), y, RC * Math.sin(a)], n: [-Math.cos(a), 0, -Math.sin(a)] }); } }
  for (const s of [-1, 1]) for (let z = -RC; z <= RC; z += sp) for (let x = -RC; x <= RC; x += sp) if (x * x + z * z < (RC - 0.6) ** 2) PMTS.push({ p: [x, s * HC, z], n: [0, -s, 0] });
  PMTS.forEach(p => { p.hits = []; });
  // Cherenkov rings: a tube is hit if some point on the track sees it at the Cherenkov angle
  EVENTS.forEach((ev, e) => {
    const r = rng(600 + e);
    for (const pm of PMTS) {
      const P = pm.p, end = add(ev.V, mul(ev.D, ev.L));
      const ang = X => Math.acos(clamp(dot(norm(sub(P, X)), ev.D), -1, 1));
      const a0 = ang(ev.V), a1 = ang(end);
      let hit = false, s = 0;
      if (a0 <= THETA_C && THETA_C <= a1) {
        let lo = 0, hi = ev.L;
        for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (ang(add(ev.V, mul(ev.D, m))) < THETA_C) lo = m; else hi = m; }
        s = lo; hit = true;
      }
      if (ev.fuzz && !hit) { const da = Math.abs(a0 - THETA_C); if (da < 0.22 && r() < 0.55 * (1 - da / 0.22)) { hit = true; s = 0; } }
      if (!hit) continue;
      const X = add(ev.V, mul(ev.D, s)), d = len(sub(P, X));
      if (dot(sub(X, P), pm.n) <= 0) continue;
      const q = clamp((0.35 + r() * 0.9) * (9 / (d + 3)) * (ev.fuzz ? 0.8 : 1.1));
      if (r() > 0.25 + q) continue;
      const th = ev.t + 0.3 + (s / 3 + d / 2.25) * 0.045;
      pm.hits.push({ t: th, q, e });
    }
  });
  // dark noise: a few stray tubes
  const rn = rng(77);
  for (let i = 0; i < 160; i++) { const pm = PMTS[Math.floor(rn() * PMTS.length)]; pm.hits.push({ t: K0 + 2 + rn() * (K1 - K0 - 2), q: 0.15 + rn() * 0.2, e: -1 }); }
  // hits to sonify (one per ring sector, in time order)
  const all = [];
  PMTS.forEach(pm => pm.hits.forEach(h => { if (h.e >= 0) all.push({ ...h, x: pm.p[0] / RC }); }));
  all.sort((a, b) => a.t - b.t);
  let last = -1;
  for (const h of all) if (h.t - last > 0.022) { HIT_EVENTS.push({ t: h.t, x: h.x, q: h.q, ev: h.e }); last = h.t; }
  // the descent: cosmic-ray muons that die in the rock; neutrinos that do not
  const r = rng(91);
  for (let i = 0; i < 140; i++) MUONS.push({ t: D0 - 0.5 + r() * (D1 - D0), x: r() * 1600 - 800, ang: (r() - 0.5) * 0.5, stop: -Math.log(1 - r() * 0.999) * 170 });
  for (let i = 0; i < 70; i++) { const th = r() * TAU; NUS.push({ t: D0 - 0.6 + r() * (D1 - D0 + 0.4), x: r() * 1600 - 800, y: r() * 1200, th }); }
}

// ── the descent ─────────────────────────────────────────────────────────────────────────
const depthAt = t => 1000 * easeInOut(seg(t, D0 + 0.3, 85.0));
const zoomAt = t => 0.75 * Math.pow(40, easeIn(seg(t, 84.2, 86.0)));
function descent(g, t) {
  const a = win(t, D0 - 0.2, D1 + 0.2, 0.6, 0.7);
  if (a <= 0) return;
  const ctx = g.ctx, c = 300 + depthAt(t) * 0.76, p = zoomAt(t);
  const Y = D => 540 + (D - c) * p, X = x => 960 + x * p;
  g.normal(); ctx.globalAlpha = a;
  // sky and the mountain (Mt Ikeno) above
  const sy = Y(0);
  if (sy > -400) {
    const sk = ctx.createLinearGradient(0, sy - 500, 0, sy); sk.addColorStop(0, '#02040c'); sk.addColorStop(1, '#0b1428');
    ctx.fillStyle = sk; ctx.fillRect(0, 0, W, Math.max(0, sy + 260));
  }
  // rock strata
  for (let k = -4; k < 30; k++) {
    const top = k * 55, shade = 0.55 + 0.45 * hash(k + 40);
    const y0 = Y(top - 30), y1 = Y(top + 85);
    if (y1 < 0 || y0 > H) continue;
    ctx.fillStyle = `rgb(${(26 + 18 * shade) | 0},${(22 + 14 * shade) | 0},${(20 + 12 * shade) | 0})`;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const xw = -1400 + i * (2800 / 48), mount = k <= 0 ? -260 * Math.exp(-((xw / 700) ** 2)) : 0;
      ctx.lineTo(X(xw), Y(top + mount + 18 * noise1(xw / 160, k)));
    }
    ctx.lineTo(X(1400), H + 10); ctx.lineTo(X(-1400), H + 10); ctx.closePath(); ctx.fill();
  }
  // the tank, waiting at the bottom
  const tx = X(0), ty0 = Y(1000), ty1 = Y(1041), tw = 17 * p;
  ctx.fillStyle = '#05070b'; ctx.fillRect(tx - tw, ty0, tw * 2, ty1 - ty0);
  g.add();
  g.glow(tx, (ty0 + ty1) / 2, Math.max(30, tw * 2.2), [255, 190, 100], 0.22 * a, 'halo');
  g.glowLine([[tx - tw, ty0], [tx + tw, ty0], [tx + tw, ty1], [tx - tw, ty1], [tx - tw, ty0]], [255, 200, 120], 0.6 * a, 1.6);
  // cosmic rays: stopped by the rock
  for (const m of MUONS) {
    const q = t - m.t;
    if (q < 0) continue;
    const dist = Math.min(q * 900, m.stop), x = m.x + Math.sin(m.ang) * dist, D = -120 + Math.cos(m.ang) * dist;
    const dead = q * 900 > m.stop, fadeK = dead ? Math.exp(-(q - m.stop / 900) * 3) : 1;
    if (fadeK < 0.02) continue;
    g.streak(X(x), Y(D), Math.PI / 2 - m.ang, Math.min(dist, 120) * p, 3, [235, 235, 245], a * 0.7 * fadeK);
    if (dead) g.glow(X(x), Y(D), 10, [255, 240, 220], a * fadeK * 0.8);
  }
  // neutrinos: straight through everything
  for (const n of NUS) {
    const q = t - n.t;
    if (q < 0 || q > 1.2) continue;
    const x = n.x + Math.cos(n.th) * (q * 1400 - 700), D = c - 540 / p + n.y / p + Math.sin(n.th) * (q * 1400 - 700) / p;
    g.streak(X(x), Y(D), n.th, 220, 4, NU_E, a * 0.8);
  }
}

// ── inside the tank ─────────────────────────────────────────────────────────────────────
const camAt = t => {
  const k = easeInOut(seg(t, K0, K1));
  return camera([lerp(2.0, -1.0, k), lerp(5.5, -0.5, k), lerp(14.2, 11.5, k)], [lerp(-0.5, 0.5, k), lerp(-2.5, -2, k), -RC], { fov: 72 });
};
function tank(g, t) {
  const a = win(t, K0, K1 + 0.4, 0.8, 0.8);
  if (a <= 0) return;
  const ctx = g.ctx, cam = camAt(t);
  g.normal(); ctx.globalAlpha = a;
  const bg = ctx.createRadialGradient(960, 520, 50, 960, 520, 1200);
  bg.addColorStop(0, '#0a1622'); bg.addColorStop(1, '#020509');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const vis = [];
  for (const pm of PMTS) {
    const pr = cam.project(pm.p);
    if (!pr || pr.x < -60 || pr.x > W + 60 || pr.y < -60 || pr.y > H + 60) continue;
    const V = norm(sub(cam.pos, pm.p)), cs = dot(V, pm.n);
    if (cs <= 0.02) continue;
    vis.push({ pm, pr, cs });
  }
  vis.sort((p, q) => q.pr.z - p.pr.z);
  for (const { pm, pr, cs } of vis) {
    const r = PR * pr.s, fog = Math.exp(-pr.z / 34);
    const tip = cam.project(add(pm.p, mul(pm.n, 0.5)));
    const ang = tip ? Math.atan2(tip.y - pr.y, tip.x - pr.x) : 0, ca = Math.cos(ang), sa = Math.sin(ang);
    const kx = r * Math.max(0.12, cs), ky = r;
    ctx.globalAlpha = a * clamp(0.3 + 0.7 * fog);
    ctx.setTransform(ca * kx, sa * kx, -sa * ky, ca * ky, pr.x, pr.y);
    ctx.drawImage(SPR, -1, -1, 2, 2);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // a dim haze of water between us and the far wall
  ctx.globalAlpha = a * 0.35;
  const hz = ctx.createLinearGradient(0, 0, 0, H); hz.addColorStop(0, 'rgba(10,30,50,0.6)'); hz.addColorStop(0.5, 'rgba(10,30,50,0.1)'); hz.addColorStop(1, 'rgba(10,30,50,0.6)');
  ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);
  g.add();
  // warm work-light sheen on the gold tubes
  g.glow(960, 470, 900, [255, 180, 90], 0.05 * a, 'halo');
  for (let i = 0; i < vis.length; i += 2) { const { pr } = vis[i]; if (pr.z < 30) g.glow(pr.x - PR * pr.s * 0.25, pr.y - PR * pr.s * 0.3, PR * pr.s * 0.35, [255, 236, 200], a * 0.35 * Math.exp(-pr.z / 18), 'core'); }
  // the events
  for (const ev of EVENTS) {
    const q = t - ev.t;
    if (q < -0.9 || q > 6) continue;
    const pv = cam.project(ev.V);
    if (q < 0) { // the incoming neutrino, faint: it is invisible in reality
      const s0 = (q + 0.9) / 0.9, A = add(ev.V, mul(ev.from, -26 * (1 - s0))), B = add(ev.V, mul(ev.from, -26 * (1 - s0) - 5));
      const pa = cam.project(A), pb = cam.project(B);
      if (pa && pb) g.streak(pa.x, pa.y, Math.atan2(pa.y - pb.y, pa.x - pb.x), Math.hypot(pa.x - pb.x, pa.y - pb.y), 6, NU_E, a * 0.8);
      continue;
    }
    if (pv) g.glow(pv.x, pv.y, 60, [210, 235, 255], a * 1.3 * Math.exp(-q * 5));
    // the charged particle and its cone of light
    const tl = Math.min(1, q / 0.35), end = add(ev.V, mul(ev.D, ev.L * tl)), pe = cam.project(end);
    if (pv && pe && q < 1.4) {
      g.glowLine([[pv.x, pv.y], [pe.x, pe.y]], [235, 245, 255], a * clamp(1.4 - q), 2.5);
      const coneA = a * 0.22 * win(q, 0.05, 1.3, 0.2, 0.6);
      for (let k = 0; k < 28; k++) {
        const ph = (k / 28) * TAU, s = ev.L * tl * (0.2 + 0.8 * hash(k + 17)), X0 = add(ev.V, mul(ev.D, s));
        const u = norm(Math.abs(ev.D[1]) < 0.9 ? [ -ev.D[2], 0, ev.D[0]] : [1, 0, 0]), v = [ev.D[1] * u[2] - ev.D[2] * u[1], ev.D[2] * u[0] - ev.D[0] * u[2], ev.D[0] * u[1] - ev.D[1] * u[0]];
        const dir = add(mul(ev.D, Math.cos(THETA_C)), mul(add(mul(u, Math.cos(ph)), mul(v, Math.sin(ph))), Math.sin(THETA_C)));
        const p0 = cam.project(X0), p1 = cam.project(add(X0, mul(dir, 2 + 10 * clamp(q / 0.5))));
        if (p0 && p1) g.line(p0.x, p0.y, p1.x, p1.y, CH, coneA, 1.2);
      }
    }
  }
  // lit tubes
  for (const { pm, pr } of vis) {
    for (const h of pm.hits) {
      const q = t - h.t;
      if (q < 0 || q > 5) continue;
      const k = h.q * (Math.exp(-q / 1.8) + 0.8 * Math.exp(-q * 9));
      const r = PR * pr.s;
      g.glow(pr.x, pr.y, r * (2.2 + 2.5 * h.q), [60, 140, 255], a * k * 0.8);
      g.glow(pr.x, pr.y, r * 0.8, [150, 205, 255], a * k * 0.5, 'core');
    }
  }
}

export function draw(g, t) {
  if (t < D1 + 0.3) descent(g, t);
  if (t > K0) tank(g, t);
}

export function overlay(ctx, t) {
  const da = win(t, D0 + 0.4, D1 - 0.6, 0.6, 0.5);
  if (da > 0) {
    const d = depthAt(t);
    label(ctx, `−${Math.round(d).toLocaleString('en-US')} m`, 1780, 520, { size: 34, color: C.warm, alpha: da, align: 'right', weight: 500, spacing: 2 });
    zhen(ctx, '深度', 'DEPTH', 1780, 560, { alpha: da * 0.7, align: 'right', zhSize: 16, enSize: 12 });
    const ma = da * win(t, 81.6, 84.6, 0.6, 0.6);
    zhen(ctx, '宇宙射线被岩层挡住', 'COSMIC RAYS STOPPED BY ROCK', 140, 300, { alpha: ma, zhSize: 20, enSize: 13, color: [235, 235, 245] });
    zhen(ctx, '中微子畅通无阻', 'NEUTRINOS PASS STRAIGHT THROUGH', 140, 340, { alpha: ma, zhSize: 20, enSize: 13, color: [170, 228, 255] });
  }
  const ka = win(t, K0 + 0.8, K1, 0.8, 0.8);
  if (ka <= 0) return;
  zhen(ctx, '超级神冈', 'SUPER-KAMIOKANDE · GIFU, JAPAN', 140, 160, { alpha: ka * 0.95, zhSize: 26, enSize: 14 });
  const sa = ka * win(t, 86.6, 99.6, 0.8, 0.8);
  label(ctx, '50,000 吨超纯水 · TONNES OF ULTRA-PURE WATER', 140, 200, { size: 14, alpha: sa * 0.75, spacing: 2, font: F.zh });
  label(ctx, '11,146 只光电倍增管 · PHOTOMULTIPLIER TUBES', 140, 226, { size: 14, alpha: sa * 0.75, spacing: 2, font: F.zh });
  const ca = ka * win(t, CUE.event1 + 0.6, CUE.event1 + 4.6, 0.6, 0.8);
  if (ca > 0) {
    const cam = camAt(t), ev = EVENTS[0], p = cam.project(add(ev.V, mul(ev.D, 9)));
    if (p) zhen(ctx, '切伦科夫光环', 'CHERENKOV RING', p.x, p.y - 190, { alpha: ca, align: 'center', zhSize: 20, enSize: 13, color: [170, 210, 255] });
  }
}
