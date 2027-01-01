import { MAP_H, MAP_PLACES, MAP_W, mapPoint } from '../art/map';
import { ART_SCALE } from '../config';
import { LEVELS } from './index';
import type { LevelId, StorySnap, StorySprite } from './types';

/** The map texture ('title-map') fitted into the 600 × 300 photo: its scale and left edge. */
const MAP_SCALE = 300 / (MAP_H * ART_SCALE);
const MAP_LEFT = (600 - MAP_W * ART_SCALE * MAP_SCALE) / 2;

/** Cities in play order (Rome first, following each level's `next`). */
function route(): LevelId[] {
  const ids: LevelId[] = [];
  for (let id: LevelId | undefined = 'rome'; id; id = LEVELS[id].next) ids.push(id);
  return ids;
}

/** A pizza and a green pin on each place of the map, Luigi back home in Calabria. */
function mapMarks(): StorySprite[] {
  const at = (place: LevelId | 'home') => {
    const p = mapPoint(...MAP_PLACES[place]);
    return { x: Math.round(MAP_LEFT + p.x * ART_SCALE * MAP_SCALE), y: Math.round(p.y * ART_SCALE * MAP_SCALE) };
  };
  const home = at('home');
  return [
    ...route().flatMap((id) => {
      const p = at(id);
      return [
        { key: 'pizza', x: p.x, y: p.y + 9, scale: 1.2 }, // sprites stand on y: centre the pizza on the city
        { key: 'pin-free', x: p.x + 10, y: Math.max(30, p.y - 4) }, // the datacenter's is at the map's top edge
      ];
    }),
    { key: 'luigi-down-0', x: home.x, y: home.y + 4, scale: 0.8 },
  ];
}

/** Small pictures of places freed, side by side across the photo, in colour (the montage). */
function montage(ids: LevelId[]): StorySprite[] {
  return ids.map((id, i) => ({ key: LEVELS[id].background, x: 100 + i * 200, y: 214 + (i % 2) * 24, scale: 0.19 }));
}

/**
 * The end of the adventure, after the last boss (The Algorithm): the datacenter shut down, a
 * look back over every place freed, home, the pizzeria, and a last surprise on a dark monitor.
 * Built from the route, so it still fits when places are added.
 */
export function endingSnaps(): StorySnap[] {
  const places = route();
  const last = LEVELS[places[places.length - 1]];
  const cities = places.slice(0, -1);
  const half = Math.ceil(cities.length / 2);
  return [
    {
      photo: `${last.background}-grey`,
      cropY: 40,
      caption: 'ending.1',
      sprites: [
        { key: 'algorithm-reboot-0', x: 300, y: 196 },
        { key: 'luigi-down-0', x: 300, y: 292, scale: 1.5 },
      ],
    },
    { photo: last.background, cropY: 40, caption: 'ending.montage.1', sprites: montage(cities.slice(0, half)) },
    { photo: last.background, cropY: 40, caption: 'ending.montage.2', sprites: montage(cities.slice(half)) },
    { photo: 'title-map', fit: true, caption: 'ending.2', sprites: mapMarks() },
    {
      photo: 'story-calabria',
      caption: 'ending.3',
      sprites: [
        { key: 'luigi-down-0', x: 330, y: 292, scale: 1.5 },
        { key: 'nonna-0', x: 270, y: 292, scale: 1.5 },
      ],
    },
    {
      photo: 'story-pizzeria',
      caption: 'ending.4',
      sign: 'DA LUIGI',
      sprites: [
        { key: 'cugino-down-0', x: 210, y: 292, scale: 1.5 },
        { key: 'luigi-down-0', x: 300, y: 292, scale: 1.5 },
        { key: 'nonna-0', x: 390, y: 292, scale: 1.5, flip: true },
        { key: 'pizza', x: 300, y: 210, scale: 1.5 },
      ],
    },
    { photo: 'story-monitor', caption: 'ending.5', screen: 'HELLO, LUIGI.' },
  ];
}
