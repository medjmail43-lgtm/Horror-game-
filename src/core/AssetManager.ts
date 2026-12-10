import * as THREE from 'three';

export interface FacilityMaterials {
  wallConcrete: THREE.MeshStandardMaterial;
  wallTrim: THREE.MeshStandardMaterial;
  floorConcrete: THREE.MeshStandardMaterial;
  ceilingPanel: THREE.MeshStandardMaterial;
  rustedMetal: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  hazardMetal: THREE.MeshStandardMaterial;
  darkPlastic: THREE.MeshStandardMaterial;
  woodDesk: THREE.MeshStandardMaterial;
  glassPanel: THREE.MeshPhysicalMaterial;
  screenGlow: THREE.MeshStandardMaterial;
  lightFixtureOn: THREE.MeshStandardMaterial;
  lightFixtureOff: THREE.MeshStandardMaterial;
  emergencyRed: THREE.MeshStandardMaterial;
  floorGuideStrip: THREE.MeshStandardMaterial;
  monsterSkin: THREE.MeshStandardMaterial;
  monsterDark: THREE.MeshStandardMaterial;
  monsterEye: THREE.MeshStandardMaterial;
  paperSheet: THREE.MeshStandardMaterial;
  fileFolder: THREE.MeshStandardMaterial;
  greaseStain: THREE.MeshStandardMaterial;
  bloodSmear: THREE.MeshStandardMaterial;
  handprintBlood: THREE.MeshStandardMaterial;
  glassShard: THREE.MeshStandardMaterial;
  cautionOrange: THREE.MeshStandardMaterial;
}

function makeCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export class AssetManager {
  private textures: THREE.Texture[] = [];
  private geometries = new Set<THREE.BufferGeometry>();
  private materials = new Set<THREE.Material>();
  private sharedGeoCache = new Map<string, THREE.BufferGeometry>();
  private maxAnisotropy = 4;

  getSharedBox(w: number, h: number, d: number): THREE.BoxGeometry {
    const key = `box_${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
    let geo = this.sharedGeoCache.get(key) as THREE.BoxGeometry | undefined;
    if (!geo) {
      geo = new THREE.BoxGeometry(w, h, d);
      this.sharedGeoCache.set(key, geo);
      this.geometries.add(geo);
    }
    return geo;
  }

  getSharedPlane(w: number, h: number): THREE.PlaneGeometry {
    const key = `plane_${w.toFixed(3)}_${h.toFixed(3)}`;
    let geo = this.sharedGeoCache.get(key) as THREE.PlaneGeometry | undefined;
    if (!geo) {
      geo = new THREE.PlaneGeometry(w, h);
      this.sharedGeoCache.set(key, geo);
      this.geometries.add(geo);
    }
    return geo;
  }

  getSharedCylinder(rt: number, rb: number, h: number, seg = 10): THREE.CylinderGeometry {
    const key = `cyl_${rt.toFixed(3)}_${rb.toFixed(3)}_${h.toFixed(3)}_${seg}`;
    let geo = this.sharedGeoCache.get(key) as THREE.CylinderGeometry | undefined;
    if (!geo) {
      geo = new THREE.CylinderGeometry(rt, rb, h, seg);
      this.sharedGeoCache.set(key, geo);
      this.geometries.add(geo);
    }
    return geo;
  }

  createFacilityMaterials(maxAnisotropy: number, isSoftwareGl: boolean): FacilityMaterials {
    this.maxAnisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    const aniso = this.maxAnisotropy;

    // 1. Concrete wall albedo + bump map (high-detail industrial cast panels & rivets)
    const [wallCanvas, wCtx] = makeCanvas(512);
    const [wallBumpCanvas, wbCtx] = makeCanvas(512);
    wCtx.fillStyle = '#47514c';
    wCtx.fillRect(0, 0, 512, 512);
    wbCtx.fillStyle = '#888888';
    wbCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 6500; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      const v = 58 + ((i * 29) % 34);
      wCtx.fillStyle = `rgb(${v},${v + 6},${v + 3})`;
      wCtx.fillRect(x, y, 3, 3);
      const bv = 110 + ((i * 19) % 55);
      wbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      wbCtx.fillRect(x, y, 2, 2);
    }

    // Cast concrete seams & anchor bolts
    wCtx.strokeStyle = 'rgba(16, 22, 19, 0.72)';
    wCtx.lineWidth = 5;
    wbCtx.strokeStyle = '#252525';
    wbCtx.lineWidth = 6;
    for (const y of [0, 170, 340]) {
      wCtx.strokeRect(3, y + 3, 250, 164);
      wCtx.strokeRect(259, y + 3, 250, 164);
      wbCtx.strokeRect(3, y + 3, 250, 164);
      wbCtx.strokeRect(259, y + 3, 250, 164);
    }

    // Damp lower wall grime & rust streaks
    const grime = wCtx.createLinearGradient(0, 310, 0, 512);
    grime.addColorStop(0, 'rgba(14, 20, 16, 0)');
    grime.addColorStop(1, 'rgba(12, 17, 14, 0.72)');
    wCtx.fillStyle = grime;
    wCtx.fillRect(0, 310, 512, 202);

    // Subtle yellow safety stripe along lower third
    wCtx.fillStyle = 'rgba(194, 134, 42, 0.45)';
    wCtx.fillRect(0, 392, 512, 10);

    const wallTex = finalizeTexture(wallCanvas, aniso, 2, 1, true);
    const wallBump = finalizeTexture(wallBumpCanvas, aniso, 2, 1, false);
    this.textures.push(wallTex, wallBump);

    // 2. Wet Industrial Floor Tiles (albedo + bump + roughness map for realistic flashlight speculars)
    const [floorCanvas, fCtx] = makeCanvas(512);
    const [floorRoughCanvas, frCtx] = makeCanvas(512);
    fCtx.fillStyle = '#2a322e';
    fCtx.fillRect(0, 0, 512, 512);
    frCtx.fillStyle = '#c8c8c8'; // mostly rough
    frCtx.fillRect(0, 0, 512, 512);

    fCtx.strokeStyle = '#121715';
    fCtx.lineWidth = 4;
    for (let g = 0; g <= 512; g += 128) {
      fCtx.beginPath();
      fCtx.moveTo(g, 0);
      fCtx.lineTo(g, 512);
      fCtx.stroke();
      fCtx.beginPath();
      fCtx.moveTo(0, g);
      fCtx.lineTo(512, g);
      fCtx.stroke();
    }
    // Wet glossy patches & industrial scuffs
    for (let p = 0; p < 8; p++) {
      const px = ((p * 173) % 380) + 64;
      const py = ((p * 241) % 380) + 64;
      const rad = 42 + (p % 4) * 18;
      const grad = frCtx.createRadialGradient(px, py, 6, px, py, rad);
      grad.addColorStop(0, '#2a2a2a'); // wet specular reflection
      grad.addColorStop(1, 'rgba(200,200,200,0)');
      frCtx.fillStyle = grad;
      frCtx.beginPath();
      frCtx.arc(px, py, rad, 0, Math.PI * 2);
      frCtx.fill();

      fCtx.fillStyle = 'rgba(10, 14, 12, 0.25)';
      fCtx.beginPath();
      fCtx.arc(px, py, rad * 0.8, 0, Math.PI * 2);
      fCtx.fill();
    }
    const floorTex = finalizeTexture(floorCanvas, aniso, 10, 10, true);
    const floorRough = finalizeTexture(floorRoughCanvas, aniso, 10, 10, false);
    this.textures.push(floorTex, floorRough);

    // 3. Rusted industrial steel + bump
    const [rustCanvas, rCtx] = makeCanvas(256);
    const [rustBumpCanvas, rbCtx] = makeCanvas(256);
    rCtx.fillStyle = '#4c5752';
    rCtx.fillRect(0, 0, 256, 256);
    rbCtx.fillStyle = '#909090';
    rbCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      const x = (i * 53) % 256;
      const y = (i * 89) % 256;
      rCtx.fillStyle = i % 3 === 0 ? 'rgba(118, 60, 32, 0.42)' : 'rgba(28, 34, 31, 0.4)';
      rCtx.fillRect(x, y, 6 + (i % 6), 3);
      rbCtx.fillStyle = i % 2 === 0 ? '#555555' : '#b8b8b8';
      rbCtx.fillRect(x, y, 4, 3);
    }
    rCtx.strokeStyle = 'rgba(15, 20, 18, 0.65)';
    rCtx.lineWidth = 3;
    rCtx.strokeRect(4, 4, 248, 248);
    const rustTex = finalizeTexture(rustCanvas, aniso, 1, 1, true);
    const rustBump = finalizeTexture(rustBumpCanvas, aniso, 1, 1, false);
    this.textures.push(rustTex, rustBump);

    // 4. Hazard stripe texture
    const [hazCanvas, hCtx] = makeCanvas(256);
    hCtx.fillStyle = '#d4952c';
    hCtx.fillRect(0, 0, 256, 256);
    hCtx.fillStyle = '#181b1a';
    for (let x = -256; x < 512; x += 48) {
      hCtx.beginPath();
      hCtx.moveTo(x, 0);
      hCtx.lineTo(x + 24, 0);
      hCtx.lineTo(x - 104, 256);
      hCtx.lineTo(x - 128, 256);
      hCtx.closePath();
      hCtx.fill();
    }
    const hazTex = finalizeTexture(hazCanvas, aniso, 2, 1, true);
    this.textures.push(hazTex);

    // 5. CRT Monitor screen texture
    const [crtCanvas, cCtx] = makeCanvas(256);
    cCtx.fillStyle = '#071f16';
    cCtx.fillRect(0, 0, 256, 256);
    cCtx.fillStyle = '#4ade80';
    cCtx.font = 'bold 20px monospace';
    cCtx.fillText('FACILITY 09 // OS', 14, 38);
    cCtx.font = '14px monospace';
    cCtx.fillStyle = '#86efac';
    cCtx.fillText('SUB-LEVEL 02 GRID', 14, 74);
    cCtx.fillText('CONTAINMENT: BREACH', 14, 102);
    cCtx.fillText('SECTOR N: RESTRICTED', 14, 130);
    cCtx.fillStyle = '#fbbf24';
    cCtx.fillText('CHECK LOGS FOR CODES', 14, 174);
    for (let y = 0; y < 256; y += 5) {
      cCtx.fillStyle = 'rgba(0,0,0,0.24)';
      cCtx.fillRect(0, y, 256, 2);
    }
    const crtTex = finalizeTexture(crtCanvas, aniso, 1, 1, true);
    this.textures.push(crtTex);

    // 6. Printed Incident Paper Texture (for scattered desk & floor documents)
    const [paperCanvas, pCtx] = makeCanvas(256);
    pCtx.fillStyle = '#d6cfb8';
    pCtx.fillRect(0, 0, 256, 256);
    pCtx.fillStyle = '#2b2924';
    pCtx.fillRect(18, 18, 118, 12);
    pCtx.fillStyle = '#7f1d1d';
    pCtx.font = 'bold 14px monospace';
    pCtx.fillText('CONFIDENTIAL', 140, 29);
    pCtx.fillStyle = '#3f3d36';
    for (let ln = 0; ln < 11; ln++) {
      const y = 48 + ln * 16;
      const w = ln % 4 === 2 ? 120 : 205 - (ln % 3) * 28;
      pCtx.fillRect(18, y, w, 4);
      if (ln === 4 || ln === 7) {
        pCtx.fillStyle = '#141414';
        pCtx.fillRect(72, y - 3, 95, 10);
        pCtx.fillStyle = '#3f3d36';
      }
    }
    const smudge = pCtx.createRadialGradient(206, 205, 4, 206, 205, 36);
    smudge.addColorStop(0, 'rgba(92, 14, 14, 0.55)');
    smudge.addColorStop(1, 'rgba(92, 14, 14, 0)');
    pCtx.fillStyle = smudge;
    pCtx.beginPath();
    pCtx.arc(206, 205, 36, 0, Math.PI * 2);
    pCtx.fill();
    const paperTex = finalizeTexture(paperCanvas, aniso, 1, 1, true);
    this.textures.push(paperTex);

    // 7. Glossy Oil & Grease Puddle Texture
    const [greaseCanvas, gCtx] = makeCanvas(256);
    gCtx.clearRect(0, 0, 256, 256);
    for (let blob = 0; blob < 6; blob++) {
      const cx = 128 + Math.cos(blob * 1.1) * 32;
      const cy = 128 + Math.sin(blob * 1.3) * 28;
      const rad = 52 + (blob % 3) * 18;
      const gGrad = gCtx.createRadialGradient(cx, cy, 8, cx, cy, rad);
      gGrad.addColorStop(0, 'rgba(12, 10, 8, 0.92)');
      gGrad.addColorStop(0.65, 'rgba(20, 17, 13, 0.78)');
      gGrad.addColorStop(1, 'rgba(15, 12, 10, 0)');
      gCtx.fillStyle = gGrad;
      gCtx.beginPath();
      gCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      gCtx.fill();
    }
    const greaseTex = finalizeTexture(greaseCanvas, aniso, 1, 1, true);
    this.textures.push(greaseTex);

    // 8. Dried Blood Streak / Drag Trail Texture
    const [bloodCanvas, bCtx] = makeCanvas(256);
    bCtx.clearRect(0, 0, 256, 256);
    for (let s = 0; s < 5; s++) {
      const sx = 54 + s * 32;
      const bGrad = bCtx.createLinearGradient(sx, 20, sx + 12, 236);
      bGrad.addColorStop(0, 'rgba(95, 10, 10, 0.9)');
      bGrad.addColorStop(0.6, 'rgba(72, 8, 8, 0.65)');
      bGrad.addColorStop(1, 'rgba(55, 5, 5, 0)');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(sx, 24 + (s % 2) * 18, 10 + (s % 3) * 4, 195);
    }
    const spatter = bCtx.createRadialGradient(128, 82, 8, 128, 82, 74);
    spatter.addColorStop(0, 'rgba(88, 9, 9, 0.85)');
    spatter.addColorStop(1, 'rgba(60, 6, 6, 0)');
    bCtx.fillStyle = spatter;
    bCtx.beginPath();
    bCtx.arc(128, 82, 74, 0, Math.PI * 2);
    bCtx.fill();
    const bloodTex = finalizeTexture(bloodCanvas, aniso, 1, 1, true);
    this.textures.push(bloodTex);

    // 9. Bloody Desperate Handprint Decal Texture
    const [handCanvas, hpCtx] = makeCanvas(256);
    hpCtx.clearRect(0, 0, 256, 256);
    hpCtx.fillStyle = 'rgba(116, 12, 12, 0.9)';
    // Palm
    hpCtx.beginPath();
    hpCtx.ellipse(128, 152, 34, 42, -0.08, 0, Math.PI * 2);
    hpCtx.fill();
    // Fingers + downward blood drag smears
    const fingerSpecs = [
      { x: 84, y: 128, w: 12, h: 42, a: -0.45 },
      { x: 104, y: 95, w: 13, h: 52, a: -0.14 },
      { x: 124, y: 84, w: 14, h: 58, a: -0.02 },
      { x: 144, y: 92, w: 13, h: 52, a: 0.1 },
      { x: 162, y: 112, w: 11, h: 42, a: 0.25 },
    ];
    for (const f of fingerSpecs) {
      hpCtx.save();
      hpCtx.translate(f.x, f.y);
      hpCtx.rotate(f.a);
      hpCtx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
      hpCtx.restore();
      hpCtx.fillStyle = 'rgba(92, 10, 10, 0.72)';
      hpCtx.fillRect(f.x - 3, f.y + 10, 6, 85);
      hpCtx.fillStyle = 'rgba(116, 12, 12, 0.9)';
    }
    const handTex = finalizeTexture(handCanvas, aniso, 1, 1, true);
    handTex.wrapS = THREE.ClampToEdgeWrapping;
    handTex.wrapT = THREE.ClampToEdgeWrapping;
    this.textures.push(handTex);

    const mats: FacilityMaterials = {
      wallConcrete: new THREE.MeshStandardMaterial({
        map: wallTex,
        bumpMap: wallBump,
        bumpScale: 0.035,
        roughness: 0.82,
        metalness: 0.08,
      }),
      wallTrim: new THREE.MeshStandardMaterial({
        color: 0x262f2b,
        roughness: 0.55,
        metalness: 0.52,
      }),
      floorConcrete: new THREE.MeshStandardMaterial({
        map: floorTex,
        roughnessMap: floorRough,
        roughness: 0.85,
        metalness: 0.18,
      }),
      ceilingPanel: new THREE.MeshStandardMaterial({
        color: 0x1b211e,
        roughness: 0.88,
        metalness: 0.16,
      }),
      rustedMetal: new THREE.MeshStandardMaterial({
        map: rustTex,
        bumpMap: rustBump,
        bumpScale: 0.025,
        roughness: 0.52,
        metalness: 0.74,
      }),
      brushedSteel: new THREE.MeshStandardMaterial({
        color: 0x76827c,
        roughness: 0.3,
        metalness: 0.86,
      }),
      hazardMetal: new THREE.MeshStandardMaterial({
        map: hazTex,
        roughness: 0.48,
        metalness: 0.45,
      }),
      darkPlastic: new THREE.MeshStandardMaterial({
        color: 0x1a1f1c,
        roughness: 0.65,
        metalness: 0.16,
      }),
      woodDesk: new THREE.MeshStandardMaterial({
        color: 0x564131,
        roughness: 0.76,
        metalness: 0.05,
      }),
      glassPanel: new THREE.MeshPhysicalMaterial({
        color: 0x99d1be,
        roughness: 0.08,
        metalness: 0.0,
        transmission: isSoftwareGl ? 0 : 0.75,
        transparent: true,
        opacity: isSoftwareGl ? 0.34 : 0.88,
        ior: 1.48,
        thickness: 0.2,
      }),
      screenGlow: new THREE.MeshStandardMaterial({
        map: crtTex,
        emissiveMap: crtTex,
        emissive: new THREE.Color(0x36c78c),
        emissiveIntensity: 1.25,
        roughness: 0.25,
        metalness: 0.1,
      }),
      lightFixtureOn: new THREE.MeshStandardMaterial({
        color: 0xe6f2e4,
        emissive: new THREE.Color(0xd5ead1),
        emissiveIntensity: 1.9,
        roughness: 0.25,
      }),
      lightFixtureOff: new THREE.MeshStandardMaterial({
        color: 0x262c28,
        emissive: new THREE.Color(0x000000),
        roughness: 0.7,
      }),
      emergencyRed: new THREE.MeshStandardMaterial({
        color: 0x8d221c,
        emissive: new THREE.Color(0xe63b2e),
        emissiveIntensity: 1.8,
        roughness: 0.3,
      }),
      floorGuideStrip: new THREE.MeshStandardMaterial({
        color: 0x2d5e45,
        emissive: new THREE.Color(0x2d6e4c),
        emissiveIntensity: 0.75,
        roughness: 0.4,
      }),
      monsterSkin: new THREE.MeshStandardMaterial({
        color: 0xb6bbb4,
        roughness: 0.44,
        metalness: 0.08,
      }),
      monsterDark: new THREE.MeshStandardMaterial({
        color: 0x151816,
        roughness: 0.38,
        metalness: 0.18,
      }),
      monsterEye: new THREE.MeshStandardMaterial({
        color: 0xd9483b,
        emissive: new THREE.Color(0x8f1d14),
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
      paperSheet: new THREE.MeshStandardMaterial({
        map: paperTex,
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
      fileFolder: new THREE.MeshStandardMaterial({
        color: 0xb48a52,
        roughness: 0.85,
        metalness: 0.02,
      }),
      greaseStain: new THREE.MeshStandardMaterial({
        map: greaseTex,
        transparent: true,
        depthWrite: false,
        roughness: 0.08,
        metalness: 0.28,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      bloodSmear: new THREE.MeshStandardMaterial({
        map: bloodTex,
        transparent: true,
        depthWrite: false,
        roughness: 0.18,
        metalness: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      handprintBlood: new THREE.MeshStandardMaterial({
        map: handTex,
        transparent: true,
        depthWrite: false,
        roughness: 0.2,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      glassShard: new THREE.MeshStandardMaterial({
        color: 0xaedfd0,
        roughness: 0.12,
        metalness: 0.65,
        transparent: true,
        opacity: 0.72,
      }),
      cautionOrange: new THREE.MeshStandardMaterial({
        color: 0xd96826,
        roughness: 0.55,
        metalness: 0.1,
      }),
    };

    Object.values(mats).forEach((m) => this.materials.add(m));
    return mats;
  }

  createSignMaterial(title: string, subtitle: string, accentHex = '#d4923a'): THREE.MeshStandardMaterial {
    const [canvas, ctx] = makeCanvas(512, 192);
    ctx.fillStyle = '#0d1310';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 176);

    ctx.fillStyle = accentHex;
    ctx.fillRect(16, 18, 12, 156);

    ctx.fillStyle = '#ecf2ee';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(title, 44, 84);

    ctx.fillStyle = '#9aa8a0';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(subtitle, 44, 134);

    const tex = finalizeTexture(canvas, this.maxAnisotropy, 1, 1, true);
    this.textures.push(tex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.55,
      roughness: 0.4,
      metalness: 0.2,
    });
    this.materials.add(mat);
    return mat;
  }

  createWallGraffitiMaterial(
    mainText: string,
    subText: string,
    style: 'blood' | 'grease' | 'scratch' = 'blood'
  ): THREE.MeshStandardMaterial {
    const [canvas, ctx] = makeCanvas(512, 256);
    ctx.clearRect(0, 0, 512, 256);

    const color =
      style === 'blood'
        ? 'rgba(136, 14, 14, 0.92)'
        : style === 'grease'
          ? 'rgba(16, 14, 12, 0.88)'
          : 'rgba(205, 212, 204, 0.72)';

    if (style === 'blood') {
      const smear = ctx.createRadialGradient(95, 118, 6, 95, 118, 72);
      smear.addColorStop(0, 'rgba(98, 10, 10, 0.68)');
      smear.addColorStop(1, 'rgba(98, 10, 10, 0)');
      ctx.fillStyle = smear;
      ctx.beginPath();
      ctx.arc(95, 118, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(115, 12, 12, 0.85)';
      for (let d = 0; d < 12; d++) {
        const dx = 42 + d * 36 + ((d * 17) % 14);
        const h = 38 + ((d * 29) % 75);
        ctx.fillRect(dx, 116, 3 + (d % 3), h);
      }
    }

    ctx.save();
    ctx.translate(256, 110);
    ctx.rotate(style === 'blood' ? -0.05 : 0.03);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = 'bold 46px serif';
    ctx.fillText(mainText, 0, 0);

    if (subText) {
      ctx.font = 'bold 28px monospace';
      ctx.fillText(subText, 0, 52);
    }
    ctx.restore();

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(390 + k * 14, 48);
      ctx.lineTo(368 + k * 15, 185);
      ctx.stroke();
    }

    const tex = finalizeTexture(canvas, this.maxAnisotropy, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    this.textures.push(tex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      roughness: style === 'grease' ? 0.12 : 0.35,
      metalness: style === 'grease' ? 0.2 : 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.materials.add(mat);
    return mat;
  }

  trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.add(geo);
    return geo;
  }

  trackObjectTree(root: THREE.Object3D): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        this.geometries.add(mesh.geometry);
      }
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => this.materials.add(m));
      } else if (mat) {
        this.materials.add(mat);
      }
    });
  }

  dispose(): void {
    this.textures.forEach((t) => t.dispose());
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures = [];
    this.geometries.clear();
    this.materials.clear();
    this.sharedGeoCache.clear();
  }
}
