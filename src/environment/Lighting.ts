import * as THREE from 'three';
import { FacilityMaterials } from '../core/AssetManager';
import { FlickeringLights } from '../effects/FlickeringLights';

export class Lighting {
  readonly hemiLight: THREE.HemisphereLight;
  readonly flickerController: FlickeringLights;
  readonly zoneLights: {
    reception: THREE.PointLight;
    maintOffice: THREE.PointLight;
    corridorSouth: THREE.PointLight;
    corridorMid: THREE.PointLight;
    corridorNorth: THREE.PointLight;
    electrical: THREE.PointLight;
    storage: THREE.PointLight;
    security: THREE.PointLight;
    lab: THREE.PointLight;
    restricted: THREE.PointLight;
    emergencyRed: THREE.PointLight;
  };

  private lightFixtures: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene, mats: FacilityMaterials) {
    // Balanced underground industrial fill so geometry silhouettes stay readable
    this.hemiLight = new THREE.HemisphereLight(0x7d9e89, 0x1e2420, 0.85);
    scene.add(this.hemiLight);

    this.flickerController = new FlickeringLights(mats.lightFixtureOn, mats.lightFixtureOff);

    const makePoint = (x: number, y: number, z: number, color: number, intensity: number, distance: number) => {
      const l = new THREE.PointLight(color, intensity, distance, 1.4);
      l.position.set(x, y, z);
      scene.add(l);
      return l;
    };

    // Physical candela-scaled point lights (Three.js r187)
    this.zoneLights = {
      reception: makePoint(0, 4.05, 16.5, 0xdff2dc, 34, 22),
      maintOffice: makePoint(10, 4.05, 16.0, 0xe8e0be, 26, 18),
      corridorSouth: makePoint(0, 4.05, 8.0, 0xc4dec7, 22, 18),
      corridorMid: makePoint(0, 4.05, 0.5, 0xb2ceb8, 18, 18),
      corridorNorth: makePoint(0, 4.05, -6.5, 0xa8c4b0, 16, 17),
      electrical: makePoint(-10, 4.05, 7.0, 0xe6c785, 9, 20),
      storage: makePoint(10, 4.05, 4.5, 0xa4c4ae, 16, 19),
      security: makePoint(-9, 4.05, -4.5, 0x73d4a2, 8, 18),
      lab: makePoint(10, 4.05, -6.2, 0xbbe8da, 9, 19),
      restricted: makePoint(0, 4.05, -16.0, 0xc93b2e, 28, 24),
      emergencyRed: makePoint(0, 3.85, -10.8, 0xe03528, 22, 16),
    };

    this.flickerController.add(this.zoneLights.corridorMid, 18, 8.5);
    this.flickerController.add(this.zoneLights.emergencyRed, 22, 3.4);
  }

  registerFixture(mesh: THREE.Mesh): void {
    this.lightFixtures.push(mesh);
  }

  setPowerRestored(restored: boolean): void {
    this.zoneLights.electrical.intensity = restored ? 34 : 9;
    this.zoneLights.security.intensity = restored ? 30 : 8;
    this.zoneLights.storage.intensity = restored ? 24 : 16;
  }

  setLabPowerRestored(restored: boolean): void {
    this.zoneLights.lab.intensity = restored ? 34 : 9;
  }

  blackoutCorridor(): void {
    this.zoneLights.corridorNorth.intensity = 4.5;
  }

  update(elapsed: number): void {
    this.flickerController.update(elapsed);
  }
}
