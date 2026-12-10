import * as THREE from 'three';
import { GameSettings, PLAYER_CONFIG } from '../config';

export class PlayerCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private targetYaw = 0;
  private targetPitch = 0;
  private currentEyeHeight = PLAYER_CONFIG.standingEyeHeight;
  private bobPhase = 0;
  private hidingMode = false;
  private hideCenterYaw = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
  }

  setOrientation(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.targetYaw = yaw;
    this.pitch = THREE.MathUtils.clamp(pitch, -1.36, 1.36);
    this.targetPitch = this.pitch;
    this.applyRotation();
  }

  setHiding(hiding: boolean, centerYaw = 0): void {
    this.hidingMode = hiding;
    this.hideCenterYaw = centerYaw;
    if (hiding) {
      this.yaw = centerYaw;
      this.targetYaw = centerYaw;
      this.pitch = 0;
      this.targetPitch = 0;
    }
  }

  applyLookDelta(dx: number, dy: number, settings: GameSettings, delta = 0.016): void {
    const sens = settings.cameraSensitivity;
    this.targetYaw -= dx * sens;
    const signY = settings.invertY ? -1 : 1;
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * sens * signY, -1.36, 1.36);

    if (this.hidingMode) {
      const diff = Math.atan2(
        Math.sin(this.targetYaw - this.hideCenterYaw),
        Math.cos(this.targetYaw - this.hideCenterYaw)
      );
      const clamped = THREE.MathUtils.clamp(diff, -0.45, 0.45);
      this.targetYaw = this.hideCenterYaw + clamped;
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch, -0.35, 0.35);
    }

    // Crisp high-lambda exponential damping smooths mobile touch sampling jitter with near-zero latency
    this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 34, delta);
    this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 34, delta);
    this.applyRotation();
  }

  private applyRotation(): void {
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
  }

  updatePosition(
    pos: THREE.Vector3,
    horizontalSpeed: number,
    isCrouching: boolean,
    isRunning: boolean,
    settings: GameSettings,
    delta: number
  ): void {
    const targetHeight = this.hidingMode
      ? 1.56
      : isCrouching
        ? PLAYER_CONFIG.crouchEyeHeight
        : PLAYER_CONFIG.standingEyeHeight;
    this.currentEyeHeight = THREE.MathUtils.damp(this.currentEyeHeight, targetHeight, 10, delta);

    let bobY = 0;
    let bobX = 0;
    if (!this.hidingMode && settings.headBobbing && horizontalSpeed > 0.25) {
      const freq = isRunning ? 12.5 : isCrouching ? 5.5 : 8.5;
      const amp = isRunning ? 0.052 : isCrouching ? 0.018 : 0.032;
      this.bobPhase += delta * freq;
      bobY = Math.sin(this.bobPhase) * amp;
      bobX = Math.cos(this.bobPhase * 0.5) * amp * 0.45;
    } else {
      this.bobPhase = 0;
    }

    this.camera.position.set(pos.x + bobX, this.currentEyeHeight + bobY, pos.z);
  }
}
