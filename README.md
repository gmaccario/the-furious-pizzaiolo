# Kill a Racist

A cartoon pixel-art action game built with [Phaser 4](https://phaser.io/), TypeScript and Vite.

Luigi, a Calabrian pizzaiolo, fights a fictional hate network across European cities armed with
spinning pizzas. Defeated racists turn into pigeons, and every victory brings the colour back to
the city.

## Why is Luigi so angry?

Luigi believed the promises. He voted for the fascists: safe streets, "Italians first", a strong
government that would finally sort everything out.

What he got instead was a total bullshit government. The streets are no safer, the promises
vanished the day after the election, and he's paying more than ever for everything: flour,
tomatoes, mozzarella, the electricity for his pizza oven, the rent on the pizzeria.

And the people who sold him the dream? Still shouting slogans, still blaming everyone else.

Now Luigi is angry. Very angry. And he has a lot of pizzas.

**Playable now:**

1. **Rome**: 5 waves in front of the Colosseum, then the boss, *Lady Bufala*, who has been selling false promises for years.
2. **Milan**: 5 waves under the Duomo, then *Il Buffone*, a grotesque fish-bodied clown who throws cream pies and shouts endless lists.

All art and audio are generated in code: there are no image or sound files. The only bundled
asset is the pixel font, *Press Start 2P* by CodeMan38, licensed under the
[SIL Open Font License 1.1](public/fonts/OFL.txt).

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
| `npm run art:preview` | Render all sprites, the piazza, the props and the boss to PNGs in `art-preview/` |

### URL options

| URL | Effect |
|---|---|
| `?boss` | Skip the waves and go straight to the boss fight |
| `?level=milan` | Start in Milan (level 2) instead of Rome |
| `?lang=it` | Start in Italian (`?lang=en` for English) |

## Controls

| Action | Mouse + keyboard | Keyboard only |
|---|---|---|
| Move | WASD | Arrows |
| Aim | Mouse | Direction of movement |
| Throw pizza | Click | Space |
| Use a moka (area bomb) | Right-click or E | E |
| Nonna special (when the meter is full) | Q | Q |
| Pause | Esc / P | Esc / P |
| Ride a scooter / auto blu (next to it) | Space ×2 | Space ×2 |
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
  levels.ts             Level list (Rome → Milan), current level, score carried between levels
  art/
    sprites.ts          Characters and props as text pixel grids + palette
    piazza.ts           Procedural Rome skyline (Colosseum, rooftops, dome) and piazza with SPQR (+ grey)
    milan.ts            Milan skyline + tram, Vittorio Emanuele II monument, flower pots, Il Buffone, balloons, pies, spring glove
    props.ts            Piazza props: Trevi-style fountain, scooters, auto blu, café tables
    powerups.ts         Power-ups: moka, chili, garlic
    bossProps.ts        Lady Bufala's posters, leaflets and weak spot
    nonna.ts            Nonna (special attack) and her slipper
    golemHead.ts        Procedural boss head, body, tentacles and their motion
    render.ts           Turns art data into textures and animations
  entities/
    Boss.ts             What a level boss must offer GameScene
    PosterGolem.ts      The Rome boss: posters, weak spot, volleys, tentacle slam
    Clown.ts            The Milan boss Il Buffone: balloons, red nose, cream pies, spring punch
  hud/
    BossHealthBar.ts    Reusable boss health bar
  scenes/
    BootScene.ts        Builds all textures
    MenuScene.ts        Title screen
    GameScene.ts        Waves, enemies, boss fight, HUD, effects
    PauseScene.ts       Pause overlay
    GameOverScene.ts    Game over / level complete / next level
public/fonts/           Press Start 2P pixel font + its licence (OFL.txt)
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
