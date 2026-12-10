import * as THREE from 'three';
import { GameSettings, PLAYER_CONFIG } from '../config';
import { AudioManager } from '../core/AudioManager';
import { InputState } from '../core/InputManager';
import { LockerData } from '../environment/Decorations';
import { Flashlight } from './Flashlight';
import { Inventory } from './Inventory';
import { PlayerCamera } from './PlayerCamera';
import { PlayerCollision } from './PlayerCollision';
import { PlayerController } from './PlayerController';

export class Player {
  readonly cameraCtrl: PlayerCamera;
  readonly controller: PlayerController;
  readonly flashlight: Flashlight;
  readonly inventory = new Inventory();

  isHiding = false;
  activeLocker: LockerData | null = null;
  alive = true;

  constructor(
    camera: THREE.PerspectiveCamera,
    collision: PlayerCollision,
    audio: AudioManager,
    settings: GameSettings,
    isSoftwareGl: boolean
  ) {
    this.cameraCtrl = new PlayerCamera(camera);
    this.controller = new PlayerController(collision, this.cameraCtrl, audio);
    this.flashlight = new Flashlight(camera, settings, isSoftwareGl);
  }

  enterLocker(locker: LockerData): void {
    this.isHiding = true;
    this.activeLocker = locker;
    this.controller.position.set(locker.hidePos.x, 0, locker.hidePos.z);
    this.cameraCtrl.setHiding(true, locker.peekYaw);
    if (this.flashlight.enabled) {
      this.flashlight.enabled = false;
    }
  }

  exitLocker(): void {
    if (!this.isHiding || !this.activeLocker) return;
    this.controller.position.set(this.activeLocker.exitPos.x, 0, this.activeLocker.exitPos.z);
    this.cameraCtrl.setHiding(false);
    this.isHiding = false;
    this.activeLocker = null;
  }

  resetToSpawn(pos: [number, number, number], yaw: number): void {
    this.isHiding = false;
    this.activeLocker = null;
    this.cameraCtrl.setHiding(false);
    this.controller.position.set(pos[0], 0, pos[2]);
    this.controller.velocity.set(0, 0, 0);
    this.cameraCtrl.setOrientation(yaw, 0);
    this.alive = true;
  }

  useBatteryCell(): boolean {
    if (this.flashlight.battery >= PLAYER_CONFIG.maxBattery - 1) {
      return false;
    }
    if (!this.inventory.removeOne('battery_cell')) {
      return false;
    }
    this.flashlight.addBattery(PLAYER_CONFIG.batteryPerCell);
    return true;
  }

  update(delta: number, elapsed: number, input: InputState, settings: GameSettings): void {
    if (!this.alive) return;
    this.controller.update(delta, input, settings, this.isHiding);
    this.flashlight.update(delta, elapsed);
  }
}
