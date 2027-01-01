import { GATE_COLUMNS, GATE_W } from '../art/city/berlin';
import { sfx } from '../audio';
import { ART_SCALE } from '../config';
import { DerMaler } from '../entities/bosses/DerMaler';
import { numberedKeys, type LevelDef } from './types';

/** Where the U-Bahn entrance stands (its base): racists come up its stairs. */
const UBAHN = { x: 210, y: 262 };
/** The two sound systems: the techno's pulse rings start from them. */
const SPEAKERS = [
  { x: 70, y: 470 },
  { x: 890, y: 470 },
];
/** The Brandenburg Gate in the middle of the square (its base; SCHNAUZE! below it). */
const GATE = { x: 480, y: 372 };
/** Two leftover segments of the Wall on the left of the square (the left one's base). */
const WALL = { x: 104, y: 356 };

/**
 * Level 5: Berlin, a wide grey square under the TV tower, the Brandenburg Gate in the middle
 * (walk through its passages). Leftover segments of the old Wall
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
    // The Brandenburg Gate: only its six columns are solid, the five passages between them are open
    {
      key: 'brandenburg-gate',
      x: GATE.x,
      y: GATE.y,
      shadowW: GATE_W * ART_SCALE,
      solids: GATE_COLUMNS.map((c) => ({ w: 12, h: 14, dx: (c + 3 - GATE_W / 2) * ART_SCALE })),
    },
    // The Wall on the left: two segments side by side
    ...[0, 1].map((i) => ({
      key: `berlin-wall-${i}`,
      x: WALL.x + i * 52,
      y: WALL.y,
      shadowW: 56,
      solids: [{ w: 52, h: 16 }],
    })),
    // Two more on the right: one by the döner stand, one on its own further down
    { key: 'berlin-wall-2', x: 690, y: 300, shadowW: 56, solids: [{ w: 52, h: 16 }] },
    { key: 'berlin-wall-3', x: 860, y: 350, shadowW: 56, solids: [{ w: 52, h: 16 }] },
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
        { key: 'brandenburg-gate', x: 300, y: 214, scale: 0.8 },
        { key: 'berlin-wall-0', x: 420, y: 262, scale: 0.8 },
        { key: 'berlin-wall-1', x: 462, y: 262, scale: 0.8 },
        { key: 'speaker-0', x: 110, y: 292 },
        { key: 'luigi-down-0', x: 540, y: 292, scale: 1.4 },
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
  next: 'washington',
};
