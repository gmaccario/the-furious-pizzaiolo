# The Furious Pizzaiolo

*Il Pizzaiolo Furioso* in Italian. A cartoon pixel-art action game built with [Phaser 4](https://phaser.io/), TypeScript and Vite.

Luigi, a Calabrian pizzaiolo, fights **the Haters** (racists and nationalists, all fictional)
across Europe, over the ocean to Washington and finally to a secret datacenter at the North Pole,
armed with spinning pizzas. Defeated Haters turn into pigeons, and every
victory brings the colour back to the city.

**▶ Play it in your browser (desktop or phone): [gmaccario.itch.io/the-furious-pizzaiolo](https://gmaccario.itch.io/the-furious-pizzaiolo)**

![Luigi against the Polder Devil in Amsterdam](marketing/itch/04-amsterdam-polder-devil.png)

## Why is Luigi so angry?

Luigi believed the promises. He voted for the fascists: safe streets, lower prices, a strong
government that would finally sort everything out.

What he got instead was a total bullshit government. The streets are no safer, the promises
vanished the day after the election, and he's paying more than ever for everything: flour,
tomatoes, mozzarella, the electricity for his pizza oven, the rent on the pizzeria.

And the people who sold him the dream? Still shouting slogans, still blaming everyone else.

Now Luigi is angry. Very angry. And he has a lot of pizzas.

**The seven levels** (the whole game, start to end):

1. **Rome**: 5 waves in front of the Colosseum, then the boss, *Lady Bufala*, who has been selling false promises for years.
2. **Milan**: 5 waves under the Duomo, where the horned *camicie verdi* come in crowds, then *Il Buffone di corte* (The Court Jester), a grotesque fish-bodied clown who throws cream pies and shouts endless lists.
3. **Amsterdam**: a canal cuts the square in two, fatbike thugs throw fireworks, rush hour sweeps the bike lane and the wind pushes your pizzas; then *The Polder Devil*, who spits fire and calls his imps.
4. **Paris**: a square on the Seine with a carousel. Riot police hide behind shields and throw tear gas, the métro rattles along the bottom lane, the rain makes the cobbles slippery, and the casseurs run through brawling and leaving burning barricades; hide in a sanisette. Then *Mister Rancid*, who holds a press conference behind a solid-gold lectern covered in microphones, throws glowing uranium, sets off radioactive clouds and rolls giant gold coins at you.
5. **Berlin**: a wide grey square under the TV tower, the Brandenburg Gate in the middle (walk through its passages), leftover segments of the Wall covered in murals. Skinheads in bomber jackets and megaphone shouters come up the U-Bahn stairs, the yellow U-Bahn train rattles along the bottom lane; the techno counts in and on the drop they rush; concrete walls rise out of the ground and split the square for a while. Then *Der Maler* (The Painter), a furious pig with a toothbrush moustache in a toy war tank, who fires brushes from his cannon, drops buckets of grey paint and floods the square with grey: he can only paint the world in grey.
6. **Washington**: a grand avenue at dusk under skyscrapers covered in giant screens, the white obelisk in the middle. Militia cosplayers and cap-wearing megaphone shouters; TV spotlights sweep the square (Haters in the light are *on air* and pizzas bounce off them: lure them into the shadows), and the rally's speaker stacks blast volleys of insults until you knock them out. Then *The Headline Slime*, a floating blob of melted headlines with phones stuck in its goo, who flings angry posts, sends FAKE NEWS banners sweeping across the square and sets off static that scrambles your aim.
7. **The secret datacenter** (the finale): a server hall hidden in the ice at the North Pole, a video wall showing the six cities, SUDO HATE glowing in the floor. Its crew arrives bit by bit over six waves: bots, fairy-tale trolls with glowing keyboards, robot dogs, flocks of like icons and surveillance drones that fly over the racks and dip down to fire. Server racks topple over (they crush whoever is under them), the power goes out (only a circle of light around you, and their red eyes), cold vapour billows out of the vents, and overheating servers burst unless you cool them with a pizza. Hide in an Incognito pod: the Haters lose you, and so does the boss. Then *The Algorithm*, a giant eye in a hexagon: firewall shards orbit it, it fires strings of binary code that spell real words in 7-bit ASCII, learns which way you keep running and aims there (unless you're in a pod), and replays every earlier boss's attack as a hologram. Smash the shards and hit its core while it reboots.

All art and audio are generated in code: there are no image or sound files. The only bundled
asset is the pixel font, *Press Start 2P* by CodeMan38, licensed under the
[SIL Open Font License 1.1](public/fonts/OFL.txt).

## Run it

Requires Node.js 22.6+ (the art preview script runs TypeScript directly).

```bash
npm install
npm run dev        # then open http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run dev:phone` | Same, open to the local network: open the `Network:` address it prints on a phone on the same Wi-Fi |
| `npm run build` | Type-check, then build the final game into `dist/` |
| `npm run preview` | Serve the `dist/` build locally, to test it before uploading |
| `npm run typecheck` | Type-check only |
| `npm run art:preview` | Render all the pixel art to PNG sheets in `art-preview/` and check the sprite grids |
| `npm run zip` | Build, then pack `dist/` into `the-furious-pizzaiolo.zip` for itch.io |

### What is Vite?

Browsers can't run TypeScript, and they would be slow loading a game split across a hundred small files.
[Vite](https://vite.dev/) is the tool between the code and the browser:

- **`npm run dev`** starts a small local web server. When the browser asks for a `.ts` file, Vite
  turns it into JavaScript on the fly. When you save a file, the page reloads by itself
  (*hot reload*). Nothing is written to disk.
- **`npm run build`** first runs `tsc` (the TypeScript compiler) to check every type, then Vite
  *bundles* everything: it follows the `import`s from `src/main.ts`, joins all the code and
  Phaser into one minified `.js` file, and writes it with `index.html` and `public/` into `dist/`.
  That folder is the whole game: upload it to any static web host.

`vite.config.ts` has a single setting, `base: './'`: relative paths, so the build runs from any
folder (inside itch.io's frame, a GitHub Pages sub-path…). `index.html` is the entry page and
loads `src/main.ts`; files in `public/` (the font) are copied as they are.

### URL options

Add these to the address (e.g. `http://localhost:5173/?boss=milan`), handy for testing:

| URL | Effect |
|---|---|
| `?level=rome` | Start in Rome, from wave 1 |
| `?boss=rome` | Skip the waves: straight to the Rome boss (Lady Bufala) |
| `?level=milan` | Start in Milan, from wave 1 |
| `?boss=milan` | Skip the waves: straight to the Milan boss (Il Buffone di corte) |
| `?level=milan&boss` | Same as `?boss=milan` |
| `?level=amsterdam` | Start in Amsterdam, from wave 1 |
| `?boss=amsterdam` | Skip the waves: straight to the Amsterdam boss (The Polder Devil) |
| `?level=paris` | Start in Paris, from wave 1 |
| `?boss=paris` | Skip the waves: straight to the Paris boss (Mister Rancid) |
| `?level=berlin` | Start in Berlin, from wave 1 |
| `?boss=berlin` | Skip the waves: straight to the Berlin boss (Der Maler) |
| `?level=washington` | Start in Washington, from wave 1 |
| `?boss=washington` | Skip the waves: straight to the Washington boss (The Headline Slime) |
| `?level=datacenter` | Start in the secret datacenter, from wave 1 |
| `?boss=datacenter` | Skip the waves: straight to the final boss (The Algorithm) |
| `?lang=it` | Start in Italian (`?lang=en` for English) |
| `?ending` | Watch the ending (snapshots home, then THE END) |
| `?phone` | Touch controls on a desktop (the mouse acts as one finger); try it in the browser's phone preview |

Levels go by their English name (`rome`, `milan`, `amsterdam`, `paris`, `berlin`, `washington`, `datacenter`). The title screen still comes first; every new game from it starts where the
address says; after that boss, the game goes on to the next level normally.
With `?level` or `?boss` the saved game is neither offered nor changed.

**Saving:** beating a city saves the next one and your score (in the browser). The title screen
then offers *Continue: <city>* or *New game* (which replaces the save); the map ticks the places
already freed. Finishing the game (The Algorithm beaten) clears the save. The best score is
kept too.

**Boss checkpoint:** when a city's boss arrives, the score is saved as a checkpoint. A game over
at the boss offers *Try the boss again* (straight to the boss, full hearts, the checkpoint score),
*Restart <city> from wave 1* or *Main menu*; *Continue* on the title screen also starts at the boss.

## Publishing

The build uses relative paths, so `dist/` runs from any folder or host.

- **itch.io:** `npm run zip` builds the game and makes `the-furious-pizzaiolo.zip`. On itch.io:
  *Create new project* → *Kind of project: HTML* → upload the zip → tick *This file will be
  played in the browser* → viewport **960 × 540**, tick *Mobile friendly* (landscape) and
  *Fullscreen button*.
- **Any static host** (GitHub Pages, Netlify, Vercel, Cloudflare Pages): build command
  `npm run build`, output folder `dist`.

## Controls

| Action | Mouse + keyboard | Keyboard only | Phone / tablet |
|---|---|---|---|
| Move | WASD | Arrows | Left thumb (stick appears where you touch) |
| Aim | Mouse | Direction of movement | Right thumb: drag towards the target (throws bend a little toward the nearest Hater) |
| Throw pizza | Click | Space | Hold the right thumb down |
| Use a moka (area bomb) | Right-click or M | M | Moka button |
| Nonna special (when the meter is full) | N | N | Nonna button |
| Pause | Esc / P | Esc / P | Pause button (top left on phones, top right on tablets) |
| Ride a scooter / auto blu (next to it) | Space ×2 | Space ×2 | RIDE button (floats over the vehicle: tap it, or the vehicle) |
| Mute | V | V | Speaker button (next to pause) |
| Full screen | (browser) | (browser) | Full screen button (next to pause; not on iPhones) |
| Language (menu) | L | L | Tap the language line |

On a phone, play it sideways (the game asks you to turn the phone). On its own page it goes full
screen on the first touch, where the browser allows it; inside another page (itch.io) it leaves
that to the page's own button, and to the full screen button at the top right. iPhones don't let
web pages go full screen: on itch.io, *Mobile friendly* opens the game filling the window instead.

Phones are wider than 16:9, so on a phone the screen widens to the phone's shape (`src/screen.ts`):
the arena stays 960×540 in the middle, and the strips beside it hold the controls, so the thumbs
never cover the play. Left strip: pause, sound, full screen and the move stick; right strip: moka,
Nonna and the aim stick. Each strip must be at least `SCREEN.minStrip` wide (`src/config.ts`);
on tablets, which are nearly 16:9 or squarer, the controls go over the arena as before.
Dragging a thumb past the edge of its stick pulls the stick along. The stick size, dead zone,
button tap areas, the aim help angle, the smallest text size and how much thicker the boss
attack warnings are on touch screens are in `TOUCH` in `src/config.ts`.

## How the code is organised

The code is split by job, and each part only talks to the others through small, typed interfaces:

```
 scenes/      what's on screen: menu, game, pause, game over (Phaser scenes)
   │
 game/        the rules: Luigi, enemies, waves, boss fight, power-ups, combo, Nonna, HUD
   │  uses
 levels/      the data of each city: background, props, which boss, its texts
 entities/    the bosses (one class each, on a shared FinalBoss base)
 art/         the pixel art, drawn in code, turned into textures once at boot
 config.ts    every gameplay number
```

**One play of a level** is a `Game` (`src/game/Game.ts`). It builds the *systems* (`Player`,
`Enemies`, `Waves`, `BossFight`, `PowerUps`, …) and runs them every frame. A system receives the
`GameContext` (the list of the others) and asks them for what it needs, for example
`game.player.hurt()` or `game.waves.checkCleared()`. `GameScene` is tiny: it starts a `Game`,
binds the keys, and moves to the game over screen at the end.

**Levels are data.** `src/levels/rome.ts`, `milan.ts`, `amsterdam.ts`, `paris.ts`, `berlin.ts`, `washington.ts` and `datacenter.ts`
say which background, props and boss a city has, and switch on its twists (a canal, wind, fog,
rain, the casseurs, techno, rising walls, TV spotlights, the rally, server racks, power cuts, vapour, a crossing lane, hideouts, an animated skyline). The rules (waves, colour coming back,
boss fight) are the same for every level, so a new city is a new art file plus a new level file;
a new twist is a new system that turns itself on from a field of the level.

**Bosses share their rules.** `FinalBoss` (`src/entities/bosses/FinalBoss.ts`) is the abstract
base class for every level's final boss. It holds the whole fight: hovering, armour that breaks and
grows back, the weak spot that opens, projectile volleys, the ground slam, summoning, the
health bar's events and the defeat. Each boss only says what is different: how it looks and
animates (`LadyBufala`: posters, tentacles, flyers; `IlBuffone`: balloons, pie rain, decoys;
`PolderDevil`: wings, fireballs, imps; `MisterRancid`: press microphones, uranium thrown by hand;
`DerMaler`: concrete slabs, brushes fired from a cannon; `HeadlineSlime`: phones, angry posts;
`Algorithm`: orbiting firewall shards, binary code that spells words, aiming ahead).
The ground attacks themselves (tentacle slam, pie rain, fire line, mic blast, radioactive clouds,
gold coins, grey flood, paint buckets, fake-news banners, static burst) live in `attacks.ts`, so
any boss can pick one; The Algorithm replays six of them. A boss falls to one hit on its weak
spot (`BOSS.hp = 1`), so it always stays in its first phase: the per-phase numbers in `config.ts`
only matter if that is raised.

## Project structure

```
index.html              The page Vite serves; it loads src/main.ts
vite.config.ts          base: './' (relative paths, for itch.io and any host)
src/
  main.ts               Phaser game config, scene list
  config.ts             All gameplay numbers: Luigi, pizzas, enemies, waves, boss, power-ups, vehicles
  urlOptions.ts         Reads ?level= ?boss= ?lang= ?phone from the address
  touch.ts              Is it a touch screen? Full screen (first touch on its own page; the button)
  screen.ts             Phones: the screen as wide as the phone, the arena centred in it
  i18n.ts               t('key', { vars }) translation helper
  locales/en.json       English text
  locales/it.json       Italian text
  audio.ts              Synthesised sound effects + music sequencer (Web Audio)
  fx.ts                 Particles (spray), floating score text (popText)
  ui.ts                 Shared text style, menus, confirm / mute helpers
  storage.ts            Best score and the saved game (localStorage), validated on load
  levels/
    types.ts            What a level is (LevelDef): background, props, boss, texts
    rome.ts             Level 1: Trevi-style fountain, café tables, Lady Bufala
    milan.ts            Level 2: monument, metro entrance, vedovelle, camicie verdi, Il Buffone di corte
    amsterdam.ts        Level 3: canal, windmill, fatbike thugs, rush hour, wind, The Polder Devil
    paris.ts            Level 4: carousel, Morris columns, café tables, sanisettes, the métro, riot police, rain, casseurs, Mister Rancid
    berlin.ts           Level 5: Brandenburg Gate, Wall segments, U-Bahn entrance and train, döner stand, sound systems, skinheads, megaphones, techno, rising walls, Der Maler
    washington.ts       Level 6: obelisk, rally stage and speakers, taco truck, news vans, cherry trees, militia, cap shouters, TV spotlights, the rally, The Headline Slime
    datacenter.ts       Level 7 (the finale): server racks, vents, the crew (bots, trolls, robodogs, likes, drones) arriving wave by wave, six waves, The Algorithm
    ending.ts           The ending: the datacenter shut down, the montage, the map turning green, home, the pizzeria, HELLO, LUIGI.
    index.ts            The level list and the run's progress (current level, carried score)
  game/
    Game.ts             One play of a level: builds and runs the systems, scoring, game over
    GameContext.ts      What every system can reach (the other systems + a few actions)
    City.ts             Background and its moving bits (backdrop), props and their solid parts, the canal (water + bridge routing), colour coming back
    Hud.ts              Score, wave, hearts, banners
    Player.ts           Luigi: move, aim, throw, get hurt
    TouchControls.ts    Phone controls: two thumbsticks, moka / Nonna / ride / pause / sound buttons
    Vehicles.ts         Scooters and the auto blu: random free parking, riding, crashing
    Hideouts.ts         Amsterdam's krul urinals, Paris's sanisettes, the datacenter's Incognito pods: hide for up to 5 s, the Haters lose you
    Boats.ts            Amsterdam's boats on the canal: under the bridges, sink when hit
    Crossing.ts         Traffic racing along the bottom lane: Rome's motorcade, Milan's tram, Amsterdam's rush hour, Paris's métro, Berlin's U-Bahn
    Fog.ts              Milan's nebbia: only a circle around Luigi stays clear (its veil is reused by the power cuts)
    Wind.ts             Amsterdam's gusts: pizzas drift sideways
    Rain.ts             Paris's rain: wet cobbles (Luigi slides), puddles that splash
    TearGas.ts          The riot cops' tear-gas canisters and the clouds they leave
    Casseurs.ts         Paris's third side: they run across, brawl with the riot police, leave burning barricades
    Techno.ts           Berlin's techno: four kicks count in (pulse rings), then the drop: the Haters rush
    RisingWalls.ts      Berlin's concrete walls: rise out of the square (never on anyone), stand a while, sink
    Spotlights.ts       Washington's TV spotlights: Haters in a beam are on air (pizzas bounce off, faster, louder)
    Rally.ts            Washington's rally: speaker stacks blast fans of insults; pizzas knock them out for a while
    ServerRacks.ts      The datacenter's racks: cover that topples over (crushing whoever is under it) and overheats (a pizza cools it)
    PowerCuts.ts        The datacenter's power cuts: lights out but a circle round Luigi, the Haters' eyes glowing
    Vapour.ts           The datacenter's cooling vapour: clouds out of the floor vents
    Fireworks.ts        The fatbike thugs' rockets and bangers
    enemies/
      Enemies.ts        Spawning, hits, insults, the pigeon poof
      behaviors.ts      How each kind moves: walker, charging cop, shouting hoodie, fatbike rider, shielded riot cop, robodog sprinter, like swarm, drone flyer
      steering.ts       Walking around props
      EnemyState.ts     Typed per-enemy state
    Waves.ts            Wave flow, wave mix, then the boss
    BossFight.ts        Creates the level's boss and wires its fight
    PowerUps.ts         Moka bomb, chili / garlic rapid fire
    Combo.ts            Kill streak multiplier
    Nonna.ts            Nonna special attack and her meter
    HeartPickup.ts      Extra life now and then
    GroundItem.ts       An item lying on the ground (blinks, expires, picked up)
    Shadows.ts          Ground shadows
    animation.ts        Facing / walk animation, depth by y, hit flash
    pool.ts             Reusing sprites from Phaser groups
  entities/bosses/
    FinalBoss.ts        Abstract base: the rules every final boss shares
    LadyBufala.ts       Rome's boss: posters, mouth, flyers, tentacle slam
    PolderDevil.ts      Amsterdam's boss: wings, fiery mouth, fireballs, fire lines, imps
    MisterRancid.ts     Paris's boss: press microphones on his gold lectern, boasting mouth, uranium in hand, radioactive clouds, gold coins
    DerMaler.ts         Berlin's boss: concrete slabs on his tank, the crack, brushes from the cannon, grey flood, paint buckets
    HeadlineSlime.ts    Washington's boss: phones in its goo, the mouth, angry posts, fake-news banners, static burst
    Algorithm.ts        The finale's boss: orbiting firewall shards, the reboot core, binary code spelling words, it learns Luigi's moves, hologram replays
    IlBuffone.ts        Milan's boss: balloons, red nose, cream pies, pie rain, decoys
    attacks.ts          Ground attacks bosses can use: tentacle slam, pie rain, fire line, mic blast, radioactive clouds, gold coins, grey flood, paint buckets, fake-news banners, static burst
  art/
    pixels.ts           Shared pixel helpers: colours, canvas, outline, grey
    sprites.ts          Characters and items as text pixel grids + palette
    nonna.ts            Nonna and her slipper
    powerups.ts         Moka, chili, garlic
    props.ts            Scooters, auto blu, café table
    city/piazza.ts      The square every city shares (façade line, manholes, inlaid name)
    city/rome.ts        Rome skyline + sampietrini, the fountain
    city/milan.ts       Milan skyline + tram, granite slabs, monument, metro entrance, vedovelle
    city/amsterdam.ts   Canal houses, brick paving, canal with bridges and a houseboat, bike lane, cyclists, windmill
    city/paris.ts       Haussmann buildings, Eiffel Tower, Notre-Dame on fire, the Seine, fan cobbles, carousel, café table, Morris column, sanisette, barricade, the métro and its track
    city/berlin.ts      Prefab blocks, the TV tower, the Victory Column, stucco buildings, granite slabs and mosaic cobbles, Brandenburg Gate, Wall segments, U-Bahn entrance, the yellow U-Bahn train and its track, döner stand, sound system
    city/washington.ts  Glass towers with giant screens, the domed building, stone buildings, granite slabs with diamonds, brick sidewalks, obelisk, rally stage and speakers, taco truck, news van, cherry tree
    city/datacenter.ts  Server hall: racks, coolers and their fans, the video wall of the six cities, the floor with its ring and vents, standing and fallen racks
    crew.ts               The datacenter's crew: bot, troll, robodog, drone, like
    bosses/algorithm.ts   The Algorithm, its firewall shards, the strings of binary code and their letters, the reticle, holograms
    fatbike.ts            Fatbike thugs, rockets, bangers
    bosses/polderDevil.ts The Polder Devil, his wings, fireballs
    bosses/misterRancid.ts Mister Rancid, his gold lectern, press microphones, uranium, gold coin
    bosses/derMaler.ts  Der Maler and his tank (cannon loaded / fired), concrete slabs, brush, paint bucket
    bosses/headlineSlime.ts The Headline Slime, its phones, the angry post
    bosses/common.ts    Boss moods, glowing weak spot
    bosses/ladyBufala.ts  Head, body, tentacles, posters, flyers
    bosses/ilBuffone.ts   Clown-fish, balloons, pie
    bosses/marbleColossus.ts An unused boss mockup (The Marble Colossus), not in the game
    story.ts              Backdrops of the story snapshots (Calabria, pizzeria, election boards, the ending's monitor room) and the ending's green map pin
    map.ts                Title screen's map: Europe plus a US east-coast panel (places by longitude and latitude; the datacenter on the top edge)
    textures.ts         Turns all the art into Phaser textures and animations (at boot)
  hud/
    BossHealthBar.ts    Boss name, HP and armour icons
  scenes/
    BootScene.ts        Builds all textures
    MenuScene.ts        Title screen: Luigi and the map of his route
    EndScene.ts         THE END: final score, thanks, play again
    StoryScene.ts       The story before each city, as snapshots Luigi sends home
    GameScene.ts        Starts a Game, keys, pause
    PauseScene.ts       Pause overlay
    GameOverScene.ts    Game over / level complete / next level
public/fonts/           Press Start 2P pixel font + its licence (OFL.txt)
tools/
  preview-art.mts       npm run art:preview
  png.mts               Tiny PNG writer it uses
docs/
  GDD.md                Game design document
  ROADMAP.md            How the levels were built, and ideas for after 1.0
  PLAN-step5.md         The early polish checklist (archived: done, or done differently)
```

## Tweaking the game

- **Balance**: everything lives in `src/config.ts`: Luigi (`PLAYER`), enemy HP, points and speed
  (`ENEMY_KINDS`), the difficulty curve (`WAVE_CURVE`), the boss (`BOSS`), power-ups,
  combo, Nonna, vehicles. City twists have their own groups too: Milan's fog is in its level,
  Rome's boss has `MIC_BLAST`, Milan's `PIE_RAIN` and `JESTER_DECOYS`, Amsterdam has `FATBIKE`,
  `HIDEOUT`, `BOATS` and its boss's `FIRE_LINE`; Paris has `SHIELD_COP`,
  `TEAR_GAS`, `RAIN`, `CASSEURS`, and its boss's `RANCID`, `FALLOUT_CLOUD` and `GOLD_COIN`; Berlin
  has `TECHNO`, `RISING_WALLS`, and its boss's `MALER`, `GREY_FLOOD` and `PAINT_BUCKET`; Washington
  has `SPOTLIGHTS`, `RALLY`, and its boss's `FAKE_BANNER` and `STATIC_BURST`; the datacenter has
  `LIKE_SWARM`, `DRONE`, `SERVER_RACKS`, `POWER_CUTS`, `VAPOUR` and its boss's `ALGORITHM`. A level
  can have more waves than `WAVES.beforeBoss` (`waves`) and bring kinds in later (`enemyFrom`).
- **Who comes in each city**: `enemyMix` in the level file (`src/levels/rome.ts`, `milan.ts`, `amsterdam.ts`, `paris.ts`, `berlin.ts`, `washington.ts`, `datacenter.ts`).
- **A new city**: draw its pavement and skyline in `src/art/city/`, register the background in
  `src/art/textures.ts`, write a level file in `src/levels/`, add it to `LevelId`, `LEVEL_IDS`
  (`src/urlOptions.ts`), `LEVELS` and the map's `MAP_PLACES`, link it with `next`, and write its
  texts in both locales (the full list is in `CLAUDE.md`).
- **A new boss**: extend `FinalBoss` (see `LadyBufala.ts` or `IlBuffone.ts`), draw it in
  `src/art/bosses/`, and point the level's `boss.create` to it.
- **Art**: edit the character grids in `src/art/sprites.ts` (one letter = one pixel, colours in
  `PALETTE`), then run `npm run art:preview` to check them without starting the game.
- **Text**: add or change keys in both `src/locales/en.json` and `src/locales/it.json`
  (a misspelled key is a type error).
- **Sound**: each effect is a small recipe in `sfx` in `src/audio.ts`; the tune is in the
  `MELODY` and `BASS` arrays. Volumes: `MUSIC_VOL`, `SFX_VOL`.

## Design

See [docs/GDD.md](docs/GDD.md). All enemies and bosses are original, fictional characters.

## License

**Source available, noncommercial.** The game is under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md): you may play it, read the code, change it and
share it for any noncommercial purpose. Selling it, or using it in anything sold, is not allowed;
the commercial rights stay with the author. The pixel font has its own licence (SIL OFL,
`public/fonts/OFL.txt`).

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md), including the content rules and
the licence you grant with a contribution.

