// history.js: Act III, first shot. Pauli's letter of 4 December 1930 proposes an invisible particle; the years pass along
// a timeline; in 1956 Cowan and Reines catch it beside the Savannah River reactor and telegraph Pauli.
import { TAU, clamp, lerp, seg, smooth, easeOut, easeInOut, win, hash } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, rich, zhen } from '../text.js';
import { NU_E } from '../nu.js';
import { W, H } from '../gfx.js';

export const TYPE_EVENTS = []; // telegram keystrokes { t }
export const TICK_EVENTS = []; // years passing { t, year }
const AX = { y: 610, x0: 300, x1: 1600 };
const yearX = y => AX.x0 + (y - 1930) / 26 * (AX.x1 - AX.x0);
const TRAVEL = [73.2, 76.9];
const TELEGRAM = 'WE ARE HAPPY TO INFORM YOU THAT WE HAVE DEFINITELY DETECTED NEUTRINOS';
const LETTER = [
  ['Liebe Radioaktive Damen und Herren,', 34],
  ['… bin ich auf einen verzweifelten', 27],
  ['Ausweg verfallen …', 27],
];
const yearAt = t => 1930 + 26 * easeInOut(seg(t, TRAVEL[0], TRAVEL[1]));

export function init() {
  const [a, b] = CUE.telegram;
  for (let i = 0; i < TELEGRAM.length; i++) if (TELEGRAM[i] !== ' ') TYPE_EVENTS.push({ t: a + 0.2 + (i / TELEGRAM.length) * (b - a - 0.9) });
  let last = 1930;
  for (let t = TRAVEL[0]; t < TRAVEL[1]; t += 1 / 60) { const y = Math.floor(yearAt(t)); if (y > last) { TICK_EVENTS.push({ t, year: y }); last = y; } }
}

function particlePos(t) {
  const home = [1110, 330 + 10 * Math.sin(t * 0.9)];
  if (t < TRAVEL[0] - 0.8) return home;
  const k = easeInOut(seg(t, TRAVEL[0] - 0.8, TRAVEL[0]));
  if (t < TRAVEL[0]) return [lerp(home[0], AX.x0, k), lerp(home[1], AX.y, k)];
  return [yearX(yearAt(t)), AX.y];
}

export function draw(g, t) {
  const a = win(t, 66.6, 81.0, 0.8, 0.8);
  if (a <= 0) return;
  const ctx = g.ctx;
  // the letter
  const la = win(t, 66.9, 74.2, 0.8, 0.9) * a;
  if (la > 0) {
    g.normal(); ctx.save(); ctx.globalAlpha = la;
    ctx.translate(580, 330); ctx.rotate(-0.025);
    ctx.shadowColor = 'rgba(255,200,140,0.18)'; ctx.shadowBlur = 40;
    ctx.fillStyle = '#17130f'; ctx.fillRect(-330, -175, 660, 330);
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(160,130,96,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(-330, -175, 660, 330);
    ctx.restore(); g.add();
  }
  // the timeline
  const ta = win(t, 67.4, 81.0, 1.0, 0.8) * a;
  g.line(AX.x0 - 40, AX.y, AX.x1 + 40, AX.y, [200, 190, 170], ta * 0.45, 1.2);
  for (let y = 1930; y <= 1956; y++) {
    const x = yearX(y), big = y === 1930 || y === 1956 || y % 10 === 0, passed = t > TRAVEL[0] && yearAt(t) >= y;
    g.line(x, AX.y - (big ? 12 : 6), x, AX.y + (big ? 12 : 6), passed ? [170, 228, 255] : [200, 190, 170], ta * (big ? 0.7 : 0.4), 1.2);
  }
  // the reactor in 1956: a pool glowing with Cherenkov blue
  const ra = win(t, 74.6, 81.0, 0.9, 0.8) * a;
  if (ra > 0) {
    const rx = 1600, ry = 430;
    g.glow(rx, ry, 260, [60, 130, 255], 0.35 * ra, 'halo');
    g.glow(rx, ry, 110, [120, 190, 255], 0.5 * ra);
    for (let i = -3; i <= 3; i++) g.line(rx + i * 16, ry - 50, rx + i * 16, ry + 46, [150, 210, 255], 0.5 * ra, 3);
    for (let k = 0; k < 3; k++) g.glowArc(rx, ry, 70 + ((t * 30 + k * 40) % 120), [90, 160, 255], ra * 0.25 * (1 - ((t * 30 + k * 40) % 120) / 120), 1.2);
  }
  // the invisible particle: dashed until it is caught
  const pa = win(t, 68.2, 81.0, 0.8, 0.8) * a;
  if (pa > 0) {
    const [x, y] = particlePos(t), caught = t >= CUE.detect;
    const flick = t > 72 && t < TRAVEL[0] ? 0.55 + 0.45 * Math.sin(t * 7.3) * Math.sin(t * 3.1) : 1;
    if (!caught) {
      for (let i = 0; i < 16; i++) g.line(...arcPt(x, y, 30, i / 16), ...arcPt(x, y, 30, (i + 0.5) / 16), NU_E, pa * 0.85 * flick, 1.8);
    } else {
      const k = t - CUE.detect;
      g.glow(x, y, 300, [255, 220, 150], pa * 1.2 * Math.exp(-k * 3), 'halo');
      g.glow(x, y, 120, [255, 230, 170], pa * Math.exp(-((k - 0.35) ** 2) * 40) * 0.9);
      g.glow(x, y, 70, NU_E, pa * 0.9);
      g.glowArc(x, y, 30, NU_E, pa, 2);
    }
    if (t > TRAVEL[0]) { const pts = []; for (let s = 0; s < 1; s += 0.05) pts.push([lerp(AX.x0, x, s), AX.y]); pts.push([x, AX.y]); g.glowLine(pts, NU_E, pa * 0.5, 2); }
  }
  // the telegram strip
  const ga = win(t, CUE.telegram[0], 81.0, 0.4, 0.8) * a;
  if (ga > 0) {
    g.normal(); ctx.globalAlpha = ga;
    ctx.fillStyle = '#1b1914'; ctx.fillRect(420, 690, 1080, 112);
    ctx.strokeStyle = 'rgba(190,170,130,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(420, 690, 1080, 112);
    ctx.globalAlpha = 1; g.add();
  }
}
const arcPt = (x, y, r, u) => [x + Math.cos(u * TAU) * r, y + Math.sin(u * TAU) * r];

export function overlay(ctx, t) {
  const a = win(t, 66.6, 81.0, 0.8, 0.8);
  if (a <= 0) return;
  const la = win(t, 66.9, 74.2, 0.8, 0.9) * a;
  if (la > 0) {
    ctx.save(); ctx.translate(580, 330); ctx.rotate(-0.025);
    let yy = -96;
    const total = LETTER.reduce((s, [l]) => s + l.length, 0);
    const shown = Math.floor(total * seg(t, 67.3, 70.2));
    let used = 0;
    for (const [line, size] of LETTER) {
      const n = clamp(shown - used, 0, line.length);
      label(ctx, line.slice(0, n), -290, yy, { size, font: F.en, color: [236, 220, 192], alpha: la, spacing: 0.5, weight: 400 });
      used += line.length; yy += size * 1.5;
    }
    ctx.font = `italic 400 22px ${F.en}`;
    label(ctx, 'Zürich, 4. Dez. 1930', 290, -138, { size: 20, font: F.en, color: [200, 184, 160], alpha: la * seg(t, 67.0, 67.8), align: 'right' });
    label(ctx, '— W. Pauli', 290, 128, { size: 30, font: F.en, color: [236, 220, 192], alpha: la * seg(t, 70.0, 70.8), align: 'right' });
    ctx.restore();
    zhen(ctx, '“亲爱的放射性女士们、先生们……我想到了一个绝望的补救办法……”', '', 580, 548, { alpha: la * seg(t, 69.6, 70.6) * 0.85, align: 'center', zhSize: 18, color: C.en });
    label(ctx, 'DEAR RADIOACTIVE LADIES AND GENTLEMEN … A DESPERATE REMEDY …', 580, 576, { size: 12, alpha: la * seg(t, 69.6, 70.6) * 0.6, align: 'center', spacing: 2 });
  }
  const pa = win(t, 68.4, 81.0, 0.8, 0.8) * a;
  if (pa > 0) {
    const [x, y] = particlePos(t);
    rich(ctx, t < CUE.detect ? [['ν ?', 0, NU_E]] : [['ν', 0, [230, 248, 255]]], x, y + 11, { size: 30, alpha: pa, align: 'center', italic: true });
    if (t < TRAVEL[0]) zhen(ctx, '泡利的假想粒子', "PAULI'S HYPOTHETICAL PARTICLE", x + 50, y + 8, { alpha: pa * win(t, 69.0, TRAVEL[0] - 0.6, 0.6, 0.4) * 0.85, zhSize: 17, enSize: 12 });
  }
  const ta = win(t, 67.4, 81.0, 1.0, 0.8) * a;
  for (const y of [1930, 1940, 1950, 1956]) label(ctx, String(y), yearX(y), AX.y + 40, { size: y % 10 ? 22 : 16, alpha: ta * (y % 10 ? 0.95 : 0.55), align: 'center', color: y === 1956 && t > CUE.detect ? [170, 228, 255] : C.warm, weight: 500 });
  if (t > TRAVEL[0] && t < CUE.detect + 0.4) label(ctx, String(Math.floor(yearAt(t))), particlePos(t)[0], AX.y - 46, { size: 20, alpha: ta, align: 'center', color: [170, 228, 255], weight: 500 });
  const fa = win(t, 73.8, 76.6, 0.5, 0.6) * a;
  zhen(ctx, '1933 · 费米为它命名', 'FERMI NAMES IT “NEUTRINO”', yearX(1933), AX.y - 108, { alpha: fa, zhSize: 18, enSize: 12, align: 'center' });
  label(ctx, '意大利语：“中性的小家伙” · ITALIAN FOR “LITTLE NEUTRAL ONE”', yearX(1933) + 60, AX.y - 78, { size: 13, alpha: fa * 0.7, align: 'center', spacing: 1, font: F.zh });
  const ra = win(t, 75.2, 81.0, 0.9, 0.8) * a;
  zhen(ctx, '萨凡纳河核反应堆', 'SAVANNAH RIVER REACTOR', 1600, 300, { alpha: ra * 0.9, align: 'center', zhSize: 18, enSize: 12 });
  const ga = win(t, CUE.telegram[0], 81.0, 0.4, 0.8) * a;
  if (ga > 0) {
    const n = Math.floor(TELEGRAM.length * seg(t, CUE.telegram[0] + 0.2, CUE.telegram[1] - 0.7));
    label(ctx, TELEGRAM.slice(0, n) + (n < TELEGRAM.length && Math.floor(t * 4) % 2 ? '▌' : ''), 450, 738, { size: 19, color: [236, 226, 204], alpha: ga, spacing: 1.5, weight: 500 });
    label(ctx, '— F. REINES & C. COWAN · 致泡利的电报 TELEGRAM TO PAULI · 14 JUNE 1956', 450, 778, { size: 13, alpha: ga * seg(t, CUE.telegram[1] - 0.6, CUE.telegram[1]) * 0.75, spacing: 1.5, font: F.mono });
  }
}
