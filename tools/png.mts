// Tiny PNG writer + "contact sheet" layout for the art previews (no dependencies).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

/** An RGBA picture at art resolution. */
export interface Picture {
  name: string;
  px: Uint8ClampedArray;
  w: number;
  h: number;
}

/**
 * Lays pictures out left to right (wrapping at maxWidth art px), scales them up by `scale`
 * on a plain background, and writes a PNG.
 */
export function writeSheet(file: string, pictures: Picture[], { scale = 4, maxWidth = 480, gap = 4, background = [0x6b, 0x5d, 0x52] } = {}): void {
  // Layout in art pixels
  const placed: { p: Picture; x: number; y: number }[] = [];
  let x = gap;
  let y = gap;
  let rowH = 0;
  let width = 0;
  for (const p of pictures) {
    if (x + p.w + gap > maxWidth && x > gap) {
      x = gap;
      y += rowH + gap;
      rowH = 0;
    }
    placed.push({ p, x, y });
    x += p.w + gap;
    rowH = Math.max(rowH, p.h);
    width = Math.max(width, x);
  }
  const height = y + rowH + gap;

  // Compose at art resolution
  const art = new Uint8Array(width * height * 3);
  for (let i = 0; i < art.length; i += 3) art.set(background, i);
  for (const { p, x: ox, y: oy } of placed) {
    for (let py = 0; py < p.h; py++)
      for (let px = 0; px < p.w; px++) {
        const s = (py * p.w + px) * 4;
        const a = p.px[s + 3] / 255;
        if (!a) continue;
        const d = ((oy + py) * width + ox + px) * 3;
        for (let c = 0; c < 3; c++) art[d + c] = art[d + c] * (1 - a) + p.px[s + c] * a;
      }
  }

  // Scale up (hard pixels) into PNG scanlines
  const W = width * scale;
  const H = height * scale;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let yy = 0; yy < H; yy++)
    for (let xx = 0; xx < W; xx++) {
      const s = (Math.floor(yy / scale) * width + Math.floor(xx / scale)) * 3;
      const d = yy * (W * 3 + 1) + 1 + xx * 3;
      raw[d] = art[s];
      raw[d + 1] = art[s + 1];
      raw[d + 2] = art[s + 2];
    }
  writeFileSync(file, encodePng(raw, W, H));
}

function encodePng(raw: Buffer, w: number, h: number): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
