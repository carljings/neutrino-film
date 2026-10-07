// tools/check.mjs: import every scene module once, so syntax errors show up before a render waits on the page
import { readdirSync } from 'node:fs';
let bad = 0;
for (const f of ['timeline.js', 'nu.js', 'score.js', ...readdirSync('src/scenes').map(s => 'scenes/' + s)]) {
  try { await import('../src/' + f); } catch (e) { if (!/document|window|OfflineAudioContext/.test(e.message)) { console.log(`${f}: ${e.message}`); bad++; } }
}
console.log(bad ? `${bad} module(s) failed` : 'all modules parse');
