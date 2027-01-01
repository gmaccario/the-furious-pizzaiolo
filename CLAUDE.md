# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**The Furious Pizzaiolo** (IT: *Il Pizzaiolo Furioso*) is a browser game built with Phaser 4 (Arcade physics), TypeScript and Vite. Luigi, a Calabrian pizzaiolo, throws pizzas at the Haters across Rome, Milan, Amsterdam, Paris, Berlin and Washington, and finally in the secret datacenter. Published on itch.io as an HTML zip.

## Commands

```bash
npm run dev          # Vite dev server
npm run typecheck    # tsc --noEmit (noUnusedLocals is on)
npm run build        # typecheck + production build into dist/; must pass after every change
npm run preview      # serve dist/
npm run art:preview  # render the sprite grids to art-preview/ without the game (Node --experimental-strip-types)
npm run zip          # build + the-furious-pizzaiolo.zip for itch.io
```

There is no test suite or linter. Verify changes with `npm run build`, then by running the game. Address options make that quick, for example `?level=paris`, `?boss=milan` (Milan's boss; cities go by their English name), `?ending`, `?lang=it`. They are listed in `src/urlOptions.ts`. Address-chosen levels neither offer nor overwrite the saved game.

The game is 960×540 with Scale FIT, and `vite.config.ts` uses `base: './'` so the zip works inside itch.io's iframe.

## Architecture

- **`Game` + systems.** One play of a level is a `Game` (`src/game/Game.ts`). It builds the systems (Player, Enemies, Waves, BossFight, City, Crossing, Vehicles, Hideouts, Boats, Wind, Fog, Rain, TearGas, Casseurs, Techno, RisingWalls, Spotlights, Rally, ServerRacks, PowerCuts, Vapour, Nonna, PowerUps, Combo, Hud…) and updates them each frame.
  - Systems never import the scene or each other's instances. They reach each other through `GameContext` (`src/game/GameContext.ts`).
  - A new system needs a field in `GameContext`, construction in `Game` (order matters: e.g. Hideouts before Vehicles, since parking avoids hideouts), and a call in `Game`'s update if it ticks.
  - `GameScene` is thin: it binds the keys (M moka, N Nonna, V mute) and the touch controls, then starts the `Game`.
- **Levels are data.**
  - Each city is a `LevelDef` (`src/levels/types.ts`) in `src/levels/<city>.ts`. It gives the background, props, enemy mix, boss factory, story cards and optional features: `canal`, `wind`, `fog`, `crossing`, `hideouts` (with `hideoutLook` and `hideoutSay`), `boats`, `rain`, `casseurs`, `techno`, `risingWalls`, `spotlights`, `rally`, `serverRacks`, `powerCuts`, `vapour`, `waves` (more waves than usual), `enemyFrom` (kinds that come in later), `mapLabel`, and `backdrop` (animated pieces of the skyline, such as Notre-Dame's flames).
  - Systems switch themselves on from those fields; game code has no per-city branches.
  - The play order follows each level's `next`. The ending plays after the last level.
- **Adding a level touches several places:**
  - the `LevelId` union in `levels/types.ts`;
  - `LEVEL_IDS` in `src/urlOptions.ts`, kept separate on purpose so that file stays dependency-free;
  - `LEVELS` in `src/levels/index.ts`;
  - the map pin coordinates in `src/art/map.ts`;
  - the background registration in `src/art/textures.ts`;
  - `next` on the previous level;
  - the texts in both locales.
- **Progress and saves.** `progress` in `src/levels/index.ts` holds the level, start score, skip-to-boss flag and boss checkpoint score. Every restart button replays `currentLevel()`. Saves are in `localStorage`; see `src/storage.ts`, which validates what it loads.
- **Bosses.**
  - `FinalBoss` (`src/entities/bosses/FinalBoss.ts`) holds the whole fight: hover, breakable armour that regrows, the weak spot, volleys, slam, summons, health bar events and defeat.
  - Each boss subclass (LadyBufala, IlBuffone, PolderDevil, MisterRancid, DerMaler, HeadlineSlime, Algorithm) only adds its look and animation, plus ground attacks picked from `attacks.ts`. A boss that throws by hand sets `throwFrom` in its spec and can react in `onThrow()`. Volleys can also be shaped with `volleySize()`, `aimPoint()`, `onShotFired()` and `onShotSwatted()` (The Algorithm spells words and aims ahead).
  - `src/game/BossFight.ts` wires the boss to the game. `Waves.startBoss()` records the checkpoint.
- **All tuning numbers live in `src/config.ts`** (PLAYER, ENEMY_KINDS, WAVE_CURVE, BOSS, VEHICLES, HIDEOUT, BOATS…). Keep magic numbers there, not in the systems.

## Art and audio are code

- **No image or sound files.**
  - Sprites are pixel buffers drawn in `src/art/` with the helpers in `pixels.ts` (`canvas()` and its drawing methods, `hex`, `mix`, `shade`, `rng`, `toGrey`), or as letter grids in `sprites.ts` (one letter is one pixel, colours from `PALETTE`).
  - `src/art/textures.ts` turns them into textures once at boot (`BootScene`), scaled by `ART_SCALE = 2`.
- **Grey and colour versions.** City art is registered twice by `colourAndGrey`, as `key` and `key-grey`. The colour layer fades in as the city is freed (`City.colourAlpha`), so anything that belongs to the city needs both versions.
- **Depth.** Props sort by depth = their base y. Fixed layers come from `DEPTH` (`backdrop`, `ground`, `fx`, `hud`).
- **Sounds** are small synth recipes in `sfx` in `src/audio.ts`. The tune is the `MELODY` / `BASS` arrays.

## Text

Every visible string lives in both `src/locales/en.json` and `it.json`. Keys are typed: `TextKey` comes from `en.json`, so a missing or misspelled key is a type error. Story captions wrap at about 36 characters and must fit in 3 lines in both languages; Italian is usually longer.

## Content rules (from CONTRIBUTING.md; these must hold)

- **No real people:**
  - no politicians;
  - no lookalikes of living people;
  - no real names, quotes, catchphrases or party symbols.
  - The one exception: a boss may parody a dictator of the past (not anyone living) as a cartoon animal, as in Chaplin's *The Great Dictator*: a pose, a moustache or a uniform's cut is fine; still no real name, quotes, slogans, party symbols, insignia or flags, and never glorifying him. Der Maler (Berlin) is the example.
- **Bosses and enemies are original, fictional characters.**
- The targets are the Haters (racists, fascists, nationalists), never a nationality, an ethnic group, a religion or migrants.
- No flags or symbols on enemies.
- No blackface or similar caricatures. No assets from other games.
- Cartoon violence only (pizzas, slippers, mokas, pigeons).
- In code and config the enemies are still called "racists"; in player-facing text they are "the Haters".

## Docs

- `README.md`: controls, code organisation, tweaking guide.
- `docs/GDD.md`: the design and the level table.
- `docs/ROADMAP.md`: the seven levels (all built), how each was built (boss mockup approved first), and ideas for after 1.0.
- `docs/PLAN-step5.md`: the early polish checklist, archived.
- Update the README and GDD when adding features or levels.

## Working with the owner

The owner commits and pushes themselves. Don't run `git commit` or `git push`. At the end of a change, give a one-line `git add -A && git commit -m "..." && git push` command.
