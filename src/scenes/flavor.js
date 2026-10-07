// flavor.js: Act IV, the answer. One electron neutrino flies from the Sun to Earth and its flavour changes on the way
// (three-flavour vacuum oscillation with measured mixing angles). Then a stream reaches two detectors: one that sees only
// the electron type (about a third) and SNO, which sees all three (all of them).
import { TAU, clamp, lerp, seg, smooth, easeOut, win, hash } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, rich, zhen, duo } from '../text.js';
import { NU_E, NU_MU, NU_TAU, FLAVORS, flavorColor, oscP, SOLAR_LENGTH } from '../nu.js';

export const DETECT_EVENTS = []; // { t, det: 0 | 1, f, seen }
const [F0, F1] = CUE.flight, [S0, S1] = CUE.stream;
const XS = 230, XE = 1690, PY = 540, LEMAX = 1.25 * SOLAR_LENGTH;
const DET = [{ x: 1480, y: 300 }, { x: 1480, y: 650 }];
const SUN = [210, 545];
let RIBBON = [], STREAM = [];

const flightX = t => XS + (XE - XS) * (0.5 - 0.5 * Math.cos(Math.PI * seg(t, F0, F1)));
const probAtX = x => oscP(0, ((x - XS) / (XE - XS)) * LEMAX);
// for the score: flavour probabilities of the travelling neutrino at time t
export function flightP(t) { return probAtX(flightX(t)); }

export function init() {
  for (let x = XS; x <= XE; x += 3) RIBBON.push([x, probAtX(x)]);
  let n = [0, 0];
  for (let i = 0, t = S0 + 0.3; t < S1 - 2.6; i++, t += 0.115 + 0.04 * hash(i * 13)) {
    const det = i % 2, k = n[det]++;
    const perm = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [1, 0, 2], [2, 1, 0], [0, 2, 1]][Math.floor(hash(det * 1000 + Math.floor(k / 3)) * 6)];
    const f = perm[k % 3];
    const s = { t, det, f, dy: (hash(i * 7 + 3) - 0.5) * 40, arrive: t + 2.1, seen: det === 1 || f === 0 };
    STREAM.push(s);
    DETECT_EVENTS.push({ t: s.arrive, det, f, seen: s.seen });
  }
}

function lane(g, x0, x1, y, k, col, a) {
  for (const [x, p] of RIBBON) { if (x < x0) continue; if (x > x1) break; g.line(x, y, x + 3.2, y, col, a * (0.03 + 1.0 * Math.pow(p[k], 1.3)), 7); }
}

function bez(s, u) {
  const d = DET[s.det], p0 = SUN, p3 = [d.x - 150, d.y + s.dy * 0.4], c1 = [700, PY + s.dy], c2 = [1050, d.y + s.dy * 0.6];
  const v = 1 - u;
  return [v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p3[1]];
}

export function draw(g, t) {
  const a = win(t, 109.0, 132.6, 0.8, 0.9);
  if (a <= 0) return;
  // ── one neutrino, Sun to Earth
  const fa = a * win(t, 109.0, 120.4, 0.8, 0.9);
  if (fa > 0) {
    g.glow(XS - 40, PY, 160, [255, 160, 80], 0.5 * fa, 'halo'); g.glow(XS - 40, PY, 30, [255, 230, 180], fa);
    g.glow(XE + 40, PY, 120, [70, 140, 255], 0.4 * fa, 'halo'); g.glow(XE + 40, PY, 26, [120, 180, 255], fa);
    g.line(XS, PY, XE, PY, [200, 200, 220], fa * 0.12, 1);
    const x = flightX(t);
    if (t > F0 - 0.2) {
      lane(g, XS, x, PY - 44, 0, NU_E, fa);
      lane(g, XS, x, PY, 1, NU_MU, fa);
      lane(g, XS, x, PY + 44, 2, NU_TAU, fa);
      const p = probAtX(x), c = flavorColor(p);
      g.glow(x, PY, 90, c, 0.5 * fa, 'halo');
      g.glow(x, PY, 30, c, fa);
      g.glow(x, PY, 9, [255, 255, 255], fa, 'core');
    }
  }
  // ── a stream, two detectors
  const sa = a * win(t, S0 - 0.4, 132.6, 0.8, 0.9);
  if (sa > 0) {
    g.glow(SUN[0], SUN[1], 170, [255, 160, 80], 0.5 * sa, 'halo'); g.glow(SUN[0], SUN[1], 32, [255, 230, 180], sa);
    for (const [i, d] of DET.entries()) {
      const hi = i === 0 ? win(t, 120.0, 125.6, 0.6, 0.6) : win(t, 125.8, 132.6, 0.6, 0.6);
      const col = i === 0 ? NU_E : [235, 230, 255];
      const x0 = d.x - 150, x1 = d.x + 150, y0 = d.y - 70, y1 = d.y + 70;
      g.glowLine([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], col, sa * (0.35 + 0.45 * hi), 1.6);
    }
    for (const s of STREAM) {
      const q = t - s.t;
      if (q < 0) continue;
      const u = q / (s.arrive - s.t);
      if (u <= 1) {
        const w = smooth(clamp(u * 1.25)), osc = 0.5 + 0.5 * Math.cos(u * TAU * 1.5 + s.f);
        const p = [0, 0, 0]; p[0] += (1 - w) * osc + (1 - w) * (1 - osc) * 0.2; p[s.f] += w;
        const sum = p[0] + p[1] + p[2] + (1 - w) * (1 - osc) * 0.8, m = (1 - w) * (1 - osc) * 0.4;
        p[1] += m; p[2] += m;
        const c = flavorColor(p.map(v => v / (sum || 1)));
        const [x, y] = bez(s, u), [xb, yb] = bez(s, Math.max(0, u - 0.05));
        g.streak(x, y, Math.atan2(y - yb, x - xb), Math.hypot(x - xb, y - yb) + 20, 6, c, sa * 0.9);
        g.glow(x, y, 10, c, sa * 0.8);
      } else {
        const d = DET[s.det], k = q - (s.arrive - s.t), ex = d.x - 150 + 300 * clamp(k / 0.5);
        if (s.seen) {
          g.glow(d.x - 150 + 40 + hash(s.t * 99) * 220, d.y + s.dy * 1.2, 40, FLAVORS[s.f], sa * Math.exp(-k * 2.5));
        } else if (k < 1.2) {
          g.streak(ex + 200 * k, d.y + s.dy, 0, 120, 4, FLAVORS[s.f], sa * 0.35 * (1 - k / 1.2));
        }
      }
    }
  }
}

export function overlay(ctx, t) {
  const a = win(t, 109.0, 132.6, 0.8, 0.9);
  if (a <= 0) return;
  const fa = a * win(t, 109.4, 120.4, 0.8, 0.9);
  if (fa > 0) {
    zhen(ctx, '太阳', 'SUN', XS - 40, PY + 90, { alpha: fa, align: 'center', zhSize: 20, enSize: 12 });
    zhen(ctx, '地球', 'EARTH', XE + 40, PY + 90, { alpha: fa, align: 'center', zhSize: 20, enSize: 12 });
    const p = probAtX(flightX(t));
    const rows = [['e', '电子型', 'ELECTRON', NU_E], ['μ', 'μ 子型', 'MUON', NU_MU], ['τ', 'τ 子型', 'TAU', NU_TAU]];
    rows.forEach(([sym, zh, en, col], i) => {
      const y = 180 + i * 62, x = 560;
      rich(ctx, [['ν', 0, col], [sym, -1, col]], x, y, { size: 42, alpha: fa, italic: true });
      zhen(ctx, zh, en, x + 72, y - 6, { alpha: fa * 0.9, zhSize: 22, enSize: 12 });
      ctx.globalAlpha = fa * 0.25; ctx.fillStyle = 'rgb(120,120,140)'; ctx.fillRect(x + 380, y - 20, 420, 12);
      ctx.globalAlpha = fa; ctx.fillStyle = `rgb(${col.join(',')})`; ctx.shadowColor = `rgb(${col.join(',')})`; ctx.shadowBlur = 16;
      ctx.fillRect(x + 380, y - 20, 420 * p[i], 12); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    });
    rows.forEach(([sym, , , col], i) => rich(ctx, [['ν', 0, col], [sym, -1, col]], XS + 70, PY - 44 + i * 44 - 12, { size: 22, alpha: fa * 0.8 * seg(t, F0, F0 + 1), italic: true, align: 'right' }));
  }
  const sa = a * win(t, S0 - 0.2, 132.6, 0.8, 0.9);
  if (sa <= 0) return;
  zhen(ctx, '太阳', 'SUN', SUN[0], SUN[1] + 92, { alpha: sa, align: 'center', zhSize: 20, enSize: 12 });
  const cnt = [[0, 0], [0, 0]], mixB = [0, 0, 0];
  for (const s of STREAM) if (t >= s.arrive) { cnt[s.det][1]++; if (s.seen) { cnt[s.det][0]++; if (s.det === 1) mixB[s.f]++; } }
  const [dA, dB] = DET;
  duo(ctx, '早期探测器：只认电子型', 'EARLY DETECTORS · SEE ONLY νe', dA.x, dA.y - 100, { alpha: sa, align: 'center', zhSize: 20, enSize: 12, color: [170, 228, 255] });
  duo(ctx, 'SNO（加拿大）：三种都认', 'SNO · CANADA · SEES ALL THREE', dB.x, dB.y - 100, { alpha: sa, align: 'center', zhSize: 20, enSize: 12, color: [236, 232, 255] });
  for (const [i, d] of DET.entries()) {
    const [seen, all] = cnt[i], y = d.y + 96, x0 = d.x - 150;
    ctx.globalAlpha = sa * 0.25; ctx.fillStyle = 'rgb(120,120,140)'; ctx.fillRect(x0, y, 300, 10); ctx.globalAlpha = sa;
    if (all > 0) {
      if (i === 0) { ctx.fillStyle = `rgb(${NU_E.join(',')})`; ctx.fillRect(x0, y, 300 * seen / all, 10); }
      else { let xx = x0; for (let f = 0; f < 3; f++) { const w = 300 * mixB[f] / all; ctx.fillStyle = `rgb(${FLAVORS[f].join(',')})`; ctx.fillRect(xx, y, w, 10); xx += w; } }
      label(ctx, `${seen} / ${all}`, d.x + 166, y + 11, { size: 18, alpha: sa, weight: 500, color: C.warm });
    }
    ctx.globalAlpha = 1;
  }
  const ra = sa * seg(t, 124.0, 125.0);
  label(ctx, '≈ 1/3', dA.x, dA.y + 150, { size: 26, alpha: ra, align: 'center', color: [170, 228, 255], weight: 500 });
  const rb = sa * seg(t, 127.6, 128.6);
  zhen(ctx, '= 预言 ✓', 'MATCHES THE PREDICTION', dB.x, dB.y + 150, { alpha: rb, align: 'center', zhSize: 22, enSize: 12, color: [236, 232, 255] });
}
