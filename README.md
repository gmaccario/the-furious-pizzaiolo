# Kill a Racist

A cartoon pixel-art action game built with [Phaser 4](https://phaser.io/), TypeScript and Vite.

Luigi, a Calabrian pizzaiolo, fights a fictional hate network across European cities armed with
spinning pizzas. Defeated racists turn into pigeons, and every victory brings the colour back to
the city.

**Playable now:** Rome — 5 waves in front of the Colosseum, then the boss, *The Poster Golem*.

All art and audio are generated in code: there are no image or sound files and no third-party
assets to license.

## Run it

Requires Node.js 22.6+ (the art preview scripts run TypeScript directly).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | Type-check only |
| `npm run art:preview` | Render all sprites, the piazza and the boss to PNGs in `art-preview/` |

### URL options

| URL | Effect |
|---|---|
| `?boss` | Skip the waves and go straight to the boss fight |
| `?lang=it` | Start in Italian (`?lang=en` for English) |

## Controls

| Action | Mouse + keyboard | Keyboard only |
|---|---|---|
| Move | WASD | Arrows |
| Aim | Mouse | Direction of movement |
| Throw pizza | Click | Space |
| Pause | Esc / P | Esc / P |
| Mute | M | M |
| Language (menu) | L | L |

## Project structure

```
src/
  main.ts               Phaser game config, scene list
  config.ts             All gameplay numbers: speeds, enemies, waves, boss
  i18n.ts               t('key', { vars }) translation helper
  locales/en.json       English text
  locales/it.json       Italian text
  audio.ts              Synthesised sound effects + music sequencer (Web Audio)
  fx.ts                 Particles (spray), floating score text (popText)
  ui.ts                 Shared text style, menus, confirm / mute helpers
  storage.ts            Best score (localStorage)
  art/
    sprites.ts          Characters and props as text pixel grids + palette
    piazza.ts           Procedural Colosseum and cobblestone piazza (+ grey version)
    golemHead.ts        Procedural boss head, body, tentacles and their motion
    render.ts           Turns art data into textures and animations
  entities/
    PosterGolem.ts      The Rome boss: posters, weak spot, volleys, tentacle slam
  hud/
    BossHealthBar.ts    Reusable boss health bar
  scenes/
    BootScene.ts        Builds all textures
    MenuScene.ts        Title screen
    GameScene.ts        Waves, enemies, boss fight, HUD, effects
    PauseScene.ts       Pause overlay
    GameOverScene.ts    Game over / level complete
tools/                  Art preview scripts (used by npm run art:preview)
docs/
  GDD.md                Game design document
  PLAN-step5.md         Polish roadmap
```

## Tweaking the game

- **Balance** — everything lives in `src/config.ts`: enemy HP, points and share per wave
  (`ENEMY_KINDS`), the difficulty curve (`getWave`), and all boss timings (`BOSS_*`).
- **Art** — edit the character grids in `src/art/sprites.ts` (one letter = one pixel, colours in
  `PALETTE`), then run `npm run art:preview` to check them without starting the game.
- **Text** — add or change keys in both `src/locales/en.json` and `src/locales/it.json`.
- **Sound** — each effect is a small recipe in `sfx` in `src/audio.ts`; the tune is in the
  `MELODY` and `BASS` arrays. Volumes: `MUSIC_VOL`, `SFX_VOL`.

## Design

See [docs/GDD.md](docs/GDD.md). All enemies and bosses are original, fictional characters.
