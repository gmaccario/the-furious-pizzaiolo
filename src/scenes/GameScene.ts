import Phaser from 'phaser';
import { Game } from '../game/Game';
import { currentLevel, levelStartScore, skipToBoss } from '../levels';
import { bindMuteKey } from '../ui';
import type { GameOverData } from './GameOverScene';
import { centreArena } from '../screen';

/**
 * The playing screen: starts a Game for the current level (see src/levels), binds the action
 * keys and the pause, and moves on to the GameOver screen when the game ends.
 * All the gameplay lives in src/game.
 */
export class GameScene extends Phaser.Scene {
  private play!: Game;

  constructor() {
    super('Game');
  }

  create(): void {
    centreArena(this); // phones: the arena in the middle of the wider screen
    this.physics.resume(); // the world stays paused across a restart after a game over
    this.play = new Game(this, currentLevel(), levelStartScore(), (result) => {
      const data: GameOverData = result;
      this.scene.start('GameOver', data);
    });
    this.bindKeys();
    this.play.begin(skipToBoss());
  }

  update(time: number): void {
    this.play.update(time);
  }

  private bindKeys(): void {
    const kb = this.input.keyboard!;
    const onPress = (key: string, action: () => void) =>
      kb.on(`keydown-${key}`, (e: KeyboardEvent) => !e.repeat && action());
    const { vehicles, powerUps, nonna } = this.play;
    onPress('SPACE', () => vehicles.onSpaceTap()); // 2× Space next to a vehicle (Space also throws)
    onPress('M', () => powerUps.useMoka());
    onPress('N', () => nonna.call());
    onPress('ESC', () => this.pause());
    onPress('P', () => this.pause());
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => p.rightButtonDown() && powerUps.useMoka());
    bindMuteKey(this);
    this.play.touch.bind({
      moka: () => powerUps.useMoka(),
      nonna: () => nonna.call(),
      ride: () => vehicles.tryMount(),
      pause: () => this.pause(),
      state: () => ({ mokas: powerUps.mokaCount, nonnaReady: nonna.ready, rideAt: vehicles.mountSpot }),
    });
  }

  private pause(): void {
    if (this.play.isOver) return;
    this.scene.launch('Pause');
    this.scene.pause();
  }
}
