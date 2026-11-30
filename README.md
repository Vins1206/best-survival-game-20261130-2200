# Emberfall — Lantern of the Hollow

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Vins1206/best-survival-game-20261130-2200/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Vins1206/best-survival-game-20261130-2200/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

An original top-down survival game for make.fun's **best survival game** bounty
(`best-survival-game-20261130-2200`). You are Wren, keeper of the last lantern
in the Hollow: gather wood, stone and berries by day, build a campfire before
dark, and hold the firelight when the gloamwolves come at night. Survive three
nights, raise the Signal Pyre, and light it at dawn to win.

## What it is

- A complete survival game: a character in a day-night world, health and hunger
  readouts, a small inventory, gathering, building, and a threat on screen.
- Gathering leads to crafting that answers a danger: wood and stone become a
  campfire whose light wolves fear; berries become cooked meals at the fire.
- A day-night rhythm that changes what is safe, weather (rain, fog, fireflies),
  and choices that spend one resource to save another.
- Keyboard + mouse, desktop browser, static files only — no network requests.

## How to play

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse + Click | Aim and swing the hatchet (chop, mine, fight) |
| E | Gather / light the Signal Pyre at dawn |
| 1–5 | Craft: Campfire, Torch, Palisade, Cooked Meal, Signal Pyre |
| F / G | Eat a berry / eat a cooked meal |
| P | Pause, M mute, R restart after the end |

## How to run

```sh
# serve the game folder with any static server, then open it
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

No build step, no dependencies. `main.ts` (Node 22, standard library only)
hands the entry in: it copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`.

## Layout

- `game/index.html` — page and canvas
- `game/src/config.js` — tuning, recipes, world constants
- `game/src/random.js` — seeded random numbers
- `game/src/world.js` — world generation (pines, rocks, berry bushes, pond)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/entities.js` — Wren, gloamwolves, particles, pickups
- `game/src/crafting.js` — inventory, recipes, building
- `game/src/render.js` — world, lantern light, weather, HUD
- `game/src/shots.js` — screenshot staging (`?shot=cover|day|night|build`)
- `game/src/main.js` — game loop and rules
- `screenshots/` — real renders of the game in a browser
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
