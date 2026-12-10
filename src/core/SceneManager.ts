import * as THREE from 'three';
import { GameSettings, GRAPHICS_PRESETS } from '../config';

export class SceneManager {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly fog: THREE.FogExp2;

  constructor(width: number, height: number, settings: GameSettings) {
    this.scene = new THREE.Scene();
    const bgHex = 0x070c0a;
    this.scene.background = new THREE.Color(bgHex);

    const preset = GRAPHICS_PRESETS[settings.graphicsQuality];
    this.fog = new THREE.FogExp2(bgHex, preset.fogDensity);
    this.scene.fog = this.fog;

    const aspect = Math.max(1, width) / Math.max(1, height);
    this.camera = new THREE.PerspectiveCamera(76, aspect, 0.1, 90);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
  }

  applySettings(settings: GameSettings): void {
    const preset = GRAPHICS_PRESETS[settings.graphicsQuality];
    this.fog.density = preset.fogDensity;
  }

  resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
