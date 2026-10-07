// earth.js: Act II, first shot. The Earth lit from the left by the Sun: neutrinos rain on the day side from the sky
// and come up through the planet on the night side, beneath "you". Coastlines and city lights from Natural Earth.
import { TAU, clamp, lerp, seg, smooth, easeInOut, win, rng, fbm2 } from '../lib.js';
import { CUE } from '../timeline.js';
import { F, C, label, zhen } from '../text.js';
import { NU, NU_E, makeStream, drawRain } from '../nu.js';
import { W, H } from '../gfx.js';

const MW = 2048, MH = 1024;
let LAND, LIGHTS, CLOUD, RAIN, FARRAIN, STARS = [], CAN, CTX;
const [T0, T1] = CUE.earth;
const L = (() => { const v = [-1, 0.1, 0.3], n = Math.hypot(...v); return v.map(x => x / n); })();
const HV = (() => { const v = [L[0], L[1], L[2] + 1], n = Math.hypot(...v); return v.map(x => x / n); })();
const VIEW_LAT = 18 * Math.PI / 180;

export async function init() {
  const data = await (await fetch('assets/earth.json')).json();
  // land mask, equirectangular
  const c = document.createElement('canvas'); c.width = MW; c.height = MH;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  for (const ring of data.rings) {
    g.beginPath();
    for (let i = 0; i < ring.length; i += 2) { const x = (ring[i] + 180) / 360 * MW, y = (90 - ring[i + 1]) / 180 * MH; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill();
  }
  const md = g.getImageData(0, 0, MW, MH).data;
  LAND = new Float32Array(MW * MH);
  for (let i = 0; i < MW * MH; i++) LAND[i] = md[i * 4] / 255;
  // city lights: a soft splat per city, brighter for larger cities
  LIGHTS = new Float32Array(MW * MH);
  const r = rng(77);
  for (const [lon, lat, popk] of data.cities) {
    const cx = (lon + 180) / 360 * MW, cy = (90 - lat) / 180 * MH, s = 0.6 + Math.log10(1 + popk) * 0.55, b = Math.min(1.4, 0.18 + Math.sqrt(popk) / 60);
    for (let k = 0; k < 3 + Math.min(12, popk / 400); k++) {
      const ox = cx + (r() - 0.5) * s * 4, oy = cy + (r() - 0.5) * s * 3, ss = s * (0.5 + r() * 0.6);
      for (let y = Math.floor(oy - ss * 3); y <= oy + ss * 3; y++) for (let x = Math.floor(ox - ss * 3); x <= ox + ss * 3; x++) {
        if (y < 0 || y >= MH) continue;
        const xx = ((x % MW) + MW) % MW, d2 = ((x - ox) ** 2 + (y - oy) ** 2) / (ss * ss);
        LIGHTS[y * MW + xx] += b * 0.2 * Math.exp(-d2);
      }
    }
  }
  // clouds
  CLOUD = new Float32Array(512 * 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
    const n = fbm2(x / 34, y / 22, 5, 3) * 0.5 + 0.5 + 0.25 * fbm2(x / 9, y / 9, 3, 8);
    CLOUD[y * 512 + x] = clamp((n - 0.62) * 2.6);
  }
  CAN = document.createElement('canvas'); CAN.width = 800; CAN.height = 800;
  CTX = CAN.getContext('2d');
  RAIN = makeStream(41, T0 - 0.6, T1, () => 30, { life: 0.9 });
  FARRAIN = makeStream(42, T0 - 0.6, T1, () => 60, { life: 0.9 });
  const rs = rng(43);
  for (let i = 0; i < 600; i++) STARS.push({ x: rs() * W, y: rs() * H, b: Math.pow(rs(), 3), s: 0.5 + rs() });
}

function geom(t) {
  const k = easeInOut(seg(t, T0, T0 + 2.2));
  const R = lerp(26, 330, k) * (1 + 0.12 * easeInOut(seg(t, 47.6, T1)));
  const ex = lerp(1170, 1130, k) - 60 * easeInOut(seg(t, 47.6, T1)), ey = 540;
  return { R, ex, ey };
}
const spinAt = t => (82 - 1.2 * (t - T0)) * Math.PI / 180;

function earthImage(R, t) {
  const size = Math.ceil(2 * R + 4), img = CTX.createImageData(size, size), d = img.data;
  const lon0 = spinAt(t), cphi = Math.cos(VIEW_LAT), sphi = Math.sin(VIEW_LAT), half = size / 2;
  const cloudShift = t * 0.004;
  for (let py = 0; py < size; py++) {
    const y = -(py + 0.5 - half) / R;
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5 - half) / R, rr = x * x + y * y;
      if (rr >= 1) continue;
      const z = Math.sqrt(1 - rr), edge = clamp((1 - Math.sqrt(rr)) * R / 1.2);
      const y2 = y * cphi + z * sphi, z2 = -y * sphi + z * cphi;
      const lat = Math.asin(y2), lon = lon0 + Math.atan2(x, z2);
      let u = (lon / TAU + 0.5) % 1; if (u < 0) u += 1;
      const v = 0.5 - lat / Math.PI;
      const mi = Math.min(MH - 1, (v * MH) | 0) * MW + Math.min(MW - 1, (u * MW) | 0);
      const land = LAND[mi];
      const ndl = x * L[0] + y * L[1] + z * L[2];
      const day = clamp((ndl + 0.06) / 0.24), lit = Math.max(0, ndl);
      const la = Math.abs(lat) * 180 / Math.PI;
      // surface colour
      let r, g, b;
      const ice = la > 64 || lat < -1.05 ? 1 : 0;
      const dry = clamp(1 - Math.abs(la - 24) / 14) * 0.7;
      const lr = lerp(lerp(46, 132, dry), 210, ice), lg = lerp(lerp(66, 106, dry), 216, ice), lb = lerp(lerp(40, 70, dry), 228, ice);
      r = lerp(6, lr, land); g = lerp(24, lg, land); b = lerp(66, lb, land);
      const shade = 0.03 + 0.9 * Math.pow(lit, 0.85);
      r *= shade; g *= shade; b *= shade;
      // sun glint on the ocean
      const spec = Math.pow(Math.max(0, x * HV[0] + y * HV[1] + z * HV[2]), 60) * (1 - land) * 190;
      r += spec * 0.9; g += spec * 0.95; b += spec;
      // clouds
      let cu = (u + cloudShift) % 1;
      const cv = CLOUD[Math.min(255, (v * 256) | 0) * 512 + ((cu * 512) | 0)];
      const cl = cv * (0.15 + 0.85 * day);
      r = lerp(r, 235 * shade, cv * 0.8); g = lerp(g, 238 * shade, cv * 0.8); b = lerp(b, 245 * shade, cv * 0.8);
      // city lights at night
      const night = (1 - day) * (1 - cl * 0.7);
      const li = Math.min(1.6, LIGHTS[mi]) * night * 230;
      r += li; g += li * 0.72; b += li * 0.4;
      // atmosphere toward the limb
      const rim = Math.pow(1 - z, 2.4) * (0.15 + 0.85 * clamp(ndl + 0.35));
      r += 70 * rim; g += 130 * rim; b += 255 * rim;
      const i = (py * size + px) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255 * edge;
    }
  }
  CTX.clearRect(0, 0, CAN.width, CAN.height);
  CTX.putImageData(img, 0, 0);
  return size;
}

// marker positions on the disk (view frame unit coordinates)
const NOON = [-0.86, 0.32], NIGHT = [0.9, 0.24];

export function draw(g, t) {
  const a = win(t, T0, T1 + 0.4, 0.5, 0.9);
  if (a <= 0) return;
  const { R, ex, ey } = geom(t), ctx = g.ctx;
  for (const s of STARS) g.glow(s.x, s.y, s.s, [200, 215, 255], a * (0.1 + 0.5 * s.b));
  // the Sun, off to the left
  g.glow(-380, ey, 1300, [255, 150, 70], 0.32 * a * smooth(seg(t, T0, T0 + 1.5)), 'halo');
  g.glow(-120, ey, 420, [255, 220, 170], 0.3 * a * smooth(seg(t, T0, T0 + 1.5)), 'halo');
  // neutrinos from the Sun: everywhere, dimmed where they are inside the planet
  const inside = (x, y) => (Math.hypot(x - ex, y - ey) < R ? 0.35 : 1);
  const ra = a * smooth(seg(t, T0 + 0.6, T0 + 2.0));
  drawRain(g, FARRAIN, t, { ang: 0.02, speed: 4200, len: 320, w: 3, a: 0.4 * ra, cover: 1400, cx: 960, cy: ey, fade: inside });
  drawRain(g, RAIN, t, { ang: 0.02, speed: 5000, len: 520, w: 5.5, a: 0.85 * ra, cover: 1300, cx: 960, cy: ey, fade: inside, head: 6 });
  g.glow(ex, ey, R * 1.35, [70, 140, 255], 0.22 * a, 'halo');
  const size = earthImage(R, t);
  g.normal(); ctx.globalAlpha = a;
  ctx.drawImage(CAN, 0, 0, size, size, ex - size / 2, ey - size / 2, size, size);
  g.add();
  // highlighted neutrinos: from the sky at noon; up through the planet at midnight
  const hero = (mx, my, t0, t1, through) => {
    const ha = win(t, t0, t1, 0.6, 0.6) * a;
    if (ha <= 0) return;
    const y = ey - my * R, xm = ex + mx * R;
    for (let k = 0; k < 6; k++) {
      const q = (t - t0 - k * 0.55);
      if (q < 0) continue;
      const ph = (q % 3.3) / 1.0, x = -200 + ph * 2600;
      if (ph > 1.2) continue;
      if (through) {
        const enter = ex - Math.sqrt(Math.max(0, R * R - (y - ey) ** 2));
        if (x > enter) { // ghost path through the rock
          for (let s = enter; s < Math.min(x, xm); s += 18) g.line(s, y, Math.min(s + 9, x, xm), y, NU_E, ha * 0.55, 1.6);
        }
        if (x > xm) g.streak(x, y, 0, Math.min(x - xm, 380), 8, NU_E, ha);
        else if (x < enter) g.streak(x, y, 0, 380, 8, NU_E, ha);
      } else if (x < xm + 20) g.streak(x, y, 0, 380, 8, NU_E, ha);
    }
    g.glow(xm, y, 26, [255, 240, 200], ha * 0.9);
    g.glow(xm, y, 8, [255, 255, 255], ha, 'core');
  };
  hero(NOON[0], NOON[1], 43.6, 47.8, false);
  hero(NIGHT[0], NIGHT[1], 48.0, T1, true);
}

export function overlay(ctx, t) {
  const a = win(t, T0 + 1.2, T1, 0.6, 0.6);
  if (a <= 0) return;
  const { R, ex, ey } = geom(t);
  const n = win(t, 43.6, 47.8, 0.6, 0.6) * a;
  if (n > 0) {
    const x = ex + NOON[0] * R, y = ey - NOON[1] * R;
    zhen(ctx, '正午', 'NOON · SUN OVERHEAD', x + 24, y - 34, { alpha: n, zhSize: 22, enSize: 13 });
  }
  const m = win(t, 48.0, T1, 0.6, 0.6) * a;
  if (m > 0) {
    const x = ex + NIGHT[0] * R, y = ey - NIGHT[1] * R;
    zhen(ctx, '你 · 午夜', 'YOU · MIDNIGHT', x + 22, y - 36, { alpha: m, zhSize: 22, enSize: 13 });
    zhen(ctx, '太阳在你脚下', 'THE SUN IS BENEATH YOUR FEET', x + 22, y + 46, { alpha: m * 0.8, zhSize: 17, enSize: 12, color: C.en });
  }
}
