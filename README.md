[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/0xzunid/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/0xzunid/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Turkey Run — A Thanksgiving Escape

Thanksgiving is coming. The farmer is sharpening his carving knife, the
oven is already hot — and you are the main course. Run!

A complete, original turkey escape game for the
[make.fun turkey-run-game-01 bounty](https://make.fun/bounty/turkey-run-game-01).
It plays offline in a desktop browser from its own static files, with
keyboard and mouse, and no network request anywhere.

## How to play

You are the turkey. The farmer chases you from the farmyard, through the
barn, and into the kitchen. Reach the woods at **1500 m** to escape.

- **↑ / W** — run to a higher lane · **↓ / S** — drop to a lower lane
- **SPACE** — hop over hay bales and fences (or click the turkey)
- **Click a lane** — run there · **P** — pause · **M** — mute
- **ENTER / R** — start, restart

Dodge the glowing **oven** and the falling **carving knife** (watch for the
red `!` and its shadow). Eat **corn** for points — chained corn builds a
combo. A **pumpkin-pie slice** is worth 150, and a rare **golden feather**
restores a life. Three hits and the farmer has you.

The farmer closes in every time you stumble: the bar at the bottom of the
screen shows how close he is. The run gets faster and the hazards denser
as you cross each stage — farmyard, barn, kitchen.

## The game

- `game/` — the playable game, plain static files (`index.html` + ES
  modules under `src/`), no build step, no libraries, no network
- `game/src/config.js` — tuning, stages, palette
- `game/src/random.js` — seeded RNG (repeatable screenshot states)
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — all sound synthesised with WebAudio, no files
- `game/src/world.js` — the turkey, the farmer, hazards, pickups, rules
- `game/src/render.js` — every pixel drawn from code
- `game/src/main.js` — phases, loop, screenshot states (`?shot=`)
- `screenshots/` — real renders of the game's own code (title, farmyard
  run, kitchen run, caught)
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library

Play it locally with `node serve.ts`, then open
http://localhost:8080.

## License

MIT — see [LICENSE](LICENSE).
