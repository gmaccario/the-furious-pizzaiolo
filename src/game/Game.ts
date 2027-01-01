import type Phaser from 'phaser';
import { music, sfx } from '../audio';
import { ENEMY_KINDS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { popText } from '../fx';
import type { LevelDef } from '../levels';
import { Boats } from './Boats';
import { BossFight } from './BossFight';
import { Casseurs } from './Casseurs';
import { City, STREET_TOP } from './City';
import { Combo } from './Combo';
import { Crossing } from './Crossing';
import { Fireworks } from './Fireworks';
import { Fog } from './Fog';
import { Enemies } from './enemies/Enemies';
import type { Body, GameContext, KillSource } from './GameContext';
import { HeartPickup } from './HeartPickup';
import { Hideouts } from './Hideouts';
import { Hud } from './Hud';
import { Nonna } from './Nonna';
import { TouchControls } from './TouchControls';
import { Player } from './Player';
import { PowerCuts } from './PowerCuts';
import { PowerUps } from './PowerUps';
import { Rain } from './Rain';
import { RisingWalls } from './RisingWalls';
import { ServerRacks } from './ServerRacks';
import { Rally } from './Rally';
import { Spotlights } from './Spotlights';
import { Techno } from './Techno';
import { Shadows } from './Shadows';
import { TearGas } from './TearGas';
import { Vapour } from './Vapour';
import { Vehicles } from './Vehicles';
import { Waves } from './Waves';
import { Wind } from './Wind';

export interface GameResult {
  won: boolean;
  score: number;
  wave: number;
}

/**
 * One play of a level: builds every system, runs them each frame, and handles the flows that
 * involve several of them (scoring a kill, game over). Systems reach each other through it
 * (it is their GameContext).
 */
export class Game implements GameContext {
  readonly city: City;
  readonly hud: Hud;
  readonly crossing: Crossing;
  readonly fog: Fog;
  readonly wind: Wind;
  readonly rain: Rain;
  readonly techno: Techno;
  readonly risingWalls: RisingWalls;
  readonly spotlights: Spotlights;
  readonly rally: Rally;
  readonly serverRacks: ServerRacks;
  readonly powerCuts: PowerCuts;
  readonly vapour: Vapour;
  readonly tearGas: TearGas;
  readonly casseurs: Casseurs;
  readonly fireworks: Fireworks;
  readonly player: Player;
  readonly touch: TouchControls;
  readonly hideouts: Hideouts;
  readonly boats: Boats;
  readonly vehicles: Vehicles;
  readonly powerUps: PowerUps;
  readonly combo: Combo;
  readonly nonna: Nonna;
  readonly enemies: Enemies;
  readonly waves: Waves;
  readonly bossFight: BossFight;
  readonly heart: HeartPickup;
  private readonly shadows: Shadows;
  private score: number;
  private over = false;

  constructor(
    readonly scene: Phaser.Scene,
    readonly level: LevelDef,
    startScore: number,
    private readonly onEnd: (result: GameResult) => void,
  ) {
    this.score = startScore;
    scene.physics.world.setBounds(0, STREET_TOP - 30, GAME_WIDTH, GAME_HEIGHT - STREET_TOP + 30);

    // Order matters: each system may use the ones built before it
    this.city = new City(scene, level);
    this.hud = new Hud(scene, level.name);
    this.crossing = new Crossing(this);
    this.touch = new TouchControls(scene);
    this.rain = new Rain(this); // before Luigi moves: the wet cobbles
    this.player = new Player(this);
    this.serverRacks = new ServerRacks(this); // after Luigi (pizzas hit the racks), before the vehicles park
    this.hideouts = new Hideouts(this); // before the vehicles: they don't park on it
    this.vehicles = new Vehicles(this);
    this.powerUps = new PowerUps(this);
    this.combo = new Combo(this);
    this.nonna = new Nonna(this);
    this.enemies = new Enemies(this);
    this.tearGas = new TearGas(this);
    this.casseurs = new Casseurs(this);
    this.techno = new Techno(this);
    this.spotlights = new Spotlights(this);
    this.rally = new Rally(this);
    this.waves = new Waves(this);
    this.bossFight = new BossFight(this);
    this.heart = new HeartPickup(this);
    this.risingWalls = new RisingWalls(this); // after the boss fight and vehicles: it keeps clear of them
    this.boats = new Boats(this);
    this.shadows = new Shadows(this);
    this.fog = new Fog(this);
    this.powerCuts = new PowerCuts(this); // over everything but the HUD, like the fog
    this.vapour = new Vapour(this);
    this.wind = new Wind(this);
    this.fireworks = new Fireworks(this);
    this.hud.setScore(this.score);
  }

  get isOver(): boolean {
    return this.over;
  }

  get currentScore(): number {
    return this.score;
  }

  /** Wave 1, or straight to the boss. */
  begin(skipToBoss: boolean): void {
    music.play('level');
    if (skipToBoss) this.waves.skipToBoss();
    else this.waves.start(1);
  }

  update(time: number): void {
    if (this.over) return;
    this.touch.update();
    this.player.update(time);
    this.hideouts.update(time);
    this.boats.update(time);
    this.vehicles.update(time);
    this.crossing.update();
    this.enemies.update(time);
    this.tearGas.update(time);
    this.casseurs.update(time);
    this.techno.update(time);
    this.spotlights.update(time);
    this.rally.update(time);
    this.heart.update();
    this.powerUps.update(time);
    this.combo.update(time);
    this.nonna.update(time);
    this.bossFight.update(time);
    this.shadows.draw();
    this.fog.update();
    this.powerCuts.update();
    this.wind.update(time, this.scene.game.loop.delta);
    this.rain.update(time, this.scene.game.loop.delta);
  }

  hitStop(ms: number): void {
    if (this.over) return;
    this.scene.physics.pause();
    this.scene.time.delayedCall(ms, () => !this.over && this.scene.physics.resume());
  }

  addScore(points: number): void {
    this.score += points;
    this.hud.setScore(this.score);
  }

  killEnemy(enemy: Body, source: KillSource): void {
    if (!enemy.active) return;
    const kind = this.enemies.kindOf(enemy);
    const { x, y } = enemy;
    sfx.defeat();
    this.enemies.defeat(enemy);
    this.combo.add();
    const points = ENEMY_KINDS[kind].score * this.combo.multiplier;
    this.addScore(points);
    popText(this.scene, x, y - 20, `+${points}`, points >= 30 ? '#ff9f1c' : '#ffd166', points >= 20 ? 20 : 16);
    if (source === 'pizza') this.powerUps.maybeDrop(x, y, kind); // only pizza kills drop items
    if (source !== 'nonna') this.nonna.addCharge(); // Nonna's own kills don't refill her
  }

  endGame(won: boolean): void {
    if (this.over) return;
    this.over = true;
    this.scene.physics.pause();
    music.stop();
    if (won) {
      sfx.victory();
    } else {
      this.player.dim();
      sfx.gameOver();
    }
    this.scene.cameras.main.fadeOut(800, 0, 0, 0);
    this.scene.time.delayedCall(900, () => this.onEnd({ won, score: this.score, wave: this.waves.wave }));
  }
}
