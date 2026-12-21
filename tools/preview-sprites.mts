// Renders every sprite grid to a PNG and checks row widths / colours. Run: npm run art:preview
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const mod = await import(process.argv[2]);
const { PALETTE, LUIGI, HOODIE, BLACKSHIRT, TATTOO, COP_BLUE, COP_BLACK, PIGEON, PIZZA, HEART, characterFrame } = mod;

const items: [string, string[]][] = [];
for (const [name, art] of [['luigi', LUIGI], ['hoodie', HOODIE], ['blackshirt', BLACKSHIRT], ['tattoo', TATTOO], ['cop-blue', COP_BLUE], ['cop-black', COP_BLACK]] as const)
  for (const f of ['down', 'up', 'side'] as const)
    for (const i of [0, 1, 2] as const) items.push([`${name}-${f}-${i}`, characterFrame(art, f, i)]);
items.push(['pigeon0', PIGEON[0]], ['pigeon1', PIGEON[1]], ['pizza', PIZZA], ['heart', HEART]);

let bad = 0;
for (const [n, rows] of items) {
  const w = rows[0].length;
  rows.forEach((r: string, y: number) => {
    if (r.length !== w) { console.log(`WIDTH ${n} row ${y}: ${r.length} != ${w} "${r}"`); bad++; }
    for (const ch of r) if (ch !== '.' && !PALETTE[ch]) { console.log(`COLOR ${n} row ${y}: '${ch}'`); bad++; }
  });
}
console.log(bad ? `${bad} problems` : 'all grids valid');

const S = 8, CELL = 20 * S + 16, COLS = 9;
const W = COLS * CELL, H = Math.ceil(items.length / COLS) * CELL;
const px = Buffer.alloc(W * H * 3, 0xc9);
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
items.forEach(([, rows], idx) => {
  const ox = (idx % COLS) * CELL + 8, oy = Math.floor(idx / COLS) * CELL + 8;
  rows.forEach((r: string, y: number) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    const [R, G, B] = hex(PALETTE[ch]);
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) {
      const o = ((oy + y * S + dy) * W + ox + x * S + dx) * 3; px[o] = R; px[o + 1] = G; px[o + 2] = B;
    }
  }));
});
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t: string, d: Buffer) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('wrote', process.argv[3]);
