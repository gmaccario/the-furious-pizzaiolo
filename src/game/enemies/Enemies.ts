import Phaser from 'phaser';
import { sfx } from '../../audio';
import { DEPTH, ENEMY_HIT, ENEMY_KINDS, GAME_HEIGHT, GAME_WIDTH, HOODIE_SHOUT, LIKE_SWARM, type EnemyKind, type EnemyLook } from '../../config';
import { popText, spray, type Bit } from '../../fx';
import { t } from '../../i18n';
import { animateCharacter, depthByY, flash } from '../animation';
import { STREET_TOP } from '../City';
import type { Body, GameContext, Projectile } from '../GameContext';
import { activeMembers, isOffscreen, recycle, recycleAll, takeFrom } from '../pool';
import { BEHAVIORS, crashIntoProp, dismount, fallIntoCanal, hoversHigh, shieldBlocks } from './behaviors';
import { setState, stateOf } from './EnemyState';

/** Speed range of newly spawned enemies (from the current wave). */
export interface Pace {
  speedMin: number;
  speedMax: number;
}

/** Splat bits for each projectile texture. */
const SPLAT: Record<string, Bit[]> = {
  pizza: ['fx-tomato', 'fx-cheese', 'fx-tomato', 'fx-basil'],
  'pu-chili': ['fx-tomato', 'fx-fire', 'fx-tomato', 'fx-basil'],
  'pu-garlic': ['fx-cheese', 'fx-steam', 'fx-dust', 'fx-cheese'],
};

/**
 * The racists: spawning at the screen edges, their behaviours (see behaviors.ts),
 * the hoodies' insults, being hit by pizzas and poofing into pigeons.
 */
export class Enemies {
  readonly group: Phaser.Physics.Arcade.Group;
  /** Hoodies' speech bubbles (projectiles). */
  readonly bubbles: Phaser.Physics.Arcade.Group;
  private pace: Pace = { speedMin: 60, speedMax: 110 };

  constructor(private readonly game: GameContext) {
    const { scene, player, city } = game;
    this.group = scene.physics.add.group({ defaultKey: 'blackshirt-down-0', maxSize: 60 });
    this.bubbles = scene.physics.add.group({ defaultKey: 'bubble', maxSize: 40 });
    const physics = scene.physics.add;

    physics.overlap(player.pizzas, this.group, (pizza, enemy) => this.onPizzaHit(pizza as Body, enemy as Body));
    physics.overlap(player.sprite, this.group, (_luigi, enemy) => this.onTouchLuigi(enemy as Body));
    // Props are solid, except for drones hovering high over them
    physics.collider(
      this.group,
      city.obstacles,
      (enemy) => crashIntoProp(game, enemy as Body, stateOf(enemy as Body)),
      (enemy) => !hoversHigh(stateOf(enemy as Body)),
    );
    physics.collider(this.group, city.water, (enemy) => fallIntoCanal(game, enemy as Body, stateOf(enemy as Body)));

    // Insults: blocked by props, hurt Luigi, popped by pizzas
    physics.overlap(this.bubbles, city.obstacles, (bubble) => {
      const b = bubble as Projectile;
      if (!b.active) return;
      spray(scene, b.x, b.y, ['fx-paper'], { count: 4, speed: 20 });
      recycle(b);
    });
    physics.overlap(player.sprite, this.bubbles, (_luigi, bubble) => {
      const b = bubble as Projectile;
      if (b.active && player.hurt(b)) recycle(b);
    });
    physics.overlap(player.pizzas, this.bubbles, (pizza, bubble) => {
      const b = bubble as Projectile;
      if (!(pizza as Body).active || !b.active) return;
      recycle(pizza as Body);
      spray(scene, b.x, b.y, ['fx-paper', 'fx-ink'], { count: 6, speed: 25 });
      sfx.pop();
      recycle(b);
    });
  }

  get count(): number {
    return this.group.countActive(true);
  }

  active(): Body[] {
    return activeMembers<Body>(this.group);
  }

  setPace(pace: Pace): void {
    this.pace = pace;
  }

  kindOf(enemy: Body): EnemyKind {
    return stateOf(enemy).kind;
  }

  /**
   * Spawns one enemy just outside a random edge, at one of the level's entrances, or at `at`.
   * Like icons come in a flock: the others of the flock appear next to the first (`flockmate`).
   */
  spawn(kind: EnemyKind, at?: { x: number; y: number }, flockmate = false): void {
    const { x, y, emerge } = at ? { ...at, emerge: !flockmate } : this.entryPoint();
    const enemy = takeFrom<Body>(this.group, x, y);
    if (!enemy) return;
    const now = this.game.scene.time.now;
    const def = ENEMY_KINDS[kind];
    const look = Phaser.Utils.Array.GetRandom([...def.looks]) as EnemyLook;

    setState(enemy, {
      kind,
      look,
      hp: def.hp,
      speed: Phaser.Math.Between(this.pace.speedMin, this.pace.speedMax) * def.speedMul,
      stunUntil: 0,
      mode: 'walk',
      modeUntil: 0,
      nextAction: now + Phaser.Math.Between(800, 2000), // first charge / shout
      nextSpray: now + Phaser.Math.Between(800, 1600),
      strafe: Math.random() < 0.5 ? 1 : -1,
      angle: 0,
    });
    enemy.setTexture(def.behavior === 'rider' ? 'fatbike-0' : `${look}-down-0`).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    enemy.setAlpha(1).setScale(1).setAngle(0);
    enemy.body.setSize(20, 30).setOffset(6, 8);
    if (def.behavior === 'rider') {
      // On the fatbike: side view, heading for the middle of the square
      const s = stateOf(enemy);
      s.mode = 'ride';
      s.angle = Phaser.Math.Angle.Between(x, y, GAME_WIDTH / 2, (STREET_TOP + GAME_HEIGHT) / 2);
      enemy.body.setSize(50, 30).setOffset(11, 28);
    }
    if (kind === 'imp') enemy.setScale(0.75); // the Devil's little helpers
    if (def.behavior === 'swarm') {
      // A flock of likes: each one weaves on its own phase; the rest of the flock comes along
      stateOf(enemy).angle = Math.random() * Math.PI * 2;
      enemy.setScale(LIKE_SWARM.scale);
      if (!flockmate)
        for (let i = 1; i < LIKE_SWARM.groupSize; i++) {
          const a = (i / LIKE_SWARM.groupSize) * Math.PI * 2;
          this.spawn(kind, { x: x + Math.cos(a) * LIKE_SWARM.spreadPx, y: y + Math.sin(a) * LIKE_SWARM.spreadPx }, true);
        }
    }
    if (kind === 'heavy') {
      // Washington's heavies: a 24-px-wide grid drawn ×1.2, with a wider body round the belly
      enemy.setScale(1.2);
      enemy.body.setSize(34, 30).setOffset((enemy.width - 34) / 2, enemy.height - 32);
    }
    if (def.behavior === 'shield') stateOf(enemy).angle = Phaser.Math.Angle.Between(x, y, this.game.player.x, this.game.player.y);
    if (emerge) {
      // Coming out of a door or up the metro stairs: fade in instead of walking through walls
      const scale = enemy.scale;
      enemy.setAlpha(0).setScale(scale * 0.85);
      this.game.scene.tweens.add({ targets: enemy, alpha: 1, scale, duration: 350 });
    }
  }

  /** Mostly a screen edge; sometimes one of the level's entrances, if Luigi isn't standing on it. */
  private entryPoint(): { x: number; y: number; emerge: boolean } {
    const { entrances } = this.game.level;
    if (entrances && Math.random() < entrances.share) {
      const p = Phaser.Utils.Array.GetRandom(entrances.points);
      const { player } = this.game;
      if (Phaser.Math.Distance.Between(p.x, p.y, player.x, player.y) > 80) {
        spray(this.game.scene, p.x, p.y + 10, ['fx-dust'], { count: 4, speed: 15 });
        return { x: p.x + Phaser.Math.Between(-20, 20), y: p.y, emerge: true };
      }
    }
    // A screen edge, but not into the canal
    let edge = randomEdgePoint();
    for (let i = 0; i < 10 && this.game.city.isWater(Phaser.Math.Clamp(edge.x, 0, GAME_WIDTH), edge.y, 40); i++) edge = randomEdgePoint();
    return { ...edge, emerge: edge.y < STREET_TOP }; // top side: out of the building doors
  }

  update(time: number): void {
    const { player } = this.game;
    for (const e of this.active()) {
      const s = stateOf(e);
      if (time >= s.stunUntil) {
        BEHAVIORS[ENEMY_KINDS[s.kind].behavior](this.game, e, s, time);
        // Walking or riding into a gust is slower; on a techno drop they rush. Not while skidding
        // to a stop (that velocity carries over from frame to frame, so it would compound).
        if (s.mode !== 'recover') {
          const v = e.body.velocity;
          v.scale(this.game.wind.speedFactor(v.x, v.y) * this.game.techno.speedFactor * this.game.spotlights.speedFactor(e.x, e.y + 16));
        }
      }
      if (s.mode === 'ride') {
        animateRider(e, s.angle, time);
        continue;
      }
      if (ENEMY_KINDS[s.kind].behavior === 'flyer') {
        animateDrone(e, s.mode === 'dip', time);
        continue;
      }
      const v = e.body.velocity;
      const moving = v.lengthSq() > 1;
      const shielded = ENEMY_KINDS[s.kind].behavior === 'shield'; // faces where his shield points
      const facing = shielded ? s.angle : moving ? v.angle() : Phaser.Math.Angle.Between(e.x, e.y, player.x, player.y);
      animateCharacter(e, s.look, facing, moving);
      depthByY(e);
    }
    this.cullBubbles(time);
  }

  /** A hoodie shouts: a speech bubble flies at Luigi. */
  shoutInsult(e: Body): void {
    const { scene, player } = this.game;
    if (!this.shoutFrom(e.x, e.y - 20, Phaser.Math.Angle.Between(e.x, e.y - 20, player.x, player.y))) return;
    scene.tweens.add({ targets: e, scaleY: 1.12, duration: 80, yoyo: true }); // shouting lean
    sfx.shout();
  }

  /** An insult (speech bubble) flies from (x, y) at `angle`: hoodies, boats, the rally's speakers. */
  shoutFrom(x: number, y: number, angle: number): boolean {
    const { scene } = this.game;
    const b = takeFrom<Projectile>(this.bubbles, x, y);
    if (!b) return false;
    b.setDepth(DEPTH.fx - 2).setScale(0.5).setData('dieAt', scene.time.now + HOODIE_SHOUT.lifetimeMs);
    scene.physics.velocityFromRotation(angle, HOODIE_SHOUT.speed, b.body.velocity);
    scene.tweens.add({ targets: b, scale: 1, duration: 150, ease: 'Back.easeOut' });
    return true;
  }

  /** Insults vanish (all, or only those matching `filter`). */
  clearBubbles(filter?: (b: { x: number; y: number }) => boolean): void {
    recycleAll(this.bubbles, filter);
  }

  /** Everyone freezes in fear for `ms` (Nonna is coming), shaking. */
  freezeAll(ms: number): void {
    const now = this.game.scene.time.now;
    for (const e of this.active()) {
      stateOf(e).stunUntil = now + ms;
      e.body.stop();
      this.game.scene.tweens.add({ targets: e, x: e.x + 2, duration: 40, yoyo: true, repeat: 6 });
    }
  }

  /** Cartoon defeat: the racist poofs into a pigeon that flies away. No points: see GameScene.killEnemy. */
  defeat(enemy: Body): void {
    const { scene } = this.game;
    const { x, y } = enemy;
    recycle(enemy);
    spray(scene, x, y, ['fx-dust'], { count: 6, speed: 22, duration: 350 }); // poof
    const pigeon = scene.add.sprite(x, y, 'pigeon').setDepth(DEPTH.fx).play('pigeon-fly');
    const dir = Phaser.Math.Between(0, 1) ? 1 : -1;
    pigeon.setFlipX(dir < 0);
    scene.tweens.add({
      targets: pigeon,
      x: x + dir * Phaser.Math.Between(80, 160),
      y: y - Phaser.Math.Between(120, 200),
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeOut',
      onComplete: () => pigeon.destroy(),
    });
  }

  /** Everyone left gives up (boss defeated). */
  defeatAll(): void {
    for (const e of this.active()) this.defeat(e);
    this.clearBubbles();
  }

  // ---------- Collisions ----------

  private onPizzaHit(pizza: Body, enemy: Body): void {
    if (!pizza.active || !enemy.active) return;
    const { scene } = this.game;
    const s = stateOf(enemy);
    if (hoversHigh(s)) return; // a drone up high: the pizza flies under it
    if (ENEMY_KINDS[s.kind].behavior === 'shield' && shieldBlocks(s, pizza.body.velocity.x, pizza.body.velocity.y)) {
      // Bounced off the shield
      spray(scene, pizza.x, pizza.y, ['fx-tomato', 'fx-cheese'], { count: 5, speed: 25, duration: 300 });
      recycle(pizza);
      sfx.tink();
      return;
    }
    if (this.game.spotlights.lit(enemy.x, enemy.y + 16)) {
      // On air (Washington's spotlights): the pizza bounces off. Lure him into the shadows
      spray(scene, pizza.x, pizza.y, ['fx-tomato', 'fx-cheese', 'fx-shimmer'], { count: 5, speed: 25, duration: 300 });
      recycle(pizza);
      sfx.tink();
      if (Math.random() < 0.35) popText(scene, enemy.x, enemy.y - 36, t('spotlights.onAir'), '#ff6b6b', 12);
      return;
    }
    const dir = pizza.body.velocity.clone().normalize();
    recycle(pizza);
    // Splat, flung the way the projectile was flying
    spray(scene, enemy.x, enemy.y, SPLAT[pizza.texture.key] ?? SPLAT.pizza, { count: 9, speed: 45, angle: dir.angle(), spread: 1.1 });

    s.hp--;
    if (s.hp > 0 && s.mode === 'ride') {
      // Fatbike thug: knocked off the bike
      flash(scene, enemy, 0xffffff, 90);
      dismount(this.game, enemy, s);
      return;
    }
    if (s.hp > 0) {
      // Survived: flash white, get pushed back, keep coming
      flash(scene, enemy, 0xffffff, 90);
      s.stunUntil = scene.time.now + ENEMY_HIT.stunMs;
      enemy.body.velocity.copy(dir.scale(ENEMY_HIT.knockback));
      sfx.hit();
      return;
    }
    const { x, y } = enemy;
    this.game.killEnemy(enemy, 'pizza');
    if (ENEMY_KINDS[s.kind].hp > 1) this.game.hitStop(40); // tough ones go down with a thump
    if (ENEMY_KINDS[s.kind].behavior === 'swarm') this.popFlock(x, y);
    this.game.waves.checkCleared();
  }

  /** A like popped: the likes right next to it pop too (one pizza, a few likes). */
  private popFlock(x: number, y: number): void {
    for (const other of this.active()) {
      if (ENEMY_KINDS[stateOf(other).kind].behavior !== 'swarm') continue;
      if (Phaser.Math.Distance.Between(x, y, other.x, other.y) < LIKE_SWARM.popRadius) this.game.killEnemy(other, 'pizza');
    }
  }

  /** Touching Luigi hurts him; that racist is gone (no double hits). */
  private onTouchLuigi(enemy: Body): void {
    if (!enemy.active || hoversHigh(stateOf(enemy)) || !this.game.player.hurt(enemy)) return;
    this.defeat(enemy);
    this.game.waves.checkCleared();
  }

  private cullBubbles(time: number): void {
    for (const b of activeMembers<Projectile>(this.bubbles)) {
      if (isOffscreen(b, GAME_WIDTH, GAME_HEIGHT, 30) || time >= (b.getData('dieAt') as number)) recycle(b);
    }
  }
}

/** A point just outside a random edge of the screen (top: at the building doors). */
/** A fatbike thug riding: side view, wheels turning, facing where he's heading. */
function animateRider(e: Body, angle: number, time: number): void {
  if (e.anims.isPlaying) e.anims.stop(); // a pooled sprite may still be walking
  const key = `fatbike-${Math.floor(time / 90) % 2}`;
  if (e.texture.key !== key) e.setTexture(key);
  e.setFlipX(Math.cos(angle) < 0);
  depthByY(e);
}

/** A drone: rotors spinning, hovering high (out of reach) or dipped low (in reach). */
function animateDrone(e: Body, low: boolean, time: number): void {
  if (e.anims.isPlaying) e.anims.stop();
  const key = `drone-${low ? 'low' : 'high'}-${Math.floor(time / 70) % 2}`;
  if (e.texture.key !== key) e.setTexture(key);
  depthByY(e);
}

function randomEdgePoint(): { x: number; y: number } {
  const m = 30;
  switch (Phaser.Math.Between(0, 3)) {
    case 0:
      return { x: Phaser.Math.Between(20, GAME_WIDTH - 20), y: STREET_TOP - 6 };
    case 1:
      return { x: GAME_WIDTH + m, y: Phaser.Math.Between(0, GAME_HEIGHT) };
    case 2:
      return { x: Phaser.Math.Between(0, GAME_WIDTH), y: GAME_HEIGHT + m };
    default:
      return { x: -m, y: Phaser.Math.Between(0, GAME_HEIGHT) };
  }
}
