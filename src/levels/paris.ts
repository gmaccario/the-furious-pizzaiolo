import { NOTRE_DAME_FLAME_FRAMES, NOTRE_DAME_FLAMES } from '../art/city/paris';
import { sfx } from '../audio';
import { ART_SCALE } from '../config';
import { MisterRancid } from '../entities/bosses/MisterRancid';
import { numberedKeys, type LevelDef } from './types';

/** Where the carousel stands (its base), in the middle of the square. */
const CAROUSEL = { x: 480, y: 372 };

/**
 * Level 4: Paris, a square on the Seine. The mimes build invisible walls that stop pizzas, the
 * riot police hide behind shields and throw tear gas, and from wave 3 the rain makes the cobbles
 * slippery. Now and then the casseurs (a third side, not Haters) run across, brawl with the riot
 * police and leave a burning barricade. Two sanisettes to hide in for a few seconds.
 * Boss: Mister Rancid.
 */
export const PARIS: LevelDef = {
  id: 'paris',
  name: 'level.paris',
  background: 'piazza-paris',
  // Paris's own racists: the striped-shirt berets, the mimes and the riot police with their shields
  enemyMix: { cop: 0.1, shieldcop: 0.15, hoodie: 0.1, mime: 0.25, beret: 0.4 },
  rain: { fromWave: 3 },
  // The métro rattles along the bottom lane now and then: off the rails, quick!
  crossing: {
    convoy: () => ['metro-train'],
    speed: 340,
    gap: 0,
    everyMs: [15000, 21000],
    warnMs: 2000,
    warn: () => sfx.metroChime(),
    pass: () => sfx.metroBy(),
    direction: 'alternate',
  },
  casseurs: true,
  // Notre-Dame's roof burns across the river: the flames wave
  backdrop: [
    {
      frames: Array.from({ length: NOTRE_DAME_FLAME_FRAMES }, (_, f) => `notre-dame-fire-${f}`),
      x: NOTRE_DAME_FLAMES.x * ART_SCALE,
      y: NOTRE_DAME_FLAMES.y * ART_SCALE,
      frameMs: 110,
    },
  ],
  props: [
    // An old carousel in the middle (OH LÀ LÀ, PUTAIN below it); its horses go up and down
    {
      key: 'carousel-0',
      x: CAROUSEL.x,
      y: CAROUSEL.y,
      shadowW: 130,
      solids: [{ w: 116, h: 26, lift: 2 }],
      frames: ['carousel-0', 'carousel-1'],
      frameMs: 380,
    },
    // Two Morris columns
    ...[
      [230, 300],
      [730, 300],
    ].map(([x, y]) => ({ key: 'morris', x, y, shadowW: 34, solids: [{ w: 30, h: 12 }] })),
    // Café terrace tables along the top of the square
    ...[
      [160, 205],
      [310, 196],
      [650, 196],
      [800, 205],
    ].map(([x, y]) => ({ key: 'bistro', x, y, shadowW: 44, solids: [{ w: 44, h: 10 }] })),
  ],
  // Two sanisettes: the door faces the middle of the square
  hideouts: [
    { x: 70, y: 340 },
    { x: 890, y: 470, doorLeft: true },
  ],
  hideoutLook: 'sanisette',
  boss: {
    create: (scene, target, cb) => new MisterRancid(scene, target, cb),
    name: 'rancid.name',
    hint: 'rancid.hint',
    rearm: 'rancid.rearm',
    exposed: 'rancid.exposed',
    minions: { beret: 0.6, mime: 0.4 }, // his fan club
    shouts: numberedKeys('rancid.shout.', 10),
  },
  story: [
    {
      photo: 'piazza-amsterdam',
      cropY: 40,
      caption: 'story.paris.1',
      sprites: [
        { key: 'windmill-1', x: 300, y: 139, scale: 0.625 },
        { key: 'luigi-down-0', x: 300, y: 292, scale: 1.5 },
        { key: 'pigeon', x: 190, y: 220, scale: 1.5 },
        { key: 'pigeon', x: 420, y: 170, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-paris',
      cropY: 40,
      caption: 'story.paris.2',
      sprites: [
        { key: 'carousel-0', x: 300, y: 176, scale: 0.625 }, // where it stands in the square
        { key: 'bistro', x: 120, y: 292 },
        { key: 'luigi-down-0', x: 460, y: 292, scale: 1.4 },
      ],
    },
    {
      photo: 'story-pizzeria',
      caption: 'story.paris.3',
      sign: 'CREPERIE MARGOT',
      sprites: [
        { key: 'luigi-down-0', x: 260, y: 292, scale: 1.5 },
        { key: 'pizza', x: 340, y: 230, scale: 1.5 },
        { key: 'pizza', x: 380, y: 210, scale: 1.2 },
      ],
    },
    {
      photo: 'piazza-paris-grey',
      cropY: 40,
      caption: 'story.paris.4',
      sprites: [
        { key: 'beret-down-0', x: 140, y: 292, scale: 1.4 },
        { key: 'mime-down-0', x: 250, y: 286, scale: 1.4 },
        { key: 'shieldcop-down-0', x: 360, y: 292, scale: 1.4 },
        { key: 'beret-side-0', x: 470, y: 290, scale: 1.4, flip: true },
      ],
    },
    {
      photo: 'piazza-paris-grey',
      cropY: 40,
      caption: 'story.paris.5',
      sprites: [
        { key: 'rancid-shout-0', x: 300, y: 270 },
        { key: 'mime-down-0', x: 140, y: 292 },
        { key: 'beret-down-0', x: 460, y: 292 },
        { key: 'gold-coin', x: 380, y: 296, scale: 1.2 },
      ],
    },
  ],
  winSubtitle: 'win.subtitle.paris',
};
