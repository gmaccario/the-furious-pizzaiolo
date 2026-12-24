import Phaser from 'phaser';
import { sfx } from '../audio';
import { CASSEURS, ENEMY_KINDS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { popText, spray } from '../fx';
import { t, type TextKey } from '../i18n';
import { numberedKeys } from '../levels/types';
import { animateCharacter } from './animation';
import { STREET_TOP } from './City';
import { dazeInBrawl } from './enemies/behaviors';
import { stateOf } from './enemies/EnemyState';
import type { Body, GameContext } from './GameContext';
import { activeMembers, recycle, takeFrom } from './pool';

const LEADER_SHOUTS: TextKey[] = numberedKeys('casseur.shout.', 6);

interface Barricade {
  x: number;
  y: number;
  until: number;
  image: Phaser.GameObjects.Sprite;
}

/**
 * Paris's casseurs: not Haters, a chaotic third side, outside the waves. From CASSEURS.fromWave,
 * now and then a band of them runs across the square, Le Révolutionnaire in front shouting.
 * Riot cops in their way get into a brawl and are left dizzy. Halfway across they throw up a
 * burning barricade: it hurts Luigi and burns racists who walk into it. They barge Luigi aside
 * (no harm done); a pizza sends one packing.
 */
export class Casseurs {
  readonly group: Phaser.Physics.Arcade.Group;
  private barricades: Barricade[] = [];
  private nextRun = Number.POSITIVE_INFINITY;
  private readonly enabled: boolean;

  constructor(private readonly game: GameContext) {
    const { scene, player } = game;
    this.enabled = !!game.level.casseurs;
    this.group = scene.physics.add.group({ defaultKey: 'casseur-side-0', maxSize: 12 });
    if (!this.enabled) return;
    scene.physics.add.overlap(player.pizzas, this.group, (pizza, c) => this.onPizza(pizza as Body, c as Body));
    scene.physics.add.overlap(player.sprite, this.group, (_luigi, c) => this.barge(c as Body));
  }

  /** Called when a wave starts: the first band comes a while after. */
  onWaveStart(wave: number): void {
    if (!this.enabled || wave < CASSEURS.fromWave || Number.isFinite(this.nextRun)) return;
    this.nextRun = this.game.scene.time.now + Phaser.Math.Between(6000, 12000);
  }

  update(time: number): void {
    if (!this.enabled) return;
    const { game } = this;
    if (!game.isOver && !game.bossFight.started && time >= this.nextRun) {
      this.run();
      this.nextRun = time + Phaser.Math.Between(...CASSEURS.everyMs);
    }
    this.updateRunners(time);
    this.updateBarricades(time);
  }

  // ---------- A band runs across ----------

  private run(): void {
    const { scene } = this.game;
    const fromLeft = Math.random() < 0.5;
    const dir = fromLeft ? 1 : -1;
    const y = Phaser.Math.Between(STREET_TOP + 50, GAME_HEIGHT - 50);
    const n = Phaser.Math.Between(...CASSEURS.count);
    // Where the barricade goes up: somewhere in the middle part of the square
    const dropX = Phaser.Math.Between(GAME_WIDTH * 0.25, GAME_WIDTH * 0.75);
    for (let i = 0; i < n; i++) {
      const x = fromLeft ? -30 - i * 34 : GAME_WIDTH + 30 + i * 34;
      const c = takeFrom<Body>(this.group, x, y + Phaser.Math.Between(-26, 26));
      if (!c) break;
      const leader = i === 0;
      c.setData('look', leader ? 'revolutionary' : 'casseur').setData('dir', dir).setData('drop', i === 1 ? dropX : undefined);
      c.setData('wobble', Math.random() * 1000).setData('barged', false);
      c.setAlpha(1).setScale(1).clearTint();
      c.body.setSize(20, 30).setOffset(6, 8);
      c.setVelocity(dir * CASSEURS.speed * Phaser.Math.FloatBetween(0.9, 1.1), 0);
    }
    sfx.rumbleBy();
    scene.time.delayedCall(900, () => this.leaderShouts());
  }

  private leaderShouts(): void {
    const leader = activeMembers<Body>(this.group).find((c) => c.getData('look') === 'revolutionary');
    if (!leader || this.game.isOver) return;
    const x = Phaser.Math.Clamp(leader.x, 120, GAME_WIDTH - 120);
    popText(this.game.scene, x, leader.y - 46, t(Phaser.Utils.Array.GetRandom(LEADER_SHOUTS)), '#ff8fa3', 12);
  }

  private updateRunners(time: number): void {
    const { enemies } = this.game;
    for (const c of activeMembers<Body>(this.group)) {
      const dir = c.getData('dir') as number;
      // A little zig-zag as they run
      c.body.velocity.y = Math.sin((time + (c.getData('wobble') as number)) / 160) * 40;
      animateCharacter(c, c.getData('look') as string, dir > 0 ? 0 : Math.PI, true);
      c.setDepth(c.y);
      const drop = c.getData('drop') as number | undefined;
      if (drop !== undefined && (dir > 0 ? c.x >= drop : c.x <= drop)) {
        c.setData('drop', undefined);
        this.buildBarricade(c.x, c.y + 18);
      }
      if ((dir > 0 && c.x > GAME_WIDTH + 60) || (dir < 0 && c.x < -60)) recycle(c);
      // Brawl with any riot cop they run into
      for (const e of enemies.active()) {
        if (ENEMY_KINDS[enemies.kindOf(e)].behavior !== 'shield') continue;
        if (Phaser.Math.Distance.Between(c.x, c.y, e.x, e.y) < CASSEURS.brawlRange) {
          const s = stateOf(e);
          if (s.mode === 'recover') continue;
          dazeInBrawl(this.game, e, s, CASSEURS.brawlStunMs);
          popText(this.game.scene, (c.x + e.x) / 2, c.y - 50, t('casseur.brawl'), '#ffd166', 16);
          sfx.hit();
        }
      }
    }
  }

  /** A pizza: that one has had enough and runs home (to his parents). */
  private onPizza(pizza: Body, c: Body): void {
    if (!pizza.active || !c.active) return;
    recycle(pizza);
    spray(this.game.scene, c.x, c.y, ['fx-tomato', 'fx-cheese'], { count: 8, speed: 40 });
    popText(this.game.scene, c.x, c.y - 30, `+${CASSEURS.score}`, '#ffd166', 14);
    this.game.addScore(CASSEURS.score);
    this.game.enemies.defeat(c); // poof, pigeon
  }

  /** Running into Luigi: shoved aside, no harm done. */
  private barge(c: Body): void {
    const { player } = this.game;
    if (!c.active || player.hidden || player.isInvulnerable) return;
    if (c.getData('barged')) return;
    c.setData('barged', true); // once per casseur
    const dir = c.getData('dir') as number;
    player.knockBack({ x: player.x - dir * 20, y: player.y - (c.y - player.y) });
    spray(this.game.scene, player.x, player.y, ['fx-dust'], { count: 6, speed: 25 });
  }

  // ---------- Burning barricades ----------

  private buildBarricade(x: number, y: number): void {
    const { scene } = this.game;
    const image = scene.add.sprite(x, y, 'barricade-0').setOrigin(0.5, 0.85).setDepth(y).play('barricade-burn');
    image.setScale(0.2);
    scene.tweens.add({ targets: image, scale: 1, duration: 260, ease: 'Back.easeOut' });
    spray(scene, x, y - 10, ['fx-fire', 'fx-dust', 'fx-spark'], { count: 14, speed: 50, duration: 500 });
    sfx.fireWhoosh();
    this.barricades.push({ x, y, until: scene.time.now + CASSEURS.barricadeMs, image });
  }

  private updateBarricades(time: number): void {
    const { game } = this;
    const { player, enemies } = game;
    const R = CASSEURS.barricadeRadius;
    const inFire = (x: number, y: number, b: Barricade) => ((x - b.x) / R) ** 2 + ((y - b.y) / (R * 0.6)) ** 2 <= 1;
    for (const b of [...this.barricades]) {
      if (time >= b.until) {
        this.barricades = this.barricades.filter((o) => o !== b);
        game.scene.tweens.add({ targets: b.image, alpha: 0, scale: 0.8, duration: 500, onComplete: () => b.image.destroy() });
        continue;
      }
      if (Math.random() < 0.3) spray(game.scene, b.x + Phaser.Math.Between(-16, 16), b.y - 30, ['fx-fire', 'fx-dust'], { count: 1, speed: 25, angle: -Math.PI / 2, spread: 0.4, duration: 500 });
      const feet = player.feet;
      if (!player.hidden && inFire(feet.x, feet.y, b)) player.hurt({ x: b.x, y: b.y });
      for (const e of enemies.active()) {
        if (!inFire(e.x, e.y + 18, b)) continue;
        popText(game.scene, e.x, e.y - 30, t('casseur.burn'), '#ff9f1c', 14);
        game.killEnemy(e, 'traffic');
        game.waves.checkCleared();
      }
    }
  }

  /** Everything off the square (level over). */
  clear(): void {
    for (const c of activeMembers<Body>(this.group)) recycle(c);
    for (const b of this.barricades) b.image.destroy();
    this.barricades = [];
  }
}
