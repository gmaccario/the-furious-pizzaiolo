// Renders every Golem head state x crack level to a PNG. Run: npm run art:preview
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const { generateGolemHead, HEAD_W: W, HEAD_H: H } = await import(process.argv[2]);
const S = 4, PAD = 6;
const frames: Uint8ClampedArray[] = [];
for (const st of ['idle', 'shout', 'hurt']) for (const c of [0, 1, 2, 3]) frames.push(generateGolemHead(st, c));
const COLS = 4, ROWS = 3, CW = (W + PAD) * S, CH = (H + PAD) * S, OW = COLS * CW, OH = ROWS * CH;
const raw = Buffer.alloc((OW * 3 + 1) * OH);
for (let y = 0; y < OH; y++) {
  raw[y * (OW * 3 + 1)] = 0;
  for (let x = 0; x < OW; x++) {
    const d = y * (OW * 3 + 1) + 1 + x * 3;
    const f = frames[Math.floor(y / CH) * COLS + Math.floor(x / CW)];
    const lx = Math.floor((x % CW) / S) - PAD / 2, ly = Math.floor((y % CH) / S) - PAD / 2;
    let rgb = [0x8f, 0xc9, 0xe8];
    if (lx >= 0 && ly >= 0 && lx < W && ly < H) { const o = (ly * W + lx) * 4; if (f[o + 3]) rgb = [f[o], f[o + 1], f[o + 2]]; }
    raw[d] = rgb[0]; raw[d + 1] = rgb[1]; raw[d + 2] = rgb[2];
  }
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('wrote', process.argv[3]);
