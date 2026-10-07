// mass.js: Act IV, the consequence. Changing flavour means mass, and the mass is tiny: a logarithmic ladder from the top
// quark down to the neutrino's upper limit (KATRIN, 2025), a million times below the electron.
import { lerp, seg, easeOut, easeInOut, win, rng } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, zhen, duo } from '../text.js';
import { NU_E } from '../nu.js';

export const MASS_EVENTS = []; // { t, i } particles appearing (0 heaviest … 3 neutrino)
const [A0, A1] = CUE.mass;
const AXX = 1240, TOPY = 130, BOTY = 820;
const yOf = L => TOPY + (12 - L) * (BOTY - TOPY) / 13;
const P = [
  { L: Math.log10(1.73e11), zh: '顶夸克', en: 'TOP QUARK', v: '173 GeV', col: [255, 200, 110], r: 34, t: 132.5 },
  { L: Math.log10(9.38e8), zh: '质子', en: 'PROTON', v: '938 MeV', col: [255, 130, 100], r: 26, t: 133.1 },
  { L: Math.log10(5.11e5), zh: '电子', en: 'ELECTRON', v: '0.511 MeV', col: [130, 170, 255], r: 18, t: 133.7 },
  { L: Math.log10(0.45), zh: '中微子', en: 'NEUTRINO', v: '< 0.45 eV', col: NU_E, r: 9, t: 135.9 },
];
const DUST = [];

export function init() {
  P.forEach((p, i) => MASS_EVENTS.push({ t: p.t, i }));
  const r = rng(131);
  for (let i = 0; i < 260; i++) DUST.push({ x: r() * 1920, y: r() * 1080, s: r(), ph: r() * 6 });
}
// the neutrino falls from the electron's height to its own
const nuY = t => lerp(yOf(P[2].L), yOf(P[3].L), easeInOut(seg(t, P[3].t - 0.2, P[3].t + 1.0)));

export function draw(g, t) {
  const a = win(t, A0, A1 + 0.4, 0.8, 0.9);
  if (a <= 0) return;
  for (const d of DUST) g.glow(d.x + 10 * Math.sin(t * 0.2 + d.ph), d.y - (t - A0) * 6 * d.s, 1 + d.s, [170, 190, 230], a * 0.25 * d.s);
  const ax = easeOut(seg(t, A0 + 0.2, A0 + 1.1));
  g.line(AXX, TOPY - 20, AXX, lerp(TOPY - 20, BOTY + 20, ax), [210, 205, 195], a * 0.6, 1.4);
  for (let L = -1; L <= 12; L++) { const y = yOf(L); if (y < lerp(TOPY - 20, BOTY + 20, ax)) g.line(AXX - (L % 3 ? 6 : 12), y, AXX + (L % 3 ? 6 : 12), y, [210, 205, 195], a * (L % 3 ? 0.35 : 0.7), 1.2); }
  P.forEach((p, i) => {
    const k = easeOut(seg(t, p.t, p.t + 0.6));
    if (k <= 0) return;
    const y = i === 3 ? nuY(t) : yOf(p.L), x = AXX - 120;
    if (i === 3) { g.line(x, yOf(P[2].L), x, y, NU_E, a * 0.35, 1.5); }
    g.glow(x, y, p.r * 4, p.col, a * k * 0.3, 'halo');
    g.glow(x, y, p.r, p.col, a * k);
    g.glow(x, y, p.r * 0.3, [255, 255, 255], a * k * 0.8, 'core');
    g.line(x + p.r + 6, y, AXX - 4, y, p.col, a * k * 0.35, 1);
  });
  // the gap
  const ga = win(t, 136.6, A1 + 0.4, 0.6, 0.8) * a;
  if (ga > 0) {
    const y0 = yOf(P[2].L), y1 = yOf(P[3].L), bx = AXX + 150;
    g.glowLine([[bx - 14, y0], [bx, y0], [bx, y1], [bx - 14, y1]], NU_E, ga * 0.8, 1.6);
  }
}

export function overlay(ctx, t) {
  const a = win(t, A0, A1 + 0.4, 0.8, 0.9);
  if (a <= 0) return;
  const ax = easeOut(seg(t, A0 + 0.2, A0 + 1.1));
  for (const [L, s] of [[12, '1 TeV'], [9, '1 GeV'], [6, '1 MeV'], [3, '1 keV'], [0, '1 eV']]) label(ctx, s, AXX + 24, yOf(L) + 6, { size: 16, alpha: a * ax * 0.7, spacing: 1 });
  label(ctx, '质量 MASS', AXX, TOPY - 44, { size: 15, alpha: a * ax * 0.7, align: 'center', spacing: 3, font: F.zh });
  P.forEach((p, i) => {
    const k = easeOut(seg(t, p.t + 0.1, p.t + 0.7));
    const y = i === 3 ? nuY(t) : yOf(p.L);
    zhen(ctx, p.zh, p.en, AXX - 170, y - 2, { alpha: a * k, align: 'right', zhSize: 22, enSize: 12, color: i === 3 ? [170, 228, 255] : C.warm });
    label(ctx, p.v, AXX - 170, y + 26, { size: 15, alpha: a * k * 0.75, align: 'right', color: C.en });
  });
  const ga = win(t, 136.8, A1 + 0.4, 0.6, 0.8) * a;
  duo(ctx, '至少轻一百万倍', 'AT LEAST 1,000,000 × LIGHTER', AXX + 176, (yOf(P[2].L) + yOf(P[3].L)) / 2, { alpha: ga, zhSize: 24, enSize: 13, color: [170, 228, 255] });
  label(ctx, '上限 UPPER LIMIT · KATRIN 2025', AXX - 170, yOf(P[3].L) + 50, { size: 13, alpha: a * seg(t, 137.2, 138.0) * 0.7, align: 'right', font: F.zh, spacing: 1 });
  const na = win(t, 132.6, 140.6, 0.8, 0.8) * a;
  duo(ctx, '2015 年诺贝尔物理学奖', 'NOBEL PRIZE IN PHYSICS 2015', 150, 330, { alpha: na, zhSize: 26, enSize: 14, color: [255, 220, 160] });
  duo(ctx, '梶田隆章 · 阿瑟·麦克唐纳', 'TAKAAKI KAJITA · ARTHUR B. McDONALD', 150, 420, { alpha: na * 0.9, zhSize: 20, enSize: 12 });
  duo(ctx, '“发现中微子振荡，证明中微子有质量”', '“… NEUTRINO OSCILLATIONS, WHICH SHOWS THAT NEUTRINOS HAVE MASS”', 150, 500, { alpha: na * 0.75, zhSize: 17, enSize: 11, color: C.en });
}
