import * as THREE from 'three';
import { MaterialLibrary } from './materials';

/**
 * Shared procedural architectural helpers & small-shape builders for ultra-detailed
 * workshops, closed shop cabins, signs, workbenches, barrels, tires, and NPCs.
 */

export function makeBeveledSlab(lenX: number, thickY: number, widthZ: number, bevel = 0.014): THREE.BufferGeometry {
  const hw = lenX * 0.5;
  const hh = thickY * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: widthZ,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
  });
  g.translate(0, 0, -widthZ * 0.5);
  return g;
}

export function makeShopSignTexture(title: string, subtitle: string, bgHex: string, borderHex: string, textHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);

  // Wood plank grain lines
  for (let y = 0; y < 192; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Painted inner border
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 484, 164);
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 464, 144);

  // Corner brass bolts
  ctx.fillStyle = borderHex;
  for (const [bx, by] of [
    [34, 34],
    [478, 34],
    [34, 158],
    [478, 158],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = textHex;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(title, 256, 98);

  ctx.fillStyle = borderHex;
  ctx.font = '600 22px sans-serif';
  ctx.fillText(subtitle, 256, 140);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeShingleRoofTexture(baseHex: string, darkHex: string, highlightHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 12;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 8;
    const colW = 256 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      ctx.fillStyle = (col + r) % 3 === 0 ? highlightHex : (col + r) % 2 === 0 ? baseHex : darkHex;
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(0, y + rowH - 2, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

export function makeCorrugatedMetalTexture(baseHex = '#5f686e'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 6, 0, 5, 256);
  }
  // Rust flecks & horizontal seam bolts
  for (let y = 64; y < 256; y += 64) {
    ctx.fillStyle = 'rgba(84, 48, 28, 0.36)';
    ctx.fillRect(0, y, 256, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

export function makeStoneMasonryTexture(baseHex = '#6c6a64', mortarHex = '#3c3a36'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -22;
    while (x < 256) {
      const w = 36 + ((r * 17 + x * 13) % 26);
      const shade = ((r * 31 + x * 7) % 30) - 15;
      ctx.fillStyle = baseHex;
      ctx.fillRect(x + 3, r * rh + 3, w - 5, rh - 5);
      ctx.fillStyle = shade > 0 ? `rgba(255,250,240,${(shade / 95).toFixed(2)})` : `rgba(0,0,0,${(-shade / 95).toFixed(2)})`;
      ctx.fillRect(x + 3, r * rh + 3, w - 5, rh - 5);
      x += w;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an anatomical sculpted NPC character using LatheGeometry + CatmullRomCurve3 limbs
 * + beveled hat/vest/apron silhouettes + eyes/facial features.
 */
export function buildSculptedNpc(
  coatMat: THREE.Material,
  apronOrAccentMat: THREE.Material,
  materials: MaterialLibrary,
  hasHat: boolean,
  disposables: Array<{ dispose: () => void }>,
  opts?: { featherCrest?: boolean; beardMat?: THREE.Material }
): THREE.Group {
  const npc = new THREE.Group();

  // Boots + Trousers (Lofted curved legs)
  [-0.12, 0.12].forEach((lx) => {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.04, 0),
      new THREE.Vector3(lx, 0.44, 0.02),
      new THREE.Vector3(lx, 0.86, 0),
    ]);
    const legGeo = new THREE.TubeGeometry(legCurve, 8, 0.085, 8, false);
    const legMesh = new THREE.Mesh(legGeo, materials.charredLog);
    const bootGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.08, 0),
        new THREE.Vector2(0.075, 0.14),
        new THREE.Vector2(0, 0.16),
      ],
      10
    );
    const boot = new THREE.Mesh(bootGeo, materials.leatherMat);
    boot.position.set(lx, 0, 0.02);
    npc.add(legMesh, boot);
    disposables.push(legGeo, bootGeo);
  });

  // Sculpted Torso & Jacket (LatheGeometry waist/chest taper)
  const torsoPts = [
    new THREE.Vector2(0.0, 0.82),
    new THREE.Vector2(0.21, 0.85),
    new THREE.Vector2(0.19, 1.06),
    new THREE.Vector2(0.24, 1.32),
    new THREE.Vector2(0.16, 1.44),
    new THREE.Vector2(0.08, 1.48),
    new THREE.Vector2(0.0, 1.48),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);
  torsoGeo.scale(1.06, 1, 0.78);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.castShadow = true;
  npc.add(torso);
  disposables.push(torsoGeo);

  // Brass belt buckle & leather waist belt
  const beltGeo = new THREE.TorusGeometry(0.195, 0.022, 6, 14);
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.05, 1, 0.82);
  const belt = new THREE.Mesh(beltGeo, materials.leatherMat);
  belt.position.y = 0.92;
  const buckleGeo = makeBeveledSlab(0.08, 0.055, 0.03, 0.005);
  const buckle = new THREE.Mesh(buckleGeo, materials.brassAccent);
  buckle.position.set(0, 0.92, 0.165);
  npc.add(belt, buckle);
  disposables.push(beltGeo, buckleGeo);

  // Apron / Leather Vest Overlay
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-0.14, 0.72);
  apronShape.lineTo(0.14, 0.72);
  apronShape.lineTo(0.12, 1.32);
  apronShape.lineTo(-0.12, 1.32);
  apronShape.closePath();
  const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  const apron = new THREE.Mesh(apronGeo, apronOrAccentMat);
  apron.position.set(0, 0, 0.14);
  npc.add(apron);
  disposables.push(apronGeo);

  // Bent Arms holding posture
  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.23, 1.36, 0),
      new THREE.Vector3(side * 0.28, 1.12, 0.1),
      new THREE.Vector3(side * 0.18, 0.96, 0.24),
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 8, 0.055, 8, false);
    const handGeo = new THREE.SphereGeometry(0.052, 8, 8);
    const arm = new THREE.Mesh(armGeo, coatMat);
    const hand = new THREE.Mesh(handGeo, materials.skinMat);
    hand.position.set(side * 0.18, 0.96, 0.24);
    npc.add(arm, hand);
    disposables.push(armGeo, handGeo);
  });

  // Neck + Sculpted Head (Lathe cranium & jaw)
  const headPts = [
    new THREE.Vector2(0, 1.46),
    new THREE.Vector2(0.06, 1.48),
    new THREE.Vector2(0.095, 1.56),
    new THREE.Vector2(0.115, 1.68),
    new THREE.Vector2(0.085, 1.77),
    new THREE.Vector2(0, 1.79),
  ];
  const headGeo = new THREE.LatheGeometry(headPts, 14);
  headGeo.scale(0.92, 1, 1.04);
  const head = new THREE.Mesh(headGeo, materials.skinMat);
  head.castShadow = true;
  npc.add(head);
  disposables.push(headGeo);

  // Subtle nose & brow features
  const eyeGeo = new THREE.SphereGeometry(0.015, 6, 6);
  disposables.push(eyeGeo);
  [-0.04, 0.04].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, materials.charredLog);
    eye.position.set(ex, 1.66, 0.098);
    npc.add(eye);
  });

  if (opts?.beardMat) {
    const beardPts = [
      new THREE.Vector2(0, 1.48),
      new THREE.Vector2(0.08, 1.53),
      new THREE.Vector2(0.095, 1.61),
      new THREE.Vector2(0, 1.61),
    ];
    const beardGeo = new THREE.LatheGeometry(beardPts, 10, -Math.PI * 0.4, Math.PI * 0.8);
    const beard = new THREE.Mesh(beardGeo, opts.beardMat);
    beard.position.z = 0.025;
    npc.add(beard);
    disposables.push(beardGeo);
  }

  if (hasHat) {
    // Wide-brim Frontier Outfitter Hat (LatheGeometry)
    const hatPts = [
      new THREE.Vector2(0.09, 1.72),
      new THREE.Vector2(0.24, 1.71),
      new THREE.Vector2(0.24, 1.73),
      new THREE.Vector2(0.125, 1.74),
      new THREE.Vector2(0.11, 1.85),
      new THREE.Vector2(0, 1.86),
    ];
    const hatGeo = new THREE.LatheGeometry(hatPts, 16);
    const hat = new THREE.Mesh(hatGeo, materials.leatherMat);
    hat.castShadow = true;
    npc.add(hat);
    disposables.push(hatGeo);
  } else {
    // Sculpted Hair Cap
    const hairGeo = new THREE.SphereGeometry(0.115, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    hairGeo.scale(0.94, 1.0, 1.06);
    const hair = new THREE.Mesh(hairGeo, materials.charredLog);
    hair.position.set(0, 1.68, -0.01);
    npc.add(hair);
    disposables.push(hairGeo);
  }

  if (opts?.featherCrest) {
    const fShape = new THREE.Shape();
    fShape.moveTo(0, 0);
    fShape.quadraticCurveTo(0.035, 0.14, 0.012, 0.28);
    fShape.quadraticCurveTo(-0.025, 0.14, 0, 0);
    const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.01, bevelEnabled: false });
    const f1 = new THREE.Mesh(fGeo, materials.clothButcher);
    f1.position.set(-0.04, 1.76, -0.06);
    f1.rotation.z = 0.25;
    f1.rotation.x = -0.22;
    const f2 = new THREE.Mesh(fGeo, materials.brassAccent);
    f2.position.set(0.02, 1.75, -0.07);
    f2.rotation.z = -0.18;
    f2.rotation.x = -0.25;
    npc.add(f1, f2);
    disposables.push(fGeo);
  }

  return npc;
}

/**
 * Builds an enclosed wooden oak barrel with forged steel hoops (zero primitive single cylinder).
 */
export function buildOakBarrel(
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  scale = 1.0
): THREE.Group {
  const g = new THREE.Group();
  const bodyPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.24 * scale, 0),
    new THREE.Vector2(0.31 * scale, 0.42 * scale),
    new THREE.Vector2(0.24 * scale, 0.84 * scale),
    new THREE.Vector2(0, 0.84 * scale),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 14);
  const body = new THREE.Mesh(bodyGeo, materials.oakBark);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  disposables.push(bodyGeo);

  for (const [ry, rr] of [
    [0.14, 0.265],
    [0.42, 0.312],
    [0.7, 0.265],
  ]) {
    const hoopGeo = new THREE.TorusGeometry(rr * scale, 0.016 * scale, 6, 16);
    hoopGeo.rotateX(Math.PI / 2);
    const hoop = new THREE.Mesh(hoopGeo, materials.rifleSteel);
    hoop.position.y = ry * scale;
    g.add(hoop);
    disposables.push(hoopGeo);
  }
  return g;
}

/**
 * Builds a reinforced plank wood crate with corner battens and beveled lid.
 */
export function buildWoodCrate(
  w: number,
  h: number,
  d: number,
  woodMat: THREE.Material,
  trimMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const coreGeo = makeBeveledSlab(w - 0.04, h - 0.04, d - 0.04, 0.012);
  const core = new THREE.Mesh(coreGeo, woodMat);
  core.position.y = h * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  const postGeo = makeBeveledSlab(0.065, h, 0.065, 0.008);
  const railXGeo = makeBeveledSlab(w + 0.01, 0.07, 0.04, 0.008);
  const railZGeo = makeBeveledSlab(0.04, 0.07, d + 0.01, 0.008);
  const diagGeo = makeBeveledSlab(Math.hypot(w, h) * 0.85, 0.05, 0.03, 0.006);
  disposables.push(coreGeo, postGeo, railXGeo, railZGeo, diagGeo);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, trimMat);
      post.position.set(sx * (w * 0.5 - 0.03), h * 0.5, sz * (d * 0.5 - 0.03));
      g.add(post);
    }
  }
  for (const sy of [0.04, h - 0.04]) {
    for (const sz of [-d * 0.5, d * 0.5]) {
      const rx = new THREE.Mesh(railXGeo, trimMat);
      rx.position.set(0, sy, sz);
      g.add(rx);
    }
    for (const sx of [-w * 0.5, w * 0.5]) {
      const rz = new THREE.Mesh(railZGeo, trimMat);
      rz.position.set(sx, sy, 0);
      g.add(rz);
    }
  }
  const diag = new THREE.Mesh(diagGeo, trimMat);
  diag.position.set(0, h * 0.5, d * 0.5 - 0.005);
  diag.rotation.z = Math.atan2(h, w);
  g.add(diag);
  return g;
}

/**
 * Builds a multi-pane timber-framed window assembly with sills and muntin crossbars.
 */
export function buildFramedWindow(
  w: number,
  h: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  withShutters = false,
  shutterMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const paneGeo = new THREE.PlaneGeometry(w - 0.08, h - 0.08);
  const pane = new THREE.Mesh(paneGeo, glassMat);
  pane.position.z = 0.025;

  const hBarGeo = makeBeveledSlab(w + 0.04, 0.06, 0.07, 0.008);
  const vBarGeo = makeBeveledSlab(0.06, h + 0.04, 0.07, 0.008);
  const muntinHGeo = makeBeveledSlab(w - 0.06, 0.03, 0.045, 0.005);
  const muntinVGeo = makeBeveledSlab(0.03, h - 0.06, 0.045, 0.005);
  const sillGeo = makeBeveledSlab(w + 0.16, 0.075, 0.14, 0.01);
  disposables.push(paneGeo, hBarGeo, vBarGeo, muntinHGeo, muntinVGeo, sillGeo);

  const top = new THREE.Mesh(hBarGeo, frameMat);
  top.position.set(0, h * 0.5, 0.03);
  const bot = new THREE.Mesh(sillGeo, frameMat);
  bot.position.set(0, -h * 0.5 - 0.01, 0.055);
  const left = new THREE.Mesh(vBarGeo, frameMat);
  left.position.set(-w * 0.5, 0, 0.03);
  const right = new THREE.Mesh(vBarGeo, frameMat);
  right.position.set(w * 0.5, 0, 0.03);
  const mh = new THREE.Mesh(muntinHGeo, frameMat);
  mh.position.set(0, 0, 0.032);
  const mv = new THREE.Mesh(muntinVGeo, frameMat);
  mv.position.set(0, 0, 0.032);

  g.add(pane, top, bot, left, right, mh, mv);

  if (withShutters && shutterMat) {
    const shGeo = makeBeveledSlab(w * 0.42, h - 0.04, 0.045, 0.007);
    disposables.push(shGeo);
    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(shGeo, shutterMat);
      sh.position.set(side * (w * 0.5 + w * 0.24), 0, 0.025);
      g.add(sh);
    }
  }
  return g;
}

/**
 * Builds a recessed paneled timber entry door with threshold, header trim, hinges & brass latch.
 */
export function buildHeavyEntryDoor(
  w: number,
  h: number,
  doorMat: THREE.Material,
  frameMat: THREE.Material,
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  glazedTopGlassMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const leafGeo = makeBeveledSlab(w - 0.08, h - 0.04, 0.09, 0.012);
  const leaf = new THREE.Mesh(leafGeo, doorMat);
  leaf.position.set(0, h * 0.5, 0.02);

  const postGeo = makeBeveledSlab(0.11, h + 0.06, 0.14, 0.012);
  const lintelGeo = makeBeveledSlab(w + 0.24, 0.14, 0.17, 0.014);
  const sillGeo = makeBeveledSlab(w + 0.26, 0.1, 0.28, 0.012);
  const handleGeo = new THREE.TorusGeometry(0.055, 0.015, 7, 14);
  const hingeGeo = makeBeveledSlab(0.24, 0.045, 0.02, 0.004);
  disposables.push(leafGeo, postGeo, lintelGeo, sillGeo, handleGeo, hingeGeo);

  const lPost = new THREE.Mesh(postGeo, frameMat);
  lPost.position.set(-w * 0.5, h * 0.5, 0.04);
  const rPost = new THREE.Mesh(postGeo, frameMat);
  rPost.position.set(w * 0.5, h * 0.5, 0.04);
  const lintel = new THREE.Mesh(lintelGeo, frameMat);
  lintel.position.set(0, h + 0.05, 0.055);
  const sill = new THREE.Mesh(sillGeo, materials.stoneHearth);
  sill.position.set(0, 0.05, 0.11);

  const handle = new THREE.Mesh(handleGeo, materials.brassAccent);
  handle.position.set(w * 0.34, 1.05, 0.08);
  g.add(leaf, lPost, rPost, lintel, sill, handle);

  for (const hy of [0.42, 1.05, h - 0.35]) {
    const hinge = new THREE.Mesh(hingeGeo, materials.rifleSteel);
    hinge.position.set(-w * 0.35, hy, 0.072);
    g.add(hinge);
  }

  if (glazedTopGlassMat) {
    const win = buildFramedWindow(w * 0.58, h * 0.36, frameMat, glazedTopGlassMat, disposables, false);
    win.position.set(0, h * 0.72, 0.06);
    g.add(win);
  } else {
    // Vertical tongue-and-groove plank seam battens
    const battenGeo = makeBeveledSlab(0.032, h - 0.16, 0.025, 0.004);
    disposables.push(battenGeo);
    for (const bx of [-w * 0.24, 0, w * 0.24]) {
      const bt = new THREE.Mesh(battenGeo, frameMat);
      bt.position.set(bx, h * 0.5, 0.068);
      g.add(bt);
    }
  }

  return g;
}

/**
 * Builds a realistic multi-part knobby tire wheel (tread torus + beadlock rim + hub + 5 lug bolts).
 */
export function buildDetailedTireWheel(
  radius: number,
  tube: number,
  rubberMat: THREE.Material,
  rimMat: THREE.Material,
  boltMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const tireGeo = new THREE.TorusGeometry(radius, tube, 10, 20);
  const tire = new THREE.Mesh(tireGeo, rubberMat);
  tire.castShadow = true;

  const rimGeo = new THREE.CylinderGeometry(radius - tube * 0.45, radius - tube * 0.45, tube * 1.15, 14);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimMat);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.28, tube * 1.4, 10);
  hubGeo.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, boltMat);

  const lugGeo = new THREE.CylinderGeometry(0.02, 0.02, tube * 1.35, 6);
  lugGeo.rotateX(Math.PI / 2);
  disposables.push(tireGeo, rimGeo, hubGeo, lugGeo);
  g.add(tire, rim, hub);

  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, boltMat);
    lug.position.set(Math.cos(ang) * radius * 0.42, Math.sin(ang) * radius * 0.42, 0);
    g.add(lug);
  }
  return g;
}

/**
 * Builds a forged brass hanging bracket + signboard in front/above a shop entrance.
 */
export function buildHangingSignboard(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  textHex: string,
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const tex = makeShopSignTexture(title, subtitle, bgHex, borderHex, textHex);
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.06 });
  const boardGeo = makeBeveledSlab(1.85, 0.68, 0.08, 0.012);
  const faceGeo = new THREE.PlaneGeometry(1.78, 0.62);
  const board = new THREE.Mesh(boardGeo, materials.cedarWood);
  const front = new THREE.Mesh(faceGeo, faceMat);
  front.position.z = 0.048;
  const back = new THREE.Mesh(faceGeo, faceMat);
  back.position.z = -0.048;
  back.rotation.y = Math.PI;

  const chainGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6);
  const cLeft = new THREE.Mesh(chainGeo, materials.rifleSteel);
  cLeft.position.set(-0.62, 0.46, 0);
  const cRight = new THREE.Mesh(chainGeo, materials.rifleSteel);
  cRight.position.set(0.62, 0.46, 0);

  disposables.push(tex, faceMat, boardGeo, faceGeo, chainGeo);
  g.add(board, front, back, cLeft, cRight);
  return g;
}

/**
 * Builds a solid pitched shingle gable roof assembly with overhanging eaves, bargeboards,
 * exposed rafter tails, and metal ridge cap (100% enclosed watertight — zero holes).
 */
export function buildEnclosedGableRoof(
  width: number,
  depth: number,
  eaveY: number,
  peakY: number,
  roofMat: THREE.Material,
  trimMat: THREE.Material,
  ridgeMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const hw = width * 0.5 + 0.36;
  const hd = depth * 0.5 + 0.34;

  // Solid Gable Prism Volume (fills triangular gable attic wall cleanly!)
  const atticShape = new THREE.Shape();
  atticShape.moveTo(-width * 0.5, eaveY - 0.02);
  atticShape.lineTo(0, peakY - 0.06);
  atticShape.lineTo(width * 0.5, eaveY - 0.02);
  atticShape.closePath();
  const atticGeo = new THREE.ExtrudeGeometry(atticShape, { depth: depth - 0.04, bevelEnabled: false });
  atticGeo.translate(0, 0, -(depth * 0.5 - 0.02));
  const attic = new THREE.Mesh(atticGeo, trimMat);
  attic.castShadow = castShadow;
  attic.receiveShadow = true;
  g.add(attic);

  // Thick Watertight Overhanging Roof Slopes
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-hw, eaveY - 0.14);
  roofShape.lineTo(0, peakY);
  roofShape.lineTo(hw, eaveY - 0.14);
  roofShape.lineTo(hw, eaveY + 0.04);
  roofShape.lineTo(0, peakY + 0.18);
  roofShape.lineTo(-hw, eaveY + 0.04);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: hd * 2,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -hd);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = castShadow;
  roof.receiveShadow = true;
  g.add(roof);

  // Metal Ridge Cap Beam along apex
  const ridgeGeo = makeBeveledSlab(0.24, 0.12, hd * 2 + 0.08, 0.015);
  const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridge.position.set(0, peakY + 0.15, 0);
  g.add(ridge);

  // Exposed Rafter Tails along left & right eaves
  const tailCount = 6;
  const tailGeo = makeBeveledSlab(0.42, 0.09, 0.08, 0.008);
  disposables.push(atticGeo, roofGeo, ridgeGeo, tailGeo);

  const slopeAng = Math.atan2(peakY - eaveY, hw);
  for (let i = 0; i < tailCount; i++) {
    const rz = THREE.MathUtils.lerp(-depth * 0.45, depth * 0.45, i / (tailCount - 1));
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(tailGeo, trimMat);
      tail.position.set(side * (hw - 0.2), eaveY - 0.1, rz);
      tail.rotation.z = side * -slopeAng;
      g.add(tail);
    }
  }

  return g;
}
