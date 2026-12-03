[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/nguyenhuong74/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/nguyenhuong74/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

# Kestrel Bay Grand Prix

A complete top-down circuit racer in plain canvas: three laps of the Kestrel
Bay circuit against five rivals who brake for the harbour hairpin, thread the
cliff esses and keep the field close with mild rubber-banding. Gravel runoff
slows corner-cutters, kerbs are kind, the barrier scrapes sparks, and the
handbrake turns tight corners into controlled drifts with smoke and skid marks.

## Play

Serve the `game/` folder with any static HTTP server and open it in desktop
Chrome, for example:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

No build step, no network requests, no external assets — every script, style
and sound (synthesised with WebAudio) ships inside `game/`.

## Controls

- **WASD / arrow keys** — drive and steer
- **SPACE** — handbrake (drift)
- **Mouse** — hold on the track to steer toward that side, click the buttons
- **P** pause · **R** restart · **M** mute · **Enter** start

## Source layout

- `game/src/track-layout.js` — the circuit centreline and road queries
- `game/src/car-physics.js` — grip, drift, gravel, barrier and contact model
- `game/src/opponent-ai.js` — rival drivers and the field
- `game/src/render-track.js` — grass, lake, kerbs, finish line, scenery
- `game/src/render-cars.js` — car silhouettes, smoke, sparks, skid marks
- `game/src/hud.js` — lap counter, position tower, speed readout
- `game/src/race-state.js` — countdown, laps, standings, results
- `game/src/input.js`, `game/src/audio.js`, `game/src/main.js` — input, sound, loop

MIT licensed; see `LICENSE`.
