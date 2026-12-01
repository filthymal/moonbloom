# MOONBLOOM: Night Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/filthymal/moonbloom/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/filthymal/moonbloom/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A night-gardening arcade game (Phaser 4) built for the [make.fun "Make the best gardening game" bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

You are **Nara**, a hooded night gardener with a lantern, growing glowing moon-plants under a seven-night Moon Season. Earn **12,000 starlight (✦)** before the season ends.

## How to play

- **Move** with WASD / arrow keys, **SHIFT** to dash, **SPACE** or click for the context action: till bare ground, plant on tilled soil, water a thirsty crop, shoo a moth, ship at the shrine.
- **R** quick-harvests the nearest ripe crop. **1–8** selects the hotbar: hoe, moonwater can, starlight scythe, four seed bags, Comet Dust. **TAB** opens Mama Owl's Twilight Stall (the night timer pauses while you shop). **M** mutes.
- The **Moon Phase Wheel** cycles New → Waxing → Full → Waning across the 7 nights. Each crop family grows **2x faster** and sells for **+50%** in its favored phase — plan plantings around the calendar strip in the HUD. On the **Full Moon (Night 4)** everything grows 1.5x and moths stay away.
- The watering can holds 6 waters (12 with the Silver Can); refill it at the **moonwell**. Watered crops only grow.
- **Crops:** Moonpetal 20✦ / 8s / 65✦ (Waxing) · Comet Carrot 45✦ / 11s / 130✦ (New) · Star Melon 70✦ / 14s / 200✦ (Full, regrows once at 60%) · Nebula Berry 120✦ / 17s / 420✦ (Waning, +50% if sprinkler-fed).
- Harvest ripe crops within 1.8s of each other to build a **Bloom Chain** up to x8.
- After Night 1, **Shadow Moths** flutter in and nibble crops back a stage unless shooed. **Luna** the white cat wanders the garden, pounces moths, and digs up moon shards (+40–120✦).
- Carry harvested produce in your basket to the **Moon Shrine** — it floats up as light orbs and credits ✦ on arrival.
- **Ranks:** 6,000✦ Sprout Keeper · 12,000✦ Moon Gardener (the goal) · 20,000✦ Radiant Keeper.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in a desktop browser. No build step, no network requests at runtime — Phaser 4.2.1 is vendored under `game/phaser.min.js` and all audio is synthesized Web Audio.

## Source layout

- `game/index.html` — shell loading `phaser.min.js` + the module `src/main.js`.
- `game/phaser.min.js` — Phaser 4.2.1 (vendored).
- `game/src/config.js` — all tuning numbers + layout (no Phaser).
- `game/src/rules.js` — the whole simulation as a pure module (beds, growth with phase multipliers, can capacity, moths, cat, chains, shipping, shop, night cycle); tested by `game/test/rules.test.mjs` (`node test/rules.test.mjs`).
- `game/src/audio.js` — synthesized Web Audio: night pad + pluck loop, splash/pop/thud/chime/hoot/mew/shimmer SFX on Master/Music/SFX buses.
- `game/src/textures.js` — every sprite baked once via Phaser Graphics `generateTexture` (tiles, 4 crops × 4 stages, places, Nara ×3 facings, tools, moth, cat, shards, particles).
- `game/src/fx.js` — game feel: trauma camera shake, hit-stop, floating-text pool, event→feedback bundles by tier, firefly ambience.
- `game/src/hud.js` — anchored HUD, refreshed by diffing state.
- `game/src/scenes/BootScene.js` — bakes textures, routes `?shot=`.
- `game/src/scenes/TitleScene.js` — title screen with pitch + goal board.
- `game/src/scenes/GameScene.js` — the garden: renders rules state, drives it from input, stages the `?shot=play` / `?shot=shop` tableaux.
- `game/src/scenes/ShopScene.js` — Mama Owl's Twilight Stall over the paused game.
- `game/src/scenes/EndScene.js` — final scorecard with rank + stats.
- `game/src/main.js` — one `Phaser.Game`, `window.game` set, `window.__MB` automation hooks.
- `main.ts` — builds `/output/dossier.json` from `game/` + `screenshots/` (`MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `serve.ts` — tiny static dev server for `game/`.
