/**
 * Pixel art as text. One character = one pixel, colours from PALETTE.
 * '.' is transparent. Edit these grids to change the art — no tools needed.
 *
 * Art direction: "Fumetto" (big heads, thick outlines) + "colour comes back":
 * Luigi is warm & colourful, racists are grey with only propaganda red.
 */

export const PALETTE: Record<string, string> = {
  K: '#1b1b1f', // outline
  // Luigi
  S: '#f2c29b', // skin
  s: '#d39b74', // skin shadow
  H: '#3b2416', // hair / moustache
  W: '#f6f3ea', // white pizzaiolo shirt
  w: '#c9c2b1', // shirt shadow
  R: '#d62828', // bandana
  r: '#8f1b1b', // bandana dark
  G: '#2a9d8f', // green neckerchief (red-white-green!)
  g: '#1d6b62',
  B: '#2b3a55', // trousers
  b: '#5a3a22', // shoes
  // Racists (desaturated)
  l: '#e3d5c8', // shine on the shaved head
  P: '#c9b8a8', // pale skin
  p: '#a89585',
  J: '#5c6370', // grey bomber jacket
  j: '#3f444e',
  T: '#2f3136', // trousers
  O: '#1f1f1f', // boots
  M: '#e63946', // propaganda red (megaphone, armband, angry mouth)
  m: '#a4161a',
  X: '#3d4148', // charcoal hoodie
  x: '#2b2e33',
  // Pigeon
  Q: '#6b7785',
  q: '#9aa5b1',
  v: '#5e8c7a', // iridescent neck
  Y: '#f4a261', // beak & feet
  // Pizza
  C: '#e9c46a', // crust
  c: '#fff3b0', // cheese / highlight
};

export type Facing = 'down' | 'up' | 'side';

/** A character = 17 body rows + 3 leg rows, so walk frames only swap the legs. */
interface CharacterArt {
  body: Record<Facing, string[]>;
  legs: Record<Facing, [idle: string[], stepA: string[], stepB: string[]]>;
}

const FRONT_LEGS = (L: string, F: string): [string[], string[], string[]] => [
  [`...K${L}${L}K..K${L}${L}K...`, `...K${F}${F}K..K${F}${F}K...`, '...KKKK..KKKK...'],
  [`...K${F}${F}K..K${L}${L}K...`, `...KKKK..K${F}${F}K...`, '..........KKKK..'],
  [`...K${L}${L}K..K${F}${F}K...`, `...K${F}${F}K..KKKK...`, '...KKKK.........'],
];

// ---------------- Luigi ----------------

const LUIGI_HEAD_DOWN = [
  '....KKKKKKKK....',
  '...KRRRRRRRRK...',
  '..KRRRRRRRRRRK..',
  '..KrrrrrrrrrrK..',
  '..KHSSSSSSSSHK..',
  '..KSSKSSSSKSSK..',
  '..KSSSSssSSSSK..',
  '..KSHHHHHHHHSK..',
  '...KsSSSSSSsK...',
];

const LUIGI_TORSO_FRONT = [
  '..KWWWWWWWWWWK..',
  '..KSWWWWWWWWSK..',
  '..KSWWWWWWWWSK..',
  '..KKwwwwwwwwKK..',
  '...KBBBBBBBBK...',
  '...KBBBKKBBBK...',
];

export const LUIGI: CharacterArt = {
  body: {
    down: [...LUIGI_HEAD_DOWN, '....KKGGGGKK....', '...KWWGggGWWK...', ...LUIGI_TORSO_FRONT],
    up: [
      '....KKKKKKKK....',
      '...KRRRRRRRRK...',
      '..KRRRRRRRRRRK..',
      '..KrrrrrrrrrrK..',
      '..KHHHHHHHHHHK..',
      '..KHHHHHHHHHHK..',
      '..KHHHrRRrHHHK..',
      '..KHHHHrrHHHHK..',
      '...KsHHHHHHsK...',
      '....KKGGGGKK....',
      '...KWWGGGGWWK...',
      ...LUIGI_TORSO_FRONT,
    ],
    side: [
      '.....KKKKKKK....',
      '....KRRRRRRRK...',
      '...KRRRRRRRRRK..',
      '..KrKrrrrrrrrK..',
      '.KrK.KHHSSSSSK..',
      '..K..KHSSSSKSK..',
      '.....KHSSSSSSSK.',
      '.....KSSSHHHHHK.',
      '......KsSSSSsK..',
      '.......KGGGK....',
      '......KWWGGWK...',
      '.....KWWWWWWWK..',
      '.....KWWSSWWWK..',
      '.....KWWSSWWWK..',
      '.....KwwwwwwwK..',
      '.....KBBBBBBBK..',
      '.....KBBBBBBBK..',
    ],
  },
  legs: {
    down: FRONT_LEGS('B', 'b'),
    up: FRONT_LEGS('B', 'b'),
    side: [
      ['......KBBKBBK...', '......KbbKbbbK..', '......KKKKKKKK..'],
      ['.....KBBK.KBBK..', '....KbbK...KbbbK', '....KKKK...KKKKK'],
      ['......KBBKBBK...', '......KbbKbbbK..', '......KKKKKKKK..'],
    ],
  },
};

// ---------------- Racists (fictional, generic) ----------------
// All shaved heads. Two outfits: bomber jacket (1 hit) and hoodie (2 hits).

const SHAVED_HEAD: Record<Facing, string[]> = {
  down: [
    '................',
    '....KKKKKKKK....',
    '...KPPllPPPPK...',
    '..KPPlPPPPPPPK..',
    '..KPPPPPPPPPPK..',
    '..KPKKPPPPKKPK..', // angry brows
    '..KPPKPPPPKPPK..',
    '..KPPPPppPPPPK..',
    '..KPPKMMMMKPPK..', // shouting
    '...KPPKKKKPPK...',
  ],
  up: [
    '................',
    '....KKKKKKKK....',
    '...KPPllPPPPK...',
    '..KPPlPPPPPPPK..',
    '..KPPPPPPPPPPK..',
    '..KPPPPPPPPPPK..',
    '..KPPPPPPPPPPK..',
    '..KpPPPPPPPPpK..',
    '..KpppPPPPpppK..', // neck folds
    '...KPPPPPPPPK...',
  ],
  side: [
    '................',
    '.....KKKKKKK....',
    '....KPPlPPPPK...',
    '...KPPlPPPPPK...',
    '...KPPPPPPPPK...',
    '...KpPPPPKKPK...',
    '...KPPPPPPKPPK..',
    '...KPPPPPPPPK...',
    '...KPPPPPKMMK...',
    '....KpPPPPKK....',
  ],
};

const BOMBER_TORSO: Record<Facing, string[]> = {
  down: [
    '...KKJJJJJJKK...',
    '..KJJJJjjJJJJK..',
    '..KJMJJjjJJJJK..', // red armband
    '..KJJJJjjJJJJK..',
    '..KPjjjjjjjjPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '...KKJJJJJJKK...',
    '..KJJJJJJJJJJK..',
    '..KJJJJJJJJJMK..',
    '..KJJJJJJJJJJK..',
    '..KPjjjjjjjjPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KJJJJJK.....',
    '...KJJJJJJJKKK..',
    '...KJJJJJPKMMMK.', // megaphone
    '...KJJJJJJKMMMMK',
    '...KjjjjjjjKKKK.',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

const HOODIE_TORSO: Record<Facing, string[]> = {
  down: [
    '..KXXXKKKKXXXK..', // hood bunched round the neck
    '..KXXXXwXwXXXK..', // drawstrings
    '..KXXXXwXwXXXK..',
    '..KXXMMMMMMXXK..', // red slogan print
    '..KPxxxxxxxxPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '..KXXXXXXXXXXK..',
    '..KXxXXXXXXxXK..', // hood down on the back
    '..KXXxxxxxxXXK..',
    '..KXXXXXXXXXXK..',
    '..KPxxxxxxxxPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KXXXXXK.....',
    '...KXXXXXXXKKK..',
    '..KxXXXXXPKMMMK.', // hood bump + megaphone
    '..KxXXXXXXKMMMMK',
    '...KxxxxxxxKKKK.',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

const RACIST_LEGS: CharacterArt['legs'] = {
  down: FRONT_LEGS('T', 'O'),
  up: FRONT_LEGS('T', 'O'),
  side: [
    ['.....KTTKTTK....', '.....KOOKOOOK...', '.....KKKKKKKK...'],
    ['....KTTK.KTTK...', '...KOOK...KOOOK.', '...KKKK...KKKKK.'],
    ['.....KTTKTTK....', '.....KOOKOOOK...', '.....KKKKKKKK...'],
  ],
};

const outfit = (torso: Record<Facing, string[]>): CharacterArt => ({
  body: {
    down: [...SHAVED_HEAD.down, ...torso.down],
    up: [...SHAVED_HEAD.up, ...torso.up],
    side: [...SHAVED_HEAD.side, ...torso.side],
  },
  legs: RACIST_LEGS,
});

export const RACIST = outfit(BOMBER_TORSO);
export const HOODIE = outfit(HOODIE_TORSO);

// ---------------- Props ----------------

export const PIGEON: [string[], string[]] = [
  [
    '......KKK...',
    '.....KQQQK..',
    '.....KQKQYK.',
    '.KK..KvvQK..',
    'KqqKKqqqqK..',
    'KqqqqqqqqqK.',
    '.KqqqqqqqK..',
    '..KKKKKKK...',
    '....Y..Y....',
  ],
  [
    'KK....KKK...',
    'KqK..KQQQK..',
    '.KqK.KQKQYK.',
    '..KqKKvvQK..',
    '...KqqqqqK..',
    '..KqqqqqqqK.',
    '..KqqqqqqK..',
    '...KKKKKK...',
    '....Y..Y....',
  ],
];

export const PIZZA = [
  '..KKKKK..',
  '.KCCCCCK.',
  'KCMcMMGCK',
  'KCMMGMcCK',
  'KCcMMMMCK',
  'KCMMcGMCK',
  '.KCCCCCK.',
  '..KKKKK..',
];

export const HEART = [
  '.KK...KK.',
  'KMMK.KMMK',
  'KMcMKMMMK',
  'KMMMMMMMK',
  '.KMMMMMK.',
  '..KMMMK..',
  '...KMK...',
  '....K....',
];

/** Full 20-row grid for a facing + frame (0 idle, 1 step A, 2 step B). */
export function characterFrame(art: CharacterArt, facing: Facing, frame: 0 | 1 | 2): string[] {
  return [...art.body[facing], ...art.legs[facing][frame]];
}
