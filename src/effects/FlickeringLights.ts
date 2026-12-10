import * as THREE from 'three';

export interface FlickerEntry {
  light: THREE.PointLight;
  baseIntensity: number;
  speed: number;
  phase: number;
  enabled: boolean;
  fixtureMesh?: THREE.Mesh;
}

export class FlickeringLights {
  private entries: FlickerEntry[] = [];
  private onMat: THREE.Material;
  private offMat: THREE.Material;

  constructor(onMat: THREE.Material, offMat: THREE.Material) {
    this.onMat = onMat;
    this.offMat = offMat;
  }

  add(light: THREE.PointLight, baseIntensity: number, speed = 8, fixtureMesh?: THREE.Mesh, enabled = true): FlickerEntry {
    const entry: FlickerEntry = {
      light,
      baseIntensity,
      speed,
      phase: Math.random() * Math.PI * 2,
      enabled,
      fixtureMesh,
    };
    this.entries.push(entry);
    return entry;
  }

  setAllEnabled(enabled: boolean): void {
    for (const e of this.entries) {
      e.enabled = enabled;
      if (!enabled) {
        e.light.intensity = 0;
        if (e.fixtureMesh) e.fixtureMesh.material = this.offMat;
      }
    }
  }

  update(elapsed: number): void {
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      if (!e.enabled) continue;
      const n = Math.sin(elapsed * e.speed + e.phase) * Math.sin(elapsed * e.speed * 0.37 + e.phase * 2.1);
      const dip = n < -0.58 ? 0.14 : n < -0.25 ? 0.65 : 1.0;
      e.light.intensity = e.baseIntensity * dip;
      if (e.fixtureMesh) {
        e.fixtureMesh.material = dip > 0.3 ? this.onMat : this.offMat;
      }
    }
  }
}
