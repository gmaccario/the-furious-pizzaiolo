import Phaser from 'phaser';
import { sfx } from '../audio';
import { RALLY } from '../config';
import { popText, spray } from '../fx';
import { t } from '../i18n';
import { flash } from './animation';
import type { Prop } from './City';
import type { Body, GameContext } from './GameContext';
import { recycle } from './pool';

interface Speaker {
  sprite: Phaser.GameObjects.Image;
  /** What pizzas hit: the whole stack and a margin around its solid foot. */
  zone: Phaser.GameObjects.Zone;
  hp: number;
  /** Knocked out until then (0 = working). */
  brokenUntil: number;
  /** When it sends out its next ring of sound. */
  nextRing: number;
}

/** How the mouth on the stage screen moves while it talks (frames of rally-stage-N). */
const TALK = [1, 2, 1, 0, 1, 2, 2, 1, 0, 1];

/**
 * Washington's rally: speaker stacks beside the stage. From the level's rally wave on, now and
 * then the rally starts: a banner, the speakers pump for RALLY.warnMs (get behind something),
 * then each working speaker blasts a fan of insults at Luigi. RALLY.speakerHp pizzas knock a
 * speaker out (cracked and smoking) for RALLY.repairMs; every speaker is fixed when a wave starts.
 * The rally stops when the boss arrives.
 *
 * While any speaker works, the giant mouth on the stage screen chatters (it shouts faster while
 * the speakers pump) and each working speaker sends out rings of sound; an unplugged one goes
 * quiet, and with every speaker out the mouth shuts.
 */
export class Rally {
  private active = false;
  private readonly speakers: Speaker[] = [];
  private nextRally = 0;
  private warnUntil = 0;
  private bannerShown = false;
  /** After the boss arrives: no more talking, no more sound. */
  private silenced = false;
  private readonly stage?: Prop;
  private stageFrame = 0;

  constructor(private readonly game: GameContext) {
    const def = game.level.rally;
    if (!def) return;
    const { scene, player, city } = game;
    this.stage = city.fixedProp('rally-stage-0');
    const hits = scene.physics.add.staticGroup();
    for (const p of def.speakers) {
      const sprite = scene.add.image(p.x, p.y, 'rally-speaker-0').setOrigin(0.5, 1).setDepth(p.y);
      // A narrow solid foot, well inside the hit zone: pizzas reach the zone before they'd splat on it
      city.addSolid(p.x, p.y, { w: 28, h: 8, lift: 4 });
      const zone = scene.add.zone(p.x, p.y - 24, 46, 76);
      hits.add(zone);
      const speaker: Speaker = { sprite, zone, hp: RALLY.speakerHp, brokenUntil: 0, nextRing: 0 };
      zone.setData('speaker', speaker);
      this.speakers.push(speaker);
    }
    scene.physics.add.overlap(player.pizzas, hits, (pizza, zone) => this.onHit(pizza as Body, (zone as Phaser.GameObjects.Zone).getData('speaker') as Speaker));
  }

  /** Called when a wave starts (and when the game skips straight to the boss). */
  onWaveStart(wave: number): void {
    const def = this.game.level.rally;
    if (!def) return;
    for (const s of this.speakers) this.repair(s);
    if (this.active || wave < def.fromWave) return;
    this.active = true;
    this.nextRally = -1; // set on the next update: the scene clock may not be running yet
  }

  /** The boss is here: the rally is over (the speakers fall silent). */
  stop(): void {
    this.active = false;
    this.warnUntil = 0;
    this.silenced = true;
    this.setStageFrame(0);
  }

  update(time: number): void {
    for (const s of this.speakers) if (s.brokenUntil && time >= s.brokenUntil) this.repair(s);
    this.sound(time);
    if (!this.active || this.game.isOver) {
      this.idleLook();
      return;
    }
    if (this.nextRally < 0) this.nextRally = time + 4000;
    if (this.warnUntil === 0 && time >= this.nextRally) {
      if (!this.working().length) {
        this.nextRally = time + 1500; // all knocked out: try again in a moment
        return;
      }
      this.warnUntil = time + RALLY.warnMs;
      if (!this.bannerShown || Math.random() < 0.35) this.game.hud.banner(t('rally.banner'), RALLY.warnMs, '#ff9f9f');
      this.bannerShown = true;
      sfx.micSqueal();
    }
    if (this.warnUntil > 0) {
      // Pumping: the cones push out, faster and faster
      const frame = Math.floor(time / (time > this.warnUntil - 500 ? 70 : 140)) % 2;
      for (const s of this.working()) s.sprite.setTexture(`rally-speaker-${frame}`);
      if (time >= this.warnUntil) {
        this.warnUntil = 0;
        this.nextRally = time + Phaser.Math.Between(...RALLY.everyMs);
        this.volley();
      }
      return;
    }
    this.idleLook();
  }

  // ---------- Internals ----------

  /** The mouth on the screen and the rings out of the speakers, while any speaker works. */
  private sound(time: number): void {
    if (!this.game.level.rally) return;
    const live = this.working();
    if (this.silenced || this.game.isOver || !live.length) {
      this.setStageFrame(0);
      return;
    }
    const pumping = this.warnUntil > 0;
    this.setStageFrame(pumping ? 1 + (Math.floor(time / 70) % 2) : TALK[Math.floor(time / RALLY.mouthMs) % TALK.length]);
    for (const s of live) {
      if (time < s.nextRing) continue;
      s.nextRing = time + (pumping ? RALLY.ringPumpMs : RALLY.ringMs);
      this.ring(s, pumping);
    }
  }

  private setStageFrame(frame: number): void {
    if (!this.stage || frame === this.stageFrame) return;
    this.stageFrame = frame;
    this.stage.grey.setTexture(`rally-stage-${frame}-grey`);
    this.stage.colour.setTexture(`rally-stage-${frame}`);
  }

  /** A ring of sound out of one of the speaker's cones: it grows and fades. */
  private ring(s: Speaker, pumping: boolean): void {
    const { scene } = this.game;
    const cone = Phaser.Math.Between(0, 1) ? 46 : 18; // the upper or lower cone
    const ring = scene.add
      .image(s.sprite.x, s.sprite.y - cone, 'sound-ring')
      .setDepth(s.sprite.y + 1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.6)
      .setAlpha(0.9);
    scene.tweens.add({
      targets: ring,
      scale: pumping ? 2.8 : 2.1,
      alpha: 0,
      duration: pumping ? 480 : 800,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private working(): Speaker[] {
    return this.speakers.filter((s) => !s.brokenUntil);
  }

  private idleLook(): void {
    for (const s of this.working()) if (s.sprite.texture.key !== 'rally-speaker-0') s.sprite.setTexture('rally-speaker-0');
  }

  /** Each working speaker blasts a fan of insults at Luigi. */
  private volley(): void {
    const { player, enemies, scene } = this.game;
    if (player.hidden) return;
    for (const s of this.working()) {
      const from = { x: s.sprite.x, y: s.sprite.y - 26 }; // the lower cabinet: clear of the stage behind
      const aim = Phaser.Math.Angle.Between(from.x, from.y, player.x, player.y);
      const spread = Phaser.Math.DegToRad(RALLY.spreadDeg);
      for (let i = 0; i < RALLY.volley; i++) {
        const a = aim - spread / 2 + (spread * i) / Math.max(1, RALLY.volley - 1);
        // From just in front of the cabinet, clear of the speaker's own solid base
        enemies.shoutFrom(from.x + Math.cos(a) * 40, from.y + Math.sin(a) * 40, a);
      }
      scene.tweens.add({ targets: s.sprite, scaleX: 1.12, scaleY: 0.92, duration: 90, yoyo: true });
    }
    sfx.micWave();
    scene.cameras.main.shake(120, 0.003);
  }

  private onHit(pizza: Body, s: Speaker): void {
    if (!pizza.active) return;
    const { scene } = this.game;
    recycle(pizza);
    spray(scene, pizza.x, pizza.y, ['fx-tomato', 'fx-cheese'], { count: 6, speed: 30, duration: 300 });
    if (s.brokenUntil) {
      sfx.tink();
      return;
    }
    s.hp--;
    flash(scene, s.sprite, 0xffffff, 80);
    if (s.hp > 0) {
      sfx.hit();
      return;
    }
    // Knocked out: cracked, tilted, smoking, silent
    s.brokenUntil = scene.time.now + RALLY.repairMs;
    s.sprite.setTexture('rally-speaker-2').setAngle(Phaser.Math.Between(0, 1) ? 6 : -6);
    spray(scene, s.sprite.x, s.sprite.y - 30, ['fx-spark', 'fx-dust', 'fx-dust'], { count: 14, speed: 50 });
    popText(scene, s.sprite.x, s.sprite.y - 70, t('rally.knocked'), '#80ed99', 14);
    sfx.crash();
    this.game.addScore(RALLY.score);
    const smoke = scene.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        if (!s.brokenUntil) return smoke.remove();
        spray(scene, s.sprite.x, s.sprite.y - 50, ['fx-steam'], { count: 1, speed: 12, duration: 700, angle: -Math.PI / 2, spread: 0.5 });
      },
    });
  }

  private repair(s: Speaker): void {
    if (!s.brokenUntil && s.hp === RALLY.speakerHp) return;
    s.brokenUntil = 0;
    s.hp = RALLY.speakerHp;
    s.sprite.setTexture('rally-speaker-0').setAngle(0).setDepth(s.sprite.y);
    spray(this.game.scene, s.sprite.x, s.sprite.y - 30, ['fx-spark'], { count: 4, speed: 20, duration: 300 });
  }
}
