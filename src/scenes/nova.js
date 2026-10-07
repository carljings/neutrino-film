// nova.js: Act V. Supernova 1987A in the Large Magellanic Cloud: the core collapses, a shell of neutrinos leaves at once,
// the light follows hours later; on Earth three detectors record about two dozen neutrinos in thirteen seconds.
import { TAU, seg, smooth, easeInOut, win, rng, gauss } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, label, zhen, duo } from '../text.js';
import { NU_E } from '../nu.js';
import { W, H } from '../gfx.js';

export const NOVA_EVENTS = []; // detected neutrinos { t, det }
const [N0, N1] = CUE.nova;
const SN = [820, 470];
// arrival times in seconds after the first event (Kamiokande-II, IMB, Baksan), as published
const DETS = [
  ['神冈 II', 'KAMIOKANDE-II · JAPAN', [0, 0.107, 0.303, 0.324, 0.507, 0.686, 1.541, 1.728, 1.915, 9.219, 10.433, 12.439]],
  ['IMB', 'IMB · USA', [0, 0.412, 0.65, 1.141, 1.562, 2.684, 5.01, 5.582]],
  ['巴克山', 'BAKSAN · USSR', [0, 0.435, 1.71, 7.687, 9.099]],
];
const PANEL = { x0: 1260, x1: 1800, y: 560 };
const tOf = s => CUE.events[0] + (s / 12.5) * (CUE.events[1] - CUE.events[0] - 0.6);
let STARS = [], LMC = [], SHELL = [], PEARLS = [];

export function init() {
  const r = rng(1987);
  for (let i = 0; i < 1500; i++) STARS.push({ x: r() * W, y: r() * H, b: Math.pow(r(), 4), c: r() });
  const rot = -0.35;
  for (let i = 0; i < 5200; i++) {
    const u = gauss(r) * 360, v = gauss(r) * 120;
    LMC.push({ x: SN[0] - 80 + u * Math.cos(rot) - v * Math.sin(rot), y: SN[1] + 40 + u * Math.sin(rot) + v * Math.cos(rot), b: Math.pow(r(), 3), c: r() });
  }
  for (let i = 0; i < 1100; i++) SHELL.push({ th: r() * TAU, v: 0.6 + r() * 0.5, d: r() * 0.25, b: r() });
  for (let i = 0; i < 28; i++) PEARLS.push({ th: (i / 28) * TAU + r() * 0.1, b: 0.5 + r() * 0.5 });
  DETS.forEach(([, , ts], det) => ts.forEach(s => NOVA_EVENTS.push({ t: tOf(s), det })));
  NOVA_EVENTS.sort((a, b) => a.t - b.t);
}

const zoomAt = t => 1 + 0.18 * easeInOut(seg(t, N0, N1));
const P = (x, y, t) => { const z = zoomAt(t); return [SN[0] + (x - SN[0]) * z, SN[1] + (y - SN[1]) * z]; };

export function draw(g, t) {
  const a = win(t, N0, N1 + 0.4, 1.0, 0.9);
  if (a <= 0) return;
  for (const s of STARS) { const [x, y] = P(s.x, s.y, t); g.glow(x, y, 0.8 + s.b * 2, s.c < 0.3 ? [255, 210, 170] : [200, 215, 255], a * (0.15 + 0.7 * s.b)); }
  // the Large Magellanic Cloud and the Tarantula Nebula beside the star
  const [lx, ly] = P(SN[0] - 80, SN[1] + 40, t);
  g.glow(lx, ly, 620, [150, 160, 210], 0.12 * a, 'halo');
  for (const s of LMC) { const [x, y] = P(s.x, s.y, t); g.glow(x, y, 0.7 + s.b * 1.6, s.c < 0.25 ? [255, 214, 180] : [190, 205, 255], a * (0.12 + 0.5 * s.b)); }
  const [tx, ty] = P(SN[0] + 60, SN[1] - 50, t);
  g.glow(tx, ty, 170, [255, 90, 140], 0.22 * a, 'halo');
  g.glow(tx + 30, ty + 20, 90, [255, 140, 170], 0.18 * a, 'halo');
  const [sx, sy] = P(SN[0], SN[1], t);
  // the blue supergiant, its collapse, and the explosion's light
  const pre = t < CUE.collapse ? 1 : t < CUE.light ? 0.35 : 0;
  const L = t >= CUE.light ? Math.exp(-(t - CUE.light) * 0.8) * 1.6 + 0.7 : 0;
  const bright = pre + L;
  g.glow(sx, sy, 16 + 26 * L, [200, 225, 255], a * Math.min(1.4, bright));
  for (const [dx, dy] of [[1, 0], [0, 1]]) g.line(sx - dx * (40 + 260 * L), sy - dy * (40 + 260 * L), sx + dx * (40 + 260 * L), sy + dy * (40 + 260 * L), [220, 235, 255], a * 0.35 * Math.min(1, bright), 1.2);
  if (t >= CUE.light) {
    const q = t - CUE.light;
    g.glow(sx, sy, 700, [255, 240, 220], a * 0.9 * Math.exp(-q * 2.0), 'halo');
    g.glowArc(sx, sy, 40 + 700 * q, [255, 236, 200], a * 0.5 * Math.exp(-q * 1.2), 3);
  }
  // the neutrino shell, which leaves first
  if (t >= CUE.burst) {
    const q = t - CUE.burst;
    if (q < 2.0) {
      g.glow(sx, sy, 300, NU_E, a * 0.9 * Math.exp(-q * 4), 'halo');
      for (const s of SHELL) {
        const qq = q - s.d;
        if (qq < 0) continue;
        const r = qq * 2000 * s.v;
        g.streak(sx + Math.cos(s.th) * r, sy + Math.sin(s.th) * r, s.th, Math.min(r, 90 + r * 0.25), 3 + 3 * s.b, NU_E, a * (0.35 + 0.55 * s.b));
      }
    }
  }
  // the rings seen years later
  const ra = a * smooth(seg(t, 150.2, 152.6));
  if (ra > 0) {
    const tilt = 0.42;
    for (const p of PEARLS) g.glow(sx + Math.cos(p.th) * 48, sy + Math.sin(p.th) * 48 * tilt, 6, [255, 236, 210], ra * p.b);
    for (const [oy, rr] of [[-34, 92], [34, 92]]) g.glowArc(sx, sy + oy, rr, [255, 120, 160], ra * 0.12, 1.2);
    g.glowArc(sx, sy, 48, [255, 200, 180], ra * 0.15, 1.2);
  }
  // the arrival panel
  const pa = win(t, CUE.events[0] - 0.6, N1 + 0.4, 0.6, 0.8) * a;
  if (pa > 0) {
    const { x0, x1, y } = PANEL;
    DETS.forEach(([, , ts], d) => {
      const yy = y + d * 62;
      g.line(x0, yy, x1, yy, [200, 200, 215], pa * 0.3, 1);
      ts.forEach(s => {
        const te = tOf(s), q = t - te;
        if (q < 0) return;
        const x = x0 + (s / 13) * (x1 - x0);
        g.glow(x, yy, 30, NU_E, pa * 1.2 * Math.exp(-q * 3));
        g.glow(x, yy, 7, NU_E, pa);
      });
    });
  }
}

export function overlay(ctx, t) {
  const a = win(t, N0, N1 + 0.4, 1.0, 0.9);
  if (a <= 0) return;
  const [sx, sy] = P(SN[0], SN[1], t);
  const la = win(t, N0 + 0.6, 148.0, 0.8, 0.8) * a;
  zhen(ctx, 'SN 1987A', 'LARGE MAGELLANIC CLOUD · 168,000 LIGHT-YEARS', sx + 40, sy - 40, { alpha: la, zhSize: 22, enSize: 12 });
  label(ctx, '大麦哲伦云 · 16.8 万光年', sx + 40, sy - 10, { size: 15, font: F.zh, alpha: la * 0.75, spacing: 2 });
  const ea = win(t, CUE.burst + 0.3, 148.4, 0.5, 0.8) * a;
  duo(ctx, '爆炸 99% 的能量被中微子带走', '99% OF THE ENERGY LEAVES AS NEUTRINOS', 960, 150, { alpha: ea, align: 'center', zhSize: 24, enSize: 13, color: [170, 228, 255] });
  const pa = win(t, CUE.events[0] - 0.4, N1 + 0.4, 0.6, 0.8) * a;
  if (pa > 0) {
    const { x0, x1, y } = PANEL;
    duo(ctx, '地球上的探测器 · 1987-02-23', 'DETECTORS ON EARTH · 07:35 UT', x0, y - 86, { alpha: pa, zhSize: 20, enSize: 12 });
    DETS.forEach(([zh, en, ts], d) => {
      const yy = y + d * 62, n = ts.filter(s => t >= tOf(s)).length;
      label(ctx, zh, x0, yy - 14, { size: 15, font: F.zh, weight: 600, alpha: pa * 0.9, spacing: 2 });
      label(ctx, en, x0 + 90, yy - 14, { size: 11, alpha: pa * 0.6, spacing: 2 });
      label(ctx, String(n), x1 + 20, yy + 6, { size: 20, alpha: pa, weight: 500, color: [170, 228, 255] });
    });
    label(ctx, '0 s', x0, y + 3 * 62 - 20, { size: 12, alpha: pa * 0.6 });
    label(ctx, '13 s', x1, y + 3 * 62 - 20, { size: 12, alpha: pa * 0.6, align: 'right' });
    const lt = win(t, CUE.light, N1 + 0.4, 0.5, 0.8) * a;
    zhen(ctx, '光：约 3 小时后', 'LIGHT: ~3 HOURS LATER', x0, y + 3 * 62 + 24, { alpha: lt, zhSize: 18, enSize: 12, color: [255, 236, 200] });
  }
}
