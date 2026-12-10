import * as THREE from 'three';
import { AssetManager, FacilityMaterials } from '../core/AssetManager';
import { PlayerCollision } from '../player/PlayerCollision';
import { SECURITY_DOOR_CODE, LAB_DOOR_CODE } from '../data/Puzzles';
import { Door } from './Door';
import {
  Decorations,
  GeneratorData,
  LockerData,
  RelayData,
  WorldPickup,
} from './Decorations';
import { RoomBounds, RoomBuilder } from './Room';

export interface NavNode {
  id: string;
  position: THREE.Vector3;
  neighbors: string[];
}

export interface TriggerZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  triggered: boolean;
}

export interface BuiltFacility {
  root: THREE.Group;
  doors: Map<string, Door>;
  lockers: LockerData[];
  generators: Map<'ALPHA' | 'GAMMA' | 'BETA', GeneratorData>;
  relays: RelayData[];
  pickups: WorldPickup[];
  breakerLedMat: THREE.MeshStandardMaterial;
  labPowerLedMat: THREE.MeshStandardMaterial;
  escapeLiftLedMat: THREE.MeshStandardMaterial;
  navNodes: Map<string, NavNode>;
  patrolRoute: string[];
  triggers: TriggerZone[];
  lightFixtures: THREE.Mesh[];
}

export class FacilityBuilder {
  static build(mats: FacilityMaterials, collision: PlayerCollision, assets: AssetManager): BuiltFacility {
    const root = new THREE.Group();
    const rb = new RoomBuilder(mats, collision);
    root.add(rb.group);

    const rooms: RoomBounds[] = [
      { id: 'reception', name: 'Reception', minX: -6, maxX: 6, minZ: 12, maxZ: 22 },
      { id: 'maint_office', name: 'Maintenance Office', minX: 6, maxX: 14, minZ: 12, maxZ: 20 },
      { id: 'corridor', name: 'Central Corridor', minX: -4, maxX: 4, minZ: -10, maxZ: 12 },
      { id: 'electrical', name: 'Electrical Room', minX: -16, maxX: -4, minZ: 2, maxZ: 12 },
      { id: 'security', name: 'Security Control', minX: -14, maxX: -4, minZ: -9, maxZ: 0 },
      { id: 'storage', name: 'Underground Storage', minX: 4, maxX: 16, minZ: -1, maxZ: 10 },
      { id: 'lab', name: 'Research Laboratory', minX: 4, maxX: 16, minZ: -10, maxZ: -2.5 },
      { id: 'restricted', name: 'Restricted Area', minX: -10, maxX: 10, minZ: -22, maxZ: -10 },
    ];
    rooms.forEach((r) => rb.addFloorAndCeiling(r));

    // Perimeter & partition walls with exact 2.0m doorway gaps!
    // 1. Reception (X: -6..6, Z: 12..22)
    rb.addWallSegment('w_rec_s', -6, 22, 6, 22);
    rb.addWallSegment('w_rec_w', -6, 12, -6, 22);
    rb.addWallSegment('w_rec_n1', -6, 12, -1.0, 12);
    rb.addWallSegment('w_rec_n2', 1.0, 12, 6, 12); // gap at X: -1..1 for door_reception_hall
    rb.addWallSegment('w_rec_e1', 6, 12, 6, 15.0);
    rb.addWallSegment('w_rec_e2', 6, 17.0, 6, 22); // gap at Z: 15..17 for door_maint_office

    // 2. Maintenance Office (X: 6..14, Z: 12..20)
    rb.addWallSegment('w_mo_n', 6, 12, 14, 12);
    rb.addWallSegment('w_mo_s', 6, 20, 14, 20);
    rb.addWallSegment('w_mo_e', 14, 12, 14, 20);

    // 3. Central Corridor (X: -4..4, Z: -10..12)
    // West side (-4): Electrical door at Z=7 (6..8), Security door at Z=-4.5 (-5.5..-3.5)
    rb.addWallSegment('w_cor_w1', -4, 8, -4, 12);
    rb.addWallSegment('w_cor_w2', -4, -3.5, -4, 6);
    rb.addWallSegment('w_cor_w3', -4, -10, -4, -5.5);

    // East side (4): Storage door at Z=4.5 (3.5..5.5), Lab door at Z=-6.5 (-7.5..-5.5)
    rb.addWallSegment('w_cor_e1', 4, 5.5, 4, 12);
    rb.addWallSegment('w_cor_e2', 4, -5.5, 4, 3.5);
    rb.addWallSegment('w_cor_e3', 4, -10, 4, -7.5);

    // 4. Electrical Room (X: -16..-4, Z: 2..12)
    rb.addWallSegment('w_el_n', -16, 2, -4, 2);
    rb.addWallSegment('w_el_s', -16, 12, -4, 12);
    rb.addWallSegment('w_el_w', -16, 2, -16, 12);

    // 5. Security Control Room (X: -14..-4, Z: -9..0)
    rb.addWallSegment('w_sec_n', -14, -9, -4, -9);
    rb.addWallSegment('w_sec_s', -14, 0, -4, 0);
    rb.addWallSegment('w_sec_w', -14, -9, -14, 0);

    // 6. Underground Storage (X: 4..16, Z: -1..10)
    rb.addWallSegment('w_st_n', 4, -1, 16, -1);
    rb.addWallSegment('w_st_s', 4, 10, 16, 10);
    rb.addWallSegment('w_st_e', 16, -1, 16, 10);

    // 7. Research Laboratory (X: 4..16, Z: -10..-2.5)
    rb.addWallSegment('w_lab_n', 4, -10, 16, -10);
    rb.addWallSegment('w_lab_s', 4, -2.5, 16, -2.5);
    rb.addWallSegment('w_lab_e', 16, -10, 16, -2.5);

    // 8. Restricted Experimental Area (X: -10..10, Z: -22..-10)
    rb.addWallSegment('w_res_s1', -10, -10, -1.0, -10);
    rb.addWallSegment('w_res_s2', 1.0, -10, 10, -10); // gap at X: -1..1 for door_restricted
    rb.addWallSegment('w_res_w', -10, -22, -10, -10);
    rb.addWallSegment('w_res_e', 10, -22, 10, -10);
    rb.addWallSegment('w_res_n', -10, -22, 10, -22);

    // Doors
    const doors = new Map<string, Door>();
    const addDoor = (d: Door) => {
      doors.set(d.id, d);
      root.add(d.group);
    };

    addDoor(
      new Door(
        {
          id: 'door_reception_hall',
          label: 'Corridor Access Door',
          position: new THREE.Vector3(0, 0, 12),
          axis: 'x',
          locked: false,
        },
        mats,
        collision
      )
    );
    addDoor(
      new Door(
        {
          id: 'door_maint_office',
          label: 'Maintenance Office',
          position: new THREE.Vector3(6, 0, 16),
          axis: 'z',
          locked: false,
        },
        mats,
        collision
      )
    );
    addDoor(
      new Door(
        {
          id: 'door_electrical',
          label: 'Electrical Room',
          position: new THREE.Vector3(-4, 0, 7),
          axis: 'z',
          locked: true,
          requiredKeyId: 'key_maintenance',
        },
        mats,
        collision
      )
    );
    addDoor(
      new Door(
        {
          id: 'door_storage',
          label: 'Underground Storage',
          position: new THREE.Vector3(4, 0, 4.5),
          axis: 'z',
          locked: false,
        },
        mats,
        collision
      )
    );
    addDoor(
      new Door(
        {
          id: 'door_security',
          label: 'Security Control Room',
          position: new THREE.Vector3(-4, 0, -4.5),
          axis: 'z',
          locked: true,
          keypadCode: SECURITY_DOOR_CODE,
          requiresPower: true,
        },
        mats,
        collision
      )
    );
    addDoor(
      new Door(
        {
          id: 'door_lab',
          label: 'Research Laboratory',
          position: new THREE.Vector3(4, 0, -6.5),
          axis: 'z',
          locked: true,
          requiredKeyId: 'card_lab_access',
          keypadCode: LAB_DOOR_CODE,
          requiresPower: true,
        },
        mats,
        collision
      )
    );
    addDoor(
      new Door(
        {
          id: 'door_restricted',
          label: 'Restricted Sector Bulkhead',
          position: new THREE.Vector3(0, 0, -10),
          axis: 'x',
          locked: true,
          requiredKeyId: 'key_containment',
        },
        mats,
        collision
      )
    );

    // Reception Props (Desk + Clutter + Filing Cabinet + Key Rack + Notice Board + Chairs + Spilled Papers)
    const recDesk = Decorations.createDesk(mats);
    recDesk.position.set(-2.8, 0, 15.6);
    root.add(recDesk);
    rb.addPropBoxCollider('col_rec_desk', -2.8, 15.6, 2.3, 1.0, false);

    const recClutter = Decorations.createDeskClutter(mats, 1, assets);
    recClutter.position.set(-2.6, 0.8, 15.6);
    root.add(recClutter);

    const recPc = Decorations.createCRTComputer(mats);
    recPc.position.set(-3.3, 0.8, 15.55);
    recPc.rotation.y = 0.25;
    root.add(recPc);

    const recTippedChair = Decorations.createChair(mats, true);
    recTippedChair.position.set(-2.9, 0, 14.4);
    recTippedChair.rotation.y = 0.7;
    root.add(recTippedChair);

    for (let i = 0; i < 3; i++) {
      const chair = Decorations.createChair(mats, i === 2);
      chair.position.set(3.4, 0, 15.2 + i * 1.6);
      chair.rotation.y = -Math.PI / 2 + (i === 1 ? 0.25 : 0);
      root.add(chair);
      rb.addPropBoxCollider(`col_rec_chair_${i}`, 3.4, 15.2 + i * 1.6, 0.6, 0.6, false);
    }

    const recCab1 = Decorations.createFilingCabinet(mats, 1, assets);
    recCab1.position.set(-5.48, 0, 13.5);
    recCab1.rotation.y = Math.PI / 2;
    root.add(recCab1);
    rb.addPropBoxCollider('col_rec_cab1', -5.48, 13.5, 0.8, 0.7, true);

    const recCab2 = Decorations.createFilingCabinet(mats, 2, assets);
    recCab2.position.set(-5.48, 0, 14.3);
    recCab2.rotation.y = Math.PI / 2;
    root.add(recCab2);
    rb.addPropBoxCollider('col_rec_cab2', -5.48, 14.3, 0.8, 0.7, true);

    const recKeyRack = Decorations.createKeyRack(mats, assets);
    recKeyRack.position.set(-5.88, 1.65, 16.5);
    recKeyRack.rotation.y = Math.PI / 2;
    root.add(recKeyRack);

    const recBoard = Decorations.createNoticeBoard(mats, assets);
    recBoard.position.set(3.2, 1.85, 21.84);
    recBoard.rotation.y = Math.PI;
    root.add(recBoard);

    const recTrash = Decorations.createTrashBin(mats, true, assets);
    recTrash.position.set(-4.35, 0, 15.7);
    recTrash.rotation.y = 0.5;
    root.add(recTrash);

    // Maintenance Office Props
    const maintDesk = Decorations.createDesk(mats);
    maintDesk.position.set(11.4, 0, 15.2);
    maintDesk.rotation.y = -Math.PI / 2;
    root.add(maintDesk);
    rb.addPropBoxCollider('col_maint_desk', 11.4, 15.2, 1.0, 2.3, false);

    const maintClutter = Decorations.createDeskClutter(mats, 3, assets);
    maintClutter.position.set(11.4, 0.8, 15.3);
    maintClutter.rotation.y = -Math.PI / 2;
    root.add(maintClutter);

    const maintChair = Decorations.createChair(mats, false);
    maintChair.position.set(10.35, 0, 15.2);
    maintChair.rotation.y = Math.PI / 2 + 0.35;
    root.add(maintChair);

    const maintCab = Decorations.createFilingCabinet(mats, 2, assets);
    maintCab.position.set(13.45, 0, 13.1);
    maintCab.rotation.y = -Math.PI / 2;
    root.add(maintCab);
    rb.addPropBoxCollider('col_maint_cab', 13.45, 13.1, 0.8, 0.7, true);

    const maintKeyRack = Decorations.createKeyRack(mats, assets);
    maintKeyRack.position.set(9.5, 1.65, 12.12);
    root.add(maintKeyRack);

    const maintBoard = Decorations.createNoticeBoard(mats, assets);
    maintBoard.position.set(13.84, 1.85, 16.0);
    maintBoard.rotation.y = -Math.PI / 2;
    root.add(maintBoard);

    const maintBox = Decorations.createToolbox(mats, assets);
    maintBox.position.set(12.6, 0, 17.8);
    maintBox.rotation.y = 0.4;
    root.add(maintBox);

    // Electrical Room Props (Breaker Panel + 3 Generators)
    const { group: breakerGroup, ledMat: breakerLedMat } = Decorations.createBreakerPanel(
      new THREE.Vector3(-15.72, 0, 8.8),
      Math.PI / 2,
      mats
    );
    root.add(breakerGroup);

    const generators = new Map<'ALPHA' | 'GAMMA' | 'BETA', GeneratorData>();
    const genSpecs: Array<{ id: 'ALPHA' | 'GAMMA' | 'BETA'; x: number; z: number }> = [
      { id: 'ALPHA', x: -13.2, z: 4.0 },
      { id: 'GAMMA', x: -9.8, z: 4.0 },
      { id: 'BETA', x: -6.5, z: 4.0 },
    ];
    genSpecs.forEach((spec) => {
      const { group, data } = Decorations.createGenerator(spec.id, new THREE.Vector3(spec.x, 0, spec.z), mats);
      generators.set(spec.id, data);
      root.add(group);
      rb.addPropBoxCollider(`col_gen_${spec.id}`, spec.x, spec.z, 1.75, 1.2, true);
    });

    // Storage Shelves via InstancedMesh (low draw calls!)
    const shelfPositions = [
      { x: 9.2, z: 1.5 },
      { x: 13.0, z: 1.5 },
      { x: 9.2, z: 7.4 },
      { x: 13.0, z: 7.4 },
    ];
    const shelfPlankGeo = new THREE.BoxGeometry(2.6, 0.08, 0.9);
    const shelfInst = new THREE.InstancedMesh(shelfPlankGeo, mats.rustedMetal, shelfPositions.length * 3);
    const crateGeo = new THREE.BoxGeometry(0.62, 0.52, 0.62);
    const crateInst = new THREE.InstancedMesh(crateGeo, mats.woodDesk, shelfPositions.length * 4);
    const dummy = new THREE.Object3D();
    let sIdx = 0;
    let cIdx = 0;
    shelfPositions.forEach((sp, i) => {
      for (let tier = 0; tier < 3; tier++) {
        dummy.position.set(sp.x, 0.45 + tier * 0.78, sp.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        shelfInst.setMatrixAt(sIdx++, dummy.matrix);
      }
      for (let b = 0; b < 4; b++) {
        dummy.position.set(sp.x - 0.75 + b * 0.5, 0.75 + (b % 2) * 0.78, sp.z);
        dummy.rotation.set(0, (b * 0.25) - 0.2, 0);
        dummy.updateMatrix();
        crateInst.setMatrixAt(cIdx++, dummy.matrix);
      }
      rb.addPropBoxCollider(`col_shelf_${i}`, sp.x, sp.z, 2.7, 1.0, true);
    });
    shelfInst.computeBoundingSphere();
    crateInst.computeBoundingSphere();
    root.add(shelfInst, crateInst);

    // Security Control Room Props (CCTV Console + Lab Aux Power Switch)
    const secDesk = Decorations.createDesk(mats);
    secDesk.position.set(-11.2, 0, -4.6);
    secDesk.rotation.y = Math.PI / 2;
    root.add(secDesk);
    rb.addPropBoxCollider('col_sec_desk', -11.2, -4.6, 1.0, 2.3, false);

    const cctvGroup = new THREE.Group();
    cctvGroup.position.set(-11.2, 0.8, -4.6);
    cctvGroup.rotation.y = Math.PI / 2;
    for (let m = -1; m <= 1; m++) {
      const crt = Decorations.createCRTComputer(mats);
      crt.position.set(m * 0.56, 0, 0);
      crt.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.layers.enable(1);
          c.userData.interactable = { type: 'cctv', id: 'security_cctv' };
        }
      });
      cctvGroup.add(crt);
    }
    root.add(cctvGroup);

    // Lab Aux Power Switch on Security north wall
    const labSwitchGroup = new THREE.Group();
    labSwitchGroup.position.set(-8.5, 0, -8.72);
    const swBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.2), mats.hazardMetal);
    swBox.position.y = 1.45;
    swBox.layers.enable(1);
    const labPowerLedMat = new THREE.MeshStandardMaterial({
      color: 0xb9382c,
      emissive: new THREE.Color(0xb9382c),
      emissiveIntensity: 1.4,
    });
    const swLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.22), labPowerLedMat);
    swLed.position.y = 1.72;
    swBox.userData.interactable = { type: 'lab_power', id: 'lab_aux_switch' };
    labSwitchGroup.add(swBox, swLed);
    root.add(labSwitchGroup);

    const secChair = Decorations.createChair(mats, false);
    secChair.position.set(-10.1, 0, -4.6);
    secChair.rotation.y = -Math.PI / 2 - 0.3;
    root.add(secChair);

    const secCab = Decorations.createFilingCabinet(mats, 0, assets);
    secCab.position.set(-5.2, 0, -8.45);
    root.add(secCab);
    rb.addPropBoxCollider('col_sec_cab', -5.2, -8.45, 0.7, 0.8, true);

    const secBoard = Decorations.createNoticeBoard(mats, assets);
    secBoard.position.set(-11.2, 1.9, -8.84);
    root.add(secBoard);

    const secTrash = Decorations.createTrashBin(mats, true, assets);
    secTrash.position.set(-9.6, 0, -2.8);
    secTrash.rotation.y = -0.9;
    root.add(secTrash);

    // Research Laboratory Props (2 Containment Tanks + Lab Desk + Overturned Chair + Files + Specimen Jars)
    const tank1 = Decorations.createLabContainmentTank(new THREE.Vector3(13.8, 0, -4.2), mats);
    const tank2 = Decorations.createLabContainmentTank(new THREE.Vector3(13.8, 0, -8.2), mats);
    root.add(tank1, tank2);
    rb.addPropBoxCollider('col_tank1', 13.8, -4.2, 1.35, 1.35, true);
    rb.addPropBoxCollider('col_tank2', 13.8, -8.2, 1.35, 1.35, true);

    const labDesk = Decorations.createDesk(mats);
    labDesk.position.set(8.6, 0, -6.2);
    root.add(labDesk);
    rb.addPropBoxCollider('col_lab_desk', 8.6, -6.2, 2.3, 1.0, false);

    const labClutter = Decorations.createDeskClutter(mats, 7, assets);
    labClutter.position.set(8.6, 0.8, -6.2);
    root.add(labClutter);

    // Glowing Specimen Jars on Lab Desk & Shelving
    const jarCoords: Array<[number, number, number]> = [
      [7.85, 0.8, -6.45],
      [9.45, 0.8, -5.95],
      [13.0, 1.27, 1.7],
      [9.2, 2.05, 7.3],
    ];
    jarCoords.forEach(([jx, jy, jz]) => {
      const jar = Decorations.createSpecimenJar(mats, assets);
      jar.position.set(jx, jy, jz);
      root.add(jar);
    });

    const labTippedChair = Decorations.createChair(mats, true);
    labTippedChair.position.set(8.4, 0, -4.9);
    labTippedChair.rotation.y = -0.8;
    root.add(labTippedChair);

    const labCab = Decorations.createFilingCabinet(mats, 2, assets);
    labCab.position.set(15.45, 0, -9.45);
    labCab.rotation.y = -Math.PI / 2;
    root.add(labCab);
    rb.addPropBoxCollider('col_lab_cab', 15.45, -9.45, 0.8, 0.7, true);

    // Knocked-over chairs & overturned wastebin in the Central Corridor
    const corChair = Decorations.createChair(mats, true);
    corChair.position.set(-2.9, 0, -2.1);
    corChair.rotation.y = 1.1;
    root.add(corChair);

    const corChair2 = Decorations.createChair(mats, true);
    corChair2.position.set(2.8, 0, 8.6);
    corChair2.rotation.y = -0.6;
    root.add(corChair2);

    const corTrash = Decorations.createTrashBin(mats, true, assets);
    corTrash.position.set(2.9, 0, -0.4);
    corTrash.rotation.y = 2.2;
    root.add(corTrash);

    // Restricted Experimental Area Props (Central Specimen Core + 3 Relays + Escape Lift)
    const coreTank = Decorations.createLabContainmentTank(new THREE.Vector3(0, 0, -15.5), mats);
    coreTank.scale.set(1.4, 1.25, 1.4);
    root.add(coreTank);
    rb.addPropBoxCollider('col_core_tank', 0, -15.5, 1.9, 1.9, true);

    const relays: RelayData[] = [];
    const relayCoords = [
      new THREE.Vector3(-6.2, 0, -14.5),
      new THREE.Vector3(6.2, 0, -14.5),
      new THREE.Vector3(0, 0, -19.0),
    ];
    relayCoords.forEach((rc, idx) => {
      const { group, data } = Decorations.createRelayPedestal(idx, rc, mats);
      relays.push(data);
      root.add(group);
      rb.addPropBoxCollider(`col_relay_${idx}`, rc.x, rc.z, 0.9, 0.9, false);
    });

    // Server Racks in Security Control Room
    for (const sz of [-7.6, -1.4]) {
      const rack = new THREE.Group();
      rack.position.set(-13.1, 0, sz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.3, 0.95), mats.darkPlastic);
      body.position.y = 1.15;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.32, 0.1), mats.brushedSteel);
      trim.position.set(0, 1.16, 0.45);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), mats.screenGlow);
      screen.rotation.y = Math.PI / 2;
      screen.position.set(0.435, 1.55, 0);
      rack.add(body, trim, screen);
      root.add(rack);
      rb.addPropBoxCollider(`col_rack_${sz}`, -13.1, sz, 0.95, 1.05, true);
    }

    // Emergency Escape Lift (North wall X=0, Z=-21.5)
    const liftGroup = new THREE.Group();
    liftGroup.position.set(0, 0, -21.4);
    const liftFrame = new THREE.Mesh(new THREE.BoxGeometry(3.1, 4.4, 0.9), mats.brushedSteel);
    liftFrame.position.y = 2.2;
    const liftDoor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, 0.16), mats.hazardMetal);
    liftDoor.position.set(0, 1.4, 0.42);
    liftDoor.layers.enable(1);
    const escapeLiftLedMat = new THREE.MeshStandardMaterial({
      color: 0xb9382c,
      emissive: new THREE.Color(0xb9382c),
      emissiveIntensity: 1.5,
    });
    const liftLed = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.18), escapeLiftLedMat);
    liftLed.position.set(0, 3.05, 0.45);
    liftDoor.userData.interactable = { type: 'escape_lift', id: 'escape_lift' };
    liftGroup.add(liftFrame, liftDoor, liftLed);
    root.add(liftGroup);
    rb.addPropBoxCollider('col_escape_lift', 0, -21.4, 3.1, 1.0, true);

    // Hiding Lockers (4 strategic lockers)
    const lockers: LockerData[] = [];
    const lockerSpecs = [
      { id: 'locker_maint', pos: new THREE.Vector3(13.2, 0, 18.6), rotY: -Math.PI / 2 },
      { id: 'locker_storage_1', pos: new THREE.Vector3(15.2, 0, 4.5), rotY: -Math.PI / 2 },
      { id: 'locker_corridor', pos: new THREE.Vector3(-3.35, 0, 0.8), rotY: Math.PI / 2 },
      { id: 'locker_lab', pos: new THREE.Vector3(15.2, 0, -6.2), rotY: -Math.PI / 2 },
    ];
    lockerSpecs.forEach((ls) => {
      const { group, data } = Decorations.createLocker(ls.id, ls.pos, ls.rotY, mats);
      lockers.push(data);
      root.add(group);
    });

    // Instanced Ceiling Lights + Heavy Overhead Pipes + Corridor Floor Guide Strips + Barrels
    const lightFixtures: THREE.Mesh[] = [];
    const fixtureCoords = [
      [0, 16.5],
      [10, 16],
      [0, 8],
      [0, 0.5],
      [0, -6.5],
      [-10, 7],
      [10, 4.5],
      [-9, -4.5],
      [10, -6.2],
      [0, -16],
    ];
    const fixGeo = new THREE.BoxGeometry(1.6, 0.12, 0.4);
    fixtureCoords.forEach(([fx, fz]) => {
      const m = new THREE.Mesh(fixGeo, mats.lightFixtureOn);
      m.position.set(fx, 4.42, fz);
      lightFixtures.push(m);
      root.add(m);
    });

    const pipeGeo = new THREE.CylinderGeometry(0.08, 0.08, 10, 8);
    const pipeInst = new THREE.InstancedMesh(pipeGeo, mats.brushedSteel, 6);
    for (let i = 0; i < 6; i++) {
      dummy.position.set(i % 2 === 0 ? -3.65 : 3.65, 4.02 - (i % 3) * 0.2, -4 + Math.floor(i / 2) * 8);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pipeInst.setMatrixAt(i, dummy.matrix);
    }
    pipeInst.computeBoundingSphere();
    root.add(pipeInst);

    // Glowing floor guide strips along the Central Corridor spine
    const stripGeo = new THREE.BoxGeometry(0.09, 0.015, 20.5);
    const stripL = new THREE.Mesh(stripGeo, mats.floorGuideStrip);
    stripL.position.set(-1.75, 0.01, 1.0);
    const stripR = new THREE.Mesh(stripGeo, mats.floorGuideStrip);
    stripR.position.set(1.75, 0.01, 1.0);
    root.add(stripL, stripR);

    // Industrial steel drums (InstancedMesh)
    const drumGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.92, 12);
    const drumCoords = [
      [5.2, 0.4],
      [5.9, 0.2],
      [5.1, 8.8],
      [-14.8, 10.6],
      [-14.0, 10.8],
      [-8.2, -12.0],
      [8.2, -12.0],
      [-8.5, -20.2],
      [8.5, -20.2],
    ];
    const drumInst = new THREE.InstancedMesh(drumGeo, mats.rustedMetal, drumCoords.length);
    drumCoords.forEach(([dx, dz], idx) => {
      dummy.position.set(dx, 0.46, dz);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      drumInst.setMatrixAt(idx, dummy.matrix);
      rb.addPropBoxCollider(`col_drum_${idx}`, dx, dz, 0.72, 0.72, false);
    });
    drumInst.computeBoundingSphere();
    root.add(drumInst);

    // Illuminated Sector Signage
    const addSign = (title: string, subtitle: string, accent: string, x: number, y: number, z: number, rotY: number) => {
      const mat = assets.createSignMaterial(title, subtitle, accent);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 0.06), mat);
      sign.position.set(x, y, z);
      sign.rotation.y = rotY;
      root.add(sign);
    };

    addSign('CORRIDOR SPINE', 'SUB-LEVEL 02 // SECTORS A-D', '#4ade80', 0, 3.25, 11.82, 0);
    addSign('MAINTENANCE', 'AUTHORIZED STAFF ONLY', '#d4923a', 5.82, 3.25, 16, -Math.PI / 2);
    addSign('ELECTRICAL', 'HIGH VOLTAGE // FUSE BAY', '#d4923a', -3.82, 3.25, 7, Math.PI / 2);
    addSign('STORAGE BAY', 'EQUIPMENT & SUPPLIES', '#4ade80', 3.82, 3.25, 4.5, -Math.PI / 2);
    addSign('SECURITY', 'CCTV & SURVEILLANCE', '#38bdf8', -3.82, 3.25, -4.5, Math.PI / 2);
    addSign('RESEARCH LAB', 'EXPERIMENT 09 // CLEARANCE 3', '#34d399', 3.82, 3.25, -6.5, -Math.PI / 2);
    addSign('RESTRICTED VAULT', 'CONTAINMENT CHAMBER // DANGER', '#ef4444', 0, 3.25, -9.82, 0);
    addSign('ESCAPE LIFT', 'EMERGENCY EVACUATION', '#ef4444', 0, 3.65, -20.92, 0);

    // ---------------------------------------------------------
    // HORROR ENVIRONMENTAL STORYTELLING DETAILS (GPU-Instanced & Shared)
    // 1. Blood & Scratched Wall Writing Decals + Bloody Handprints
    // ---------------------------------------------------------
    const addWallGraffiti = (
      mainText: string,
      subText: string,
      style: 'blood' | 'grease' | 'scratch',
      x: number,
      y: number,
      z: number,
      rotY: number,
      w = 2.6,
      h = 1.3
    ) => {
      const mat = assets.createWallGraffitiMaterial(mainText, subText, style);
      const decal = new THREE.Mesh(assets.getSharedPlane(w, h), mat);
      decal.position.set(x, y, z);
      decal.rotation.y = rotY;
      root.add(decal);
    };

    // Reception & Maintenance warnings
    addWallGraffiti("DON'T GO IN", 'FACILITY 09 SEALED', 'blood', -3.6, 1.85, 12.14, 0, 2.7, 1.35);
    addWallGraffiti('LOOK BEHIND YOU', 'CHECK DESK FILES', 'scratch', 5.84, 1.9, 19.2, -Math.PI / 2, 2.5, 1.25);
    addWallGraffiti('ALPHA -> GAMMA -> BETA', 'DO NOT MISS ORDER', 'grease', 10.0, 1.9, 19.86, Math.PI, 2.9, 1.35);
    // Corridor Spine eerie blood warnings
    addWallGraffiti('IT HEARS YOUR LIGHT', 'HIDE IN THE LOCKERS', 'blood', -3.86, 1.9, 9.6, Math.PI / 2, 2.8, 1.4);
    addWallGraffiti('TURN OFF YOUR BEAM', 'IT HUNTS MOVEMENT', 'blood', 3.86, 1.95, 7.6, -Math.PI / 2, 2.7, 1.35);
    addWallGraffiti('0942 // RUN', 'DO NOT BREATHE', 'blood', -3.86, 1.8, -1.6, Math.PI / 2, 2.5, 1.25);
    addWallGraffiti('NO ONE LEFT ALIVE', 'IT MIMICS STEPS', 'scratch', 3.86, 1.85, 1.2, -Math.PI / 2, 2.7, 1.35);
    addWallGraffiti('7315 - LAB CODE', 'VANCE TRAPPED US', 'blood', -3.86, 1.88, -7.8, Math.PI / 2, 2.6, 1.3);
    // Electrical & Storage warnings
    addWallGraffiti('FUSE MISSING', 'CHECK STORAGE BAY', 'grease', -12.0, 1.85, 11.86, Math.PI, 2.6, 1.25);
    addWallGraffiti('IT CRAWLS IN VENTS', 'STAY LOW // CROUCH', 'scratch', 15.84, 1.85, 6.2, -Math.PI / 2, 2.7, 1.3);
    // Research Lab & Restricted Chamber blood smears
    addWallGraffiti('SPECIMEN 09 LOOSE', 'VANCE DID THIS', 'blood', 10.0, 1.9, -9.86, 0, 2.9, 1.4);
    addWallGraffiti('CONTAINMENT BREACH', 'ALIGN ALL 3 RELAYS', 'blood', -9.86, 2.0, -15.5, Math.PI / 2, 3.2, 1.5);
    addWallGraffiti('ESCAPE OR DIE', 'LIFT AT NORTH WALL', 'blood', 9.86, 1.95, -16.8, -Math.PI / 2, 2.9, 1.4);

    // 12 Bloody Desperate Handprints smeared across walls & locker bays
    const handGeo = assets.getSharedPlane(0.62, 0.78);
    const handCoords: Array<[number, number, number, number]> = [
      [-5.84, 1.55, 18.2, Math.PI / 2],
      [-1.5, 1.65, 12.16, 0],
      [-3.84, 1.45, 2.4, Math.PI / 2],
      [-3.84, 1.62, 1.9, Math.PI / 2],
      [3.84, 1.48, -3.2, -Math.PI / 2],
      [-15.84, 1.55, 5.5, Math.PI / 2],
      [15.84, 1.58, 3.1, -Math.PI / 2],
      [-4.16, 1.6, -6.2, Math.PI / 2],
      [15.84, 1.48, -7.2, -Math.PI / 2],
      [-9.84, 1.62, -13.2, Math.PI / 2],
      [9.84, 1.55, -18.4, -Math.PI / 2],
      [-2.2, 1.52, -21.84, 0],
    ];
    handCoords.forEach(([hx, hy, hz, rotY]) => {
      const hp = new THREE.Mesh(handGeo, mats.handprintBlood);
      hp.position.set(hx, hy, hz);
      hp.rotation.y = rotY;
      root.add(hp);
    });

    // 2. Dense Floor Clutter: 96 Instanced Scattered Papers & 36 Instanced Manila File Folders (2 Draw Calls!)
    const paperSheetGeo = assets.getSharedPlane(0.24, 0.32);
    const folderGeo = assets.getSharedBox(0.28, 0.012, 0.35);
    const totalSheets = 96;
    const totalFolders = 36;
    const sheetInst = new THREE.InstancedMesh(paperSheetGeo, mats.paperSheet, totalSheets);
    const folderInst = new THREE.InstancedMesh(folderGeo, mats.fileFolder, totalFolders);

    const scatterZones: Array<[number, number, number]> = [
      [-4.6, 14.0, 1.2],
      [-2.1, 14.6, 1.1],
      [1.8, 17.4, 1.4],
      [12.3, 13.6, 1.2],
      [9.2, 16.5, 1.1],
      [-0.6, 6.2, 1.5],
      [1.4, 2.2, 1.5],
      [-2.2, -2.0, 1.4],
      [1.2, -6.4, 1.4],
      [-9.2, 7.6, 1.6],
      [7.4, 4.4, 1.5],
      [-6.0, -8.0, 1.3],
      [8.4, -4.3, 1.5],
      [11.8, -6.8, 1.4],
      [1.8, -12.8, 1.8],
      [-2.4, -17.5, 1.7],
    ];

    for (let i = 0; i < totalSheets; i++) {
      const zone = scatterZones[i % scatterZones.length];
      const ang = i * 2.399;
      const rad = ((i * 0.37) % 1.0) * zone[2];
      dummy.position.set(zone[0] + Math.cos(ang) * rad, 0.011 + (i % 5) * 0.0025, zone[1] + Math.sin(ang) * rad);
      dummy.rotation.set(-Math.PI / 2, 0, (i * 1.17) % (Math.PI * 2));
      dummy.scale.set(0.88 + (i % 3) * 0.12, 0.88 + (i % 3) * 0.12, 1);
      dummy.updateMatrix();
      sheetInst.setMatrixAt(i, dummy.matrix);
    }
    for (let i = 0; i < totalFolders; i++) {
      const zone = scatterZones[(i * 3) % scatterZones.length];
      const ang = i * 1.83 + 0.5;
      const rad = ((i * 0.43) % 1.0) * zone[2] * 0.9;
      dummy.position.set(zone[0] + Math.cos(ang) * rad, 0.016 + (i % 3) * 0.004, zone[1] + Math.sin(ang) * rad);
      dummy.rotation.set(0, (i * 1.41) % (Math.PI * 2), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      folderInst.setMatrixAt(i, dummy.matrix);
    }
    sheetInst.computeBoundingSphere();
    folderInst.computeBoundingSphere();
    root.add(sheetInst, folderInst);

    // 3. 64 Instanced Broken Glass Shards around Lab & Specimen Core (1 Draw Call!)
    const shardGeo = assets.getSharedBox(0.11, 0.008, 0.07);
    const shardInst = new THREE.InstancedMesh(shardGeo, mats.glassShard, 64);
    const glassCenters: Array<[number, number]> = [
      [13.2, -4.2],
      [13.2, -8.2],
      [0, -15.5],
      [2.1, -14.2],
    ];
    for (let i = 0; i < 64; i++) {
      const gc = glassCenters[i % glassCenters.length];
      const ang = i * 2.13;
      const rad = 0.75 + ((i * 0.29) % 1.45);
      dummy.position.set(gc[0] + Math.cos(ang) * rad, 0.014, gc[1] + Math.sin(ang) * rad);
      dummy.rotation.set(((i % 3) - 1) * 0.08, i * 0.9, 0);
      dummy.scale.set(0.6 + (i % 4) * 0.25, 1, 0.6 + (i % 3) * 0.3);
      dummy.updateMatrix();
      shardInst.setMatrixAt(i, dummy.matrix);
    }
    shardInst.computeBoundingSphere();
    root.add(shardInst);

    // 4. Red Emergency Steam Pipes & Hanging Ceiling Cable Loops
    const redPipeGeo = assets.getSharedCylinder(0.055, 0.055, 21.0, 8);
    const redPipeInst = new THREE.InstancedMesh(redPipeGeo, mats.emergencyRed, 2);
    for (let i = 0; i < 2; i++) {
      dummy.position.set(i === 0 ? -3.72 : 3.72, 3.45, 1.0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      redPipeInst.setMatrixAt(i, dummy.matrix);
    }
    redPipeInst.computeBoundingSphere();
    root.add(redPipeInst);

    // Hanging severed ceiling cables (InstancedMesh)
    const cableGeo = assets.getSharedCylinder(0.018, 0.018, 1.25, 6);
    const cableCoords: Array<[number, number, number]> = [
      [-1.4, 3.85, 8.8],
      [1.6, 3.9, 4.1],
      [-1.1, 3.8, -1.8],
      [1.5, 3.88, -6.2],
      [-8.5, 3.85, 7.2],
      [9.5, 3.82, -5.8],
      [-2.6, 3.86, -13.5],
      [2.8, 3.84, -17.2],
    ];
    const cableInst = new THREE.InstancedMesh(cableGeo, mats.darkPlastic, cableCoords.length);
    cableCoords.forEach(([cx, cy, cz], idx) => {
      dummy.position.set(cx, cy, cz);
      dummy.rotation.set((idx % 2 === 0 ? 1 : -1) * 0.12, 0, (idx % 3 - 1) * 0.14);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cableInst.setMatrixAt(idx, dummy.matrix);
    });
    cableInst.computeBoundingSphere();
    root.add(cableInst);

    // 5. Wall Fire Extinguishers, Toolboxes & Caution Cones
    const extSpecs: Array<[number, number, number, number]> = [
      [-5.78, 1.0, 19.2, Math.PI / 2],
      [-3.8, 1.0, 10.6, Math.PI / 2],
      [3.8, 1.0, -3.2, -Math.PI / 2],
      [-13.8, 1.0, -6.2, Math.PI / 2],
      [-9.8, 1.0, -18.5, Math.PI / 2],
    ];
    extSpecs.forEach(([ex, ey, ez, rotY]) => {
      const ext = Decorations.createFireExtinguisher(mats, assets);
      ext.position.set(ex, ey, ez);
      ext.rotation.y = rotY;
      root.add(ext);
    });

    const toolSpecs: Array<[number, number, number]> = [
      [-14.4, 0, 8.5],
      [-8.4, 0, 4.8],
      [6.4, 0, 7.8],
      [12.2, 0, 17.2],
    ];
    toolSpecs.forEach(([tx, ty, tz], idx) => {
      const tb = Decorations.createToolbox(mats, assets);
      tb.position.set(tx, ty, tz);
      tb.rotation.y = idx * 0.85;
      root.add(tb);
    });

    const coneSpecs: Array<[number, number]> = [
      [-2.4, 10.8],
      [2.4, 10.8],
      [-2.5, -9.2],
      [2.5, -9.2],
      [-11.5, 9.8],
      [6.5, 2.2],
    ];
    coneSpecs.forEach(([cx, cz]) => {
      const cone = Decorations.createCautionCone(mats, assets);
      cone.position.set(cx, 0, cz);
      root.add(cone);
    });

    // 6. Floor Grease / Oil Puddles (Electrical, Storage, Maintenance, Restricted, Corridor)
    const greaseCoords: Array<[number, number, number, number]> = [
      [-13.0, 4.9, 2.2, 0.4],
      [-9.7, 5.1, 1.9, 1.2],
      [-6.4, 4.8, 2.0, 2.1],
      [5.5, 0.7, 1.8, 0.8],
      [-14.3, 10.2, 2.1, 1.7],
      [11.8, 18.2, 1.6, 0.5],
      [-8.0, -19.8, 2.3, 1.1],
      [7.8, -19.5, 2.2, 2.5],
      [-1.8, 5.4, 1.6, 0.9],
      [2.1, -3.8, 1.9, 1.6],
    ];
    greaseCoords.forEach(([gx, gz, size, rot]) => {
      const puddle = new THREE.Mesh(assets.getSharedPlane(size, size), mats.greaseStain);
      puddle.rotation.x = -Math.PI / 2;
      puddle.rotation.z = rot;
      puddle.position.set(gx, 0.012, gz);
      root.add(puddle);
    });

    // 7. Dried Blood Drag Trails & Floor Splatters (pointing toward hiding lockers & vault)
    const bloodCoords: Array<[number, number, number, number]> = [
      [-2.9, 14.2, 1.5, 0.4],
      [-2.6, 0.9, 1.9, 1.4],
      [0.4, -5.8, 2.1, -0.3],
      [9.2, -5.0, 1.8, 0.9],
      [-0.2, -13.2, 2.4, 0.1],
      [14.2, 4.5, 1.6, 1.5],
      [-0.8, 8.8, 1.7, 0.6],
      [13.4, -6.2, 2.0, 1.1],
    ];
    bloodCoords.forEach(([bx, bz, size, rot]) => {
      const smear = new THREE.Mesh(assets.getSharedPlane(size, size * 1.4), mats.bloodSmear);
      smear.rotation.x = -Math.PI / 2;
      smear.rotation.z = rot;
      smear.position.set(bx, 0.014, bz);
      root.add(smear);
    });

    // Pickups (Keys, Fuse, Batteries, Documents, Audio Tape)
    const pickups: WorldPickup[] = [];
    const addPickup = (
      worldId: string,
      itemId: string,
      pos: THREE.Vector3,
      kind: 'key' | 'battery' | 'fuse' | 'card' | 'doc' | 'audio'
    ) => {
      const p = Decorations.createPickupProp(worldId, itemId, pos, kind, mats);
      pickups.push(p);
      root.add(p.group);
    };

    // Reception desk: Shift Memo + Battery
    addPickup('wp_doc_shift', 'doc_shift_memo', new THREE.Vector3(-2.35, 0.8, 15.6), 'doc');
    addPickup('wp_bat_reception', 'battery_cell', new THREE.Vector3(-3.5, 0.8, 15.8), 'battery');

    // Maintenance Office: Tech Key + Security Roster Doc
    addPickup('wp_key_maint', 'key_maintenance', new THREE.Vector3(11.3, 0.8, 14.7), 'key');
    addPickup('wp_doc_roster', 'doc_security_roster', new THREE.Vector3(11.4, 0.8, 15.6), 'doc');

    // Underground Storage: Fuse 04-B + Battery Cell
    addPickup('wp_fuse_04b', 'item_fuse_04b', new THREE.Vector3(13.0, 0.49, 7.4), 'fuse');
    addPickup('wp_bat_storage', 'battery_cell', new THREE.Vector3(9.2, 1.27, 1.5), 'battery');

    // Electrical Room: Generator Schematic + Battery
    addPickup('wp_doc_gen', 'doc_gen_schematic', new THREE.Vector3(-14.6, 0.01, 6.2), 'doc');
    addPickup('wp_bat_elec', 'battery_cell', new THREE.Vector3(-6.2, 0.01, 10.5), 'battery');

    // Security Control Room: Lab Keycard + Battery
    addPickup('wp_card_lab', 'card_lab_access', new THREE.Vector3(-11.1, 0.8, -3.7), 'card');
    addPickup('wp_bat_sec', 'battery_cell', new THREE.Vector3(-5.2, 0.01, -7.8), 'battery');

    // Research Laboratory: Experiment 09 Dossier + Dr Vance Audio Tape + Containment Key
    addPickup('wp_doc_exp09', 'doc_experiment_09', new THREE.Vector3(8.1, 0.8, -6.2), 'doc');
    addPickup('wp_rec_vance', 'rec_dr_vance', new THREE.Vector3(9.0, 0.8, -6.1), 'audio');
    addPickup('wp_key_cont', 'key_containment', new THREE.Vector3(9.4, 0.8, -6.3), 'key');

    // Navigation Graph for A* Monster Pathfinding
    const navNodes = new Map<string, NavNode>();
    const addNav = (id: string, x: number, z: number, neighbors: string[]) => {
      navNodes.set(id, { id, position: new THREE.Vector3(x, 0, z), neighbors });
    };

    addNav('n_rec_c', 0, 15.5, ['n_cor_s']);
    addNav('n_cor_s', 0, 10.5, ['n_rec_c', 'n_cor_elec', 'n_cor_mid']);
    addNav('n_cor_elec', 0, 7.0, ['n_cor_s', 'n_elec_door', 'n_cor_mid']);
    addNav('n_elec_door', -2.8, 7.0, ['n_cor_elec', 'n_elec_in']);
    addNav('n_elec_in', -7.2, 7.2, ['n_elec_door', 'n_elec_w']);
    addNav('n_elec_w', -13.0, 7.5, ['n_elec_in']);

    addNav('n_cor_mid', 0, 4.5, ['n_cor_elec', 'n_cor_s', 'n_stor_door', 'n_cor_0']);
    addNav('n_stor_door', 2.8, 4.5, ['n_cor_mid', 'n_stor_in']);
    addNav('n_stor_in', 6.8, 4.5, ['n_stor_door', 'n_stor_n', 'n_stor_s']);
    addNav('n_stor_n', 11.2, 0.4, ['n_stor_in']);
    addNav('n_stor_s', 11.2, 8.6, ['n_stor_in']);

    addNav('n_cor_0', 0, 0.0, ['n_cor_mid', 'n_cor_sec']);
    addNav('n_cor_sec', 0, -4.5, ['n_cor_0', 'n_sec_door', 'n_cor_lab']);
    addNav('n_sec_door', -2.8, -4.5, ['n_cor_sec', 'n_sec_in']);
    addNav('n_sec_in', -7.5, -4.5, ['n_sec_door']);

    addNav('n_cor_lab', 0, -6.5, ['n_cor_sec', 'n_lab_door', 'n_cor_n']);
    addNav('n_lab_door', 2.8, -6.5, ['n_cor_lab', 'n_lab_in']);
    addNav('n_lab_in', 7.2, -6.5, ['n_lab_door', 'n_lab_e']);
    addNav('n_lab_e', 11.8, -6.2, ['n_lab_in']);

    addNav('n_cor_n', 0, -9.2, ['n_cor_lab', 'n_res_entry']);
    addNav('n_res_entry', 0, -12.0, ['n_cor_n', 'n_res_w', 'n_res_e']);
    addNav('n_res_w', -5.5, -14.5, ['n_res_entry', 'n_res_n']);
    addNav('n_res_e', 5.5, -14.5, ['n_res_entry', 'n_res_n']);
    addNav('n_res_n', 0, -18.5, ['n_res_w', 'n_res_e']);

    const patrolRoute = ['n_cor_mid', 'n_stor_in', 'n_cor_0', 'n_cor_n', 'n_cor_sec', 'n_cor_elec'];

    const triggers: TriggerZone[] = [
      { id: 'trig_corridor_first', minX: -3.5, maxX: 3.5, minZ: 7.5, maxZ: 11.2, triggered: false },
      { id: 'trig_storage_clang', minX: 5.5, maxX: 15, minZ: 1, maxZ: 9, triggered: false },
      { id: 'trig_corridor_blackout', minX: -3.5, maxX: 3.5, minZ: -7.5, maxZ: -1.5, triggered: false },
      { id: 'trig_restricted_pulse', minX: -9, maxX: 9, minZ: -19, maxZ: -11, triggered: false },
    ];

    return {
      root,
      doors,
      lockers,
      generators,
      relays,
      pickups,
      breakerLedMat,
      labPowerLedMat,
      escapeLiftLedMat,
      navNodes,
      patrolRoute,
      triggers,
      lightFixtures,
    };
  }
}
