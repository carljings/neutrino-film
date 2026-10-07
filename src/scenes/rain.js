// rain.js: the prologue and the last card. Neutrinos stream through a 1 cm² window while a counter adds 65 billion
// every second; the title ν forms out of rare flashes. The film ends on the same window, the counter still running.
import { clamp, lerp, seg, smooth, easeOut, win, hash, textPoints } from '../lib.js';
import { CUE, FLUX, DUR } from '../timeline.js';
import { F, C, label, zhen } from '../text.js';
import { NU, makeStream, drawRain } from '../nu.js';

export const PASS_EVENTS = []; // early streaks crossing the window: { t, pan, b }
export const SPARK_EVENTS = []; // flashes that build the title: { t, x, end }

const ANG = 0.36, SPEED = 5200, SPAN = 2600;
const SQ = { x: 960, y: 452, s: 300 };
const [E0, E1] = CUE.end;
let NEAR, FAR, GLYPH = [];

const rateOpen = t => (t < 3.6 ? 0 : lerp(1.2, 44, Math.pow(smooth(seg(t, 3.6, 11.5)), 1.3)) + 38 * smooth(seg(t, 12.2, 14.6)));
const rateEnd = t => 44 * smooth(seg(t, E0, E0 + 1.2)) * (1 - 0.96 * smooth(seg(t, E0 + 4.5, DUR - 2.8))) * (t < DUR - 2.4 ? 1 : 0);

// "325,000,000,000"
export const commas = v => { const s = Math.floor(v).toString(); let o = ''; for (let i = 0; i < s.length; i++) { if (i && (s.length - i) % 3 === 0) o += ','; o += s[i]; } return o; };

export function init() {
  // a few hand-placed first ghosts, then a Poisson downpour
  const first = [[0.7, 0.04, 0.05], [2.0, -0.18, 0.3], [2.9, 0.22, 0.15], [3.4, -0.05, 0.55]].map(([t, u, z]) => ({ t, u, z, v: 1, b: 1, h: 0.5, life: 0.75 }));
  NEAR = [...first, ...makeStream(11, 3.6, 17.4, rateOpen), ...makeStream(12, E0, DUR, rateEnd)];
  FAR = [...makeStream(13, 2.5, 17.4, t => rateOpen(t) * 2.2), ...makeStream(14, E0, DUR, t => rateEnd(t) * 2.2)];
  for (const k of NEAR) {
    if (k.t > 6.5) continue;
    const depth = 1 - k.z * 0.72, v = SPEED * k.v * (0.55 + 0.45 * depth);
    PASS_EVENTS.push({ t: k.t + SPAN / 2 / v, pan: k.u * 0.8, b: k.b * (0.3 + 0.7 * depth) });
  }
  // the glyph as a cloud of points, each lit by a flash at its own moment
  const pts = textPoints('ν', `italic 400 560px "STIX Two Text"`, { step: 4, size: 560, seed: 7 });
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const S = 400 / (y1 - y0);
  GLYPH = pts.map(([x, y], i) => ({
    x: (x - (x0 + x1) / 2) * S, y: -(y - (y0 + y1) / 2) * S,
    s0: Math.pow(hash(i * 7 + 1), 1.5), s1: Math.pow(hash(i * 13 + 5), 1.5), tw: hash(i * 3 + 2),
  }));
  const spark = (k, end) => (end ? E0 + 0.6 + k * 3.0 : CUE.title1[0] + 0.1 + k * 2.3);
  for (const end of [0, 1]) {
    const ts = GLYPH.map(p => ({ t: spark(end ? p.s1 : p.s0, end), x: p.x / 300 })).sort((a, b) => a.t - b.t);
    let last = -1;
    for (const e of ts) if (e.t - last > 0.045) { SPARK_EVENTS.push({ ...e, end }); last = e.t; }
  }
}

function glyph(g, t, cx, cy, t0, end, a) {
  if (a <= 0.004) return;
  for (const p of GLYPH) {
    const ts = end ? E0 + 0.6 + p.s1 * 3.0 : t0 + 0.1 + p.s0 * 2.3;
    const age = t - ts;
    if (age < 0) continue;
    const steady = (end ? 0.6 : 0.42) * smooth(clamp(age / 0.5)) * (0.85 + 0.15 * Math.sin(t * 2.2 + p.tw * 9));
    const flash = Math.exp(-age * 5) * 1.3;
    g.glow(cx + p.x, cy + p.y, 2.2 + 3.5 * flash, flash > 0.2 ? [210, 240, 255] : NU, a * (steady + flash));
  }
}

function square(g, t, a) {
  if (a <= 0.004) return;
  const { x, y, s } = SQ, h = s / 2, k = easeOut(seg(t, CUE.square[0], CUE.square[0] + 1.2));
  const col = [214, 230, 255];
  const e = h * (0.85 + 0.15 * k);
  g.line(x - e, y - e, x + e, y - e, col, a * 0.22, 1.2); g.line(x + e, y - e, x + e, y + e, col, a * 0.22, 1.2);
  g.line(x + e, y + e, x - e, y + e, col, a * 0.22, 1.2); g.line(x - e, y + e, x - e, y - e, col, a * 0.22, 1.2);
  const c = 34;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    g.glowLine([[x + sx * e, y + sy * (e - c)], [x + sx * e, y + sy * e], [x + sx * (e - c), y + sy * e]], col, a * 0.9, 1.8);
  }
}

export function draw(g, t) {
  const end = t > 100;
  if (!end) {
    const a = 1 - seg(t, 16.4, 17.3);
    drawRain(g, FAR, t, { ang: ANG, speed: SPEED * 0.8, len: 340, w: 3.2, a: 0.5 * a, cover: 2600 });
    drawRain(g, NEAR, t, { ang: ANG, speed: SPEED, len: 560, w: 6, a: 1.0 * a, cover: 2300, head: 7 });
    square(g, t, win(t, CUE.square[0], CUE.square[1], 1.0, 0.8));
    const ta = win(t, CUE.title1[0], CUE.title1[1], 0.2, 0.9);
    glyph(g, t, 960, 420, CUE.title1[0], false, ta);
    if (ta > 0) g.glow(960, 420, 420, [80, 150, 255], 0.06 * ta, 'halo');
  } else {
    const a = smooth(seg(t, E0, E0 + 1.0));
    drawRain(g, FAR, t, { ang: ANG, speed: SPEED * 0.8, len: 340, w: 3.2, a: 0.45 * a, cover: 2600 });
    drawRain(g, NEAR, t, { ang: ANG, speed: SPEED, len: 560, w: 6, a: 0.9 * a, cover: 2300, head: 7 });
    glyph(g, t, 960, 330, 0, true, smooth(seg(t, E0 + 0.3, E0 + 0.9)));
    g.glow(960, 330, 400, [80, 150, 255], 0.05 * a, 'halo');
  }
}

export function overlay(ctx, t) {
  if (t < 100) {
    const a = win(t, CUE.square[0] + 0.4, CUE.square[1], 1.0, 0.8);
    if (a > 0.003) {
      const { x, y, s } = SQ;
      label(ctx, '1 cm²', x - s / 2, y - s / 2 - 18, { size: 22, color: C.warm, alpha: a * 0.9, spacing: 2 });
      label(ctx, '≈ 指甲盖', x + s / 2, y - s / 2 - 18, { size: 20, font: F.zh, weight: 600, color: C.en, alpha: a * 0.75, align: 'right', spacing: 2 });
      const va = a * easeOut(seg(t, CUE.square[0] + 1.0, CUE.square[0] + 2.0));
      label(ctx, commas(FLUX * t), x, y + s / 2 + 66, { size: 40, color: [190, 232, 255], alpha: va, align: 'center', weight: 500, spacing: 3 });
      zhen(ctx, '已穿过这 1 cm² 的中微子', 'NEUTRINOS THROUGH THIS 1 cm² SO FAR', x, y + s / 2 + 104, { alpha: va * 0.8, align: 'center', zhSize: 17, enSize: 13, color: C.en });
    }
    const ta = win(t, CUE.title1[0] + 1.6, CUE.title1[1], 0.8, 0.9);
    label(ctx, '中微子', 960, 708, { size: 46, font: F.zh, weight: 600, color: C.warm, alpha: ta, align: 'center', spacing: 22 });
    label(ctx, 'NEUTRINO', 960, 752, { size: 18, alpha: ta * 0.85, align: 'center', spacing: 14, color: C.en });
    return;
  }
  const T = CUE.title2[0];
  const a = smooth(seg(t, T + 0.4, T + 1.8));
  label(ctx, '中微子 · 幽灵粒子', 960, 598, { size: 42, font: F.zh, weight: 600, color: C.warm, alpha: a, align: 'center', spacing: 14 });
  label(ctx, 'NEUTRINO · THE GHOST PARTICLE', 960, 640, { size: 17, alpha: a * 0.85, align: 'center', spacing: 10, color: C.en });
  const b = smooth(seg(t, T + 1.8, T + 3.0));
  label(ctx, '本片播放期间，穿过你指甲盖的中微子', 960, 730, { size: 22, font: F.zh, weight: 600, color: C.en, alpha: b * 0.85, align: 'center', spacing: 4 });
  label(ctx, 'NEUTRINOS THROUGH YOUR THUMBNAIL SINCE THIS FILM BEGAN', 960, 758, { size: 13, alpha: b * 0.6, align: 'center', spacing: 3 });
  label(ctx, '≈ ' + commas(FLUX * t), 960, 812, { size: 40, color: [190, 232, 255], alpha: b, align: 'center', weight: 500, spacing: 3 });
}
