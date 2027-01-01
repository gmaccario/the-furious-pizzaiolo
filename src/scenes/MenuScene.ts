import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { cycleLang, t } from '../i18n';
import { getBestScore } from '../storage';
import { music } from '../audio';
import { addMenu, addText, bindMuteKey, onConfirm } from '../ui';
import { isTouch } from '../touch';
import { continueGame, firstLevel, LEVELS, levelEntryScene, savedGame, startNewGame } from '../levels';
import type { LevelId } from '../levels/types';
import { ART_SCALE } from '../config';
import { MAP_PLACES, MAP_W, mapPoint } from '../art/map';
import { centreArena } from '../screen';

/**
 * Title screen: Luigi next to a map of Europe with his route through the cities (the ones already
 * freed ticked). Start, or with a saved game: continue / new game. Language (L), sound (V).
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    centreArena(this); // phones: the arena in the middle of the wider screen
    const cx = GAME_WIDTH / 2;
    const first = firstLevel();
    const save = savedGame();
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1d1a2b).setOrigin(0);
    addText(this, cx, 52, t('game.title'), 52, '#ffd166').setOrigin(0.5);

    this.drawMap(20, 96, save?.level.id ?? first.id);

    // Luigi on his own, breathing, ready to go
    const lx = 760;
    this.add.ellipse(lx, 352, 96, 18, 0x000000, 0.35);
    const luigi = this.add.image(lx, 352, 'luigi-down-0').setOrigin(0.5, 1).setScale(4);
    this.tweens.add({ targets: luigi, scaleY: 4.12, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    if (save) {
      addMenu(this, lx, 388, [
        { label: t(save.bossScore === undefined ? 'menu.continue' : 'menu.continueBoss', { city: t(save.level.name) }), action: () => continueGame() && this.scene.start('Game') },
        { label: t('menu.newGame'), action: () => this.newGame() },
      ], 150);
      addText(this, lx, 466, t('menu.saved', { score: save.bossScore ?? save.score }), 15, '#ffd166').setOrigin(0.5);
    } else {
      const start = addText(this, lx, 400, t(isTouch() ? 'menu.startTap' : 'menu.start'), 18).setOrigin(0.5);
      start.setWordWrapWidth(380).setAlign('center');
      this.tweens.add({ targets: start, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
      const best = getBestScore();
      if (best > 0) addText(this, lx, 440, t('menu.best', { score: best }), 18, '#ffd166').setOrigin(0.5);
      onConfirm(this, () => this.newGame(), 150);
    }

    const touch = isTouch();
    addText(this, cx, GAME_HEIGHT - 50, t(touch ? 'menu.touchControls' : 'hud.controls'), 14).setOrigin(0.5);
    const lang = addText(this, cx, GAME_HEIGHT - 26, t(touch ? 'menu.languageTap' : 'menu.language', { lang: t('lang.name') }), 14)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const switchLang = () => {
      cycleLang();
      this.scene.restart(); // redraw all text in the new language
    };
    this.input.keyboard!.on('keydown-L', switchLang);
    lang.on('pointerdown', switchLang);

    music.play('level');
    bindMuteKey(this);
  }

  /** First city, score from zero, the story first. */
  private newGame(): void {
    startNewGame();
    this.scene.start(levelEntryScene());
  }

  /** The map, Luigi's route from home through the cities (dots appear one by one), a pin per city. */
  private drawMap(x0: number, y0: number, startId: LevelId): void {
    this.add.image(x0, y0, 'title-map').setOrigin(0);
    const at = (id: LevelId | 'home') => {
      const p = mapPoint(...MAP_PLACES[id]);
      return { x: x0 + p.x * ART_SCALE, y: y0 + p.y * ART_SCALE };
    };
    // Cities in play order, following each level's `next`
    const route: LevelId[] = [];
    for (let id: LevelId | undefined = 'rome'; id; id = LEVELS[id].next) route.push(id);

    const stops = [at('home'), ...route.map(at)];
    let delay = 300;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1];
      const b = stops[i];
      const n = Math.max(2, Math.round(Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) / 10));
      for (let k = 1; k < n; k++) {
        const dot = this.add.rectangle(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, 4, 4, 0xc1121f).setAlpha(0);
        this.tweens.add({ targets: dot, alpha: 1, duration: 120, delay });
        delay += 45;
      }
    }

    const pin = (p: { x: number; y: number }, label: string, color: number, pulse: boolean, done = false) => {
      const ring = this.add.circle(p.x, p.y, 7, color).setStrokeStyle(2, 0xffffff);
      if (done) {
        // A tick: freed already
        const g = this.add.graphics().lineStyle(2, 0xffffff);
        g.lineBetween(p.x - 3, p.y, p.x - 1, p.y + 3);
        g.lineBetween(p.x - 1, p.y + 3, p.x + 4, p.y - 3);
      }
      if (pulse) this.tweens.add({ targets: ring, scale: 1.5, duration: 500, yoyo: true, repeat: -1 });
      const right = p.x < x0 + (MAP_W * ART_SCALE) / 2 + 60;
      const tag = addText(this, p.x + (right ? 12 : -12), p.y, label, 15).setOrigin(right ? 0 : 1, 0.5);
      tag.setStroke('#1b1b1f', 4);
      // Crowded (Berlin's label would sit on Amsterdam's): above the pin instead
      if (tags.some((other) => Phaser.Geom.Rectangle.Overlaps(other.getBounds(), tag.getBounds()))) {
        tag.setOrigin(0.5, 1).setPosition(p.x, p.y - 10);
      }
      tags.push(tag);
    };
    const tags: Phaser.GameObjects.Text[] = [];
    pin(at('home'), t('map.home'), 0x2a9d8f, false);
    for (const id of route) {
      const done = route.indexOf(id) < route.indexOf(startId); // freed already
      pin(at(id), t(done ? LEVELS[id].name : (LEVELS[id].mapLabel ?? LEVELS[id].name)), done ? 0x2d6a4f : id === startId ? 0xffd166 : 0xc1121f, id === startId, done);
    }
  }
}
