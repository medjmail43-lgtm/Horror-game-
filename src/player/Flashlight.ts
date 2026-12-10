import * as THREE from 'three';
import { GameSettings, GRAPHICS_PRESETS, PLAYER_CONFIG } from '../config';

export class Flashlight {
  readonly light: THREE.SpotLight;
  readonly target: THREE.Object3D;
  enabled = true;
  battery = PLAYER_CONFIG.maxBattery;

  private baseIntensity = 36.0;
  private currentIntensity = 36.0;
  private lowFlickerTimer = 0;

  constructor(camera: THREE.Camera, settings: GameSettings, isSoftwareGl: boolean) {
    this.light = new THREE.SpotLight(0xfff4dd, this.baseIntensity, 32, Math.PI / 4.2, 0.62, 1.25);
    this.light.position.set(0.16, -0.12, -0.1);

    this.target = new THREE.Object3D();
    this.target.position.set(0, -0.08, -6);

    camera.add(this.light);
    camera.add(this.target);
    this.light.target = this.target;

    this.applySettings(settings, isSoftwareGl);
  }

  applySettings(settings: GameSettings, isSoftwareGl: boolean): void {
    const preset = GRAPHICS_PRESETS[settings.graphicsQuality];
    const cast = !isSoftwareGl && preset.flashlightShadows && settings.flashlightShadows;
    this.light.castShadow = cast;
    if (cast) {
      this.light.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
      this.light.shadow.camera.near = 0.2;
      this.light.shadow.camera.far = 22;
      this.light.shadow.bias = -0.0005;
    }
  }

  toggle(): boolean {
    if (!this.enabled && this.battery <= 0.1) {
      this.enabled = false;
      return false;
    }
    this.enabled = !this.enabled;
    return this.enabled;
  }

  setState(enabled: boolean, battery: number): void {
    this.battery = THREE.MathUtils.clamp(battery, 0, PLAYER_CONFIG.maxBattery);
    this.enabled = enabled && this.battery > 0;
  }

  addBattery(amount: number): number {
    this.battery = Math.min(PLAYER_CONFIG.maxBattery, this.battery + amount);
    return this.battery;
  }

  isLowBattery(): boolean {
    return this.battery > 0 && this.battery <= 20;
  }

  update(delta: number, elapsed: number): void {
    if (this.enabled && this.battery > 0) {
      this.battery = Math.max(0, this.battery - PLAYER_CONFIG.batteryDrainPerSec * delta);
      if (this.battery <= 0) {
        this.enabled = false;
      }
    }

    let targetInt = 0;
    if (this.enabled && this.battery > 0) {
      targetInt = this.baseIntensity;
      if (this.battery < 18) {
        this.lowFlickerTimer += delta;
        const flicker = Math.sin(elapsed * 29) * Math.cos(elapsed * 13.7);
        if (flicker < -0.52) {
          targetInt = this.baseIntensity * 0.18;
        } else if (flicker < -0.15) {
          targetInt = this.baseIntensity * 0.65;
        }
      }
    }

    this.currentIntensity = THREE.MathUtils.damp(this.currentIntensity, targetInt, 18, delta);
    this.light.intensity = this.currentIntensity;
  }
}
