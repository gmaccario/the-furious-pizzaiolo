// Renders all the game's pixel art to PNG sheets in art-preview/, and checks every text grid
// (same width on every row, every character in the palette). Run: npm run art:preview
import { mkdirSync } from 'node:fs';
import { BOSS_MOODS, CORE_SIZE, generateCore } from '../src/art/bosses/common.ts';
import * as buffone from '../src/art/bosses/ilBuffone.ts';
import * as bufala from '../src/art/bosses/ladyBufala.ts';
import * as milan from '../src/art/city/milan.ts';
import * as amsterdam from '../src/art/city/amsterdam.ts';
import * as berlin from '../src/art/city/berlin.ts';
import * as washington from '../src/art/city/washington.ts';
import * as datacenter from '../src/art/city/datacenter.ts';
import * as slime from '../src/art/bosses/headlineSlime.ts';
import * as maler from '../src/art/bosses/derMaler.ts';
import * as algo from '../src/art/bosses/algorithm.ts';
import * as paris from '../src/art/city/paris.ts';
import * as rancid from '../src/art/bosses/misterRancid.ts';
import { generatePiazza, PIAZZA_H, PIAZZA_W } from '../src/art/city/piazza.ts';
import * as rome from '../src/art/city/rome.ts';
import { NONNA_FRAMES, NONNA_PALETTE, SLIPPER } from '../src/art/nonna.ts';
import { gridToBuffer, toGrey } from '../src/art/pixels.ts';
import { CHILI, GARLIC, MOKA, POWERUP_PALETTE } from '../src/art/powerups.ts';
import * as props from '../src/art/props.ts';
import * as sprites from '../src/art/sprites.ts';
import * as crew from '../src/art/crew.ts';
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
const LOOKS = { luigi: sprites.LUIGI, hoodie: sprites.HOODIE, blackshirt: sprites.BLACKSHIRT, tattoo: sprites.TATTOO, greenshirt: sprites.GREENSHIRT, 'cop-blue': sprites.COP_BLUE, 'cop-black': sprites.COP_BLACK, beret: sprites.BERET, shieldcop: sprites.SHIELDCOP, casseur: sprites.CASSEUR, revolutionary: sprites.REVOLUTIONARY, bomber: sprites.BOMBER, megaphone: sprites.MEGAPHONE, 'militia-navy': sprites.MILITIA_NAVY, 'militia-black': sprites.MILITIA_BLACK, 'capshouter-blue': sprites.CAPSHOUTER_BLUE, 'capshouter-green': sprites.CAPSHOUTER_GREEN, heavy: sprites.HEAVY, 'militia-camo': sprites.MILITIA_CAMO, 'heavy-camo': sprites.HEAVY_CAMO };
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
// The datacenter's crew: every look × facing × frame, the drone high and low
for (const name of crew.CREW_LOOKS)
  for (const facing of ['down', 'up', 'side'] as const)
    for (const frame of [0, 1, 2] as const) characters.push(grid(`${name}-${facing}-${frame}`, crew.crewLook(name, facing, frame), crew.CREW_PALETTE));
for (const low of [false, true]) for (const f of [0, 1]) characters.push(grid(`drone-${low ? 'low' : 'high'}-${f}`, crew.droneFrame(low, f), crew.CREW_PALETTE));
writeSheet(`${OUT}/characters.png`, characters, { scale: 4, maxWidth: 320 });

// Cities: colour and grey
const cities: Picture[] = [];
for (const [name, art] of [['rome', rome.ROME_ART], ['milan', milan.MILAN_ART], ['amsterdam', amsterdam.AMSTERDAM_ART], ['paris', paris.PARIS_ART], ['berlin', berlin.BERLIN_ART], ['washington', washington.WASHINGTON_ART], ['datacenter', datacenter.DATACENTER_ART]] as const) {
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
  pic('carousel-0', paris.generateCarousel(0), paris.CAROUSEL_W, paris.CAROUSEL_H),
  pic('carousel-1', paris.generateCarousel(1), paris.CAROUSEL_W, paris.CAROUSEL_H),
  pic('bistro', paris.generateBistroTable(), paris.BISTRO_W, paris.BISTRO_H),
  pic('morris', paris.generateMorrisColumn(), paris.MORRIS_W, paris.MORRIS_H),
  pic('sanisette', paris.generateSanisette(false), paris.SANISETTE_W, paris.SANISETTE_H),
  pic('sanisette-busy', paris.generateSanisette(true), paris.SANISETTE_W, paris.SANISETTE_H),
  pic('incognito-pod', datacenter.generateIncognitoPod(false), datacenter.POD_W, datacenter.POD_H),
  pic('incognito-pod-busy', datacenter.generateIncognitoPod(true), datacenter.POD_W, datacenter.POD_H),
  pic('barricade-0', paris.generateBarricade(0), paris.BARRICADE_W, paris.BARRICADE_H),
  pic('barricade-1', paris.generateBarricade(1), paris.BARRICADE_W, paris.BARRICADE_H),
  grid('gas-can', paris.GAS_CAN, sprites.PALETTE),
  ...Array.from({ length: berlin.WALL_VARIANTS }, (_, v) => pic(`berlin-wall-${v}`, berlin.generateWallSegment(v), berlin.WALL_W, berlin.WALL_H)),
  pic('brandenburg-gate', berlin.generateBrandenburgGate(), berlin.GATE_W, berlin.GATE_H),
  pic('ubahn', berlin.generateUBahn(), berlin.UBAHN_W, berlin.UBAHN_H),
  pic('ubahn-train', berlin.generateUBahnTrain(), berlin.UBAHN_TRAIN_W, berlin.UBAHN_TRAIN_H),
  pic('doener-0', berlin.generateDoener(0), berlin.DOENER_W, berlin.DOENER_H),
  pic('doener-1', berlin.generateDoener(1), berlin.DOENER_W, berlin.DOENER_H),
  pic('speaker-0', berlin.generateSpeaker(0), berlin.SPEAKER_W, berlin.SPEAKER_H),
  pic('speaker-1', berlin.generateSpeaker(1), berlin.SPEAKER_W, berlin.SPEAKER_H),
  pic('obelisk', washington.generateObelisk(), washington.OBELISK_W, washington.OBELISK_H),
  ...[0, 1, 2].map((f) => pic(`rally-stage-${f}`, washington.generateStage(f), washington.STAGE_W, washington.STAGE_H)),
  pic('sound-ring', washington.generateSoundRing(), washington.SOUND_RING_SIZE, washington.SOUND_RING_SIZE),
  ...Array.from({ length: washington.RALLY_SPEAKER_FRAMES }, (_, f) => pic(`rally-speaker-${f}`, washington.generateRallySpeaker(f), washington.RALLY_SPEAKER_W, washington.RALLY_SPEAKER_H)),
  pic('taco-truck-0', washington.generateTacoTruck(0), washington.TACO_TRUCK_W, washington.TACO_TRUCK_H),
  pic('taco-truck-1', washington.generateTacoTruck(1), washington.TACO_TRUCK_W, washington.TACO_TRUCK_H),
  pic('news-van-0', washington.generateNewsVan(0), washington.NEWS_VAN_W, washington.NEWS_VAN_H),
  pic('news-van-1', washington.generateNewsVan(1), washington.NEWS_VAN_W, washington.NEWS_VAN_H),
  pic('black-van', washington.generateBlackVan(), washington.NEWS_VAN_W, washington.NEWS_VAN_H),
  pic('cherry-tree', washington.generateCherryTree(), washington.CHERRY_W, washington.CHERRY_H),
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
  pic('core', generateCore(), CORE_SIZE, CORE_SIZE),
);
writeSheet(`${OUT}/bosses.png`, bosses, { scale: 4, maxWidth: 260 });

// Mister Rancid (Paris): every expression × frame, then his hand empty after a throw; his press microphones, uranium, gold coin
const rancidPics: Picture[] = [];
for (const mood of BOSS_MOODS) {
  for (const frame of [0, 1]) rancidPics.push(pic(`rancid-${mood}-${frame}`, rancid.generateRancid(mood, frame), rancid.RANCID_W, rancid.RANCID_H));
  rancidPics.push(pic(`rancid-${mood}-empty`, rancid.generateRancid(mood, 0, 'empty'), rancid.RANCID_W, rancid.RANCID_H));
}
for (let v = 0; v < rancid.PRESS_MIC_VARIANTS; v++) rancidPics.push(pic(`press-mic-${v}`, rancid.generateMicArmor(v), rancid.PRESS_MIC_W, rancid.PRESS_MIC_H));
rancidPics.push(
  pic('uranium', rancid.generateUranium(), rancid.URANIUM_W, rancid.URANIUM_H),
  pic('gold-coin', rancid.generateGoldCoin(), rancid.COIN_SIZE, rancid.COIN_SIZE),
);
writeSheet(`${OUT}/rancid.png`, rancidPics, { scale: 4, maxWidth: 3 * 68 + 8 });

// Der Maler (Berlin): every expression × frame, the cannon loaded and just fired; his slabs, brush, paint bucket
const malerPics: Picture[] = [];
for (const mood of BOSS_MOODS) {
  for (const frame of [0, 1]) malerPics.push(pic(`maler-${mood}-${frame}`, maler.generateMaler(mood, frame, 'loaded'), maler.MALER_W, maler.MALER_H));
  malerPics.push(pic(`maler-${mood}-fired`, maler.generateMaler(mood, 0, 'fired'), maler.MALER_W, maler.MALER_H));
}
for (let v = 0; v < 6; v++) malerPics.push(pic(`slab-${v}`, maler.generateSlab(v, v % 3), maler.SLAB_W, maler.SLAB_H));
malerPics.push(
  pic('brush', maler.generateBrush(), maler.BRUSH_W, maler.BRUSH_H),
  pic('paint-bucket', maler.generatePaintBucket(), maler.BUCKET_W, maler.BUCKET_H),
);
writeSheet(`${OUT}/maler.png`, malerPics, { scale: 4, maxWidth: 3 * 102 + 8 });

// The Headline Slime (Washington): every expression × frame; its phones, the angry post
const slimePics: Picture[] = [];
for (const mood of BOSS_MOODS) for (const frame of [0, 1]) slimePics.push(pic(`slime-${mood}-${frame}`, slime.generateSlime(mood, frame), slime.SLIME_W, slime.SLIME_H));
for (let v = 0; v < slime.PHONE_VARIANTS; v++) slimePics.push(pic(`phone-${v}`, slime.generatePhoneArmor(v), slime.PHONE_W, slime.PHONE_H));
slimePics.push(pic('post', slime.generatePost(), slime.POST_W, slime.POST_H));
writeSheet(`${OUT}/slime.png`, slimePics, { scale: 4, maxWidth: 2 * 80 + 8 });

// The Algorithm (the datacenter, mockup): every expression × frame, then rebooting (the core
// exposed); its firewall shards, a volley of code of each length (BOT, LUIGI, OUTRAGE) and the letters they pop out, the predicting reticle
const algoPics: Picture[] = [];
for (const mood of BOSS_MOODS) for (const frame of [0, 1]) algoPics.push(pic(`algorithm-${mood}-${frame}`, algo.generateAlgorithm(mood, frame), algo.ALGO_W, algo.ALGO_H));
for (const frame of [0, 1]) algoPics.push(pic(`algorithm-reboot-${frame}`, algo.generateAlgorithm('idle', frame, 'rebooting'), algo.ALGO_W, algo.ALGO_H));
for (let v = 0; v < algo.SHARD_VARIANTS; v++) algoPics.push(pic(`firewall-${v}`, algo.generateFirewallShard(v), algo.SHARD_W, algo.SHARD_H));
algoPics.push(
  // A volley of each length, spelled in code, then the letters that pop out when swatted
  ...['BOT', algo.CODE_EASTER_EGG, 'OUTRAGE'].flatMap((word) => [...word].map((ch, i) => pic(`code-${word}-${i}`, algo.generateCodeString(ch), algo.CODE_W, algo.CODE_H))),
  ...[...algo.CODE_LETTERS].map((ch) => pic(`letter-${ch}`, algo.generateCodeLetter(ch), algo.LETTER_W, algo.LETTER_H)),
  pic('reticle', algo.generateReticle(), algo.RETICLE_SIZE, algo.RETICLE_SIZE),
);
writeSheet(`${OUT}/algorithm.png`, algoPics, { scale: 4, maxWidth: 2 * 96 + 12, background: [0x10, 0x16, 0x2a] });

console.log(problems ? `${problems} grid problems` : 'all grids valid');
console.log(`wrote ${OUT}/characters.png, cities.png, props.png, bosses.png, rancid.png, maler.png, slime.png, algorithm.png`);
process.exitCode = problems ? 1 : 0;
