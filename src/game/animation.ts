import Phaser from 'phaser';
import type { Facing } from '../art/sprites';

/** Facing from an angle (radians): which sprite row to use, and whether to mirror it. */
export function facingFromAngle(angle: number): { facing: Facing; flip: boolean } {
  const deg = Phaser.Math.RadToDeg(Phaser.Math.Angle.Wrap(angle));
  if (deg > 45 && deg < 135) return { facing: 'down', flip: false };
  if (deg < -45 && deg > -135) return { facing: 'up', flip: false };
  return { facing: 'side', flip: Math.abs(deg) >= 90 };
}

/** Walk animation while moving, idle frame when still. `name` is 'luigi' or an enemy look. */
export function animateCharacter(sprite: Phaser.GameObjects.Sprite, name: string, angle: number, moving: boolean): void {
  const { facing, flip } = facingFromAngle(angle);
  sprite.setFlipX(flip);
  if (moving) {
    sprite.anims.play(`${name}-walk-${facing}`, true);
  } else {
    sprite.anims.stop();
    sprite.setTexture(`${name}-${facing}-0`);
  }
}

/** ¾ view: things lower on screen are drawn in front. */
export function depthByY(obj: Phaser.GameObjects.Components.Depth & { y: number }): void {
  obj.setDepth(obj.y);
}

/** Short solid-colour flash (hit feedback), then back to normal. */
export function flash(scene: Phaser.Scene, sprite: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, color: number, ms: number): void {
  sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
  scene.time.delayedCall(ms, () => sprite.active && sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
}
