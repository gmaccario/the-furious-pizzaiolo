import Phaser from 'phaser';

export interface GroundItemOptions {
  lifetimeMs: number;
  /** Blinks during its last blinkMs, as a warning. */
  blinkMs: number;
  pickupRange: number;
  /** Called if nobody picked it up in time (after it fades out). */
  onExpire?: () => void;
}

/**
 * An item lying in the square (heart, power-up): Luigi walks over it to take it.
 * It blinks near the end of its life, then shrinks away.
 */
export class GroundItem {
  private taken = false;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly image: Phaser.GameObjects.Image,
    private readonly opts: GroundItemOptions,
  ) {
    scene.time.delayedCall(opts.lifetimeMs - opts.blinkMs, () => {
      if (this.alive) scene.tweens.add({ targets: image, alpha: 0.2, duration: 120, yoyo: true, repeat: -1 });
    });
    scene.time.delayedCall(opts.lifetimeMs, () => {
      if (!this.alive) return;
      this.taken = true;
      scene.tweens.killTweensOf(image);
      scene.tweens.add({ targets: image, scale: 0, alpha: 0, duration: 200, onComplete: () => image.destroy() });
      opts.onExpire?.();
    });
  }

  get alive(): boolean {
    return !this.taken && this.image.active;
  }

  /** True (once) when `point` is close enough: the item is removed. */
  tryPickUp(point: { x: number; y: number }): boolean {
    if (!this.alive) return false;
    if (Phaser.Math.Distance.Between(this.image.x, this.image.y, point.x, point.y) > this.opts.pickupRange) return false;
    this.taken = true;
    this.scene.tweens.killTweensOf(this.image);
    this.image.destroy();
    return true;
  }
}
