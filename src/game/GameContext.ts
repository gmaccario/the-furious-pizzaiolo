import type Phaser from 'phaser';
import type { LevelDef } from '../levels/types';
import type { BossFight } from './BossFight';
import type { Casseurs } from './Casseurs';
import type { City } from './City';
import type { Combo } from './Combo';
import type { Crossing } from './Crossing';
import type { Enemies } from './enemies/Enemies';
import type { Fireworks } from './Fireworks';
import type { Fog } from './Fog';
import type { HeartPickup } from './HeartPickup';
import type { Hideouts } from './Hideouts';
import type { Hud } from './Hud';
import type { Nonna } from './Nonna';
import type { Player } from './Player';
import type { PowerCuts } from './PowerCuts';
import type { PowerUps } from './PowerUps';
import type { Rain } from './Rain';
import type { Rally } from './Rally';
import type { RisingWalls } from './RisingWalls';
import type { ServerRacks } from './ServerRacks';
import type { Spotlights } from './Spotlights';
import type { Techno } from './Techno';
import type { TearGas } from './TearGas';
import type { Vehicles } from './Vehicles';
import type { Waves } from './Waves';
import type { TouchInput } from './TouchControls';
import type { Vapour } from './Vapour';
import type { Wind } from './Wind';

/** Physics sprite / image with a dynamic body (characters, projectiles). */
export type Body = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
export type Projectile = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;

/** What killed an enemy: decides who gets the credit (power-up drops, Nonna's meter). */
export type KillSource = 'pizza' | 'moka' | 'nonna' | 'traffic' | 'canal';

/**
 * Everything a game system can reach. GameScene implements it and hands itself to each system,
 * so systems talk to each other through this one door instead of importing the scene.
 *
 * Systems:
 *   city        background, props, solid obstacles, colour coming back
 *   player      Luigi: moving, aiming, throwing, lives
 *   crossing    traffic racing along the bottom lane (motorcade, tram, cyclists)
 *   fog, wind   Milan's nebbia, Amsterdam's gusts
 *   rain        Paris's rain: wet cobbles, Luigi slides
 *   techno      Berlin's bass drops: the racists rush on the beat
 *   risingWalls Berlin's concrete walls that rise out of the square and sink again
 *   spotlights  Washington's TV spotlights: Haters in the light are "on air" (pizzas bounce off)
 *   rally       Washington's rally: speaker stacks that blast volleys of insults
 *   serverRacks the datacenter's racks: cover that topples over and overheats
 *   powerCuts   the datacenter's power cuts: lights out, a circle of light around Luigi
 *   vapour      the datacenter's cooling vapour: clouds out of the floor vents
 *   tearGas     the riot cops' tear gas (Paris)
 *   casseurs    Paris's third side: they run across, brawl with the riot cops, burn barricades
 *   fireworks   the fatbike thugs' rockets and bangers
 *   vehicles    scooters and the auto blu
 *   hideouts    places Luigi can hide in for a few seconds (Amsterdam's urinals)
 *   enemies     racists: spawning, behaviours, insults
 *   waves       wave order, then the boss
 *   bossFight   the level's final boss
 *   combo, nonna, powerUps, heart    bonus mechanics
 *   hud         score, hearts, banners
 */
export interface GameContext {
  readonly scene: Phaser.Scene;
  readonly level: LevelDef;

  readonly city: City;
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
  /** The phone's thumbsticks and buttons (inactive with a keyboard and mouse). */
  readonly touch: TouchInput;
  readonly vehicles: Vehicles;
  readonly hideouts: Hideouts;
  readonly enemies: Enemies;
  readonly waves: Waves;
  readonly bossFight: BossFight;
  readonly combo: Combo;
  readonly nonna: Nonna;
  readonly powerUps: PowerUps;
  readonly heart: HeartPickup;
  readonly hud: Hud;

  /** True once the level is won or lost: systems stop reacting. */
  readonly isOver: boolean;
  readonly currentScore: number;
  /** Freeze the action for a few ms: makes big hits feel heavy. */
  hitStop(ms: number): void;
  addScore(points: number): void;
  /** An enemy is defeated: points × combo, maybe a power-up, Nonna's meter. Caller checks the wave. */
  killEnemy(enemy: Body, source: KillSource): void;
  endGame(won: boolean): void;
}
