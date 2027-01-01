import Phaser from 'phaser';
import { sfx } from '../audio';
import { DEPTH, PIZZA, PLAYER, STATIC_BURST, TOUCH } from '../config';
import { popText, spray } from '../fx';
import { animateCharacter, depthByY, flash } from './animation';
import type { Body, GameContext } from './GameContext';
import { recycle, takeFrom } from './pool';

type MoveKeys = Record<
  'up' | 'down' | 'left' | 'right' | 'arrowUp' | 'arrowDown' | 'arrowLeft' | 'arrowRight' | 'fire',
  Phaser.Input.Keyboard.Key
>;

/** Luigi's own hit box (sprite is 32×40): the body, not the hat. */
const BODY_BOX = { w: 20, h: 30, x: 6, y: 8 };

/**
 * Luigi: moves with WASD / arrows or the left thumbstick, aims with the mouse, the right thumbstick
 * (or where he walks, with the arrows), throws pizzas with the left button / Space / right thumb
 * held down, has PLAYER.lives hearts.
 */
export class Player {
  readonly sprite: Body;
  /** Luigi's projectiles (pizzas, or chili / garlic during a power-up). */
  readonly pizzas: Phaser.Physics.Arcade.Group;
  lives = PLAYER.lives;

  private readonly keys: MoveKeys;
  /** The mouse aims while it's being used; the arrow keys switch to aiming where Luigi walks. */
  private aimMode: 'mouse' | 'keys' | 'touch' = 'mouse';
  /** Direction Luigi aims and throws (radians). */
  private aimAngle = Math.PI / 2;
  private invulnerableUntil = 0;
  /** Being knocked back: no steering until then. */
  private knockUntil = 0;
  private lastShot = 0;
  private shotId = 0;
  private lastThrowSfx = 0;
  /** Static scrambles his aim until then (Washington's boss). */
  private scrambledUntil = 0;
  /** Hiding (in a urinal): unseen, untouchable, not moving. */
  private hiding = false;
  /** Where the racists think Luigi is while he's hiding. */
  private decoy?: { x: number; y: number };

  constructor(private readonly game: GameContext) {
    const { scene } = game;
    this.sprite = scene.physics.add.sprite(PLAYER.spawn.x, PLAYER.spawn.y, 'luigi-down-0');
    this.sprite.setCollideWorldBounds(true);
    this.fitBody();
    this.pizzas = scene.physics.add.group({ defaultKey: 'pizza', maxSize: 30 });

    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = kb.addKeys({
      up: K.W,
      down: K.S,
      left: K.A,
      right: K.D,
      arrowUp: K.UP,
      arrowDown: K.DOWN,
      arrowLeft: K.LEFT,
      arrowRight: K.RIGHT,
      fire: K.SPACE,
    }) as MoveKeys;
    kb.addCapture('UP,DOWN,LEFT,RIGHT,SPACE'); // don't scroll the page
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => !p.wasTouch && (this.aimMode = 'mouse'));

    // Props are solid; pizzas splat on them
    scene.physics.add.collider(this.sprite, game.city.obstacles);
    scene.physics.add.collider(this.sprite, game.city.water);
    scene.physics.add.overlap(this.pizzas, game.city.obstacles, (pizza) => {
      const p = pizza as Body;
      if (!p.active) return;
      spray(scene, p.x, p.y, ['fx-tomato', 'fx-cheese'], { count: 4, speed: 20, duration: 300 });
      recycle(p);
    });
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  /** Where Luigi's feet touch the ground. */
  get feet(): { x: number; y: number } {
    return { x: this.sprite.x, y: this.sprite.y + 18 };
  }

  get moving(): boolean {
    return this.sprite.body.velocity.lengthSq() > 1;
  }

  get hidden(): boolean {
    return this.hiding;
  }

  /** Where the racists go after: Luigi, or while he hides, wherever they're searching. */
  get seen(): { x: number; y: number } {
    return this.decoy ?? { x: this.sprite.x, y: this.sprite.y };
  }

  /** Into a hideout: gone from view, no collisions, no hits. The racists search `decoy` instead. */
  hide(ms: number, decoy: { x: number; y: number }): void {
    this.hiding = true;
    this.decoy = decoy;
    this.sprite.setVisible(false).setVelocity(0, 0);
    this.sprite.body.enable = false;
    this.protectFor(ms + 100);
  }

  /** The racists search somewhere else. */
  searchAt(decoy: { x: number; y: number }): void {
    if (this.hiding) this.decoy = decoy;
  }

  /** Out of the hideout, standing at (x, y), blinking safe for a moment. */
  unhide(x: number, y: number): void {
    this.hiding = false;
    this.decoy = undefined;
    this.sprite.body.reset(x, y);
    this.sprite.body.enable = true;
    this.sprite.setVisible(true);
    this.startInvulnerable();
  }

  /** Throw held down (mouse, Space or the right thumb). */
  get firing(): boolean {
    const pointer = this.game.scene.input.activePointer;
    return (pointer.isDown && !pointer.wasTouch && pointer.leftButtonDown()) || this.keys.fire.isDown || this.game.touch.firing;
  }

  get isInvulnerable(): boolean {
    return this.game.scene.time.now < this.invulnerableUntil;
  }

  update(time: number): void {
    if (this.hiding) return;
    this.move(time);
    this.aim();
    this.fire(time);

    const { vehicles } = this.game;
    if (vehicles.riding) {
      animateCharacter(this.sprite, 'luigi', vehicles.facingRight ? 0 : Math.PI, false); // seated, side view
    } else {
      animateCharacter(this.sprite, 'luigi', this.aimAngle, this.moving);
    }
    depthByY(this.sprite);
  }

  // ---------- Moving, aiming, throwing ----------

  private move(time: number): void {
    if (time < this.knockUntil) return; // being knocked back: no steering
    const k = this.keys;
    const arrows = new Phaser.Math.Vector2(
      Number(k.arrowRight.isDown) - Number(k.arrowLeft.isDown),
      Number(k.arrowDown.isDown) - Number(k.arrowUp.isDown),
    );
    if (arrows.lengthSq() > 0) this.aimMode = 'keys';

    const touch = this.game.touch;
    const dir = new Phaser.Math.Vector2(
      Number(k.right.isDown || k.arrowRight.isDown) - Number(k.left.isDown || k.arrowLeft.isDown) + touch.move.x,
      Number(k.down.isDown || k.arrowDown.isDown) - Number(k.up.isDown || k.arrowUp.isDown) + touch.move.y,
    ).normalize(); // diagonal isn't faster
    if (touch.active && (touch.aim !== null || touch.move.lengthSq() > 0)) this.aimMode = 'touch';

    const wind = this.game.wind.speedFactor(dir.x, dir.y); // slower into a gust, faster with it
    const speed = PLAYER.speed * this.game.vehicles.speedMul * wind;
    this.steer(dir.x * speed, dir.y * speed);
    if (wind < 0.9 && time % 100 < 17) {
      // Leaning into the wind: dust kicked back from his feet
      spray(this.game.scene, this.sprite.x, this.sprite.y + 18, ['fx-dust'], { count: 1, speed: 25, angle: dir.angle() + Math.PI, spread: 0.5, duration: 300 });
    }

    // Keyboard aim: face the direction of movement (keep the last facing when standing still).
    // Touch: the right thumb aims; without it, Luigi faces where he walks.
    if (this.aimMode === 'touch' && touch.aim !== null) this.aimAngle = touch.aim;
    else if (this.aimMode !== 'mouse' && dir.lengthSq() > 0) this.aimAngle = dir.angle();
  }

  /**
   * Set Luigi's speed. On wet cobbles (Paris's rain) it follows the keys a little late, so he
   * slides when he changes direction or stops.
   */
  private steer(vx: number, vy: number): void {
    const grip = this.game.rain.grip;
    const v = this.sprite.body.velocity;
    if (!Number.isFinite(grip)) {
      this.sprite.setVelocity(vx, vy);
      return;
    }
    const k = 1 - Math.exp(-grip * (this.game.scene.game.loop.delta / 1000));
    this.sprite.setVelocity(v.x + (vx - v.x) * k, v.y + (vy - v.y) * k);
    if (v.lengthSq() < 4 && vx === 0 && vy === 0) this.sprite.setVelocity(0, 0); // come to rest
  }

  /** Caught in static: his throws veer for `ms`, and he flickers. */
  scramble(ms: number): void {
    const { scene } = this.game;
    const until = scene.time.now + ms;
    if (until <= this.scrambledUntil) return;
    this.scrambledUntil = until;
    const flicker = scene.time.addEvent({
      delay: 70,
      loop: true,
      callback: () => {
        if (scene.time.now >= this.scrambledUntil) {
          flicker.remove();
          this.sprite.clearTint();
          return;
        }
        if (Math.random() < 0.5) this.sprite.setTint(0x9ad0ff);
        else this.sprite.clearTint();
      },
    });
  }

  private aim(): void {
    if (this.aimMode !== 'mouse') return;
    const p = this.game.scene.input.activePointer;
    this.aimAngle = Phaser.Math.Angle.Between(this.sprite.x, this.sprite.y, p.worldX, p.worldY);
  }

  private fire(time: number): void {
    const firing = this.firing;
    const weapon = this.game.powerUps.weapon(time);
    if (firing && time - this.lastShot > weapon.cooldownMs) this.throwPizza(time, weapon.texture);
  }

  private throwPizza(time: number, texture: string): void {
    const { scene } = this.game;
    // Thrown from Luigi's hands, not his feet
    const pizza = takeFrom<Body>(this.pizzas, this.sprite.x, this.sprite.y + 4);
    if (!pizza) return; // pool exhausted

    this.lastShot = time;
    const id = ++this.shotId;
    pizza.setData('shot', id).setTexture(texture).setDepth(DEPTH.fx - 1); // above characters
    // Scrambled by static (Washington's boss): every throw veers a little
    const wobble = time < this.scrambledUntil ? Phaser.Math.DegToRad(Phaser.Math.FloatBetween(-STATIC_BURST.wobbleDeg, STATIC_BURST.wobbleDeg)) : 0;
    scene.physics.velocityFromRotation(this.throwAngle() + wobble, PIZZA.speed, pizza.body.velocity);
    pizza.setAngularVelocity(720); // the spin

    if (time - this.lastThrowSfx > 110) {
      sfx.throw(); // not on every rapid-fire shot
      this.lastThrowSfx = time;
    }
    scene.tweens.add({ targets: this.sprite, scaleX: 1.12, scaleY: 0.9, duration: 50, yoyo: true }); // throw squash

    // Only recycle if this sprite hasn't been reused for a newer shot meanwhile
    scene.time.delayedCall(PIZZA.lifetimeMs, () => {
      if (pizza.getData('shot') === id) recycle(pizza);
    });
  }

  /**
   * Thumbs aim roughly: a touch throw bends toward the target closest to the aim, if one is within
   * TOUCH.aimAssistDeg and in pizza range. Mouse and keyboard throws go exactly where aimed.
   */
  private throwAngle(): number {
    if (this.aimMode !== 'touch' || TOUCH.aimAssistDeg <= 0) return this.aimAngle;
    const { x, y } = this.sprite;
    const range = (PIZZA.speed * PIZZA.lifetimeMs) / 1000;
    const maxOff = Phaser.Math.DegToRad(TOUCH.aimAssistDeg);
    const targets = [...this.game.enemies.active(), ...(this.game.bossFight.boss?.targets() ?? [])];
    let best = this.aimAngle;
    let bestOff = maxOff;
    for (const t of targets) {
      if (Phaser.Math.Distance.Between(x, y, t.x, t.y) > range) continue;
      const angle = Phaser.Math.Angle.Between(x, y, t.x, t.y);
      const off = Math.abs(Phaser.Math.Angle.Wrap(angle - this.aimAngle));
      if (off <= bestOff) {
        best = angle;
        bestOff = off;
      }
    }
    return best;
  }

  // ---------- Getting hurt ----------

  /** Takes a life unless Luigi is invulnerable. Riding, the vehicle takes the hit. Returns true if hit. */
  hurt(from?: { x: number; y: number }): boolean {
    const { game } = this;
    if (game.isOver || this.isInvulnerable) return false;
    if (game.vehicles.riding) {
      game.vehicles.takeHit(from);
      return true;
    }

    this.lives--;
    game.combo.reset(); // getting hurt ends the combo
    game.hud.loseHeart(this.lives);
    game.scene.cameras.main.shake(150, 0.01);
    sfx.hurt();
    flash(game.scene, this.sprite, 0xff3b3b, 100);
    spray(game.scene, this.sprite.x, this.sprite.y, ['fx-cheese', 'fx-dust'], { count: 10, speed: 35 }); // flour puff
    this.knockBack(from);
    game.hitStop(60);

    if (this.lives <= 0) game.endGame(false);
    else this.startInvulnerable();
    return true;
  }

  /** +1 life (up to the maximum). Returns false if already full. */
  heal(): boolean {
    if (this.lives >= PLAYER.lives) return false;
    this.lives++;
    this.game.hud.restoreHeart(this.lives - 1);
    popText(this.game.scene, this.sprite.x, this.sprite.y - 36, '+1 ♥', '#ff4d6d', 22);
    return true;
  }

  /** Shove away from whatever hit him; no steering for a moment. */
  knockBack(from?: { x: number; y: number }): void {
    if (!from) return;
    const away = new Phaser.Math.Vector2(this.sprite.x - from.x, this.sprite.y - from.y).normalize();
    this.sprite.setVelocity(away.x * PLAYER.hurtKnockback, away.y * PLAYER.hurtKnockback);
    this.knockUntil = this.game.scene.time.now + PLAYER.hurtKnockMs;
  }

  /** Short invulnerability after a hit, shown by blinking. */
  startInvulnerable(): void {
    this.invulnerableUntil = this.game.scene.time.now + PLAYER.invulnerableMs;
    this.game.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.2,
      duration: 100,
      yoyo: true,
      repeat: Math.floor(PLAYER.invulnerableMs / 200) - 1,
      onComplete: () => this.sprite.setAlpha(1),
    });
  }

  /** Safe for `ms` (no blinking): e.g. while Nonna runs. */
  protectFor(ms: number): void {
    this.invulnerableUntil = Math.max(this.invulnerableUntil, this.game.scene.time.now + ms);
  }

  /**
   * Hit box: his own on foot or on a scooter. In a car it covers the whole car (lower half),
   * so the car can't poke into props. `car.offsetX` = car centre relative to Luigi.
   */
  fitBody(car?: { width: number; offsetX: number }): void {
    if (car) {
      // The sprite is 32 px wide: centre the box under the car
      this.sprite.body.setSize(car.width, 26).setOffset(16 + car.offsetX - car.width / 2, 12);
    } else {
      this.sprite.body.setSize(BODY_BOX.w, BODY_BOX.h).setOffset(BODY_BOX.x, BODY_BOX.y);
    }
  }

  /** Game lost: Luigi goes grey. */
  dim(): void {
    this.sprite.setTint(0x555555);
  }
}
