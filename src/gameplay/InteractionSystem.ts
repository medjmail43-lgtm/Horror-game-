import * as THREE from 'three';
import { PLAYER_CONFIG } from '../config';
import { Door } from '../environment/Door';
import { GeneratorData, LockerData, RelayData, WorldPickup } from '../environment/Decorations';

export type InteractablePayload =
  | { type: 'door'; id: string; door: Door }
  | { type: 'locker'; id: string; locker: LockerData }
  | { type: 'pickup'; id: string; pickup: WorldPickup }
  | { type: 'breaker'; id: string }
  | { type: 'generator'; id: string; generator: GeneratorData }
  | { type: 'cctv'; id: string }
  | { type: 'lab_power'; id: string }
  | { type: 'relay'; id: string; relay: RelayData }
  | { type: 'escape_lift'; id: string };

export interface RaycastTarget {
  payload: InteractablePayload;
  prompt: string;
  distance: number;
}

const _centerNDC = new THREE.Vector2(0, 0);

export class InteractionSystem {
  private raycaster = new THREE.Raycaster();
  private camera: THREE.Camera;
  private targets: THREE.Object3D[] = [];
  private scanTimer = 0;

  currentTarget: RaycastTarget | null = null;

  constructor(camera: THREE.Camera, scene: THREE.Scene) {
    this.camera = camera;
    this.raycaster.layers.set(1);
    this.raycaster.near = 0.08;
    this.raycaster.far = PLAYER_CONFIG.interactDistance;
    this.rebuildTargetCache(scene);
  }

  rebuildTargetCache(scene: THREE.Scene): void {
    this.targets = [];
    scene.traverse((obj) => {
      if (obj.userData.interactable) {
        this.targets.push(obj);
      }
    });
  }

  update(
    delta: number,
    promptFormatter: (payload: InteractablePayload) => string
  ): RaycastTarget | null {
    // 15 Hz targeted raycast over cached interactable proxies eliminates whole-scene traversal overhead
    this.scanTimer += delta;
    if (this.scanTimer < 0.066) {
      return this.currentTarget;
    }
    this.scanTimer = 0;

    this.raycaster.setFromCamera(_centerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.targets, false);

    for (let i = 0; i < hits.length; i++) {
      const obj = hits[i].object;
      const payload = obj.userData.interactable as InteractablePayload | undefined;
      if (!payload) continue;
      if (payload.type === 'pickup' && payload.pickup.collected) continue;

      this.currentTarget = {
        payload,
        prompt: promptFormatter(payload),
        distance: hits[i].distance,
      };
      return this.currentTarget;
    }

    this.currentTarget = null;
    return null;
  }
}
