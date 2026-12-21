import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  PIZZA_COOLDOWN_MS,
  PIZZA_LIFETIME_MS,
  PIZZA_SPEED,
  PLAYER_SPEED,
} from '../config';
import { t } from '../i18n';

type Keys = Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;

export class GameScene extends Phaser.Scene {
  private luigi!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private pizzas!: Phaser.Physics.Arcade.Group;
  private keys!: Keys;
  private lastShot = 0;

  constructor() {
    super('Game');
  }

  create(): void {
    this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'floor').setOrigin(0);

    this.luigi = this.physics.add.sprite(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'luigi');
    this.luigi.setCollideWorldBounds(true);

    this.pizzas = this.physics.add.group({ defaultKey: 'pizza', maxSize: 30 });

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    }) as Keys;

    this.add
      .text(12, 10, `${t('game.title')} — ${t('level.rome')}`, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#ffffff',
      })
      .setShadow(2, 2, '#000', 0);
    this.add
      .text(12, GAME_HEIGHT - 28, t('hud.controls'), {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffffff',
      })
      .setShadow(2, 2, '#000', 0);
  }

  update(time: number): void {
    this.move();
    this.aim();

    if (this.input.activePointer.isDown && time - this.lastShot > PIZZA_COOLDOWN_MS) {
      this.throwPizza(time);
    }
  }

  private move(): void {
    const dir = new Phaser.Math.Vector2(
      Number(this.keys.right.isDown) - Number(this.keys.left.isDown),
      Number(this.keys.down.isDown) - Number(this.keys.up.isDown),
    ).normalize(); // diagonal isn't faster

    this.luigi.setVelocity(dir.x * PLAYER_SPEED, dir.y * PLAYER_SPEED);
  }

  private aim(): void {
    const p = this.input.activePointer;
    this.luigi.rotation = Phaser.Math.Angle.Between(this.luigi.x, this.luigi.y, p.worldX, p.worldY);
  }

  private throwPizza(time: number): void {
    const pizza = this.pizzas.get(this.luigi.x, this.luigi.y) as
      | Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
      | null;
    if (!pizza) return; // pool exhausted

    this.lastShot = time;
    pizza.setActive(true).setVisible(true);
    pizza.body.enable = true;

    this.physics.velocityFromRotation(this.luigi.rotation, PIZZA_SPEED, pizza.body.velocity);
    pizza.setAngularVelocity(720); // the spin

    this.time.delayedCall(PIZZA_LIFETIME_MS, () => this.recycle(pizza));
  }

  private recycle(pizza: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody): void {
    if (!pizza.active) return;
    pizza.setActive(false).setVisible(false);
    pizza.body.stop();
    pizza.body.enable = false;
  }
}
