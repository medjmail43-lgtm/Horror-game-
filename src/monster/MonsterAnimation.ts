import * as THREE from 'three';
import { FacilityMaterials } from '../core/AssetManager';
import { MonsterState } from './MonsterStates';

export class MonsterRig {
  readonly root = new THREE.Group();
  readonly pelvis = new THREE.Group();
  readonly spine = new THREE.Group();
  readonly headGroup = new THREE.Group();
  readonly leftArm = new THREE.Group();
  readonly leftForearm = new THREE.Group();
  readonly rightArm = new THREE.Group();
  readonly rightForearm = new THREE.Group();
  readonly leftLeg = new THREE.Group();
  readonly leftShin = new THREE.Group();
  readonly rightLeg = new THREE.Group();
  readonly rightShin = new THREE.Group();

  private walkPhase = 0;

  constructor(mats: FacilityMaterials) {
    // 1. Pelvis
    this.pelvis.position.set(0, 1.12, 0);
    const pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.2), mats.monsterDark);
    this.pelvis.add(pelvisMesh);
    this.root.add(this.pelvis);

    // 2. Elongated hunched spine & ribcage
    this.spine.position.set(0, 0.1, 0);
    const torsoLower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.56, 8), mats.monsterSkin);
    torsoLower.position.y = 0.28;
    const ribcage = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.24), mats.monsterSkin);
    ribcage.position.set(0, 0.64, 0.03);
    ribcage.castShadow = true;
    const shoulderBar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.2), mats.monsterDark);
    shoulderBar.position.set(0, 0.84, 0.04);
    this.spine.add(torsoLower, ribcage, shoulderBar);
    this.pelvis.add(this.spine);

    // 3. Distorted pale head & dark sunken eye sockets
    this.headGroup.position.set(0, 0.94, 0.08);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.18, 8), mats.monsterSkin);
    neck.position.y = 0.08;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 10), mats.monsterSkin);
    skull.scale.set(0.82, 1.32, 0.95);
    skull.position.set(0, 0.26, 0.03);
    skull.castShadow = true;

    const eyeGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const leftEye = new THREE.Mesh(eyeGeo, mats.monsterEye);
    leftEye.position.set(-0.055, 0.28, 0.155);
    const rightEye = new THREE.Mesh(eyeGeo, mats.monsterEye);
    rightEye.position.set(0.055, 0.28, 0.155);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.11), mats.monsterDark);
    jaw.position.set(0, 0.14, 0.11);

    this.headGroup.add(neck, skull, leftEye, rightEye, jaw);
    this.spine.add(this.headGroup);

    // 4. Unnaturally long 2-segment arms
    const buildArm = (armPivot: THREE.Group, forearmPivot: THREE.Group, side: number) => {
      armPivot.position.set(side * 0.31, 0.82, 0.04);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.62, 7), mats.monsterSkin);
      upper.position.y = -0.31;
      upper.castShadow = true;

      forearmPivot.position.set(0, -0.62, 0);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.68, 7), mats.monsterSkin);
      lower.position.y = -0.34;
      lower.castShadow = true;

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 6), mats.monsterDark);
      claw.rotation.x = Math.PI;
      claw.position.y = -0.74;

      forearmPivot.add(lower, claw);
      armPivot.add(upper, forearmPivot);
      this.spine.add(armPivot);
    };

    buildArm(this.leftArm, this.leftForearm, -1);
    buildArm(this.rightArm, this.rightForearm, 1);

    // 5. Long articulated legs
    const buildLeg = (legPivot: THREE.Group, shinPivot: THREE.Group, side: number) => {
      legPivot.position.set(side * 0.14, -0.06, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.56, 7), mats.monsterDark);
      thigh.position.y = -0.28;
      shinPivot.position.set(0, -0.56, 0);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.54, 7), mats.monsterSkin);
      shin.position.y = -0.27;
      shinPivot.add(shin);
      legPivot.add(thigh, shinPivot);
      this.pelvis.add(legPivot);
    };

    buildLeg(this.leftLeg, this.leftShin, -1);
    buildLeg(this.rightLeg, this.rightShin, 1);
  }

  update(state: MonsterState, speed: number, delta: number, elapsed: number): void {
    const isMoving = speed > 0.15;
    const strideFreq = state === MonsterState.CHASE ? 9.2 : state === MonsterState.INVESTIGATE ? 4.8 : 3.4;
    if (isMoving) {
      this.walkPhase += delta * strideFreq;
    }

    const strideAmp =
      state === MonsterState.CHASE ? 0.62 : state === MonsterState.INVESTIGATE ? 0.4 : isMoving ? 0.34 : 0;
    const legSwing = Math.sin(this.walkPhase) * strideAmp;

    this.leftLeg.rotation.x = legSwing;
    this.rightLeg.rotation.x = -legSwing;
    this.leftShin.rotation.x = Math.max(0, -legSwing * 0.9) + 0.12;
    this.rightShin.rotation.x = Math.max(0, legSwing * 0.9) + 0.12;

    // Unnatural hunch & asymmetric arm dangle
    const targetHunch =
      state === MonsterState.CHASE ? 0.38 : state === MonsterState.DETECT ? 0.28 : 0.18;
    this.spine.rotation.x = THREE.MathUtils.damp(this.spine.rotation.x, targetHunch, 8, delta);

    const armReach = state === MonsterState.CHASE || state === MonsterState.ATTACK ? -1.15 : -0.18;
    this.leftArm.rotation.x = THREE.MathUtils.damp(this.leftArm.rotation.x, armReach - legSwing * 0.75, 10, delta);
    this.rightArm.rotation.x = THREE.MathUtils.damp(this.rightArm.rotation.x, armReach + legSwing * 0.75, 10, delta);
    this.leftForearm.rotation.x = state === MonsterState.CHASE ? -0.45 : -0.22;
    this.rightForearm.rotation.x = state === MonsterState.CHASE ? -0.45 : -0.22;

    // Distorted head twitch/scan
    let headYaw = Math.sin(elapsed * 1.4) * 0.08;
    let headRoll = 0.14 + Math.sin(elapsed * 2.1) * 0.07;
    if (state === MonsterState.SEARCH || state === MonsterState.INVESTIGATE) {
      headYaw = Math.sin(elapsed * 2.8) * 0.52;
      headRoll = Math.cos(elapsed * 1.9) * 0.24;
    } else if (state === MonsterState.DETECT) {
      headRoll = -0.35;
      headYaw = Math.sin(elapsed * 28) * 0.09;
    }
    this.headGroup.rotation.y = THREE.MathUtils.damp(this.headGroup.rotation.y, headYaw, 9, delta);
    this.headGroup.rotation.z = THREE.MathUtils.damp(this.headGroup.rotation.z, headRoll, 9, delta);

    // Pelvis vertical gait bob
    const baseBob = isMoving ? Math.abs(Math.cos(this.walkPhase)) * 0.065 : Math.sin(elapsed * 1.8) * 0.015;
    this.pelvis.position.y = 1.1 + baseBob;
  }
}
