// lead.js: Act II, second shot. A flight through a lattice of lead atoms that the neutrinos ignore; then a wall of lead
// whose thickness climbs by powers of ten to a light-year, with most of the beam still coming out of the far side.
import { TAU, clamp, lerp, seg, smooth, easeOut, easeInOut, win, rng, hash, camera, rotX, rotY } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, zhen, duo } from '../text.js';
import { NU, NU_E, makeStream, alive } from '../nu.js';
import { W, H } from '../gfx.js';

export const DECADE_EVENTS = []; // { t, i }
const [A0, A1] = CUE.atoms, [W0, W1] = CUE.wall;
let ATOMS = [], RAYS = [], BEAM;
const SLAB = { x0: 300, x1: 1620, y0: 340, y1: 680 };
const STEPS = [
  ['1', 'm', '1 米', '1 METRE'],
  ['1', 'km', '1 公里', '1 KILOMETRE'],
  ['12,742', 'km', '地球的直径', "EARTH'S DIAMETER"],
  ['150,000,000', 'km', '地球到太阳', 'EARTH TO THE SUN'],
  ['9,460,000,000,000', 'km', '1 光年', '1 LIGHT-YEAR'],
];

export function init() {
  const r = rng(51);
  // a cubic lattice turned a little, so its rows do not line up with the camera
  for (let z = -46; z <= 2; z += 1.6) for (let y = -6.4; y <= 6.4; y += 1.6) for (let x = -12; x <= 12; x += 1.6) {
    const p = rotX(rotY([x + 0.8, y + 0.8, z + 22], 0.13), 0.07);
    if (Math.abs(p[0]) < 10.5 && Math.abs(p[1]) < 6) ATOMS.push([p[0], p[1], p[2] - 22, r()]);
  }
  for (let i = 0; i < 110; i++) RAYS.push({ t: A0 - 0.5 + i * 0.058 + r() * 0.06, x: (r() - 0.5) * 9, y: (r() - 0.5) * 6, dx: (r() - 0.5) * 0.25, dy: (r() - 0.5) * 0.15, v: 34 + r() * 18 });
  BEAM = makeStream(52, W0 - 0.5, W1, () => 26, { life: 1.2 });
  CUE.decades.forEach((t, i) => DECADE_EVENTS.push({ t, i }));
}

const camZ = t => 5 - 3.4 * (t - A0);
function lattice(g, t) {
  const a = win(t, A0, A1, 0.6, 1.0);
  if (a <= 0) return;
  const cz = camZ(t), cam = camera([0.7, 0.4, cz], [0.62, 0.36, cz - 1], { fov: 58 });
  for (const [x, y, z, k] of ATOMS) {
    if (z > cz - 0.3 || z < cz - 30) continue;
    const p = cam.project([x, y, z]);
    if (!p || p.x < -200 || p.x > W + 200 || p.y < -200 || p.y > H + 200) continue;
    const fog = Math.exp(-(cz - z) / 11) * a;
    g.glow(p.x, p.y, 0.62 * p.s, [80, 110, 190], 0.16 * fog, 'halo');
    g.glow(p.x, p.y, 0.26 * p.s, [120, 150, 220], 0.12 * fog, 'halo');
    g.dof(p, 0.035, [255, 214, 170], 0.95 * fog, 4.5, 9, 0.8);
  }
  for (const r of RAYS) {
    const q = t - r.t;
    if (q < 0 || q > 1.6) continue;
    const z = cz - 32 + r.v * q;
    if (z > cz - 0.5) continue;
    const head = cam.project([r.x + r.dx * q * 10, r.y + r.dy * q * 10, z]), tail = cam.project([r.x + r.dx * (q * 10 - 1.6), r.y + r.dy * (q * 10 - 1.6), z - 2.4]);
    if (!head || !tail) continue;
    const ang = Math.atan2(head.y - tail.y, head.x - tail.x), len = Math.hypot(head.x - tail.x, head.y - tail.y);
    g.streak(head.x, head.y, ang, len, Math.max(2, 0.08 * head.s), NU_E, a * clamp(q / 0.2) * 0.9);
  }
}

const stepAt = t => { let i = -1; CUE.decades.forEach((d, k) => { if (t >= d) i = k; }); return i; };
function wall(g, t) {
  const a = win(t, W0, W1 + 0.4, 1.2, 0.8);
  if (a <= 0) return;
  const ctx = g.ctx, { x0, x1, y0, y1 } = SLAB;
  // the slab: dark metal with a cool sheen
  g.normal(); ctx.globalAlpha = a;
  const gr = ctx.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, '#3a424c'); gr.addColorStop(0.08, '#252b33'); gr.addColorStop(0.55, '#171b21'); gr.addColorStop(1, '#0d1013');
  ctx.fillStyle = gr; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // lattice grain that shrinks away as the wall grows by powers of ten
  const prog = clamp((t - CUE.decades[0]) / (CUE.decades[4] - CUE.decades[0])) * 4;
  const sp = 46 / Math.pow(4, prog);
  if (sp > 2.2) {
    ctx.fillStyle = 'rgba(150,170,200,1)'; ctx.globalAlpha = a * 0.22 * clamp((sp - 2.2) / 6);
    const off = (t * 20) % sp;
    for (let y = y0 + sp / 2; y < y1; y += sp) for (let x = x0 + sp / 2 - off + sp; x < x1; x += sp) ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  ctx.globalAlpha = a;
  g.add();
  g.line(x0, y0, x1, y0, [170, 190, 215], a * 0.5, 1.2);
  g.line(x0, y1, x1, y1, [120, 140, 160], a * 0.3, 1);
  g.glowLine([[x0, y0], [x0, y1]], [190, 210, 235], a * 0.55, 1.6);
  g.glowLine([[x1, y0], [x1, y1]], [190, 210, 235], a * 0.55, 1.6);
  // the ruler above
  const ry = y0 - 46;
  g.line(x0, ry, x1, ry, [220, 210, 190], a * 0.6, 1.2);
  g.line(x0, ry - 10, x0, ry + 10, [220, 210, 190], a * 0.6, 1.2);
  g.line(x1, ry - 10, x1, ry + 10, [220, 210, 190], a * 0.6, 1.2);
  // the beam: a few stop inside once the wall is a light-year thick
  const stopFrac = 0.2 * smooth(seg(t, CUE.decades[4], CUE.decades[4] + 0.6));
  const out = 1 + 0.6 * win(t, 63.2, W1, 0.5, 0.5);
  for (const k of alive(BEAM, t, 1.2)) {
    const q = t - k.t, y = 400 + (k.u * 0.5 + 0.5) * 240, x = -260 + q * 2300 * k.v;
    const stops = hash(Math.floor(k.t * 1000)) < stopFrac && k.t > CUE.decades[4] - 0.4;
    const xs = x0 + 80 + hash(Math.floor(k.t * 977)) * (x1 - x0 - 160);
    if (stops && x > xs) {
      const f = Math.exp(-(x - xs) / 260);
      g.glow(xs, y, 14, [255, 230, 180], a * 0.9 * f);
      continue;
    }
    const inside = x > x0 && x < x1 + 200 ? 0.45 : 1, after = x > x1 ? out : 1;
    g.streak(x, y, 0, 300, 4 + 3 * k.b, NU_E, a * (0.4 + 0.5 * k.b) * (x > x1 + 200 ? out : inside * after));
  }
}

export function draw(g, t) {
  if (t < A1 + 0.1) lattice(g, t);
  if (t > W0) wall(g, t);
}

export function overlay(ctx, t) {
  const la = win(t, A0 + 0.6, A1, 0.6, 0.6);
  if (la > 0) {
    zhen(ctx, '铅原子', 'LEAD ATOMS', 140, 150, { alpha: la * 0.9, zhSize: 24, enSize: 14 });
    zhen(ctx, '中微子不带电，只感受弱力和引力', 'NO CHARGE · FEELS ONLY THE WEAK FORCE AND GRAVITY', 140, 190, { alpha: la * 0.75, zhSize: 18, enSize: 12, color: C.en });
  }
  const a = win(t, W0 + 0.6, W1 + 0.4, 0.8, 0.8);
  if (a <= 0) return;
  const { x0, x1, y0, y1 } = SLAB;
  zhen(ctx, '铅墙', 'A WALL OF LEAD', x0, y1 + 50, { alpha: a * 0.8, zhSize: 20, enSize: 13 });
  const i = stepAt(t);
  if (i >= 0) {
    const k = easeOut(seg(t, CUE.decades[i], CUE.decades[i] + 0.35)), [v, unit, zh, en] = STEPS[i];
    const last = i === STEPS.length - 1, col = last ? [255, 214, 140] : C.warm;
    label(ctx, '厚度 THICKNESS', (x0 + x1) / 2, y0 - 128, { size: 14, alpha: a * 0.7, align: 'center', spacing: 4 });
    label(ctx, `${v} ${unit}`, (x0 + x1) / 2, y0 - 70 - 8 * (1 - k), { size: last ? 44 : 40, color: col, alpha: a * k, align: 'center', weight: 500, spacing: 2 });
    zhen(ctx, zh, en, (x0 + x1) / 2, y0 - 16, { alpha: a * k, align: 'center', zhSize: 20, enSize: 13, color: col });
    if (last) zhen(ctx, '约为日地距离的 63,000 倍', '≈ 63,000 × EARTH–SUN', (x0 + x1) / 2, y1 + 50, { alpha: a * smooth(seg(t, 64.0, 64.8)) * 0.8, align: 'center', zhSize: 17, enSize: 12, color: C.en });
  }
  const ma = win(t, 63.6, W1 + 0.4, 0.6, 0.6);
  duo(ctx, '大多数照样穿过', 'MOST GET THROUGH', x1 + 40, y0 + 6, { alpha: ma, zhSize: 22, enSize: 13, color: [170, 228, 255] });
}
