import Phaser from 'phaser';
import { music, sfx } from '../audio';
import { MONITOR_SCREEN } from '../art/story';
import { ART_SCALE, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t, type TextKey } from '../i18n';
import { currentLevel, type StorySnap } from '../levels';
import { endingSnaps } from '../levels/ending';
import type { EndData } from './EndScene';
import { isTouch } from '../touch';
import { addText } from '../ui';
import { centreArena } from '../screen';

/** The photo inside each snapshot (screen px), and the white frame around it. */
const PHOTO = { w: 600, h: 300 };
const FRAME = { side: 16, caption: 100 };
const CARD = { w: PHOTO.w + FRAME.side * 2, h: FRAME.side + PHOTO.h + FRAME.caption };
/** Caption: characters per line (the pixel font is monospace, 16 px). */
const CAPTION_WRAP = 36;
const DEAL_MS = 450;
/** Older snapshots left visible underneath the current one. */
const PILE = 2;

/**
 * The story before each city, told in snapshots Luigi sends home: dealt one at a time onto a
 * pizzeria tablecloth, each a photo of exactly what its caption says. The current snapshot is
 * always straight, with a big dark caption, so it reads well; the older ones tilt away in a pile.
 * A key or click: next snapshot (or land the one sliding in) → after the last, play.
 * With `ending` data: the end of the adventure, then the End screen.
 */
export class StoryScene extends Phaser.Scene {
  private snaps: StorySnap[] = [];
  private index = -1;
  private pile: Phaser.GameObjects.Container[] = [];
  private dealing?: Phaser.Tweens.Tween;
  private hint!: Phaser.GameObjects.Text;
  private leaving = false;
  private ending?: EndData;

  constructor() {
    super('Story');
  }

  create(data?: { ending?: EndData }): void {
    centreArena(this); // phones: the arena in the middle of the wider screen
    this.ending = data?.ending;
    this.snaps = this.ending ? endingSnaps() : currentLevel().story;
    this.index = -1;
    this.pile = [];
    this.leaving = false;
    music.stop();
    sfx.storyJingle();
    this.drawTablecloth();

    this.hint = addText(this, GAME_WIDTH - 10, GAME_HEIGHT - 8, '', 8, '#ffffff').setOrigin(1, 1).setDepth(10);
    this.hint.setStroke('#000000', 3);

    this.deal();
    // After a moment, so the key that started the game doesn't skip the first snapshot
    this.time.delayedCall(400, () => {
      this.input.keyboard!.on('keydown', (e: KeyboardEvent) => !e.repeat && this.next());
      this.input.on('pointerdown', () => this.next());
    });
  }

  private next(): void {
    if (this.leaving) return;
    if (this.dealing?.isPlaying()) {
      this.dealing.complete(); // land it now
      return;
    }
    if (this.index + 1 < this.snaps.length) this.deal();
    else this.play();
  }

  /** Push the current snapshot onto the pile and slide the next one in, straight. */
  private deal(): void {
    this.index++;
    const top = this.pile[this.pile.length - 1];
    if (top) {
      const side = this.index % 2 ? 1 : -1;
      this.tweens.add({
        targets: top,
        angle: side * Phaser.Math.Between(4, 7),
        x: GAME_WIDTH / 2 + side * 26,
        scale: 0.94,
        duration: DEAL_MS,
      });
    }
    while (this.pile.length > PILE) this.pile.shift()!.destroy();

    const card = this.buildCard(this.snaps[this.index]);
    this.pile.push(card);
    card.setPosition(GAME_WIDTH + CARD.w, GAME_HEIGHT / 2 + 60).setAngle(14);
    this.dealing = this.tweens.add({
      targets: card,
      x: GAME_WIDTH / 2,
      y: Math.round(GAME_HEIGHT / 2 - 6),
      angle: 0,
      duration: DEAL_MS,
      ease: 'Cubic.easeOut',
    });
    sfx.cardDeal();
    this.hint.setText(`${t(isTouch() ? 'story.skipTap' : 'story.skip')}   ${this.index + 1}/${this.snaps.length}`);
  }

  private play(): void {
    this.leaving = true;
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.time.delayedCall(370, () => (this.ending ? this.scene.start('End', this.ending) : this.scene.start('Game')));
  }

  // ---------- Drawing ----------

  /** One snapshot: white frame, the photo with what's on it, the caption underneath. */
  private buildCard(snap: StorySnap): Phaser.GameObjects.Container {
    const top = -CARD.h / 2;
    const px = -PHOTO.w / 2; // photo's top-left, relative to the card's centre
    const py = top + FRAME.side;
    const parts: Phaser.GameObjects.GameObject[] = [
      this.add.rectangle(8, 10, CARD.w, CARD.h, 0x000000, 0.3), // shadow on the table
      this.add.rectangle(0, 0, CARD.w, CARD.h, 0xfbf9f3).setStrokeStyle(2, 0xcfc7b6),
    ];

    // The photo: scaled to the photo's width and cut to 2:1 (city backgrounds are 16:9)
    const photo = this.add.image(px, py, snap.photo).setOrigin(0);
    if (snap.fit) {
      // The whole picture, centred (the map)
      parts.push(this.add.rectangle(px, py, PHOTO.w, PHOTO.h, 0x2b2420).setOrigin(0));
      const scale = PHOTO.h / photo.height;
      photo.setScale(scale).setX(px + (PHOTO.w - photo.width * scale) / 2);
    } else {
      const scale = PHOTO.w / photo.width;
      const cropY = snap.cropY ?? 0;
      photo.setScale(scale).setCrop(0, cropY, photo.width, PHOTO.h / scale);
      photo.setY(py - cropY * scale);
    }
    parts.push(photo);

    if (snap.sign) parts.push(addText(this, 0, py + 36, snap.sign, 16, '#ffd166').setOrigin(0.5));
    if (snap.posters) parts.push(...this.posters(snap.posters, px, py));
    for (const s of snap.sprites ?? []) {
      const img = this.add.image(px + s.x, py + s.y, s.key).setOrigin(0.5, 1);
      parts.push(img.setScale(s.scale ?? 1).setFlipX(s.flip ?? false));
    }
    if (snap.screen) parts.push(...this.screenText(snap.screen, px, py));
    if (snap.fog) parts.push(this.fog(px, py));
    parts.push(this.add.rectangle(px, py, PHOTO.w, PHOTO.h).setOrigin(0).setStrokeStyle(2, 0x3a3630)); // photo edge

    // The caption: big, dark, centred in the white strip under the photo
    const strip = py + PHOTO.h;
    const caption = addText(this, 0, Math.round((strip + CARD.h / 2) / 2), wrap(t(snap.caption), CAPTION_WRAP).join('\n'), 16, '#1b1b1f');
    parts.push(caption.setOrigin(0.5).setAlign('center').setLineSpacing(10));

    return this.add.container(0, 0, parts);
  }

  /** Election posters on the green boards: the slogans repeated along the six frames. */
  private posters(slogans: TextKey[], px: number, py: number): Phaser.GameObjects.GameObject[] {
    const colours = [0x1d4e89, 0xe76f51, 0x6a4c93];
    const frames = [68, 138, 208, 328, 398, 468]; // frames on the boards (photo px): 64 × 160 from y 44
    const out: Phaser.GameObjects.GameObject[] = [];
    frames.forEach((fx, i) => {
      const k = i % slogans.length;
      const x = px + fx + 32;
      out.push(this.add.rectangle(x, py + 124, 60, 156, colours[k]));
      out.push(this.add.rectangle(x, py + 124, 52, 148).setStrokeStyle(2, 0xffffff, 0.8));
      const text = addText(this, x, py + 100, t(slogans[k]), 8, '#ffffff').setOrigin(0.5).setAlign('center').setLineSpacing(6);
      if (text.width > 48) text.setScale(48 / text.width);
      out.push(text);
      // A tick in a box: "vote here!"
      const g = this.add.graphics();
      g.lineStyle(2, 0xffffff).strokeRect(x - 12, py + 150, 24, 24);
      g.lineStyle(4, 0xffd166).beginPath();
      g.moveTo(x - 8, py + 160).lineTo(x - 2, py + 168).lineTo(x + 12, py + 146).strokePath();
      out.push(g);
    });
    return out;
  }

  /** Words glowing green on the monitor in the photo (the ending's last shot), typed out, a cursor blinking. */
  private screenText(text: string, px: number, py: number): Phaser.GameObjects.GameObject[] {
    const { x, y, w, h } = MONITOR_SCREEN;
    const cx = px + (x + w / 2) * ART_SCALE;
    const cy = py + (y + h / 2) * ART_SCALE;
    const words = addText(this, cx, cy, '', 20, '#3dff7a').setOrigin(0.5);
    const cursor = this.add.rectangle(0, cy, 12, 22, 0x3dff7a);
    const place = () => cursor.setX(words.x + words.width / 2 + 8);
    place();
    this.tweens.add({ targets: cursor, alpha: 0, duration: 380, yoyo: true, repeat: -1, ease: 'Stepped' });
    // The screen wakes up first, then the words are typed out
    this.time.delayedCall(900, () =>
      this.time.addEvent({
        delay: 160,
        repeat: text.length - 1,
        callback: () => {
          words.setText(text.slice(0, words.text.length + 1));
          place();
          sfx.select();
        },
      }),
    );
    return [words, cursor];
  }

  /** Milan's nebbia over the photo: soft banks of grey-white. */
  private fog(px: number, py: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(0xdfe3e8, 0.28).fillRect(px, py, PHOTO.w, PHOTO.h);
    const rand = new Phaser.Math.RandomDataGenerator(['nebbia']);
    for (let i = 0; i < 14; i++) {
      const w = rand.between(140, 260);
      const h = rand.between(40, 80);
      // Keep each bank inside the photo
      const x = Phaser.Math.Clamp(px + rand.between(0, PHOTO.w), px + w / 2, px + PHOTO.w - w / 2);
      const y = Phaser.Math.Clamp(py + rand.between(60, PHOTO.h), py + h / 2, py + PHOTO.h - h / 2);
      g.fillStyle(0xe8ebef, 0.22 + rand.frac() * 0.2).fillEllipse(x, y, w, h);
    }
    return g;
  }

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
}

/** Word-wrap to `width` characters (the pixel font is monospace). */
export function wrap(text: string, width: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(/\s+/)) {
    if (row && row.length + 1 + word.length > width) {
      rows.push(row);
      row = word;
    } else {
      row = row ? `${row} ${word}` : word;
    }
  }
  if (row) rows.push(row);
  return rows;
}
