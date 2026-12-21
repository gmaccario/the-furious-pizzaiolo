import Phaser from 'phaser';
import {
  BOSS_HP,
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
import { POSTER_COUNT, PosterGolem, disable } from '../entities/PosterGolem';
import { BossHealthBar } from '../hud/BossHealthBar';
import { t } from '../i18n';
import { addText } from '../ui';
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
/** Characters use depth = y (0..540); effects and HUD sit above. */
const DEPTH_FX = 2000;
export const DEPTH_HUD = 5000;

export class GameScene extends Phaser.Scene {
  private luigi!: Body;
  private pizzas!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private keys!: Keys;
  /** Mouse aims while it's being used; arrow keys switch to aiming where Luigi walks. */
  private aimMode: 'mouse' | 'keys' = 'mouse';
  /** Direction Luigi aims and throws (radians). Sprites no longer rotate: they face. */
  private aimAngle = Math.PI / 2;
  private cityColour!: Phaser.GameObjects.Image;
  private hearts: Phaser.GameObjects.Image[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private bossBar?: BossHealthBar;
  private boss?: PosterGolem;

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
  private gameOver = false;

  constructor() {
    super('Game');
  }

  init(): void {
    this.lastShot = 0;
    this.shotId = 0;
    this.lives = PLAYER_LIVES;
    this.score = 0;
    this.wave = 0;
    this.toSpawn = 0;
    this.invulnerableUntil = 0;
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
    this.add.image(0, 0, 'piazza-grey').setOrigin(0);
    this.cityColour = this.add.image(0, 0, 'piazza').setOrigin(0).setAlpha(START_COLOUR);
    this.physics.world.setBounds(0, STREET_TOP - 30, GAME_WIDTH, GAME_HEIGHT - STREET_TOP + 30);

    this.luigi = this.physics.add.sprite(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, 'luigi-down-0');
    this.luigi.setCollideWorldBounds(true);
    this.luigi.body.setSize(20, 30).setOffset(6, 8);

    this.pizzas = this.physics.add.group({ defaultKey: 'pizza', maxSize: 30 });
    this.enemies = this.physics.add.group({ defaultKey: 'blackshirt-down-0', maxSize: 60 });

    this.physics.add.overlap(this.pizzas, this.enemies, (pizza, enemy) =>
      this.onPizzaHit(pizza as Body, enemy as Body),
    );
    this.physics.add.overlap(this.luigi, this.enemies, (_luigi, enemy) =>
      this.onLuigiHit(enemy as Body),
    );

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
    this.input.on('pointermove', () => (this.aimMode = 'mouse'));

    this.createHud();

    // Dev shortcut: open the game with ?boss in the URL to skip straight to the boss
    if (new URLSearchParams(location.search).has('boss')) {
      this.wave = WAVES_BEFORE_BOSS;
      this.cityColour.setAlpha(START_COLOUR + (1 - START_COLOUR) * (this.wave / (WAVES_BEFORE_BOSS + 1)));
      this.startBoss();
    } else {
      this.startWave(1);
    }
  }

  update(time: number): void {
    if (this.gameOver) return;

    this.move();
    this.aim();

    const firing = this.input.activePointer.isDown || this.keys.fire.isDown;
    if (firing && time - this.lastShot > PIZZA_COOLDOWN_MS) {
      this.throwPizza(time);
    }

    // Enemies walk straight at Luigi
    for (const e of this.enemies.getMatching('active', true) as Body[]) {
      // Briefly knocked back after a non-lethal hit, then back on Luigi
      if (time >= (e.getData('stunUntil') as number)) {
        this.physics.moveToObject(e, this.luigi, e.getData('speed') as number);
      }
      animateCharacter(e, e.getData('look') as EnemyLook, e.body.velocity.angle(), true);
      depthByY(e);
    }

    const moving = this.luigi.body.velocity.lengthSq() > 0;
    animateCharacter(this.luigi, 'luigi', this.aimAngle, moving);
    depthByY(this.luigi);

    this.boss?.update(time);
  }

  // ---------- HUD ----------

  private createHud(): void {
    addText(this, 12, 10, `${t('game.title')} — ${t('level.rome')}`).setDepth(DEPTH_HUD);
    this.waveText = addText(this, GAME_WIDTH / 2, 10, '').setOrigin(0.5, 0).setDepth(DEPTH_HUD);
    this.scoreText = addText(this, GAME_WIDTH - 12, 10, '').setOrigin(1, 0).setDepth(DEPTH_HUD);
    this.updateScore();

    for (let i = 0; i < PLAYER_LIVES; i++) {
      this.hearts.push(this.add.image(20 + i * 24, 44, 'heart').setDepth(DEPTH_HUD));
    }

    addText(this, 12, GAME_HEIGHT - 28, t('hud.controls'), 14).setDepth(DEPTH_HUD);
  }

  private updateScore(): void {
    this.scoreText.setText(`${t('hud.score')}: ${this.score}`);
  }

  /** Big centered text that pops in, holds, and fades out. */
  private banner(text: string, durationMs: number, color = '#ffffff'): void {
    const b = addText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, text, 40, color)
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

  private move(): void {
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

    this.luigi.setVelocity(dir.x * PLAYER_SPEED, dir.y * PLAYER_SPEED);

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

    this.physics.velocityFromRotation(this.aimAngle, PIZZA_SPEED, pizza.body.velocity);
    pizza.setAngularVelocity(720); // the spin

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

    const next = () => (this.wave >= WAVES_BEFORE_BOSS ? this.startBoss() : this.startWave(this.wave + 1));
    this.time.delayedCall(WAVE_BREAK_MS, () => !this.gameOver && next());
  }

  /** Spawns one enemy; without a kind (boss minions) it's picked by share. */
  private spawnEnemy(kind: EnemyKind = randomKind()): void {
    const { x, y } = this.randomEdgePoint();
    const enemy = this.enemies.get(x, y) as Body | null;
    if (!enemy) return;

    const look = Phaser.Utils.Array.GetRandom([...ENEMY_KINDS[kind].looks]) as EnemyLook;
    enemy.setTexture(`${look}-down-0`).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    enemy.setData({ kind, look, hp: ENEMY_KINDS[kind].hp, stunUntil: 0 });
    enemy.setActive(true).setVisible(true).setAlpha(1).setScale(1);
    enemy.body.enable = true;
    enemy.body.setSize(20, 30).setOffset(6, 8);
    enemy.body.reset(x, y);
    if (y < STREET_TOP) {
      // Top side: they step out of the building doors instead of walking through walls
      enemy.setAlpha(0);
      this.tweens.add({ targets: enemy, alpha: 1, duration: 300 });
    }
    enemy.setData('speed', Phaser.Math.Between(this.waveSpec.speedMin, this.waveSpec.speedMax));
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
    const knock = pizza.body.velocity.clone().normalize().scale(HIT_KNOCKBACK);
    this.disable(pizza);

    const hp = (enemy.getData('hp') as number) - 1;
    enemy.setData('hp', hp);
    if (hp > 0) {
      // Survived: flash white, get pushed back, keep coming
      enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(90, () => enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
      enemy.setData('stunUntil', this.time.now + HIT_STUN_MS);
      enemy.body.velocity.copy(knock);
      return;
    }

    this.defeat(enemy);
    this.score += ENEMY_KINDS[enemy.getData('kind') as EnemyKind].score;
    this.updateScore();
    this.checkWaveCleared();
  }

  /** Cartoon defeat: the racist poofs into a pigeon that flies away. */
  private defeat(enemy: Body): void {
    const { x, y } = enemy;
    this.disable(enemy);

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
    this.cameras.main.shake(2000, 0.004);
    this.waveText.setVisible(false); // the boss bar takes over the top of the screen
    this.waveSpec = getWave(3); // speed of the minions it summons

    this.time.delayedCall(2000, () => {
      if (this.gameOver) return;
      const boss = new PosterGolem(this, this.luigi, {
        onSummon: (n) => {
          for (let i = 0; i < n; i++) this.spawnEnemy();
        },
        onExposed: () => this.banner(t('boss.exposed'), 1200, '#ff006e'),
        onHpChanged: (hp) => this.bossBar?.setHp(hp),
        onArmorChanged: (n) => this.bossBar?.setArmor(n),
        onDefeated: (x, y) => this.onBossDefeated(x, y),
      });
      this.boss = boss;

      // Single sprite first: Phaser passes (sprite, groupMember) to the callback
      this.physics.add.overlap(this.pizzas, boss.posters, (pizza, poster) => {
        if (!(pizza as Body).active || !(poster as Image).active) return;
        this.disable(pizza as Body);
        boss.tearPoster(poster as Image);
        this.score += POSTER_SCORE;
        this.updateScore();
      });
      this.physics.add.overlap(boss.sprite, this.pizzas, (_golem, pizza) => {
        if (!(pizza as Body).active) return;
        this.disable(pizza as Body);
        boss.hitBody();
      });
      this.physics.add.overlap(this.pizzas, boss.flyers, (pizza, flyer) => {
        if (!(pizza as Body).active || !(flyer as Image).active) return;
        this.disable(pizza as Body);
        disable(flyer as Image); // pizzas can swat flyers out of the air
      });
      this.physics.add.overlap(this.luigi, boss.flyers, (_luigi, flyer) => {
        if (!(flyer as Image).active) return;
        if (this.hurtLuigi()) disable(flyer as Image);
      });
      this.physics.add.overlap(this.luigi, boss.sprite, () => this.hurtLuigi());

      this.bossBar = new BossHealthBar(this, {
        name: t('boss.name'),
        maxHp: BOSS_HP,
        maxArmor: POSTER_COUNT,
        armorTexture: 'poster',
      });
      this.time.delayedCall(1900, () => !this.gameOver && this.banner(t('boss.hint'), 1500));
    });
  }

  /** Fade Rome's colour towards `amount` (0 grey → 1 full colour). */
  private setCityColour(amount: number, duration = 1500): void {
    const alpha = START_COLOUR + (1 - START_COLOUR) * amount;
    this.tweens.add({ targets: this.cityColour, alpha, duration, ease: 'Sine.easeInOut' });
  }

  private onBossDefeated(x: number, y: number): void {
    this.setCityColour(1, 1200); // Rome is free: full colour
    this.bossBar?.destroy();
    this.score += BOSS_SCORE;
    this.updateScore();
    this.cameras.main.shake(400, 0.02);
    this.cameras.main.flash(300, 255, 255, 255);

    // Remaining minions give up too
    for (const e of this.enemies.getMatching('active', true) as Body[]) this.defeat(e);

    // The golem bursts into a flock of pigeons and paper
    for (let i = 0; i < 12; i++) {
      const pigeon = this.add.sprite(x, y, i % 3 ? 'pigeon' : 'poster').setDepth(DEPTH_FX);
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
    if (!enemy.active || !this.hurtLuigi()) return;
    this.defeat(enemy); // the one that touched you is gone, no double hits
    this.checkWaveCleared();
  }

  /** Takes a life unless Luigi is invulnerable. Returns true if he was hurt. */
  private hurtLuigi(): boolean {
    if (this.gameOver || this.time.now < this.invulnerableUntil) return false;

    this.lives--;
    this.hearts[this.lives]?.setVisible(false);
    this.cameras.main.shake(150, 0.01);

    if (this.lives <= 0) {
      this.endGame(false);
      return true;
    }

    this.invulnerableUntil = this.time.now + INVULNERABLE_MS;
    this.tweens.add({
      targets: this.luigi,
      alpha: 0.2,
      duration: 100,
      yoyo: true,
      repeat: Math.floor(INVULNERABLE_MS / 200) - 1,
      onComplete: () => this.luigi.setAlpha(1),
    });
    return true;
  }

  private endGame(won: boolean): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.physics.pause();
    if (!won) this.luigi.setTint(0x555555);
    this.cameras.main.fadeOut(800, 0, 0, 0);

    const data: GameOverData = { score: this.score, wave: this.wave, won };
    this.time.delayedCall(900, () => this.scene.start('GameOver', data));
  }

  // ---------- Helpers ----------

  private disable(obj: Body): void {
    disable(obj);
  }
}

/** ¾ view: things lower on screen are drawn in front. */
function depthByY(obj: Phaser.GameObjects.Sprite): void {
  obj.setDepth(obj.y);
}
