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
  X: '#1e1f23', // black hoodie
  x: '#0f1012',
  N: '#2a2a30', // black shirt
  n: '#16161a',
  U: '#2d4a7a', // tattoo ink
  Z: '#1f2a44', // riot helmet
  z: '#141b2e',
  V: '#7fa7c9', // raised visor
  D: '#2f4f8f', // blue uniform
  d: '#18203a',
  E: '#1a1a1f', // black uniform / helmet
  e: '#0d0d10',
  // Pigeon
  Q: '#6b7785',
  q: '#9aa5b1',
  v: '#5e8c7a', // iridescent neck
  Y: '#f4a261', // beak & feet
  // Pizza
  C: '#e9c46a', // crust
  c: '#fff3b0', // cheese / highlight
  // Camicie verdi
  A: '#4f7a3c', // green shirt
  a: '#33522a',
  I: '#9aa0a6', // horned helmet (iron)
  i: '#6b7178',
  h: '#efe6d2', // horns
  k: '#c2b38f',
  // Paris: berets, striped shirts
  F: '#2b2d42', // beret
  f: '#17182a',
  u: '#2f3d6b', // navy stripes
  // Berlin: bomber jackets (dull olive, orange lining on the sleeve pocket)
  L: '#565c47', // bomber jacket
  t: '#3a3f30', // its ribbed collar, cuffs and zip
  y: '#c9732a', // the orange lining
  // Washington: plain polos, coyote-brown tactical trousers, caps (no text, no logos)
  '1': '#2a3350', // navy polo
  '2': '#1a2036',
  '3': '#2b2b30', // black polo
  '4': '#17171a',
  '5': '#8a6f4d', // coyote-brown tactical trousers
  '6': '#5f4b33',
  '7': '#1c1c20', // black cap
  '8': '#3a6fb5', // blue cap
  '9': '#2f7a4a', // green cap
  '0': '#b9bcc2', // grey sweatshirt
  o: '#8d9097',
  // Woodland camouflage (generic pattern, no insignia)
  '!': '#c8641a', // the heavies' orange cap (a dark, burnt orange)
  '?': '#8a3f0c', // its brim
  '~': '#3f4236', // a dark neck gaiter pulled up over the face
  '=': '#2a2c24', // its folds
  $: '#7d8a5a', // olive
  '%': '#4d5638', // dark green
  '^': '#8a7152', // brown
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
// All shaved heads. Three outfits: black hoodie, black shirt, bare tattooed torso.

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

// Black hoodie: bulky, hood round the shoulders, white drawstrings. Tough (2 hits).
const HOODIE_TORSO: Record<Facing, string[]> = {
  down: [
    '..KXXXKKKKXXXK..',
    '.KXXXXWXXWXXXXK.',
    '.KXXXXWXXWXXXXK.',
    '.KXXXMMMMMMXXXK.', // red slogan print
    '.KPKxxxxxxxxKPK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '..KXXXXXXXXXXK..',
    '.KXXxXXXXXXxXXK.', // hood down on the back
    '.KXXXxxxxxxXXXK.',
    '.KXXXXXXXXXXXXK.',
    '.KPKxxxxxxxxKPK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KXXXXXK.....',
    '..KXXXXXXXXKKK..',
    '.KxXXXXXXPKMMMK.', // hood bump + megaphone
    '.KxXXXXXXXKMMMMK',
    '..KxxxxxxxxKKKK.',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

// Black shirt: slim, short sleeves, buttons and a belt.
const BLACKSHIRT_TORSO: Record<Facing, string[]> = {
  down: [
    '...KKNNPPNNKK...',
    '..KPNNNnNNNNPK..',
    '..KPNNNlNNNNPK..',
    '..KPNNNnNNNNPK..',
    '..KPKKKYKKKKPK..', // belt buckle
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '...KKNNNNNNKK...',
    '..KPNNNNNNNNPK..',
    '..KPNNNNNNNNPK..',
    '..KPNNNNNNNNPK..',
    '..KPKKKKKKKKPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KNNNNNK.....',
    '...KNNNNNNNKKK..',
    '...KNNNNNPKMMMK.',
    '...KNNNNNNKMMMMK',
    '...KKKKKKKKKKKK.',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

// Bare torso covered in (generic) tattoos.
const TATTOO_TORSO: Record<Facing, string[]> = {
  down: [
    '...KKPPPPPPKK...',
    '..KPPUUPPUUPPK..',
    '..KUPPUUUUPPUK..',
    '..KUPPPUUPPPUK..',
    '..KPKKKKKKKKPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '...KKPPPPPPKK...',
    '..KPPPPPPPPPPK..',
    '..KPPUUUUUUPPK..',
    '..KPPPPUUPPPPK..',
    '..KPKKKKKKKKPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KPPPPPK.....',
    '...KPPPPPPPKKK..',
    '...KPUUPPPKMMMK.',
    '...KPPUPPPKMMMMK',
    '...KKKKKKKKKKKK.',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

/** Legs in trouser colour L with boots F. */
const enemyLegs = (L: string, F: string): CharacterArt['legs'] => ({
  down: FRONT_LEGS(L, F),
  up: FRONT_LEGS(L, F),
  side: [
    [`.....K${L}${L}K${L}${L}K....`, `.....K${F}${F}K${F}${F}${F}K...`, '.....KKKKKKKK...'],
    [`....K${L}${L}K.K${L}${L}K...`, `...K${F}${F}K...K${F}${F}${F}K.`, '...KKKK...KKKKK.'],
    [`.....K${L}${L}K${L}${L}K....`, `.....K${F}${F}K${F}${F}${F}K...`, '.....KKKKKKKK...'],
  ],
});

const outfit = (
  torso: Record<Facing, string[]>,
  head: Record<Facing, string[]> = SHAVED_HEAD,
  legs: CharacterArt['legs'] = enemyLegs('T', 'O'),
): CharacterArt => ({
  body: {
    down: [...head.down, ...torso.down],
    up: [...head.up, ...torso.up],
    side: [...head.side, ...torso.side],
  },
  legs,
});

// Riot cop (generic: colour schemes only, no real insignia or lettering).
// Helmet with the visor up, baton. Toughest (3 hits). Two looks: blue/black and black/red.
const RIOT_HELMET: Record<Facing, string[]> = {
  down: [
    '....KKKKKKKK....',
    '...KZZZZZZZZK...',
    '..KZZZZZZZZZZK..',
    '..KZzzzzzzzzZK..',
    '..KVVVVVVVVVVK..', // visor raised
    '..KPKKPPPPKKPK..',
    '..KPPKPPPPKPPK..',
    '..KZPPPppPPPZK..', // chin straps
    '..KZPKMMMMKPZK..',
    '...KZPKKKKPZK...',
  ],
  up: [
    '....KKKKKKKK....',
    '...KZZZZZZZZK...',
    '..KZZZZZZZZZZK..',
    '..KZZZZZZZZZZK..',
    '..KZZZZZZZZZZK..',
    '..KzzzzzzzzzzK..',
    '..KZZZZZZZZZZK..',
    '..KZPPPPPPPPZK..',
    '..KZPPPPPPPPZK..',
    '...KPPPPPPPPK...',
  ],
  side: [
    '.....KKKKKKK....',
    '....KZZZZZZZK...',
    '...KZZZZZZZZZK..',
    '...KzzzzzzzzZK..',
    '...KZZZVVVVVVK..',
    '...KZPPPPKKPK...',
    '...KZPPPPPKPPK..',
    '...KZPPPPPPPK...',
    '...KZPPPPKMMK...',
    '....KZPPPPKK....',
  ],
};

const COP_TORSO: Record<Facing, string[]> = {
  down: [
    '...KKDDDDDDKK...',
    '..KDDDDcDDDDDK.K', // badge; baton tip
    '..KDDDDDDDDDDKOK',
    '..KDDDDDDDDDDPOK', // hand gripping the baton
    '..KPKKKKKKKKKOK.',
    '...KddddddddK...',
    '...KdddKKdddK...',
  ],
  up: [
    '...KKDDDDDDKK...',
    '..KDDDDDDDDDDK..',
    '..KDDDDDDDDDDK..',
    '..KDDDDDDDDDDK..',
    '..KPKKKKKKKKPK..',
    '...KddddddddK...',
    '...KdddKKdddK...',
  ],
  side: [
    '....KDDDDDK..KK.',
    '...KDDDDDDDKKOK.', // baton raised
    '...KDDDDDDPOKK..',
    '...KDDDDDDDK....',
    '...KKKKKKKKK....',
    '....KdddddK.....',
    '....KdddddK.....',
  ],
};


// Camicie verdi: a viking-style helmet with two horns (generic: no emblems or lettering).
const HORNED_HELMET: Record<Facing, string[]> = {
  down: [
    'Kh............hK',
    'Khk...KKKK...khK',
    '.Khk.KIIIIK.khK.',
    '..KhKIIIIIIKhK..',
    '..KIIIIIIIIIIK..',
    '..KiiiiiiiiiiK..', // helmet rim
    '..KPKKPPPPKKPK..', // angry brows
    '..KPPKPppPKPPK..',
    '..KPPKMMMMKPPK..', // shouting
    '...KPPKKKKPPK...',
  ],
  up: [
    'Kh............hK',
    'Khk...KKKK...khK',
    '.Khk.KIIIIK.khK.',
    '..KhKIIIIIIKhK..',
    '..KIIIIIIIIIIK..',
    '..KiiiiiiiiiiK..',
    '..KPPPPPPPPPPK..',
    '..KpPPPPPPPPpK..',
    '..KpppPPPPpppK..', // neck folds
    '...KPPPPPPPPK...',
  ],
  side: [
    '...Kh.....hK....',
    '...KhkKKKKkhK...',
    '....KkIIIIIkK...',
    '...KIIIIIIIIIK..',
    '...KiiiiiiiiiK..',
    '...KpPPPPKKPK...',
    '...KPPPPPPKPPK..',
    '...KPPPPPPPPK...',
    '...KPPPPPKMMK...',
    '....KpPPPPKK....',
  ],
};

// Amsterdam's fatbike thug on foot, knocked off his bike: balaclava slid askew.
const BALACLAVA_HEAD: Record<Facing, string[]> = {
  down: [
    '................',
    '....KKKKKKKK....',
    '...KEEEEEEEEK...',
    '..KEEEEEEEEEEK..',
    '..KEEEEEEEEEEK..',
    '..KEEEPPPPPPPK..', // the eye slit slid sideways
    '..KEEEPKPPPKPK..',
    '..KEEEEEEEEEEK..',
    '..KEEEEEPPPEEK..', // mouth hole off-centre
    '...KEEEEEEEEK...',
  ],
  up: [
    '................',
    '....KKKKKKKK....',
    '...KEEEEEEEEK...',
    '..KEEEEEEEEEEK..',
    '..KEEEEEEEEEEK..',
    '..KEEEEEEEEEEK..',
    '..KEEEEEEEEEEK..',
    '..KeEEEEEEEEeK..',
    '..KeeeEEEEeeeK..',
    '...KEEEEEEEEK...',
  ],
  side: [
    '................',
    '.....KKKKKKK....',
    '....KEEEEEEEK...',
    '...KEEEEEEEEK...',
    '...KEEEEEEEEK...',
    '...KEEEEEPPPK...',
    '...KEEEEEEPKPK..',
    '...KEEEEEEEEK...',
    '...KEEEEEEPPK...',
    '....KEEEEEEK....',
  ],
};

// The Polder Devil's imps (duiveltjes): small red devils with horns and a wicked grin.
const IMP_HEAD: Record<Facing, string[]> = {
  down: [
    '.hk..........kh.',
    '..hk.KKKKKK.kh..',
    '...KKRRRRRRKK...',
    '..KRRRRRRRRRRK..',
    '..KRKKRRRRKKRK..',
    '..KRCKRRRRKCRK..', // yellow eyes
    '..KRRRRRRRRRRK..',
    '..KRKWKWKWKWRK..', // grin
    '...KRRKKKKRRK...',
    '....KKRRRRKK....',
  ],
  up: [
    '.hk..........kh.',
    '..hk.KKKKKK.kh..',
    '...KKRRRRRRKK...',
    '..KRRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '..KrRRRRRRRRrK..',
    '..KrrrRRRRrrrK..',
    '...KRRRRRRRRK...',
  ],
  side: [
    '.....kh.........',
    '.....KhKKKKK....',
    '....KRRRRRRRK...',
    '...KRRRRRRRRK...',
    '...KRRRRRKKRK...',
    '...KRRRRRRKCRK..',
    '...KRRRRRRRRK...',
    '...KRRRRRKWWK...',
    '....KrRRRRKK....',
    '................',
  ],
};

const IMP_TORSO: Record<Facing, string[]> = {
  down: [
    '...KKRRRRRRKK...',
    '..KRRRRRRRRRRK..',
    '..KRRrRRRRrRRK..',
    '..KRRRrrrrRRRK..', // round belly
    '..KRKKKKKKKKRK..',
    '...KrrrrrrrrK...',
    '...KrrrKKrrrK...',
  ],
  up: [
    '...KKRRRRRRKK...',
    '..KRRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '..KRRRRRRRRRRK..',
    '..KRKKKKKKKKRK..',
    '...KrrrrrrrrK...',
    '...KrrrKKrrrK...',
  ],
  side: [
    '....KRRRRRK.....',
    '...KRRRRRRRKK...',
    '...KRRRRRRKhK...', // little pitchfork
    '...KRRRRRRRKhK..',
    '...KKKKKKKKKKK..',
    '....KrrrrrK.....',
    '....KrrrrrK.....',
  ],
};

export const HOODIE = outfit(HOODIE_TORSO);
export const BLACKSHIRT = outfit(BLACKSHIRT_TORSO);
export const TATTOO = outfit(TATTOO_TORSO);
/** Camicie verdi: the black shirt's cut, in green, under a horned helmet. */
/** Luigi's cugino: same pizzaiolo, blue bandana and neckerchief (story snapshots). */
export const CUGINO = recolor(LUIGI, { R: 'U', r: 'Z' });

/** Fatbike thug on foot: black-and-white jacket (no symbols), balaclava askew. */
export const BALACLAVA = recolor(outfit(BLACKSHIRT_TORSO, BALACLAVA_HEAD), { N: 'X', n: 'W', l: 'W' });

/** The Polder Devil's imps (shown smaller in the game). */
export const IMP = outfit(IMP_TORSO, IMP_HEAD, enemyLegs('r', 'O'));

// ---------- Paris ----------

/** A black beret, tilted, with its little stalk, on a shaved head. */
const BERET_HEAD: Record<Facing, string[]> = {
  down: [
    '.......KK.......',
    '....KKKFFKKK....',
    '...KFFFFFFFFK...',
    '..KFFFFFFFFFFFK.',
    '..KfffffffffffK.',
    '..KPKKPPPPKKPK..', // angry brows
    '..KPPKPPPPKPPK..',
    '..KPPPPppPPPPK..',
    '..KPPKMMMMKPPK..', // shouting
    '...KPPKKKKPPK...',
  ],
  up: [
    '.......KK.......',
    '....KKKFFKKK....',
    '...KFFFFFFFFK...',
    '..KFFFFFFFFFFFK.',
    '..KfffffffffffK.',
    '..KPPPPPPPPPPK..',
    '..KPPPPPPPPPPK..',
    '..KpPPPPPPPPpK..',
    '..KpppPPPPpppK..',
    '...KPPPPPPPPK...',
  ],
  side: [
    '......KK........',
    '....KKFFKKK.....',
    '...KFFFFFFFK....',
    '..KFFFFFFFFFK...',
    '..KfffffffffK...',
    '...KpPPPPKKPK...',
    '...KPPPPPPKPPK..',
    '...KPPPPPPPPK...',
    '...KPPPPPKMMK...',
    '....KpPPPPKK....',
  ],
};

/** Striped shirt (white and navy), black trousers; side view: shouting into a megaphone. */
const STRIPED_TORSO: Record<Facing, string[]> = {
  down: [
    '...KKWWPPWWKK...',
    '..KPuuuuuuuuPK..',
    '..KPWWWWWWWWPK..',
    '..KPuuuuuuuuPK..',
    '..KPKKKKKKKKPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '...KKWWWWWWKK...',
    '..KPuuuuuuuuPK..',
    '..KPWWWWWWWWPK..',
    '..KPuuuuuuuuPK..',
    '..KPKKKKKKKKPK..',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KWWWWWK.....',
    '...KuuuuuuuKKK..',
    '...KWWWWWPKMMMK.',
    '...KuuuuuuKMMMMK',
    '...KKKKKKKKKKKK.',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

/** Riot police with a big see-through shield (generic: no lettering, no insignia). The shield is up front. */
const SHIELD_TORSO: Record<Facing, string[]> = {
  down: [
    '.KVVVVVVVVVVVVK.',
    '.KVqVVVVVVVVVVK.',
    '.KVVqVVVVVVVVVK.',
    '.KVVVVVVVVVVVVK.',
    '.KVVVVVVVVVVVVK.',
    '..KKKKKKKKKKKK..',
    '...KdddKKdddK...',
  ],
  up: [
    '...KKDDDDDDKK...',
    '..KDDDDDDDDDDK..',
    '..KDDDDDDDDDDK..',
    '..KDDDDDDDDDDK..',
    '..KPKKKKKKKKPK..',
    '...KddddddddK...',
    '...KdddKKdddK...',
  ],
  side: [
    '....KDDDDDKVK...',
    '...KDDDDDDKVK...',
    '...KDDDDDPKVK...',
    '...KDDDDDDKVK...',
    '...KKKKKKKKVK...',
    '....KdddddKVK...',
    '....KdddddKKK...',
  ],
};

/** A black hood and a mask: only the eyes show (Paris's casseurs). */
const MASK_HEAD: Record<Facing, string[]> = {
  down: [
    '................',
    '....KKKKKKKK....',
    '...KXXXXXXXXK...',
    '..KXXXXXXXXXXK..',
    '..KXEEEEEEEEXK..',
    '..KXPPPPPPPPXK..',
    '..KXPKPPPPKPXK..',
    '..KXEEEEEEEEXK..',
    '..KXEEEEEEEEXK..',
    '...KXEEEEEEXK...',
  ],
  up: [
    '................',
    '....KKKKKKKK....',
    '...KXXXXXXXXK...',
    '..KXXXXXXXXXXK..',
    '..KXXXXXXXXXXK..',
    '..KXXXXXXXXXXK..',
    '..KXXXXXXXXXXK..',
    '..KxXXXXXXXXxK..',
    '..KxxxXXXXxxxK..',
    '...KXXXXXXXXK...',
  ],
  side: [
    '................',
    '.....KKKKKKK....',
    '....KXXXXXXXK...',
    '...KXXXXXXXXK...',
    '...KXXXEEEEEK...',
    '...KXXXPPPPPK...',
    '...KXXXPPKPPK...',
    '...KXXXEEEEEEK..',
    '...KXXXEEEEEK...',
    '....KXXEEEEK....',
  ],
};

/** Black hoodie, no print, a grey backpack; from the side, a red spray can. */
const CASSEUR_TORSO: Record<Facing, string[]> = {
  down: [
    '..KXXXKKKKXXXK..',
    '.KXXXXJXXJXXXXK.', // backpack straps
    '.KXXXXJXXJXXXXK.',
    '.KXXXXXXXXXXXXK.',
    '.KPKxxxxxxxxKPK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '..KXXXXXXXXXXK..',
    '.KXXKJJJJJJKXXK.', // the backpack
    '.KXXKJJJJJJKXXK.',
    '.KXXKjjjjjjKXXK.',
    '.KPKxxxxxxxxKPK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KXXXXXK.....',
    '..KJJXXXXXXKKK..',
    '.KJJXXXXXXPKMMK.', // spray can
    '.KjJXXXXXXXKMMK.',
    '..KxxxxxxxxKKK..',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

/** The casseurs' leader: the same mask, under a red beret. */
const REVOLUTIONARY_HEAD: Record<Facing, string[]> = Object.fromEntries(
  (['down', 'up', 'side'] as Facing[]).map((f) => [
    f,
    [...BERET_HEAD[f].slice(0, 5).map((r) => r.replace(/F/g, 'M').replace(/f/g, 'm')), ...MASK_HEAD[f].slice(5)],
  ]),
) as Record<Facing, string[]>;

/** Paris's riot police: all black, visor up, a big shield in front. */
export const SHIELDCOP = recolor(outfit(SHIELD_TORSO, RIOT_HELMET, enemyLegs('d', 'O')), { Z: 'E', z: 'e', D: 'E', d: 'e' });
/** Les casseurs: not Haters, a chaotic third side that fights the riot police. */
export const CASSEUR = outfit(CASSEUR_TORSO, MASK_HEAD);
/** Their leader, "Le Révolutionnaire" (who still lives with his parents). */
export const REVOLUTIONARY = outfit(CASSEUR_TORSO, REVOLUTIONARY_HEAD);

// ---------- Berlin ----------

/** A bomber jacket (no patches, no badges, no symbols): ribbed collar and waistband, a zip, a sleeve pocket. */
const BOMBER_TORSO: Record<Facing, string[]> = {
  down: [
    '..KKtLLLLLLtKK..',
    '.KLLLLLtLLLLLLK.',
    '.KLyLLLtLLLLyLK.',
    '.KLLLLLtLLLLLLK.',
    '.KPKttttttttKPK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '..KKtLLLLLLtKK..',
    '.KLLLLLLLLLLLLK.',
    '.KLyLLLLLLLLyLK.',
    '.KLLLLLLLLLLLLK.',
    '.KPKttttttttKPK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KLLLLLK.....',
    '...KLLLLLLLK....',
    '...KLyLLLLPK....', // a clenched fist
    '...KLLLLLLLK....',
    '...KttttttttK...',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

/** A grey bomber jacket and a big red megaphone held up to his mouth. */
const MEGAPHONE_TORSO: Record<Facing, string[]> = {
  down: [
    '..KKjJKMMKJjKK..',
    '.KJJJKMMMMKJJJK.',
    '.KJyJJKMMKJJyJK.',
    '.KJJJJJPPJJJJJK.',
    '.KjKjjjjjjjjKjK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  up: [
    '..KKjJJJJJJjKK..',
    '.KJJJJJJJJJJJJK.',
    '.KJyJJJJJJJJyJK.',
    '.KJJJJJJJJJJJJK.',
    '.KPKjjjjjjjjKPK.',
    '...KTTTTTTTTK...',
    '...KTTTKKTTTK...',
  ],
  side: [
    '....KJJJJJK.....',
    '..KJJJJJJJJKKK..',
    '.KjJJJJJJPKMMMK.',
    '.KjJJJJJJJKMMMMK',
    '..KjjjjjjjjKKKK.',
    '....KTTTTTK.....',
    '....KTTTTTK.....',
  ],
};

/** Berlin's Haters: shaved heads, bomber jackets, bleached jeans, boots. No symbols, no numbers. */
export const BOMBER = outfit(BOMBER_TORSO);
/** Their shouter: a grey bomber jacket and a megaphone. */
export const MEGAPHONE = outfit(MEGAPHONE_TORSO);

// ---------- Washington ----------

/** A plain baseball cap: crown '@', brim '&' (filled in per colour by capHead). No text, no logo. */
const CAP_HEAD: Record<Facing, string[]> = {
  down: [
    '................',
    '....KKKKKKKK....',
    '...K@@@@@@@@K...',
    '..K@@@@@@@@@@K..',
    '.K&&&&&&&&&&&&K.', // the brim
    '..KPKKPPPPKKPK..', // angry brows
    '..KPPKPPPPKPPK..',
    '..KPPPPppPPPPK..',
    '..KPPKMMMMKPPK..', // shouting
    '...KPPKKKKPPK...',
  ],
  up: [
    '................',
    '....KKKKKKKK....',
    '...K@@@@@@@@K...',
    '..K@@@@@@@@@@K..',
    '..K@@@@KK@@@@K..', // the strap at the back
    '..KPPPPPPPPPPK..',
    '..KPPPPPPPPPPK..',
    '..KpPPPPPPPPpK..',
    '..KpppPPPPpppK..',
    '...KPPPPPPPPK...',
  ],
  side: [
    '................',
    '.....KKKKKKK....',
    '....K@@@@@@@K...',
    '...K@@@@@@@@KK..',
    '...K@@@@@@@&&&K.', // the brim, sticking out front
    '...KpPPPPKKPK...',
    '...KPPPPPPKPPK..',
    '...KPPPPPPPPK...',
    '...KPPPPPKMMK...',
    '....KpPPPPKK....',
  ],
};

const capHead = (crown: string, brim: string): Record<Facing, string[]> =>
  Object.fromEntries((['down', 'up', 'side'] as Facing[]).map((f) => [f, CAP_HEAD[f].map((r) => r.replaceAll('@', crown).replaceAll('&', brim))])) as Record<Facing, string[]>;

/** A plain polo ('N' body, 'n' shadow) with a collar, a tactical belt with pouches, coyote trousers. */
const POLO_TORSO: Record<Facing, string[]> = {
  down: [
    '...KKnNPPNnKK...', // the collar
    '..KPNNNnNNNNPK..',
    '..KPNNNnNNNNPK..',
    '..KPNNNNNNNNPK..',
    '..KPK6K66K6KPK..', // the belt and its pouches
    '...K55555555K...',
    '...K5556K555K...',
  ],
  up: [
    '...KKnNNNNnKK...',
    '..KPNNNNNNNNPK..',
    '..KPNNNNNNNNPK..',
    '..KPNNNNNNNNPK..',
    '..KPK6K66K6KPK..',
    '...K55555555K...',
    '...K5556K555K...',
  ],
  side: [
    '....KnNNNNK.....',
    '...KNNNNNNNK....',
    '...KNNNNNNPK....', // a clenched fist
    '...KNNNNNNNK....',
    '...K6K66K666K...',
    '....K55655K.....',
    '....K55555K.....',
  ],
};

/** The militia's face covering: a plain dark neck gaiter pulled up over the nose, only the eyes showing. */
const GAITER: Record<Facing, string[]> = {
  down: ['..K~~~~~~~~~~K..', '..K~=~~~~~~=~K..', '...K~~~~~~~~K...'],
  up: ['..K~~~~~~~~~~K..', '..K=~~~~~~~~=K..', '...K~~~~~~~~K...'],
  side: ['...K=~~~~~~~K...', '...K=~~~~~~~K...', '....K=~~~~KK....'],
};
/** The cap head with the lower face (nose, mouth, chin) covered by the gaiter. */
const maskedCapHead = (crown: string, brim: string): Record<Facing, string[]> => {
  const head = capHead(crown, brim);
  return { down: [...head.down.slice(0, 7), ...GAITER.down], up: [...head.up.slice(0, 7), ...GAITER.up], side: [...head.side.slice(0, 7), ...GAITER.side] };
};

const militia = (polo: string, shadow: string) =>
  recolor(outfit(POLO_TORSO, maskedCapHead('7', 'e'), enemyLegs('5', 'O')), { N: polo, n: shadow });
/** Washington's "militia cosplay": black cap, face covered by a dark neck gaiter, plain navy or black polo, coyote-brown tactical trousers. No insignia. */
export const MILITIA_NAVY = militia('1', '2');
export const MILITIA_BLACK = militia('3', '4');

/** A very big build: a huge round belly (24 px wide) in a white shirt hanging over the belt, hands at its sides. */
const HEAVY_TORSO: Record<Facing, string[]> = {
  down: [
    '........KWWWWwwK........',
    '......KWWWWwWWWwwK......',
    '....KWWWWWWWWWWWWwwK....',
    '..KWWllWWWWwWWWWWWWwwK..',
    '.KPWlWWWWWWWWWWWWWWWwPK.',
    'KPWWWWWWWWWwWWWWWWWWWwPK',
    'KPWWWWWWWWWwKWWWWWWWWwPK',
    'KWWWWWWWWWWwWWWWWWWWWwwK',
    '.KWWWWWWWWWWWWWWWWWWwwK.',
    '..KWWWWWWWWWWWWWWWWwwK..',
    '....KwwwwwwwwwwwwwwK....',
    '......KKKKKKKKKKKK......',
  ],
  up: [
    '........KWWWWwwK........',
    '......KWWWWWWWWwwK......',
    '....KWWWWWWWWWWWWwwK....',
    '..KWWWWWWWWWWWWWWWWwwK..',
    '.KPWWWWWWWWWWWWWWWWWwPK.',
    'KPWWWWWWWWWWWWWWWWWWWwPK',
    'KPWWWWWWWWWWWWWWWWWWWwPK',
    'KWWWWWWWWWWWWWWWWWWWWwwK',
    '.KWWWWWWWWWWWWWWWWWWwwK.',
    '..KWWWWWWWWWWWWWWWWwwK..',
    '....KwwwwwwwwwwwwwwK....',
    '......KKKKKKKKKKKK......',
  ],
  side: [
    '........KWWWwwK.........',
    '.......KWWWWWWWwwK......',
    '......KWWWWWWWWWWwwK....',
    '......KWWWWWWWWWlWWwwK..',
    '......KWPWWWWWWWWlWWwwK.',
    '......KWPWWWWWWWWWWWWwwK',
    '......KWPWWWWWWWWWWWWwwK',
    '......KWWWWWWWWWWWWWWwwK',
    '......KWWWWWWWWWWWWWwwK.',
    '.......KWWWWWWWWWWwwK...',
    '........KwwwwwwwwK......',
    '........KKKKKKKK........',
  ],
};
/** Widens a 16-px head or pair of legs to the heavies' 24 px, centred. */
const pad4 = (rows: string[]) => rows.map((r) => `....${r}....`);
const wideHead = (head: Record<Facing, string[]>): Record<Facing, string[]> => ({ down: pad4(head.down), up: pad4(head.up), side: pad4(head.side) });
type LegFrames = CharacterArt['legs']['down'];
const wideFrames = ([a, b, c]: LegFrames): LegFrames => [pad4(a), pad4(b), pad4(c)];
const wideLegs = (legs: CharacterArt['legs']): CharacterArt['legs'] => ({ down: wideFrames(legs.down), up: wideFrames(legs.up), side: wideFrames(legs.side) });
const heavyOutfit = () => outfit(HEAVY_TORSO, wideHead(capHead('!', '?')), wideLegs(enemyLegs('5', 'O')));

/** Washington's heavies: very big and slow, a plain orange cap, a white shirt, coyote trousers. No insignia. */
export const HEAVY = heavyOutfit();

/**
 * The same outfit in woodland camouflage: every shirt ('N', 'n'), trouser ('5') and face-gaiter ('~', '=') pixel becomes
 * olive, dark green or brown in blotches, by its place in the grid. Belts and boots stay.
 */
function camo(art: CharacterArt): CharacterArt {
  const blotch = (x: number, y: number) => {
    const v = (Math.floor(x / 2) * 7 + Math.floor(y / 2) * 3 + ((x * y) % 3)) % 5;
    return v < 2 ? '$' : v < 4 ? '%' : '^';
  };
  const paint = (rows: string[], y0: number) =>
    rows.map((r, j) => [...r].map((ch, x) => ('Nn5~='.includes(ch) ? blotch(x, y0 + j) : ch)).join(''));
  const facings: Facing[] = ['down', 'up', 'side'];
  return {
    body: Object.fromEntries(facings.map((f) => [f, paint(art.body[f], 0)])) as CharacterArt['body'],
    legs: Object.fromEntries(facings.map((f) => [f, art.legs[f].map((rows) => paint(rows, art.body[f].length))])) as CharacterArt['legs'],
  };
}
/** Militia and heavies in woodland camouflage (black cap, no insignia). */
export const MILITIA_CAMO = camo(outfit(POLO_TORSO, maskedCapHead('7', 'e'), enemyLegs('5', 'O')));
export const HEAVY_CAMO = camo(heavyOutfit()); // white shirt, camouflage trousers

/** Their shouters: a plain grey sweatshirt, a plain cap (blue or green), a red megaphone. */
const capShouter = (crown: string, brim: string) =>
  recolor(outfit(MEGAPHONE_TORSO, capHead(crown, brim)), { J: '0', j: 'o', y: 'o' });
export const CAPSHOUTER_BLUE = capShouter('8', 'U');
export const CAPSHOUTER_GREEN = capShouter('9', 'a');

/** Paris's Haters: striped shirt and beret (no symbols). */
export const BERET = outfit(STRIPED_TORSO, BERET_HEAD);

export const GREENSHIRT = recolor(outfit(BLACKSHIRT_TORSO, HORNED_HELMET), { N: 'A', n: 'a' });
/** Swap palette characters across every frame of a character. */
function recolor(art: CharacterArt, map: Record<string, string>): CharacterArt {
  const sw = (rows: string[]) => rows.map((r) => [...r].map((ch) => map[ch] ?? ch).join(''));
  const facings: Facing[] = ['down', 'up', 'side'];
  return {
    body: Object.fromEntries(facings.map((f) => [f, sw(art.body[f])])) as CharacterArt['body'],
    legs: Object.fromEntries(
      facings.map((f) => [f, art.legs[f].map(sw) as [string[], string[], string[]]]),
    ) as CharacterArt['legs'],
  };
}

/** Red stripe down the outer edge of each trouser leg (rows from the hips down). */
function trouserStripe(art: CharacterArt, cloth: string): CharacterArt {
  const stripe = (r: string) => r.replace(new RegExp(`K${cloth}`, 'g'), 'KM');
  const facings: Facing[] = ['down', 'up', 'side'];
  return {
    body: Object.fromEntries(
      facings.map((f) => [f, art.body[f].map((r, i) => (i >= art.body[f].length - 2 ? stripe(r) : r))]),
    ) as CharacterArt['body'],
    legs: Object.fromEntries(
      facings.map((f) => [f, art.legs[f].map((rows) => rows.map(stripe)) as [string[], string[], string[]]]),
    ) as CharacterArt['legs'],
  };
}

const COP_BASE = outfit(COP_TORSO, RIOT_HELMET, enemyLegs('d', 'O'));
/** Blue jacket, black trousers, dark blue helmet. */
export const COP_BLUE = recolor(COP_BASE, { d: 'T' });
/** All black with red trouser stripes. */
export const COP_BLACK = trouserStripe(recolor(COP_BASE, { Z: 'E', z: 'e', D: 'E', d: 'e' }), 'e');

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

/** Speech bubble full of grawlix: the hoodies' insults. */
export const BUBBLE = [
  '.KKKKKKKKKK.',
  'KWWWWWWWWWWK',
  'KWMKWMWKMWWK',
  'KWKMWKMWMKWK',
  'KWWWWWWWWWWK',
  '.KKKWWKKKKK.',
  '...KWK......',
  '...KK.......',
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
