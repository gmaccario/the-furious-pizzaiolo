// Renders the piazza props (colour + grey) to a PNG. Run: npm run art:preview
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const m = await import(process.argv[2]);
const p = await import(process.argv[2].replace('props.ts', 'piazza.ts'));
const bp = await import(process.argv[2].replace('props.ts', 'bossProps.ts'));
const pu = await import(process.argv[2].replace('props.ts', 'powerups.ts'));
for (const [n, g] of [['SCOOTER', m.SCOOTER], ['CAFE_TABLE', m.CAFE_TABLE]] as const) {
  g.forEach((r: string, y: number) => { if (r.length !== g[0].length) console.log(`WIDTH ${n} row ${y}: ${r.length} != ${g[0].length}`); });
}
const items: [Uint8ClampedArray, number, number][] = [
  [m.generateFountain(0), m.FOUNTAIN_W, m.FOUNTAIN_H],
  [m.generateFountain(1), m.FOUNTAIN_W, m.FOUNTAIN_H],
  ...Object.keys(m.SCOOTER_COLOURS).map((c: string) => [m.gridToBuffer(m.scooterGrid(c), m.PROP_PALETTE), m.SCOOTER[0].length, m.SCOOTER.length] as [Uint8ClampedArray, number, number]),
  ...Object.keys(m.CAR_COLOURS).map((c: string) => [m.gridToBuffer(m.carGrid(c), m.PROP_PALETTE), m.AUTO_BLU[0].length, m.AUTO_BLU.length] as [Uint8ClampedArray, number, number]),
  [m.gridToBuffer(m.carGrid('navy', true), m.PROP_PALETTE), m.AUTO_BLU[0].length, m.AUTO_BLU.length],
  ...[0, 1, 2].map((v) => [bp.generatePoster(v), bp.POSTER_W, bp.POSTER_H] as [Uint8ClampedArray, number, number]),
  [bp.generateFlyer(), bp.FLYER_W, bp.FLYER_H],
  ...[pu.MOKA, pu.CHILI, pu.GARLIC].map((g: string[]) => [m.gridToBuffer(g, pu.POWERUP_PALETTE), g[0].length, g.length] as [Uint8ClampedArray, number, number]),
  [bp.generateCore(), bp.CORE_SIZE, bp.CORE_SIZE],
  [m.gridToBuffer(m.CAFE_TABLE, m.PROP_PALETTE), m.CAFE_TABLE[0].length, m.CAFE_TABLE.length],
];
const S = 5, CELL = 76, LW = CELL * items.length, LH = CELL * 2;
const canvas = new Uint8Array(LW * LH * 3).fill(0);
for (let i = 0; i < canvas.length; i += 3) { canvas[i] = 0x77; canvas[i + 1] = 0x70; canvas[i + 2] = 0x6a; }
items.forEach(([buf, w, h], i) => [buf, p.toGrey(buf)].forEach((b: Uint8ClampedArray, row: number) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (!b[o + 3]) continue;
    const d = ((row * CELL + 3 + y) * LW + i * CELL + 3 + x) * 3; canvas[d] = b[o]; canvas[d + 1] = b[o + 1]; canvas[d + 2] = b[o + 2]; }
}));
const OW = LW * S, OH = LH * S, raw = Buffer.alloc((OW * 3 + 1) * OH);
for (let y = 0; y < OH; y++) { raw[y * (OW * 3 + 1)] = 0; for (let x = 0; x < OW; x++) { const s = (Math.floor(y / S) * LW + Math.floor(x / S)) * 3, d = y * (OW * 3 + 1) + 1 + x * 3; raw[d] = canvas[s]; raw[d + 1] = canvas[s + 1]; raw[d + 2] = canvas[s + 2]; } }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('wrote', process.argv[3]);
