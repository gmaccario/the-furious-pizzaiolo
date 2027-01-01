import type { EnemyKind, EnemyLook } from '../../config';
import type { Body } from '../GameContext';

/**
 * What a charger (cop) is doing right now; 'ride': a fatbike thug still on his bike; 'dip': a drone
 * down low, in reach (else it hovers high, in 'walk'). Others stay in 'walk'.
 */
export type EnemyMode = 'walk' | 'windup' | 'charge' | 'recover' | 'sprayWindup' | 'spray' | 'ride' | 'dip';

/** Per-enemy AI state, stored on the sprite (pooled sprites get a fresh one on spawn). */
export interface EnemyState {
  kind: EnemyKind;
  look: EnemyLook;
  hp: number;
  speed: number;
  /** Knocked back or frozen until then: no steering. */
  stunUntil: number;
  mode: EnemyMode;
  modeUntil: number;
  /** Next charge (cops) or shout (hoodies). */
  nextAction: number;
  nextSpray: number;
  /** Which way it circles / sidesteps: 1 or -1. */
  strafe: number;
  /** Locked direction of the current charge or spray; a rider's heading; a like's weaving phase (radians). */
  angle: number;
}

export function stateOf(enemy: Body): EnemyState {
  return enemy.getData('ai') as EnemyState;
}

export function setState(enemy: Body, state: EnemyState): void {
  enemy.setData('ai', state);
}
