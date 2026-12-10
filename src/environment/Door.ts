import * as THREE from 'three';
import { FacilityMaterials } from '../core/AssetManager';
import { PlayerCollision } from '../player/PlayerCollision';

export interface DoorOptions {
  id: string;
  label: string;
  position: THREE.Vector3;
  axis: 'x' | 'z'; // 'x' = wall runs along X (door blocks Z passage), 'z' = wall runs along Z
  locked?: boolean;
  requiredKeyId?: string;
  keypadCode?: string;
  requiresPower?: boolean;
  isOpen?: boolean;
}

export class Door {
  readonly id: string;
  readonly label: string;
  readonly group = new THREE.Group();
  readonly panelGroup = new THREE.Group();
  readonly colliderId: string;
  readonly interactMesh: THREE.Mesh;

  locked: boolean;
  requiredKeyId?: string;
  keypadCode?: string;
  requiresPower: boolean;
  isOpen: boolean;

  private openFactor = 0;
  private statusMat: THREE.MeshStandardMaterial;
  private collision: PlayerCollision;

  constructor(opts: DoorOptions, mats: FacilityMaterials, collision: PlayerCollision) {
    this.id = opts.id;
    this.label = opts.label;
    this.locked = Boolean(opts.locked);
    this.requiredKeyId = opts.requiredKeyId;
    this.keypadCode = opts.keypadCode;
    this.requiresPower = Boolean(opts.requiresPower);
    this.isOpen = Boolean(opts.isOpen);
    this.openFactor = this.isOpen ? 1 : 0;
    this.colliderId = `door_${opts.id}`;
    this.collision = collision;

    this.group.position.copy(opts.position);
    if (opts.axis === 'z') {
      this.group.rotation.y = Math.PI / 2;
    }

    // Door frame (3 parts)
    const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.38), mats.wallTrim);
    frameLeft.position.set(-1.02, 1.375, 0);
    const frameRight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.38), mats.wallTrim);
    frameRight.position.set(1.02, 1.375, 0);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.8, 0.38), mats.wallTrim);
    frameTop.position.set(0, 3.6, 0);
    this.group.add(frameLeft, frameRight, frameTop);

    // Status LED
    this.statusMat = new THREE.MeshStandardMaterial({
      color: this.locked ? 0xb9382c : 0x4c8c64,
      emissive: new THREE.Color(this.locked ? 0xb9382c : 0x4c8c64),
      emissiveIntensity: 1.2,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.42), this.statusMat);
    led.position.set(0.8, 2.65, 0);
    this.group.add(led);

    // Sliding door leaf (4 parts)
    const leafBody = new THREE.Mesh(new THREE.BoxGeometry(1.86, 2.7, 0.14), mats.rustedMetal);
    leafBody.position.set(0, 1.35, 0);
    leafBody.castShadow = true;
    leafBody.receiveShadow = true;

    const hazardBand = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.24, 0.16), mats.hazardMetal);
    hazardBand.position.set(0, 0.4, 0);

    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.17), mats.wallTrim);
    windowFrame.position.set(0, 1.72, 0);

    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.22), mats.brushedSteel);
    handleBar.position.set(-0.55, 1.15, 0);

    this.panelGroup.add(leafBody, hazardBand, windowFrame, handleBar);
    this.panelGroup.position.x = this.openFactor * 1.72;
    this.group.add(this.panelGroup);

    this.interactMesh = leafBody;
    this.interactMesh.layers.enable(1);
    this.interactMesh.userData.interactable = {
      type: 'door',
      id: this.id,
      door: this,
    };

    // Register collision AABB
    const halfW = opts.axis === 'x' ? 0.95 : 0.16;
    const halfD = opts.axis === 'x' ? 0.16 : 0.95;
    collision.addBox({
      id: this.colliderId,
      minX: opts.position.x - halfW,
      maxX: opts.position.x + halfW,
      minZ: opts.position.z - halfD,
      maxZ: opts.position.z + halfD,
      active: !this.isOpen,
      blocksSight: true,
    });
  }

  setOpen(open: boolean): void {
    this.isOpen = open;
    this.collision.setColliderActive(this.colliderId, !open);
  }

  unlock(): void {
    this.locked = false;
    this.statusMat.color.setHex(0x4c8c64);
    this.statusMat.emissive.setHex(0x4c8c64);
  }

  update(delta: number): void {
    const target = this.isOpen ? 1 : 0;
    if (Math.abs(this.openFactor - target) > 0.002) {
      this.openFactor = THREE.MathUtils.damp(this.openFactor, target, 7.5, delta);
      this.panelGroup.position.x = this.openFactor * 1.72;
    }
  }
}
