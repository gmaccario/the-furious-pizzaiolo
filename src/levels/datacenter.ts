import * as dc from '../art/city/datacenter';
import { MAP_H, MAP_PLACES, MAP_W, mapPoint } from '../art/map';
import { ART_SCALE } from '../config';
import { Algorithm } from '../entities/bosses/Algorithm';
import { numberedKeys, type LevelDef, type ScreenPoint } from './types';

/** Server racks standing on the floor (their base, screen px): cover, until they topple or overheat. */
const RACKS: ScreenPoint[] = [
  { x: 292, y: 252 },
  { x: 668, y: 252 },
  { x: 150, y: 420 }, // either side of SUDO HATE, not on it
  { x: 810, y: 420 },
];

/** The floor vents the cooling vapour comes out of (screen px: the art's `manholes`). */
const VENTS: ScreenPoint[] = dc.DATACENTER_ART.manholes!.map(([x, y]) => ({ x: x * ART_SCALE, y: y * ART_SCALE }));

/** The datacenter's place on the map photo of the story (the map fitted into the 600 × 300 photo). */
function onMap(): { x: number; y: number } {
  const scale = 300 / (MAP_H * ART_SCALE);
  const left = (600 - MAP_W * ART_SCALE * scale) / 2;
  const p = mapPoint(...MAP_PLACES.datacenter);
  return { x: Math.round(left + p.x * ART_SCALE * scale), y: Math.round(p.y * ART_SCALE * scale) };
}

/** Moving parts of the back wall (art px → screen px): the coolers' fans, the monitors, the LEDs, the ring. */
const at = (x: number, y: number) => ({ x: x * ART_SCALE, y: y * ART_SCALE });
const frames = (prefix: string, n: number) => Array.from({ length: n }, (_, f) => `${prefix}${f}`);

/**
 * Level 7, the finale: the secret datacenter, hidden in the ice at the North Pole. A server hall: racks of
 * blinking servers along the back wall, two big coolers, a video wall showing the six cities, the
 * glowing ring in the middle of the floor ("SUDO HATE" written in it). Its crew (bots, trolls,
 * robodogs, likes, drones) arrives bit by bit over six waves. From wave 2 racks topple over, from
 * wave 3 the power goes out now and then, from wave 4 cold vapour hisses out of the vents, from
 * wave 5 racks overheat (a pizza cools them). Boss: The Algorithm.
 */
export const DATACENTER: LevelDef = {
  id: 'datacenter',
  name: 'level.datacenter',
  mapLabel: 'map.secret',
  background: 'piazza-datacenter',
  waves: 6,
  enemyMix: { bot: 0.3, troll: 0.22, robodog: 0.16, like: 0.16, drone: 0.16 },
  enemyFrom: { robodog: 2, like: 3, drone: 4 },
  serverRacks: { spots: RACKS, toppleFrom: 2, overheatFrom: 5 },
  powerCuts: { fromWave: 3 },
  vapour: { fromWave: 4, vents: VENTS },
  backdrop: [
    ...dc.FANS.map(({ x, y }) => ({ frames: frames('dc-fan-', dc.FAN_FRAMES), ...at(x, y), frameMs: 70 })),
    ...dc.SCREENS.map(({ x, y }, i) => ({ frames: frames(`dc-monitor-${i}-`, dc.MONITOR_FRAMES), ...at(x, y), frameMs: 180 + i * 17 })),
    { frames: frames('dc-leds-', dc.LED_FRAMES), ...at(dc.LEDS_AREA.x, dc.LEDS_AREA.y), frameMs: 330 },
    { frames: frames('dc-ring-', dc.RING_FRAMES), ...at(dc.RING_BOX.x, dc.RING_BOX.y), frameMs: 260 },
  ],
  props: [], // the racks belong to ServerRacks (they fall over)
  // Two Incognito pods by the side walls, their doors facing the middle: nobody can find Luigi in
  // there, not even The Algorithm
  hideouts: [
    { x: 56, y: 300 },
    { x: 904, y: 300, doorLeft: true },
  ],
  hideoutLook: 'incognito-pod',
  hideoutSay: { enter: 'pod.enter', exit: 'pod.exit' },
  boss: {
    create: (scene, target, cb) => new Algorithm(scene, target, cb),
    name: 'algo.name',
    hint: 'algo.hint',
    rearm: 'algo.rearm',
    exposed: 'algo.exposed',
    minions: { bot: 0.45, troll: 0.3, like: 0.25 }, // it spawns its crew
    shouts: numberedKeys('algo.shout.', 10),
  },
  story: [
    {
      photo: 'piazza-washington',
      cropY: 40,
      caption: 'story.datacenter.1',
      sprites: [
        { key: 'obelisk', x: 300, y: 250, scale: 0.6 },
        { key: 'luigi-down-0', x: 220, y: 292, scale: 1.5 },
        { key: 'cugino-down-0', x: 380, y: 292, scale: 1.5, flip: true },
      ],
    },
    {
      photo: 'title-map',
      fit: true,
      caption: 'story.datacenter.2',
      sprites: [
        { key: 'luigi-down-0', x: onMap().x, y: Math.max(48, onMap().y + 20), scale: 0.8 },
        { key: 'pizza', x: onMap().x + 22, y: Math.max(40, onMap().y + 12) },
      ],
    },
    {
      photo: 'piazza-datacenter-grey',
      cropY: 20,
      caption: 'story.datacenter.3',
      sprites: [
        { key: 'server-rack-grey', x: 140, y: 250 },
        { key: 'server-rack-grey', x: 460, y: 250 },
        { key: 'luigi-up-0', x: 300, y: 292, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-datacenter-grey',
      cropY: 20,
      caption: 'story.datacenter.4',
      sprites: [
        { key: 'bot-down-0', x: 120, y: 292, scale: 1.5 },
        { key: 'troll-down-0', x: 230, y: 288, scale: 1.5 },
        { key: 'like-down-0', x: 330, y: 250, scale: 1.5 },
        { key: 'robodog-side-0', x: 440, y: 292, scale: 1.5, flip: true },
        { key: 'drone-high-0', x: 520, y: 200, scale: 1.5 },
      ],
    },
    {
      photo: 'piazza-datacenter-grey',
      cropY: 20,
      caption: 'story.datacenter.5',
      sprites: [
        { key: 'algorithm-idle-0', x: 300, y: 226 },
        { key: 'reticle', x: 300, y: 296, scale: 1.5 },
        { key: 'luigi-up-0', x: 300, y: 292, scale: 1.3 },
      ],
    },
  ],
  winSubtitle: 'win.subtitle.datacenter',
};
