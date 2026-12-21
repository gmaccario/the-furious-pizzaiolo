// Renders the piazza (colour + grey) to a PNG. Run: npm run art:preview
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const { generatePiazza, toGrey, PIAZZA_W: W, PIAZZA_H: H } = await import(process.argv[2]);
const S = 2;
const col = generatePiazza(), grey = toGrey(col);
const OW = W * S, OH = (H * 2 + 6) * S;
const raw = Buffer.alloc((OW * 3 + 1) * OH, 255);
for (let y = 0; y < OH; y++) {
  raw[y * (OW * 3 + 1)] = 0;
  const ly = Math.floor(y / S); const src = ly < H ? col : ly >= H + 6 ? grey : null; const sy = ly < H ? ly : ly - H - 6;
  if (!src) continue;
  for (let x = 0; x < OW; x++) { const o = (sy * W + Math.floor(x / S)) * 4, d = y * (OW * 3 + 1) + 1 + x * 3; raw[d] = src[o]; raw[d + 1] = src[o + 1]; raw[d + 2] = src[o + 2]; }
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
