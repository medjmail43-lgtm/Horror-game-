import * as THREE from 'three';

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  active: boolean;
  blocksSight?: boolean;
}

export class PlayerCollision {
  private colliders: ColliderBox[] = [];

  addBox(box: ColliderBox): void {
    this.colliders.push(box);
  }

  setColliderActive(id: string, active: boolean): void {
    for (let i = 0; i < this.colliders.length; i++) {
      if (this.colliders[i].id === id) {
        this.colliders[i].active = active;
      }
    }
  }

  resolveMovement(pos: THREE.Vector3, radius: number): void {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.colliders.length; i++) {
        const b = this.colliders[i];
        if (!b.active) continue;

        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));

        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Center inside AABB: push out via nearest edge
            const left = Math.abs(pos.x - b.minX);
            const right = Math.abs(b.maxX - pos.x);
            const top = Math.abs(pos.z - b.minZ);
            const bottom = Math.abs(b.maxZ - pos.z);
            const minEdge = Math.min(left, right, top, bottom);
            if (minEdge === left) pos.x = b.minX - radius;
            else if (minEdge === right) pos.x = b.maxX + radius;
            else if (minEdge === top) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
        }
      }
    }
  }

  hasLineOfSight(from: THREE.Vector3, to: THREE.Vector3): boolean {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 0.0001) return true;

    for (let i = 0; i < this.colliders.length; i++) {
      const b = this.colliders[i];
      if (!b.active || b.blocksSight === false) continue;
      if (this.segmentIntersectsAABB2D(from.x, from.z, to.x, to.z, b.minX, b.maxX, b.minZ, b.maxZ)) {
        return false;
      }
    }
    return true;
  }

  private segmentIntersectsAABB2D(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number
  ): boolean {
    let tMin = 0;
    let tMax = 1;
    const dx = x1 - x0;
    const dz = z1 - z0;

    if (Math.abs(dx) < 1e-7) {
      if (x0 < minX || x0 > maxX) return false;
    } else {
      const invD = 1 / dx;
      let t1 = (minX - x0) * invD;
      let t2 = (maxX - x0) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }

    if (Math.abs(dz) < 1e-7) {
      if (z0 < minZ || z0 > maxZ) return false;
    } else {
      const invD = 1 / dz;
      let t1 = (minZ - z0) * invD;
      let t2 = (maxZ - z0) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return false;
    }

    return true;
  }
}
