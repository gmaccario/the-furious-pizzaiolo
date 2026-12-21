import type Phaser from 'phaser';

/** Any pooled physics object (characters, pizzas, bubbles, boss projectiles). */
type Pooled = Phaser.Types.Physics.Arcade.ImageWithDynamicBody | Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

/**
 * Object pools: Phaser groups keep finished objects around and hand them out again with get(),
 * instead of creating and destroying them all the time.
 */

/** Take an object from the pool and switch it on at (x, y). Null if the pool is exhausted. */
export function takeFrom<T extends Pooled>(group: Phaser.Physics.Arcade.Group, x: number, y: number): T | null {
  const obj = group.get(x, y) as T | null;
  if (!obj) return null;
  obj.setActive(true).setVisible(true);
  obj.body.enable = true;
  obj.body.reset(x, y);
  return obj;
}

/** Give an object back to its pool: hidden, still, no collisions. */
export function recycle(obj: Pooled): void {
  obj.setActive(false).setVisible(false);
  obj.body.stop();
  obj.body.enable = false;
}

/** The objects of a group currently in play. */
export function activeMembers<T extends Phaser.GameObjects.GameObject>(group: Phaser.GameObjects.Group): T[] {
  return group.getMatching('active', true) as T[];
}

/** Recycle every active member (optionally only those matching `filter`). */
export function recycleAll(group: Phaser.GameObjects.Group, filter: (obj: Pooled) => boolean = () => true): void {
  for (const obj of activeMembers<Pooled>(group)) if (filter(obj)) recycle(obj);
}

/** Outside the screen by more than `margin` px. */
export function isOffscreen(obj: { x: number; y: number }, width: number, height: number, margin = 40): boolean {
  return obj.x < -margin || obj.x > width + margin || obj.y < -margin || obj.y > height + margin;
}
