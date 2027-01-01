import { EYE_FRAMES, UFO_FRAMES } from '../art/city/washington';
import { ART_SCALE } from '../config';
import { HeadlineSlime } from '../entities/bosses/HeadlineSlime';
import { numberedKeys, type LevelDef } from './types';

/** The rally stage (its base) and its two speaker stacks, at its front corners (they blast from in front of it). */
const STAGE = { x: 220, y: 266 };
const RALLY_SPEAKERS = [
  { x: 128, y: 304 },
  { x: 312, y: 304 },
];

/**
 * Level 6: Washington, a grand avenue at dusk in the media city: glass towers covered in giant
 * screens, a white domed building on the skyline, the white obelisk in the middle of the square.
 * The rally stage with its speaker stacks, Rosa's taco truck, TV news vans, cherry trees in
 * blossom. From wave 2 TV spotlights sweep the square (Haters in the light are "on air": pizzas
 * bounce off them); from wave 3 the rally's speakers blast volleys of insults until knocked out.
 * Boss: The Headline Slime.
 */
export const WASHINGTON: LevelDef = {
  id: 'washington',
  name: 'level.washington',
  background: 'piazza-washington',
  // Washington's Haters: "militia cosplay", cap-wearing megaphone shouters, a few heavies and riot cops
  enemyMix: { cop: 0.08, capshouter: 0.22, blackshirt: 0.1, heavy: 0.2, militia: 0.4 },
  spotlights: { fromWave: 2 },
  rally: { fromWave: 3, speakers: RALLY_SPEAKERS },
  // The all-seeing eye floats over the White House, bobbing, its rays pulsing; UFOs glide by
  backdrop: [
    {
      frames: Array.from({ length: EYE_FRAMES }, (_, f) => `providence-eye-${f}`),
      x: 224 * ART_SCALE,
      y: 0,
      frameMs: 220,
    },
    // A few UFOs gliding over the skyline, their rim lights chasing
    ...[
      { v: 0, x: 30, y: 6, dx: 150, ms: 9000, bob: 4 },
      { v: 1, x: 420, y: 18, dx: -140, ms: 11000, bob: 6 },
      { v: 0, x: 270, y: 2, dx: 70, ms: 7000, bob: 3 },
    ].map(({ v, x, y, dx, ms, bob }) => ({
      frames: Array.from({ length: UFO_FRAMES }, (_, f) => `ufo-${v}-${f}`),
      x: x * ART_SCALE,
      y: y * ART_SCALE,
      frameMs: 160,
      drift: { dx: dx * ART_SCALE, ms, bob: bob * ART_SCALE },
    })),
  ],
  props: [
    // The white obelisk in the middle (HOLY MOLY! below it)
    { key: 'obelisk', x: 480, y: 372, shadowW: 60, solids: [{ w: 32, h: 14 }] },
    // The rally stage: the platform is solid, the screen behind it is not in the way
    { key: 'rally-stage-0', x: STAGE.x, y: STAGE.y, shadowW: 236, solids: [{ w: 228, h: 34 }] },
    // Rosa's taco truck, its chilli lights blinking
    { key: 'taco-truck-0', x: 780, y: 254, shadowW: 136, solids: [{ w: 128, h: 26 }], frames: ['taco-truck-0', 'taco-truck-1'], frameMs: 450 },
    // TV news vans, parked
    { key: 'black-van', x: 118, y: 478, shadowW: 108, solids: [{ w: 100, h: 22 }] },
    { key: 'news-van-1', x: 850, y: 392, shadowW: 108, solids: [{ w: 100, h: 22 }] },
    // Cherry trees on the brick sidewalks
    { key: 'cherry-tree', x: 46, y: 350, shadowW: 50, solids: [{ w: 12, h: 10 }] },
    { key: 'cherry-tree', x: 916, y: 498, shadowW: 50, solids: [{ w: 12, h: 10 }] },
  ],
  boss: {
    create: (scene, target, cb) => new HeadlineSlime(scene, target, cb),
    name: 'slime.name',
    hint: 'slime.hint',
    rearm: 'slime.rearm',
    exposed: 'slime.exposed',
    minions: { militia: 0.5, capshouter: 0.35, heavy: 0.15 }, // its followers
    shouts: numberedKeys('slime.shout.', 10),
  },
  story: [
    {
      photo: 'piazza-berlin',
      cropY: 40,
      caption: 'story.washington.1',
      sprites: [
        { key: 'brandenburg-gate', x: 300, y: 214, scale: 0.8 },
        { key: 'luigi-down-0', x: 300, y: 292, scale: 1.5 },
        { key: 'pigeon', x: 420, y: 170, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-washington',
      cropY: 40,
      caption: 'story.washington.2',
      sprites: [
        { key: 'obelisk', x: 300, y: 250, scale: 0.6 },
        { key: 'cherry-tree', x: 130, y: 280, scale: 0.9 },
        { key: 'cherry-tree', x: 470, y: 284, scale: 0.9 },
        { key: 'luigi-down-0', x: 390, y: 292, scale: 1.4 },
      ],
    },
    {
      photo: 'story-pizzeria',
      caption: 'story.washington.3',
      sign: 'TACOS ROSA',
      sprites: [
        { key: 'luigi-down-0', x: 260, y: 292, scale: 1.5 },
        { key: 'pizza', x: 340, y: 230, scale: 1.5 },
        { key: 'pizza', x: 380, y: 210, scale: 1.2 },
      ],
    },
    {
      photo: 'piazza-washington-grey',
      cropY: 40,
      caption: 'story.washington.4',
      sprites: [
        { key: 'militia-navy-down-0', x: 140, y: 292, scale: 1.4 },
        { key: 'capshouter-blue-down-0', x: 250, y: 286, scale: 1.4 },
        { key: 'militia-black-down-0', x: 360, y: 292, scale: 1.4 },
        { key: 'capshouter-green-side-0', x: 470, y: 290, scale: 1.4, flip: true },
      ],
    },
    {
      photo: 'piazza-washington-grey',
      cropY: 40,
      caption: 'story.washington.5',
      sprites: [
        { key: 'slime-shout-0', x: 300, y: 250 },
        { key: 'militia-navy-down-0', x: 110, y: 292 },
        { key: 'capshouter-blue-down-0', x: 490, y: 292 },
        { key: 'angry-post', x: 400, y: 200, scale: 1.6 },
      ],
    },
  ],
  winSubtitle: 'win.subtitle.washington',
  next: 'datacenter',
};
