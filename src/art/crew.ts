import type { Facing } from './sprites.ts';

/**
 * The datacenter's crew, as text grids (one letter = one pixel, colours from CREW_PALETTE), all
 * original: boxy bots with a screen for a face, green fairy-tale trolls with a glowing keyboard,
 * robot security dogs, surveillance drones and "like" icons. Same 16 × 20 frames as the other
 * characters (17 body rows + 3 leg rows), so they walk, face and fit the same hit box.
 * No logos, no real product's look.
 */

export const CREW_PALETTE: Record<string, string> = {
  K: '#1b1b1f', // outline
  // Bots
  C: '#8f98ad', // casing
  c: '#646c82',
  L: '#c3c9d6', // casing light
  S: '#0c1f16', // screen
  E: '#ff3f5a', // angry red eyes, antenna light
  G: '#3dff7a', // the screen's green mouth
  V: '#3a4052', // vents
  // Trolls
  T: '#6fae4a', // green skin
  t: '#4a7a33',
  N: '#8ccf5c', // the big nose
  H: '#e8772e', // the tuft of hair
  W: '#ffffff', // eye white
  P: '#1b1b1f', // pupil
  M: '#6b1f2a', // mouth
  D: '#7a5a3a', // tunic
  d: '#54402a',
  Y: '#1f2740', // keyboard
  Q: '#3ef0ff', // its glowing keys
  // Robot dogs
  B: '#5d6680', // body
  b: '#3e455a',
  R: '#ff3f5a', // visor eye
  J: '#c9ced9', // joints
  U: '#14161f', // visor
  // Drones (and the rotor blur)
  w: '#c9ced9',
  // Likes
  I: '#ff4f9a', // the badge: pink (no real app's blue)
  i: '#c2306e',
};

type Legs = [idle: string[], stepA: string[], stepB: string[]];
interface CrewArt {
  body: Record<Facing, string[]>;
  legs: Record<Facing, Legs>;
}

/** Full 20-row grid for a facing + frame (0 idle, 1 step A, 2 step B). */
export function crewFrame(art: CrewArt, facing: Facing, frame: 0 | 1 | 2): string[] {
  return [...art.body[facing], ...art.legs[facing][frame]];
}

// ---------- Bot ----------

const BOT_TOP = ['......KEEK......', '.......KK.......', '...KKKKKKKKKK...', '..KLLLLLLLLLLK..'];
const BOT_BODY_FRONT = ['..KCCCCCCCCCCK..', '...KKKKccKKKK...', '..KKCCCCCCCCKK..', '.KcKCLLLLLLCKcK.', '.KcKCVVVVVVCKcK.', '.KKKCLLLLLLCKKK.', '...KCCCCCCCCK...', '...KKKKKKKKKK...'];
const BOT_LEGS_FRONT: Legs = [
  ['....KcK..KcK....', '....KcK..KcK....', '...KKKK..KKKK...'],
  ['....KcK..KcK....', '...KKKK..KcK....', '.........KKKK...'],
  ['....KcK..KcK....', '....KcK..KKKK...', '...KKKK.........'],
];

export const BOT: CrewArt = {
  body: {
    down: [...BOT_TOP, '..KLSSSSSSSSCK..', '..KLSESSSSESCK..', '..KLSEESSEESCK..', '..KLSSSSSSSSCK..', '..KLSSGSGSGSCK..', ...BOT_BODY_FRONT],
    up: [...BOT_TOP, '..KLCCCCCCCCcK..', '..KLCVVVVVVCcK..', '..KLCCCCCCCCcK..', '..KLCVVVVVVCcK..', '..KLCCCCCCCCcK..', ...BOT_BODY_FRONT.map((r, i) => (i === 4 ? '.KcKCccccccCKcK.' : r))],
    side: [
      '......KEEK......',
      '.......KK.......',
      '....KKKKKKKK....',
      '...KLLLLLLLLK...',
      '...KLCCCCCSSK...',
      '...KLCCCCCSEK...',
      '...KLCCCCCSEK...',
      '...KLCCCCCSSK...',
      '...KLCCCCCSGK...',
      '...KCCCCCCCCK...',
      '.....KKccKK.....',
      '....KKCCCCKK....',
      '....KCLLLLCK....',
      '....KCLcKLCK....',
      '....KCLLLLCK....',
      '....KCCCCCCK....',
      '....KKKKKKKK....',
    ],
  },
  legs: {
    down: BOT_LEGS_FRONT,
    up: BOT_LEGS_FRONT,
    side: [
      ['.....KcKKcK.....', '.....KcKKcK.....', '....KKKKKKKK....'],
      ['.....KcKKcK.....', '....KcK..KcK....', '...KKK....KKK...'],
      ['.....KcKKcK.....', '.....KcKKcK.....', '.....KKKKKK.....'],
    ],
  },
};

// ---------- Troll ----------

const TROLL_TOP = ['.......HH.......', '......HHHH......', '.....KKHHKK.....', '...KKTTTTTTKK...', 'KK.KTTTTTTTTK.KK'];
const TROLL_LEGS_FRONT: Legs = [
  ['....KTK..KTK....', '...KTTK..KTTK...', '...KKKK..KKKK...'],
  ['....KTK..KTK....', '...KTTK..KKKK...', '...KKKK.........'],
  ['....KTK..KTK....', '...KKKK..KTTK...', '.........KKKK...'],
];

export const TROLL: CrewArt = {
  body: {
    down: [
      ...TROLL_TOP,
      'KTKKTWWTTWWTKKTK',
      '.KTTTWPTTWPTTTK.',
      '..KTTTTNNTTTTK..',
      '..KTTTNNNNTTTK..',
      '..KTTMMNNMMTTK..',
      '...KTTMMMMTTK...',
      '....KKKKKKKK....',
      '...KDDDDDDDDK...',
      '..KTKDDDDDKYYK..', // the glowing keyboard under his arm
      '..KTKDDDDDKYQK..',
      '...KKdddddKYYK..',
      '....KKKKKKKKK...',
    ],
    up: [
      ...TROLL_TOP,
      'KTKKTTTTTTTTKKTK',
      '.KTTTTTTTTTTTTK.',
      '..KtTTTTTTTTtK..',
      '..KttTTTTTTttK..',
      '..KtttTTTTtttK..',
      '...KttttttttK...',
      '....KKKKKKKK....',
      '...KDDDDDDDDK...',
      '..KYYKDDDDDKTK..',
      '..KYQKDDDDDKTK..',
      '..KYYKdddddKK...',
      '....KKKKKKKKK...',
    ],
    side: [
      '......HH........',
      '.....HHHH.......',
      '....KKHHKK......',
      '...KTTTTTTKK....',
      '..KTTTTTTTTK....',
      'KKTTTTTTWWTK....',
      'KTKTTTTTWPTK....',
      '.KTTTTTTTTNNK...',
      '..KTTTTTTNNNNK..',
      '..KTTTTTMMNNK...',
      '...KTTTTMMMK....',
      '....KKKKKKK.....',
      '....KDDDDDDK....',
      '...KYYKDDKTK....',
      '...KYQKDDKTK....',
      '...KYYKddddK....',
      '....KKKKKKKK....',
    ],
  },
  legs: {
    down: TROLL_LEGS_FRONT,
    up: TROLL_LEGS_FRONT,
    side: [
      ['.....KTKKTK.....', '....KTTKKTTK....', '....KKKKKKKK....'],
      ['.....KTKKTK.....', '....KTTK.KTTK...', '....KKKK.KKKK...'],
      ['.....KTKKTK.....', '.....KTTKTTK....', '.....KKKKKKK....'],
    ],
  },
};

// ---------- Robot dog ----------

const EMPTY = '................';
const DOG_FRONT_LOW = ['..KKBBBBBBBBKK..', '.KBBLLLLLLLLBBK.', '.KBBBBBBBBBBBBK.', '.KbbbbbbbbbbbbK.', '..KKKKKKKKKKKK..'];
const DOG_LEGS_FRONT: Legs = [
  ['..KJK......KJK..', '..KBK......KBK..', '..KKK......KKK..'],
  ['..KJK......KJK..', '..KKK......KBK..', '...........KKK..'],
  ['..KJK......KJK..', '..KBK......KKK..', '..KKK...........'],
];

export const ROBODOG: CrewArt = {
  body: {
    down: [...Array(7).fill(EMPTY), '....KKKKKKKK....', '...KLLLLLLLLK...', '...KUUUUUUUUK...', '...KURRRRRRUK...', '...KUUUUUUUUK...', ...DOG_FRONT_LOW],
    up: [...Array(7).fill(EMPTY), '....KKKKKKKK....', '...KLLLLLLLLK...', '...KBBBBBBBBK...', '...KBbBBBBbBK...', '...KBBBBBBBBK...', ...DOG_FRONT_LOW],
    side: [
      ...Array(9).fill(EMPTY),
      '..........KKKK..',
      '.........KLLLLK.',
      '..KKKKKKKKUURRK.',
      '.KBLLLLLLLKUUUK.',
      'KBBBBBBBBBBKKK..',
      'KBBBBBBBBBBBK...',
      'KbbbbbbbbbbbK...',
      '.KKKKKKKKKKKK...',
    ],
  },
  legs: {
    down: DOG_LEGS_FRONT,
    up: DOG_LEGS_FRONT,
    side: [
      ['.KJK.....KJK....', '.KBK.....KBK....', '.KKK.....KKK....'],
      ['.KJK.....KJK....', 'KBK.......KBK...', 'KK.........KK...'],
      ['..KJK...KJK.....', '...KBK.KBK......', '...KK...KK......'],
    ],
  },
};

// ---------- Drone (no facings: it hovers high, or dips low) ----------

const DRONE_ROTORS = ['wwwww......wwwww', '.www........www.'];
const DRONE_BODY = ['..K..........K..', '..K..KKKKKK..K..', '..KKKLLLLLLKKK..', '....KBBBBBBK....', '....KBBRRBBK....', '.....KBRRBK.....', '......KKKK......'];

/** 16 × 20: the drone in the top rows (high, out of reach) or lower down (dipped, in reach). Frame: rotor blur. */
export function droneFrame(low: boolean, frame: number): string[] {
  const drone = [DRONE_ROTORS[frame % 2], ...DRONE_BODY];
  const above = low ? 8 : 0;
  return [...Array(above).fill(EMPTY), ...drone, ...Array(20 - above - drone.length).fill(EMPTY)];
}

// ---------- Like icon ----------

const LIKE = [
  '...KKKKKKKKKK...',
  '..KIIIIIIIIIIK..',
  '.KIIIIIWWIIIIIK.',
  '.KIIIIWWWIIIIIK.',
  '.KIIIIWWIIIIIIK.',
  '.KIWWIWWWWWWIIK.',
  '.KIWWIWWWWWWWIK.',
  '.KIWWIWWWWWWIIK.',
  '.KIWWIWWWWWWWIK.',
  '.KIWWIWWWWWWIIK.',
  '.KiiiiiiiiiiiiK.',
  '..KiiiiiiiiiiK..',
  '...KKKKKKKKKK...',
  '......KiK.......',
  '.......K........',
];

/** 16 × 20: a made-up thumbs-up badge, bobbing (frame 0..2). */
export function likeFrame(frame: number): string[] {
  const above = [3, 2, 4][frame % 3];
  return [...Array(above).fill(EMPTY), ...LIKE, ...Array(20 - above - LIKE.length).fill(EMPTY)];
}

/** Every crew look, by name, as 3 facings × 3 frames (the drone and the like look the same every way). */
export function crewLook(name: 'bot' | 'troll' | 'robodog' | 'drone' | 'like', facing: Facing, frame: 0 | 1 | 2): string[] {
  if (name === 'bot') return crewFrame(BOT, facing, frame);
  if (name === 'troll') return crewFrame(TROLL, facing, frame);
  if (name === 'robodog') return crewFrame(ROBODOG, facing, frame);
  if (name === 'drone') return droneFrame(false, frame);
  return likeFrame(frame);
}
export const CREW_LOOKS = ['bot', 'troll', 'robodog', 'drone', 'like'] as const;
