import * as THREE from 'three';
import { AudioManager } from '../core/AudioManager';
import { FacilityMaterials } from '../core/AssetManager';
import { NavNode } from '../environment/FacilityBuilder';
import { PlayerCollision } from '../player/PlayerCollision';
import { MonsterAI } from './MonsterAI';
import { MonsterRig } from './MonsterAnimation';
import { MonsterState } from './MonsterStates';

export class Monster {
  readonly rig: MonsterRig;
  readonly ai: MonsterAI;

  private audio: AudioManager;
  private stepTimer = 0;
  private breathTimer = 2.0;

  constructor(
    scene: THREE.Scene,
    mats: FacilityMaterials,
    navNodes: Map<string, NavNode>,
    patrolRoute: string[],
    collision: PlayerCollision,
    audio: AudioManager
  ) {
    this.rig = new MonsterRig(mats);
    this.rig.root.visible = false;
    scene.add(this.rig.root);

    this.ai = new MonsterAI(navNodes, patrolRoute, collision);
    this.audio = audio;
  }

  setVisibleAndActive(active: boolean, pos: THREE.Vector3): void {
    this.rig.root.visible = active;
    this.ai.resetTo(active, pos);
    this.rig.root.position.copy(pos);
  }

  update(
    delta: number,
    elapsed: number,
    playerPos: THREE.Vector3,
    playerIsHiding: boolean,
    playerCrouching: boolean,
    flashlightOn: boolean
  ): { justDetected: boolean; caughtPlayer: boolean; dangerLevel: number } {
    if (!this.ai.active) {
      this.rig.root.visible = false;
      this.audio.setChaseIntensity(0);
      return { justDetected: false, caughtPlayer: false, dangerLevel: 0 };
    }

    this.rig.root.visible = true;
    const res = this.ai.update(delta, elapsed, playerPos, playerIsHiding, playerCrouching, flashlightOn);

    this.rig.root.position.copy(this.ai.position);
    this.rig.root.rotation.y = this.ai.yaw;
    this.rig.update(this.ai.state, this.ai.currentSpeed, delta, elapsed);

    if (res.justDetected) {
      this.audio.playSpatial('monster_detect', this.ai.position, 26);
    }

    if (this.ai.currentSpeed > 0.2) {
      const stepPeriod = this.ai.state === MonsterState.CHASE ? 0.36 : 0.68;
      this.stepTimer += delta;
      if (this.stepTimer >= stepPeriod) {
        this.stepTimer = 0;
        this.audio.playSpatial('monster_step', this.ai.position, 20);
      }
    }

    this.breathTimer -= delta;
    if (this.breathTimer <= 0) {
      this.breathTimer = this.ai.state === MonsterState.CHASE ? 1.4 : 3.2;
      this.audio.playSpatial('monster_breath', this.ai.position, 16);
    }

    this.audio.setChaseIntensity(this.ai.state === MonsterState.CHASE ? 1 : res.dangerLevel * 0.35);
    return res;
  }
}
