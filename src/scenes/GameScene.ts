import Phaser from 'phaser';
import {
  BOSS_HP,
  BOSS_MAX_MINIONS,
  COP_CHARGE,
  COP_SPRAY,
  SCOOTER,
  CAR,
  HEART_PICKUP,
  POWERUPS,
  COMBO,
  NONNA,
  type PowerUpType,
  HOODIE_SHOUT,
  BOSS_SCORE,
  ENEMY_KINDS,
  HIT_KNOCKBACK,
  HIT_STUN_MS,
  type EnemyKind,
  type EnemyLook,
  randomKind,
  waveComposition,
  GAME_HEIGHT,
  GAME_WIDTH,
  INVULNERABLE_MS,
  PIZZA_COOLDOWN_MS,
  PIZZA_LIFETIME_MS,
  PIZZA_SPEED,
  PLAYER_LIVES,
  PLAYER_SPEED,
  POSTER_SCORE,
  WAVES_BEFORE_BOSS,
  WAVE_BANNER_MS,
  WAVE_BREAK_MS,
  WAVE_CLEAR_BONUS,
  getWave,
  type WaveSpec,
} from '../config';
import { animateCharacter, ART_SCALE } from '../art/render';
import { FACADE_H } from '../art/piazza';
import { CAR_COLOURS, SCOOTER_COLOURS } from '../art/props';
import { POSTER_COUNT, PosterGolem, disable } from '../entities/PosterGolem';
import { BALLOON_COUNT, Clown } from '../entities/Clown';
import type { Boss, BossCallbacks } from '../entities/Boss';
import { carriedScore, currentLevel, type LevelDef } from '../levels';
import { BossHealthBar } from '../hud/BossHealthBar';
import { t, type TextKey } from '../i18n';
import { music, sfx } from '../audio';
import { type Bit, DEPTH_FX, popText, spray } from '../fx';
import { addText, bindMuteKey, fitText } from '../ui';
import type { GameOverData } from './GameOverScene';


type Keys = Record<
  'up' | 'down' | 'left' | 'right' | 'arrowUp' | 'arrowDown' | 'arrowLeft' | 'arrowRight' | 'fire',
  Phaser.Input.Keyboard.Key
>;
type Body = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

/** Screen y where the facades + sidewalk end: characters walk below this. */
const STREET_TOP = FACADE_H * ART_SCALE;
/** How colourful Rome is at the start (0 = grey, 1 = full colour). */
const START_COLOUR = 0.1;
/** Characters use depth = y (0..540); effects (DEPTH_FX) and HUD sit above. */
export const DEPTH_HUD = 5000;
const HURT_KNOCKBACK = 260;
const HURT_KNOCK_MS = 160;

export class GameScene extends Phaser.Scene {
  private luigi!: Body;
  private pizzas!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  /** Hoodies' speech bubbles (projectiles). */
  private bubbles!: Phaser.Physics.Arcade.Group;
  private keys!: Keys;
  /** Mouse aims while it's being used; arrow keys switch to aiming where Luigi walks. */
  private aimMode: 'mouse' | 'keys' = 'mouse';
  /** Direction Luigi aims and throws (radians). Sprites no longer rotate: they face. */
  private aimAngle = Math.PI / 2;
  private cityColour!: Phaser.GameObjects.Image;
  /** Colour layers of the piazza and its props: all fade in together. */
  private colourLayers: Phaser.GameObjects.Image[] = [];
  /** Ground shadows of the props: [x, y, width]. */
  private propShadows: [number, number, number][] = [];
  /** Screen bounds of the static props (fountain, tables), for the boss. */
  private propBounds: Phaser.Geom.Rectangle[] = [];
  /** Solid footprints of the props: nothing walks or flies through them. */
  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  /** Parked vehicles Luigi can ride (scooters, auto blu). */
  private vehicles: ParkedVehicle[] = [];
  /** The vehicle under Luigi while riding (undefined = on foot). */
  private ride?: Phaser.GameObjects.Image;
  private rideKind: VehicleKind = 'scooter';
  /** Hits the current vehicle can still take. */
  private rideHp = 1;
  private rideSmoking = false;
  private rideRight = true;
  private lastSpaceTap = 0;
  private scooterHint!: Phaser.GameObjects.Text;
  private hearts: Phaser.GameObjects.Image[] = [];
  /** Combo: kills in a row, until when it lasts, current multiplier. */
  private combo = 0;
  private comboUntil = 0;
  private comboMult = 1;
  private comboText!: Phaser.GameObjects.Text;
  private comboBar!: Phaser.GameObjects.Graphics;
  /** Nonna meter (kills) and whether she's running right now. */
  private nonnaCharge = 0;
  private nonnaActive = false;
  private nonnaBar!: Phaser.GameObjects.Graphics;
  private nonnaLabel!: Phaser.GameObjects.Text;
  /** Power-up lying on the ground, if any (data 'type': PowerUpType). */
  private powerDrop?: Phaser.GameObjects.Image;
  /** Mokas carried (E / right-click to use). */
  private mokas = 0;
  private mokaIcons: Phaser.GameObjects.Image[] = [];
  private mokaKeyText!: Phaser.GameObjects.Text;
  /** Chili / garlic rapid fire: what Luigi throws, and until when. */
  private rapidType?: 'chili' | 'garlic';
  private rapidUntil = 0;
  private rapidBar!: Phaser.GameObjects.Graphics;
  private lastThrowSfx = 0;
  /** The heart lying in the square, if any (walk over it: +1 life). */
  private heartPickup?: Phaser.GameObjects.Image;
  private scoreText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private bossBar?: BossHealthBar;
  private boss?: Boss;
  private level!: LevelDef;
  private shadows!: Phaser.GameObjects.Graphics;
  /** The boss's current shouted promise (one at a time). */
  private promiseText?: Phaser.GameObjects.Text;

  // Per-run state, reset in init() so scene.restart() starts clean
  private lastShot = 0;
  private shotId = 0;
  private lives = PLAYER_LIVES;
  private score = 0;
  private wave = 0;
  private waveSpec!: WaveSpec;
  private toSpawn = 0; // enemies of the current wave not spawned yet
  private spawnQueue: EnemyKind[] = []; // exact mix for the current wave
  private invulnerableUntil = 0;
  private knockUntil = 0; // Luigi is being pushed back and can't steer
  private gameOver = false;

  constructor() {
    super('Game');
  }

  init(): void {
    this.lastShot = 0;
    this.shotId = 0;
    this.lives = PLAYER_LIVES;
    this.level = currentLevel();
    this.score = carriedScore(); // Milan starts with the points made in Rome
    this.wave = 0;
    this.toSpawn = 0;
    this.invulnerableUntil = 0;
    this.knockUntil = 0;
    this.gameOver = false;
    this.hearts = [];
    this.aimMode = 'mouse';
    this.aimAngle = Math.PI / 2;
    this.boss = undefined;
    this.bossBar = undefined;
  }

  create(): void {
    this.physics.resume(); // world stays paused across restart after a game over
    // "Colour comes back": grey Rome underneath, colour layer fades in as waves are cleared
    this.add.image(0, 0, `${this.level.piazza}-grey`).setOrigin(0);
    this.cityColour = this.add.image(0, 0, this.level.piazza).setOrigin(0).setAlpha(START_COLOUR);
    this.colourLayers = [this.cityColour];
    this.propShadows = [];
    this.propBounds = [];
    this.obstacles = this.physics.add.staticGroup();
    this.createProps();
    this.physics.world.setBounds(0, STREET_TOP - 30, GAME_WIDTH, GAME_HEIGHT - STREET_TOP + 30);
    // Soft shadows under everyone: grounds the ¾ view (drawn each frame, above the floor)
    this.shadows = this.add.graphics().setDepth(1);

    this.luigi = this.physics.add.sprite(GAME_WIDTH / 2, 455, 'luigi-down-0'); // in front of the fountain
    this.luigi.setCollideWorldBounds(true);
    this.luigi.body.setSize(20, 30).setOffset(6, 8);

    this.pizzas = this.physics.add.group({ defaultKey: 'pizza', maxSize: 30 });
    this.enemies = this.physics.add.group({ defaultKey: 'blackshirt-down-0', maxSize: 60 });
    this.bubbles = this.physics.add.group({ defaultKey: 'bubble', maxSize: 40 });

    this.physics.add.overlap(this.pizzas, this.enemies, (pizza, enemy) =>
      this.onPizzaHit(pizza as Body, enemy as Body),
    );
    this.physics.add.overlap(this.luigi, this.enemies, (_luigi, enemy) =>
      this.onLuigiHit(enemy as Body),
    );
    // Props are solid: they block characters, pizzas and insults
    this.physics.add.collider(this.luigi, this.obstacles);
    this.physics.add.collider(this.enemies, this.obstacles, (enemy) => this.onEnemyBump(enemy as Body));
    this.physics.add.overlap(this.pizzas, this.obstacles, (pizza) => {
      const p = pizza as Body;
      if (!p.active) return;
      spray(this, p.x, p.y, ['fx-tomato', 'fx-cheese'], { count: 4, speed: 20, duration: 300 });
      this.disable(p);
    });
    this.physics.add.overlap(this.bubbles, this.obstacles, (bubble) => {
      const b = bubble as Image;
      if (!b.active) return;
      spray(this, b.x, b.y, ['fx-paper'], { count: 4, speed: 20 });
      disable(b);
    });
    this.physics.add.overlap(this.luigi, this.bubbles, (_luigi, bubble) => {
      const b = bubble as Image;
      if (b.active && this.hurtLuigi(b)) disable(b);
    });
    this.physics.add.overlap(this.pizzas, this.bubbles, (pizza, bubble) => {
      const b = bubble as Image;
      if (!(pizza as Body).active || !b.active) return;
      this.disable(pizza as Body);
      spray(this, b.x, b.y, ['fx-paper', 'fx-ink'], { count: 6, speed: 25 });
      sfx.pop();
      disable(b); // pizzas pop insults
    });

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      arrowUp: Phaser.Input.Keyboard.KeyCodes.UP,
      arrowDown: Phaser.Input.Keyboard.KeyCodes.DOWN,
      arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
      arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      fire: Phaser.Input.Keyboard.KeyCodes.SPACE,
    }) as Keys;
    // Stop the page from scrolling on arrows / space
    kb.addCapture('UP,DOWN,LEFT,RIGHT,SPACE');
    kb.on('keydown-SPACE', (e: KeyboardEvent) => !e.repeat && this.onSpaceTap());
    kb.on('keydown-E', (e: KeyboardEvent) => !e.repeat && this.useMoka());
    kb.on('keydown-Q', (e: KeyboardEvent) => !e.repeat && this.callNonna());
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => p.rightButtonDown() && this.useMoka());
    this.input.on('pointermove', () => (this.aimMode = 'mouse'));
    kb.on('keydown-ESC', () => this.pauseGame());
    kb.on('keydown-P', () => this.pauseGame());
    bindMuteKey(this);
    music.play('level');

    this.createHud();
    this.heartPickup = undefined;
    this.scheduleHeart();
    this.powerDrop = undefined;
    this.rapidType = undefined;
    this.rapidUntil = 0;
    this.rapidBar = this.add.graphics().setDepth(DEPTH_FX + 5);
    this.scooterHint = addText(this, 0, 0, t('scooter.hint'), 13, '#8fd3c1')
      .setOrigin(0.5)
      .setDepth(DEPTH_HUD - 2)
      .setVisible(false);

    // Dev shortcut: open the game with ?boss in the URL to skip straight to the boss
    if (new URLSearchParams(location.search).has('boss')) {
      this.wave = WAVES_BEFORE_BOSS;
      const a = START_COLOUR + (1 - START_COLOUR) * (this.wave / (WAVES_BEFORE_BOSS + 1));
      for (const layer of this.colourLayers) layer.setAlpha(a);
      this.startBoss();
    } else {
      this.startWave(1);
    }
  }

  update(time: number): void {
    if (this.gameOver) return;

    this.move(time);
    this.aim();

    const pointer = this.input.activePointer;
    const firing = (pointer.isDown && pointer.leftButtonDown()) || this.keys.fire.isDown;
    if (this.rapidType && time >= this.rapidUntil) this.rapidType = undefined;
    const cooldown = this.rapidType ? POWERUPS.rapidCooldownMs : PIZZA_COOLDOWN_MS;
    if (firing && time - this.lastShot > cooldown) {
      this.throwPizza(time);
    }

    // Each enemy type has its own behaviour (see ENEMY_KINDS in config)
    for (const e of this.enemies.getMatching('active', true) as Body[]) {
      // Briefly knocked back after a non-lethal hit: no steering
      if (time >= (e.getData('stunUntil') as number)) {
        const behavior = ENEMY_KINDS[e.getData('kind') as EnemyKind].behavior;
        if (behavior === 'charger') this.updateCharger(e, time);
        else if (behavior === 'shouter') this.updateShouter(e, time);
        else this.walkToward(e, this.luigi.x, this.luigi.y, e.getData('speed') as number);
      }
      const v = e.body.velocity;
      const moving = v.lengthSq() > 1;
      const facing = moving ? v.angle() : Phaser.Math.Angle.Between(e.x, e.y, this.luigi.x, this.luigi.y);
      animateCharacter(e, e.getData('look') as EnemyLook, facing, moving);
      depthByY(e);
    }
    this.cullBubbles();

    if (this.ride) {
      animateCharacter(this.luigi, 'luigi', this.rideRight ? 0 : Math.PI, false); // seated, side view
    } else {
      animateCharacter(this.luigi, 'luigi', this.aimAngle, this.luigi.body.velocity.lengthSq() > 0);
    }
    depthByY(this.luigi);
    this.updateVehicles(time);
    this.checkHeartPickup();
    this.checkPowerPickup();
    this.drawRapidBar(time);
    this.updateCombo(time);
    this.drawNonnaBar(time);

    this.boss?.update(time);
    this.drawShadows();
  }

  private pauseGame(): void {
    if (this.gameOver) return;
    this.scene.launch('Pause');
    this.scene.pause();
  }

  /**
   * Fountain, vehicles and café tables. Solid (see `obstacles`);
   * each is a grey image + a colour image that fades in with the city.
   * Depth = their base y, so characters walk in front of / behind them.
   */
  private createProps(): void {
    /** Solid base of a prop: centred at (x, y - h/2 - lift), w × h px. */
    const solid = (x: number, y: number, w: number, h: number, lift = 0) => {
      const z = this.add.zone(x, y - h / 2 - lift, w, h);
      this.physics.add.existing(z, true);
      this.obstacles.add(z);
    };
    const place = (key: string, x: number, y: number, shadowW: number, flip = false) => {
      const grey = this.add.image(x, y, `${key}-grey`).setOrigin(0.5, 1).setDepth(y).setFlipX(flip);
      const colour = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y + 0.1).setFlipX(flip);
      colour.setAlpha(this.cityColour.alpha);
      this.colourLayers.push(colour);
      this.propShadows.push([x, y - 2, shadowW]);
      this.propBounds.push(grey.getBounds());
      return [grey, colour];
    };

    const fx = GAME_WIDTH / 2;
    const fy = 370;
    if (this.level.id === 'milan') {
      // Vittorio Emanuele II on horseback in the middle of the square (MILANO inlay below it)
      place('monument', fx, fy, 100);
      solid(fx, fy, 96, 22, 2); // steps
      solid(fx, fy, 64, 50, 2); // pedestal
    } else {
      this.createFountain(place, solid, fx, fy);
    }

    if (this.level.id === 'milan') {
      // Big flower pots around the monument (clear of the vehicle parking spots)
      const pots: [number, number, number][] = [
        [300, 250, 0], [660, 250, 2], [190, 420, 1], [700, 430, 0], [900, 228, 1], [560, 515, 2],
      ];
      for (const [x, y, v] of pots) {
        place(`pot-${v}`, x, y, 36);
        solid(x, y, 30, 14);
      }
    } else {
      // Café tables along the sidewalk
      for (const [x, y] of [[110, 222], [190, 236], [830, 226]]) {
        place('cafe-table', x, y, 34);
        solid(x, y, 36, 14);
      }
    }
    this.vehicles = [];
    this.ride = undefined;
    this.parkVehicle('scooter', 'scooter-mint', 60, 430, false);
    this.scheduleVehicle('car'); // the auto blu shows up later, not at the start
  }

  /** Rome: Trevi-style fountain in the middle of the square (SPQR inlay just below it). */
  private createFountain(
    place: (key: string, x: number, y: number, shadowW: number) => Phaser.GameObjects.Image[],
    solid: (x: number, y: number, w: number, h: number, lift?: number) => void,
    fx: number,
    fy: number,
  ): void {
    const fountain = place('fountain-0', fx, fy, 136);
    solid(fx, fy, 132, 30, 2); // the basin
    solid(fx, fy, 100, 56, 2); // rocks + façade base
    let frame = 0;
    this.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        frame ^= 1;
        fountain[0].setTexture(`fountain-${frame}-grey`);
        fountain[1].setTexture(`fountain-${frame}`);
      },
    });
  }

  // ---------- Heart pickup ----------

  /** Now and then a heart appears, but only while Luigi is missing a life. */
  private scheduleHeart(): void {
    const [min, max] = HEART_PICKUP.everyMs;
    this.time.delayedCall(Phaser.Math.Between(min, max), () => {
      if (this.gameOver) return;
      if (!this.heartPickup && this.lives < PLAYER_LIVES) this.spawnHeart();
      this.scheduleHeart();
    });
  }

  private spawnHeart(): void {
    // A free spot: on the street, not in a prop or vehicle, not right under Luigi
    const blocked = [
      ...this.propBounds,
      ...this.vehicles.map((v) => v.grey.getBounds()),
    ].map((r) => Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(r), 20, 20));
    let spot: [number, number] | undefined;
    for (let i = 0; i < 40 && !spot; i++) {
      const x = Phaser.Math.Between(60, GAME_WIDTH - 60);
      const y = Phaser.Math.Between(STREET_TOP + 50, GAME_HEIGHT - 40);
      const near = Phaser.Math.Distance.Between(x, y, this.luigi.x, this.luigi.y);
      if (near > 130 && near < 520 && !blocked.some((r) => r.contains(x, y))) spot = [x, y];
    }
    if (!spot) return;
    const [x, y] = spot;
    const h = this.add.image(x, y, 'heart').setDepth(y).setScale(0);
    this.heartPickup = h;
    this.tweens.add({ targets: h, scale: 1.5, duration: 300, ease: 'Back.easeOut' });
    this.tweens.add({ targets: h, y: y - 6, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    spray(this, x, y, ['fx-spark'], { count: 8, speed: 30 });
    sfx.heartAppear();
    const sparkle = this.time.addEvent({
      delay: 500,
      loop: true,
      callback: () => h.active && spray(this, h.x, h.y, ['fx-spark'], { count: 1, speed: 15, duration: 400 }),
    });
    h.once('destroy', () => sparkle.remove());

    // Blink at the end, then vanish if nobody took it
    this.time.delayedCall(HEART_PICKUP.lifetimeMs - HEART_PICKUP.blinkMs, () => {
      if (this.heartPickup !== h) return;
      this.tweens.add({ targets: h, alpha: 0.2, duration: 120, yoyo: true, repeat: -1 });
    });
    this.time.delayedCall(HEART_PICKUP.lifetimeMs, () => {
      if (this.heartPickup !== h) return;
      this.heartPickup = undefined;
      this.tweens.killTweensOf(h);
      this.tweens.add({ targets: h, scale: 0, alpha: 0, duration: 200, onComplete: () => h.destroy() });
    });
  }

  private checkHeartPickup(): void {
    const h = this.heartPickup;
    if (!h) return;
    if (Phaser.Math.Distance.Between(h.x, h.y, this.luigi.x, this.luigi.y + 6) > HEART_PICKUP.pickupRange) return;
    this.heartPickup = undefined;
    this.tweens.killTweensOf(h);
    h.destroy();
    if (this.lives >= PLAYER_LIVES) return;

    this.lives++;
    sfx.heartPickup();
    spray(this, this.luigi.x, this.luigi.y - 10, ['fx-spark'], { count: 14, speed: 50, duration: 500 });
    popText(this, this.luigi.x, this.luigi.y - 36, '+1 ♥', '#ff4d6d', 22);
    // Bring the HUD heart back
    const hud = this.hearts[this.lives - 1];
    if (hud) {
      this.tweens.killTweensOf(hud);
      hud.setVisible(true).setAlpha(1).setPosition(20 + (this.lives - 1) * 24, 44).setScale(0);
      this.tweens.add({ targets: hud, scale: 1, duration: 300, ease: 'Back.easeOut' });
    }
  }

  // ---------- Vehicles: scooters and the "auto blu" ----------

  /** A parked, solid vehicle (grey + colour layers like the other props). */
  private parkVehicle(kind: VehicleKind, key: string, x: number, y: number, flip: boolean): ParkedVehicle {
    const spec = VEHICLES[kind];
    const grey = this.add.image(x, y, `${key}-grey`).setOrigin(0.5, 1).setDepth(y).setFlipX(flip);
    const colour = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y + 0.1).setFlipX(flip);
    colour.setAlpha(this.cityColour.alpha);
    this.colourLayers.push(colour);
    const shadow: [number, number, number] = [x, y - 2, spec.solidW];
    this.propShadows.push(shadow);
    const zone = this.add.zone(x, y - spec.solidH / 2, spec.solidW, spec.solidH);
    this.physics.add.existing(zone, true);
    this.obstacles.add(zone);
    const v: ParkedVehicle = { kind, key, x, y, grey, colour, zone, shadow };
    this.vehicles.push(v);
    return v;
  }

  private removeParked(v: ParkedVehicle): void {
    v.grey.destroy();
    v.colour.destroy();
    this.colourLayers = this.colourLayers.filter((l) => l !== v.colour);
    this.propShadows = this.propShadows.filter((sh) => sh !== v.shadow);
    this.obstacles.remove(v.zone, true, true);
    this.vehicles = this.vehicles.filter((x) => x !== v);
  }

  /** Parked vehicle close enough to get on, if any. */
  private nearbyVehicle(): ParkedVehicle | undefined {
    const fx = this.luigi.x;
    const fy = this.luigi.y + 18; // Luigi's feet
    const dist = (v: ParkedVehicle) => Phaser.Math.Distance.Between(fx, fy, v.x, v.y - 7);
    return this.vehicles
      .filter((v) => dist(v) < VEHICLES[v.kind].config.mountRange)
      .sort((a, b) => dist(a) - dist(b))[0];
  }

  /** Space pressed: two quick taps next to a vehicle = get on. */
  private onSpaceTap(): void {
    const now = this.time.now;
    const quick = now - this.lastSpaceTap < SCOOTER.doubleTapMs;
    this.lastSpaceTap = now;
    if (!quick || this.ride || this.gameOver) return;
    const v = this.nearbyVehicle();
    if (v) this.mount(v);
  }

  private mount(v: ParkedVehicle): void {
    this.removeParked(v);
    const spec = VEHICLES[v.kind];
    this.ride = this.add.image(this.luigi.x, this.luigi.y, spec.rideKey(v.key)).setOrigin(0.5, 1);
    this.rideKind = v.kind;
    this.rideHp = spec.config.hp;
    this.rideSmoking = false;
    this.lastSpaceTap = 0;
    this.fitLuigiBody();
    if (v.kind === 'car') sfx.carHorn();
    else sfx.horn();
    popText(this, this.luigi.x, this.luigi.y - 40, 'VROOM!', v.kind === 'car' ? '#4cc9ff' : '#8fd3c1', 22);
    spray(this, this.luigi.x, this.luigi.y + 18, ['fx-dust'], { count: 6, speed: 30 });
    this.scheduleVehicle(v.kind);
  }

  /**
   * Hit while riding: the vehicle takes the blow instead of Luigi. The scooter breaks at once;
   * the auto blu gets dented and smokes first, and breaks on the second hit.
   */
  private hitVehicle(from?: { x: number; y: number }): void {
    const r = this.ride;
    if (!r) return;
    if (from) {
      const away = new Phaser.Math.Vector2(this.luigi.x - from.x, this.luigi.y - from.y).normalize();
      this.luigi.setVelocity(away.x * HURT_KNOCKBACK, away.y * HURT_KNOCKBACK);
      this.knockUntil = this.time.now + HURT_KNOCK_MS;
    }
    this.hitStop(60);
    this.startInvulnerable();

    this.rideHp--;
    if (this.rideHp > 0) {
      // Dented: flash, sparks, and it starts smoking
      sfx.hit();
      sfx.tink();
      this.cameras.main.shake(120, 0.008);
      r.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(90, () => r.active && r.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
      spray(this, r.x, r.y - 14, ['fx-spark', 'fx-dust'], { count: 10, speed: 50, duration: 400 });
      this.rideSmoking = true;
      return;
    }

    this.ride = undefined;
    this.fitLuigiBody();
    sfx.crash();
    this.cameras.main.shake(180, 0.012);
    spray(this, r.x, r.y - 12, ['fx-spark', 'fx-dust', 'fx-ink'], { count: 18, speed: 70, duration: 600, spin: true });
    r.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.tweens.add({ targets: r, alpha: 0, scaleY: 0.3, y: r.y + 6, duration: 300, onComplete: () => r.destroy() });
  }

  /**
   * Luigi's hitbox: his own on foot or on a scooter; in the auto blu it covers the whole car
   * (lower half), so the car can't poke into props.
   */
  private fitLuigiBody(): void {
    const body = this.luigi.body;
    if (this.ride && this.rideKind === 'car') {
      const dir = this.rideRight ? 1 : -1;
      const w = VEHICLES.car.solidW;
      // Sprite is 32 px wide: centre the box under the car (car centre = Luigi + seatX)
      body.setSize(w, 26).setOffset(16 + VEHICLES.car.seatX * dir - w / 2, 12);
    } else {
      body.setSize(20, 30).setOffset(6, 8);
    }
  }

  /** A new vehicle of this kind shows up later in a free spot (up to its maxParked). */
  private scheduleVehicle(kind: VehicleKind): void {
    const { config } = VEHICLES[kind];
    const [min, max] = config.respawnMs;
    this.time.delayedCall(Phaser.Math.Between(min, max), () => {
      if (this.gameOver) return;
      const parked = this.vehicles.filter((v) => v.kind === kind);
      if (parked.length >= config.maxParked) return this.scheduleVehicle(kind);
      const w = VEHICLES[kind].solidW;
      const free = config.spots.filter(
        ([x, y]) =>
          Phaser.Math.Distance.Between(x, y, this.luigi.x, this.luigi.y + 18) > 110 &&
          this.vehicles.every((v) => Math.abs(x - v.x) > (w + VEHICLES[v.kind].solidW) / 2 + 10 || Math.abs(y - v.y) > 45),
      );
      if (free.length === 0) return this.scheduleVehicle(kind);
      const [x, y] = Phaser.Utils.Array.GetRandom(free);
      // A random colour, different from the parked ones if possible
      const keys = VEHICLES[kind].keys();
      const fresh = keys.filter((k) => !this.vehicles.some((v) => v.key === k));
      const key = Phaser.Utils.Array.GetRandom(fresh.length ? fresh : keys);
      const v = this.parkVehicle(kind, key, x, y, Math.random() < 0.5);
      for (const img of [v.grey, v.colour]) {
        img.setScale(0);
        this.tweens.add({ targets: img, scale: 1, duration: 300, ease: 'Back.easeOut' });
      }
      spray(this, x, y - 10, ['fx-dust', 'fx-spark'], { count: 8, speed: 30 });
      if (kind === 'car') sfx.carHorn();
      else sfx.horn();
    });
  }

  /** Each frame: the vehicle follows Luigi; "2× SPACE" hint next to a parked one. */
  private updateVehicles(time: number): void {
    const near = !this.ride ? this.nearbyVehicle() : undefined;
    this.scooterHint.setVisible(!!near);
    if (near) this.scooterHint.setPosition(near.x, near.y - (near.kind === 'car' ? 52 : 44));

    const r = this.ride;
    if (!r) return;
    const spec = VEHICLES[this.rideKind];
    const vx = this.luigi.body.velocity.x;
    if (Math.abs(vx) > 1) this.rideRight = vx > 0;
    const moving = this.luigi.body.velocity.lengthSq() > 1;
    const bob = moving ? Math.round(Math.sin(time / 45)) : 0;
    const dir = this.rideRight ? 1 : -1;
    r.setPosition(this.luigi.x + spec.seatX * dir, this.luigi.y + spec.seatY + bob);
    r.setFlipX(!this.rideRight);
    r.setDepth(this.luigi.depth + 0.5); // in front of Luigi: he sits in it
    if (this.rideKind === 'car') this.fitLuigiBody();
    const back = r.x - dir * (r.displayWidth / 2 - 2);
    if (moving && time % 90 < 17) {
      spray(this, back, r.y - 6, ['fx-dust'], { count: 1, speed: 12, duration: 300 });
    }
    if (this.rideSmoking && time % 120 < 17) {
      const front = r.x + dir * (r.displayWidth / 2 - 14);
      spray(this, front, r.y - 24, ['fx-dust', 'fx-ink'], { count: 1, speed: 15, angle: -Math.PI / 2, spread: 0.6, duration: 600 });
    }
  }

  private drawShadows(): void {
    const g = this.shadows.clear();
    g.fillStyle(0x000000, 0.2);
    for (const [x, y, w] of this.propShadows) g.fillEllipse(x, y, w, w * 0.22);
    const hp = this.heartPickup;
    if (hp?.active) g.fillEllipse(hp.x, hp.y + 16, 16, 4);
    g.fillStyle(0x000000, 0.25);
    g.fillEllipse(this.luigi.x, this.luigi.y + 19, 22, 7);
    for (const e of this.enemies.getMatching('active', true) as Body[]) {
      g.fillEllipse(e.x, e.y + 19, 22, 7);
    }
    const b = this.boss;
    if (b && !b.dead && b.sprite.active) {
      // The head floats: its shadow lies on the ground well below it, and is fainter
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(b.sprite.x, Math.min(b.sprite.y + 170, 520), 110, 22);
    }
  }

  /** Freeze the action for a few ms: makes big hits feel heavy. */
  private hitStop(ms: number): void {
    if (this.gameOver) return;
    this.physics.pause();
    this.time.delayedCall(ms, () => !this.gameOver && this.physics.resume());
  }

  // ---------- HUD ----------

  private createHud(): void {
    addText(this, 12, 10, `${t('game.title')} — ${t(this.level.nameKey)}`).setDepth(DEPTH_HUD);
    this.waveText = addText(this, GAME_WIDTH / 2, 10, '').setOrigin(0.5, 0).setDepth(DEPTH_HUD);
    this.scoreText = addText(this, GAME_WIDTH - 12, 10, '').setOrigin(1, 0).setDepth(DEPTH_HUD);
    this.updateScore();

    for (let i = 0; i < PLAYER_LIVES; i++) {
      this.hearts.push(this.add.image(20 + i * 24, 44, 'heart').setDepth(DEPTH_HUD));
    }
    // Mokas carried, under the hearts
    this.mokas = 0;
    this.mokaIcons = [];
    for (let i = 0; i < POWERUPS.mokaMax; i++) {
      this.mokaIcons.push(this.add.image(20 + i * 24, 74, 'pu-moka').setDepth(DEPTH_HUD).setScale(0.8).setVisible(false));
    }
    this.mokaKeyText = addText(this, 14, 68, 'E', 14, '#c9ced6').setDepth(DEPTH_HUD).setVisible(false);

    // Nonna meter (under the mokas) and combo counter (under the score)
    this.nonnaCharge = 0;
    this.nonnaActive = false;
    this.nonnaLabel = addText(this, 12, 90, t('hud.nonna'), 14, '#dddddd').setDepth(DEPTH_HUD);
    this.nonnaBar = this.add.graphics().setDepth(DEPTH_HUD);
    this.combo = 0;
    this.comboMult = 1;
    this.comboText = addText(this, GAME_WIDTH - 12, 34, '', 24, '#ffd166').setOrigin(1, 0).setDepth(DEPTH_HUD).setVisible(false);
    this.comboBar = this.add.graphics().setDepth(DEPTH_HUD);

    addText(this, 12, GAME_HEIGHT - 28, t('hud.controls'), 14).setDepth(DEPTH_HUD);
  }

  private updateScore(): void {
    this.scoreText.setText(`${t('hud.score')}: ${this.score}`);
  }

  /** Big centered text that pops in, holds, and fades out. */
  private banner(text: string, durationMs: number, color = '#ffffff'): void {
    const b = fitText(addText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, text, 40, color), GAME_WIDTH - 60)
      .setOrigin(0.5)
      .setDepth(DEPTH_HUD + 1)
      .setScale(0.5)
      .setAlpha(0);
    this.tweens.chain({
      targets: b,
      tweens: [
        { scale: 1, alpha: 1, duration: 200, ease: 'Back.easeOut' },
        { alpha: 0, duration: 300, delay: Math.max(0, durationMs - 500) },
      ],
      onComplete: () => b.destroy(),
    });
  }

  // ---------- Player ----------

  private move(time: number): void {
    if (time < this.knockUntil) return; // being knocked back: no steering
    const k = this.keys;
    const arrows = new Phaser.Math.Vector2(
      Number(k.arrowRight.isDown) - Number(k.arrowLeft.isDown),
      Number(k.arrowDown.isDown) - Number(k.arrowUp.isDown),
    );
    if (arrows.lengthSq() > 0) this.aimMode = 'keys';

    const dir = new Phaser.Math.Vector2(
      Number(k.right.isDown || k.arrowRight.isDown) - Number(k.left.isDown || k.arrowLeft.isDown),
      Number(k.down.isDown || k.arrowDown.isDown) - Number(k.up.isDown || k.arrowUp.isDown),
    ).normalize(); // diagonal isn't faster

    const speed = this.ride ? PLAYER_SPEED * VEHICLES[this.rideKind].config.speedMul : PLAYER_SPEED;
    this.luigi.setVelocity(dir.x * speed, dir.y * speed);

    // Keyboard aim: face the direction of movement (keep last facing when standing still)
    if (this.aimMode === 'keys' && dir.lengthSq() > 0) this.aimAngle = dir.angle();
  }

  private aim(): void {
    if (this.aimMode !== 'mouse') return;
    const p = this.input.activePointer;
    this.aimAngle = Phaser.Math.Angle.Between(this.luigi.x, this.luigi.y, p.worldX, p.worldY);
  }

  private throwPizza(time: number): void {
    // Thrown from Luigi's hands, not his feet
    const hx = this.luigi.x;
    const hy = this.luigi.y + 4;
    const pizza = this.pizzas.get(hx, hy) as Body | null;
    if (!pizza) return; // pool exhausted

    this.lastShot = time;
    const id = ++this.shotId;
    pizza.setData('shot', id).setActive(true).setVisible(true);
    pizza.body.enable = true;
    pizza.body.reset(hx, hy);
    pizza.setDepth(DEPTH_FX - 1); // above characters
    pizza.setTexture(this.rapidType ? `pu-${this.rapidType}` : 'pizza'); // chili / garlic power-up

    this.physics.velocityFromRotation(this.aimAngle, PIZZA_SPEED, pizza.body.velocity);
    pizza.setAngularVelocity(720); // the spin

    if (time - this.lastThrowSfx > 110) {
      sfx.throw(); // not on every rapid-fire shot
      this.lastThrowSfx = time;
    }
    // Little throw squash
    this.tweens.add({ targets: this.luigi, scaleX: 1.12, scaleY: 0.9, duration: 50, yoyo: true });

    // Only recycle if this sprite hasn't been reused for a newer shot meanwhile
    this.time.delayedCall(PIZZA_LIFETIME_MS, () => {
      if (pizza.getData('shot') === id) this.disable(pizza);
    });
  }

  // ---------- Enemies ----------

  // ---------- Waves ----------

  private startWave(n: number): void {
    this.wave = n;
    this.waveSpec = getWave(n);
    this.toSpawn = this.waveSpec.count;
    this.spawnQueue = waveComposition(this.waveSpec.count);
    this.waveText.setText(t('hud.wave', { n }));
    this.banner(t('hud.wave', { n }), WAVE_BANNER_MS, '#ffd166');
    sfx.waveStart();

    this.time.delayedCall(WAVE_BANNER_MS, () => {
      this.time.addEvent({
        delay: this.waveSpec.spawnMs,
        repeat: this.waveSpec.count - 1,
        startAt: this.waveSpec.spawnMs, // first enemy right away
        callback: () => {
          if (this.gameOver) return;
          this.spawnEnemy(this.spawnQueue.pop());
          this.toSpawn--;
        },
      });
    });
  }

  /** Call after any enemy is removed. Wave ends when all spawned and none left. */
  private checkWaveCleared(): void {
    if (this.gameOver || this.boss || this.toSpawn > 0) return;
    if (this.enemies.countActive(true) > 0) return;

    this.toSpawn = -1; // guard: don't clear the same wave twice
    const bonus = WAVE_CLEAR_BONUS * this.wave;
    this.setCityColour(this.wave / (WAVES_BEFORE_BOSS + 1));
    this.score += bonus;
    this.updateScore();
    this.banner(t('wave.cleared', { bonus }), WAVE_BREAK_MS - 200, '#80ed99');
    sfx.waveClear();

    const next = () => (this.wave >= WAVES_BEFORE_BOSS ? this.startBoss() : this.startWave(this.wave + 1));
    this.time.delayedCall(WAVE_BREAK_MS, () => !this.gameOver && next());
  }

  // ---------- Enemy behaviours ----------

  private walkToward(e: Body, tx: number, ty: number, speed: number): void {
    const dir = this.avoidObstacles(e, new Phaser.Math.Vector2(tx - e.x, ty - e.y).normalize());
    e.body.velocity.set(dir.x * speed, dir.y * speed);
  }

  /**
   * Simple steering: if a prop is right ahead, slide along it (on the side away from its
   * centre) instead of pushing into it.
   */
  private avoidObstacles(e: Body, dir: Phaser.Math.Vector2): Phaser.Math.Vector2 {
    const ox = e.body.center.x;
    const oy = e.body.center.y;
    for (const z of this.obstacles.getChildren() as Phaser.GameObjects.Zone[]) {
      const sb = z.body as Phaser.Physics.Arcade.StaticBody;
      const r = new Phaser.Geom.Rectangle(sb.x, sb.y, sb.width, sb.height);
      Phaser.Geom.Rectangle.Inflate(r, e.body.halfWidth + 6, e.body.halfHeight + 6);
      const ahead = r.contains(ox + dir.x * 18, oy + dir.y * 18) || r.contains(ox + dir.x * 40, oy + dir.y * 40);
      if (!ahead) continue;
      const toCentre = new Phaser.Math.Vector2(sb.center.x - ox, sb.center.y - oy);
      const tangent = new Phaser.Math.Vector2(-dir.y, dir.x);
      const d = tangent.dot(toCentre);
      if (d > 0 || (Math.abs(d) < 1 && (e.getData('strafe') as number) < 0)) tangent.negate();
      return tangent.add(dir.clone().scale(0.15)).normalize();
    }
    return dir;
  }

  /** An enemy ran into a prop: a charging cop crashes and is dazed. */
  private onEnemyBump(e: Body): void {
    if (e.getData('state') !== 'charge') return;
    e.setData({ state: 'recover', stateUntil: this.time.now + COP_CHARGE.recoverMs * 1.6 });
    e.body.stop();
    this.cameras.main.shake(100, 0.006);
    spray(this, e.x, e.y - 10, ['fx-spark', 'fx-dust'], { count: 8, speed: 40, duration: 400 });
    popText(this, e.x, e.y - 34, '★', '#ffd166', 22);
    sfx.hit();
  }

  /**
   * Cop: walk → (Luigi close) wind-up "!" → charge in a straight line → dazed → walk.
   * The charge goes where Luigi WAS at the end of the wind-up: sidestep it.
   */
  private updateCharger(e: Body, time: number): void {
    const state = e.getData('state') as string;
    const until = e.getData('stateUntil') as number;
    const dist = Phaser.Math.Distance.Between(e.x, e.y, this.luigi.x, this.luigi.y);

    switch (state) {
      case 'walk':
        this.walkToward(e, this.luigi.x, this.luigi.y, e.getData('speed') as number);
        // Close up: pepper spray. Farther away: charge.
        if (dist < COP_SPRAY.range && time >= ((e.getData('nextSpray') as number) ?? 0) && e.y > STREET_TOP) {
          e.setData({ state: 'sprayWindup', stateUntil: time + COP_SPRAY.windupMs });
          e.body.stop();
          sfx.sprayShake();
          this.tweens.add({ targets: e, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 3, onComplete: () => e.setAngle(0) });
          break;
        }
        if (dist < COP_CHARGE.range && time >= (e.getData('nextAction') as number) && e.y > STREET_TOP) {
          e.setData({ state: 'windup', stateUntil: time + COP_CHARGE.windupMs });
          e.body.stop();
          popText(this, e.x, e.y - 34, '!', '#ff006e', 26);
          sfx.chargeWarn();
          this.tweens.add({ targets: e, scaleX: 1.15, scaleY: 0.88, duration: 70, yoyo: true, repeat: 3 });
        }
        break;
      case 'windup':
        e.body.stop();
        if (time >= until) {
          const a = Phaser.Math.Angle.Between(e.x, e.y, this.luigi.x, this.luigi.y);
          e.setData({ state: 'charge', stateUntil: time + COP_CHARGE.durationMs, chargeAngle: a });
          sfx.charge();
        }
        break;
      case 'charge': {
        this.physics.velocityFromRotation(e.getData('chargeAngle') as number, COP_CHARGE.speed, e.body.velocity);
        if (time % 60 < 17) spray(this, e.x, e.y + 18, ['fx-dust'], { count: 1, speed: 10, duration: 300 });
        if (time >= until) {
          e.setData({ state: 'recover', stateUntil: time + COP_CHARGE.recoverMs });
        }
        break;
      }
      case 'sprayWindup':
        e.body.stop();
        if (time >= until) {
          const a = Phaser.Math.Angle.Between(e.x, e.y, this.luigi.x, this.luigi.y);
          e.setData({ state: 'spray', stateUntil: time + COP_SPRAY.durationMs, sprayAngle: a });
          sfx.spray();
        }
        break;
      case 'spray':
        e.body.stop();
        this.sprayPepper(e, e.getData('sprayAngle') as number, time);
        if (time >= until) {
          e.setData({ state: 'walk', nextSpray: time + COP_SPRAY.cooldownMs, nextAction: Math.max(e.getData('nextAction') as number, time + 800) });
        }
        break;
      case 'recover':
        e.body.velocity.scale(0.85); // skid to a stop
        if (time >= until) {
          e.setData({ state: 'walk', nextAction: time + COP_CHARGE.cooldownMs });
        }
        break;
    }
  }

  /** One frame of pepper spray: an orange cloud in a cone; Luigi inside it gets hurt. */
  private sprayPepper(e: Body, angle: number, time: number): void {
    const nx = e.x + Math.cos(angle) * 14;
    const ny = e.y - 6 + Math.sin(angle) * 14;
    if (time % 34 < 17) {
      spray(this, nx, ny, ['fx-pepper', 'fx-pepper2', 'fx-pepper'], {
        count: 3,
        speed: COP_SPRAY.reach, // = how far the bits travel: matches the damage area
        angle,
        spread: Phaser.Math.DegToRad(COP_SPRAY.coneDeg),
        duration: 450,
      });
    }
    const dist = Phaser.Math.Distance.Between(nx, ny, this.luigi.x, this.luigi.y);
    const off = Math.abs(Phaser.Math.Angle.Wrap(Phaser.Math.Angle.Between(nx, ny, this.luigi.x, this.luigi.y) - angle));
    if (dist < COP_SPRAY.reach && off < Phaser.Math.DegToRad(COP_SPRAY.coneDeg)) this.hurtLuigi(e);
  }

  /** Hoodie: hold a distance from Luigi, circle him, and shout insults (bubbles) at him. */
  private updateShouter(e: Body, time: number): void {
    const speed = e.getData('speed') as number;
    const dx = this.luigi.x - e.x;
    const dy = this.luigi.y - e.y;
    const dist = Math.hypot(dx, dy);
    const onScreen = e.x > 20 && e.x < GAME_WIDTH - 20 && e.y > STREET_TOP && e.y < GAME_HEIGHT - 20;
    const toward = new Phaser.Math.Vector2(dx, dy).normalize();
    const keep = HOODIE_SHOUT.keepDistance;

    let dir: Phaser.Math.Vector2;
    if (!onScreen || dist > keep + 40) {
      dir = toward; // get into range (and onto the screen)
    } else if (dist < keep - 40) {
      dir = toward.clone().negate(); // too close: back off
      const nx = e.x + dir.x * 20;
      const ny = e.y + dir.y * 20;
      if (nx < 20 || nx > GAME_WIDTH - 20 || ny < STREET_TOP || ny > GAME_HEIGHT - 20) {
        dir = new Phaser.Math.Vector2(-toward.y, toward.x).scale(e.getData('strafe') as number); // cornered: sidestep
      }
    } else {
      // In range: circle around Luigi
      dir = new Phaser.Math.Vector2(-toward.y, toward.x).scale((e.getData('strafe') as number) * 0.6);
    }
    dir = this.avoidObstacles(e, dir);
    e.body.velocity.set(dir.x * speed, dir.y * speed);

    if (onScreen && dist < HOODIE_SHOUT.range && time >= (e.getData('nextAction') as number)) {
      this.shout(e);
      e.setData('nextAction', time + HOODIE_SHOUT.everyMs + Phaser.Math.Between(0, 800));
      if (Math.random() < 0.3) e.setData('strafe', -(e.getData('strafe') as number)); // change direction sometimes
    }
  }

  private shout(e: Body): void {
    const b = this.bubbles.get(e.x, e.y - 20) as Image | null;
    if (!b) return;
    b.setActive(true).setVisible(true).setDepth(DEPTH_FX - 2).setScale(0.5);
    b.body.enable = true;
    b.body.reset(e.x, e.y - 20);
    b.setData('dieAt', this.time.now + HOODIE_SHOUT.lifetimeMs);
    this.physics.moveToObject(b, this.luigi, HOODIE_SHOUT.speed);
    this.tweens.add({ targets: b, scale: 1, duration: 150, ease: 'Back.easeOut' });
    this.tweens.add({ targets: e, scaleY: 1.12, duration: 80, yoyo: true }); // shouting lean
    sfx.shout();
  }

  private cullBubbles(): void {
    const now = this.time.now;
    for (const b of this.bubbles.getMatching('active', true) as Image[]) {
      const out = b.x < -30 || b.x > GAME_WIDTH + 30 || b.y < -30 || b.y > GAME_HEIGHT + 30;
      if (out || now >= (b.getData('dieAt') as number)) disable(b);
    }
  }

  /** Spawns one enemy; without a kind (boss minions) it's picked by share. */
  private spawnEnemy(kind: EnemyKind = randomKind()): void {
    const { x, y } = this.randomEdgePoint();
    const enemy = this.enemies.get(x, y) as Body | null;
    if (!enemy) return;

    const look = Phaser.Utils.Array.GetRandom([...ENEMY_KINDS[kind].looks]) as EnemyLook;
    enemy.setTexture(`${look}-down-0`).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    enemy.setData({
      kind,
      look,
      hp: ENEMY_KINDS[kind].hp,
      stunUntil: 0,
      state: 'walk',
      stateUntil: 0,
      nextAction: this.time.now + Phaser.Math.Between(800, 2000), // first charge / shout
      nextSpray: this.time.now + Phaser.Math.Between(800, 1600),
      strafe: Math.random() < 0.5 ? 1 : -1,
    });
    enemy.setActive(true).setVisible(true).setAlpha(1).setScale(1);
    enemy.body.enable = true;
    enemy.body.setSize(20, 30).setOffset(6, 8);
    enemy.body.reset(x, y);
    if (y < STREET_TOP) {
      // Top side: they step out of the building doors instead of walking through walls
      enemy.setAlpha(0);
      this.tweens.add({ targets: enemy, alpha: 1, duration: 300 });
    }
    const base = Phaser.Math.Between(this.waveSpec.speedMin, this.waveSpec.speedMax);
    enemy.setData('speed', base * ENEMY_KINDS[kind].speedMul);
  }

  /** A point just outside a random edge of the screen. */
  private randomEdgePoint(): { x: number; y: number } {
    const m = 30;
    switch (Phaser.Math.Between(0, 3)) {
      case 0: return { x: Phaser.Math.Between(20, GAME_WIDTH - 20), y: STREET_TOP - 6 };
      case 1: return { x: GAME_WIDTH + m, y: Phaser.Math.Between(0, GAME_HEIGHT) };
      case 2: return { x: Phaser.Math.Between(0, GAME_WIDTH), y: GAME_HEIGHT + m };
      default: return { x: -m, y: Phaser.Math.Between(0, GAME_HEIGHT) };
    }
  }

  private onPizzaHit(pizza: Body, enemy: Body): void {
    if (!pizza.active || !enemy.active) return;
    const dir = pizza.body.velocity.clone().normalize();
    const knock = dir.clone().scale(HIT_KNOCKBACK);
    this.disable(pizza);
    // Splat, flung the way the projectile was flying
    const bits: Bit[] = {
      'pu-chili': ['fx-tomato', 'fx-fire', 'fx-tomato', 'fx-basil'] as Bit[],
      'pu-garlic': ['fx-cheese', 'fx-steam', 'fx-dust', 'fx-cheese'] as Bit[],
    }[pizza.texture.key] ?? ['fx-tomato', 'fx-cheese', 'fx-tomato', 'fx-basil'];
    spray(this, enemy.x, enemy.y, bits, {
      count: 9,
      speed: 45,
      angle: dir.angle(),
      spread: 1.1,
    });

    const hp = (enemy.getData('hp') as number) - 1;
    enemy.setData('hp', hp);
    if (hp > 0) {
      // Survived: flash white, get pushed back, keep coming
      enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(90, () => enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
      enemy.setData('stunUntil', this.time.now + HIT_STUN_MS);
      enemy.body.velocity.copy(knock);
      sfx.hit();
      return;
    }

    this.killEnemy(enemy, 'pizza');
    if (ENEMY_KINDS[enemy.getData('kind') as EnemyKind].hp > 1) this.hitStop(40); // tough ones go down with a thump
    this.checkWaveCleared();
  }

  /**
   * Defeat with points × combo multiplier. Pizza kills may drop a power-up; every kill except
   * Nonna's own fills her meter. Caller checks the wave.
   */
  private killEnemy(enemy: Body, source: 'pizza' | 'moka' | 'nonna'): void {
    if (!enemy.active) return;
    const kind = enemy.getData('kind') as EnemyKind;
    const { x, y } = enemy;
    sfx.defeat();
    this.defeat(enemy);
    this.addCombo();
    const points = ENEMY_KINDS[kind].score * this.comboMult;
    this.score += points;
    this.updateScore();
    popText(this, x, y - 20, `+${points}`, points >= 30 ? '#ff9f1c' : '#ffd166', points >= 20 ? 20 : 16);
    if (source === 'pizza') this.maybeDropPowerUp(x, y, kind);
    if (source !== 'nonna') this.chargeNonna();
  }

  // ---------- Combo ----------

  private multiplierFor(combo: number): number {
    return 1 + COMBO.thresholds.filter((n) => combo >= n).length;
  }

  private addCombo(): void {
    this.combo++;
    this.comboUntil = this.time.now + COMBO.windowMs;
    const mult = this.multiplierFor(this.combo);
    if (mult > this.comboMult) {
      // Level up: Italian callout over Luigi, a blip, and the HUD counter pops
      this.comboMult = mult;
      const colors = ['', '', '#80ed99', '#ffd166', '#ff9f1c', '#ff006e'];
      popText(this, this.luigi.x, this.luigi.y - 62, t(`combo.${Math.min(mult, 5)}` as TextKey), colors[mult], 26);
      sfx.comboUp(mult);
      this.comboText.setScale(1.6);
      this.tweens.add({ targets: this.comboText, scale: 1, duration: 250, ease: 'Back.easeOut' });
    }
    this.comboText.setText(`×${this.comboMult}  (${this.combo})`).setVisible(this.comboMult > 1);
  }

  private breakCombo(): void {
    this.combo = 0;
    this.comboMult = 1;
    this.comboText.setVisible(false);
    this.comboBar.clear();
  }

  /** Combo expires if no kill in time; the bar under the counter shows the time left. */
  private updateCombo(time: number): void {
    const g = this.comboBar.clear();
    if (this.combo === 0) return;
    if (time >= this.comboUntil) {
      this.breakCombo();
      return;
    }
    if (this.comboMult < 2) return;
    const left = (this.comboUntil - time) / COMBO.windowMs;
    const w = 120;
    const x = GAME_WIDTH - 12 - w;
    g.fillStyle(0x000000, 0.6).fillRect(x - 1, 63, w + 2, 6);
    g.fillStyle(left < 0.3 ? 0xe63946 : 0xffd166).fillRect(x, 64, w * left, 4);
  }

  // ---------- Nonna special ----------

  private chargeNonna(): void {
    if (this.nonnaActive || this.nonnaCharge >= NONNA.killsToFill) return;
    this.nonnaCharge++;
    if (this.nonnaCharge === NONNA.killsToFill) {
      sfx.nonnaReady();
      popText(this, this.luigi.x, this.luigi.y - 44, t('nonna.ready'), '#ffd166', 22);
    }
  }

  /** Meter under the mokas; when full it reads "Q: NONNA!" and blinks. */
  private drawNonnaBar(time: number): void {
    const g = this.nonnaBar.clear();
    const full = this.nonnaCharge >= NONNA.killsToFill;
    const x = 12;
    const y = 104;
    const w = 90;
    g.fillStyle(0x000000, 0.6).fillRect(x - 1, y - 1, w + 2, 8);
    g.fillStyle(full && Math.floor(time / 250) % 2 ? 0xffffff : 0xd62828).fillRect(x, y, (w * this.nonnaCharge) / NONNA.killsToFill, 6);
    this.nonnaLabel.setText(full ? t('nonna.ready') : t('hud.nonna')).setColor(full ? '#ffd166' : '#dddddd');
  }

  /**
   * Q: Nonna runs across the square swinging her slipper. Every racist is frozen in fear, and
   * each one she passes gets slapped out of the game. Insults and flyers vanish. Luigi is safe
   * meanwhile. Lady Bufala is not hurt (only a pizza in the mouth beats her).
   */
  private callNonna(): void {
    if (this.nonnaCharge < NONNA.killsToFill || this.nonnaActive || this.gameOver) return;
    this.nonnaActive = true;
    this.nonnaCharge = 0;
    const now = this.time.now;
    this.banner(t('nonna.banner'), 900, '#ffd166');
    sfx.nonnaCall();
    this.invulnerableUntil = Math.max(this.invulnerableUntil, now + NONNA.runMs + 300);

    for (const b of this.bubbles.getMatching('active', true) as Image[]) disable(b);
    if (this.boss) for (const f of this.boss.shots.getMatching('active', true) as Image[]) disable(f);
    for (const e of this.enemies.getMatching('active', true) as Body[]) {
      e.setData('stunUntil', now + NONNA.freezeMs);
      e.body.stop();
      this.tweens.add({ targets: e, x: e.x + 2, duration: 40, yoyo: true, repeat: 6 }); // shaking
    }

    // She runs left → right along the middle of the street
    const y = Phaser.Math.Clamp(this.luigi.y, STREET_TOP + 60, GAME_HEIGHT - 60);
    const nonna = this.add.sprite(-40, y, 'nonna-0').setScale(1.3).setDepth(DEPTH_FX + 2).play('nonna-run');
    const slipper = this.add.image(-40, y, 'nonna-slipper').setScale(1.3).setDepth(DEPTH_FX + 3).setOrigin(0.1, 0.5);
    this.tweens.add({ targets: slipper, angle: { from: -70, to: 50 }, duration: 110, yoyo: true, repeat: -1 });
    this.tweens.add({
      targets: nonna,
      x: GAME_WIDTH + 40,
      duration: NONNA.runMs,
      onUpdate: () => {
        slipper.setPosition(nonna.x + 14, nonna.y - 8);
        if (this.time.now % 60 < 17) spray(this, nonna.x - 12, nonna.y + 24, ['fx-dust'], { count: 1, speed: 15 });
        for (const e of this.enemies.getMatching('active', true) as Body[]) {
          if (e.x > nonna.x + 12) continue;
          const word = Phaser.Utils.Array.GetRandom(['PAF!', 'SBAM!', 'TAC!', 'PEM!']);
          popText(this, e.x, e.y - 30, word, '#ffffff', 22);
          spray(this, e.x, e.y, ['fx-spark', 'fx-dust'], { count: 8, speed: 50 });
          sfx.slap();
          this.killEnemy(e, 'nonna');
        }
      },
      onComplete: () => {
        nonna.destroy();
        slipper.destroy();
        this.nonnaActive = false;
        this.checkWaveCleared();
      },
    });
  }

  // ---------- Power-ups: moka, chili, garlic ----------

  private maybeDropPowerUp(x: number, y: number, kind: EnemyKind): void {
    if (this.powerDrop || this.gameOver || Math.random() > POWERUPS.dropChance[kind]) return;
    // Pick by weight; no moka if Luigi's pockets are full
    const weights = Object.entries(POWERUPS.weights).filter(
      ([type]) => type !== 'moka' || this.mokas < POWERUPS.mokaMax,
    ) as [PowerUpType, number][];
    let roll = Math.random() * weights.reduce((sum, [, w]) => sum + w, 0);
    const type = (weights.find(([, w]) => (roll -= w) < 0) ?? weights[0])[0];

    const px = Phaser.Math.Clamp(x, 30, GAME_WIDTH - 30);
    const py = Phaser.Math.Clamp(y, STREET_TOP + 20, GAME_HEIGHT - 30);
    const d = this.add.image(px, py, `pu-${type}`).setDepth(py).setScale(0).setData('type', type);
    this.powerDrop = d;
    this.tweens.add({ targets: d, scale: 1.3, y: py - 4, duration: 250, ease: 'Back.easeOut' });
    this.tweens.add({ targets: d, angle: { from: -8, to: 8 }, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    spray(this, px, py, ['fx-spark'], { count: 6, speed: 25 });

    this.time.delayedCall(POWERUPS.lifetimeMs - POWERUPS.blinkMs, () => {
      if (this.powerDrop === d) this.tweens.add({ targets: d, alpha: 0.2, duration: 120, yoyo: true, repeat: -1 });
    });
    this.time.delayedCall(POWERUPS.lifetimeMs, () => {
      if (this.powerDrop !== d) return;
      this.powerDrop = undefined;
      this.tweens.killTweensOf(d);
      this.tweens.add({ targets: d, scale: 0, alpha: 0, duration: 200, onComplete: () => d.destroy() });
    });
  }

  private checkPowerPickup(): void {
    const d = this.powerDrop;
    if (!d) return;
    if (Phaser.Math.Distance.Between(d.x, d.y, this.luigi.x, this.luigi.y + 6) > POWERUPS.pickupRange) return;
    const type = d.getData('type') as PowerUpType;
    this.powerDrop = undefined;
    this.tweens.killTweensOf(d);
    d.destroy();
    sfx.powerUp();
    spray(this, this.luigi.x, this.luigi.y - 10, ['fx-spark', 'fx-fire'], { count: 12, speed: 45 });

    if (type === 'moka') {
      this.mokas = Math.min(POWERUPS.mokaMax, this.mokas + 1);
      this.updateMokaHud();
      popText(this, this.luigi.x, this.luigi.y - 36, t('power.moka'), '#c9ced6', 20);
    } else {
      this.rapidType = type;
      this.rapidUntil = this.time.now + POWERUPS.rapidMs;
      popText(this, this.luigi.x, this.luigi.y - 36, t(`power.${type}`), type === 'chili' ? '#ff4d4d' : '#f8f4ea', 22);
    }
  }

  /** Time left on the chili / garlic: a small bar over Luigi's head, plus a few sparks. */
  private drawRapidBar(time: number): void {
    const g = this.rapidBar.clear();
    if (!this.rapidType) return;
    const left = Phaser.Math.Clamp((this.rapidUntil - time) / POWERUPS.rapidMs, 0, 1);
    const x = this.luigi.x - 16;
    const y = this.luigi.y - 30;
    g.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, 34, 6);
    g.fillStyle(this.rapidType === 'chili' ? 0xe63946 : 0xf8f4ea).fillRect(x, y, 32 * left, 4);
    if (time % 100 < 17) {
      const bit: Bit = this.rapidType === 'chili' ? 'fx-fire' : 'fx-steam';
      spray(this, this.luigi.x, this.luigi.y - 18, [bit], { count: 1, speed: 20, angle: -Math.PI / 2, spread: 1, duration: 400 });
    }
  }

  private updateMokaHud(): void {
    this.mokaIcons.forEach((icon, i) => icon.setVisible(i < this.mokas));
    this.mokaKeyText.setVisible(this.mokas > 0).setX(14 + this.mokas * 24);
  }

  /** E / right-click: drop a moka at Luigi's feet; it bubbles, then blows up every racist around. */
  private useMoka(): void {
    if (this.mokas <= 0 || this.gameOver || this.scene.isPaused()) return;
    this.mokas--;
    this.updateMokaHud();
    const x = this.luigi.x;
    const y = this.luigi.y + 14;
    const moka = this.add.image(x, y, 'pu-moka').setOrigin(0.5, 1).setDepth(y).setScale(1.4);
    sfx.mokaHiss();
    this.tweens.add({ targets: moka, angle: { from: -10, to: 10 }, duration: 60, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: moka, scale: 1.8, duration: POWERUPS.mokaFuseMs, ease: 'Quad.easeIn' });
    const steam = this.time.addEvent({
      delay: 80,
      loop: true,
      callback: () => spray(this, x, y - 28, ['fx-steam'], { count: 2, speed: 30, angle: -Math.PI / 2, spread: 0.8, duration: 500 }),
    });
    this.time.delayedCall(POWERUPS.mokaFuseMs, () => {
      steam.remove();
      moka.destroy();
      if (!this.gameOver) this.mokaBlast(x, y - 10);
    });
  }

  private mokaBlast(x: number, y: number): void {
    const r = POWERUPS.mokaRadius;
    sfx.mokaBoom();
    this.cameras.main.shake(300, 0.02);
    this.hitStop(80);

    // Coffee shockwave: a filled ring that expands and fades
    const ring = this.add.circle(x, y, r, 0x6f4518, 0.45).setStrokeStyle(6, 0x3b2410).setDepth(DEPTH_FX).setScale(0.1);
    this.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 450, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    spray(this, x, y, ['fx-coffee', 'fx-coffee', 'fx-steam'], { count: 40, speed: r * 0.9, duration: 600 });

    const inRange = (o: { x: number; y: number }) => Phaser.Math.Distance.Between(x, y, o.x, o.y) <= r;
    for (const e of this.enemies.getMatching('active', true) as Body[]) {
      if (inRange(e)) this.killEnemy(e, 'moka');
    }
    // Insults and flyers are washed away too (Lady Bufala herself is not hurt)
    for (const b of this.bubbles.getMatching('active', true) as Image[]) if (inRange(b)) disable(b);
    if (this.boss) {
      for (const f of this.boss.shots.getMatching('active', true) as Image[]) if (inRange(f)) disable(f);
    }
    this.checkWaveCleared();
  }

  /** Cartoon defeat: the racist poofs into a pigeon that flies away. */
  private defeat(enemy: Body): void {
    const { x, y } = enemy;
    this.disable(enemy);
    spray(this, x, y, ['fx-dust'], { count: 6, speed: 22, duration: 350 }); // poof

    const pigeon = this.add.sprite(x, y, 'pigeon').setDepth(DEPTH_FX).play('pigeon-fly');
    const dir = Phaser.Math.Between(0, 1) ? 1 : -1;
    pigeon.setFlipX(dir < 0);
    this.tweens.add({
      targets: pigeon,
      x: x + dir * Phaser.Math.Between(80, 160),
      y: y - Phaser.Math.Between(120, 200),
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeOut',
      onComplete: () => pigeon.destroy(),
    });
  }

  // ---------- Boss ----------

  private startBoss(): void {
    this.banner(t('boss.warning'), 2000, '#e63946');
    sfx.rumble();
    music.play('boss');
    this.cameras.main.shake(2000, 0.004);
    this.waveText.setVisible(false); // the boss bar takes over the top of the screen
    this.waveSpec = getWave(3); // speed of the minions it summons

    this.time.delayedCall(2000, () => {
      if (this.gameOver) return;
      const clown = this.level.boss === 'clown';
      // Milan's armour is balloons (pop!), its shots are cream pies
      const armorBits = clown ? ['fx-tomato', 'fx-spark'] : ['fx-paper', 'fx-paper', 'fx-ink'];
      const shotBits = clown ? ['fx-cheese', 'fx-cheese'] : ['fx-paper'];
      const armorSfx = () => (clown ? sfx.pop() : sfx.posterRip());
      const callbacks: BossCallbacks = {
        onSummon: (n) => {
          // Only top up to the cap: the boss is the star of this fight
          const room = BOSS_MAX_MINIONS - this.enemies.countActive(true);
          for (let i = 0; i < Math.min(n, room); i++) this.spawnEnemy();
        },
        onExposed: () => this.banner(t('boss.exposed'), 1200, '#ff006e'),
        onHpChanged: (hp) => this.bossBar?.setHp(hp),
        onArmorChanged: (n) => this.bossBar?.setArmor(n),
        onDefeated: (x, y) => this.onBossDefeated(x, y),
        onVolley: (mx, my) => this.shoutPromise(mx, my),
        onRearm: () => {
          this.banner(t(this.level.bossRearm), 1200, '#ffd166');
          if (clown) sfx.horn();
          else sfx.scream();
        },
        onSlam: (x, y, radius) => {
          sfx.slam();
          this.cameras.main.shake(180, 0.012);
          spray(this, x, y, ['fx-dust', 'fx-dust', shotBits[0]], { count: 16, speed: 60, duration: 500 });
          // Luigi's feet are ~16px below his centre
          if (Phaser.Math.Distance.Between(this.luigi.x, this.luigi.y + 16, x, y) < radius) {
            this.hurtLuigi({ x, y });
          }
        },
      };
      const boss: Boss = clown ? new Clown(this, this.luigi, callbacks) : new PosterGolem(this, this.luigi, callbacks);
      boss.avoid = () => [
        ...this.propBounds,
        ...this.vehicles.map((v) => v.grey.getBounds()),
      ];
      this.boss = boss;

      // Single sprite first: Phaser passes (sprite, groupMember) to the callback
      this.physics.add.overlap(this.pizzas, boss.armor, (pizza, piece) => {
        if (!(pizza as Body).active || !(piece as Image).active) return;
        const p = piece as Image;
        this.disable(pizza as Body);
        spray(this, p.x, p.y, armorBits, { count: 10, speed: 55, spin: true, duration: 600 });
        popText(this, p.x, p.y - 10, `+${POSTER_SCORE}`, '#f1faee', 14);
        armorSfx();
        boss.breakArmor(p);
        this.score += POSTER_SCORE;
        this.updateScore();
      });
      this.physics.add.overlap(boss.sprite, this.pizzas, (_golem, pizza) => {
        if (!(pizza as Body).active) return;
        const pz = pizza as Body;
        this.disable(pz);
        if (boss.hitBody()) {
          // Weak spot! Big burst + a heavy freeze
          spray(this, pz.x, pz.y, ['fx-spark', 'fx-tomato', 'fx-dust'], { count: 24, speed: 90, duration: 700 });
          sfx.bigHit();
          this.hitStop(120);
        } else {
          spray(this, pz.x, pz.y, ['fx-dust'], { count: 4, speed: 18, duration: 250 }); // "tink"
          sfx.tink();
        }
      });
      this.physics.add.overlap(boss.shots, this.obstacles, (flyer) => {
        const f = flyer as Image;
        if (!f.active) return;
        spray(this, f.x, f.y, shotBits, { count: 4, speed: 20, spin: true });
        if (clown) sfx.slap(); // splat
        disable(f); // hide behind the fountain!
      });
      this.physics.add.overlap(this.pizzas, boss.shots, (pizza, flyer) => {
        if (!(pizza as Body).active || !(flyer as Image).active) return;
        this.disable(pizza as Body);
        spray(this, (flyer as Image).x, (flyer as Image).y, shotBits, { count: 5, speed: 25, spin: true });
        if (clown) sfx.slap();
        else sfx.posterRip();
        disable(flyer as Image); // pizzas can swat flyers out of the air
      });
      this.physics.add.overlap(this.luigi, boss.shots, (_luigi, flyer) => {
        if (!(flyer as Image).active) return;
        if (this.hurtLuigi(flyer as Image)) disable(flyer as Image);
      });
      this.physics.add.overlap(this.luigi, boss.sprite, () => this.hurtLuigi(boss.sprite));

      this.bossBar = new BossHealthBar(this, {
        name: t(this.level.bossName),
        maxHp: BOSS_HP,
        maxArmor: clown ? BALLOON_COUNT : POSTER_COUNT,
        armorTexture: clown ? 'balloon-0' : 'poster-0',
      });
      this.time.delayedCall(1900, () => !this.gameOver && this.banner(t(this.level.bossHint), 1500));
    });
  }

  /** The boss shouts above its head: Lady Bufala's false promises, Il Buffone's endless lists. */
  private shoutPromise(mx: number, my: number): void {
    const n = Phaser.Math.Between(1, this.level.shoutCount);
    const text = t(`${this.level.shoutPrefix}${n}` as TextKey);
    this.promiseText?.destroy();
    const p = fitText(addText(this, mx, my - 120, text, 20, '#ffffff'), GAME_WIDTH - 60)
      .setOrigin(0.5)
      .setStroke('#a8203a', 6)
      .setDepth(DEPTH_HUD - 1)
      .setScale(0.4)
      .setAngle(Phaser.Math.Between(-6, 6));
    // Keep the whole promise on screen
    const half = p.width / 2 + 16;
    p.setX(Phaser.Math.Clamp(mx, half, GAME_WIDTH - half));
    this.promiseText = p;
    this.tweens.chain({
      targets: p,
      tweens: [
        { scale: 1.1, duration: 160, ease: 'Back.easeOut' },
        { scale: 1, duration: 100 },
        { y: p.y - 30, alpha: 0, duration: 500, delay: 900, ease: 'Quad.easeIn' },
      ],
      onComplete: () => p.destroy(),
    });
  }

  /** Fade Rome's colour towards `amount` (0 grey → 1 full colour). */
  private setCityColour(amount: number, duration = 1500): void {
    const alpha = START_COLOUR + (1 - START_COLOUR) * amount;
    this.tweens.add({ targets: this.colourLayers, alpha, duration, ease: 'Sine.easeInOut' });
  }

  private onBossDefeated(x: number, y: number): void {
    this.setCityColour(1, 1200); // Rome is free: full colour
    this.promiseText?.destroy(); // no more lies
    this.bossBar?.destroy();
    this.score += BOSS_SCORE;
    this.updateScore();
    popText(this, x, y - 40, `+${BOSS_SCORE}`, '#ff9f1c', 32);
    sfx.bossDeath();
    const burst = this.level.boss === 'clown' ? ['fx-cheese', 'fx-tomato', 'fx-spark'] : ['fx-dust', 'fx-paper', 'fx-spark'];
    spray(this, x, y, burst, { count: 40, speed: 160, spin: true, duration: 1000 });
    this.cameras.main.shake(400, 0.02);
    this.cameras.main.flash(300, 255, 255, 255);

    // Remaining minions give up too, and their insults vanish
    for (const e of this.enemies.getMatching('active', true) as Body[]) this.defeat(e);
    for (const b of this.bubbles.getMatching('active', true) as Image[]) disable(b);

    // The golem bursts into a flock of pigeons and paper
    for (let i = 0; i < 12; i++) {
      const debris = this.level.boss === 'clown' ? `balloon-${i % 4}` : `poster-${i % 2}`;
      const pigeon = this.add.sprite(x, y, i % 3 ? 'pigeon' : debris).setDepth(DEPTH_FX);
      if (i % 3) pigeon.play('pigeon-fly');
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(150, 350);
      this.tweens.add({
        targets: pigeon,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 100,
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: 1400,
        ease: 'Quad.easeOut',
        onComplete: () => pigeon.destroy(),
      });
    }

    this.time.delayedCall(1500, () => this.endGame(true));
  }

  // ---------- Damage & game over ----------

  private onLuigiHit(enemy: Body): void {
    if (!enemy.active || !this.hurtLuigi(enemy)) return;
    this.defeat(enemy); // the one that touched you is gone, no double hits
    this.checkWaveCleared();
  }

  /** Takes a life unless Luigi is invulnerable. Returns true if he was hurt. */
  private hurtLuigi(from?: { x: number; y: number }): boolean {
    if (this.gameOver || this.time.now < this.invulnerableUntil) return false;
    if (this.ride) {
      this.hitVehicle(from); // the vehicle takes the hit instead of Luigi
      return true;
    }

    this.lives--;
    this.breakCombo(); // getting hurt ends the combo
    const heart = this.hearts[this.lives];
    if (heart) {
      // The lost heart pops and falls instead of just vanishing
      this.tweens.add({ targets: heart, y: heart.y + 30, alpha: 0, scale: 1.6, duration: 400, onComplete: () => heart.setVisible(false) });
    }
    this.cameras.main.shake(150, 0.01);
    sfx.hurt();

    // Red flash, flour puff and a shove away from whatever hit him
    this.luigi.setTint(0xff3b3b).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(100, () => this.luigi.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    spray(this, this.luigi.x, this.luigi.y, ['fx-cheese', 'fx-dust'], { count: 10, speed: 35 });
    if (from) {
      const away = new Phaser.Math.Vector2(this.luigi.x - from.x, this.luigi.y - from.y).normalize();
      this.luigi.setVelocity(away.x * HURT_KNOCKBACK, away.y * HURT_KNOCKBACK);
      this.knockUntil = this.time.now + HURT_KNOCK_MS;
    }
    this.hitStop(60);

    if (this.lives <= 0) {
      this.endGame(false);
      return true;
    }

    this.startInvulnerable();
    return true;
  }

  /** Short invulnerability after a hit, shown by blinking. */
  private startInvulnerable(): void {
    this.invulnerableUntil = this.time.now + INVULNERABLE_MS;
    this.tweens.add({
      targets: this.luigi,
      alpha: 0.2,
      duration: 100,
      yoyo: true,
      repeat: Math.floor(INVULNERABLE_MS / 200) - 1,
      onComplete: () => this.luigi.setAlpha(1),
    });
  }

  private endGame(won: boolean): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.physics.pause();
    if (!won) this.luigi.setTint(0x555555);
    music.stop();
    if (won) sfx.victory();
    else sfx.gameOver();
    this.cameras.main.fadeOut(800, 0, 0, 0);

    const data: GameOverData = { score: this.score, wave: this.wave, won };
    this.time.delayedCall(900, () => this.scene.start('GameOver', data));
  }

  // ---------- Helpers ----------

  private disable(obj: Body): void {
    disable(obj);
  }
}

type VehicleKind = 'scooter' | 'car';

/** Per-kind data: tuning, solid footprint, where Luigi sits, texture keys. */
const VEHICLES = {
  scooter: {
    config: { ...SCOOTER, hp: 1 },
    solidW: 42,
    solidH: 14,
    seatX: 9, // the scooter's seat is toward its back
    seatY: 21,
    keys: () => Object.keys(SCOOTER_COLOURS).map((c) => `scooter-${c}`),
    rideKey: (key: string) => key,
  },
  car: {
    config: CAR,
    solidW: 84,
    solidH: 18,
    seatX: -12, // driver's seat: Luigi's head shows through the front window
    seatY: 17,
    keys: () => Object.keys(CAR_COLOURS).map((c) => `car-${c}`),
    rideKey: (key: string) => `${key}-ride`,
  },
};

interface ParkedVehicle {
  kind: VehicleKind;
  key: string;
  x: number;
  y: number;
  grey: Phaser.GameObjects.Image;
  colour: Phaser.GameObjects.Image;
  zone: Phaser.GameObjects.Zone;
  shadow: [number, number, number];
}

/** ¾ view: things lower on screen are drawn in front. */
function depthByY(obj: Phaser.GameObjects.Sprite): void {
  obj.setDepth(obj.y);
}
