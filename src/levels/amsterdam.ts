import { BRIDGES, CANAL, CYCLIST_VARIANTS } from '../art/city/amsterdam';
import { sfx } from '../audio';
import { ART_SCALE } from '../config';
import { PolderDevil } from '../entities/bosses/PolderDevil';
import { numberedKeys, type LevelDef } from './types';

/** Where the windmill stands (its base), in the middle of the north quay. */
const WINDMILL = { x: 480, y: 262 };

/** A pack of 5 to 8 cyclists, mixed (the bakfiets is rarer). */
function rushHour(): string[] {
  const n = 5 + Math.floor(Math.random() * 4);
  return Array.from({ length: n }, () => `cyclist-${Math.floor(Math.random() * (Math.random() < 0.8 ? CYCLIST_VARIANTS - 1 : CYCLIST_VARIANTS))}`);
}

/**
 * Level 3: Amsterdam, a canal-side square. The canal cuts it in two (cross on the bridges), the
 * fatbike thugs circle and throw fireworks, rush hour sweeps the bike lane, and from wave 3 the
 * wind pushes the pizzas. Two krul urinals to hide in for a few seconds. Boss: The Polder Devil.
 */
export const AMSTERDAM: LevelDef = {
  id: 'amsterdam',
  name: 'level.amsterdam',
  background: 'piazza-amsterdam',
  // Amsterdam's own racists are the fatbike thugs
  enemyMix: { cop: 0.15, hoodie: 0.2, blackshirt: 0.25, fatbike: 0.4 },
  canal: {
    top: CANAL.top * ART_SCALE + 2,
    bottom: (CANAL.bottom - 2) * ART_SCALE,
    bridges: BRIDGES.map((b) => ({ x: b.x * ART_SCALE, w: (b.w - 6) * ART_SCALE })), // between the railings
  },
  // Rowboats, motor sloops and the tour boat sail along it, under the bridges
  boats: true,
  // Rush hour on the red bike lane: a pack of cyclists, fast, bells ringing
  crossing: {
    convoy: rushHour,
    speed: 400,
    gap: 6,
    everyMs: [10000, 15000],
    warnMs: 1800,
    warn: () => sfx.bikeBell(),
    pass: () => sfx.bikesBy(),
    direction: 'random',
  },
  // From wave 3, gusts push everything that flies sideways, and slow down whoever walks into them
  wind: { fromWave: 3, everyMs: [5000, 8000], gustMs: 3500, strength: 260, against: 0.7, along: 1.15 },
  props: [
    // The windmill in the middle of the north quay; its sails keep turning
    {
      key: 'windmill-0',
      x: WINDMILL.x,
      y: WINDMILL.y,
      shadowW: 70,
      solids: [{ w: 64, h: 22, lift: 2 }],
      frames: ['windmill-0', 'windmill-1', 'windmill-2', 'windmill-3'],
      frameMs: 170,
    },
  ],
  // Two krul urinals (where the manholes were): the way in faces the middle of the square
  hideouts: [
    { x: 80, y: 240 },
    { x: 870, y: 420, doorLeft: true },
  ],
  boss: {
    create: (scene, target, cb) => new PolderDevil(scene, target, cb),
    name: 'devil.name',
    hint: 'devil.hint',
    rearm: 'devil.rearm',
    exposed: 'devil.exposed',
    minions: { imp: 1 }, // his imps, out of his flames
    shouts: numberedKeys('devil.shout.', 8),
  },
  story: [
    {
      photo: 'piazza-milan',
      cropY: 40,
      caption: 'story.amsterdam.1',
      sprites: [
        { key: 'luigi-down-0', x: 300, y: 292, scale: 1.5 },
        { key: 'pigeon', x: 190, y: 220, scale: 1.5 },
        { key: 'pigeon', x: 420, y: 160, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-amsterdam',
      cropY: 40,
      caption: 'story.amsterdam.2',
      sprites: [
        { key: 'windmill-1', x: 300, y: 139, scale: 0.625 }, // where it stands in the square
        { key: 'cyclist-0', x: 120, y: 292 },
        { key: 'cyclist-3', x: 200, y: 292 },
        { key: 'luigi-down-0', x: 470, y: 292, scale: 1.4 },
      ],
    },
    {
      photo: 'story-pizzeria',
      caption: 'story.amsterdam.3',
      sign: 'PIZZERIA GEZELLIG',
      sprites: [
        { key: 'luigi-down-0', x: 250, y: 292, scale: 1.5 },
        { key: 'cugino-down-0', x: 340, y: 292, scale: 1.5 },
        { key: 'pizza', x: 300, y: 210, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-amsterdam-grey',
      cropY: 40,
      caption: 'story.amsterdam.4',
      sprites: [
        { key: 'fatbike-0', x: 150, y: 292, scale: 1.2 },
        { key: 'fatbike-1', x: 450, y: 286, scale: 1.2, flip: true },
        { key: 'rocket', x: 300, y: 140, scale: 1.5 },
        { key: 'banger', x: 250, y: 296, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-amsterdam-grey',
      cropY: 40,
      caption: 'story.amsterdam.5',
      sprites: [
        { key: 'devil-wing-0', x: 236, y: 150 },
        { key: 'devil-wing-0', x: 364, y: 150, flip: true },
        { key: 'devil-shout-0', x: 300, y: 230 },
        { key: 'imp-down-0', x: 150, y: 292 },
        { key: 'imp-down-0', x: 450, y: 292 },
        { key: 'fireball', x: 380, y: 250, scale: 1.5 },
      ],
    },
  ],
  winSubtitle: 'win.subtitle.amsterdam',
  next: 'paris',
};
