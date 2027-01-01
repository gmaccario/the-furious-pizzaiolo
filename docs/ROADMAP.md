# Roadmap

> **1.0: the whole game is built.** Seven levels, playable to the end: Rome, Milan, Amsterdam,
> Paris, Berlin, Washington and the secret datacenter at the North Pole, then the ending. This file
> keeps how the later levels were planned and built, and what could come after 1.0. Same rules as
> always: every step ends playable, all art and sound drawn in code, English + Italian, and the
> content pillars hold (see `docs/GDD.md` §2 and `CONTRIBUTING.md`).

## Levels

| # | Level | Boss | Status |
|---|---|---|---|
| 1 | **Rome** | **Lady Bufala** | ✅ |
| 2 | **Milan** | **Il Buffone di corte** (The Court Jester) | ✅ |
| 3 | **Amsterdam** | **The Polder Devil** | ✅ |
| 4 | **Paris** | **Mister Rancid** | ✅ |
| 5 | **Berlin** | **Der Maler** (The Painter) | ✅ |
| 6 | **Washington** | **The Headline Slime** | ✅ (boss look pending approval) |
| 7 | **The secret datacenter** (final, North Pole) | **The Algorithm** | ✅ (GDD §6g) |

Why this order: the tone climbs (prejudice → walls → the media machine → the source), and The
Algorithm replays every earlier boss's signature attack, so it was built last.

The ending plays after whichever level is last (`src/levels/ending.ts`, built from the route), the
title map follows each level's `next`, and saving works per level: a new level needs its
`LevelDef`, `next` on the level before it, a map pin and the other places listed in `CLAUDE.md`.

## How each level was built

1. Plan in the GDD (look, twists, boss, story cards).
2. **Boss mockup first**, shown before building it (as with the Polder Devil), so the look is
   agreed before the code.
3. City art (skyline, pavement, props, the pavement word), enemies' looks, the twists.
4. The boss: armour, weak spot, attacks (`FinalBoss` template, a `GroundAttack`).
5. Story cards (5, EN + IT, ≤ ~105 characters each), win subtitle, shouts.
6. Map pin, `next` link, headless checks, README / GDD updated.

Each city was about the size of Amsterdam (≈ a day). The datacenter was bigger but reused a lot.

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

## 6. Washington ✅ (built; the boss look is pending approval)

- **Look:** a grand avenue at dusk in the media city: glass skyscrapers covered in giant screens,
  a white domed building on the skyline, the white obelisk in the middle, red-brick sidewalks,
  cherry trees. No occult or secret-society symbols, no flags, no seals.
- **Twist 1: TV spotlights** (from wave 2). Haters caught in a beam are "on air": pizzas bounce
  off them, they walk faster and shout more. Lure them into the shadows.
- **Twist 2: the rally** (from wave 3). Speaker stacks at the stage blast fans of insults; three
  pizzas knock one out for a while.
- **Enemies:** "militia cosplay" (plain black cap, plain navy or black polo, coyote-brown
  tactical trousers) and megaphone shouters in plain caps (blue or green). No insignia, no agency
  names, no flags, no red caps. A few big, slow heavies (4 hits).
- **Boss: The Headline Slime** (IT: *La Melma dei Titoli*). An original character, nobody's
  lookalike: a floating blob of acid-green goo made of melted headlines, ink dripping, two
  googly eyes, a huge shouting mouth with a rolled-up newspaper for a tongue. No hair, no tan, no
  suit, no human face.
  - *Armour:* phones stuck in its goo, scrolling angry posts.
  - *Weak spot:* its mouth, wide open once the phones are gone.
  - *Attacks:* angry social-media posts flung from its arm (made-up app, no real logos),
    "FAKE NEWS!" banners that sweep across the floor, a static burst that scrambles Luigi's aim.
  - **Hard rule:** no lookalike of any real person, no real slogans or catchphrases. The satire
    targets the media machine, not a person.
- **Pavement word:** HOLY MOLY!
- **Story:** the cugino's friend Rosa runs a taco truck; the Haters hold a rally: "No tacos on
  our avenue!" The Headline Slime oozes out of the screens.

## 7. Final level: the secret datacenter ✅ (built)

- **How Luigi gets there:** after Washington, the cugino traces the source of all the hate to a
  single server. Luigi sails north on an icebreaker to the North Pole, where the datacenter is
  hidden in the ice. On the title map it is a "?" on the top edge until it is freed.
- **Look:** a server hall: racks of blinking servers along the back wall, cables sagging from the
  ceiling, two big coolers, a video wall watching the six cities, glowing circuit traces running
  to a ring in the floor, **SUDO HATE** glowing in it. No city to free: shutting it down turns all
  seven pins on the map green.
- **Six waves**, the crew arriving bit by bit: bots and trolls from wave 1, robot security dogs
  from wave 2, swarms of like icons from wave 3, surveillance drones (over the racks, they dip down
  to fire) from wave 4.
- **Twists:** racks that topple (crushing whoever is under them) from wave 2; power cuts (only a
  circle of light round Luigi, the Haters' eyes glowing) from wave 3; cooling vapour out of the
  floor vents from wave 4; overheating servers (a pizza cools them, else they burst) from wave 5.
  Two **Incognito pods** to hide in.
- **Boss: The Algorithm.** A giant geometric eye in a gunmetal hexagon, at the centre of a glowing
  neural network.
  - *Armour:* six burning firewall shards orbiting the eye.
  - *Weak spot:* the core, exposed while it reboots.
  - *Volleys:* strings of binary code, one real 7-bit ASCII letter each: a volley spells a word
    (now and then LUIGI); a swatted string shows its letter.
  - *It learns:* it aims where Luigi will be if he keeps running the same way (a red reticle), and
    loses him while he hides in a pod.
  - *Replays* every earlier boss's signature attack as a glitchy hologram: Lady Bufala's microphone
    blast, the Court Jester's pie rain, the Polder Devil's fire line, Mister Rancid's gold coins,
    the Painter's grey flood and the Headline Slime's fake-news banners.
- **Then:** the datacenter shuts down, a montage of the six cities freed, the map with all seven
  pins green, home to Nonna, the pizzeria, and a dark monitor that types "HELLO, LUIGI."

---

## After 1.0

- The allies from the first drafts (Senegalese street vendor, Moroccan kebab maker, Romanian
  builder), or the friends Luigi helps (Margot, Ayla, Rosa): helpers like Nonna, or not at all?
- Unlockables / stars per city, a boss rush mode, an endless mode.
- Washington's boss look is still marked *pending approval*.
