# ν · The Ghost Particle (source)

An original 3:04 film about neutrinos: where they come from, why they pass through everything, how we finally caught them, why they went missing, how they change, what they tell us about exploding stars, and what they still hide. Every frame is drawn by JavaScript on an HTML canvas and every sound is synthesized with Web Audio. No video-generation model, footage, photographs or audio samples are used. The Earth's coastlines and city lights are drawn from Natural Earth's public-domain vector data.

| | |
|---|---|
| Film | `neutrino.mp4` |
| Length | 3:04 (184 s) |
| Picture | 1920 × 1080, 30 fps, H.264 |
| Sound | AAC stereo 48 kHz, mastered to −14 LUFS |
| Subtitles | Burned in (Chinese and English) and in `neutrino.srt` |
| Plan | [`STORYBOARD.md`](STORYBOARD.md): the acts, sound design and every fact shown, with sources |

## You can hear it

The soundtrack is driven by the same events as the picture:

- Each fusion in the Sun's core, each photomultiplier in a Cherenkov ring, and each of the 25 neutrinos recorded from Supernova 1987A rings once.
- The photon's random walk out of the Sun is a melody that also walks at random.
- While one neutrino flies from the Sun to Earth, its electron, muon and tau chances are three notes (D, F♯, A). Their loudness follows the three-flavour oscillation probabilities computed for that flight, so you hear the flavour change.

## Reproduce

Requirements: Node.js 18 or newer, Google Chrome or Chromium, ffmpeg, about 2 GB of free disk.

```sh
npm install
node render.mjs --frames=0:184 --workers=4   # all 5,520 frames → out/frames (resumable)
node render.mjs --audio                       # soundtrack → out/mix.wav
node render.mjs --encode                      # master and mux → out/neutrino.mp4
node render.mjs --srt                         # subtitles → out/neutrino.srt
```

Preview while editing: `node render.mjs --serve`, then open <http://localhost:8123>. Contact sheet: `node render.mjs --range=100:130:2 --cols=4`. After changing any on-screen text, run `node tools/fonts.mjs`. `node tools/check.mjs` catches syntax errors before a render waits on the page.

## Map

| Path | What it is |
|---|---|
| [`src/timeline.js`](src/timeline.js) | Cues, scene windows, captions, chapters |
| [`src/nu.js`](src/nu.js) | Flavour colours, three-flavour oscillation (PMNS), streams of neutrino streaks |
| [`src/scenes/rain.js`](src/scenes/rain.js) | Prologue and last card: the 1 cm² window, the running counter, the ν title |
| [`src/scenes/sun.js`](src/scenes/sun.js) | Into the Sun, the fusion, light's random walk against a neutrino |
| [`src/scenes/earth.js`](src/scenes/earth.js) | The Earth by day and night (per-pixel shading of Natural Earth data) |
| [`src/scenes/lead.js`](src/scenes/lead.js) | The lattice of lead atoms, the light-year-thick wall |
| [`src/scenes/history.js`](src/scenes/history.js) | Pauli's 1930 letter, the 26-year wait, the 1956 telegram |
| [`src/scenes/superk.js`](src/scenes/superk.js) | A kilometre of rock, Super-Kamiokande and its Cherenkov rings |
| [`src/scenes/missing.js`](src/scenes/missing.js) | Homestake: a third of the prediction |
| [`src/scenes/flavor.js`](src/scenes/flavor.js) | Flavour oscillation, and SNO counting all three types |
| [`src/scenes/mass.js`](src/scenes/mass.js) | The mass ladder down to the neutrino's upper limit |
| [`src/scenes/nova.js`](src/scenes/nova.js) | Supernova 1987A and the detected events |
| [`src/scenes/ice.js`](src/scenes/ice.js) | IceCube, two muon tracks, the 2026 Nobel Prize |
| [`src/scenes/cosmos.js`](src/scenes/cosmos.js) | Relic neutrinos, the open questions |
| [`src/score.js`](src/score.js) | The soundtrack |
| [`tools/earth.mjs`](tools/earth.mjs) | Compacts Natural Earth GeoJSON into `assets/earth.json` |
| [`render.mjs`](render.mjs), [`index.html`](index.html), [`src/gfx.js`](src/gfx.js), [`src/text.js`](src/text.js), [`src/lib.js`](src/lib.js) | The rendering engine shared with "137.5°" and the entropy remake |

See [`CREDITS.md`](CREDITS.md) for fonts, data and sources.
