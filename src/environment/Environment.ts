import * as THREE from 'three';
import { GraphicsQuality } from '../config';
import { AssetManager, FacilityMaterials } from '../core/AssetManager';
import { Particles } from '../effects/Particles';
import { PlayerCollision } from '../player/PlayerCollision';
import { BuiltFacility, FacilityBuilder } from './FacilityBuilder';
import { Lighting } from './Lighting';

export class Environment {
  readonly materials: FacilityMaterials;
  readonly facility: BuiltFacility;
  readonly lighting: Lighting;
  readonly particles: Particles;

  constructor(
    scene: THREE.Scene,
    assets: AssetManager,
    collision: PlayerCollision,
    maxAnisotropy: number,
    isSoftwareGl: boolean,
    quality: GraphicsQuality
  ) {
    this.materials = assets.createFacilityMaterials(maxAnisotropy, isSoftwareGl);
    this.facility = FacilityBuilder.build(this.materials, collision, assets);
    assets.trackObjectTree(this.facility.root);
    scene.add(this.facility.root);

    this.lighting = new Lighting(scene, this.materials);
    this.facility.lightFixtures.forEach((f) => this.lighting.registerFixture(f));

    this.particles = new Particles(quality);
    scene.add(this.particles.points);
  }

  setQuality(quality: GraphicsQuality): void {
    this.particles.setQuality(quality);
  }

  update(delta: number, elapsed: number): void {
    this.facility.doors.forEach((door) => door.update(delta));
    this.lighting.update(elapsed);
    this.particles.update(delta, elapsed);
  }

  dispose(): void {
    this.particles.dispose();
  }
}
