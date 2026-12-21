import Phaser from 'phaser';
import { music, sfx } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../i18n';
import { currentLevel } from '../levels';
import { addText } from '../ui';

/** Where the text plane meets the horizon, and where it starts at the bottom of the screen. */
const HORIZON_Y = 30;
const BASE_Y = GAME_HEIGHT;
/** Distance of the eye from the screen (in plane units): bigger = flatter perspective. */
const FOCAL = 420;
/** Plane units between two lines, and how fast the text moves away. */
const LINE_GAP = 26;
const SPEED = 64;
/** Characters per line (the pixel font is monospace). */
const WRAP = 34;
const YELLOW = '#ffe81f';
const BLUE = '#4bd5ee';
const INTRO_MS = 3500;
const LOGO_MS = 6000;

interface Line {
  text: Phaser.GameObjects.Text;
  /** Where it sits on the text plane, behind the first line. */
  offset: number;
}

/**
 * The story so far, as a classic space-opera opening crawl (an original parody): a blue line,
 * the game title shrinking into the stars, then yellow text receding in perspective.
 * Shown before a level when you start it from the menu or move on to the next city.
 * Any key or click skips it.
 */
export class CrawlScene extends Phaser.Scene {
  private lines: Line[] = [];
  private startAt = 0;
  private done = false;

  constructor() {
    super('Crawl');
  }

  create(): void {
    this.done = false;
    this.lines = [];
    music.stop();
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000).setOrigin(0);
    this.drawStars();

    const intro = currentLevel().intro;
    const cx = GAME_WIDTH / 2;

    // 1. "Not so long ago…" in blue
    const blue = addText(this, cx, GAME_HEIGHT / 2, t('crawl.intro'), 16, BLUE).setOrigin(0.5).setAlpha(0);
    blue.setAlign('center').setLineSpacing(10);
    this.tweens.chain({
      targets: blue,
      tweens: [
        { alpha: 1, duration: 700 },
        { alpha: 0, duration: 700, delay: INTRO_MS - 1400 },
      ],
    });

    // 2. The title, huge, shrinking away into the stars (with the fanfare)
    this.time.delayedCall(INTRO_MS, () => {
      sfx.fanfare();
      const logo = addText(this, cx, GAME_HEIGHT / 2, t('game.title').toUpperCase(), 32, YELLOW).setOrigin(0.5);
      logo.setStroke('#000000', 2).setScale(3.2);
      this.tweens.add({ targets: logo, scale: 0.05, alpha: 0, duration: LOGO_MS, ease: 'Quad.easeIn', onComplete: () => logo.destroy() });
      this.startCrawl([t(intro.episode), t(intro.title), '', ...wrap(t(intro.body), WRAP)]);
    });

    const hint = addText(this, GAME_WIDTH - 12, GAME_HEIGHT - 20, t('crawl.skip'), 8, '#777777').setOrigin(1, 0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 800, yoyo: true, repeat: -1 });

    // Skip: any key or click (after a moment, so the key that started the game doesn't skip it)
    this.time.delayedCall(600, () => {
      this.input.keyboard!.on('keydown', (e: KeyboardEvent) => !e.repeat && this.finish());
      this.input.once('pointerdown', () => this.finish());
    });
  }

  update(time: number): void {
    if (!this.startAt || this.done) return;
    const travelled = ((time - this.startAt) / 1000) * SPEED;
    let visible = false;
    for (const { text, offset } of this.lines) {
      const z = travelled - offset; // 0 = at the bottom edge, growing as it moves away
      const s = FOCAL / (FOCAL + z);
      const y = HORIZON_Y + (BASE_Y - HORIZON_Y) * s;
      if (z < -LINE_GAP * 2 || y > GAME_HEIGHT + 30) {
        text.setVisible(false); // not on screen yet
        visible = true;
        continue;
      }
      // Fade out far away, near the horizon
      const alpha = Phaser.Math.Clamp((s - 0.16) / 0.18, 0, 1);
      text.setVisible(alpha > 0).setPosition(GAME_WIDTH / 2, y).setScale(s * 1.25).setAlpha(alpha);
      if (alpha > 0) visible = true;
    }
    if (!visible) this.finish(); // the last line has gone
  }

  private startCrawl(rows: string[]): void {
    this.startAt = this.time.now;
    rows.forEach((row, i) => {
      const isTitle = i < 2;
      const text = addText(this, GAME_WIDTH / 2, GAME_HEIGHT + 40, row, 16, YELLOW).setOrigin(0.5).setVisible(false);
      if (isTitle) text.setStroke('#000000', 1);
      this.lines.push({ text, offset: i * LINE_GAP });
    });
  }

  private drawStars(): void {
    const g = this.add.graphics();
    const rand = new Phaser.Math.RandomDataGenerator(['luigi']);
    for (let i = 0; i < 220; i++) {
      const bright = rand.frac();
      g.fillStyle(0xffffff, 0.3 + bright * 0.7).fillRect(rand.between(0, GAME_WIDTH), rand.between(0, GAME_HEIGHT), bright > 0.9 ? 2 : 1, bright > 0.9 ? 2 : 1);
    }
  }

  private finish(): void {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.time.delayedCall(420, () => this.scene.start('Game'));
  }
}

/** Word-wrap to `width` characters; blank lines between paragraphs. */
export function wrap(text: string, width: number): string[] {
  const rows: string[] = [];
  text.split('\n\n').forEach((paragraph, p) => {
    if (p > 0) rows.push('');
    let row = '';
    for (const word of paragraph.split(/\s+/)) {
      if (row && row.length + 1 + word.length > width) {
        rows.push(row);
        row = word;
      } else {
        row = row ? `${row} ${word}` : word;
      }
    }
    if (row) rows.push(row);
  });
  return rows;
}
