import { sfx } from '../audio';
import { IlBuffone } from '../entities/bosses/IlBuffone';
import { numberedKeys, type LevelDef } from './types';

/** Where the metro entrance stands (its base). */
const METRO = { x: 290, y: 262 };

/** Level 2: Milan, Piazza del Duomo at sunset. Boss: Il Buffone. */
export const MILAN: LevelDef = {
  id: 'milan',
  name: 'level.milan',
  background: 'piazza-milan',
  // Milan's own racists are the camicie verdi, and they outnumber everyone (no tattooed: those are Rome's)
  enemyMix: { cop: 0.1, hoodie: 0.2, blackshirt: 0.3, greenshirt: 0.4 },
  // The tram rolls along the rails at the bottom of the square: long, slow, unstoppable.
  crossing: {
    convoy: () => ['tram'],
    speed: 300,
    gap: 0,
    everyMs: [16000, 22000],
    warnMs: 2000,
    warn: () => sfx.tramBell(),
    pass: () => sfx.rumbleBy(),
    direction: 'alternate',
  },
  // Nebbia: from wave 3 the fog rolls in, and Luigi only sees clearly around himself
  fog: { fromWave: 3, radius: 170, density: 0.9 },
  props: [
    // Vittorio Emanuele II on horseback in the middle (UÈ FIGA inlay below it)
    {
      key: 'monument',
      x: 480,
      y: 370,
      shadowW: 100,
      solids: [
        { w: 96, h: 22, lift: 2 }, // steps
        { w: 64, h: 50, lift: 2 }, // pedestal
      ],
    },
    // Metro entrance: stairs going down behind a railed parapet (racists come up from it)
    {
      key: 'metro',
      x: METRO.x,
      y: METRO.y,
      shadowW: 120,
      solids: [{ w: 116, h: 54, lift: 2 }],
    },
    // Vedovelle, the green drinking fountains, clear of the vehicle parking spots
    ...[
      [660, 250],
      [900, 228],
      [190, 440],
      [720, 440],
      [600, 300], // (the bottom of the square is the tram line)
    ].map(([x, y]) => ({
      key: 'vedovella-0',
      x,
      y,
      shadowW: 26,
      solids: [{ w: 22, h: 12 }],
      frames: ['vedovella-0', 'vedovella-1'], // the water keeps running
      frameMs: 220,
    })),
  ],
  // Some racists come up the metro stairs, just in front of the entrance
  entrances: {
    points: [{ x: METRO.x, y: METRO.y + 24 }],
    share: 0.3,
  },
  boss: {
    create: (scene, target, cb) => new IlBuffone(scene, target, cb),
    name: 'buffone.name',
    hint: 'buffone.hint',
    rearm: 'buffone.rearm',
    exposed: 'buffone.exposed',
    shouts: numberedKeys('buffone.shout.', 15),
  },
  story: [
    {
      photo: 'piazza-rome',
      cropY: 40,
      caption: 'story.milan.1',
      sprites: [
        { key: 'luigi-down-0', x: 300, y: 292, scale: 1.5 },
        { key: 'pigeon', x: 170, y: 230, scale: 1.5 },
        { key: 'pigeon', x: 430, y: 240, scale: 1.5 },
        { key: 'pigeon', x: 240, y: 150, scale: 1.5 },
        { key: 'pigeon', x: 380, y: 130, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-milan',
      cropY: 40,
      caption: 'story.milan.2',
      sprites: [
        { key: 'tram', x: 420, y: 262 },
        { key: 'luigi-down-0', x: 120, y: 292, scale: 1.4 },
        { key: 'cugino-down-0', x: 190, y: 292, scale: 1.4 },
      ],
    },
    {
      photo: 'piazza-milan-grey',
      cropY: 40,
      caption: 'story.milan.3',
      fog: true,
      sprites: [
        { key: 'metro-grey', x: 480, y: 262 },
        { key: 'greenshirt-down-0', x: 130, y: 288, scale: 1.3 },
        { key: 'greenshirt-down-1', x: 220, y: 294, scale: 1.3 },
        { key: 'greenshirt-side-0', x: 330, y: 286, scale: 1.3, flip: true },
      ],
    },
    {
      photo: 'piazza-milan-grey',
      cropY: 40,
      caption: 'story.milan.4',
      sprites: [
        { key: 'balloon-0', x: 190, y: 110 },
        { key: 'balloon-1', x: 410, y: 100 },
        { key: 'balloon-2', x: 240, y: 80 },
        { key: 'buffone-shout-0', x: 300, y: 230, scale: 1.3 },
        { key: 'greenshirt-down-0', x: 110, y: 292, scale: 1.2 },
        { key: 'greenshirt-down-2', x: 490, y: 292, scale: 1.2 },
      ],
    },
    {
      photo: 'piazza-milan-grey',
      cropY: 40,
      caption: 'story.milan.5',
      sprites: [
        { key: 'luigi-down-0', x: 300, y: 292, scale: 2.5 },
        { key: 'pizza', x: 200, y: 200, scale: 1.5 },
        { key: 'pizza', x: 400, y: 200, scale: 1.5 },
        { key: 'pizza', x: 180, y: 268, scale: 1.5 },
        { key: 'pizza', x: 420, y: 268, scale: 1.5 },
        { key: 'pizza', x: 300, y: 120, scale: 1.5 },
      ],
    },
  ],
  winSubtitle: 'win.subtitle.milan',
  next: 'amsterdam',
};
