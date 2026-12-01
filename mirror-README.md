# Lumen Drift

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/owlvans/lumen-drift/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/owlvans/lumen-drift/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000) bounty.

**Ride the current. Skim the storm.** You pilot a lumen-wisp through an ember
storm: eat the cyan motes, dodge the crimson shards, and fly close to a shard
without touching it — the skim charges your ×8 multiplier. One rule learned in
ten seconds, a hundred waves to master. Score across the top, lives in the
corner, wave number top-right, instant restart on game over.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Mouse or WASD / arrow keys to steer, `P` pause, `M` mute, `R` instant restart.
Static files only — `game/index.html` and its ES modules, no network requests,
no build step. Sound is synthesised with WebAudio; no audio files.

## Layout

- `game/src/config.js` — tuning and the one matching palette
- `game/src/world.js` — state, waves, scoring, the skim
- `game/src/render.js` — all drawing, HUD, title and game-over screens
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesised sound effects
- `game/src/random.js` — seeded RNG for reproducible scenes
- `game/src/shots.js` — deterministic autopilot scenes behind `?shot=`
- `game/src/main.js` — fixed-step loop and screen state machine
- `screenshots/` — 4 real renders of the game (title, play, late wave, game over)
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/` and writes the dossier

MIT licensed.
