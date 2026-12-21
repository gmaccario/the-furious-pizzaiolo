import Phaser from 'phaser';
import { DEPTH } from './config';
import { addText } from './ui';

/** Effects sit above characters (depth = y, 0..540) and below the HUD (see DEPTH in config). */

const BITS: Record<string, { color: string; w: number; h: number }> = {
  'fx-tomato': { color: '#e63946', w: 4, h: 4 },
  'fx-cheese': { color: '#fff3b0', w: 4, h: 4 },
  'fx-basil': { color: '#2a9d8f', w: 2, h: 2 },
  'fx-paper': { color: '#f1faee', w: 6, h: 4 },
  'fx-ink': { color: '#e63946', w: 4, h: 2 },
  'fx-dust': { color: '#b8b0a3', w: 4, h: 4 },
  'fx-spark': { color: '#ff006e', w: 4, h: 4 },
  'fx-coffee': { color: '#6f4518', w: 4, h: 4 },
  'fx-steam': { color: '#f1f1f1', w: 3, h: 3 },
  'fx-fire': { color: '#ff9f1c', w: 3, h: 3 },
  'fx-pepper': { color: '#ff7b00', w: 5, h: 5 },
  'fx-pepper2': { color: '#ffb347', w: 4, h: 4 },
};

export type Bit = keyof typeof BITS;

/** Tiny square textures for particles. Call once from BootScene. */
export function registerFxTextures(scene: Phaser.Scene): void {
  for (const [key, { color, w, h }] of Object.entries(BITS)) {
    const tex = scene.textures.createCanvas(key, w, h)!;
    const ctx = tex.getContext();
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    tex.refresh();
  }
}

export interface SprayOptions {
  count?: number;
  speed?: number; // max distance travelled (px)
  /** Direction bias in radians (e.g. the pizza's flight); omit for a full circle. */
  angle?: number;
  spread?: number; // radians around `angle`
  duration?: number;
  spin?: boolean;
}

/** Burst of little bits that fly out, fall a bit and fade. Cheap: plain images + tweens. */
export function spray(scene: Phaser.Scene, x: number, y: number, bits: Bit[], opts: SprayOptions = {}): void {
  const { count = 8, speed = 40, angle, spread = Math.PI / 2, duration = 450, spin = false } = opts;
  for (let i = 0; i < count; i++) {
    const a = angle === undefined ? Phaser.Math.FloatBetween(0, Math.PI * 2) : angle + Phaser.Math.FloatBetween(-spread, spread);
    const d = Phaser.Math.FloatBetween(speed * 0.4, speed);
    const bit = scene.add.image(x, y, bits[i % bits.length]).setDepth(DEPTH.fx);
    scene.tweens.add({
      targets: bit,
      x: x + Math.cos(a) * d,
      y: y + Math.sin(a) * d + Phaser.Math.Between(6, 16), // a little gravity
      angle: spin ? Phaser.Math.Between(-270, 270) : 0,
      alpha: 0,
      scale: Phaser.Math.FloatBetween(0.5, 1),
      duration: duration * Phaser.Math.FloatBetween(0.7, 1.1),
      ease: 'Quad.easeOut',
      onComplete: () => bit.destroy(),
    });
  }
}

/** "+10" style text that floats up and fades. */
export function popText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#ffd166', size = 16): void {
  const t = addText(scene, x, y - 10, text, size, color).setOrigin(0.5).setDepth(DEPTH.fx + 1).setScale(0.6);
  scene.tweens.chain({
    targets: t,
    tweens: [
      { scale: 1.1, duration: 120, ease: 'Back.easeOut' },
      { y: y - 45, alpha: 0, scale: 0.9, duration: 650, ease: 'Quad.easeIn' },
    ],
    onComplete: () => t.destroy(),
  });
}
