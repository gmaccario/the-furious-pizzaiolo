// Renders all the game's pixel art to PNG sheets in art-preview/, and checks every text grid
// (same width on every row, every character in the palette). Run: npm run art:preview
import { mkdirSync } from 'node:fs';
import { BOSS_MOODS, CORE_SIZE, generateCore } from '../src/art/bosses/common.ts';
import * as buffone from '../src/art/bosses/ilBuffone.ts';
import * as bufala from '../src/art/bosses/ladyBufala.ts';
import * as milan from '../src/art/city/milan.ts';
import { generatePiazza, PIAZZA_H, PIAZZA_W } from '../src/art/city/piazza.ts';
import * as rome from '../src/art/city/rome.ts';
import { NONNA_FRAMES, NONNA_PALETTE, SLIPPER } from '../src/art/nonna.ts';
import { gridToBuffer, toGrey } from '../src/art/pixels.ts';
import { CHILI, GARLIC, MOKA, POWERUP_PALETTE } from '../src/art/powerups.ts';
import * as props from '../src/art/props.ts';
import * as sprites from '../src/art/sprites.ts';
import { writeSheet, type Picture } from './png.mts';

const OUT = 'art-preview';
mkdirSync(OUT, { recursive: true });

// ---------- Grid checks ----------

let problems = 0;
/** A text grid as a picture, after checking it. */
function grid(name: string, rows: string[], palette: Record<string, string>): Picture {
  rows.forEach((row, y) => {
    if (row.length !== rows[0].length) {
      console.log(`WIDTH  ${name} row ${y}: ${row.length} != ${rows[0].length}`);
      problems++;
    }
    for (const ch of row)
      if (ch !== '.' && !palette[ch]) {
        console.log(`COLOUR ${name} row ${y}: '${ch}' not in palette`);
        problems++;
      }
  });
  return { name, px: gridToBuffer(rows, palette), w: rows[0].length, h: rows.length };
}
const pic = (name: string, px: Uint8ClampedArray, w: number, h: number): Picture => ({ name, px, w, h });

// ---------- Sheets ----------

// Characters: every look × facing × frame, plus small items
const characters: Picture[] = [];
const LOOKS = { luigi: sprites.LUIGI, hoodie: sprites.HOODIE, blackshirt: sprites.BLACKSHIRT, tattoo: sprites.TATTOO, greenshirt: sprites.GREENSHIRT, 'cop-blue': sprites.COP_BLUE, 'cop-black': sprites.COP_BLACK };
for (const [name, art] of Object.entries(LOOKS))
  for (const facing of ['down', 'up', 'side'] as const)
    for (const frame of [0, 1, 2] as const) characters.push(grid(`${name}-${facing}-${frame}`, sprites.characterFrame(art, facing, frame), sprites.PALETTE));
characters.push(
  grid('pigeon', sprites.PIGEON[0], sprites.PALETTE),
  grid('pigeon-1', sprites.PIGEON[1], sprites.PALETTE),
  grid('pizza', sprites.PIZZA, sprites.PALETTE),
  grid('heart', sprites.HEART, sprites.PALETTE),
  grid('bubble', sprites.BUBBLE, sprites.PALETTE),
  ...NONNA_FRAMES.map((f, i) => grid(`nonna-${i}`, f, NONNA_PALETTE)),
  grid('slipper', SLIPPER, NONNA_PALETTE),
  grid('moka', MOKA, POWERUP_PALETTE),
  grid('chili', CHILI, POWERUP_PALETTE),
  grid('garlic', GARLIC, POWERUP_PALETTE),
);
writeSheet(`${OUT}/characters.png`, characters, { scale: 4, maxWidth: 320 });

// Cities: colour and grey
const cities: Picture[] = [];
for (const [name, art] of [['rome', rome.ROME_ART], ['milan', milan.MILAN_ART]] as const) {
  const px = generatePiazza(art);
  cities.push(pic(name, px, PIAZZA_W, PIAZZA_H), pic(`${name}-grey`, toGrey(px), PIAZZA_W, PIAZZA_H));
}
writeSheet(`${OUT}/cities.png`, cities, { scale: 2, maxWidth: PIAZZA_W * 2 + 12 });

// Props
const propPics: Picture[] = [
  pic('fountain-0', rome.generateFountain(0), rome.FOUNTAIN_W, rome.FOUNTAIN_H),
  pic('fountain-1', rome.generateFountain(1), rome.FOUNTAIN_W, rome.FOUNTAIN_H),
  pic('monument', milan.generateMonument(), milan.MONUMENT_W, milan.MONUMENT_H),
  pic('vedovella-0', milan.generateVedovella(0), milan.VEDOVELLA_W, milan.VEDOVELLA_H),
  pic('vedovella-1', milan.generateVedovella(1), milan.VEDOVELLA_W, milan.VEDOVELLA_H),
  pic('metro', milan.generateMetroEntrance(), milan.METRO_W, milan.METRO_H),
  pic('tram', milan.generateTram(), milan.TRAM_W, milan.TRAM_H),
  grid('cafe-table', props.CAFE_TABLE, props.PROP_PALETTE),
  ...Object.keys(props.SCOOTER_COLOURS).map((c) => grid(`scooter-${c}`, props.scooterGrid(c), props.PROP_PALETTE)),
  ...Object.keys(props.CAR_COLOURS).flatMap((c) => [
    grid(`car-${c}`, props.carGrid(c), props.PROP_PALETTE),
    grid(`car-${c}-ride`, props.carGrid(c, true), props.PROP_PALETTE),
  ]),
];
writeSheet(`${OUT}/props.png`, propPics, { scale: 4, maxWidth: 300 });

// Bosses
const bosses: Picture[] = [];
for (const mood of BOSS_MOODS)
  for (let cracks = 0; cracks <= 3; cracks++)
    bosses.push(pic(`bufala-${mood}-${cracks}`, bufala.generateBufalaHead(mood, cracks), bufala.HEAD_W, bufala.HEAD_H));
bosses.push(pic('bufala-body', bufala.generateBufalaBody(), bufala.BODY_W, bufala.BODY_H));
for (const r of new Set(bufala.TENTACLE_RADII)) {
  const { px, size } = bufala.generateTentacleSegment(r);
  bosses.push(pic(`tentacle-${r}`, px, size, size));
}
for (let v = 0; v < bufala.POSTER_VARIANTS; v++) bosses.push(pic(`poster-${v}`, bufala.generatePoster(v), bufala.POSTER_W, bufala.POSTER_H));
bosses.push(pic('flyer', bufala.generateFlyer(), bufala.FLYER_W, bufala.FLYER_H));
for (const mood of BOSS_MOODS)
  for (const frame of [0, 1]) bosses.push(pic(`buffone-${mood}-${frame}`, buffone.generateBuffone(mood, frame), buffone.BUFFONE_W, buffone.BUFFONE_H));
buffone.BALLOON_COLOURS.forEach((_, v) => bosses.push(pic(`balloon-${v}`, buffone.generateBalloon(v), buffone.BALLOON_W, buffone.BALLOON_H)));
bosses.push(
  grid('pie', buffone.PIE, buffone.PIE_PALETTE),
  grid('spring', buffone.SPRING, buffone.GADGET_PALETTE),
  grid('glove', buffone.GLOVE, buffone.GADGET_PALETTE),
  pic('core', generateCore(), CORE_SIZE, CORE_SIZE),
);
writeSheet(`${OUT}/bosses.png`, bosses, { scale: 4, maxWidth: 260 });

console.log(problems ? `${problems} grid problems` : 'all grids valid');
console.log(`wrote ${OUT}/characters.png, cities.png, props.png, bosses.png`);
process.exitCode = problems ? 1 : 0;
