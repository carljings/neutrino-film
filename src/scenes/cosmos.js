// cosmos.js: the finale. Out past the galaxies, space is filled with slow, cold neutrinos left from the first second of
// the universe (about 336 in every cubic centimetre). The open questions; the experiments still looking.
import { TAU, lerp, easeInOut, win, rng, camera } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, label, zhen, duo } from '../text.js';
import { randDir } from '../nu.js';

const [C0, C1] = CUE.cosmos;
let RELIC = [], GAL = [], SPR = [];

function galaxySprite(seed, arms) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = rng(seed);
  g.globalCompositeOperation = 'lighter';
  const core = g.createRadialGradient(64, 64, 0, 64, 64, 22);
  core.addColorStop(0, 'rgba(255,236,200,0.9)'); core.addColorStop(1, 'rgba(255,200,150,0)');
  g.fillStyle = core; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) {
    const arm = i % arms, s = Math.pow(r(), 0.7), th = arm * (TAU / arms) + s * 5.2 + (r() - 0.5) * 0.6, rad = 6 + s * 52;
    const x = 64 + Math.cos(th) * rad, y = 64 + Math.sin(th) * rad;
    g.fillStyle = s > 0.5 ? `rgba(150,180,255,${0.25 * (1 - s) + 0.05})` : `rgba(255,220,190,${0.3 * (1 - s)})`;
    g.fillRect(x, y, 1.4, 1.4);
  }
  return c;
}

export function init() {
  for (let i = 0; i < 4; i++) SPR.push(galaxySprite(500 + i, 2 + (i % 2)));
  const r = rng(336);
  for (let i = 0; i < 4200; i++) RELIC.push({ p: [(r() - 0.5) * 40, (r() - 0.5) * 24, (r() - 0.5) * 60], v: randDir(r).map(x => x * (0.15 + r() * 0.35)), b: r() });
  for (let i = 0; i < 150; i++) GAL.push({ p: [(r() - 0.5) * 110, (r() - 0.5) * 64, -25 - r() * 110], s: 1.4 + r() * 3.6, rot: r() * TAU, tilt: 0.3 + r() * 0.7, k: Math.floor(r() * 4), b: 0.4 + r() * 0.6 });
}

const camAt = t => {
  const k = (t - C0) / (C1 - C0), z = lerp(30, 14, easeInOut(k));
  return camera([Math.sin(k * 1.2) * 2, 0.5, z], [0, 0, z - 20], { fov: 52 });
};

export function draw(g, t) {
  const a = win(t, C0, C1, 1.2, 1.6);
  if (a <= 0) return;
  const ctx = g.ctx, cam = camAt(t);
  g.glow(700, 420, 1100, [70, 60, 140], 0.12 * a, 'halo');
  g.glow(1400, 700, 900, [40, 90, 150], 0.1 * a, 'halo');
  // galaxies far away
  for (const gx of GAL) {
    const p = cam.project(gx.p);
    if (!p || p.x < -100 || p.x > 2020 || p.y < -100 || p.y > 1180) continue;
    const size = gx.s * p.s * 1.2;
    if (size < 1) continue;
    ctx.save(); ctx.globalAlpha = Math.min(1, a * gx.b * 1.3); ctx.translate(p.x, p.y); ctx.rotate(gx.rot); ctx.scale(1, gx.tilt);
    ctx.drawImage(SPR[gx.k], -size / 2, -size / 2, size, size); ctx.restore();
  }
  // relic neutrinos, drifting slowly in every direction
  const q = t - C0, focus = 12;
  for (const n of RELIC) {
    const p = cam.project([n.p[0] + n.v[0] * q, n.p[1] + n.v[1] * q, n.p[2] + n.v[2] * q]);
    if (!p || p.z > 45) continue;
    const tw = 0.75 + 0.25 * Math.sin(t * 1.7 + n.b * 40);
    g.dof(p, 0.045, [160, 210, 255], a * (0.5 + 0.8 * n.b) * tw * Math.exp(-p.z / 40), focus, 12, 0.9);
  }
}

export function overlay(ctx, t) {
  const a = win(t, C0 + 0.6, C1, 0.8, 1.0);
  if (a <= 0) return;
  const la = win(t, 166.8, 171.2, 0.8, 0.8) * a;
  duo(ctx, '宇宙中微子背景', 'COSMIC NEUTRINO BACKGROUND', 960, 150, { alpha: la, align: 'center', zhSize: 28, enSize: 14, color: [190, 225, 255] });
  label(ctx, '每立方厘米约 336 个 · 来自大爆炸后的第 1 秒', 960, 226, { size: 17, font: F.zh, alpha: la * 0.85, align: 'center', spacing: 3 });
  label(ctx, '≈ 336 PER CUBIC CENTIMETRE · SINCE ONE SECOND AFTER THE BIG BANG', 960, 254, { size: 12, alpha: la * 0.65, align: 'center', spacing: 2 });
  const qa = win(t, 171.4, 175.6, 0.8, 0.8) * a;
  zhen(ctx, '它是自己的反粒子吗？', 'IS IT ITS OWN ANTIPARTICLE?', 960, 190, { alpha: qa * 0.85, align: 'center', zhSize: 22, enSize: 13, color: [210, 200, 255] });
  const ea = win(t, 175.8, 179.4, 0.8, 0.8) * a;
  label(ctx, '仍在寻找答案 · THE SEARCH GOES ON', 960, 170, { size: 15, font: F.zh, alpha: ea * 0.8, align: 'center', spacing: 4 });
  label(ctx, 'JUNO 江门 · DUNE · HYPER-KAMIOKANDE · KM3NeT · ICECUBE · KATRIN', 960, 206, { size: 15, alpha: ea * 0.7, align: 'center', spacing: 3, color: [190, 225, 255] });
}
