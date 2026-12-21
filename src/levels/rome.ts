import { LadyBufala } from '../entities/bosses/LadyBufala';
import { numberedKeys, type LevelDef } from './types';

/** Level 1: Rome, in front of the Colosseum. Boss: Lady Bufala. */
export const ROME: LevelDef = {
  id: 'rome',
  name: 'level.rome',
  background: 'piazza-rome',
  // Rome's own racists are the tattooed thugs (no camicie verdi: those are Milan's)
  enemyMix: { cop: 0.1, hoodie: 0.3, blackshirt: 0.3, tattoo: 0.3 },
  props: [
    // Trevi-style fountain in the middle (SPQR inlay just below it), water animated
    {
      key: 'fountain-0',
      x: 480,
      y: 370,
      shadowW: 136,
      solids: [
        { w: 132, h: 30, lift: 2 }, // basin
        { w: 100, h: 56, lift: 2 }, // rocks + façade base
      ],
      frames: ['fountain-0', 'fountain-1'],
      frameMs: 260,
    },
    // Café tables along the sidewalk
    ...[
      [110, 222],
      [190, 236],
      [830, 226],
    ].map(([x, y]) => ({ key: 'cafe-table', x, y, shadowW: 34, solids: [{ w: 36, h: 14 }] })),
  ],
  boss: {
    create: (scene, target, cb) => new LadyBufala(scene, target, cb),
    name: 'bufala.name',
    hint: 'bufala.hint',
    rearm: 'bufala.rearm',
    shouts: numberedKeys('bufala.shout.', 15),
  },
  winSubtitle: 'win.subtitle',
  next: 'milan',
};
