/**
 * Every gameplay number lives here, grouped by topic: tweak this file to rebalance the game.
 * (No logic: wave maths and enemy picking are in src/game/Waves.ts and src/game/enemies.)
 */

// ---------- Screen ----------

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;
/** Every art pixel becomes ART_SCALE × ART_SCALE screen pixels (480×270 art on a 960×540 screen). */
export const ART_SCALE = 2;

/**
 * Phones: the screen widens to the phone's shape (up to maxWidth). The arena stays 960×540 in the
 * middle and the touch controls rest in the strips beside it, when each strip is at least minStrip
 * wide (else they go over the arena, as on tablets). Strips of sideBySide or wider fit pause and
 * sound next to each other.
 */
export const SCREEN = { maxWidth: 1600, minStrip: 80, sideBySide: 130, stripColour: 0x1d1a2b, edgeColour: 0x3a3550 };

/** Draw order: characters use depth = their y (0..540); effects and HUD sit above them. */
export const DEPTH = {
  backdrop: 0.5, // moving bits of the skyline (Notre-Dame's flames), just over the background
  ground: 1, // shadows, warning circles
  fx: 2000, // particles, projectiles
  hud: 5000,
};

/** How colourful the city is at the start (0 = grey, 1 = full colour): colour comes back wave by wave. */
export const START_COLOUR = 0.1;

// ---------- Luigi ----------

export const PLAYER = {
  speed: 220,
  lives: 5,
  invulnerableMs: 1500, // blinking after a hit: nothing can hurt him again meanwhile
  hurtKnockback: 260, // push away from what hit him
  hurtKnockMs: 160, // no steering while pushed
  spawn: { x: GAME_WIDTH / 2, y: 455 }, // in front of the central monument
};

// ---------- Touch screens ----------

export const TOUCH = {
  stickRadius: 56, // drag this far from where the thumb landed for full speed
  deadZone: 0.25, // share of the radius that does nothing (a resting thumb wobbles)
  buttonSlop: 18, // a tap counts this far outside a button's ring
  aimAssistDeg: 12, // touch throws bend toward a target within this angle of the aim (0 = off)
  smallFont: 12, // the smallest text (8 px on desktops) is this big, since a phone shrinks the picture
  warnLineBoost: 2, // boss attack warning outlines are this many px thicker
};

export const PIZZA = {
  speed: 520,
  cooldownMs: 250,
  lifetimeMs: 1200,
};

// ---------- Enemies ----------

/**
 * Enemy kinds (all fictional). How many of each come in a wave is up to the level (`enemyMix`).
 * Shares must add up to 1; the last kind absorbs any rounding.
 */
export const ENEMY_KINDS = {
  // Charges in a straight line after a "!" wind-up, pepper-sprays up close
  cop: { hp: 3, score: 30, speedMul: 0.9, behavior: 'charger', looks: ['cop-blue', 'cop-black'] },
  // Keeps its distance and shouts insults (speech-bubble projectiles)
  hoodie: { hp: 2, score: 20, speedMul: 0.9, behavior: 'shouter', looks: ['hoodie'] },
  // Basic: walks straight at Luigi
  blackshirt: { hp: 1, score: 10, speedMul: 1, behavior: 'walker', looks: ['blackshirt'] },
  // Fast walker (Rome)
  tattoo: { hp: 1, score: 10, speedMul: 1.5, behavior: 'walker', looks: ['tattoo'] },
  // Camicie verdi (Milan): slow, takes 2 hits, comes in crowds
  greenshirt: { hp: 2, score: 15, speedMul: 0.65, behavior: 'walker', looks: ['greenshirt'] },
  // Fatbike thugs (Amsterdam): ride fast in wide curves, throw fireworks. First hit: off the bike
  fatbike: { hp: 2, score: 25, speedMul: 1, behavior: 'rider', looks: ['fatbike'] },
  // The Polder Devil's imps: small, quick, only come with him
  imp: { hp: 1, score: 10, speedMul: 1.35, behavior: 'walker', looks: ['imp'] },
  // Paris: striped shirt and beret, a quick walker
  beret: { hp: 1, score: 10, speedMul: 1.15, behavior: 'walker', looks: ['beret'] },
  // Paris's riot police: slow, a big shield that stops pizzas from the front, throws tear gas
  shieldcop: { hp: 3, score: 35, speedMul: 0.6, behavior: 'shield', looks: ['shieldcop'] },
  // Berlin: shaved head and bomber jacket, a tough quick walker
  skinhead: { hp: 2, score: 15, speedMul: 1.1, behavior: 'walker', looks: ['bomber'] },
  // Berlin's shouters: a megaphone, keeps his distance and shouts insults
  megaphone: { hp: 2, score: 20, speedMul: 0.9, behavior: 'shouter', looks: ['megaphone'] },
  // Washington: "militia cosplay" (plain dark polo, coyote-brown tactical trousers, black cap), tough
  militia: { hp: 2, score: 15, speedMul: 1, behavior: 'walker', looks: ['militia-navy', 'militia-black', 'militia-camo'] },
  // Washington's shouters: plain caps of mixed colours, a megaphone
  capshouter: { hp: 2, score: 20, speedMul: 0.9, behavior: 'shouter', looks: ['capshouter-blue', 'capshouter-green'] },
  // Washington's heavies: big round bellies (drawn ×1.3), 30% slower than the rest, they soak up pizzas
  heavy: { hp: 4, score: 30, speedMul: 0.7, behavior: 'walker', looks: ['heavy', 'heavy-camo'] },
  // The datacenter: boxy bots with a screen for a face, the basic crowd
  bot: { hp: 1, score: 10, speedMul: 1.05, behavior: 'walker', looks: ['bot'] },
  // Fairy-tale trolls with a glowing keyboard: they climb out of the racks and shout insults
  troll: { hp: 2, score: 20, speedMul: 0.9, behavior: 'shouter', looks: ['troll'] },
  // Robot security dogs: they sprint at Luigi like charging cops (no pepper spray)
  robodog: { hp: 3, score: 30, speedMul: 1.15, behavior: 'sprinter', looks: ['robodog'] },
  // Swarms of "like" icons: fast, weak, come in flocks (LIKE_SWARM); one pizza pops a few
  like: { hp: 1, score: 5, speedMul: 1.5, behavior: 'swarm', looks: ['like'] },
  // Surveillance drones: hover out of reach, dip down to fire insults (DRONE)
  drone: { hp: 2, score: 25, speedMul: 0.9, behavior: 'flyer', looks: ['drone'] },
} as const;
export type EnemyKind = keyof typeof ENEMY_KINDS;
export type EnemyBehavior = (typeof ENEMY_KINDS)[EnemyKind]['behavior'];
/** Sprite set names (one per look). */
export type EnemyLook = (typeof ENEMY_KINDS)[EnemyKind]['looks'][number] | 'balaclava'; // + the fatbike thug on foot

/**
 * Paris's shielded riot cop: walks at Luigi behind a big shield that turns slowly toward him
 * (run round him to hit his side or back). Pizzas from the front bounce off. Now and then he
 * lowers the shield to lob a tear-gas canister where Luigi stands.
 */
export const SHIELD_COP = {
  turnRate: 1.3, // rad/s: how fast the shield turns to face Luigi
  frontDeg: 70, // pizzas coming within this angle of straight at the shield are blocked
  gasRange: 320,
  gasEveryMs: [4500, 6500] as [number, number],
  windupMs: 500, // shield down, arm back: hit him now!
};

/** The riot cops' tear gas: a canister arcs to where Luigi stood, then a cloud hangs there. */
export const TEAR_GAS = {
  flightMs: 800, // a ring marks where it will land
  radius: 50, // ground ellipse (half width; height ×0.45)
  lingerMs: 2600,
};

/**
 * Paris's casseurs: not Haters, a third side. Now and then a band of them runs across the square
 * (with their leader shouting), brawling with any riot cop in the way (he's knocked dizzy), and
 * leaves a burning barricade behind: it hurts Luigi and burns racists who walk into it. They
 * barge Luigi aside but don't hurt him; a pizza sends one packing (a few points).
 */
export const CASSEURS = {
  fromWave: 2,
  everyMs: [20000, 30000] as [number, number],
  count: [3, 5] as [number, number],
  speed: 170,
  score: 5,
  brawlRange: 50,
  brawlStunMs: 1800,
  barricadeMs: 6500,
  barricadeRadius: 34, // the fire hurts this close to its centre (at the feet)
  barge: 220, // push on Luigi when they run into him
};

/** Amsterdam's fatbike thugs. */
export const FATBIKE = {
  speed: 210, // riding
  turnRate: 2.2, // rad/s: how sharply they can steer (wide curves)
  circlePx: 170, // they circle Luigi at about this distance
  footSpeedMul: 0.7, // knocked off the bike: walks, slower
  fireEveryMs: [2200, 3600] as [number, number],
  fireRange: 420,
  rocket: { flightMs: 900, radius: 34 }, // aimed where Luigi is; red ring where it lands
  banger: { fuseMs: 1100, radius: 40 }, // dropped behind the bike
  shoutChance: 0.35, // racist line with each firework
};

/**
 * Paris's rain: from the level's rain wave (LevelDef.rain) it pours, and stays for the rest of the level. On the wet
 * cobbles Luigi slides a little when he changes direction (he no longer stops dead), puddles
 * splash when he runs through them.
 */
export const RAIN = {
  drops: 140, // raindrops on screen
  grip: 7, // how fast Luigi's speed follows the keys when wet (per second; higher = less sliding)
  puddles: 9,
  splashEveryMs: 180, // splashing while running through a puddle
};

/**
 * Berlin's techno: from the level's techno wave on, now and then the bass kicks in. Four kicks
 * count in (pulse rings spread from the speakers and under every racist: get ready), then the
 * drop: for boostMs the racists rush at speedMul. It keeps going for the boss too.
 */
export const TECHNO = {
  everyMs: [8000, 12000] as [number, number], // between one drop and the next count-in
  beatMs: 430, // one kick (about 140 bpm)
  countIn: 4, // kicks of warning before the drop
  boostMs: 2600,
  speedMul: 1.6,
  ringColours: [0xff006e, 0x3a86ff, 0x06d6a0, 0xffbe0b],
};

/**
 * Berlin's rising walls: from the level's walls wave on, now and then a row of concrete segments
 * rises out of the ground (cracks and dust warn first), splits the square for a while (cover for
 * Luigi, cover for the racists: pizzas and insults stop on it), then sinks again. Never on
 * anyone: it picks a free row away from Luigi and the racists.
 */
export const RISING_WALLS = {
  everyMs: [9000, 14000] as [number, number],
  warnMs: 1100,
  riseMs: 450,
  upMs: [6000, 8500] as [number, number],
  sinkMs: 600,
  segments: [2, 4] as [number, number], // per row
  maxUp: 2, // rows standing at once
  clearance: 46, // px kept free around Luigi and every racist when it rises
  solidH: 16, // the solid strip at its foot (px)
};

/**
 * Washington's TV spotlights: from the level's spotlight wave on, beams sweep the square. A Hater
 * caught in one is "on air": pizzas bounce off him, he moves faster and shouts more. Lure them
 * into the shadows. They stay on for the boss (its minions play to the cameras too).
 */
export const SPOTLIGHTS = {
  count: 2,
  radius: 62, // ground ellipse half width (height × 0.45)
  sweepMs: [7000, 9500] as [number, number], // one sweep across and back, per beam
  speedMul: 1.25, // Haters in the light
  shoutMul: 0.5, // shouters in the light shout this much sooner
  dusk: 0.28, // the square dims this much while they're on (the light stands out)
};

/**
 * Washington's rally: a stage at the top of the square with speaker stacks. From the level's
 * rally wave on, now and then the rally starts (the speakers pump, a banner), then each working
 * speaker blasts a fan of insults at Luigi. Pizzas knock the speakers out; they're fixed again
 * after repairMs (and at the start of every wave).
 */
export const RALLY = {
  everyMs: [7000, 10000] as [number, number],
  warnMs: 1400,
  volley: 5, // insults per speaker
  spreadDeg: 50,
  speakerHp: 3,
  repairMs: 16000,
  score: 25, // points for knocking one out
  mouthMs: 130, // the stage screen's mouth, ms per frame while a speaker works
  ringMs: 520, // each working speaker sends out a ring of sound this often
  ringPumpMs: 160, // … and this often while pumping before a volley
};

/** The Headline Slime (Washington's boss): its angry posts' spin, and its fake-news banners. */
export const FAKE_BANNER = {
  warnMs: 1300,
  lanes: [1, 2, 3], // banners at once, by phase
  height: 34, // px, the banner's band
  speed: 460,
  laneGap: 80,
  staggerMs: 450,
};

/** The Headline Slime's static burst: a ring of static spreads; caught in it, Luigi's aim wobbles. */
export const STATIC_BURST = {
  warnMs: 1100,
  radius: 150,
  scrambleMs: 2600,
  wobbleDeg: 35, // how far each throw can veer
};

/**
 * The datacenter's "like" icons: they come in flocks and weave at Luigi. A pizza that pops one
 * pops the others within popRadius too.
 */
export const LIKE_SWARM = {
  groupSize: 3, // icons per spawn
  spreadPx: 26, // how far apart they start
  wobble: 0.7, // radians they weave either side of the straight line
  wobbleMs: 260,
  popRadius: 46,
  scale: 0.8,
};

/**
 * The datacenter's surveillance drones: they hover high (pizzas fly under them, they fly over the
 * props) circling Luigi, and every few seconds dip down to fire insults: only then can a pizza hit them.
 */
export const DRONE = {
  keepDistance: 250,
  dipEveryMs: [2600, 4200] as [number, number],
  dipMs: 1700, // low, in reach
  fireAtMs: 700, // into the dip: the insults fly
  shots: 2,
  spreadDeg: 16,
};

/**
 * The datacenter's server racks: standing cover (the level's `serverRacks`). From `toppleFrom`
 * now and then one wobbles (a red zone on the floor shows where it will land) and falls over:
 * whoever is under it is crushed, Haters and Luigi alike; it lies there as cover, then is hauled
 * back up. From `overheatFrom` one overheats now and then: it glows red and beeps, a pizza on it
 * cools it (+coolScore); too late, and it bursts in a ring of sparks that hurts everyone near.
 */
export const SERVER_RACKS = {
  toppleEveryMs: [7000, 11000] as [number, number],
  wobbleMs: 1300,
  downMs: [6000, 8000] as [number, number],
  overheatEveryMs: [9000, 13000] as [number, number],
  fuseMs: 3600, // glowing and beeping: time to cool it
  burstRadius: 110,
  coolScore: 25,
  crushScore: 10, // per Hater crushed
};

/**
 * The datacenter's power cuts: from the level's wave on, now and then the lights flicker and go
 * out. Only a circle of emergency light around Luigi, the LEDs and the Haters' eyes show.
 */
export const POWER_CUTS = {
  everyMs: [13000, 18000] as [number, number],
  flickerMs: 900,
  darkMs: [4500, 6500] as [number, number],
  radius: 150, // the light around Luigi
  density: 0.88,
};

/** The datacenter's cooling vapour: jets of cold vapour hiss out of the floor vents and hide the floor around them. */
export const VAPOUR = {
  everyMs: [4000, 6500] as [number, number],
  warnMs: 700, // the vent hisses and frosts first
  riseMs: 700,
  holdMs: [2600, 3800] as [number, number],
  fadeMs: 1200,
  width: 230, // the cloud (px)
  height: 150,
};

/**
 * The Algorithm (the datacenter's boss). Its shards orbit the eye; its volleys spell words
 * (CODE_WORDS in art/bosses/algorithm.ts), sometimes LUIGI. It learns how Luigi moves: the longer
 * he keeps going one way, the more it aims where he'll be (a red reticle shows its guess).
 */
export const ALGORITHM = {
  orbitMs: 5200, // one turn of the firewall shards
  orbitRx: 80, // the shards' ring (px)
  orbitRy: 64,
  learnRate: 1.6, // per second: how fast it picks up a habit (and forgets it when Luigi changes)
  leadMs: 650, // how far ahead it aims, at full confidence
  easterEggChance: 0.18, // a 5-string volley spells LUIGI instead
  letterMs: 900, // a swatted string's letter floats up this long
  hologramMs: 2600, // the old boss's face flickers beside it this long
};

/** A non-lethal pizza hit pushes the enemy back. */
export const ENEMY_HIT = {
  stunMs: 180,
  knockback: 220,
};

/** Cop charge. */
export const COP_CHARGE = {
  range: 280, // starts winding up when Luigi is this close (px)
  windupMs: 550, // "!" + tremble: time to get out of the way
  speed: 440,
  durationMs: 650,
  recoverMs: 650, // dazed after the charge
  cooldownMs: 2500,
};

/** Cop pepper spray: close range, after a short "can up" wind-up, sprays a cone at Luigi. */
export const COP_SPRAY = {
  range: 130, // sprays when Luigi is this close (closer than the charge range)
  reach: 125, // how far the cloud goes (px)
  coneDeg: 24, // half-angle of the cone
  windupMs: 450,
  durationMs: 650,
  cooldownMs: 3500,
};

/** Hoodie shouting. */
export const HOODIE_SHOUT = {
  keepDistance: 230, // preferred distance from Luigi (px)
  everyMs: 2400, // time between shouts (+ random up to 800)
  range: 420, // only shouts when Luigi is this close
  speed: 210, // speech bubble speed
  lifetimeMs: 2600,
};

// ---------- Waves ----------

export const WAVES = {
  beforeBoss: 5, // the boss arrives after this wave
  bannerMs: 1500, // "Wave N" banner before enemies arrive
  breakMs: 2000, // pause after a wave is cleared
  clearBonus: 50, // × wave number
  clearHeal: 1, // hearts given back for clearing a wave (up to PLAYER.lives)
};

/** Difficulty curve for wave n (1-based). */
export const WAVE_CURVE = {
  count: (n: number) => 6 + 4 * (n - 1),
  spawnMs: (n: number) => Math.max(350, 1300 - 150 * (n - 1)),
  speedMin: (n: number) => 60 + 10 * (n - 1),
  speedMax: (n: number) => 110 + 12 * (n - 1),
};

// ---------- Final bosses (Lady Bufala, Il Buffone: same rules, different looks) ----------

export const BOSS = {
  hp: 1, // weak-spot hits to win
  speed: [40, 55, 70], // per phase (phase = hits taken)
  throwMs: [2000, 1600, 1200], // time between volleys, per phase
  volley: [3, 5, 7], // projectiles per volley, per phase
  shotSpeed: [200, 240, 280],
  spreadDeg: 14, // angle between projectiles in a volley
  summonMs: 5000, // calls racists this often
  summonCount: 2,
  maxMinions: 3, // never more racists than this on screen during the fight
  minionWave: 3, // minions walk at this wave's speed
  exposedMs: 3500, // weak spot window after all the armour is gone
  armorRounds: 2, // full sets of armour (posters, balloons) to break before the weak spot opens
  slamEveryMs: 4500, // ground attack (tentacle slam, pie rain)
  slamWarnMs: 900, // red warning circle: time to dodge
  slamRadius: 42,
  armorScore: 5,
  score: 1000,
};

/** Lady Bufala's other attack: she shouts into a microphone and sound waves fan out towards Luigi. */
export const MIC_BLAST = {
  warnMs: 900, // the mic squeals and the cone glows before the first wave
  waves: [3, 4, 5], // per phase
  waveGapMs: 240,
  speed: 380, // px/s
  range: 760,
  halfAngle: [0.3, 0.36, 0.44], // half the cone's width (radians), per phase
  thickness: 16, // a wave hurts Luigi if his feet are this close to it
};

/** The Court Jester's ground attack: pies falling from the sky. */
export const PIE_RAIN = {
  count: [4, 6, 8], // pies per rain, per phase
  warnMs: 1000, // shadow on the ground before each pie lands
  fallMs: 380, // the pie is visible falling for the end of the warning
  staggerMs: 140, // between one pie and the next
  radius: 30, // splash that hurts Luigi
  spreadPx: 150, // how far around Luigi the others land
};

/** The Polder Devil's ground attack: a line of fire across the square, through Luigi. */
export const FIRE_LINE = {
  count: [1, 2, 3], // lines per attack, per phase (a cross from phase 2)
  warnMs: 1000, // the line glows on the ground first
  burnMs: 650,
  halfWidth: 20, // Luigi this close to the line gets burnt
};

/** Mister Rancid (Paris's boss): after a throw his hand stays empty this long, then a new chunk of uranium. */
export const RANCID = {
  rearmMs: 450,
};

/** Mister Rancid's radioactive clouds: glowing green zones of fallout; standing in one hurts. */
export const FALLOUT_CLOUD = {
  count: [2, 3, 4], // clouds per attack, per phase (the first one where Luigi stands)
  warnMs: 900, // a faint green ring first (a Geiger counter crackles)
  lingerMs: 3200, // then the cloud hangs there
  radius: 46, // ground ellipse (half width; height is ×0.45)
  spreadPx: 170,
  hurtEveryMs: 600, // checks while Luigi stands in it (he blinks safe after each hit anyway)
};

/** Mister Rancid's giant gold coins: they roll across the square along lanes. Sidestep them. */
export const GOLD_COIN = {
  lanes: [1, 2, 3], // per phase (the first lane where Luigi's feet are)
  warnMs: 1000, // the lane flashes yellow first
  speed: 520, // px/s
  radius: 22, // hurts Luigi if his feet are this close
  laneGap: 90, // px between lanes
  staggerMs: 260,
};

/** Der Maler (Berlin's boss): after each shot the cannon shows the "fired" frame this long. */
export const MALER = {
  firedMs: 380,
};

/**
 * Der Maler's grey flood: grey paint pours in from both sides of the square and closes in,
 * leaving only a strip around where Luigi stood. Standing in the paint hurts.
 */
export const GREY_FLOOD = {
  warnMs: 1000, // the edges glow grey first, the safe strip is marked
  closeMs: 1400, // the paint creeps in
  holdMs: 1500, // then it stays a moment
  recedeMs: 600,
  gap: [240, 200, 170], // width of the safe strip, per phase (px)
  hurtEveryMs: 600,
};

/** Der Maler's paint-bucket drop: giant buckets of grey paint fall where Luigi stands; the splash hurts. */
export const PAINT_BUCKET = {
  count: [2, 3, 4], // per attack, per phase (the first one right on Luigi)
  warnMs: 1000, // a shadow on the ground first
  fallMs: 380,
  staggerMs: 260,
  radius: 38,
  spreadPx: 150,
  stainMs: 2200, // the grey splash stays on the ground (just a stain)
};

/** The Court Jester's trick when his nose is exposed: copies of himself, shuffled. */
export const JESTER_DECOYS = {
  copies: 2,
  spreadPx: 170, // distance between the three of them
  swaps: 3, // shuffles before they settle
  swapMs: 280,
  exposedMs: 5500, // longer window than BOSS.exposedMs: find the real one first
};

// ---------- Pickups and specials ----------

/**
 * Power-ups dropped by defeated racists. Moka: carried, used with E / right-click, blows up every
 * racist around. Chili / garlic: for a few seconds Luigi throws them instead of pizzas, much faster.
 */
export const POWERUPS = {
  dropChance: { cop: 0.2, hoodie: 0.12, blackshirt: 0.06, tattoo: 0.06, greenshirt: 0.08, fatbike: 0.12, imp: 0.04, beret: 0.06, shieldcop: 0.2, skinhead: 0.08, megaphone: 0.12, militia: 0.08, capshouter: 0.12, heavy: 0.15, bot: 0.06, troll: 0.12, robodog: 0.2, like: 0.02, drone: 0.15 } satisfies Record<EnemyKind, number>,
  weights: { moka: 0.3, chili: 0.35, garlic: 0.35 },
  lifetimeMs: 8000, // on the ground
  blinkMs: 3000,
  pickupRange: 28,
  rapidMs: 5000, // chili / garlic duration
  rapidCooldownMs: 85, // instead of PIZZA.cooldownMs (about 3× faster)
  mokaMax: 3, // mokas Luigi can carry
  mokaFuseMs: 700, // bubbling before the blast
  mokaRadius: 150,
};
export type PowerUpType = keyof typeof POWERUPS.weights;
export type RapidType = Exclude<PowerUpType, 'moka'>;

/** Combo: kills close together raise a score multiplier. */
export const COMBO = {
  windowMs: 2200, // time allowed between kills to keep the combo
  thresholds: [3, 6, 10, 15], // kills needed for ×2, ×3, ×4, ×5
};

/** Nonna special: a meter filled by kills; N sends her across the square with her slipper. */
export const NONNA = {
  killsToFill: 20,
  runMs: 3200, // time to cross the screen
  freezeMs: 1900, // racists are frozen in fear when she arrives
};

/** Heart pickup: now and then a heart appears in the square and gives back a life. */
export const HEART_PICKUP = {
  everyMs: [15000, 25000], // time between appearances (only while Luigi has lost a life)
  lifetimeMs: 9000,
  blinkMs: 3000, // blinks during its last seconds
  pickupRange: 28,
};

// ---------- Vehicles ----------

export interface VehicleTuning {
  hp: number; // hits it takes for Luigi
  speedMul: number; // Luigi's speed while riding
  mountRange: number; // how close Luigi must be to get on (px)
  respawnMs: [number, number]; // a new one appears this long after one is taken
  maxParked: number;
}

/**
 * Amsterdam's krul urinals: walk into the way in and Luigi hides inside. Unseen and safe; the
 * racists lose him and wander. Out by himself after hideMs, or earlier by throwing. The urinal
 * is then busy for a while.
 */
export const HIDEOUT = {
  hideMs: 5000,
  minMs: 600, // inside at least this long before throwing gets him out
  busyMs: 10000, // after he comes out, that urinal can't be used again for this long
  enterRange: 24, // how close his feet must get to the way in (px)
  wanderMs: 1400, // the racists pick a new spot to search this often
};

/**
 * Amsterdam's boats: they sail along the canal (under the bridges) and sink when hit enough.
 * Small: a rowboat, one racist. Medium: a motor sloop, two racists who shout insults at Luigi.
 * Big: a tour boat full of tourists: it sinks too, but gives nothing (they swim to the quay).
 */
export const BOATS = {
  firstMs: 5000,
  everyMs: [7000, 12000] as [number, number],
  maxAtOnce: 2,
  sinkMs: 1400,
  kinds: {
    small: { weight: 0.45, hp: 1, speed: [60, 80] as [number, number], score: 20 },
    medium: { weight: 0.35, hp: 3, speed: [75, 95] as [number, number], score: 50, shoutEveryMs: [2500, 4000] as [number, number] },
    big: { weight: 0.2, hp: 6, speed: [40, 50] as [number, number], score: 0 },
  },
};

/** Two quick Space presses next to a vehicle = get on. */
export const DOUBLE_TAP_MS = 350;

export const SCOOTER: VehicleTuning = {
  hp: 1,
  speedMul: 1.7,
  mountRange: 60,
  respawnMs: [15000, 25000],
  maxParked: 2,
};

/** The "auto blu" (official car): like the scooter, but takes 2 hits. */
export const CAR: VehicleTuning = {
  hp: 2,
  speedMul: 1.7,
  mountRange: 80,
  respawnMs: [30000, 45000],
  maxParked: 1,
};
