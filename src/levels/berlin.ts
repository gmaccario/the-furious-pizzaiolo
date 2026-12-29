import { sfx } from '../audio';
import { DerMaler } from '../entities/bosses/DerMaler';
import { numberedKeys, type LevelDef } from './types';

/** Where the U-Bahn entrance stands (its base): racists come up its stairs. */
const UBAHN = { x: 210, y: 262 };
/** The two sound systems: the techno's pulse rings start from them. */
const SPEAKERS = [
  { x: 70, y: 470 },
  { x: 890, y: 470 },
];
/** Three leftover segments of the Wall in the middle of the square (SCHNAUZE! below them). */
const WALL = { x: 480, y: 370 };

/**
 * Level 5: Berlin, a wide grey square under the TV tower. Leftover segments of the old Wall
 * covered in murals, a U-Bahn entrance the racists come up from, a döner stand, two sound
 * systems, the yellow U-Bahn rattling along the bottom of the square. From wave 2 the techno kicks in (the racists rush on the drop); from wave 3 concrete
 * walls rise out of the ground and split the square for a while, then sink again.
 * Boss: Der Maler.
 */
export const BERLIN: LevelDef = {
  id: 'berlin',
  name: 'level.berlin',
  background: 'piazza-berlin',
  // Berlin's own racists: shaved heads in bomber jackets, and their megaphone shouters
  enemyMix: { cop: 0.12, megaphone: 0.23, blackshirt: 0.15, skinhead: 0.5 },
  // The yellow U-Bahn rattles along the track at the bottom of the square
  crossing: {
    convoy: () => ['ubahn-train'],
    speed: 360,
    gap: 0,
    everyMs: [14000, 20000],
    warnMs: 2000,
    warn: () => sfx.ubahnDoors(),
    pass: () => sfx.metroBy(),
    direction: 'alternate',
  },
  techno: { fromWave: 2, speakers: SPEAKERS },
  risingWalls: { fromWave: 3 },
  entrances: {
    points: [{ x: UBAHN.x, y: UBAHN.y + 24 }],
    share: 0.3,
  },
  props: [
    // The Wall in the middle: three segments side by side
    ...[0, 1, 2].map((i) => ({
      key: `berlin-wall-${i}`,
      x: WALL.x + (i - 1) * 52,
      y: WALL.y,
      shadowW: 56,
      solids: [{ w: 52, h: 16 }],
    })),
    // One more segment on its own, by the döner stand
    { key: 'berlin-wall-3', x: 690, y: 300, shadowW: 56, solids: [{ w: 52, h: 16 }] },
    // U-Bahn entrance: stairs down behind the railings
    { key: 'ubahn', x: UBAHN.x, y: UBAHN.y, shadowW: 124, solids: [{ w: 116, h: 54, lift: 2 }] },
    // The döner stand, its spit turning
    { key: 'doener-0', x: 790, y: 232, shadowW: 92, solids: [{ w: 84, h: 26 }], frames: ['doener-0', 'doener-1'], frameMs: 300 },
    // The sound systems, pumping
    ...SPEAKERS.map(({ x, y }) => ({ key: 'speaker-0', x, y, shadowW: 50, solids: [{ w: 46, h: 14 }], frames: ['speaker-0', 'speaker-1'], frameMs: 215 })),
  ],
  boss: {
    create: (scene, target, cb) => new DerMaler(scene, target, cb),
    name: 'maler.name',
    hint: 'maler.hint',
    rearm: 'maler.rearm',
    exposed: 'maler.exposed',
    minions: { skinhead: 0.65, megaphone: 0.35 }, // his crew
    shouts: numberedKeys('maler.shout.', 10),
  },
  story: [
    {
      photo: 'piazza-paris',
      cropY: 40,
      caption: 'story.berlin.1',
      sprites: [
        { key: 'carousel-0', x: 300, y: 176, scale: 0.625 },
        { key: 'luigi-down-0', x: 300, y: 292, scale: 1.5 },
        { key: 'pigeon', x: 420, y: 170, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-berlin',
      cropY: 40,
      caption: 'story.berlin.2',
      sprites: [
        { key: 'berlin-wall-0', x: 250, y: 236, scale: 0.9 },
        { key: 'berlin-wall-1', x: 297, y: 236, scale: 0.9 },
        { key: 'berlin-wall-2', x: 344, y: 236, scale: 0.9 },
        { key: 'speaker-0', x: 110, y: 292 },
        { key: 'luigi-down-0', x: 470, y: 292, scale: 1.4 },
      ],
    },
    {
      photo: 'story-pizzeria',
      caption: 'story.berlin.3',
      sign: 'DÖNER AYLA',
      sprites: [
        { key: 'luigi-down-0', x: 260, y: 292, scale: 1.5 },
        { key: 'pizza', x: 340, y: 230, scale: 1.5 },
        { key: 'pizza', x: 380, y: 210, scale: 1.2 },
      ],
    },
    {
      photo: 'piazza-berlin-grey',
      cropY: 40,
      caption: 'story.berlin.4',
      sprites: [
        { key: 'bomber-down-0', x: 140, y: 292, scale: 1.4 },
        { key: 'megaphone-down-0', x: 250, y: 286, scale: 1.4 },
        { key: 'bomber-down-0', x: 360, y: 292, scale: 1.4 },
        { key: 'bomber-side-0', x: 470, y: 290, scale: 1.4, flip: true },
      ],
    },
    {
      photo: 'piazza-berlin-grey',
      cropY: 40,
      caption: 'story.berlin.5',
      sprites: [
        { key: 'maler-shout-0', x: 300, y: 270 },
        { key: 'bomber-down-0', x: 110, y: 292 },
        { key: 'megaphone-down-0', x: 490, y: 292 },
        { key: 'paint-bucket', x: 400, y: 296, scale: 1.4 },
      ],
    },
  ],
  winSubtitle: 'win.subtitle.berlin',
};
