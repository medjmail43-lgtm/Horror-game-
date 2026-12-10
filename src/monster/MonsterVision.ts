import * as THREE from 'three';
import { MONSTER_CONFIG } from '../config';
import { PlayerCollision } from '../player/PlayerCollision';

const _toPlayer = new THREE.Vector3();
const _forward = new THREE.Vector3();

export class MonsterVision {
  private collision: PlayerCollision;

  constructor(collision: PlayerCollision) {
    this.collision = collision;
  }

  canSeePlayer(
    monsterPos: THREE.Vector3,
    monsterYaw: number,
    playerPos: THREE.Vector3,
    playerIsHiding: boolean,
    playerCrouching: boolean,
    flashlightOn: boolean
  ): { visible: boolean; distance: number } {
    const dx = playerPos.x - monsterPos.x;
    const dz = playerPos.z - monsterPos.z;
    const distance = Math.hypot(dx, dz);

    // If hiding safely inside a closed locker, monster loses direct sight
    if (playerIsHiding) {
      return { visible: false, distance };
    }

    const effectiveRange = flashlightOn
      ? MONSTER_CONFIG.visionRange * 1.22
      : playerCrouching
        ? MONSTER_CONFIG.visionRange * 0.65
        : MONSTER_CONFIG.visionRange;

    if (distance > effectiveRange) {
      return { visible: false, distance };
    }

    if (!this.collision.hasLineOfSight(monsterPos, playerPos)) {
      return { visible: false, distance };
    }

    // Immediate proximity awareness if player isn't behind a wall
    if (distance <= MONSTER_CONFIG.proximityDetectRange) {
      return { visible: true, distance };
    }

    _toPlayer.set(dx, 0, dz).normalize();
    _forward.set(Math.sin(monsterYaw), 0, Math.cos(monsterYaw));
    const dot = THREE.MathUtils.clamp(_forward.dot(_toPlayer), -1, 1);
    const angle = Math.acos(dot);

    return {
      visible: angle <= MONSTER_CONFIG.visionHalfAngleRad,
      distance,
    };
  }
}
