import Phaser from 'phaser';

type Sprite = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

export interface BossCallbacks {
  onSummon(count: number): void;
  onExposed(): void;
  onHpChanged(hp: number): void;
  onArmorChanged(remaining: number): void;
  onDefeated(x: number, y: number): void;
  /** A fresh set of armour came back (round 2+). */
  onRearm(round: number): void;
  /** The boss opens its mouth to attack: time to shout something. */
  onVolley(mouthX: number, mouthY: number): void;
  /** A slam attack hit the ground at (x, y). */
  onSlam(x: number, y: number, radius: number): void;
}

/**
 * What GameScene needs from a level boss (Lady Bufala in Rome, Il Buffone in Milan):
 * armour pieces to break first, then a weak spot that is open for a while; projectiles.
 */
export interface Boss {
  readonly sprite: Sprite;
  /** Armour pieces (posters, balloons): each pizza hit breaks one. */
  readonly armor: Phaser.Physics.Arcade.Group;
  /** Projectiles that hurt Luigi (flyers, pies). */
  readonly shots: Phaser.Physics.Arcade.Group;
  readonly dead: boolean;
  /** Screen rects of the props, to stay out of them. */
  avoid: () => Phaser.Geom.Rectangle[];
  update(time: number): void;
  breakArmor(piece: Image): void;
  /** A pizza hit the body. Returns true if it damaged the weak spot. */
  hitBody(): boolean;
}
