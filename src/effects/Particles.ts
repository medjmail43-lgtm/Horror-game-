import * as THREE from 'three';
import { GraphicsQuality, GRAPHICS_PRESETS } from '../config';

export class Particles {
  readonly points: THREE.Points;
  private geometry: THREE.BufferGeometry;
  private material: THREE.PointsMaterial;
  private positions: Float32Array;
  private maxCount = 160;
  private activeCount: number;

  constructor(quality: GraphicsQuality) {
    this.activeCount = GRAPHICS_PRESETS[quality].particlesCount;
    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(this.maxCount * 3);

    for (let i = 0; i < this.maxCount; i++) {
      this.positions[i * 3] = (Math.random() - 0.5) * 34;
      this.positions[i * 3 + 1] = 0.25 + Math.random() * 3.1;
      this.positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setDrawRange(0, this.activeCount);

    this.material = new THREE.PointsMaterial({
      color: 0x9aa89e,
      size: 0.045,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  setQuality(quality: GraphicsQuality): void {
    this.activeCount = GRAPHICS_PRESETS[quality].particlesCount;
    this.geometry.setDrawRange(0, this.activeCount);
  }

  update(delta: number, elapsed: number): void {
    const pos = this.positions;
    for (let i = 0; i < this.activeCount; i++) {
      const idx = i * 3;
      pos[idx + 1] += Math.sin(elapsed * 0.7 + i) * 0.04 * delta;
      pos[idx] += Math.cos(elapsed * 0.4 + i * 0.5) * 0.03 * delta;
      if (pos[idx + 1] > 3.4) pos[idx + 1] = 0.3;
      if (pos[idx + 1] < 0.2) pos[idx + 1] = 3.2;
    }
    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
