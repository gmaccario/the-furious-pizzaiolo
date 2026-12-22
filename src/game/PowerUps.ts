import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, PIZZA, POWERUPS, type EnemyKind, type PowerUpType, type RapidType } from '../config';
import { popText, spray } from '../fx';
import { t } from '../i18n';
import { addText } from '../ui';
import { clampToStreet } from './City';
import type { GameContext } from './GameContext';
import { GroundItem } from './GroundItem';
import { HUD_LAYOUT } from './Hud';

/** What Luigi throws right now, and how often. */
export interface Weapon {
  texture: string;
  cooldownMs: number;
}

const RAPID_LOOK: Record<RapidType, { color: number; text: string; bit: 'fx-fire' | 'fx-steam' }> = {
  chili: { color: 0xe63946, text: '#ff4d4d', bit: 'fx-fire' },
  garlic: { color: 0xf8f4ea, text: '#f8f4ea', bit: 'fx-steam' },
};

/**
 * Power-ups dropped by racists hit with a pizza:
 *  - moka: carried (up to POWERUPS.mokaMax); E / right-click drops it, it bubbles, then blows up
 *    every racist around;
 *  - chili / garlic: for a few seconds Luigi throws them instead of pizzas, much faster.
 */
export class PowerUps {
  private drop?: GroundItem;
  private dropType?: PowerUpType;
  private mokas = 0;
  private rapid?: RapidType;
  private rapidUntil = 0;
  private readonly mokaIcons: Phaser.GameObjects.Image[] = [];
  private readonly mokaKey: Phaser.GameObjects.Text;
  private readonly rapidBar: Phaser.GameObjects.Graphics;

  constructor(private readonly game: GameContext) {
    const { scene } = game;
    for (let i = 0; i < POWERUPS.mokaMax; i++) {
      const x = HUD_LAYOUT.left + i * HUD_LAYOUT.iconStep;
      this.mokaIcons.push(scene.add.image(x, HUD_LAYOUT.mokasY, 'pu-moka').setDepth(DEPTH.hud).setScale(0.8).setVisible(false));
    }
    this.mokaKey = addText(scene, 14, HUD_LAYOUT.mokasY - 6, 'E', 14, '#c9ced6').setDepth(DEPTH.hud).setVisible(false);
    this.rapidBar = scene.add.graphics().setDepth(DEPTH.fx + 5);
  }

  /** Pizza, or chili / garlic while a rapid-fire power-up lasts. */
  weapon(time: number): Weapon {
    if (this.rapid && time >= this.rapidUntil) this.rapid = undefined;
    return this.rapid
      ? { texture: `pu-${this.rapid}`, cooldownMs: POWERUPS.rapidCooldownMs }
      : { texture: 'pizza', cooldownMs: PIZZA.cooldownMs };
  }

  /** A racist was hit down with a pizza: maybe it drops something (one item on the ground at a time). */
  maybeDrop(x: number, y: number, kind: EnemyKind): void {
    if (this.drop?.alive || this.game.isOver || Math.random() > POWERUPS.dropChance[kind]) return;
    const type = this.pickType();
    const { scene } = this.game;
    const p = clampToStreet(x, y);
    const img = scene.add.image(p.x, p.y, `pu-${type}`).setDepth(p.y).setScale(0);
    scene.tweens.add({ targets: img, scale: 1.3, y: p.y - 4, duration: 250, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: img, angle: { from: -8, to: 8 }, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    spray(scene, p.x, p.y, ['fx-spark'], { count: 6, speed: 25 });
    this.drop = new GroundItem(scene, img, POWERUPS);
    this.dropType = type;
  }

  update(time: number): void {
    this.checkPickup();
    this.drawRapidBar(time);
  }

  get mokaCount(): number {
    return this.mokas;
  }

  /** E / right-click: drop a moka at Luigi's feet; it bubbles, then blows up every racist around. */
  useMoka(): void {
    const { game } = this;
    const { scene, player } = game;
    if (this.mokas <= 0 || game.isOver || scene.scene.isPaused()) return;
    this.mokas--;
    this.updateMokaHud();
    const x = player.x;
    const y = player.y + 14;
    const moka = scene.add.image(x, y, 'pu-moka').setOrigin(0.5, 1).setDepth(y).setScale(1.4);
    sfx.mokaHiss();
    scene.tweens.add({ targets: moka, angle: { from: -10, to: 10 }, duration: 60, yoyo: true, repeat: -1 });
    scene.tweens.add({ targets: moka, scale: 1.8, duration: POWERUPS.mokaFuseMs, ease: 'Quad.easeIn' });
    const steam = scene.time.addEvent({
      delay: 80,
      loop: true,
      callback: () => spray(scene, x, y - 28, ['fx-steam'], { count: 2, speed: 30, angle: -Math.PI / 2, spread: 0.8, duration: 500 }),
    });
    scene.time.delayedCall(POWERUPS.mokaFuseMs, () => {
      steam.remove();
      moka.destroy();
      if (!game.isOver) this.mokaBlast(x, y - 10);
    });
  }

  // ---------- Internals ----------

  /** Pick by weight; no moka if Luigi's pockets are full. */
  private pickType(): PowerUpType {
    const weights = (Object.entries(POWERUPS.weights) as [PowerUpType, number][]).filter(
      ([type]) => type !== 'moka' || this.mokas < POWERUPS.mokaMax,
    );
    let roll = Math.random() * weights.reduce((sum, [, w]) => sum + w, 0);
    return (weights.find(([, w]) => (roll -= w) < 0) ?? weights[0])[0];
  }

  private checkPickup(): void {
    const { scene, player } = this.game;
    const type = this.dropType;
    if (!type || !this.drop?.tryPickUp({ x: player.x, y: player.y + 6 })) return;
    this.drop = undefined;
    sfx.powerUp();
    spray(scene, player.x, player.y - 10, ['fx-spark', 'fx-fire'], { count: 12, speed: 45 });

    if (type === 'moka') {
      this.mokas = Math.min(POWERUPS.mokaMax, this.mokas + 1);
      this.updateMokaHud();
      popText(scene, player.x, player.y - 36, t('power.moka'), '#c9ced6', 20);
    } else {
      this.rapid = type;
      this.rapidUntil = scene.time.now + POWERUPS.rapidMs;
      popText(scene, player.x, player.y - 36, t(`power.${type}`), RAPID_LOOK[type].text, 22);
    }
  }

  /** Time left on the chili / garlic: a small bar over Luigi's head, plus a few sparks. */
  private drawRapidBar(time: number): void {
    const g = this.rapidBar.clear();
    if (!this.rapid || time >= this.rapidUntil) return;
    const { player, scene } = this.game;
    const look = RAPID_LOOK[this.rapid];
    const left = Phaser.Math.Clamp((this.rapidUntil - time) / POWERUPS.rapidMs, 0, 1);
    const x = player.x - 16;
    const y = player.y - 30;
    g.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, 34, 6);
    g.fillStyle(look.color).fillRect(x, y, 32 * left, 4);
    if (time % 100 < 17) {
      spray(scene, player.x, player.y - 18, [look.bit], { count: 1, speed: 20, angle: -Math.PI / 2, spread: 1, duration: 400 });
    }
  }

  private updateMokaHud(): void {
    this.mokaIcons.forEach((icon, i) => icon.setVisible(i < this.mokas));
    this.mokaKey.setVisible(this.mokas > 0).setX(14 + this.mokas * HUD_LAYOUT.iconStep);
  }

  private mokaBlast(x: number, y: number): void {
    const { game } = this;
    const { scene } = game;
    const r = POWERUPS.mokaRadius;
    sfx.mokaBoom();
    scene.cameras.main.shake(300, 0.02);
    game.hitStop(80);

    // Coffee shockwave: a filled ring that expands and fades
    const ring = scene.add.circle(x, y, r, 0x6f4518, 0.45).setStrokeStyle(6, 0x3b2410).setDepth(DEPTH.fx).setScale(0.1);
    scene.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 450, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    spray(scene, x, y, ['fx-coffee', 'fx-coffee', 'fx-steam'], { count: 40, speed: r * 0.9, duration: 600 });

    const inRange = (o: { x: number; y: number }) => Phaser.Math.Distance.Between(x, y, o.x, o.y) <= r;
    for (const e of game.enemies.active()) if (inRange(e)) game.killEnemy(e, 'moka');
    // Insults and boss projectiles are washed away too (the boss itself is not hurt)
    game.enemies.clearBubbles(inRange);
    game.bossFight.clearShots(inRange);
    game.waves.checkCleared();
  }
}
