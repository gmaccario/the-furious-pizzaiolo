import { IlBuffone } from '../entities/bosses/IlBuffone';
import { numberedKeys, type LevelDef } from './types';

/** Level 2: Milan, Piazza del Duomo at sunset. Boss: Il Buffone. */
export const MILAN: LevelDef = {
  id: 'milan',
  name: 'level.milan',
  background: 'piazza-milan',
  props: [
    // Vittorio Emanuele II on horseback in the middle (MILANO inlay below it)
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
    // Big flower pots around it, clear of the vehicle parking spots
    ...[
      [300, 250, 0],
      [660, 250, 2],
      [190, 420, 1],
      [700, 430, 0],
      [900, 228, 1],
      [560, 515, 2],
    ].map(([x, y, v]) => ({ key: `pot-${v}`, x, y, shadowW: 36, solids: [{ w: 30, h: 14 }] })),
  ],
  boss: {
    create: (scene, target, cb) => new IlBuffone(scene, target, cb),
    name: 'buffone.name',
    hint: 'buffone.hint',
    rearm: 'buffone.rearm',
    shouts: numberedKeys('buffone.shout.', 15),
  },
  winSubtitle: 'win.subtitle.milan',
};
