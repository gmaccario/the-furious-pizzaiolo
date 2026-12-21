import Phaser from 'phaser';
import { music, sfx } from '../audio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../i18n';
import { currentLevel } from '../levels';
import { addText } from '../ui';

/** The postcard, centred on the table (screen px). */
const CARD = { w: 860, h: 470 };
/** The letter's column on the back of the card, and how fast it is written. */
const LETTER = { x: 34, y: 24, wrap: 30, lineGap: 3 }; // up to 22 lines fit
const TYPE_CHARS_PER_S = 45;
const FRONT_MS = 2600;
const INK = '#23368a';
const PAPER = 0xf4ecd8;

type Step = 'front' | 'writing' | 'done';

/**
 * The story before each city, as a postcard Luigi sends home: on a pizzeria tablecloth, the
 * front ("Saluti da Roma!" over the city's square) flips over and his letter to Mamma writes
 * itself out, next to a stamp, a postmark and her address. A key or click moves on one step:
 * flip → finish the letter → play.
 */
export class StoryScene extends Phaser.Scene {
  private step: Step = 'front';
  private front!: Phaser.GameObjects.Container;
  private back!: Phaser.GameObjects.Container;
  private letter!: Phaser.GameObjects.Text;
  private fullText = '';
  private typed = 0;
  private hint!: Phaser.GameObjects.Text;

  constructor() {
    super('Story');
  }

  create(): void {
    this.step = 'front';
    this.typed = 0;
    music.stop();
    const level = currentLevel();
    this.drawTablecloth();
    this.front = this.buildFront(level.background, t(level.intro.heading));
    this.back = this.buildBack(level.name);
    this.back.setVisible(false).setScale(0, 1);
    this.fullText = wrap(t(level.intro.letter), LETTER.wrap).join('\n');

    // The card slides onto the table
    this.front.setY(GAME_HEIGHT + CARD.h).setAngle(-6);
    this.tweens.add({ targets: this.front, y: GAME_HEIGHT / 2, angle: -2, duration: 700, ease: 'Back.easeOut' });
    sfx.postcard();
    this.time.delayedCall(FRONT_MS, () => this.step === 'front' && this.flip());

    this.hint = addText(this, GAME_WIDTH - 10, GAME_HEIGHT - 10, t('story.skip'), 8, '#ffffff').setOrigin(1, 1);
    this.hint.setStroke('#000000', 3);
    this.tweens.add({ targets: this.hint, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });

    // One step per key / click (after a moment, so the key that started the game doesn't count)
    this.time.delayedCall(500, () => {
      this.input.keyboard!.on('keydown', (e: KeyboardEvent) => !e.repeat && this.next());
      this.input.on('pointerdown', () => this.next());
    });
  }

  update(_time: number, delta: number): void {
    if (this.step !== 'writing') return;
    const before = Math.floor(this.typed);
    this.typed = Math.min(this.fullText.length, this.typed + (delta / 1000) * TYPE_CHARS_PER_S);
    const now = Math.floor(this.typed);
    if (now === before) return;
    this.letter.setText(this.fullText.slice(0, now));
    if (now % 3 === 0 && this.fullText[now - 1] !== ' ') sfx.penTick();
    if (now >= this.fullText.length) this.step = 'done';
  }

  private next(): void {
    if (this.step === 'front') this.flip();
    else if (this.step === 'writing') {
      this.typed = this.fullText.length;
      this.letter.setText(this.fullText);
      this.step = 'done';
    } else this.play();
  }

  /** Turn the card over: squash the front to nothing, then open the back. */
  private flip(): void {
    this.step = 'writing';
    this.tweens.killTweensOf(this.front);
    sfx.flip();
    this.tweens.add({
      targets: this.front,
      scaleX: 0,
      duration: 180,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.front.setVisible(false);
        this.back.setVisible(true);
        this.tweens.add({ targets: this.back, scaleX: 1, duration: 180, ease: 'Sine.easeOut' });
      },
    });
  }

  private play(): void {
    this.step = 'done';
    this.input.removeAllListeners();
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.time.delayedCall(370, () => this.scene.start('Game'));
  }

  // ---------- Drawing ----------

  /** Red-and-white checks, like every pizzeria table. */
  private drawTablecloth(): void {
    const g = this.add.graphics();
    const S = 40;
    for (let y = 0; y < GAME_HEIGHT; y += S)
      for (let x = 0; x < GAME_WIDTH; x += S) {
        const red = ((x + y) / S) % 2 === 0;
        g.fillStyle(red ? 0xc8102e : 0xf4efe6).fillRect(x, y, S, S);
      }
    // Woven threads where the colours cross
    g.fillStyle(0xe58a96, 0.5);
    for (let k = S / 2; k < GAME_WIDTH; k += S) g.fillRect(k - 1, 0, 2, GAME_HEIGHT);
    for (let k = S / 2; k < GAME_HEIGHT; k += S) g.fillRect(0, k - 1, GAME_WIDTH, 2);
  }

  /** The picture side: the city's square, a white border, big retro "SALUTI DA …" letters. */
  private buildFront(background: string, heading: string): Phaser.GameObjects.Container {
    const { w, h } = CARD;
    const border = this.add.rectangle(0, 0, w, h, 0xfbf7ee).setStrokeStyle(2, 0x9c917e);
    const photo = this.add.image(0, 0, background).setDisplaySize(w - 28, h - 28);
    const title = addText(this, 0, -h / 2 + 70, heading, 32, '#ffd166').setOrigin(0.5);
    title.setStroke('#a8203a', 10).setShadow(4, 4, '#1b1b1f', 0, true, true);
    return this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2, [this.shadow(), border, photo, title]);
  }

  /** The writing side: letter on the left, stamp, postmark and address on the right. */
  private buildBack(cityName: Parameters<typeof t>[0]): Phaser.GameObjects.Container {
    const { w, h } = CARD;
    const left = -w / 2;
    const top = -h / 2;
    const paper = this.add.rectangle(0, 0, w, h, PAPER).setStrokeStyle(2, 0x9c917e);
    const divider = this.add.rectangle(left + w * 0.62, 0, 2, h - 60, 0xb9ae98);
    this.letter = addText(this, left + LETTER.x, top + LETTER.y, '', 16, INK).setLineSpacing(LETTER.lineGap);

    // Stamp: perforated edge, a pizza, the value
    const sx = w / 2 - 70;
    const sy = top + 78;
    const stampEdge = this.add.rectangle(sx, sy, 86, 104, 0xffffff).setStrokeStyle(2, 0xd8cfbd);
    const stampInk = this.add.rectangle(sx, sy, 72, 90, 0x2a9d8f);
    const pizza = this.add.image(sx, sy - 6, 'pizza').setScale(2.6);
    const value = addText(this, sx, sy + 32, 'L. 500', 8, '#ffffff').setOrigin(0.5);
    // Postmark: two rings with the city, a few wavy cancel lines
    const pm = this.add.graphics();
    pm.lineStyle(2, 0x3d3d55, 0.75).strokeCircle(sx - 62, sy + 22, 34).strokeCircle(sx - 62, sy + 22, 24);
    for (let i = 0; i < 4; i++) {
      const y = sy + 6 + i * 10;
      pm.beginPath();
      for (let x = 0; x <= 90; x += 6) pm.lineTo(sx - 20 + x, y + Math.sin(x / 9) * 3);
      pm.strokePath();
    }
    const pmCity = addText(this, sx - 62, sy + 22, t(cityName).toUpperCase(), 8, '#3d3d55').setOrigin(0.5).setAlpha(0.8);

    // Address on ruled lines
    const ax = left + w * 0.62 + 26;
    const rules = this.add.graphics().lineStyle(1, 0xb9ae98);
    for (let i = 0; i < 3; i++) rules.lineBetween(ax, top + 270 + i * 44, w / 2 - 26, top + 270 + i * 44);
    const address = addText(this, ax + 4, top + 248, t('story.address'), 16, INK).setLineSpacing(28);

    return this.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2, [
      this.shadow(),
      paper,
      divider,
      this.letter,
      stampEdge,
      stampInk,
      pizza,
      value,
      pm,
      pmCity,
      rules,
      address,
    ]).setAngle(1.5);
  }

  /** Soft shadow under the card. */
  private shadow(): Phaser.GameObjects.Rectangle {
    return this.add.rectangle(10, 12, CARD.w, CARD.h, 0x000000, 0.3);
  }
}

/** Word-wrap to `width` characters (the pixel font is monospace), keeping blank lines. */
export function wrap(text: string, width: number): string[] {
  const rows: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (paragraph.trim() === '') {
      rows.push('');
      continue;
    }
    let row = '';
    for (const word of paragraph.split(/\s+/)) {
      if (row && row.length + 1 + word.length > width) {
        rows.push(row);
        row = word;
      } else {
        row = row ? `${row} ${word}` : word;
      }
    }
    rows.push(row);
  }
  return rows;
}
