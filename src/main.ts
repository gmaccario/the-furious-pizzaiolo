import Phaser from 'phaser';
import { setupAudioUnlock } from './audio';
import { setupTouch } from './touch';
import { GAME_HEIGHT } from './config';
import { BootScene } from './scenes/BootScene';
import { StoryScene } from './scenes/StoryScene';
import { EndScene } from './scenes/EndScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { followScreenShape, screenWidth } from './screen';

setupAudioUnlock(); // sound starts on the first click / key press
setupTouch(); // phones: thumbsticks, full screen

/** Load the pixel font first, so the first screen never flashes the fallback font. */
async function loadFont(): Promise<void> {
  try {
    const font = new FontFace('Press Start 2P', `url(${import.meta.env.BASE_URL}fonts/PressStart2P-Regular.ttf)`);
    document.fonts.add(await font.load());
  } catch {
    // Font missing or blocked: the game still runs with the monospace fallback
  }
}

loadFont().then(startGame);

function startGame(): void {
  const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: screenWidth(), // phones: as wide as the phone's shape (see screen.ts)
  height: GAME_HEIGHT,
  backgroundColor: '#1d1a2b', // the strips beside the arena on phones
  pixelArt: true,
  input: { activePointers: 3 }, // two thumbs (and a spare) on a phone
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, StoryScene, GameScene, PauseScene, GameOverScene, EndScene],
  });
  followScreenShape(game);
}
