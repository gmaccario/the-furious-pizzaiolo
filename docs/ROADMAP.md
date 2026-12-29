# Roadmap: the road to The Algorithm

> Rome, Milan, Amsterdam, Paris and Berlin are built and playable to the end. Next: one more
> city and a secret final level. Same rules as always: every step ends playable, all art and sound
> drawn in code, English + Italian, and the content pillars hold (see `docs/GDD.md` §2 and
> `CONTRIBUTING.md`).

## Order

| # | Level | Boss | Status |
|---|---|---|---|
| 4 | **Paris** | **Mister Rancid** | ✅ |
| 5 | **Berlin** | **Der Maler** (The Painter) | ✅ |
| 6 | **Washington** | **The Broadcaster** | 🔜 next |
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

## 4. Paris ✅ (built)

- **Look:** a square on the Seine, the Eiffel Tower, Notre-Dame on fire and Haussmann façades across the river,
  bouquinistes on the quay, fan-laid cobbles, a carousel, Morris columns, café terrace tables.
- **Twist: rain.** From wave 3 the wet cobbles make Luigi slide a little when he changes
  direction. Puddles splash.
- **Enemies:** Haters in striped shirts and berets (no symbols) and **riot police
  with shields** (pizzas bounce off the front; they throw tear gas).
- **Les casseurs:** a third side, not Haters: they run across, brawl with the riot police and
  leave burning barricades (they hurt everyone).
- **Hideouts:** two sanisettes, like Amsterdam's urinals.
- **Crossing:** the métro rattles along the bottom lane, like Milan's tram.
- **Boss: Mister Rancid.** A pompous nationalist who treats every attack like a press
  conference: round ruddy face, dark comb-over crest, huge electric-blue mirrored aviators, a
  huge grin with one gold tooth, a royal-blue suit and a crimson cravat, behind a solid-gold
  lectern. Original character (see GDD §6d).
  - *Armour:* reporters' microphones clamped on his gold lectern; pizzas knock them off.
  - *Weak spot:* his mouth, when he opens it to boast.
  - *Attacks:* the uranium he holds up in his hand and throws at Luigi, **radioactive clouds** and **giant gold coins** rolling
    across the square (sidestep them).
- **Pavement word:** OH LÀ LÀ, PUTAIN.
- **Story:** the cugino's friend Margot runs a crêperie in Montmartre; the Haters want "only
  real French food". Luigi brings the oven.

## 5. Berlin ✅ (built)

- **Look:** a wide grey square, the Brandenburg Gate in the middle, a U-Bahn entrance, leftover segments of the old Wall covered in
  colourful murals, the TV tower and the Victory Column on the skyline, a döner stand.
- **The crossing: the U-Bahn.** Berlin's yellow train rattles along the bottom lane, like Paris's
  métro and Milan's tram.
- **Twist 1: techno.** The bassline pulses through the floor; on the beat the Haters speed up
  for a moment (a visible pulse ring warns of it). Built as four kicks of count-in (rings from
  the speakers and under every Hater), then the drop: the Haters rush for 2.6 s.
- **Twist 2: rising walls.** Concrete segments rise out of the ground and split the square for a
  while, then sink again: cover for you, cover for them.
- **Enemies:** Hater skinheads in bomber jackets (no symbols, no numbers, no flags), shouters
  with megaphones.
- **Boss: Der Maler** (IT: *Il Pittore*, EN: The Painter). A huge pig face with a toothbrush
  moustache, and a small tank body (the tank like in the war), with a right pig's leg fully
  extended forward and raised approximately 120 degrees from the body's vertical axis, with the
  palm facing down and the fingers together. He has no talent: he can only paint the world
  white, grey and black; Luigi brings the colours back. (Mockup approved.)
  - His tank's **cannon fires brushes** at Luigi.
  - *Armour:* grey concrete slabs, daubed only in his white, grey and black. Pizzas crack them
    off.
  - *Weak spot:* the crack in his chest (the tank's front plate), when the slabs are gone and
    the tank stalls.
  - *Attacks:* brushes from the cannon, giant buckets of grey paint dropped on Luigi, and grey
    paint that closes in from both sides of the square.
- **Pavement word:** SCHNAUZE!
- **Story:** the cugino's friend Ayla runs a döner stand; the Haters march in: "No döner in our
  Berlin!" Der Maler rolls in on a tank to paint the city grey.

## 6. Washington

- **Look:** a modern metropolis of imposing skyscrapers, monumental architecture, and grand avenues, where Masonic geometry, mysterious obelisks, occult-inspired symbols, and an atmosphere of hidden power create an unsettling sense of a city ruled by ancient secret societies.
- **Twist 1: TV spotlights.** Spotlights sweep the square; Haters caught in the light get louder
  and tougher. Lure them into the shadows.
- **Twist 2: the rally.** Megaphone Haters on the stage shout insults in volleys; knock out the
  speakers to quiet them.
- **Enemies:** megaphone guys, obese, with red hats, "militia cosplay" in generic camo (no insignia, no flags, no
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
    microphone blast, the Court Jester's juggling, the Polder Devil's fire line, Mister
    Rancid's gold coins, the Painter's grey flood, the Broadcaster's banners. A boss rush and a
    finale in one.
  - *Armour:* firewall shards orbiting the eye.
  - *Weak spot:* the core, exposed while it "reboots".
- **Then:** the ending, rewritten for the full trip (all seven pins on the map).

---

## Open questions

- Pavement word for Washington.
- The allies from the original GDD (Senegalese street vendor, Moroccan kebab maker, Romanian
  builder): bring them in as helpers (like Nonna), or drop them?
- Washington's twist: spotlights, rally, or both.
- After the finale: unlockables / stars per city (see the earlier unlockables plan), a boss rush
  mode, an endless mode.
