# Dawnlight Courier

A golden-hour chase-view flight game. You pilot a red-and-cream mail
plane over a coastal valley: patchwork fields, a winding river, a lake,
pine hills, a village with tiny houses and a church spire, a lighthouse
on the headland, low clouds and birds. Fly through 10 glowing target
rings in order, then land on the village runway. Pure static files, no
build step, no network, no external assets. Opens in desktop Chrome
offline at `game/index.html`.

## Controls

- **Throttle** — `W` / `S` (or `Shift` / `Ctrl`), or mouse wheel.
- **Pitch** — `Up` / `Down`, or hold-and-drag mouse up/down.
- **Roll / bank** — `Left` / `Right` (or `A` / `D`); turning comes from
  banking. Mouse left-right drag also banks.
- **Pause** — `P` or `Esc`.
- **Mute** — `M`.
- **Restart** — `R`.
- **Start / retry / fly again** — click the on-screen buttons.

## Flight model

Bank induces turns; climb with pitch + throttle. Too slow with the nose
high gives a gentle stall (nose drops). Hitting the ground is a crash
unless you touch down gently on the runway: aligned, slow and level in
the touchdown zone. Ring passes play a chime and award score plus a time
bonus. The next ring is marked by a beacon column of light and an on-HUD
direction arrow with live distance. Approach guide lights lead the
runway on final.

## HUD (always visible)

Altitude, airspeed, heading compass strip, vertical speed, throttle bar,
rings `x/10`, score, timer, and a minimap showing the plane, next ring
and runway. Instruments are lit and drawn on canvas: a round
artificial-horizon gauge and an altimeter dial.

## Screens / states

Title screen (big title, how-to-play, Start, best time from
`localStorage`), win screen (time, rings, score, grade S/A/B/C, fly
again), crash screen (reason, retry), and pause.

## Sound (WebAudio)

Engine hum tied to throttle, wind, ring chime, touchdown thump, crash,
win fanfare. `M` mutes.

## Shot modes (deterministic, seeded, no input, no blocking overlay)

- `?shot=title` — title screen over the valley.
- `?shot=play` — mid-flight chase view: plane banking in frame, terrain,
  river and village below, next glowing ring ahead with beacon, full HUD.
- `?shot=land` — final approach: runway ahead with guide lights, plane
  low, HUD.
- `?shot=win` — win panel over the scene.

Shot modes render a rich scene immediately on load.

## Files

- `game/index.html` — shell + HUD DOM, loads `style.css` and one module
  entry `./src/game.js`.
- `game/style.css` — styling, system fonts, dawn palette, HUD, panels,
  sized for 1280x800.
- `game/src/audio.js` — WebAudio sounds.
- `game/src/world.js` — terrain/course data + projection helpers.
- `game/src/render.js` — scene, plane, HUD-gauge drawing.
- `game/src/game.js` — state, flight model, input, shot modes.
- `main.ts` — copies `game/` and `screenshots/` to
  `process.env.MAKEFUN_OUTPUT_DIR ?? "/output"`, writes `dossier.json`
  via `buildDossier`.
