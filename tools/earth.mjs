// tools/earth.mjs: compact Natural Earth data (public domain) → assets/earth.json for the Earth in Act II.
//   node tools/earth.mjs <ne_110m_land.geojson> <ne_50m_populated_places_simple.geojson>
// Source: https://github.com/nvkelso/natural-earth-vector (geojson/). Coordinates are rounded to 0.1°.
import { readFileSync, writeFileSync } from 'node:fs';

const [landPath, placesPath] = process.argv.slice(2);
if (!landPath || !placesPath) { console.error('usage: node tools/earth.mjs <land.geojson> <places.geojson>'); process.exit(1); }
const r1 = x => Math.round(x * 10) / 10;

const land = JSON.parse(readFileSync(landPath, 'utf8'));
const rings = [];
for (const f of land.features) {
  const g = f.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  for (const poly of polys) for (const ring of poly) {
    const out = [];
    for (const [lon, lat] of ring) { const p = [r1(lon), r1(lat)]; const q = out[out.length - 1]; if (!q || q[0] !== p[0] || q[1] !== p[1]) out.push(p); }
    if (out.length > 3) rings.push(out.flat());
  }
}

const places = JSON.parse(readFileSync(placesPath, 'utf8'));
const cities = places.features
  .map(f => [r1(f.geometry.coordinates[0]), r1(f.geometry.coordinates[1]), Math.max(0, +f.properties.pop_max || 0)])
  .filter(c => c[2] > 0)
  .sort((a, b) => b[2] - a[2])
  .map(([lon, lat, pop]) => [lon, lat, Math.round(pop / 1000)]); // population in thousands

writeFileSync(new URL('../assets/earth.json', import.meta.url), JSON.stringify({ source: 'Natural Earth (public domain): ne_110m_land, ne_50m_populated_places_simple', rings, cities }));
console.log(`assets/earth.json: ${rings.length} rings, ${rings.reduce((s, r) => s + r.length / 2, 0)} points, ${cities.length} cities`);
