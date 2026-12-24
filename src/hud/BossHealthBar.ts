import Phaser from 'phaser';
import { DEPTH, GAME_WIDTH } from '../config';
import { addText } from '../ui';

export interface BossHealthBarOptions {
  name: string;
  maxHp: number;
  /** Optional armour row (e.g. Lady Bufala's posters). Omit for bosses without armour. */
  maxArmor?: number;
  armorTexture?: string;
}

const BAR_W = 320;
const BAR_H = 14;
const TOP = 8;
/** Below this the bar, its counter and the armour row leave the screen free (y). */
export const BOSS_BAR_BOTTOM = TOP + 64;

/**
 * Top-centre HUD for any big enemy: name, segmented life bar with a
 * "damage drain" trail, an HP counter and an optional armour row.
 */
export class BossHealthBar {
  private readonly container: Phaser.GameObjects.Container;
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly armorIcons: Phaser.GameObjects.Image[] = [];
  private hp: number;
  /** Lags behind hp to show the chunk that was just lost. */
  private drain = { value: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly opts: BossHealthBarOptions,
  ) {
    this.hp = opts.maxHp;
    this.drain.value = opts.maxHp;

    const cx = GAME_WIDTH / 2;
    const name = addText(scene, cx, TOP, opts.name, 18, '#ffd166').setOrigin(0.5, 0);
    this.bar = scene.add.graphics();
    this.hpText = addText(scene, cx + BAR_W / 2 + 10, TOP + 24, '', 14).setOrigin(0, 0);

    this.container = scene.add.container(0, 0, [name, this.bar, this.hpText]).setDepth(DEPTH.hud);

    if (opts.maxArmor && opts.armorTexture) {
      const gap = 18;
      const startX = cx - ((opts.maxArmor - 1) * gap) / 2;
      for (let i = 0; i < opts.maxArmor; i++) {
        const icon = scene.add.image(startX + i * gap, TOP + 52, opts.armorTexture).setScale(0.5);
        this.armorIcons.push(icon);
        this.container.add(icon);
      }
    }

    // Slide in from above
    this.container.y = -80;
    scene.tweens.add({ targets: this.container, y: 0, duration: 500, ease: 'Back.easeOut' });

    this.redraw();
  }

  setHp(hp: number): void {
    const lost = hp < this.hp;
    this.hp = Math.max(0, hp);
    this.redraw();

    if (lost) {
      // Hold the lost chunk for a moment, then drain it away
      this.scene.tweens.add({
        targets: this.drain,
        value: this.hp,
        delay: 300,
        duration: 500,
        ease: 'Quad.easeIn',
        onUpdate: () => this.redraw(),
      });
      this.scene.tweens.add({ targets: this.container, x: 6, duration: 50, yoyo: true, repeat: 3 });
    } else {
      this.drain.value = this.hp;
    }
  }

  /** Remaining armour pieces: lit icons for intact pieces, dimmed for torn ones. */
  setArmor(remaining: number): void {
    this.armorIcons.forEach((icon, i) => {
      const intact = i < remaining;
      icon.setAlpha(intact ? 1 : 0.25);
      if (!intact) icon.setTint(0x555555);
      else icon.clearTint();
    });
  }

  destroy(): void {
    this.scene.tweens.killTweensOf([this.container, this.drain]);
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      y: -40,
      duration: 400,
      onComplete: () => this.container.destroy(),
    });
  }

  private redraw(): void {
    const { maxHp } = this.opts;
    const x = (GAME_WIDTH - BAR_W) / 2;
    const y = TOP + 26;
    const seg = BAR_W / maxHp;
    const g = this.bar;

    g.clear();
    // Frame + background
    g.fillStyle(0x000000, 0.7).fillRect(x - 3, y - 3, BAR_W + 6, BAR_H + 6);
    g.fillStyle(0x3a0d12).fillRect(x, y, BAR_W, BAR_H);
    // Drain trail (white) behind the real value (red)
    g.fillStyle(0xffffff).fillRect(x, y, seg * this.drain.value, BAR_H);
    g.fillStyle(0xe63946).fillRect(x, y, seg * this.hp, BAR_H);
    g.fillStyle(0xff6b6b).fillRect(x, y, seg * this.hp, 4); // highlight
    // Segment dividers
    g.fillStyle(0x000000, 0.8);
    for (let i = 1; i < maxHp; i++) g.fillRect(x + seg * i - 1, y, 2, BAR_H);

    this.hpText.setText(`${this.hp}/${maxHp}`);
  }
}
