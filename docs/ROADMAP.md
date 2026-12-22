# Roadmap: the road to The Algorithm

> Rome, Milan and Amsterdam are built, balanced and playable to the end. Next: three more cities
> and a secret final level. Same rules as always: every step ends playable, all art and sound
> drawn in code, English + Italian, and the content pillars hold (see `docs/GDD.md` §2 and
> `CONTRIBUTING.md`).

## Order

| # | Level | Boss | Status |
|---|---|---|---|
| 4 | **Paris** | **Monsieur Rance** | 🔜 next |
| 5 | **Berlin** | **Der Mauermeister** (The Wall Master) | 🔜 |
| 6 | **Washington** | **The Broadcaster** | 🔜 |
| 7 | **The secret datacenter** (final) | **The Algorithm** | 🔜 |

Why this order: the tone climbs (prejudice → walls → the media machine → the source), and The
Algorithm replays every earlier boss's signature attack, so it's built last.

The ending already plays after whichever level is last (`src/levels/ending.ts`), the title map
follows each level's `next`, and saving works per level: each new level only needs its
`LevelDef`, `next` on the level before it, and a map pin.

## How each level gets built

1. Plan in the GDD (look, twists, boss, story cards).
2. **Boss mockup first**, shown before building it (as with the Polder Devil), so the look is
   agreed before the code.
3. City art (skyline, pavement, props, the pavement word), enemies' looks, the twists.
4. The boss: armour, weak spot, attacks (`FinalBoss` template, a `GroundAttack`).
5. Story cards (5, EN + IT, ≤ ~105 characters each), win subtitle, shouts.
6. Map pin, `next` link, headless checks, README / GDD updated.

Each city is about the size of Amsterdam (≈ a day). The datacenter is bigger but reuses a lot.

---

## 4. Paris

- **Look:** a square on the Seine, the Eiffel Tower on the skyline, café terraces with tables and
  chairs, Haussmann façades, rain.
- **Twist 1: mimes.** Hater mimes build *invisible walls* (a faint shimmer) that stop pizzas.
  Walk around them, or break them with a few hits.
- **Twist 2: rain.** From a given wave, the wet cobbles make Luigi slide a little when he
  changes direction. Puddles splash.
- **Enemies:** the usual Haters in Parisian clothes (striped shirts, berets, no symbols), plus
  the mimes.
- **Boss: Monsieur Rance** ("rancid"). A giant mouldy aristocrat cheese in a powdered wig, lace
  collar, a monocle.
  - *Armour:* chunks of wax rind; pizzas knock them off.
  - *Weak spot:* his mouth, when he opens it to boast.
  - *Attacks:* **stink clouds** (green zones that hurt while you stand in them) and **cheese
    wheels** rolling across the square (jump-free: sidestep them).
  - A food fight: fits a pizzaiolo.
- **Pavement word:** to decide (a local exclamation, like UÈ FIGA and GODVERDOMME).
- **Story idea:** the cugino's friend runs a crêperie in Montmartre; the Haters want "only real
  French food". Luigi brings the oven.

## 5. Berlin

- **Look:** a wide grey square, a U-Bahn entrance, leftover segments of the old Wall covered in
  colourful murals, the TV tower on the skyline, a döner stand.
- **Twist 1: techno.** The bassline pulses through the floor; on the beat the Haters speed up
  for a moment (a visible pulse ring warns of it).
- **Twist 2: rising walls.** Concrete segments rise out of the ground and split the square for a
  while, then sink again: cover for you, cover for them.
- **Enemies:** Hater skinheads in bomber jackets (no symbols, no numbers, no flags), shouters
  with megaphones.
- **Boss: Der Mauermeister** (IT: *Il Muratore*, EN: The Wall Master). A huge concrete bricklayer
  golem with a trowel and a hard hat.
  - He **builds walls across the arena** while you fight, cutting the square into pieces.
  - *Armour:* grey concrete slabs. Pizzas **paint them in colour** before they break: the
    colour theme in its purest form.
  - *Weak spot:* the crack in his chest, when he stops to lay bricks.
  - *Attacks:* thrown bricks in arcs, a trowel slam, walls that close in.
- **Pavement word:** to decide.

## 6. Washington

- **Look:** a wide avenue, a generic white dome (no real building copied in detail), news vans
  with satellite dishes, a rally stage with speakers.
- **Twist 1: TV spotlights.** Spotlights sweep the square; Haters caught in the light get louder
  and tougher. Lure them into the shadows.
- **Twist 2: the rally.** Megaphone Haters on the stage shout insults in volleys; knock out the
  speakers to quiet them.
- **Enemies:** megaphone guys, "militia cosplay" in generic camo (no insignia, no flags, no
  slogans).
- **Boss: The Broadcaster.** A giant walking robot made of stacked TV screens, each screen
  showing an angry shouting mouth.
  - *Armour:* the screens; smash them one by one.
  - *Weak spot:* the central screen, when it switches to "LIVE".
  - *Attacks:* "BREAKING NEWS" banners that sweep across the floor, flying microphones, a
    static burst that scrambles Luigi's aim for a moment.
  - **Hard rule:** no orange skin, no blond comb-over, no red cap, no real slogans or catchphrases,
    no lookalike of any real person. The satire targets the media machine, not a person.

## 7. Final level: the secret datacenter

- **How Luigi gets there:** after Washington, the cugino traces where all the hate comes from: a
  server address. A story card: Luigi takes a night train north, to a hidden datacenter.
- **Look:** cold aisles between rows of blinking server racks, cable trays overhead, blue light,
  a cooling fog on the floor. The only level with no city to free: freeing it turns the whole
  map green.
- **Enemies:** *bots* and *trolls* that spawn out of the screens on the racks, and swarms of
  "like" icons that chase you.
- **Twists:** racks that topple (cover that moves), power cuts that dim the lights (Milan's fog,
  in the dark).
- **Boss: The Algorithm.** A giant geometric eye at the centre of a glowing neural net.
  - It **learns from you**: if you keep strafing one way, it starts aiming where you'll be.
  - It **replays every earlier boss's signature attack** as a glitchy hologram: Lady Bufala's
    microphone blast, the Court Jester's juggling, the Polder Devil's fire line, Monsieur
    Rance's cheese wheels, the Wall Master's walls, the Broadcaster's banners. A boss rush and a
    finale in one.
  - *Armour:* firewall shards orbiting the eye.
  - *Weak spot:* the core, exposed while it "reboots".
- **Then:** the ending, rewritten for the full trip (all seven pins on the map).

---

## Open questions

- Pavement words for Paris, Berlin and Washington.
- The allies from the original GDD (Senegalese street vendor, Moroccan kebab maker, Romanian
  builder): bring them in as helpers (like Nonna), or drop them?
- Washington's twist: spotlights, rally, or both.
- After the finale: unlockables / stars per city (see the earlier unlockables plan), a boss rush
  mode, an endless mode.
