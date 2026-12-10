import * as THREE from 'three';

export interface NoiseEvent {
  position: THREE.Vector3;
  radius: number;
  timestamp: number;
}

export class MonsterHearing {
  private lastHeard: NoiseEvent | null = null;

  reportNoise(position: THREE.Vector3, radius: number, nowSec: number): void {
    if (radius <= 0.1) return;
    this.lastHeard = {
      position: position.clone(),
      radius,
      timestamp: nowSec,
    };
  }

  pollAudibleNoise(monsterPos: THREE.Vector3, nowSec: number): THREE.Vector3 | null {
    if (!this.lastHeard) return null;
    if (nowSec - this.lastHeard.timestamp > 1.2) {
      this.lastHeard = null;
      return null;
    }
    const dist = Math.hypot(
      monsterPos.x - this.lastHeard.position.x,
      monsterPos.z - this.lastHeard.position.z
    );
    if (dist <= this.lastHeard.radius) {
      const pos = this.lastHeard.position.clone();
      this.lastHeard = null;
      return pos;
    }
    return null;
  }
}
