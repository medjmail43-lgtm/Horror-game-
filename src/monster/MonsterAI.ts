import * as THREE from 'three';
import { MONSTER_CONFIG } from '../config';
import { NavNode } from '../environment/FacilityBuilder';
import { PlayerCollision } from '../player/PlayerCollision';
import { MonsterHearing } from './MonsterHearing';
import { MonsterState } from './MonsterStates';
import { MonsterVision } from './MonsterVision';

export class MonsterAI {
  state: MonsterState = MonsterState.IDLE;
  active = false;

  readonly position = new THREE.Vector3(0, 0, -14.5);
  yaw = 0;
  currentSpeed = 0;
  suspicion = 0;

  private navNodes: Map<string, NavNode>;
  private patrolRoute: string[];
  private patrolIndex = 0;

  private vision: MonsterVision;
  readonly hearing = new MonsterHearing();
  private collision: PlayerCollision;

  private path: THREE.Vector3[] = [];
  private pathIndex = 0;
  private pathRecalcTimer = 0;
  private stateTimer = 0;
  private lastKnownPlayerPos = new THREE.Vector3();
  private alertedLockerPos: THREE.Vector3 | null = null;

  constructor(
    navNodes: Map<string, NavNode>,
    patrolRoute: string[],
    collision: PlayerCollision
  ) {
    this.navNodes = navNodes;
    this.patrolRoute = patrolRoute;
    this.collision = collision;
    this.vision = new MonsterVision(collision);
  }

  activateAt(pos: THREE.Vector3): void {
    this.active = true;
    this.position.copy(pos);
    this.state = MonsterState.PATROL;
    this.stateTimer = 0;
    this.path = [];
    this.planPathTo(this.getCurrentPatrolPosition());
  }

  resetTo(active: boolean, pos: THREE.Vector3): void {
    this.active = active;
    this.position.copy(pos);
    this.state = active ? MonsterState.PATROL : MonsterState.IDLE;
    this.suspicion = 0;
    this.stateTimer = 0;
    this.path = [];
    this.alertedLockerPos = null;
    if (active) {
      this.planPathTo(this.getCurrentPatrolPosition());
    }
  }

  private getCurrentPatrolPosition(): THREE.Vector3 {
    const node = this.navNodes.get(this.patrolRoute[this.patrolIndex]);
    return node ? node.position : this.position;
  }

  private findClosestNode(pos: THREE.Vector3): string {
    let bestId = '';
    let bestDist = Infinity;
    this.navNodes.forEach((node, id) => {
      const d = (node.position.x - pos.x) ** 2 + (node.position.z - pos.z) ** 2;
      if (d < bestDist) {
        bestDist = d;
        bestId = id;
      }
    });
    return bestId;
  }

  private planPathTo(target: THREE.Vector3): void {
    const startId = this.findClosestNode(this.position);
    const goalId = this.findClosestNode(target);
    if (!startId || !goalId) {
      this.path = [target.clone()];
      this.pathIndex = 0;
      return;
    }
    if (startId === goalId) {
      this.path = [target.clone()];
      this.pathIndex = 0;
      return;
    }

    const open = new Set<string>([startId]);
    const cameFrom = new Map<string, string>();
    const gScore = new Map<string, number>([[startId, 0]]);
    const fScore = new Map<string, number>();

    const goalNode = this.navNodes.get(goalId)!;
    const h = (id: string) => {
      const n = this.navNodes.get(id)!;
      return Math.hypot(n.position.x - goalNode.position.x, n.position.z - goalNode.position.z);
    };
    fScore.set(startId, h(startId));

    while (open.size > 0) {
      let current = '';
      let lowestF = Infinity;
      open.forEach((id) => {
        const f = fScore.get(id) ?? Infinity;
        if (f < lowestF) {
          lowestF = f;
          current = id;
        }
      });

      if (current === goalId) {
        const nodes: THREE.Vector3[] = [];
        let curr: string | undefined = current;
        while (curr) {
          const n = this.navNodes.get(curr);
          if (n) nodes.unshift(n.position.clone());
          curr = cameFrom.get(curr);
        }
        nodes.push(target.clone());
        this.path = nodes;
        this.pathIndex = 0;
        return;
      }

      open.delete(current);
      const currNode = this.navNodes.get(current);
      if (!currNode) continue;

      for (const neighborId of currNode.neighbors) {
        const nb = this.navNodes.get(neighborId);
        if (!nb) continue;
        const stepDist = Math.hypot(
          nb.position.x - currNode.position.x,
          nb.position.z - currNode.position.z
        );
        const tentativeG = (gScore.get(current) ?? Infinity) + stepDist;
        if (tentativeG < (gScore.get(neighborId) ?? Infinity)) {
          cameFrom.set(neighborId, current);
          gScore.set(neighborId, tentativeG);
          fScore.set(neighborId, tentativeG + h(neighborId));
          open.add(neighborId);
        }
      }
    }

    this.path = [target.clone()];
    this.pathIndex = 0;
  }

  private moveAlongPath(speed: number, delta: number): boolean {
    if (this.pathIndex >= this.path.length) {
      this.currentSpeed = 0;
      return true;
    }

    const wp = this.path[this.pathIndex];
    const dx = wp.x - this.position.x;
    const dz = wp.z - this.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.35) {
      this.pathIndex++;
      if (this.pathIndex >= this.path.length) {
        this.currentSpeed = 0;
        return true;
      }
      return false;
    }

    const dirX = dx / dist;
    const dirZ = dz / dist;
    const targetYaw = Math.atan2(dirX, dirZ);
    const diff = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
    this.yaw += diff * Math.min(1, delta * 8.5);

    this.position.x += dirX * speed * delta;
    this.position.z += dirZ * speed * delta;
    this.collision.resolveMovement(this.position, 0.35);
    this.currentSpeed = speed;
    return false;
  }

  update(
    delta: number,
    nowSec: number,
    playerPos: THREE.Vector3,
    playerIsHiding: boolean,
    playerCrouching: boolean,
    flashlightOn: boolean
  ): { justDetected: boolean; caughtPlayer: boolean; dangerLevel: number } {
    if (!this.active) {
      this.currentSpeed = 0;
      return { justDetected: false, caughtPlayer: false, dangerLevel: 0 };
    }

    this.stateTimer += delta;
    this.pathRecalcTimer -= delta;

    const sight = this.vision.canSeePlayer(
      this.position,
      this.yaw,
      playerPos,
      playerIsHiding,
      playerCrouching,
      flashlightOn
    );
    const heardPos = this.hearing.pollAudibleNoise(this.position, nowSec);

    let justDetected = false;
    let caughtPlayer = false;

    if (sight.visible) {
      this.lastKnownPlayerPos.copy(playerPos);
      this.suspicion = Math.min(1, this.suspicion + delta * 1.9);
      this.alertedLockerPos = null;
    } else {
      this.suspicion = Math.max(0, this.suspicion - delta * 0.22);
    }

    switch (this.state) {
      case MonsterState.IDLE: {
        this.currentSpeed = 0;
        if (this.stateTimer > 1.8) {
          this.state = MonsterState.PATROL;
          this.stateTimer = 0;
          this.planPathTo(this.getCurrentPatrolPosition());
        }
        break;
      }

      case MonsterState.PATROL: {
        if (sight.visible) {
          this.state = MonsterState.DETECT;
          this.stateTimer = 0;
          justDetected = true;
          break;
        }
        if (heardPos) {
          this.lastKnownPlayerPos.copy(heardPos);
          this.state = MonsterState.INVESTIGATE;
          this.stateTimer = 0;
          this.planPathTo(this.lastKnownPlayerPos);
          break;
        }
        const arrived = this.moveAlongPath(MONSTER_CONFIG.patrolSpeed, delta);
        if (arrived) {
          this.patrolIndex = (this.patrolIndex + 1) % this.patrolRoute.length;
          this.planPathTo(this.getCurrentPatrolPosition());
        }
        break;
      }

      case MonsterState.INVESTIGATE: {
        if (sight.visible) {
          this.state = MonsterState.DETECT;
          this.stateTimer = 0;
          justDetected = true;
          break;
        }
        if (heardPos) {
          this.lastKnownPlayerPos.copy(heardPos);
          this.planPathTo(this.lastKnownPlayerPos);
        }
        const arrived = this.moveAlongPath(MONSTER_CONFIG.investigateSpeed, delta);
        if (arrived || this.stateTimer > 10) {
          this.state = MonsterState.SEARCH;
          this.stateTimer = 0;
        }
        break;
      }

      case MonsterState.DETECT: {
        this.currentSpeed = 0;
        const dx = this.lastKnownPlayerPos.x - this.position.x;
        const dz = this.lastKnownPlayerPos.z - this.position.z;
        const targetYaw = Math.atan2(dx, dz);
        const diff = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
        this.yaw += diff * Math.min(1, delta * 10);

        if (this.stateTimer >= MONSTER_CONFIG.detectGraceTime) {
          this.state = MonsterState.CHASE;
          this.stateTimer = 0;
          this.pathRecalcTimer = 0;
        }
        break;
      }

      case MonsterState.CHASE: {
        if (sight.visible) {
          this.lastKnownPlayerPos.copy(playerPos);
          this.stateTimer = 0;
        } else if (playerIsHiding && sight.distance < 3.4) {
          // If player dove into a locker right in front of the creature, it remembers the spot!
          this.alertedLockerPos = playerPos.clone();
        }

        if (this.pathRecalcTimer <= 0) {
          this.pathRecalcTimer = 0.45;
          if (this.collision.hasLineOfSight(this.position, this.lastKnownPlayerPos)) {
            this.path = [this.lastKnownPlayerPos.clone()];
            this.pathIndex = 0;
          } else {
            this.planPathTo(this.lastKnownPlayerPos);
          }
        }

        const arrived = this.moveAlongPath(MONSTER_CONFIG.chaseSpeed, delta);

        if (!playerIsHiding && sight.distance <= MONSTER_CONFIG.attackDistance && this.collision.hasLineOfSight(this.position, playerPos)) {
          this.state = MonsterState.ATTACK;
          this.stateTimer = 0;
          caughtPlayer = true;
          break;
        }

        if (playerIsHiding && this.alertedLockerPos && Math.hypot(this.position.x - this.alertedLockerPos.x, this.position.z - this.alertedLockerPos.z) < 1.65) {
          this.state = MonsterState.ATTACK;
          this.stateTimer = 0;
          caughtPlayer = true;
          break;
        }

        if (!sight.visible && (arrived || this.stateTimer > 5.5)) {
          this.state = MonsterState.SEARCH;
          this.stateTimer = 0;
        }
        break;
      }

      case MonsterState.SEARCH: {
        this.currentSpeed = 0;
        this.yaw += Math.sin(this.stateTimer * 1.9) * delta * 1.4;
        if (sight.visible) {
          this.state = MonsterState.CHASE;
          this.stateTimer = 0;
          justDetected = true;
          break;
        }
        if (heardPos) {
          this.lastKnownPlayerPos.copy(heardPos);
          this.state = MonsterState.INVESTIGATE;
          this.stateTimer = 0;
          this.planPathTo(this.lastKnownPlayerPos);
          break;
        }
        if (this.stateTimer >= MONSTER_CONFIG.searchDuration) {
          this.state = MonsterState.RETURN;
          this.stateTimer = 0;
          this.planPathTo(this.getCurrentPatrolPosition());
        }
        break;
      }

      case MonsterState.RETURN: {
        if (sight.visible) {
          this.state = MonsterState.DETECT;
          this.stateTimer = 0;
          justDetected = true;
          break;
        }
        if (heardPos) {
          this.lastKnownPlayerPos.copy(heardPos);
          this.state = MonsterState.INVESTIGATE;
          this.stateTimer = 0;
          this.planPathTo(this.lastKnownPlayerPos);
          break;
        }
        const arrived = this.moveAlongPath(MONSTER_CONFIG.patrolSpeed, delta);
        if (arrived) {
          this.state = MonsterState.PATROL;
          this.stateTimer = 0;
        }
        break;
      }

      case MonsterState.ATTACK: {
        this.currentSpeed = 0;
        break;
      }
    }

    const dangerByDist = Math.max(0, 1 - sight.distance / 15.0);
    const dangerLevel =
      this.state === MonsterState.CHASE || this.state === MonsterState.ATTACK
        ? 1.0
        : this.state === MonsterState.DETECT
          ? 0.85
          : dangerByDist * 0.65;

    return { justDetected, caughtPlayer, dangerLevel };
  }
}
