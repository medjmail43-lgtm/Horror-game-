import * as THREE from 'three';
import { GameSettings, PLAYER_CONFIG } from '../config';
import { AudioManager } from '../core/AudioManager';
import { InputState } from '../core/InputManager';
import { PlayerCamera } from './PlayerCamera';
import { PlayerCollision } from './PlayerCollision';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();

export class PlayerController {
  readonly position = new THREE.Vector3(0, 0, 19.5);
  readonly velocity = new THREE.Vector3();
  isCrouching = false;
  isRunning = false;
  lastNoiseRadius = 0;

  private stepTimer = 0;
  private collision: PlayerCollision;
  private cameraCtrl: PlayerCamera;
  private audio: AudioManager;

  constructor(collision: PlayerCollision, cameraCtrl: PlayerCamera, audio: AudioManager) {
    this.collision = collision;
    this.cameraCtrl = cameraCtrl;
    this.audio = audio;
  }

  update(delta: number, input: InputState, settings: GameSettings, isHiding: boolean): void {
    this.cameraCtrl.applyLookDelta(input.lookDeltaX, input.lookDeltaY, settings, delta);

    if (isHiding) {
      this.velocity.set(0, 0, 0);
      this.isRunning = false;
      this.lastNoiseRadius = 0;
      this.cameraCtrl.updatePosition(this.position, 0, false, false, settings, delta);
      return;
    }

    this.isCrouching = input.crouch;
    this.isRunning = input.run && !this.isCrouching && Math.hypot(input.moveX, input.moveY) > 0.15;

    const targetSpeed = this.isCrouching
      ? PLAYER_CONFIG.crouchSpeed
      : this.isRunning
        ? PLAYER_CONFIG.runSpeed
        : PLAYER_CONFIG.walkSpeed;

    _forward.set(-Math.sin(this.cameraCtrl.yaw), 0, -Math.cos(this.cameraCtrl.yaw));
    _right.set(Math.cos(this.cameraCtrl.yaw), 0, -Math.sin(this.cameraCtrl.yaw));

    _moveDir.set(0, 0, 0);
    _moveDir.addScaledVector(_forward, input.moveY);
    _moveDir.addScaledVector(_right, input.moveX);

    const hasInput = _moveDir.lengthSq() > 0.002;
    if (hasInput) {
      _moveDir.normalize();
      const targetVx = _moveDir.x * targetSpeed;
      const targetVz = _moveDir.z * targetSpeed;
      this.velocity.x = THREE.MathUtils.damp(this.velocity.x, targetVx, PLAYER_CONFIG.acceleration, delta);
      this.velocity.z = THREE.MathUtils.damp(this.velocity.z, targetVz, PLAYER_CONFIG.acceleration, delta);
    } else {
      this.velocity.x = THREE.MathUtils.damp(this.velocity.x, 0, PLAYER_CONFIG.deceleration, delta);
      this.velocity.z = THREE.MathUtils.damp(this.velocity.z, 0, PLAYER_CONFIG.deceleration, delta);
    }

    this.position.x += this.velocity.x * delta;
    this.position.z += this.velocity.z * delta;
    this.collision.resolveMovement(this.position, PLAYER_CONFIG.radius);

    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (horizontalSpeed > 0.45) {
      const interval = this.isRunning ? 0.34 : this.isCrouching ? 0.64 : 0.48;
      this.stepTimer += delta;
      if (this.stepTimer >= interval) {
        this.stepTimer = 0;
        this.audio.play(this.isRunning ? 'footstep_run' : 'footstep_walk', this.isCrouching ? 0.42 : 1.0);
      }
      this.lastNoiseRadius = this.isRunning ? 14.0 : this.isCrouching ? 1.8 : 6.2;
    } else {
      this.stepTimer = 0.22;
      this.lastNoiseRadius = 0;
    }

    this.cameraCtrl.updatePosition(
      this.position,
      horizontalSpeed,
      this.isCrouching,
      this.isRunning,
      settings,
      delta
    );
  }
}
