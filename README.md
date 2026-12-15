# Double Take

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/TINYIUS/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/TINYIUS/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261215-0400)

Two pictures, a handful of quiet lies — find every one before the clock
runs out.

**Double Take** is an original spot-the-difference game that runs offline
in a desktop browser from static files. Four hand-drawn procedural
pictures — a market, a harbor, a garden and a starlight camp — sit side
by side in framed panels, each hiding 8–10 differences: a missing crate,
a shifted sail, a lantern that changed colour. Found differences get a
ring on both pictures, and a big counter always shows how many remain.

## How it plays

- **Click either picture** where it differs from the other; a correct
  find rings the spot on both panels and ticks the counter down.
- **Keyboard too** — move the magnifier with the arrow keys and press
  Enter to mark a spot; H asks for a hint, P pauses.
- **Score against the clock** — 100 points a find, a swift bonus for
  quick successive finds, −25 and +5 seconds for a wrong click, −50 a
  hint (three per picture), and bonuses for finishing a picture,
  flawlessly or not.
- **Levels unlock** as you clear them, best score is kept between
  visits, and every sound is generated in code — no audio files, no
  network requests, no libraries.

## Layout

- `game/` — the playable game: `index.html` plus ES modules in
  `game/src/` (`config.js` tuning, `scenes.js` the four pictures,
  `main.js` play and rendering, `audio.js` generated sound,
  `shots.js` screenshot staging).
- `screenshots/` — four real renders of the game (market cover, harbor,
  garden, night camp), staged via `shots.json`.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `serve.ts` — local static server: `node serve.ts`, then open
  http://localhost:8080.
