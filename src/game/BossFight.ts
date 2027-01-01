import Phaser from 'phaser';
import { music, sfx } from '../audio';
import { BOSS, DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { BossCallbacks, FinalBoss } from '../entities/bosses/FinalBoss';
import { popText, spray } from '../fx';
import { BOSS_BAR_BOTTOM, BossHealthBar } from '../hud/BossHealthBar';
import { STREET_TOP } from './City';
import { t } from '../i18n';
import { addText, fitText } from '../ui';
import type { Body, GameContext, Projectile } from './GameContext';
import { recycle, recycleAll } from './pool';
import { randomKind } from './Waves';

/** Time between the "something big is coming" warning and the boss's arrival. */
const ARRIVAL_DELAY_MS = 2000;

/**
 * The level's final boss fight: creates the boss from the level definition, wires its collisions
 * (pizzas vs armour / body / projectiles), shows its health bar and what it shouts,
 * and celebrates when it falls. Works the same for every boss.
 */
export class BossFight {
  boss?: FinalBoss;
  /** True from the warning on: no more waves. */
  started = false;
  private bar?: BossHealthBar;
  private shoutText?: Phaser.GameObjects.Text;

  constructor(private readonly game: GameContext) {}

  start(): void {
    const { game } = this;
    const { scene, hud } = game;
    this.started = true;
    hud.banner(t('boss.warning'), ARRIVAL_DELAY_MS, '#e63946');
    hud.hideWave();
    sfx.rumble();
    music.play('boss');
    scene.cameras.main.shake(ARRIVAL_DELAY_MS, 0.004);

    scene.time.delayedCall(ARRIVAL_DELAY_MS, () => {
      if (game.isOver) return;
      const def = game.level.boss;
      const boss = def.create(scene, game.player.sprite, this.callbacks());
      boss.avoid = () => [...game.city.propBounds, ...game.vehicles.bounds()];
      this.boss = boss;
      this.addCollisions(boss);
      this.bar = new BossHealthBar(scene, {
        name: t(def.name),
        maxHp: BOSS.hp,
        maxArmor: boss.armor.getLength(),
        armorTexture: boss.style.armorIcon,
      });
      scene.time.delayedCall(1900, () => !game.isOver && hud.banner(t(def.hint), 1500));
    });
  }

  update(time: number): void {
    this.boss?.update(time);
  }

  /** Remove the boss's projectiles in flight (all, or only those matching `filter`). */
  clearShots(filter?: (shot: { x: number; y: number }) => boolean): void {
    if (this.boss) recycleAll(this.boss.shots, filter);
  }

  // ---------- Internals ----------

  /** Minions that come out of the boss himself (the Devil's imps) appear under him, if it's dry. */
  private minionSpot(): { x: number; y: number } | undefined {
    const { boss, game } = this;
    if (!boss || !game.level.boss.minions) return undefined;
    const x = Phaser.Math.Clamp(boss.sprite.x + Phaser.Math.Between(-50, 50), 40, GAME_WIDTH - 40);
    const y = Phaser.Math.Clamp(boss.sprite.y + 80, STREET_TOP + 30, GAME_HEIGHT - 60);
    return game.city.isWater(x, y, 30) ? undefined : { x, y };
  }

  /** What happens in the game when the boss does something. */
  private callbacks(): BossCallbacks {
    const { game } = this;
    const { scene, hud, player, enemies } = game;
    return {
      onSummon: (n) => {
        // Only top up to the cap: the boss is the star of this fight
        const room = BOSS.maxMinions - enemies.count;
        const mix = game.level.boss.minions ?? game.level.enemyMix;
        for (let i = 0; i < Math.min(n, room); i++) enemies.spawn(randomKind(mix), this.minionSpot());
      },
      onExposed: () => hud.banner(t(game.level.boss.exposed ?? 'boss.exposed'), 1400, '#ff006e'),
      onHpChanged: (hp) => this.bar?.setHp(hp),
      onArmorChanged: (n) => this.bar?.setArmor(n),
      onRearm: () => hud.banner(t(game.level.boss.rearm), 1200, '#ffd166'),
      onVolley: (mx, my) => this.shout(mx, my),
      onSlam: (x, y, radius, light) => {
        if (light) {
          // A light hit (a pie, a lick of fire)
          this.boss!.style.shotHitSfx();
          scene.cameras.main.shake(60, 0.004);
          spray(scene, x, y, this.boss!.style.shotBits, { count: 10, speed: 45, duration: 450 });
        } else {
          sfx.slam();
          scene.cameras.main.shake(180, 0.012);
          spray(scene, x, y, ['fx-dust', 'fx-dust', this.boss!.style.shotBits[0]], { count: 16, speed: 60, duration: 500 });
        }
        // Luigi's feet are ~16 px below his centre
        if (Phaser.Math.Distance.Between(player.x, player.y + 16, x, y) < radius) player.hurt({ x, y });
      },
      onScramble: (ms) => player.scramble(ms),
      onDefeated: (x, y) => this.onDefeated(x, y),
    };
  }

  private addCollisions(boss: FinalBoss): void {
    const { game } = this;
    const { scene, player, city } = game;
    const { style } = boss;
    const physics = scene.physics.add;

    // Pizza on an armour piece: it breaks (+points)
    physics.overlap(player.pizzas, boss.armor, (pizza, piece) => {
      const p = piece as Projectile;
      if (!(pizza as Body).active || !p.active) return;
      recycle(pizza as Body);
      spray(scene, p.x, p.y, style.armorBits, { count: 10, speed: 55, spin: true, duration: 600 });
      popText(scene, p.x, p.y - 10, `+${BOSS.armorScore}`, '#f1faee', 14);
      style.armorBreakSfx();
      boss.breakArmor(p);
      game.addScore(BOSS.armorScore);
    });

    // Pizza on a decoy (the Court Jester's copies): it pops
    physics.overlap(player.pizzas, boss.decoys, (pizza, decoy) => {
      const d = decoy as Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
      if (!(pizza as Body).active || !d.active) return;
      recycle(pizza as Body);
      popText(scene, d.x + 30, d.y - 20, `+${BOSS.armorScore}`, '#f1faee', 14);
      game.addScore(BOSS.armorScore);
      boss.hitDecoy(d);
    });

    // Pizza on the body: "tink" while armoured, big hit on the weak spot
    physics.overlap(boss.sprite, player.pizzas, (_boss, pizza) => {
      const pz = pizza as Body;
      if (!pz.active) return;
      recycle(pz);
      if (boss.hitBody()) {
        spray(scene, pz.x, pz.y, ['fx-spark', 'fx-tomato', 'fx-dust'], { count: 24, speed: 90, duration: 700 });
        sfx.bigHit();
        game.hitStop(120);
      } else {
        spray(scene, pz.x, pz.y, ['fx-dust'], { count: 4, speed: 18, duration: 250 });
        sfx.tink();
      }
    });

    // Projectiles: blocked by props (hide behind the monument!), swatted by pizzas, hurt Luigi
    const splat = (shot: Projectile, count: number, speed: number) => {
      spray(scene, shot.x, shot.y, style.shotBits, { count, speed, spin: true });
      recycle(shot);
    };
    physics.overlap(boss.shots, city.obstacles, (shot) => {
      if (!(shot as Projectile).active) return;
      style.shotBlockedSfx?.();
      splat(shot as Projectile, 4, 20);
    });
    physics.overlap(player.pizzas, boss.shots, (pizza, shot) => {
      if (!(pizza as Body).active || !(shot as Projectile).active) return;
      recycle(pizza as Body);
      style.shotHitSfx();
      boss.swatShot(shot as Projectile);
      splat(shot as Projectile, 5, 25);
    });
    physics.overlap(player.sprite, boss.shots, (_luigi, shot) => {
      const s = shot as Projectile;
      if (s.active && player.hurt(s)) recycle(s);
    });
    physics.overlap(player.sprite, boss.sprite, () => player.hurt(boss.sprite));
  }

  /** The boss shouts above its head (false promises, endless lists), one line at a time. */
  private shout(mx: number, my: number): void {
    const { scene } = this.game;
    const text = t(Phaser.Utils.Array.GetRandom(this.game.level.boss.shouts));
    this.shoutText?.destroy();
    const y = Math.max(my - 120, BOSS_BAR_BOTTOM + 16); // never over the boss's name and life bar
    const p = fitText(addText(scene, mx, y, text, 20, '#ffffff'), GAME_WIDTH - 60)
      .setOrigin(0.5)
      .setStroke('#a8203a', 6)
      .setDepth(DEPTH.hud - 1)
      .setScale(0.4)
      .setAngle(Phaser.Math.Between(-6, 6));
    const half = p.width / 2 + 16; // keep the whole line on screen
    p.setX(Phaser.Math.Clamp(mx, half, GAME_WIDTH - half));
    this.shoutText = p;
    scene.tweens.chain({
      targets: p,
      tweens: [
        { scale: 1.1, duration: 160, ease: 'Back.easeOut' },
        { scale: 1, duration: 100 },
        { y: p.y - 30, alpha: 0, duration: 500, delay: 900, ease: 'Quad.easeIn' },
      ],
      onComplete: () => p.destroy(),
    });
  }

  private onDefeated(x: number, y: number): void {
    const { game } = this;
    const { scene } = game;
    const style = this.boss!.style;
    game.city.setColour(1, 1200); // the city is free: full colour
    this.shoutText?.destroy(); // no more lies
    this.bar?.destroy();
    game.addScore(BOSS.score);
    popText(scene, x, y - 40, `+${BOSS.score}`, '#ff9f1c', 32);
    sfx.bossDeath();
    spray(scene, x, y, style.burstBits, { count: 40, speed: 160, spin: true, duration: 1000 });
    scene.cameras.main.shake(400, 0.02);
    scene.cameras.main.flash(300, 255, 255, 255);
    game.enemies.defeatAll(); // the remaining racists give up too

    // The boss bursts into a flock of pigeons and bits of its armour
    for (let i = 0; i < 12; i++) {
      const isPigeon = i % 3 !== 0;
      const bit = scene.add.sprite(x, y, isPigeon ? 'pigeon' : style.debris[i % style.debris.length]).setDepth(DEPTH.fx);
      if (isPigeon) bit.play('pigeon-fly');
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(150, 350);
      scene.tweens.add({
        targets: bit,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 100,
        angle: Phaser.Math.Between(-360, 360),
        alpha: 0,
        duration: 1400,
        ease: 'Quad.easeOut',
        onComplete: () => bit.destroy(),
      });
    }
    scene.time.delayedCall(1500, () => game.endGame(true));
  }
}
