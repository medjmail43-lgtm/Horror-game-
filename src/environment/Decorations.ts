import * as THREE from 'three';
import { AssetManager, FacilityMaterials } from '../core/AssetManager';

export interface LockerData {
  id: string;
  hidePos: THREE.Vector3;
  exitPos: THREE.Vector3;
  peekYaw: number;
  mesh: THREE.Object3D;
}

export interface GeneratorData {
  id: string; // 'ALPHA' | 'GAMMA' | 'BETA'
  ledMat: THREE.MeshStandardMaterial;
  mesh: THREE.Object3D;
  position: THREE.Vector3;
  activated: boolean;
}

export interface RelayData {
  index: number;
  ringMesh: THREE.Mesh;
  ledMat: THREE.MeshStandardMaterial;
  aligned: boolean;
}

export interface WorldPickup {
  worldId: string;
  itemId: string;
  group: THREE.Group;
  collected: boolean;
}

export class Decorations {
  static createDesk(mats: FacilityMaterials): THREE.Group {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.9), mats.woodDesk);
    top.position.set(0, 0.76, 0);
    top.castShadow = true;
    top.receiveShadow = true;

    const legGeo = new THREE.BoxGeometry(0.08, 0.74, 0.8);
    const leftPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.82), mats.rustedMetal);
    leftPedestal.position.set(-0.78, 0.36, 0);
    const rightLeg = new THREE.Mesh(legGeo, mats.wallTrim);
    rightLeg.position.set(1.0, 0.37, 0);
    const backModesty = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.45, 0.05), mats.wallTrim);
    backModesty.position.set(0, 0.5, -0.38);

    g.add(top, leftPedestal, rightLeg, backModesty);
    return g;
  }

  static createCRTComputer(mats: FacilityMaterials): THREE.Group {
    const g = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.44), mats.darkPlastic);
    tower.position.set(0, 0.07, 0);
    const monitorBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.38), mats.darkPlastic);
    monitorBase.position.set(0, 0.33, -0.02);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), mats.screenGlow);
    screen.position.set(0, 0.34, 0.175);
    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.16), mats.brushedSteel);
    keyboard.position.set(0, 0.015, 0.32);

    g.add(tower, monitorBase, screen, keyboard);
    return g;
  }

  static createChair(mats: FacilityMaterials, tipped = false): THREE.Group {
    const g = new THREE.Group();
    const inner = new THREE.Group();

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 8), mats.brushedSteel);
    base.position.y = 0.03;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 8), mats.brushedSteel);
    stem.position.y = 0.24;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.48), mats.darkPlastic);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.06), mats.darkPlastic);
    back.position.set(0, 0.73, -0.21);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.34), mats.brushedSteel);
    armL.position.set(-0.24, 0.58, -0.02);
    const armR = armL.clone();
    armR.position.x = 0.24;

    inner.add(base, stem, seat, back, armL, armR);
    if (tipped) {
      inner.rotation.z = Math.PI * 0.48;
      inner.position.set(0.28, 0.27, 0);
    }
    g.add(inner);
    return g;
  }

  static createFilingCabinet(mats: FacilityMaterials, openDrawer = 1, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number) =>
      assets ? assets.getSharedBox(w, h, d) : new THREE.BoxGeometry(w, h, d);
    const plane = (w: number, h: number) =>
      assets ? assets.getSharedPlane(w, h) : new THREE.PlaneGeometry(w, h);

    const body = new THREE.Mesh(box(0.58, 1.46, 0.72), mats.rustedMetal);
    body.position.y = 0.73;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    for (let d = 0; d < 4; d++) {
      const pull = d === openDrawer ? 0.34 : 0.02;
      const drawerGroup = new THREE.Group();
      drawerGroup.position.set(0, 0.22 + d * 0.34, 0.36 + pull);

      const face = new THREE.Mesh(box(0.52, 0.3, 0.04), mats.wallTrim);
      const handle = new THREE.Mesh(box(0.16, 0.025, 0.03), mats.brushedSteel);
      handle.position.set(0, 0.04, 0.03);
      const labelSlot = new THREE.Mesh(box(0.14, 0.05, 0.01), mats.paperSheet);
      labelSlot.position.set(0, -0.04, 0.025);
      drawerGroup.add(face, handle, labelSlot);

      if (d === openDrawer) {
        const tray = new THREE.Mesh(box(0.48, 0.2, 0.36), mats.darkPlastic);
        tray.position.set(0, -0.02, -0.2);
        drawerGroup.add(tray);

        for (let f = 0; f < 5; f++) {
          const folder = new THREE.Mesh(
            box(0.42, 0.24, 0.016),
            f % 2 === 0 ? mats.fileFolder : mats.paperSheet
          );
          folder.position.set(0, 0.02, -0.08 - f * 0.055);
          folder.rotation.x = 0.14 - (f % 3) * 0.08;
          drawerGroup.add(folder);
        }
      }
      g.add(drawerGroup);
    }

    const topFolder = new THREE.Mesh(box(0.32, 0.025, 0.4), mats.fileFolder);
    topFolder.position.set(0.03, 1.475, 0.04);
    topFolder.rotation.y = 0.28;
    const topPaper = new THREE.Mesh(plane(0.24, 0.32), mats.paperSheet);
    topPaper.rotation.x = -Math.PI / 2;
    topPaper.rotation.z = -0.22;
    topPaper.position.set(-0.04, 1.49, -0.05);
    g.add(topFolder, topPaper);

    return g;
  }

  static createKeyRack(mats: FacilityMaterials, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number) =>
      assets ? assets.getSharedBox(w, h, d) : new THREE.BoxGeometry(w, h, d);
    const board = new THREE.Mesh(box(0.72, 0.48, 0.05), mats.wallTrim);
    board.position.z = 0.025;
    const backing = new THREE.Mesh(box(0.64, 0.4, 0.015), mats.darkPlastic);
    backing.position.z = 0.052;
    g.add(board, backing);

    const keyMat = mats.hazardMetal;
    const ringGeo = new THREE.TorusGeometry(0.018, 0.004, 6, 10);
    const hookGeo = box(0.015, 0.015, 0.035);
    const bladeGeo = box(0.012, 0.058, 0.005);

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const kx = -0.22 + col * 0.145;
        const ky = 0.1 - row * 0.18;
        const hook = new THREE.Mesh(hookGeo, mats.brushedSteel);
        hook.position.set(kx, ky, 0.072);
        g.add(hook);

        if ((row === 0 && col === 2) || (row === 1 && col === 1)) continue;

        const keyRing = new THREE.Mesh(ringGeo, keyMat);
        keyRing.position.set(kx, ky - 0.02, 0.084);
        const keyBlade = new THREE.Mesh(bladeGeo, keyMat);
        keyBlade.position.set(kx, ky - 0.058, 0.084);
        keyBlade.rotation.z = (col % 2 === 0 ? 1 : -1) * 0.08;
        g.add(keyRing, keyBlade);
      }
    }
    return g;
  }

  static createNoticeBoard(mats: FacilityMaterials, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number) =>
      assets ? assets.getSharedBox(w, h, d) : new THREE.BoxGeometry(w, h, d);
    const plane = (w: number, h: number) =>
      assets ? assets.getSharedPlane(w, h) : new THREE.PlaneGeometry(w, h);

    const frame = new THREE.Mesh(box(1.65, 1.02, 0.05), mats.wallTrim);
    const cork = new THREE.Mesh(box(1.52, 0.9, 0.03), mats.woodDesk);
    cork.position.z = 0.02;
    g.add(frame, cork);

    const noteGeo = plane(0.24, 0.3);
    const coords: Array<[number, number, number, boolean]> = [
      [-0.5, 0.2, 0.08, false],
      [-0.18, 0.18, -0.1, true],
      [0.16, 0.22, 0.06, false],
      [0.48, 0.16, -0.14, false],
      [-0.36, -0.18, -0.05, true],
      [0.05, -0.2, 0.12, false],
      [0.42, -0.19, 0.04, true],
    ];
    coords.forEach(([nx, ny, rot, isFolder]) => {
      const m = new THREE.Mesh(noteGeo, isFolder ? mats.fileFolder : mats.paperSheet);
      m.position.set(nx, ny, 0.042);
      m.rotation.z = rot;
      g.add(m);
    });
    return g;
  }

  static createFireExtinguisher(mats: FacilityMaterials, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const cyl = (rt: number, rb: number, h: number, seg = 10) =>
      assets ? assets.getSharedCylinder(rt, rb, h, seg) : new THREE.CylinderGeometry(rt, rb, h, seg);
    const tank = new THREE.Mesh(cyl(0.095, 0.095, 0.56, 10), mats.emergencyRed);
    tank.position.y = 0.28;
    const collar = new THREE.Mesh(cyl(0.035, 0.075, 0.09, 10), mats.brushedSteel);
    collar.position.y = 0.6;
    const horn = new THREE.Mesh(cyl(0.015, 0.038, 0.14, 8), mats.darkPlastic);
    horn.rotation.z = Math.PI / 3;
    horn.position.set(0.08, 0.58, 0);
    g.add(tank, collar, horn);
    return g;
  }

  static createTrashBin(mats: FacilityMaterials, tipped = false, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const cyl = (rt: number, rb: number, h: number, seg = 10) =>
      assets ? assets.getSharedCylinder(rt, rb, h, seg) : new THREE.CylinderGeometry(rt, rb, h, seg);
    const bin = new THREE.Mesh(cyl(0.18, 0.14, 0.44, 10), mats.darkPlastic);
    bin.position.y = 0.22;
    const rim = new THREE.Mesh(cyl(0.19, 0.18, 0.04, 10), mats.brushedSteel);
    rim.position.y = 0.43;
    const inner = new THREE.Group();
    inner.add(bin, rim);
    if (tipped) {
      inner.rotation.z = Math.PI * 0.48;
      inner.position.set(0.22, 0.16, 0);
    }
    g.add(inner);
    return g;
  }

  static createToolbox(mats: FacilityMaterials, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number) =>
      assets ? assets.getSharedBox(w, h, d) : new THREE.BoxGeometry(w, h, d);
    const base = new THREE.Mesh(box(0.46, 0.19, 0.24), mats.emergencyRed);
    base.position.y = 0.095;
    const lid = new THREE.Mesh(box(0.47, 0.06, 0.25), mats.rustedMetal);
    lid.position.y = 0.215;
    const handle = new THREE.Mesh(box(0.18, 0.04, 0.04), mats.brushedSteel);
    handle.position.y = 0.26;
    g.add(base, lid, handle);
    return g;
  }

  static createCautionCone(mats: FacilityMaterials, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number) =>
      assets ? assets.getSharedBox(w, h, d) : new THREE.BoxGeometry(w, h, d);
    const cyl = (rt: number, rb: number, h: number, seg = 10) =>
      assets ? assets.getSharedCylinder(rt, rb, h, seg) : new THREE.CylinderGeometry(rt, rb, h, seg);
    const base = new THREE.Mesh(box(0.36, 0.04, 0.36), mats.darkPlastic);
    base.position.y = 0.02;
    const cone = new THREE.Mesh(cyl(0.035, 0.14, 0.56, 10), mats.cautionOrange);
    cone.position.y = 0.3;
    const collar = new THREE.Mesh(cyl(0.085, 0.105, 0.11, 10), mats.paperSheet);
    collar.position.y = 0.34;
    g.add(base, cone, collar);
    return g;
  }

  static createSpecimenJar(mats: FacilityMaterials, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const cyl = (rt: number, rb: number, h: number, seg = 10) =>
      assets ? assets.getSharedCylinder(rt, rb, h, seg) : new THREE.CylinderGeometry(rt, rb, h, seg);
    const glass = new THREE.Mesh(cyl(0.075, 0.075, 0.24, 10), mats.glassPanel);
    glass.position.y = 0.12;
    const fluid = new THREE.Mesh(cyl(0.06, 0.06, 0.18, 8), mats.floorGuideStrip);
    fluid.position.y = 0.11;
    const cap = new THREE.Mesh(cyl(0.08, 0.08, 0.035, 10), mats.brushedSteel);
    cap.position.y = 0.25;
    g.add(fluid, glass, cap);
    return g;
  }

  static createPaperScatterCluster(
    mats: FacilityMaterials,
    count = 6,
    seed = 1,
    assets?: AssetManager
  ): THREE.Group {
    const g = new THREE.Group();
    const sheetGeo = assets ? assets.getSharedPlane(0.24, 0.32) : new THREE.PlaneGeometry(0.24, 0.32);
    const folderGeo = assets ? assets.getSharedBox(0.28, 0.012, 0.35) : new THREE.BoxGeometry(0.28, 0.012, 0.35);

    for (let i = 0; i < count; i++) {
      const angle = ((i * 2.17 + seed * 1.31) % 6.28);
      const radius = 0.06 + ((i * 0.17 + seed * 0.11) % 0.42);
      const isFolder = i % 3 === 0;
      const mesh = isFolder
        ? new THREE.Mesh(folderGeo, mats.fileFolder)
        : new THREE.Mesh(sheetGeo, mats.paperSheet);

      if (!isFolder) {
        mesh.rotation.x = -Math.PI / 2;
        mesh.rotation.z = ((i * 1.9 + seed) % 3.14) - 1.57;
      } else {
        mesh.rotation.y = ((i * 1.5 + seed) % 3.14);
      }
      mesh.position.set(
        Math.cos(angle) * radius,
        0.008 + i * 0.0035,
        Math.sin(angle) * radius
      );
      g.add(mesh);
    }
    return g;
  }

  static createDeskClutter(mats: FacilityMaterials, seed = 1, assets?: AssetManager): THREE.Group {
    const g = new THREE.Group();
    const box = (w: number, h: number, d: number) =>
      assets ? assets.getSharedBox(w, h, d) : new THREE.BoxGeometry(w, h, d);
    const papers = Decorations.createPaperScatterCluster(mats, 5, seed, assets);
    papers.position.set(0.35, 0, 0.06);
    g.add(papers);

    const binderA = new THREE.Mesh(box(0.28, 0.032, 0.36), mats.fileFolder);
    binderA.position.set(-0.55, 0.016, 0.14);
    binderA.rotation.y = 0.18;
    const binderB = new THREE.Mesh(box(0.26, 0.028, 0.34), mats.rustedMetal);
    binderB.position.set(-0.53, 0.046, 0.13);
    binderB.rotation.y = -0.14;

    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10), mats.paperSheet);
    mug.position.set(0.75, 0.05, -0.18);

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 10), mats.darkPlastic);
    lampBase.position.set(0.82, 0.015, 0.18);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.32, 6), mats.brushedSteel);
    lampArm.position.set(0.8, 0.17, 0.16);
    lampArm.rotation.z = 0.25;
    const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 10), mats.rustedMetal);
    lampHead.position.set(0.7, 0.31, 0.14);
    lampHead.rotation.z = 0.85;

    g.add(binderA, binderB, mug, lampBase, lampArm, lampHead);
    return g;
  }

  static createLocker(
    id: string,
    pos: THREE.Vector3,
    rotY: number,
    mats: FacilityMaterials
  ): { group: THREE.Group; data: LockerData } {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = rotY;

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.25, 0.06), mats.rustedMetal);
    back.position.set(0, 1.125, -0.45);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.25, 0.9), mats.rustedMetal);
    left.position.set(-0.45, 1.125, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.25, 0.9), mats.rustedMetal);
    right.position.set(0.45, 1.125, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.92), mats.wallTrim);
    top.position.set(0, 2.25, 0);
    // Slightly ajar louvered front door
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.15, 0.05), mats.brushedSteel);
    door.position.set(-0.42, 1.1, 0.44);
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.42, 0, 0.44);
    door.position.set(0.42, 1.1, 0);
    doorPivot.add(door);
    doorPivot.rotation.y = -0.32;

    const vents = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.25, 0.07), mats.darkPlastic);
    vents.position.set(0.42, 1.78, 0);
    doorPivot.add(vents);

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.2, 0.95),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, 1.1, 0);
    hitProxy.layers.enable(1);

    g.add(back, left, right, top, doorPivot, hitProxy);

    const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    const hidePos = pos.clone().addScaledVector(forward, 0.02);
    hidePos.y = 1.62;
    const exitPos = pos.clone().addScaledVector(forward, 1.25);
    exitPos.y = 1.68;

    const data: LockerData = {
      id,
      hidePos,
      exitPos,
      peekYaw: rotY,
      mesh: hitProxy,
    };
    hitProxy.userData.interactable = {
      type: 'locker',
      id,
      locker: data,
    };

    return { group: g, data };
  }

  static createGenerator(
    id: 'ALPHA' | 'GAMMA' | 'BETA',
    pos: THREE.Vector3,
    mats: FacilityMaterials
  ): { group: THREE.Group; data: GeneratorData } {
    const g = new THREE.Group();
    g.position.copy(pos);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 1.15), mats.wallTrim);
    plinth.position.y = 0.08;

    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 0.95), mats.rustedMetal);
    housing.position.y = 0.78;
    housing.castShadow = true;
    housing.receiveShadow = true;

    const turbine = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.85, 12), mats.brushedSteel);
    turbine.rotation.z = Math.PI / 2;
    turbine.position.set(0.25, 1.48, 0);

    const hazardTrim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.97), mats.hazardMetal);
    hazardTrim.position.y = 0.24;

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 8), mats.darkPlastic);
    exhaust.position.set(-0.55, 1.75, -0.2);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xb9382c,
      emissive: new THREE.Color(0xb9382c),
      emissiveIntensity: 1.4,
    });
    const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.06), ledMat);
    statusLed.position.set(0, 1.15, 0.49);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.35, 0.12), mats.hazardMetal);
    lever.position.set(-0.35, 0.9, 0.51);
    lever.layers.enable(1);
    housing.layers.enable(1);

    g.add(plinth, housing, turbine, hazardTrim, exhaust, statusLed, lever);

    const data: GeneratorData = {
      id,
      ledMat,
      mesh: housing,
      position: pos.clone(),
      activated: false,
    };

    const payload = { type: 'generator', id, generator: data };
    housing.userData.interactable = payload;
    lever.userData.interactable = payload;

    return { group: g, data };
  }

  static createBreakerPanel(pos: THREE.Vector3, rotY: number, mats: FacilityMaterials): {
    group: THREE.Group;
    ledMat: THREE.MeshStandardMaterial;
  } {
    const g = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = rotY;

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.28, 0.24), mats.rustedMetal);
    box.position.y = 1.45;
    box.layers.enable(1);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.18, 0.05), mats.hazardMetal);
    door.position.set(0, 1.45, 0.13);
    door.layers.enable(1);

    const fuseSlot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.08), mats.darkPlastic);
    fuseSlot.position.set(-0.18, 1.45, 0.15);
    fuseSlot.layers.enable(1);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xb9382c,
      emissive: new THREE.Color(0xb9382c),
      emissiveIntensity: 1.5,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), ledMat);
    led.position.set(0.2, 1.88, 0.16);

    const payload = { type: 'breaker', id: 'main_breaker' };
    box.userData.interactable = payload;
    door.userData.interactable = payload;
    fuseSlot.userData.interactable = payload;

    g.add(box, door, fuseSlot, led);
    return { group: g, ledMat };
  }

  static createLabContainmentTank(pos: THREE.Vector3, mats: FacilityMaterials): THREE.Group {
    const g = new THREE.Group();
    g.position.copy(pos);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.35, 16), mats.wallTrim);
    base.position.y = 0.175;

    const fluid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 2.0, 14),
      new THREE.MeshStandardMaterial({
        color: 0x1b4d3e,
        emissive: new THREE.Color(0x164a38),
        emissiveIntensity: 0.75,
        roughness: 0.3,
        transparent: true,
        opacity: 0.55,
      })
    );
    fluid.position.y = 1.35;

    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 2.1, 16), mats.glassPanel);
    glass.position.y = 1.38;
    glass.renderOrder = 2;

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.6, 0.3, 16), mats.brushedSteel);
    cap.position.y = 2.58;

    const ribs = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.08, 16), mats.hazardMetal);
    ribs.position.y = 0.38;

    g.add(base, fluid, glass, cap, ribs);
    return g;
  }

  static createRelayPedestal(index: number, pos: THREE.Vector3, mats: FacilityMaterials): {
    group: THREE.Group;
    data: RelayData;
  } {
    const g = new THREE.Group();
    g.position.copy(pos);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.95, 10), mats.wallTrim);
    base.position.y = 0.475;
    base.layers.enable(1);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), mats.hazardMetal);
    collar.position.y = 1.02;
    collar.layers.enable(1);

    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), mats.brushedSteel);
    ringMesh.position.y = 1.42;
    ringMesh.layers.enable(1);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xb9382c,
      emissive: new THREE.Color(0xb9382c),
      emissiveIntensity: 1.5,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), ledMat);
    core.position.y = 1.42;
    core.layers.enable(1);

    const data: RelayData = {
      index,
      ringMesh,
      ledMat,
      aligned: false,
    };

    const payload = { type: 'relay', id: `relay_${index}`, relay: data };
    base.userData.interactable = payload;
    collar.userData.interactable = payload;
    ringMesh.userData.interactable = payload;
    core.userData.interactable = payload;

    g.add(base, collar, ringMesh, core);
    return { group: g, data };
  }

  static createPickupProp(
    worldId: string,
    itemId: string,
    pos: THREE.Vector3,
    kind: 'key' | 'battery' | 'fuse' | 'card' | 'doc' | 'audio',
    mats: FacilityMaterials
  ): WorldPickup {
    const g = new THREE.Group();
    g.position.copy(pos);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.38, 0.45),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.y = 0.12;
    hitBox.layers.enable(1);
    g.add(hitBox);

    if (kind === 'key') {
      const mat = itemId === 'key_containment' ? mats.emergencyRed : mats.hazardMetal;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.08, 0.03, 0);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.03), mat);
      shaft.position.set(0.03, 0.03, 0);
      g.add(ring, shaft);
    } else if (kind === 'battery') {
      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10),
        new THREE.MeshStandardMaterial({ color: 0x2f7d58, emissive: 0x164a32, emissiveIntensity: 0.6 })
      );
      cell.position.y = 0.09;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), mats.brushedSteel);
      cap.position.y = 0.19;
      g.add(cell, cap);
    } else if (kind === 'fuse') {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.22, 10),
        new THREE.MeshStandardMaterial({ color: 0xd9a84e, emissive: 0x6b4710, emissiveIntensity: 0.55 })
      );
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.05;
      const endA = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), mats.brushedSteel);
      endA.rotation.z = Math.PI / 2;
      endA.position.set(-0.12, 0.05, 0);
      const endB = endA.clone();
      endB.position.set(0.12, 0.05, 0);
      g.add(body, endA, endB);
    } else if (kind === 'card') {
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.015, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xd8deda, emissive: 0x234c3a, emissiveIntensity: 0.45 })
      );
      card.position.y = 0.02;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.03), mats.emergencyRed);
      stripe.position.set(0, 0.021, -0.025);
      g.add(card, stripe);
    } else if (kind === 'audio') {
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.12), mats.darkPlastic);
      tape.position.y = 0.025;
      const label = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 0.043, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xd4923a, emissive: 0x452809, emissiveIntensity: 0.4 })
      );
      label.position.y = 0.025;
      g.add(tape, label);
    } else {
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.014, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xd8d3c2, roughness: 0.9 })
      );
      paper.position.y = 0.015;
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.04), mats.brushedSteel);
      clip.position.set(0, 0.02, -0.14);
      g.add(paper, clip);
    }

    // Subtle beacon ring so pickups remain legible in dim horror rooms
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.145, 16),
      new THREE.MeshBasicMaterial({
        color: kind === 'doc' ? 0xd8d3c2 : 0xd4923a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
      })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.y = 0.008;
    g.add(marker);

    const pickup: WorldPickup = {
      worldId,
      itemId,
      group: g,
      collected: false,
    };

    hitBox.userData.interactable = {
      type: 'pickup',
      id: worldId,
      pickup,
    };

    return pickup;
  }
}
