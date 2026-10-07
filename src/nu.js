// nu.js: what every scene shares about neutrinos: flavour colours, three-flavour oscillation, and streams of streaks.
import { TAU, lerp, rng, clamp } from './lib.js';

// Flavour colours: electron (cyan), muon (magenta), tau (gold); NU is a neutrino whose flavour is not the point
export const NU_E = [80, 200, 255], NU_MU = [255, 96, 196], NU_TAU = [255, 196, 84], NU = [178, 226, 255];
export const FLAVORS = [NU_E, NU_MU, NU_TAU];
export const flavorColor = p => [0, 1, 2].map(c => p[0] * NU_E[c] + p[1] * NU_MU[c] + p[2] * NU_TAU[c]);

// Three-flavour vacuum oscillation with standard parameters (δCP = 0 for simplicity, normal ordering, m1 = 0).
// θ12 = 33.4°, θ13 = 8.6°, θ23 = 45°; Δm²21 = 7.4e-5 eV², Δm²31 = 2.5e-3 eV².
const D = Math.PI / 180;
const [s12, c12] = [Math.sin(33.4 * D), Math.cos(33.4 * D)];
const [s13, c13] = [Math.sin(8.6 * D), Math.cos(8.6 * D)];
const [s23, c23] = [Math.sin(45 * D), Math.cos(45 * D)];
export const U = [
  [c12 * c13, s12 * c13, s13],
  [-s12 * c23 - c12 * s23 * s13, c12 * c23 - s12 * s23 * s13, s23 * c13],
  [s12 * s23 - c12 * c23 * s13, -c12 * s23 - s12 * c23 * s13, c23 * c13],
];
export const M2 = [0, 7.4e-5, 2.5e-3]; // eV²
export const SOLAR_LENGTH = Math.PI / (1.267 * M2[1]); // km/GeV for one full νe → νe cycle of the slow (solar) term

// Probabilities [Pe, Pmu, Ptau] for a neutrino born with flavour a after L/E (km/GeV)
export function oscP(a, LE) {
  const ph = M2.map(m => 2.534 * m * LE); // m²L/2E in natural units
  const out = [0, 0, 0];
  for (let b = 0; b < 3; b++) {
    let re = 0, im = 0;
    for (let i = 0; i < 3; i++) { const k = U[a][i] * U[b][i]; re += k * Math.cos(ph[i]); im -= k * Math.sin(ph[i]); }
    out[b] = re * re + im * im;
  }
  const s = out[0] + out[1] + out[2];
  return out.map(x => x / s);
}

// A Poisson stream of streaks. rate(t) in streaks per second over [t0, t1]; each streak gets a lateral position u ∈ [-1, 1],
// a depth z ∈ [0, 1] (0 near, 1 far), speed and brightness. Sorted by birth time.
export function makeStream(seed, t0, t1, rate, { life = 0.6 } = {}) {
  const r = rng(seed), out = [];
  let t = t0;
  while (t < t1) {
    const k = Math.max(0.01, rate(t));
    t += -Math.log(1 - r() * 0.999999) / k;
    if (t >= t1) break;
    out.push({ t, u: r() * 2 - 1, z: Math.pow(r(), 0.8), v: 0.8 + r() * 0.5, b: 0.5 + r() * 0.5, h: r(), life });
  }
  return out;
}
// The streaks alive at time t (birth in [t - maxLife, t])
export function alive(list, t, maxLife) {
  let lo = 0, hi = list.length;
  const tmin = t - maxLife;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid].t < tmin) lo = mid + 1; else hi = mid; }
  const out = [];
  for (let i = lo; i < list.length && list[i].t <= t; i++) out.push(list[i]);
  return out;
}

// Draw a parallel rain: streaks crossing the frame along angle ang. cover: lateral spread in pixels.
// fade(x, y) optionally scales brightness by position (for streaks that pass "through" something).
export function drawRain(g, list, t, { ang = 0.36, speed = 5200, len = 420, w = 2.2, color = NU, a = 1, cover = 2400, cx = 960, cy = 540, maxLife = 0.75, fade = null, head = 0 } = {}) {
  if (a <= 0.004) return;
  const c = Math.cos(ang), s = Math.sin(ang), span = 2600;
  for (const k of alive(list, t, maxLife)) {
    const age = t - k.t, depth = 1 - k.z * 0.72;
    const v = speed * k.v * (0.55 + 0.45 * depth);
    const d = -span / 2 + age * v; // distance travelled along the direction from the start line
    const x = cx + c * d - s * k.u * cover / 2, y = cy + s * d + c * k.u * cover / 2;
    let al = a * k.b * (0.18 + 0.82 * depth * depth);
    if (fade) al *= fade(x, y);
    const L = len * (0.5 + 0.7 * k.v) * (0.45 + 0.55 * depth);
    g.streak(x, y, ang, Math.min(L, d + span / 2), w * (0.45 + 0.9 * depth), color, al);
    if (head && depth > 0.55) g.glow(x, y, head * depth, color, al * 0.5);
  }
}

// Seeded unit vector on the sphere
export function randDir(r) {
  const z = r() * 2 - 1, ph = r() * TAU, q = Math.sqrt(1 - z * z);
  return [q * Math.cos(ph), z, q * Math.sin(ph)];
}
export { lerp, clamp };
