import { BRIDGES, CANAL } from '../art/city/amsterdam';
import { ART_SCALE } from '../config';
import { IlBuffone } from '../entities/bosses/IlBuffone';
import { numberedKeys, type LevelDef } from './types';

/**
 * Level 3: Amsterdam, a canal-side square. The canal cuts it in two: you cross on the bridges.
 *
 * Work in progress (see docs/GDD.md, "Amsterdam"): the fatbike thugs, the bike lane, the wind,
 * the boss (The Windbag) and the story come next. Until the Windbag exists, the Court Jester
 * stands in, and Milan is still the last city (play this one with ?level=3).
 */
export const AMSTERDAM: LevelDef = {
  id: 'amsterdam',
  name: 'level.amsterdam',
  background: 'piazza-amsterdam',
  enemyMix: { cop: 0.15, hoodie: 0.3, blackshirt: 0.55 },
  canal: {
    top: CANAL.top * ART_SCALE + 2,
    bottom: (CANAL.bottom - 2) * ART_SCALE,
    bridges: BRIDGES.map((b) => ({ x: b.x * ART_SCALE, w: (b.w - 6) * ART_SCALE })), // between the railings
  },
  props: [],
  boss: {
    create: (scene, target, cb) => new IlBuffone(scene, target, cb), // stand-in until the Windbag
    name: 'buffone.name',
    hint: 'buffone.hint',
    rearm: 'buffone.rearm',
    exposed: 'buffone.exposed',
    shouts: numberedKeys('buffone.shout.', 15),
  },
  story: [],
  winSubtitle: 'win.subtitle.amsterdam',
};
