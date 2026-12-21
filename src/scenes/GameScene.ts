import Phaser from 'phaser';
import {
  ENEMY_SCORE,
  GAME_HEIGHT,
  GAME_WIDTH,
  INVULNERABLE_MS,
  PIZZA_COOLDOWN_MS,
  PIZZA_LIFETIME_MS,
  PIZZA_SPEED,
  PLAYER_LIVES,
  PLAYER_SPEED,
  WAVE_BANNER_MS,
  WAVE_BREAK_MS,
  WAVE_CLEAR_BONUS,
  getWave,
  type WaveSpec,
} from '../config';
import { t } from '../i18n';
import { addText } from '../ui';
import type { GameOverData } from './GameOverScene';

type Keys = Record<
  'up' | 'down' | 'left' | 'right' | 'arrowUp' | 'arrowDown' | 'arrowLeft' | 'arrowRight' | 'fire',
  Phaser.Input.Keyboard.Key
>;
type Body = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

export class GameScene extends Phaser.Scene {
  private luigi!: Body;
  private pizzas!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private keys!: Keys;
  /** Mouse aims while it's being used; arrow keys switch to aiming where Luigi walks. */
  private aimMode: 'mouse' | 'keys' = 'mouse';
  private hearts: Phaser.GameObjects.Image[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;

  // Per-run state, reset in init() so scene.restart() starts clean
  private lastShot = 0;
  private shotId = 0;
  private lives = PLAYER_LIVES;
  private score = 0;
  private wave = 0;
  private waveSpec!: WaveSpec;
  private toSpawn = 0; // enemies of the current wave not spawned yet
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
  }

  create(): void {
    this.physics.resume(); // world stays paused across restart after a game over
    this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'floor').setOrigin(0);

    this.luigi = this.physics.add.sprite(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'luigi');
    this.luigi.setCollideWorldBounds(true).setDepth(2);

    this.pizzas = this.physics.add.group({ defaultKey: 'pizza', maxSize: 30 });
    this.enemies = this.physics.add.group({ defaultKey: 'racist', maxSize: 60 });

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
    this.startWave(1);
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
      this.physics.moveToObject(e, this.luigi, e.getData('speed') as number);
    }
  }

  // ---------- HUD ----------

  private createHud(): void {
    addText(this, 12, 10, `${t('game.title')} — ${t('level.rome')}`).setDepth(10);
    this.waveText = addText(this, GAME_WIDTH / 2, 10, '').setOrigin(0.5, 0).setDepth(10);
    this.scoreText = addText(this, GAME_WIDTH - 12, 10, '').setOrigin(1, 0).setDepth(10);
    this.updateScore();

    for (let i = 0; i < PLAYER_LIVES; i++) {
      this.hearts.push(this.add.image(20 + i * 24, 44, 'heart').setDepth(10));
    }

    addText(this, 12, GAME_HEIGHT - 28, t('hud.controls'), 14).setDepth(10);
  }

  private updateScore(): void {
    this.scoreText.setText(`${t('hud.score')}: ${this.score}`);
  }

  /** Big centered text that pops in, holds, and fades out. */
  private banner(text: string, durationMs: number, color = '#ffffff'): void {
    const b = addText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, text, 40, color)
      .setOrigin(0.5)
      .setDepth(15)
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
    if (this.aimMode === 'keys' && dir.lengthSq() > 0) this.luigi.rotation = dir.angle();
  }

  private aim(): void {
    if (this.aimMode !== 'mouse') return;
    const p = this.input.activePointer;
    this.luigi.rotation = Phaser.Math.Angle.Between(this.luigi.x, this.luigi.y, p.worldX, p.worldY);
  }

  private throwPizza(time: number): void {
    const pizza = this.pizzas.get(this.luigi.x, this.luigi.y) as Body | null;
    if (!pizza) return; // pool exhausted

    this.lastShot = time;
    const id = ++this.shotId;
    pizza.setData('shot', id).setActive(true).setVisible(true);
    pizza.body.enable = true;
    pizza.body.reset(this.luigi.x, this.luigi.y);

    this.physics.velocityFromRotation(this.luigi.rotation, PIZZA_SPEED, pizza.body.velocity);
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
    this.waveText.setText(t('hud.wave', { n }));
    this.banner(t('hud.wave', { n }), WAVE_BANNER_MS, '#ffd166');

    this.time.delayedCall(WAVE_BANNER_MS, () => {
      this.time.addEvent({
        delay: this.waveSpec.spawnMs,
        repeat: this.waveSpec.count - 1,
        startAt: this.waveSpec.spawnMs, // first enemy right away
        callback: () => {
          if (this.gameOver) return;
          this.spawnEnemy();
          this.toSpawn--;
        },
      });
    });
  }

  /** Call after any enemy is removed. Wave ends when all spawned and none left. */
  private checkWaveCleared(): void {
    if (this.gameOver || this.toSpawn > 0) return;
    if (this.enemies.countActive(true) > 0) return;

    this.toSpawn = -1; // guard: don't clear the same wave twice
    const bonus = WAVE_CLEAR_BONUS * this.wave;
    this.score += bonus;
    this.updateScore();
    this.banner(t('wave.cleared', { bonus }), WAVE_BREAK_MS - 200, '#80ed99');

    // Step 4: after WAVES_BEFORE_BOSS, spawn the boss here instead. For now waves are endless.
    this.time.delayedCall(WAVE_BREAK_MS, () => !this.gameOver && this.startWave(this.wave + 1));
  }

  private spawnEnemy(): void {
    const { x, y } = this.randomEdgePoint();
    const enemy = this.enemies.get(x, y) as Body | null;
    if (!enemy) return;

    enemy.setActive(true).setVisible(true).setAlpha(1).setScale(1);
    enemy.body.enable = true;
    enemy.body.reset(x, y);
    enemy.setData('speed', Phaser.Math.Between(this.waveSpec.speedMin, this.waveSpec.speedMax));
  }

  /** A point just outside a random edge of the screen. */
  private randomEdgePoint(): { x: number; y: number } {
    const m = 30;
    switch (Phaser.Math.Between(0, 3)) {
      case 0: return { x: Phaser.Math.Between(0, GAME_WIDTH), y: -m };
      case 1: return { x: GAME_WIDTH + m, y: Phaser.Math.Between(0, GAME_HEIGHT) };
      case 2: return { x: Phaser.Math.Between(0, GAME_WIDTH), y: GAME_HEIGHT + m };
      default: return { x: -m, y: Phaser.Math.Between(0, GAME_HEIGHT) };
    }
  }

  private onPizzaHit(pizza: Body, enemy: Body): void {
    if (!pizza.active || !enemy.active) return;
    this.disable(pizza);
    this.defeat(enemy);
    this.score += ENEMY_SCORE;
    this.updateScore();
    this.checkWaveCleared();
  }

  /** Cartoon defeat: the racist poofs into a pigeon that flies away. */
  private defeat(enemy: Body): void {
    const { x, y } = enemy;
    this.disable(enemy);

    const pigeon = this.add.image(x, y, 'pigeon').setDepth(3);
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

  // ---------- Damage & game over ----------

  private onLuigiHit(enemy: Body): void {
    if (!enemy.active || this.gameOver || this.time.now < this.invulnerableUntil) return;

    this.defeat(enemy); // the one that touched you is gone, no double hits
    this.lives--;
    this.hearts[this.lives]?.setVisible(false);
    this.cameras.main.shake(150, 0.01);

    if (this.lives <= 0) {
      this.endGame();
      return;
    }
    this.checkWaveCleared();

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

  private endGame(): void {
    this.gameOver = true;
    this.physics.pause();
    this.luigi.setTint(0x555555);
    this.cameras.main.fadeOut(800, 0, 0, 0);

    const data: GameOverData = { score: this.score, wave: this.wave };
    this.time.delayedCall(900, () => this.scene.start('GameOver', data));
  }

  // ---------- Helpers ----------

  private disable(obj: Body): void {
    obj.setActive(false).setVisible(false);
    obj.body.stop();
    obj.body.enable = false;
  }
}
