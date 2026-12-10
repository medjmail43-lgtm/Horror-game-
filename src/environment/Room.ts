import * as THREE from 'three';
import { FacilityMaterials } from '../core/AssetManager';
import { PlayerCollision } from '../player/PlayerCollision';

export interface RoomBounds {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class RoomBuilder {
  readonly group = new THREE.Group();
  private mats: FacilityMaterials;
  private collision: PlayerCollision;
  private wallHeight = 4.5;

  constructor(mats: FacilityMaterials, collision: PlayerCollision) {
    this.mats = mats;
    this.collision = collision;
  }

  addFloorAndCeiling(bounds: RoomBounds): void {
    const w = bounds.maxX - bounds.minX;
    const d = bounds.maxZ - bounds.minZ;
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cz = (bounds.minZ + bounds.maxZ) / 2;

    const floorGeo = new THREE.PlaneGeometry(w, d);
    const floor = new THREE.Mesh(floorGeo, this.mats.floorConcrete);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    floor.receiveShadow = true;

    const ceil = new THREE.Mesh(floorGeo, this.mats.ceilingPanel);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, this.wallHeight, cz);

    this.group.add(floor, ceil);

    // Structural ceiling I-beams every 4.5m for industrial scale
    const beamSpan = w >= d ? d : w;
    const beamAlongX = w < d;
    const count = Math.max(1, Math.floor((w >= d ? w : d) / 4.5));
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const bx = beamAlongX ? cx : bounds.minX + w * t;
      const bz = beamAlongX ? bounds.minZ + d * t : cz;
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(beamAlongX ? beamSpan : 0.26, 0.34, beamAlongX ? 0.26 : beamSpan),
        this.mats.wallTrim
      );
      beam.position.set(bx, this.wallHeight - 0.17, bz);
      this.group.add(beam);
    }
  }

  addWallSegment(
    id: string,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    thickness = 0.28
  ): void {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    if (length < 0.05) return;

    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const horizontal = Math.abs(dx) >= Math.abs(dz);

    const w = horizontal ? length : thickness;
    const d = horizontal ? thickness : length;

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(w, this.wallHeight, d),
      this.mats.wallConcrete
    );
    wall.position.set(cx, this.wallHeight / 2, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.02, 0.24, d + 0.02),
      this.mats.wallTrim
    );
    trim.position.set(cx, 0.12, cz);

    const topTrim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.02, 0.22, d + 0.02),
      this.mats.wallTrim
    );
    topTrim.position.set(cx, this.wallHeight - 0.11, cz);

    this.group.add(wall, trim, topTrim);

    // Structural vertical steel pilasters on longer walls
    if (length >= 4.2) {
      const steps = Math.floor(length / 4.2);
      for (let i = 1; i <= steps; i++) {
        const frac = i / (steps + 1) - 0.5;
        const px = cx + (horizontal ? frac * length : 0);
        const pz = cz + (horizontal ? 0 : frac * length);
        const pilaster = new THREE.Mesh(
          new THREE.BoxGeometry(horizontal ? 0.22 : thickness + 0.12, this.wallHeight, horizontal ? thickness + 0.12 : 0.22),
          this.mats.wallTrim
        );
        pilaster.position.set(px, this.wallHeight / 2, pz);
        this.group.add(pilaster);
      }
    }

    this.collision.addBox({
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      active: true,
      blocksSight: true,
    });
  }

  addPropBoxCollider(id: string, cx: number, cz: number, w: number, d: number, blocksSight = false): void {
    this.collision.addBox({
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      active: true,
      blocksSight,
    });
  }
}
