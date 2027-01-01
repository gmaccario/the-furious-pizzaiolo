import Phaser from 'phaser';
import { sfx } from '../../audio';
import { COP_CHARGE, COP_SPRAY, DRONE, ENEMY_KINDS, FATBIKE, GAME_HEIGHT, GAME_WIDTH, HOODIE_SHOUT, LIKE_SWARM, SHIELD_COP, SPOTLIGHTS, type EnemyBehavior } from '../../config';
import { popText, spray } from '../../fx';
import { t, type TextKey } from '../../i18n';
import { STREET_TOP } from '../City';
import type { Body, GameContext } from '../GameContext';
import type { EnemyState } from './EnemyState';
import { avoidObstacles, walkToward } from './steering';

/** One frame of an enemy's behaviour. */
export type Behavior = (game: GameContext, e: Body, s: EnemyState, time: number) => void;

/** Each enemy kind's behaviour (see ENEMY_KINDS in config). */
export const BEHAVIORS: Record<EnemyBehavior, Behavior> = {
  walker: (game, e, s) => walkToward(e, game.city, game.player.seen.x, game.player.seen.y, s.speed),
  charger: (game, e, s, time) => updateCharger(game, e, s, time, true),
  sprinter: (game, e, s, time) => updateCharger(game, e, s, time, false),
  shouter: updateShouter,
  rider: updateRider,
  shield: updateShieldCop,
  swarm: updateSwarm,
  flyer: updateFlyer,
};

// ---------- Cop ----------

/**
 * Cop: walk → close up: shake the can, pepper-spray a cone → walk.
 *            farther: "!" wind-up → charge in a straight line → dazed → walk.
 * Both are aimed where Luigi WAS at the end of the wind-up: sidestep them.
 * Without `sprays` (the datacenter's robot dogs) it only charges.
 */
function updateCharger(game: GameContext, e: Body, s: EnemyState, time: number, sprays: boolean): void {
  const { scene } = game;
  const player = game.player.seen; // where they think Luigi is (he may be hiding)
  const dist = Phaser.Math.Distance.Between(e.x, e.y, player.x, player.y);
  const aimAtLuigi = () => Phaser.Math.Angle.Between(e.x, e.y, player.x, player.y);
  const onStreet = e.y > STREET_TOP;

  switch (s.mode) {
    case 'walk':
      walkToward(e, game.city, player.x, player.y, s.speed);
      if (sprays && onStreet && dist < COP_SPRAY.range && time >= s.nextSpray) {
        enter(s, 'sprayWindup', time + COP_SPRAY.windupMs);
        e.body.stop();
        sfx.sprayShake();
        scene.tweens.add({ targets: e, angle: { from: -6, to: 6 }, duration: 60, yoyo: true, repeat: 3, onComplete: () => e.setAngle(0) });
      } else if (onStreet && dist < COP_CHARGE.range && time >= s.nextAction) {
        enter(s, 'windup', time + COP_CHARGE.windupMs);
        e.body.stop();
        popText(scene, e.x, e.y - 34, '!', '#ff006e', 26);
        sfx.chargeWarn();
        scene.tweens.add({ targets: e, scaleX: 1.15, scaleY: 0.88, duration: 70, yoyo: true, repeat: 3 });
      }
      break;

    case 'windup':
      e.body.stop();
      if (time >= s.modeUntil) {
        s.angle = aimAtLuigi();
        enter(s, 'charge', time + COP_CHARGE.durationMs);
        sfx.charge();
      }
      break;

    case 'charge':
      scene.physics.velocityFromRotation(s.angle, COP_CHARGE.speed, e.body.velocity);
      if (time % 60 < 17) spray(scene, e.x, e.y + 18, ['fx-dust'], { count: 1, speed: 10, duration: 300 });
      if (time >= s.modeUntil) enter(s, 'recover', time + COP_CHARGE.recoverMs);
      break;

    case 'sprayWindup':
      e.body.stop();
      if (time >= s.modeUntil) {
        s.angle = aimAtLuigi();
        enter(s, 'spray', time + COP_SPRAY.durationMs);
        sfx.spray();
      }
      break;

    case 'spray':
      e.body.stop();
      sprayPepper(game, e, s.angle, time);
      if (time >= s.modeUntil) {
        enter(s, 'walk', 0);
        s.nextSpray = time + COP_SPRAY.cooldownMs;
        s.nextAction = Math.max(s.nextAction, time + 800);
      }
      break;

    case 'recover':
      e.body.velocity.scale(0.85); // skid to a stop
      if (time >= s.modeUntil) {
        enter(s, 'walk', 0);
        s.nextAction = time + COP_CHARGE.cooldownMs;
      }
      break;
  }
}

/** A charging cop ran into the canal: in he goes, with a splash. */
export function fallIntoCanal(game: GameContext, e: Body, s: EnemyState): void {
  if (s.mode !== 'charge' || !e.active) return;
  const { scene } = game;
  const { x, y } = e;
  sfx.splash();
  spray(scene, x, y + 14, ['fx-water', 'fx-water', 'fx-spark'], { count: 14, speed: 70, angle: -Math.PI / 2, spread: 1.2, duration: 500 });
  popText(scene, x, y - 30, 'SPLASH!', '#a8dadc', 20);
  game.killEnemy(e, 'canal');
  game.waves.checkCleared();
}

/** A charging cop ran into a prop: crashes and is dazed for a while. */
export function crashIntoProp(game: GameContext, e: Body, s: EnemyState): void {
  if (s.mode !== 'charge') return;
  enter(s, 'recover', game.scene.time.now + COP_CHARGE.recoverMs * 1.6);
  e.body.stop();
  game.scene.cameras.main.shake(100, 0.006);
  spray(game.scene, e.x, e.y - 10, ['fx-spark', 'fx-dust'], { count: 8, speed: 40, duration: 400 });
  popText(game.scene, e.x, e.y - 34, '★', '#ffd166', 22);
  sfx.hit();
}

/** One frame of pepper spray: an orange cloud in a cone; Luigi inside it gets hurt. */
function sprayPepper(game: GameContext, e: Body, angle: number, time: number): void {
  const { scene, player } = game;
  const nx = e.x + Math.cos(angle) * 14;
  const ny = e.y - 6 + Math.sin(angle) * 14;
  const cone = Phaser.Math.DegToRad(COP_SPRAY.coneDeg);
  if (time % 34 < 17) {
    // speed = how far the bits travel: matches the damage area
    spray(scene, nx, ny, ['fx-pepper', 'fx-pepper2', 'fx-pepper'], { count: 3, speed: COP_SPRAY.reach, angle, spread: cone, duration: 450 });
  }
  const dist = Phaser.Math.Distance.Between(nx, ny, player.x, player.y);
  const off = Math.abs(Phaser.Math.Angle.Wrap(Phaser.Math.Angle.Between(nx, ny, player.x, player.y) - angle));
  if (dist < COP_SPRAY.reach && off < cone) game.player.hurt(e);
}

function enter(s: EnemyState, mode: EnemyState['mode'], until: number): void {
  s.mode = mode;
  s.modeUntil = until;
}

// ---------- Hoodie ----------

/** Hoodie: hold a distance from Luigi, circle him, and shout insults (bubbles) at him. */
function updateShouter(game: GameContext, e: Body, s: EnemyState, time: number): void {
  const { dist, onScreen } = circleLuigi(game, e, s, HOODIE_SHOUT.keepDistance);
  if (onScreen && dist < HOODIE_SHOUT.range && time >= s.nextAction && !game.player.hidden) {
    game.enemies.shoutInsult(e);
    const onAir = game.spotlights.lit(e.x, e.y + 16) ? SPOTLIGHTS.shoutMul : 1; // louder in the TV light
    s.nextAction = time + (HOODIE_SHOUT.everyMs + Phaser.Math.Between(0, 800)) * onAir;
    if (Math.random() < 0.3) s.strafe = -s.strafe; // change direction sometimes
  }
}

/**
 * Keep about `keep` px from Luigi and circle him (back off if too close, unless cornered).
 * Returns the distance to Luigi and whether the enemy is inside the square.
 */
function circleLuigi(game: GameContext, e: Body, s: EnemyState, keep: number): { dist: number; onScreen: boolean } {
  const player = game.player.seen;
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const dist = Math.hypot(dx, dy);
  const inArena = (x: number, y: number) => x > 20 && x < GAME_WIDTH - 20 && y > STREET_TOP && y < GAME_HEIGHT - 20;
  const onScreen = inArena(e.x, e.y);
  const to = game.city.route(e.x, e.y, player.x, player.y); // over a bridge if needed
  const toward = new Phaser.Math.Vector2(to.x - e.x, to.y - e.y).normalize();
  const sideways = new Phaser.Math.Vector2(-toward.y, toward.x).scale(s.strafe);

  let dir: Phaser.Math.Vector2;
  if (!onScreen || dist > keep + 40) {
    dir = toward; // get into range (and onto the screen)
  } else if (dist < keep - 40) {
    dir = toward.clone().negate(); // too close: back off…
    if (!inArena(e.x + dir.x * 20, e.y + dir.y * 20)) dir = sideways; // …unless cornered: sidestep
  } else {
    dir = sideways.scale(0.6); // in range: circle around Luigi
  }
  dir = avoidObstacles(e, game.city.obstacles, dir);
  e.body.velocity.set(dir.x * s.speed, dir.y * s.speed);
  return { dist, onScreen };
}

// ---------- The datacenter's like swarms and drones ----------

/** A "like" icon: weaves at Luigi, each one on its own phase, so a flock moves like a loose swarm. */
function updateSwarm(game: GameContext, e: Body, s: EnemyState, time: number): void {
  const player = game.player.seen;
  const to = game.city.route(e.x, e.y, player.x, player.y);
  const a = Phaser.Math.Angle.Between(e.x, e.y, to.x, to.y) + Math.sin(time / LIKE_SWARM.wobbleMs + s.angle) * LIKE_SWARM.wobble;
  const dir = avoidObstacles(e, game.city.obstacles, new Phaser.Math.Vector2(Math.cos(a), Math.sin(a)));
  e.body.velocity.set(dir.x * s.speed, dir.y * s.speed);
}

/** Is this enemy a drone hovering high (over the props, and over Luigi's head: it doesn't bump him)? Pizzas hit it either way. */
export function hoversHigh(s: EnemyState): boolean {
  return s.mode === 'walk' && ENEMY_KINDS[s.kind].behavior === 'flyer';
}

/**
 * A surveillance drone: hovers high circling Luigi like a shouter (pizzas fly under it), and every
 * few seconds dips down low, stops and fires a couple of insults at him. Pizzas hit it high or low.
 */
function updateFlyer(game: GameContext, e: Body, s: EnemyState, time: number): void {
  const { scene } = game;
  if (s.mode === 'dip') {
    e.body.velocity.scale(0.85);
    const player = game.player.seen;
    if (s.nextSpray && time >= s.nextSpray) {
      s.nextSpray = 0; // fired
      const aim = Phaser.Math.Angle.Between(e.x, e.y - 10, player.x, player.y);
      const spread = Phaser.Math.DegToRad(DRONE.spreadDeg);
      for (let i = 0; i < DRONE.shots; i++) game.enemies.shoutFrom(e.x, e.y - 10, aim + (i - (DRONE.shots - 1) / 2) * spread);
      sfx.shout();
    }
    if (time >= s.modeUntil) {
      enter(s, 'walk', 0);
      s.nextAction = time + Phaser.Math.Between(...DRONE.dipEveryMs);
    }
    return;
  }
  const { dist, onScreen } = circleLuigi(game, e, s, DRONE.keepDistance);
  if (onScreen && dist < HOODIE_SHOUT.range && time >= s.nextAction && !game.player.hidden) {
    enter(s, 'dip', time + DRONE.dipMs);
    s.nextSpray = time + DRONE.fireAtMs;
    popText(scene, e.x, e.y - 40, '!', '#ff3f5a', 20);
    sfx.chargeWarn();
  }
}

// ---------- Fatbike thug ----------

const RIDER_SHOUTS: TextKey[] = ['fatbike.shout.1', 'fatbike.shout.2', 'fatbike.shout.3', 'fatbike.shout.4', 'fatbike.shout.5', 'fatbike.shout.6'];

/**
 * Fatbike thug: rides fast in wide curves around Luigi (never stopping), keeps off the canal and
 * the screen edges, and every few seconds fires a rocket at Luigi or drops a banger behind him.
 * Knocked off the bike (see dismount), he walks at Luigi like a walker, slower.
 */
function updateRider(game: GameContext, e: Body, s: EnemyState, time: number): void {
  const { city, scene } = game;
  const player = game.player.seen;
  if (s.mode !== 'ride') {
    walkToward(e, city, player.x, player.y, s.speed * FATBIKE.footSpeedMul);
    return;
  }
  // Aim for a point on a circle around Luigi, a little ahead in his circling direction
  const around = Phaser.Math.Angle.Between(player.x, player.y, e.x, e.y) + s.strafe * 0.8;
  const goal = city.route(e.x, e.y, player.x + Math.cos(around) * FATBIKE.circlePx, player.y + Math.sin(around) * FATBIKE.circlePx);
  let wanted = Phaser.Math.Angle.Between(e.x, e.y, goal.x, goal.y);
  const ahead = (d: number) => ({ x: e.x + Math.cos(s.angle) * d, y: e.y + 16 + Math.sin(s.angle) * d });
  const a = ahead(50);
  const inArena = a.x > 30 && a.x < GAME_WIDTH - 30 && a.y > STREET_TOP + 24 && a.y < GAME_HEIGHT - 10;
  const onScreen = e.x > 0 && e.x < GAME_WIDTH && e.y > STREET_TOP && e.y < GAME_HEIGHT;
  if (city.isWater(a.x, a.y, 6)) wanted = s.angle + s.strafe * Math.PI * 0.6; // swerve away from the canal
  else if (onScreen && !inArena) wanted = Phaser.Math.Angle.Between(e.x, e.y, GAME_WIDTH / 2, (STREET_TOP + GAME_HEIGHT) / 2);
  wanted = avoidObstacles(e, city.obstacles, new Phaser.Math.Vector2(Math.cos(wanted), Math.sin(wanted))).angle();
  const dt = scene.game.loop.delta / 1000;
  s.angle = Phaser.Math.Angle.RotateTo(s.angle, wanted, FATBIKE.turnRate * dt);
  scene.physics.velocityFromRotation(s.angle, FATBIKE.speed, e.body.velocity);

  const dist = Phaser.Math.Distance.Between(e.x, e.y, player.x, player.y);
  if (onScreen && time >= s.nextAction && dist < FATBIKE.fireRange && !game.player.hidden) {
    s.nextAction = time + Phaser.Math.Between(...FATBIKE.fireEveryMs);
    if (Math.random() < 0.6) game.fireworks.rocket(e.x, e.y - 20, player.x, player.y + 16);
    else game.fireworks.banger(e.x - Math.cos(s.angle) * 26, e.y + 18 - Math.sin(s.angle) * 10);
    if (Math.random() < FATBIKE.shoutChance) {
      popText(scene, e.x, e.y - 44, t(Phaser.Utils.Array.GetRandom(RIDER_SHOUTS)), '#ff8fa3', 12);
    }
  }
  if (Math.random() < 0.03) s.strafe = Phaser.Math.Between(0, 30) === 0 ? -s.strafe : s.strafe; // now and then, the other way round
}

/** First pizza hit: knocked off the bike. The bike skids away (into the canal, if it's there). */
export function dismount(game: GameContext, e: Body, s: EnemyState): void {
  const { scene, city } = game;
  const { x, y } = e;
  s.mode = 'walk';
  s.look = 'balaclava';
  e.setTexture('balaclava-down-0').setFlipX(false);
  e.body.setSize(20, 30).setOffset(6, 8);
  e.body.stop();
  s.stunUntil = scene.time.now + 500;
  popText(scene, x, y - 40, 'CRASH!', '#ffd166', 18);
  sfx.bikeCrash();
  spray(scene, x, y + 16, ['fx-dust', 'fx-spark'], { count: 10, speed: 50, duration: 400 });

  const dir = Math.cos(s.angle) >= 0 ? 1 : -1;
  const bike = scene.add.image(x, y + 6, 'fatbike-empty').setFlipX(dir < 0).setDepth(y + 6);
  const tx = x + dir * 110;
  scene.tweens.add({
    targets: bike,
    x: tx,
    angle: dir * 80,
    duration: 650,
    ease: 'Quad.easeOut',
    onComplete: () => {
      if (city.isWater(tx, y + 20)) {
        sfx.splash();
        spray(scene, tx, y + 20, ['fx-water', 'fx-water'], { count: 12, speed: 60, angle: -Math.PI / 2, spread: 1.2 });
        bike.destroy();
        return;
      }
      scene.tweens.add({ targets: bike, alpha: 0, delay: 1500, duration: 500, onComplete: () => bike.destroy() });
    },
  });
}

// ---------- Shielded riot cop (Paris) ----------

/** Is his shield up and facing the way this pizza comes from? (Then it bounces off.) */
export function shieldBlocks(s: EnemyState, pizzaVx: number, pizzaVy: number): boolean {
  if (s.mode !== 'walk') return false; // shield lowered to throw
  const len = Math.hypot(pizzaVx, pizzaVy) || 1;
  // The pizza flies against the way he faces: -1 = straight into the shield
  const into = (pizzaVx / len) * Math.cos(s.angle) + (pizzaVy / len) * Math.sin(s.angle);
  return into < -Math.cos(Phaser.Math.DegToRad(SHIELD_COP.frontDeg));
}

/**
 * Riot cop with a shield: walks at Luigi, but his shield turns toward him slowly
 * (SHIELD_COP.turnRate), so running round him exposes his side and back. Within gas range he
 * now and then lowers the shield and lobs a tear-gas canister where Luigi stands.
 */
function updateShieldCop(game: GameContext, e: Body, s: EnemyState, time: number): void {
  const { scene } = game;
  const player = game.player.seen;
  const dt = scene.game.loop.delta / 1000;
  const toward = Phaser.Math.Angle.Between(e.x, e.y, player.x, player.y);
  if (s.mode === 'sprayWindup') {
    e.body.stop();
    s.angle = Phaser.Math.Angle.RotateTo(s.angle, toward, SHIELD_COP.turnRate * 2 * dt);
    if (time >= s.modeUntil) {
      game.tearGas.lob(e.x, e.y - 14, player.x, player.y + 16);
      enter(s, 'walk', 0);
      s.nextAction = time + Phaser.Math.Between(...SHIELD_COP.gasEveryMs);
    }
    return;
  }
  if (s.mode !== 'walk') {
    e.body.velocity.scale(0.85); // dizzy (a brawl with the casseurs): wobbles to a stop
    if (time >= s.modeUntil) enter(s, 'walk', 0);
    return;
  }
  s.angle = Phaser.Math.Angle.RotateTo(s.angle, toward, SHIELD_COP.turnRate * dt);
  const to = game.city.route(e.x, e.y, player.x, player.y);
  const want = avoidObstacles(e, game.city.obstacles, new Phaser.Math.Vector2(to.x - e.x, to.y - e.y).normalize());
  // He walks where his shield points, roughly: slower while still turning
  const lag = Math.abs(Phaser.Math.Angle.Wrap(toward - s.angle));
  const speed = s.speed * Math.max(0.3, 1 - lag / Math.PI);
  e.body.velocity.set(want.x * speed, want.y * speed);

  const dist = Phaser.Math.Distance.Between(e.x, e.y, player.x, player.y);
  const onStreet = e.y > STREET_TOP && e.x > 0 && e.x < GAME_WIDTH;
  if (onStreet && dist < SHIELD_COP.gasRange && time >= s.nextAction && !game.player.hidden) {
    enter(s, 'sprayWindup', time + SHIELD_COP.windupMs);
    e.body.stop();
    popText(scene, e.x, e.y - 34, '!', '#bde0fe', 22);
    sfx.sprayShake();
  }
}

/** The casseurs ran into a riot cop: a brawl, and he's left dizzy. */
export function dazeInBrawl(game: GameContext, e: Body, s: EnemyState, ms: number): void {
  if (s.mode === 'recover') return;
  enter(s, 'recover', game.scene.time.now + ms);
  popText(game.scene, e.x, e.y - 36, '★', '#ffd166', 22);
  spray(game.scene, e.x, e.y, ['fx-dust', 'fx-dust', 'fx-spark'], { count: 12, speed: 45, duration: 450 });
}
