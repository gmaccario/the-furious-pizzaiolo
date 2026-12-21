import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
// Renders the full boss (head + body + tentacles) in 3 poses. Run: npm run art:preview
const m = await import(process.argv[2]);
const S = 4, LW = 120, LH = 110, POSES = [[0, 1], [700, 1], [1400, 2.5]];
const OW = LW * S * POSES.length, OH = LH * S;
const canvas = new Uint8Array(LW * POSES.length * LH * 3).fill(0);
for (let i = 0; i < canvas.length; i += 3) { canvas[i] = 0x8f; canvas[i + 1] = 0xc9; canvas[i + 2] = 0xe8; }
const blit = (px: Uint8ClampedArray, w: number, h: number, ox: number, oy: number) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (!px[o + 3]) continue;
    const X = Math.round(ox + x), Y = Math.round(oy + y); if (X < 0 || Y < 0 || X >= LW * POSES.length || Y >= LH) continue;
    const d = (Y * LW * POSES.length + X) * 3; canvas[d] = px[o]; canvas[d + 1] = px[o + 1]; canvas[d + 2] = px[o + 2]; }
};
const segCache = new Map<number, { px: Uint8ClampedArray; size: number }>();
POSES.forEach(([t, ag], p) => {
  const hx = p * LW + LW / 2, hy = 34;
  const bx = hx, by = hy + 30;
  for (const tent of m.tentaclePose(t, ag)) for (const s of [...tent].reverse()) {
    if (!segCache.has(s.r)) segCache.set(s.r, m.generateTentacleSegment(s.r));
    const { px, size } = segCache.get(s.r)!; blit(px, size, size, bx + s.x - size / 2, by + s.y - size / 2);
  }
  blit(m.generateGolemBody(), m.BODY_W, m.BODY_H, bx - m.BODY_W / 2, by - m.BODY_H / 2);
  blit(m.generateGolemHead(p === 2 ? 'shout' : 'idle', p), m.HEAD_W, m.HEAD_H, hx - m.HEAD_W / 2, hy - m.HEAD_H / 2);
});
const raw = Buffer.alloc((OW * 3 + 1) * OH);
for (let y = 0; y < OH; y++) { raw[y * (OW * 3 + 1)] = 0; for (let x = 0; x < OW; x++) { const s = (Math.floor(y / S) * LW * POSES.length + Math.floor(x / S)) * 3, d = y * (OW * 3 + 1) + 1 + x * 3; raw[d] = canvas[s]; raw[d + 1] = canvas[s + 1]; raw[d + 2] = canvas[s + 2]; } }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(OW, 0); ihdr.writeUInt32BE(OH, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
