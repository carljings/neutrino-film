// missing.js: Act IV, first shot. Ray Davis's tank in the Homestake mine counts solar neutrinos one argon atom at a time:
// about a third of John Bahcall's prediction. The rest are a question mark for thirty years.
import { seg, easeOut, win } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, zhen, duo } from '../text.js';
import { NU_E, makeStream, alive } from '../nu.js';

export const COUNT_EVENTS = []; // argon atoms counted { t }
const [M0, M1] = CUE.missing;
const BASE = 770, TOP = 330, PX = 1130, MX = 1430, BW = 150;
const TANK = { x: 520, y: 560, w: 300, h: 130 };
let STREAM;

export function init() {
  STREAM = makeStream(71, M0 - 0.5, M1, () => 16, { life: 1.6 });
  for (const t of [101.9, 102.7, 103.4, 104.6, 106.3, 107.9]) COUNT_EVENTS.push({ t });
}

export function draw(g, t) {
  const a = win(t, M0, M1 + 0.4, 0.8, 0.8);
  if (a <= 0) return;
  const ctx = g.ctx;
  // the Sun, far to the left, and its neutrinos
  g.glow(150, TANK.y, 140, [255, 160, 80], 0.5 * a, 'halo');
  g.glow(150, TANK.y, 26, [255, 230, 180], a);
  for (const k of alive(STREAM, t, 1.6)) {
    const q = t - k.t, x = 170 + q * 1500 * k.v, y = TANK.y + k.u * 70;
    g.streak(x, y, 0, 160, 4, NU_E, a * (0.35 + 0.4 * k.b) * (x > TANK.x - TANK.w / 2 && x < TANK.x + TANK.w / 2 ? 0.6 : 1));
  }
  // the tank, a mile down
  const { x, y, w, h } = TANK;
  g.normal(); ctx.globalAlpha = a;
  ctx.fillStyle = '#0f1418'; ctx.strokeStyle = 'rgba(190,200,215,0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(x - w / 2, y, 34, h / 2, 0, Math.PI / 2, Math.PI * 1.5); ctx.lineTo(x + w / 2, y - h / 2); ctx.ellipse(x + w / 2, y, 34, h / 2, 0, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + w / 2, y, 34, h / 2, 0, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  g.add();
  for (const e of COUNT_EVENTS) {
    const q = t - e.t;
    if (q < 0 || q > 3) continue;
    const ex = x - w / 2 + ((e.t * 731) % 1) * w, ey = y + (((e.t * 377) % 1) - 0.5) * h * 0.6;
    g.glow(ex, ey, 40, [255, 236, 190], a * Math.exp(-q * 2.2));
    g.glow(ex, ey, 8, [255, 255, 255], a * Math.exp(-q * 1.2), 'core');
  }
  // the bars
  const pk = easeOut(seg(t, 100.4, 101.6)), mk = easeOut(seg(t, 101.8, 104.2)) / 3;
  const ph = (BASE - TOP) * pk, mh = (BASE - TOP) * mk;
  g.normal(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(255,200,110,0.16)'; ctx.fillRect(PX - BW / 2, BASE - ph, BW, ph);
  const mg = ctx.createLinearGradient(0, BASE, 0, BASE - mh); mg.addColorStop(0, 'rgba(60,150,230,0.85)'); mg.addColorStop(1, 'rgba(120,215,255,0.95)');
  ctx.fillStyle = mg; ctx.fillRect(MX - BW / 2, BASE - mh, BW, mh);
  ctx.setLineDash([8, 7]); ctx.strokeStyle = 'rgba(255,206,130,0.9)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(PX - BW / 2, BASE - ph, BW, ph);
  const qa = win(t, 104.4, M1 + 0.4, 0.6, 0.6);
  if (qa > 0) {
    ctx.globalAlpha = a * qa; ctx.strokeStyle = 'rgba(170,228,255,0.7)';
    ctx.strokeRect(MX - BW / 2, TOP, BW, BASE - TOP - mh);
    ctx.beginPath(); ctx.moveTo(PX + BW / 2, TOP); ctx.lineTo(MX - BW / 2, TOP); ctx.stroke();
  }
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  g.add();
  g.line(PX - 180, BASE, MX + 180, BASE, [220, 210, 190], a * 0.6, 1.2);
  g.glow(MX, BASE - mh, 120, NU_E, 0.25 * a * mk * 3, 'halo');
}

export function overlay(ctx, t) {
  const a = win(t, M0 + 0.3, M1 + 0.4, 0.8, 0.8);
  if (a <= 0) return;
  const { x, y, w, h } = TANK;
  zhen(ctx, '霍姆斯特克金矿 · 地下 1,478 米', 'HOMESTAKE MINE · 1,478 m DOWN', x, y - h / 2 - 66, { alpha: a * 0.9, align: 'center', zhSize: 19, enSize: 12 });
  zhen(ctx, '615 吨清洗液，逐个数氩原子', '615 TONNES OF CLEANING FLUID · COUNTING ARGON ATOMS', x, y + h / 2 + 52, { alpha: a * 0.7, align: 'center', zhSize: 16, enSize: 11, color: C.en });
  duo(ctx, '预言', 'PREDICTED · J. BAHCALL', PX, BASE + 44, { alpha: a * seg(t, 100.4, 101.2), align: 'center', zhSize: 24, enSize: 12, color: [255, 214, 150] });
  duo(ctx, '测到', 'MEASURED · R. DAVIS', MX, BASE + 44, { alpha: a * seg(t, 101.8, 102.6), align: 'center', zhSize: 24, enSize: 12, color: [170, 228, 255] });
  const mk = easeOut(seg(t, 101.8, 104.2)) / 3, mh = (BASE - TOP) * mk;
  label(ctx, '≈ 1/3', MX, BASE - mh - 20, { size: 34, color: [190, 235, 255], alpha: a * seg(t, 103.6, 104.4), align: 'center', weight: 500 });
  const qa = win(t, 105.0, M1 + 0.4, 0.6, 0.6) * a;
  if (qa > 0) {
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    label(ctx, '?', MX, (TOP + BASE - mh) / 2 + 30, { size: 96, font: F.math, color: [190, 235, 255], alpha: qa * pulse, align: 'center' });
    zhen(ctx, '1968 → 1998', '30 年 · 30 YEARS', (PX + MX) / 2, TOP - 48, { alpha: qa * 0.85, align: 'center', zhSize: 22, enSize: 13 });
  }
}
