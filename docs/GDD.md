# The Furious Pizzaiolo — Game Design Document (v1.0)

Title: **The Furious Pizzaiolo** (English) / **Il Pizzaiolo Furioso** (Italian).

> Status: **the whole game is playable**: seven levels (Rome, Milan, Amsterdam, Paris, Berlin,
> Washington, the secret datacenter), then the ending.
> Last update: 2027-01-01. This document describes what is built (✅) and ideas for later (🔜).

## 1. Pitch
A cartoon pixel-art action game. Luigi, a Calabrian pizzaiolo, travels across Europe, over the
ocean to Washington and at last to a secret datacenter at the North Pole to fight **the Haters** (IT: *gli Haters*): fictional racists and nationalists who hate anyone from
elsewhere and turn every city grey. Each city plays differently. The Haters divide, Luigi unites,
and every victory brings the colour back to the city.

**Naming:** players see "the Haters" everywhere (story cards, ending, store pages). The first
story card in Rome says once what they are ("racists and nationalists"), so the meaning stays
clear. The code and these docs still say "racists" for the enemies internally.

## 2. Pillars
1. **Cartoon, not gore** — defeated enemies poof into pigeons and fly away.
2. **Colour comes back** — cities start grey under the Haters and regain colour as Luigi frees them.
3. **Variety** — every level plays differently.
4. **Culture as a weapon** — weapons come from Luigi's culture and from the allies he meets.
5. **Fiction, not real people** — enemies and bosses are original characters. No real people,
   lookalikes, nicknames or catchphrases; no real party symbols, insignia or lettering.

## 3. Decisions
| Topic | Decision |
|---|---|
| Engine | Phaser 4 (Vite + TypeScript) |
| Tone | Cartoon satire |
| Visual | Pixel art, "fumetto" style (big heads, thick outlines), ¾ view |
| Resolution | Art drawn at 480×270, shown at 960×540 (×2) |
| Assets | All art and audio generated in code; one bundled font: Press Start 2P (SIL OFL 1.1) |
| Language | English + Italian (all text in `src/locales/*.json`) |
| Platform | Browser: desktop (keyboard + mouse, or keyboard only) and phones / tablets (touch) |
| Publishing | itch.io (HTML zip, `npm run zip`) |

## 4. Story
Luigi leaves Calabria for a job in Rome, at his cugino's pizzeria. He believes the election
promises (safe streets, lower prices) and votes for them; they lied, prices doubled and the Haters
took over. *Basta!* He frees Rome, then goes where work and friends call him: a better-paid job in
Milan, an old friend's pizzeria in Amsterdam, and then the cugino's friends who need help: Margot's
crêperie in Paris, Ayla's döner stand in Berlin, Rosa's taco truck in Washington. Everywhere the
Haters want "only our food", and everywhere Luigi's pizzas sell out. At last the cugino traces all
the hate to one server: the Algorithm that amplifies it, in a datacenter at the North Pole. Then
home to Nonna, and a pizzeria of his own (the story cards: §6a; the ending: §6g).

## 5. Levels
| # | City | Theme | Gameplay | Who he helps | Boss | Status |
|---|---|---|---|---|---|---|
| 1 | **Rome** | Propaganda | **Top-down shooter**: the motorcade | His cugino (Il Magna Magna) | **Lady Bufala** | ✅ |
| 2 | **Milan** | Anti-southern prejudice, empty slogans | **Top-down shooter**: the tram, the fog, the metro | — (a better-paid job) | **Il Buffone di corte** (EN: The Court Jester) | ✅ |
| 3 | **Amsterdam** | Anti-immigrant | **Top-down shooter** with a canal and bridges: fatbikes, rush hour, wind, boats, urinals | An old friend (Pizzeria Gezellig) | **The Polder Devil** (IT: Il Diavolo del Polder) | ✅ |
| 4 | **Paris** | "Only real French food" | **Top-down shooter**: shielded riot police, the métro, rain, the casseurs, sanisettes | Margot (a crêperie) | **Mister Rancid** | ✅ |
| 5 | **Berlin** | A grey world, walls | **Top-down shooter**: the U-Bahn, techno drops, rising walls | Ayla (a döner stand) | **Der Maler** (EN: The Painter, IT: Il Pittore) | ✅ |
| 6 | **Washington** | The media machine | **Top-down shooter**: TV spotlights, the rally | Rosa (a taco truck) | **The Headline Slime** (IT: La Melma dei Titoli) | ✅ (boss look pending approval) |
| 7 | **The secret datacenter** (North Pole) | The source | **Top-down shooter**, the finale (6 waves): toppling racks, power cuts, vapour, overheating servers, Incognito pods | — | **The Algorithm** (IT: L'Algoritmo; replays every boss's attack) | ✅ |

Level 7 is described below (§6g).

## 6. Rome (built)

### 6.1 Flow
Menu → story cards → 5 waves → boss → **Level complete** (*Next: <city>*, the score carried over)
or **Game over** (retry the level, or the boss, or back to the menu). Every city has 5 waves; the
datacenter has 6 (the level's `waves`).

### 6.2 Setting
A Roman piazza. Backdrop: **Rome's skyline seen from a hill** (inspired by the classic panorama):
blue sky with puffy clouds, distant hills, a clear **Colosseum** on the left with brick ruins beside
it, a Romanesque **bell tower**, cypresses and umbrella pines, layered terracotta rooftops, a big
**baroque dome** on the right, and treetops along the bottom. A travertine sidewalk and *sampietrini* cobblestones, three cast-iron manhole covers (decoration only), and **SPQR** inlaid in
travertine in front of the fountain. Props: a free-standing **Trevi-style fountain**
(Baroque façade, sea god on a shell in the central niche, rocks with waterfalls, wide basin; animated
water) in the middle of the square, café tables with striped parasols along the sidewalk, two
parked scooters (mint and red, no brands). **Props are solid:** their footprint blocks Luigi,
enemies, pizzas, insults and the boss's flyers, so they work as cover. Enemies steer around them;
a charging cop that hits one crashes and is dazed longer. Lady Bufala (head and tentacles) never overlaps a prop: she rises
above the fountain to get past it, and is pushed sideways out of anything else.

**Rideable scooters ✅:** next to a parked scooter, press Space twice quickly to get on. Luigi rides
1.7× faster and can still throw pizzas. The first hit breaks the scooter instead of costing a heart,
and Luigi is back on foot. A new scooter (random colour: mint, red, sky blue, yellow, orange, cream)
appears in a random free spot 15–25 s after one is used (never on a prop, a urinal, another
vehicle, the canal, the traffic lane or an entrance; the first one too); at most 2 parked. Tuning: `SCOOTER` in config.

**Auto blu ✅:** the dark-blue official car of the privileged (generic sedan, no brand, blue light on
the roof; navy or midnight). Same controls and speed as the scooter, Luigi visible through the
window, but it **takes 2 hits**: the first dents it and it starts smoking, the second destroys it.
Not there at the start (only one scooter is): it first appears after 30–45 s, at most one at a
time, and a new one 30–45 s after it's used. Tuning: `CAR`. Enemies from the top step out of the
Colosseum arches.

**Colour comes back:** the piazza starts at 10% colour; each cleared wave restores more; defeating
the boss restores it fully.

### 6.3 Luigi
- Red bandana, moustache, white pizzaiolo shirt, green neckerchief (red-white-green).
- 5 hearts; 1.5 s invulnerability after a hit (flash), red flash + knockback when hurt.
- Clearing a wave gives back 1 heart (up to 5), on top of the hearts that appear now and then.
- Weapon ✅: **spinning pizza** (4 per second, straight line).
- **Power-ups ✅** (dropped by defeated racists: cop 20%, hoodie 12%, others 6%; one on the ground
  at a time, blinks and vanishes after 8 s):
  - **Moka pot:** Luigi carries up to 3 (HUD icons under the hearts). M / right-click drops it at his
    feet: it bubbles for 0.7 s, then a coffee blast defeats every racist within 150 px and washes
    away insults and flyers. Does not hurt Lady Bufala.
  - **Peperoncino / garlic:** for 5 s Luigi throws chilies / garlic bulbs instead of pizzas, about
    3× faster (bar over his head). Same damage as a pizza.
  - Tuning: `POWERUPS`.
- **Combo ✅:** kills less than 2.2 s apart chain into a combo: ×2 at 3 kills, ×3 at 6, ×4 at 10,
  ×5 at 15, with callouts (BRAVO!, MAMMA MIA!, CHE SPETTACOLO!, LEGGENDARIO!). Score per kill is
  multiplied. HUD counter + timer bar under the score; losing a heart ends it. Tuning: `COMBO`.
- **Nonna special ✅:** a meter (under the mokas) filled by 20 kills (pizza or moka). When full, N:
  Nonna runs across the square (about 3 s) swinging her slipper; racists freeze in fear and each one she passes
  is slapped out (PAF! SBAM!), with combo points. Clears insults and flyers; Luigi is safe while she
  runs; Lady Bufala is not hurt. Her own kills don't refill the meter. Tuning: `NONNA`.
- **Heart pickup ✅:** while Luigi is missing a life, a heart appears now and then (every 15–25 s)
  in a free spot of the square. Walk over it: +1 life (up to 5). It blinks and vanishes after 9 s.
  Tuning: `HEART_PICKUP`.

### 6.4 Controls
| Action | Mouse + keyboard | Keyboard only |
|---|---|---|
| Move | WASD | Arrows |
| Aim | Mouse | Direction of movement |
| Throw | Click | Space |
| Use a moka (area bomb) | Right-click or M | M |
| Nonna special (when the meter is full) | N | N |
| Pause | Esc / P | Esc / P |
| Ride a scooter / auto blu (next to it) | Space ×2 | Space ×2 |
| Mute | V | V |
| Language (menu) | L | L |

Full screen: the browser's own, or the full screen button on touch screens (not on iPhones).
On phones and tablets: two thumbsticks (left moves, right aims and throws while held) and
buttons for moka, Nonna, RIDE, pause and sound. On phones the screen widens to the phone's
shape and the controls rest in the strips beside the arena, so the thumbs never cover the play.

### 6.5 Enemies (all fictional, all shaved heads)
Share = Rome / Milan (each level has its own mix, `enemyMix` in `src/levels/`).

| Type | Look | HP | Points | Share | Behaviour |
|---|---|---|---|---|---|
| Riot cop | Helmet (visor up), baton; blue/black or black with red trouser stripes | 3 | 30 | 10% / 10% | **Charger + pepper spray:** within ~280 px, stops, shows "!" and trembles (0.55 s), then charges in a straight line to where Luigi was; dazed afterwards. Within ~130 px, shakes the can (0.45 s) and sprays an orange cone (reach 125 px, ±24°) that hurts Luigi |
| Black hoodie | Bulky hoodie, white drawstrings, red print | 2 | 20 | 30% / 20% | **Shouter:** keeps ~230 px away, circles Luigi, shouts insults (grawlix speech bubbles) every ~2.4 s; pizzas pop the bubbles |
| Black shirt | Slim, short sleeves, buttons, belt | 1 | 10 | 30% / 30% | **Walker:** straight at Luigi |
| Tattooed (Rome only) | Bare torso with blue ink | 1 | 10 | 30% / — | **Fast walker:** 1.5× speed |
| Camicie verdi (Milan only) | Green shirt, viking-style helmet with two horns (no emblems) | 2 | 15 | — / 40% | **Slow walker:** 0.65× speed, but they come in crowds: 28 of Milan's 70 racists |

- Touching Luigi costs a heart (and removes that enemy); a speech bubble also costs a heart.
- Non-lethal hits: white flash + knockback.
- Waves are an **exact mix** (shuffled; the last kind of the mix takes the rounding), growing 6 → 10 → 14 → 18 → 22 enemies, faster each wave.
- Wave clear bonus: 50 × wave number.
- Tuning: `ENEMY_KINDS`, `COP_CHARGE`, `COP_SPRAY`, `HOODIE_SHOUT` in `src/config.ts`.

### 6.6 Boss: Lady Bufala ✅
*Code: `entities/bosses/LadyBufala.ts`, a `FinalBoss` (the shared boss rules every level's boss builds on).*

**Who she is:** a liar who has been selling false promises for years. *Bufala* is Italian for a
hoax or fake news (and the buffalo mozzarella of a pizzaiolo's trade). Original character.

**Shouted promises:** every time she attacks she shouts one of her (original, fake) promises above
her head: "LOWER PRICES!", "SAFE STREETS!", "FREE PIZZA FOR EVERYONE!", "TRUST ME!"…

**Look:** an original character — a giant floating **concrete head** with **hair made of torn
propaganda posters**, a furious screaming expression (feminine features: arched brows, lashes,
lipstick), glowing yellow eyes, on a small body with **six octopus tentacles**. Cracks spread across
the face as it takes damage; expressions switch between snarling, screaming and hurt. When she
shouts she's at her angriest: eyes wide open with pinprick pupils, thick knotted brows, deep
furrows, a wrinkled snarling nose and a huge open mouth.

**Rules**
1. Six posters are glued on its hair. Tear them off with pizzas (+5 each).
2. When a set is gone it glues on **a second set** (`BOSS.armorRounds = 2`).
3. Then the **mouth opens** and the weak spot glows inside for 3.5 s.
4. **One hit in the mouth defeats it** and completes the level (+1000). Miss the window and one set
   of posters grows back.

Every boss falls to **one hit on its weak spot** (`BOSS.hp = 1`), so every fight stays in its
first phase: where this document gives numbers "per phase" (3 / 4 / 5 waves…), only the first
applies unless `BOSS.hp` is raised. The same goes for her cracks, which spread with damage taken.

**Attacks**
- **Flyer volleys** spat from the mouth (fan of 3).
- **Ground attacks** every ~4.5 s, taking turns:
  - **Microphone blast:** she grabs a stage microphone, it squeals with feedback, a red cone
    glows from her mouth towards Luigi (aimed until the last moment), then sound waves fan out
    along it (3 / 4 / 5 waves by phase, a wider cone each phase). Step out of the cone to dodge.
    Tuning `MIC_BLAST`.
  - **Tentacle slam:** a red shadow marks where Luigi stands, a tentacle rises, then smashes down
    after 0.9 s. Keep moving to dodge.
- **Summons racists** from the start, never more than **3** on screen.
- Touching the head costs a heart.

The HUD shows a boss bar: name, HP and one icon per poster.

### 6.6b Rome's motorcade ✅
A road runs along the bottom of the square (white dashes, skid marks). Every 14–20 s a siren
sounds, the road flashes red and a "!" sign blinks on the side it comes from; 2 s later a
**motorcade of 3–4 auto blu** speeds through (very fast). It runs over everyone on the road:
racists are defeated (points × combo, they fill Nonna's meter), Luigi loses a heart and is thrown
off the road. Lure the racists onto the road just before it arrives. Vehicles don't park on it.

### 6.7 Game feel ✅
Tomato splats on hits, paper shreds on poster rips, dust puffs, floating score numbers, short
hit-stop on big hits and when Luigi is hurt, screen shake, soft shadows under characters, pause menu.

### 6.8 Audio ✅
Synthesised in code (Web Audio). Music: an original chiptune **tarantella** in A minor (6/8) with a
mandolin-like tremolo lead; the boss gets a faster, darker version. Effects for throws, hits,
defeats, rips, the boss's scream, slam warning and impact, jingles. Mute with V (remembered).

## 6a. The story: snapshots home ✅

Before each city (from the menu, or when moving on to the next city; not on a retry, not with
`?boss`), the story is told in **snapshots Luigi sends home**, dealt one at a time onto a
red-and-white pizzeria tablecloth. Each photo shows exactly what its caption says; the caption is
one or two short sentences, big and dark on the white frame, and the current snapshot is always
straight (older ones tilt away in a pile). A key or click: next snapshot → after the last, play.

| # | Rome | Milan |
|---|------|-------|
| 1 | Calabria: Luigi at the little train by the sea, off to Rome | Rome in colour again, pigeons (the freed racists); his pockets are empty |
| 2 | The pizzeria **Il Magna Magna** with his cugino: "everybody eats, nobody pays" | Milan with the tram: his cugino found him a better-paid job |
| 3 | Election boards: *Safe streets! Lower prices! We fix it all!* He believes it, votes | In the fog, the camicie verdi up from the metro |
| 4 | They lied: the grey piazza, the racists and Lady Bufala | Their boss, the Court Jester, with balloons |
| 5 | *Basta!* Luigi with his pizzas | "The ovens are hot." |

The slogans are generic on purpose: no real party's slogans ("Prima gli italiani" is one).
Backdrops: `art/story.ts` (Calabrian coast, pizzeria, poster boards); the rest is the game's own
art. Snapshots are data: `story` in each level; captions `story.*` in the locales.

### The ending ✅
After the last boss (The Algorithm) the win screen is replaced by **the ending**: seven snapshots
that look back over the whole trip, built from the route so they still fit when places are added
(`levels/ending.ts`):
1. The datacenter shut down (grey, The Algorithm dark).
2. and 3. A montage of the six cities freed, in colour (Rome, Milan, Amsterdam; Paris, Berlin,
   Washington).
4. The map with a pizza and a green pin on all seven places, Luigi back in Calabria.
5. Home in Calabria, Nonna waiting.
6. His own pizzeria, *Da Luigi*: everyone welcome, the oven always hot.
7. Months later, an old monitor in the pizzeria's back room turns on by itself and types
   **"HELLO, LUIGI."**

Then **THE END**: the final score (and "New record!"), thanks for playing, Luigi jumping for joy
under a rain of pizzas, *Play again* / *Main menu*. The saved game is cleared. `?ending` in the
address plays it straight away.

## 6b. Milan (built)

Level 2 uses Rome's rules: 5 waves, colour comes back, the same enemies, vehicles, power-ups, combo
and Nonna. The score made in Rome carries over. Winning Rome offers **Next: Milan**, and so on down the
route (each level's `next`). Retrying after a game over replays the same level, with the
score it started with. **Boss checkpoint ✅:** lost at the boss, you can retry straight from the
boss (full hearts, the score you had when it arrived) or the whole city; the save keeps the
checkpoint, so *Continue* starts at the boss too.

- **Skyline** (`art/city/milan.ts`): sunset sky; skyscrapers on the horizon (a spire tower, two
  green "vertical forest" towers, a twisted tower, a curved crown); rooftops over house fronts painted in *i colori di Milano* (coral, red, burgundy, mustard, mint, sky blue, blush, white); a modern building clad in coloured glass panels next to the Duomo; the Galleria's
  triumphal arch with its glass dome on the left; the Duomo's marble façade with a forest of spires
  and the golden statue on top on the right; an orange tram under its overhead wire in front of the houses.
- **Pavement:** big granite slabs instead of sampietrini, crossed by pale stone bands that draw
  big panels with a pink-and-grey lozenge in each (Piazza del Duomo style); **UÈ FIGA** (the Milanese "hey, man!") inlaid in travertine.
- **Vedovelle** instead of the café tables: 5 of Milan's green cast-iron drinking fountains
  (dragon-head tap, water always running into a grate), solid, clear of the vehicle parking spots.
- **The tram:** rails run along the bottom of the square. Every 16–22 s the bell rings ("ding
  ding"), the line flashes and a "!" sign blinks; 2 s later a long articulated orange tram (three sections, like the Jumbo trams in Piazza del Duomo) rolls through,
  slower than Rome's motorcade but much longer, alternating direction. Same rules: it runs over
  racists and Luigi alike.
- **Nebbia (fog), waves 3–5:** a milky fog rolls in ("NEBBIA!") and Luigi only sees clearly in
  a circle around himself (racists' insults still show through). It lifts when each wave is
  cleared, and never covers the boss fight.
- **Metro entrance:** stairs going down behind a granite parapet with iron railings, under a red
  "M" sign. It is solid, and about 30% of the racists come **up the metro stairs** instead of
  walking in from the edges (not while Luigi stands right in front of it). Rome has no such entrance.
- **Centrepiece:** the equestrian monument to Vittorio Emanuele II on its pedestal (bronze relief
  band, stone lion at the base). It is solid, like the fountain.
- **Boss: Il Buffone di corte** (English: *The Court Jester*; `entities/bosses/IlBuffone.ts`): an original grotesque clown head (rolled-up eyes
  under heavy lids, wild bushy brows, waxed curly strongman moustache, big pouting lipstick mouth,
  sagging jowls, a wart, gap teeth and sweat when he shouts, red nose, frizzy orange hair, tiny hat)
  on a fat spotted fish body with a flapping tail. Same fight as Lady Bufala:
  - **Balloons** (6, 2 rounds) are the armour: pizzas pop them.
  - Then the **red nose** is the weak spot (one hit, like every boss).
  - He throws **cream pies** and shouts **endless absurd lists** (`buffone.shout.1..15`).
  - **Pie rain** (his ground attack, instead of Lady Bufala's tentacle slam): 4 / 6 / 8 pies per
    phase fall from the sky, one aimed at Luigi and the rest around him; a growing shadow with a
    red ring shows where each one lands (1 s).
  - **The shell game:** when his nose is exposed he bursts into confetti and splits into three,
    which swap places a few times and then wait ("Which one is real?"). The copies' noses flicker
    and they cast no shadow; a pizza pops a copy (+5, "PFFT!"). The window is longer than Lady
    Bufala's (5.5 s). Hit the real nose and the copies vanish.
  - Calls racists in, and rises over the monument instead of passing through it.
  - Like every boss, he is fictional: no real face, name, catchphrase or quote.

## 6c. Amsterdam (built)

A canal-side square under a cloudy sky: narrow gabled canal houses (step, bell, neck and spout
gables, white frames, hoisting beams), elms and parked bikes along the sidewalk, a church tower
with a green spire, red-brown brick paving, the GODVERDOMME inlay (the Dutch "goddammit"), a red bike lane at the bottom.
**A windmill** turns in the middle of the north quay (solid at its base: cover).

- **The canal** crosses the square, with a houseboat and two bridges (white railings, flower
  boxes, lamps). Nobody walks into the water; pizzas and insults fly over it. Racists on the
  other side walk to the nearest bridge and cross. A charging cop that misses runs straight into
  the canal: SPLASH!
- **Fatbike thugs** (40% of Amsterdam's racists; mix: fatbikes 40%, blackshirts 25%, hoodies 20%,
  cops 15%): far-right street thugs in balaclavas and black-and-white jackets (no symbols), with
  generic racist shouts. They ride fast in wide curves around Luigi, keep off the canal, and every
  few seconds fire a **rocket** at Luigi (red ring where it lands) or drop a **banger** behind them
  (fizzes, then bangs). First hit: CRASH! off the bike (it skids away, into the canal if it's
  there); on foot with the balaclava askew, slower; second hit: pigeon. Tuning: `FATBIKE`.
- **Rush hour** on the bike lane (the crossing): after two bike bells, a pack of 5–8 cyclists
  (omafietsen, and a bakfiets full of tulips) sweeps the lane every 10–15 s.
- **Wind** from wave 3: gusts of 3.5 s every 5–8 s push pizzas and insults sideways (banner
  "← WIND!" / "WIND! →", white streaks). Walking or riding straight into a gust is slower (×0.7,
  Luigi kicks up dust leaning into it), with it a bit faster (×1.15), across it unchanged: Luigi,
  the racists and the fatbikes alike. Calm between waves and for the boss. Tuning: the level's
  `wind` (`strength`, `against`, `along`).
- **Boats ✅** on the canal, one lane each way, every 7–12 s (2 at most), passing under the
  bridges, drawn in ¾ view like the square (you see inside them), with a reflection, foam at the
  bow and a V of wake behind: a varnished wooden **rowboat** (one racist in a balaclava at the oars; 1 hit), a white
  **sloop** with navy cushions and an outboard (two racists who shout insults at Luigi; 3 hits) and the **tour boat** under its glass roof, full of tourists
  (6 hits). Pizzas thunk into them (they also block shots across the canal); enough hits and
  GLUG GLUG, it tilts and sinks. A racists' boat scores (20 / 50, × the combo; Nonna's meter) and
  its crew flies off as pigeons. The tour boat gives nothing: the tourists ("OH NEE!") swim to
  the quay in orange life rings. Tuning: `BOATS`.
- **Krul urinals ✅** (2, where the manholes were): the green cast-iron curl screens. Walk into
  the way in and Luigi hides inside (hat over the rim, trousers and shoes in the gap below, an
  innocent whistle). Nobody can see or hurt him; the racists lose him ("?") and search the
  square, and they don't throw or shout at him. A ring above it counts down: he comes out by
  himself after 5 s (flush, "AAAH!", a moment of blinking safety), or earlier by throwing. Then
  that urinal is busy for 10 s (darker). Tuning: `HIDEOUT`.

### Boss: The Polder Devil (IT: Il Diavolo del Polder) ✅

A tall, gaunt grey-faced devil straight out of Amsterdam's torture museum: long white hair, black horns,
yellow slit eyes (glowing orange when angry), a thin cruel smile. Long black leather robe with
crossed straps and iron buckles, a chain and a hook at the waist, broken shackles on his wrists,
pointed boots, a tail.
Original character: no resemblance to any real person, no real quotes.

- **Armour: his blood-red gargoyle wings**, 3 pieces a side, flapping. Pizzas smash them off. Wherever he moves he leaves blood stains on the ground, which dry and fade.
- **Weak spot: his mouth.** With the wings gone he stops and takes a deep breath (chest
  swelling), the mouth open and glowing: hit it.
- **Fireballs** in volleys; **fire line** (ground attack): a line across the square through Luigi
  glows for 1 s, then bursts into flames (a cross from phase 2, three lines in phase 3); tuning
  `FIRE_LINE`.
- **Imps** (duiveltjes) come out under him instead of ordinary racists.
- Shouts: "This is MY polder!", "Tolerance is for losers!", "Raise the dykes, keep them out!",
  "One flag, one tulip, one people!", "Burn the bridges!", "My windmills, my rules!",
  "Diversity? Never heard of it!", "Make the Netherlands mine again!"

### Story
Milan is free; an old friend opens a pizzeria in Amsterdam → canals, bikes, "here everybody is
welcome" → Pizzeria Gezellig sells out → the fatbike thugs arrive → the Polder Devil.
Milan's win screen now leads on to Amsterdam, and Amsterdam's on to Paris.

## 6d. Paris (built)

A square on the Seine under a grey sky. Across the river, a row of **Haussmann buildings**
(cream stone, wrought-iron balconies, zinc mansard roofs with dormers and chimney pots, arcades
on the ground floor), the **Eiffel Tower** (four legs and the arch, three platforms) and
**Notre-Dame**, its west front facing us (the two towers with their twin belfry openings, the
open gallery, the rose, the gallery of kings, three portals), **its roof and spire on fire**
behind it (the flames wave: 4 frames over the skyline, the level's `backdrop`) under a plume of smoke; a tour boat on the Seine; on our quay
the bouquinistes' green boxes and lamp posts. Grey granite cobbles laid in fans (*pavés en
éventail*) and the **OH LÀ LÀ, PUTAIN** inlay. Props (solid, cover): an old **carousel** in the
middle (striped roof, gold finial, no flag; the horses go up and down), two **Morris columns**
(wordless posters), four **café terrace tables** with rattan chairs.

- **The métro** (the crossing) runs on rails set into the cobbles along the bottom lane: an
  old-style three-car train (dark green, red middle car, no lettering or logos). Every 15–21 s
  the door buzzer and a falling two-note chime sound, the lane flashes, and 2 s later it rattles
  through, left and right in turn, running over whoever is on the rails (Haters score).

- **Enemies** (mix: berets 52%, cops 18%, hoodies 18%, shielded riot police 12%):
  - **Berets**: Haters in striped shirts and black berets (no symbols); quick walkers (×1.15).
  - **Shielded riot police** (3 hits, 35 pts): all black, a big see-through shield (no
    lettering, no insignia). The shield turns slowly toward Luigi (1.3 rad/s), so pizzas from
    the front bounce off ("tink"): run round him and hit his side or back. Within ~320 px he
    now and then lowers the shield ("!", 0.5 s: hit him now) and lobs a **tear-gas** canister
    where Luigi stands (a ring marks it); a pale cloud hangs there for 2.6 s and hurts Luigi's
    feet. Tuning: `SHIELD_COP`, `TEAR_GAS`.
- **Rain** from wave 3, to the end of the level (boss included): a grey-blue veil, slanted
  drops, ripples, puddles that splash when Luigi runs through them. On the wet cobbles Luigi
  **slides**: his speed follows the keys a little late, so he drifts when he turns or stops.
  Tuning: the level's `rain`, `RAIN`.
- **Les casseurs** (a third side, *not* Haters, outside the waves): from wave 2, every 20–30 s
  a band of 3–5 masked casseurs in black hoodies with backpacks runs across the square, their
  leader **Le Révolutionnaire** (red beret) in front shouting silly lines ("Down with
  everything! Home by eight, Maman's making gratin."). Any riot cop in their way gets into a
  brawl ("BAGARRE!") and is left dizzy; halfway across they put up a **burning barricade** for
  6.5 s that hurts Luigi and burns racists who walk into it (lure them in). They barge Luigi
  aside without hurting him; a pizza sends one home (+5). Tuning: `CASSEURS`.
- **Sanisettes ✅** (2): Paris's self-cleaning public toilets, with a sliding door on the side,
  a green light (free) and a red one (busy). They work like Amsterdam's urinals: Luigi hides
  inside for up to 5 s, the racists lose him and search the square. Tuning: `HIDEOUT`.

### Boss: Mister Rancid ✅

A pompous nationalist who holds every attack like a televised press conference. Round, ruddy
face with jowls and a double chin, a dark lacquered comb-over swept into a crest, **huge
electric-blue mirrored aviators**, an enormous grin with **one gold tooth**; an elegant
royal-blue suit with satin lapels and padded shoulders, a crimson cravat, a carnation and a
pocket square. He speaks from behind a **solid-gold press lectern**, fluted and gleaming, with two
microphones and an "on air" light. The humour comes from his vanity and hypocrisy.
Original character: no resemblance to any real person, no real quotes or slogans.

- **Armour: six reporters' microphones** clamped on his gold lectern, pointing up at him, each
  with a coloured TV cube (red, blue, white, yellow; no logos, no letters). Pizzas knock them off
  with a squeal of feedback; when they come back, "More journalists!" (two sets, as for every
  boss). With no microphone left nobody is listening, and he boasts anyway: the weak spot.
- **Weak spot: his mouth**, when he stops and boasts, mouth wide open, the gold tooth glinting.
- **Volleys of uranium:** he holds a glowing chunk of uranium (a cartoon green rock with a sickly
  glow) up in his right hand, showing it off; he throws it at Luigi from there, leaving a green
  trail. His hand stays empty for a moment, then a new chunk pops into it (`RANCID.rearmMs`).
- **Ground attacks**, taking turns: **radioactive clouds** (green rings, then glowing, pulsing
  clouds with a Geiger counter crackling, that hurt while Luigi stands in them; 2 / 3 / 4 per
  phase; `FALLOUT_CLOUD`) and **giant gold coins** with his own aviators on them, rolling across
  the square along lanes that flash yellow first (1 / 2 / 3 lanes; sidestep them; `GOLD_COIN`).
- Minions: berets and hoodies (his fan club).
- Shouts: "Next question!", "No questions, only applause!", "My lectern is solid gold!", "Catch!
  It is only a little radioactive!", "Radioactive? I call it charisma!", "Crêpes? Too foreign!",
  "I invented the baguette!", "Fake news! My tooth is real gold!", "Smile for the cameras!",
  "Pizza is not invited!"

### Story
Amsterdam is free; the cugino's friend Margot needs help in Paris → the Eiffel Tower, the
Seine, café terraces → Margot's crêperie in Montmartre sells out of pizza-crêpes → the Haters
arrive: "Only real French food!" → Mister Rancid calls a press conference; Luigi brings the oven.
Paris's win screen leads on to Berlin.

## 6e. Berlin (built)

A wide grey square under a pale northern sky. On the skyline: rows of **prefab tower blocks**
(window grids, a few coloured balconies), the **TV tower** with its silver ball and red-and-white
antenna, the **Victory Column** far off on the left (red granite base, pillared hall, three gilded bands, the golden winged figure with her laurel wreath on top; no flag, no symbols), and a row of old pastel **stucco buildings** with a Späti (blue sign, lit window) and a
club's black door at street level, street trees along the sidewalk. Big **granite slabs** in
bands between strips of small **mosaic cobbles**, two manholes and the **SCHNAUZE!** inlay.
Props (solid, cover): the **Brandenburg Gate** in the middle (six sandstone columns, the frieze,
the attic with its reliefs, the copper chariot on top; no eagle, no cross, no flag): only its
columns are solid, so Luigi and the racists walk through its five passages. Four **leftover
segments of the Wall**, two on the left and two on the right, covered in colourful made-up murals (a grinning face, a heart, bubble shapes,
splashes, scribbled tags: no copies of real murals, no words); a **U-Bahn entrance** (white U on
a blue sign) the racists come up from (30% of them); **Ayla's döner stand** (striped awning, the
spit turning); two **sound systems** in the bottom corners, their woofers pumping.

- **Enemies** (mix: skinheads 50%, megaphones 23%, black shirts 15%, cops 12%):
  - **Skinheads**: shaved heads, olive bomber jackets with the orange lining showing on the sleeve
    pocket, bleached jeans, boots; no patches, no badges, no numbers, no symbols. Quick walkers
    that take 2 hits (×1.1, 15 pts).
  - **Megaphones**: a grey bomber jacket and a big red megaphone at their mouth; shouters (keep
    their distance, insults fly), 2 hits, 20 pts.
- **The U-Bahn** (the crossing) runs on a track in a gravel bed along the bottom lane: Berlin's
  bright yellow train, two cars with a black window band, sliding doors and a rounded cab (no
  lettering, no logos). Every 14–20 s the door beeps sound, the lane flashes, and 2 s later it
  rattles through, left and right in turn, running over whoever is on the track (Haters score).
  The rising walls never come up on the track.
- **Techno** from wave 2, to the end of the level (boss included): every 8–12 s the bass counts
  in, **four kicks** (~140 bpm), each sending a coloured **pulse ring** across the square from the
  speakers and flashing a ring at the feet of every racist (the warning: make room). Then **the
  drop**: a deep bass sweep, and for 2.6 s the racists **rush at ×1.6**, a ring under each of them
  on every beat and the square flashing in colour. Tuning: the level's `techno`, `TECHNO`.
- **Rising walls** from wave 3 until the boss comes (the standing ones sink when he rolls in): every 9–14 s a row of
  2–4 Wall segments **rises out of the ground** (first the slabs crack and dust puffs for 1.1 s,
  the ground rumbles), splits the square for 6–8.5 s, then grinds back down. While up it is a
  solid prop like any other: Luigi, the racists, pizzas and insults all stop
  on it (cover for you, cover for them). It never rises on anyone: the row is picked clear of
  Luigi, the racists, the props, the parked vehicles and the boss, and checked again when it comes
  up (if someone walked onto it, it stays down). At most two rows at once. Tuning:
  `RISING_WALLS`.

### Boss: Der Maler ✅

*Der Maler* (EN: **The Painter**, IT: **Il Pittore**): a huge, furious **pig** with beady angry
eyes, small tusks, tank goggles pushed up on his forehead and a small black **toothbrush
moustache**, popping out of the hatch of a toy-sized **war tank** (the head is far bigger than the whole tank: the surreal part) (grey-green, rivets, tracks;
no flags, no markings, no numbers, no symbols). His right arm is raised stiffly forward the whole
fight; in the other trotter he holds a palette with nothing but greys on it. A cartoon parody of
a dictator, in the tradition of Chaplin's *The Great Dictator*: he has no talent, and can only
paint the world white, grey and black. Luigi brings the colour back.

- **Armour: six grey concrete slabs** bolted on the tank (one right over the crack), daubed with
  his dull white, grey and black scribbles. A pizza cracks one off (concrete chunks, tomato and
  cheese); a fresh set slams back on, "More concrete!" (two sets, as for every boss).
- **Weak spot: the crack** in the tank's front plate (his "chest"): with the slabs gone the
  engine stalls, the tank shakes in place and the crack glows.
- **Volleys of brushes**, fired from the **tank's cannon** (a long steel barrel with a muzzle
  brake): a brush is loaded in the muzzle, then a boom, the barrel recoils and a puff of grey
  paint; the brushes spin and drip grey (`MALER.firedMs`).
- **Ground attacks**, taking turns:
  - **Grey flood** ("paints that close in"): the edges of the square glow grey and the safe strip
    around Luigi is outlined, then grey paint pours in from both sides and closes in, holds, and
    recedes. Standing in the paint hurts. The strip narrows per phase (`GREY_FLOOD`).
  - **Paint buckets**: giant tin buckets of grey paint fall where Luigi stands and around him
    (shadows and red rings first; 2 / 3 / 4 per phase); the splash hurts and leaves a harmless grey
    stain for a while (`PAINT_BUCKET`).
- Minions: skinheads and megaphones (his crew).
- Shouts: "GREY! EVERYTHING GREY!", "Colours are forbidden!", "My art is a masterpiece!", "One
  colour is enough: GREY!", "Döner? Far too colourful!", "Paint the sky grey!", "Critics? Paint
  them grey!", "Margherita? Too red, too green!", "Murals? Concrete! More concrete!", "OINK! Fire
  the brushes!"
- On defeat the burst is all colour: tomato, cheese, basil, gold.

### Story
Paris is free; the cugino's friend Ayla needs help in Berlin → the TV tower, the Wall's murals,
techno all night → at Ayla's döner stand Luigi's pizza-döner sells out → the Haters march in,
bomber jackets and megaphones: "No döner in our Berlin!" → Der Maler rolls in on a tank to paint
the city grey; the oven is hot. Berlin's win screen leads on to Washington.

## 6f. Washington (built)

A grand avenue at dusk in the media city. On the skyline: **downtown glass towers** full of warm
lit windows under a blue-to-pink dusk sky, several covered in **giant screens** (static and a red
alert bar with a big "!": no words, no logos), a row of **pink-brick mid-rises**, and in the
middle **the White House** from the south lawn (the rounded portico of columns, balcony, lit
windows, chimneys; lawn, hedge, a bed of red flowers, a fountain; no flag), with cherry trees in
bloom in front. Over its roof floats an **all-seeing eye** in a gold triangle (the level's
`backdrop`: it bobs and its rays pulse; no real organisation's emblem), and **three little UFOs**
glide back and forth across the sky, bobbing, their rim lights chasing (backdrops with a `drift`). The avenue is paved in big pale
**granite slabs** with a diamond inlaid in each slab down the middle, **red-brick** sidewalks on
both sides, two **gold medallions** in place of manholes (black stone, a gold pyramid and an eye
inlaid; no real organisation's emblem) and the **HOLY MOLY!** inlay. Props (solid, cover): the **white obelisk**
in the middle; the **rally stage** (a dark-skirted platform, a lectern with two microphones, a big
screen at the back showing a shouting mouth and static, pennants in plain colours: no flags, no
slogans); **Rosa's taco truck** (teal and white, a striped awning, chilli lights blinking); a
**TV news van** (satellite dish, a coloured stripe, no logo) and an **unmarked black van**
(tinted windows, whip antennas, no letters); two **cherry trees** on the bricks.
No crossing lane.

- **Enemies** (mix: militia 40%, cap shouters 22%, heavies 20%, black shirts 10%, cops 8%):
  - **Militia cosplay**: a plain black cap, the face covered by a dark neck gaiter pulled up over
    the nose (only the eyes show), a plain navy or black polo, coyote-brown tactical
    trousers with a belt of pouches, boots; or the whole outfit in woodland camouflage (olive,
    dark green, brown); no insignia, no agency names, no flags, no weapons.
    Walkers that take 2 hits (15 pts).
  - **Cap shouters**: a plain cap (blue or green, never red), a grey sweatshirt and a red
    megaphone; shouters, 2 hits, 20 pts.
  - **Heavies**: very big builds with a huge round belly (a 24-px-wide sprite drawn ×1.2, a wider
    body) in a white shirt, a plain orange cap and coyote or camouflage trousers; 30% slower than the
    others (×0.7), 4 hits, 30 pts.
- **TV spotlights** from wave 2 to the end of the level (boss included): the square dims a
  little at dusk and two beams sweep back and forth across it. A Hater whose feet are in a beam is
  **on air** (a red tally light blinks over his head): pizzas **bounce off** him ("ON AIR!"), he
  walks ×1.25 faster and shouts twice as often. Lure them into the shadows. Tuning: the level's
  `spotlights`, `SPOTLIGHTS`.
- **The rally** from wave 3 until the boss comes: two **speaker stacks** at the front corners of
  the stage. Every 7–10 s the rally starts ("RALLY!", feedback squeal), the speakers pump for
  1.4 s, then each working speaker blasts a fan of **5 insults** at Luigi (the stage and props are
  cover). Three pizzas **knock a speaker out** ("Unplugged!", +25): cracked, tilted, smoking,
  silent for 16 s; every speaker is fixed when a wave starts. While any speaker works, the giant
  **mouth on the stage screen chatters** (faster and wider while the speakers pump) and every
  working speaker sends out **rings of sound**; an unplugged one goes quiet, and with both out the
  mouth shuts (and for good once the boss arrives). Tuning: the level's `rally`, `RALLY`.

### Boss: The Headline Slime (look pending approval)

*The Headline Slime* (IT: **La Melma dei Titoli**): an original character, nobody's lookalike
(no hair, no tan, no suit, no human face). A floating blob of **acid-green goo made of melted
headlines**: scraps of newsprint half sunk in it, purple-black ink dripping off it, a ghostly
tail instead of legs, two mismatched googly eyes and a huge shouting mouth full of small teeth,
whose tongue is a **rolled-up newspaper**. Two stubby goo arms, raised in a rant.

- **Armour: six phones stuck in its goo**, all scrolling angry posts (made-up app, no logos).
  While armoured only the band of its eyes is solid to pizzas, so they reach the phones.
- **Weak spot: its mouth**, wide open once the phones are gone (it swells and shouts anyway).
- **Volleys of angry posts** (speech-bubble cards with an avatar and "!!") flung from its right arm.
- **Ground attacks**, taking turns:
  - **Fake-news banners**: lanes flash red with an arrow, then long red "FAKE NEWS!" banners sweep
    across the square (1 / 2 / 3 per phase, `FAKE_BANNER`). A light hit.
  - **Static burst**: a ring of static fills in where Luigi stands; caught inside when it bursts,
    his aim is scrambled for 2.6 s (throws veer up to 35°, he flickers blue). No damage
    (`STATIC_BURST`).
- Minions: militia, cap shouters and a few heavies (its followers).
- Shouts: "BREAKING: I'M ALWAYS RIGHT!", "Pizza? Unverified!", "Facts? Never heard of them!",
  "Like! Share! SHOUT!", "Tacos are a conspiracy!", "Read all about ME!", "The comments agree
  with me!", "Stop the presses: MORE OOZE!", "Calm down? Never! Outrage!", "Scroll! Scroll! Don't
  think!" (original lines: no real catchphrases).
- The mockup is in `art-preview/slime.png` (`npm run art:preview`).

### Story
Berlin is free; the cugino's friend Rosa needs help across the ocean → the white obelisk,
cherry trees, giant screens → Rosa's taco truck and Luigi's oven: pizza-tacos → the Haters hold
a rally, caps, megaphones, khaki: "No tacos on our avenue!" → the Headline Slime oozes out of the
screens; the oven is hot. Washington's win screen leads on to the secret datacenter. The title map
has a panel for the US east coast on its western side, past a break in the ocean, with
Washington's pin on it.

## 6g. The secret datacenter ✅

The finale, and the only level with no city to free. **Six waves** before the boss (the level's
`waves`; every city has five), and it reuses a lot: Milan's fog veil for the power cuts, Rally's
tall hit zone for the racks, the boss template and every earlier boss's ground attack.
Systems: `ServerRacks`, `PowerCuts`, `Vapour`; tuning in `config.ts` (`SERVER_RACKS`,
`POWER_CUTS`, `VAPOUR`, `LIKE_SWARM`, `DRONE`, `ALGORITHM`).

- **Look** ✅ approved (preview: `art-preview/cities.png`, art in `art/city/datacenter.ts`):
  - **Back wall:** rows of **server racks** (glass mesh doors, 1U units with green, amber, cyan and
    a few red LEDs, now and then a patch panel full of coloured cables, a blue or magenta status
    bar on top); **bundles of coloured cables** sagging from a ladder tray along the ceiling, under
    cold strip lights that throw cones of light down the racks; a big **cooling unit** at each end
    (a round fan, a blue readout, frost on its edges, cold air rising); and in the middle a
    **wall of six surveillance monitors**, each watching one of the cities Luigi freed in green
    night vision (the Colosseum, the Duomo, the canal houses, the Eiffel Tower, the Brandenburg
    Gate, the dome and the obelisk), a REC light on some, their green glow spilling on the floor.
    A cyan LED strip runs along the foot of the racks; hazard stripes keep you off the monitors.
  - **Floor:** dark raised tiles with perforated vent tiles glowing cold blue from below;
    **glowing circuit traces** (cyan, two in magenta) run in from the edges, with solder pads at
    their corners, to a **ring in the middle** where The Algorithm floats; four steel **floor
    vents** in the manholes' places (where the cooling vapour will hiss out); pools of cold light
    under the strips, **fog** drifting low, thicker at the front. The pavement word **SUDO HATE**
    (hate with admin rights) glows cyan instead of travertine (`inlayStyle`). In the game the
    room's four free-standing **server racks** stand on the floor as cover (see the twists).
  - **Grey version:** the room powered down (the colour fades in as it is freed, as in every city).
  - **Animation** (the level's `backdrop`): the LEDs blinking, the coolers' fans turning, the
    monitors rolling with static (the REC lights blinking), the ring in the floor pulsing.
  - No logos, no real company's name or kit.
- **Enemies** ✅ (five, all original, no symbols, no real product's look), brought in gradually
  (the level's `enemyFrom`: a kind is left out of the mix before its wave):
  - **Bots** (from wave 1): little boxy robots with a screen for a face (angry pixel eyes).
    Walkers, 1 hit.
  - **Trolls** (from wave 1): small green fairy-tale trolls (big nose, a tuft of hair, a glowing
    keyboard under the arm). Shouters, 2 hits.
  - **Security dogs** (from wave 2): four-legged robot dogs, low and fast; they sprint at Luigi
    like Rome's charging cops, without the pepper spray. Sprinters, 3 hits.
  - **Like swarms** (from wave 3): flocks of small thumbs-up "like" icons (a made-up shape, no
    real app's) that chase Luigi in a loose swarm; one pizza pops a few. New behaviour: swarm,
    1 hit each.
  - **Surveillance drones** (from wave 4): hovering camera drones with a red lens; they float
    over the props and dip down to fire insults; pizzas hit them high or low.
    New behaviour: flyer, 2 hits.
  - The Algorithm's minions: bots, trolls and like swarms.
- **Twists** (one more each wave, all of them for the last waves):
  1. **Toppling racks** (from wave 2): a rack wobbles and flashes, then falls across the aisle;
     a red zone on the floor shows where it will land; it crushes whoever is under it (Haters
     and Luigi alike, +10 a Hater) and lies there as cover until it is hauled back up. Racks
     never fall onto other props or parked vehicles. The racks stand on the floor as cover from
     the start (four of them, either side of SUDO HATE); pizzas splat on them.
  2. **Power cuts** (from wave 3): the lights go out, only the LEDs and a circle of emergency
     light around Luigi are left (Milan's fog, technological); the Haters' eyes glow red. The
     lights flicker first, and come back after a few seconds or when the wave is cleared.
  3. **Cooling vapour** (from wave 4): jets of cold vapour hiss out of floor vents and hide
     patches of the floor for a few seconds (the vent hisses and frosts first).
  4. **Overheating servers** (from wave 5): a rack turns red and smokes, a countdown beeps, then
     it bursts (a ring of sparks hurts everyone near it). A pizza on it in time cools it down
     (+25, "Cooled!"). All four twists stop when the boss comes.
- **Crossing:** none (no street); the racks do the job of cover.
- **Hideouts: two Incognito pods** by the side walls, their doors facing the middle (the
  Amsterdam urinal rules: up to 5 s inside, then busy for a while). A privacy booth of dark
  steel and frosted glass, a crossed-out eye lit on top (cyan free, magenta busy; no real
  browser's icon). "INCOGNITO" pops up as Luigi goes in, "Back online!" as he comes out. In the
  boss fight **The Algorithm loses him too**: "USER NOT FOUND", it forgets what it learnt about
  his moves and fires blind around where he vanished. Vehicles don't park in front of a pod's
  door and racks never fall on one.

### Boss: The Algorithm ✅

*The Algorithm* (IT: **L'Algoritmo**): a giant **geometric eye** floating at the centre of a
glowing **neural network**. A gunmetal hexagon with a cyan-lit rim, circuit traces and bolts; an
almond eye whose iris is a **dial of data rings** around a square camera-aperture pupil; around
it the network's nodes and links, signals travelling along them to the eye; under it a bundle of
unplugged cables sways like a tail. No real logo, no real AI's face, no triangle.

- **Looks:** idle (the iris scans left and right, the network pulses cyan); shout (the network
  turns red, the iris locks on: red dial, slit pupil, scanlines); hurt (glitched: rows torn
  sideways, the pupil an X, links flickering out).
- **Armour: six firewall shards** (broken chunks of brick wall, burning on top) **orbiting** the
  eye; pizzas smash them.
- **Weak spot: the core**, exposed while it **reboots**: once the shards are gone the eye goes
  dark, a loading ring turns and the white-hot core glows in the socket.
- **Volleys of binary code** fired from the eye: each shot is a string of 1s and 0s streaming at
  Luigi, upright like falling code, green at the tail through yellow to red at the head, the
  leading digit white-hot, the digits shimmering as it flies (they never change). Its own look
  (plain 0/1 digits in a pixel font, no film's glyphs).
  - **The code is real.** Each string is one letter in 7-bit ASCII, read from the tail down
    (B = 1000010), and **a volley spells a word**, one letter per string from left to right,
    as long as the volley: 3, 5 and 7 strings in turn. Internet words Italian uses too, so they
    read in both languages: **BOT, BAN, ADS, YOU**; **CLICK, SHARE, TROLL, HATER, TREND, VIRAL,
    LIKES**; **OUTRAGE, CONTENT, FOLLOW!, SCROLL!, HATERS!** (`CODE_WORDS`).
  - **Easter egg:** now and then a 5-string volley spells **LUIGI** (1001100 1010101 1001001
    1000111 1001001): it already knows his name, which sets up the last shot of the ending.
  - **Swatting a string pops its letter:** a pizza that hits one shows the letter it carried for a
    moment (small code-green capitals), so players slowly notice the code means something.
- **It learns:** it keeps track of how Luigi moves (an average of his velocity). If he keeps
  strafing the same way, its code aims **where he will be** (a red reticle on the floor shows
  its guess, "PATTERN LEARNED" when it is sure); change direction and it has to learn again.
  It forgets while it reboots.
- **Ground attacks: it replays every earlier boss's signature attack as a glitchy cyan hologram**
  (the old boss's face flickers up beside it as it does): Lady Bufala's microphone blast, the
  Court Jester's pie juggling, the Polder Devil's fire line, Mister Rancid's gold coins, Der
  Maler's grey flood, the Headline Slime's fake-news banners. One per attack, in order, then
  shuffled, each announced ("REPLAY: Lady Bufala").
- Minions: bots, trolls and like swarms.
- Preview: `art-preview/algorithm.png` (`npm run art:preview`; every look × frame, rebooting,
  the shards, a volley of each length spelled in code (BOT, LUIGI, OUTRAGE), the letters they pop
  out and the reticle).

### Story (EN / IT)
1. Washington is free. But the cugino traced the hate to one single server address. / Washington è
   libera. Ma il cugino ha trovato da dove parte l'odio: un solo server.
2. Luigi sails north on an icebreaker, the oven lashed to the deck. / Luigi va a nord su un
   rompighiaccio, il forno legato sul ponte.
3. The North Pole: ice, silence, and a datacenter with no name. The screens watch. / Il Polo
   Nord: ghiaccio, silenzio e un datacenter senza nome. Gli schermi guardano.
4. Bots, trolls and likes crawl out of the screens. They never sleep. / Bot, troll e like escono
   dagli schermi. Non dormono mai.
5. At the centre: The Algorithm. It has been studying you, Luigi. / Al centro: l'Algoritmo. Ti sta
   studiando, Luigi.

### The map and the ending
- **Where:** hidden in the ice at the **North Pole** (the cold keeps the servers cool: the frost,
  the coolers, the cooling vapour).
- **Map pin:** the pole is far off the map, so the pin sits on the map's **top edge**, due north
  (above Denmark), drawn as a **"?"** until the datacenter is freed; the route runs up to it
  from Washington. The map art doesn't
  change (the level's `mapLabel`; its name shows once it is freed).
- **Ending** (`levels/ending.ts`, built from the route): the datacenter shut down (grey, The
  Algorithm dark) → a **montage** of the six cities freed, in colour, in two snapshots → the map,
  **a green pin on all seven places** → home in Calabria with Nonna → the pizzeria *Da Luigi* →
  the last shot: months later, an old monitor in the pizzeria's back room turns on by itself and
  types **"HELLO, LUIGI."** (the snapshot's `screen`). Then THE END (final score, thanks for
  playing, *Play again* / *Main menu*); the saved game is cleared.

## 7. Ideas for after 1.0 🔜
Not in the game; ideas from the first drafts, kept for later:

- **More for Luigi:** a pizza peel (melee spin), the "Ma che vuoi?!" gesture (stun).
- **Allies:** the friends he helps (Margot, Ayla, Rosa…) as helpers like Nonna, with their own
  moves (a döner skewer lance, …). **Fusion:** abilities from different cultures combined into
  stronger attacks.
- **Modes:** unlockables or stars per city, a boss rush, an endless mode.

## 8. Decided
- [x] Title: *The Furious Pizzaiolo* / *Il Pizzaiolo Furioso*.
- [x] Power-ups (moka, chili, garlic) and the Nonna special: built (§6.3).
- [x] Progression: a route of levels (each level's `next`), saved in the browser, with a boss
      checkpoint; no hub.
- [x] Publishing: itch.io (HTML zip); any static host works too.
- [ ] Allies: see §7.
