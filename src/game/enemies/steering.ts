import Phaser from 'phaser';
import type { City } from '../City';
import type { Body } from '../GameContext';
import { stateOf } from './EnemyState';

/** Walk toward (tx, ty), over a bridge if the canal is in the way, sliding around props. */
export function walkToward(e: Body, city: City, tx: number, ty: number, speed: number): void {
  const to = city.route(e.x, e.y, tx, ty);
  const dir = avoidObstacles(e, city.obstacles, new Phaser.Math.Vector2(to.x - e.x, to.y - e.y).normalize());
  e.body.velocity.set(dir.x * speed, dir.y * speed);
}

/**
 * Simple steering: if a prop is right ahead, slide along it (on the side away from its
 * centre) instead of pushing into it.
 */
export function avoidObstacles(e: Body, obstacles: Phaser.Physics.Arcade.StaticGroup, dir: Phaser.Math.Vector2): Phaser.Math.Vector2 {
  const ox = e.body.center.x;
  const oy = e.body.center.y;
  for (const z of obstacles.getChildren() as Phaser.GameObjects.Zone[]) {
    const sb = z.body as Phaser.Physics.Arcade.StaticBody;
    const r = new Phaser.Geom.Rectangle(sb.x, sb.y, sb.width, sb.height);
    Phaser.Geom.Rectangle.Inflate(r, e.body.halfWidth + 6, e.body.halfHeight + 6);
    const ahead = r.contains(ox + dir.x * 18, oy + dir.y * 18) || r.contains(ox + dir.x * 40, oy + dir.y * 40);
    if (!ahead) continue;
    const toCentre = new Phaser.Math.Vector2(sb.center.x - ox, sb.center.y - oy);
    const tangent = new Phaser.Math.Vector2(-dir.y, dir.x);
    const d = tangent.dot(toCentre);
    if (d > 0 || (Math.abs(d) < 1 && stateOf(e).strafe < 0)) tangent.negate();
    return tangent.add(dir.clone().scale(0.15)).normalize();
  }
  return dir;
}
