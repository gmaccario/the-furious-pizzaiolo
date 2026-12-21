import Phaser from 'phaser';
import { sfx } from '../audio';
import { LadyBufala } from '../entities/bosses/LadyBufala';
import { numberedKeys, type LevelDef } from './types';

/** Level 1: Rome, in front of the Colosseum. Boss: Lady Bufala. */
export const ROME: LevelDef = {
  id: 'rome',
  name: 'level.rome',
  background: 'piazza-rome',
  // Rome's own racists are the tattooed thugs (no camicie verdi: those are Milan's)
  enemyMix: { cop: 0.1, hoodie: 0.3, blackshirt: 0.3, tattoo: 0.3 },
  // A motorcade of auto blu speeds along the bottom road now and then, sirens on: it runs over
  // everyone in its way. Lure the racists onto the road!
  crossing: {
    convoy: () => Array.from({ length: Phaser.Math.Between(3, 4) }, (_, i) => (i % 2 ? 'car-midnight' : 'car-navy')),
    speed: 560,
    gap: 26,
    everyMs: [14000, 20000],
    warnMs: 2000,
    warn: () => sfx.siren(),
    pass: () => sfx.carHorn(),
    direction: 'random',
  },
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
  intro: { episode: 'crawl.rome.episode', title: 'crawl.rome.title', body: 'crawl.rome.body' },
  winSubtitle: 'win.subtitle',
  next: 'milan',
};
