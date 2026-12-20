import * as THREE from 'three';
import { ReserveId } from '../types/game';
import {
  buildArchWindow,
  buildExteriorLantern,
  buildFirewoodRack,
  buildOctagonalSunroomBay,
  buildPorchRailing,
  buildRoseWindow,
  buildRusticEntryDoor,
  buildStoneChimney,
  createHouseTextureSet,
  HouseTextureSet,
  makeGableRoofGeometry,
  makeGableTriangleGeometry,
} from './houseArchitectureUtils';

interface ExteriorPalette {
  tex: HouseTextureSet;
  logWall: THREE.MeshStandardMaterial;
  cedarWall: THREE.MeshStandardMaterial;
  darkCedar: THREE.MeshStandardMaterial;
  basalt: THREE.MeshStandardMaterial;
  riverStone: THREE.MeshStandardMaterial;
  limewash: THREE.MeshStandardMaterial;
  teak: THREE.MeshStandardMaterial;
  plankDeck: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  mossRoof: THREE.MeshStandardMaterial;
  cedarRoof: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  canvas: THREE.MeshStandardMaterial;
  snow: THREE.MeshStandardMaterial;
  blackSteel: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  creamTrim: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  warmGlass: THREE.MeshStandardMaterial;
  chevronGlass: THREE.MeshStandardMaterial;
  mountainGlass: THREE.MeshStandardMaterial;
  roseGlass: THREE.MeshStandardMaterial;
  diamondGlass: THREE.MeshStandardMaterial;
  observatoryGlass: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  bamboo: THREE.MeshStandardMaterial;
  shutterGreen: THREE.MeshStandardMaterial;
  logEnd: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  bloomWarm: THREE.MeshStandardMaterial;
}

function makePalette(disposables: Array<{ dispose: () => void }>): ExteriorPalette {
  const tex = createHouseTextureSet(disposables);
  const track = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  return {
    tex,
    logWall: track(new THREE.MeshStandardMaterial({ map: tex.logWall, roughness: 0.88, metalness: 0.02 })),
    cedarWall: track(new THREE.MeshStandardMaterial({ map: tex.cedarSiding, roughness: 0.84, metalness: 0.02 })),
    darkCedar: track(new THREE.MeshStandardMaterial({ map: tex.darkCedar, roughness: 0.82, metalness: 0.04 })),
    basalt: track(new THREE.MeshStandardMaterial({ map: tex.basaltStone, roughness: 0.92, metalness: 0.03 })),
    riverStone: track(new THREE.MeshStandardMaterial({ map: tex.riverStone, roughness: 0.94, metalness: 0.02 })),
    limewash: track(new THREE.MeshStandardMaterial({ map: tex.limewash, roughness: 0.9, metalness: 0.01 })),
    teak: track(new THREE.MeshStandardMaterial({ map: tex.teakWood, roughness: 0.78, metalness: 0.04 })),
    plankDeck: track(new THREE.MeshStandardMaterial({ map: tex.plankFloor, roughness: 0.86, metalness: 0.02 })),
    slateRoof: track(new THREE.MeshStandardMaterial({ map: tex.slateRoof, roughness: 0.72, metalness: 0.14 })),
    mossRoof: track(new THREE.MeshStandardMaterial({ map: tex.mossRoof, roughness: 0.48, metalness: 0.35 })),
    cedarRoof: track(new THREE.MeshStandardMaterial({ map: tex.cedarShingle, roughness: 0.86, metalness: 0.02 })),
    terracotta: track(new THREE.MeshStandardMaterial({ map: tex.terracotta, roughness: 0.84, metalness: 0.02 })),
    canvas: track(new THREE.MeshStandardMaterial({ map: tex.canvasWall, roughness: 0.92, metalness: 0.0 })),
    snow: track(new THREE.MeshStandardMaterial({ map: tex.snowLayer, roughness: 0.75, metalness: 0.04 })),
    blackSteel: track(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.42, metalness: 0.65 })),
    darkTrim: track(new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.76, metalness: 0.06 })),
    creamTrim: track(new THREE.MeshStandardMaterial({ color: 0xe6dac4, roughness: 0.82, metalness: 0.02 })),
    brass: track(new THREE.MeshStandardMaterial({ color: 0xc29848, roughness: 0.34, metalness: 0.78 })),
    copper: track(new THREE.MeshStandardMaterial({ color: 0x5f8c7a, roughness: 0.44, metalness: 0.58 })),
    warmGlass: track(
      new THREE.MeshStandardMaterial({
        color: 0xffd592,
        emissive: 0xffb154,
        emissiveIntensity: 0.65,
        roughness: 0.16,
        metalness: 0.28,
      })
    ),
    chevronGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassChevron,
        emissive: 0xffbe68,
        emissiveMap: tex.glassChevron,
        emissiveIntensity: 0.58,
        roughness: 0.18,
        metalness: 0.22,
      })
    ),
    mountainGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassMountain,
        emissive: 0xffca7a,
        emissiveMap: tex.glassMountain,
        emissiveIntensity: 0.62,
        roughness: 0.18,
        metalness: 0.22,
      })
    ),
    roseGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassRose,
        emissive: 0xffcc78,
        emissiveMap: tex.glassRose,
        emissiveIntensity: 0.66,
        roughness: 0.18,
        metalness: 0.24,
      })
    ),
    diamondGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassDiamond,
        emissive: 0xffc472,
        emissiveMap: tex.glassDiamond,
        emissiveIntensity: 0.56,
        roughness: 0.18,
        metalness: 0.2,
      })
    ),
    observatoryGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassObservatory,
        emissive: 0xffd082,
        emissiveMap: tex.glassObservatory,
        emissiveIntensity: 0.6,
        roughness: 0.18,
        metalness: 0.22,
      })
    ),
    lanternGlow: track(
      new THREE.MeshStandardMaterial({
        color: 0xffe4ad,
        emissive: 0xffb347,
        emissiveIntensity: 1.45,
        roughness: 0.25,
      })
    ),
    bamboo: track(new THREE.MeshStandardMaterial({ color: 0xa68952, roughness: 0.72, metalness: 0.04 })),
    shutterGreen: track(new THREE.MeshStandardMaterial({ color: 0x2f4d3b, roughness: 0.78, metalness: 0.06 })),
    logEnd: track(new THREE.MeshStandardMaterial({ color: 0xb08456, roughness: 0.9 })),
    foliage: track(new THREE.MeshStandardMaterial({ color: 0x355b38, roughness: 0.84 })),
    bloomWarm: track(new THREE.MeshStandardMaterial({ color: 0xd96e4b, roughness: 0.78 })),
  };
}

/** Convenience: add a grounded box whose bottom rests at y0. */
function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y0: number,
  z: number,
  mat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y0 + h * 0.5, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  disposables.push(geo);
  return mesh;
}

/** Add a gabled wing (plinth + walls + gable end triangles + pitched roof). */
function addGabledWing(
  parent: THREE.Group,
  opts: {
    x: number;
    z: number;
    w: number;
    d: number;
    plinthH: number;
    wallH: number;
    ridgeH: number;
    ridgeAlongZ: boolean;
    plinthMat: THREE.Material;
    wallMat: THREE.Material;
    roofMat: THREE.Material;
    trimMat: THREE.Material;
    overhang?: number;
    snowMat?: THREE.Material;
  },
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);
  const oh = opts.overhang ?? 0.42;

  addBox(g, opts.w + 0.24, opts.plinthH, opts.d + 0.24, 0, 0, 0, opts.plinthMat, disposables);
  // Subtle stone water-table drip cap ledge separating foundation from wall siding
  addBox(g, opts.w + 0.36, 0.09, opts.d + 0.36, 0, Math.max(0.02, opts.plinthH - 0.05), 0, opts.plinthMat, disposables);
  addBox(g, opts.w, opts.wallH, opts.d, 0, opts.plinthH, 0, opts.wallMat, disposables);

  // Corner timber posts for old rustic craftsmanship
  const postGeo = new THREE.BoxGeometry(0.22, opts.wallH + 0.04, 0.22);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(postGeo, opts.trimMat);
      p.position.set(sx * (opts.w * 0.5 - 0.04), opts.plinthH + opts.wallH * 0.5, sz * (opts.d * 0.5 - 0.04));
      g.add(p);
    }
  }
  disposables.push(postGeo);

  const roofSpan = opts.ridgeAlongZ ? opts.w : opts.d;
  const roofLen = opts.ridgeAlongZ ? opts.d : opts.w;

  const roofGeo = makeGableRoofGeometry(roofSpan, opts.ridgeH, roofLen, oh);
  const triGeo = makeGableTriangleGeometry(roofSpan, opts.ridgeH, 0.22);
  const ridgeBeamGeo = new THREE.BoxGeometry(0.2, 0.24, roofLen + oh * 2 + 0.14);

  const roofGrp = new THREE.Group();
  roofGrp.position.y = opts.plinthH + opts.wallH;
  if (!opts.ridgeAlongZ) roofGrp.rotation.y = Math.PI / 2;

  const roof = new THREE.Mesh(roofGeo, opts.roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  roofGrp.add(roof);

  if (opts.snowMat) {
    const snowGeo = makeGableRoofGeometry(roofSpan - 0.12, opts.ridgeH + 0.08, roofLen - 0.12, oh * 0.85);
    const snow = new THREE.Mesh(snowGeo, opts.snowMat);
    snow.position.y = 0.07;
    roofGrp.add(snow);
    disposables.push(snowGeo);
  }

  const endF = new THREE.Mesh(triGeo, opts.wallMat);
  endF.position.z = roofLen * 0.5 - 0.11;
  const endB = new THREE.Mesh(triGeo, opts.wallMat);
  endB.position.z = -roofLen * 0.5 + 0.11;
  const beam = new THREE.Mesh(ridgeBeamGeo, opts.trimMat);
  beam.position.y = opts.ridgeH - 0.06;

  roofGrp.add(endF, endB, beam);
  g.add(roofGrp);
  disposables.push(roofGeo, triGeo, ridgeBeamGeo);
  parent.add(g);
  return g;
}

/** Add front entry steps resting cleanly at y = 0. */
function addSteps(
  parent: THREE.Group,
  w: number,
  totalH: number,
  x: number,
  zFront: number,
  mat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
) {
  const steps = Math.max(2, Math.round(totalH / 0.22));
  const stepH = totalH / steps;
  const treadD = 0.34;
  for (let i = 0; i < steps; i++) {
    const h = totalH - i * stepH;
    addBox(parent, w, h, treadD, x, 0, zFront + i * treadD + treadD * 0.5, mat, disposables);
  }
}

/** Add a flat dressed stepping-stone entry walkway extending forward (+Z) from steps. */
function addSteppingStonePath(
  parent: THREE.Group,
  x: number,
  zStart: number,
  count: number,
  mat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  width = 1.45
) {
  for (let i = 0; i < count; i++) {
    const z = zStart + 0.45 + i * 0.82;
    const jitter = i % 2 === 0 ? -0.06 : 0.06;
    const geo = new THREE.BoxGeometry(width - (i % 2) * 0.14, 0.07, 0.52);
    const paver = new THREE.Mesh(geo, mat);
    paver.position.set(x + jitter, 0.035, z);
    paver.receiveShadow = true;
    parent.add(paver);
    disposables.push(geo);
  }
}

/** Add a sculpted potted evergreen, olive, or highland palm planter grounded flush at y0. */
function addExteriorPlanter(
  parent: THREE.Group,
  x: number,
  y0: number,
  z: number,
  variant: 'pine' | 'palm' | 'olive',
  potMat: THREE.Material,
  p: ExteriorPalette,
  disp: Array<{ dispose: () => void }>,
  scale = 1.0
) {
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  const potGeo = new THREE.CylinderGeometry(0.32, 0.23, 0.46, 10);
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.position.y = 0.23;
  pot.castShadow = true;
  const rimGeo = new THREE.TorusGeometry(0.32, 0.035, 6, 12);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, potMat);
  rim.position.y = 0.45;
  g.add(pot, rim);
  disp.push(potGeo, rimGeo);

  if (variant === 'pine') {
    const trGeo = new THREE.CylinderGeometry(0.045, 0.06, 0.65, 6);
    const tr = new THREE.Mesh(trGeo, p.darkTrim);
    tr.position.y = 0.7;
    g.add(tr);
    disp.push(trGeo);
    for (let i = 0; i < 4; i++) {
      const cGeo = new THREE.ConeGeometry(0.42 - i * 0.08, 0.46 - i * 0.05, 7);
      const cone = new THREE.Mesh(cGeo, p.foliage);
      cone.position.y = 0.74 + i * 0.28;
      cone.rotation.y = i * 0.45;
      cone.castShadow = true;
      g.add(cone);
      disp.push(cGeo);
    }
  } else if (variant === 'palm') {
    const frGeo = new THREE.ConeGeometry(0.14, 0.9, 4);
    frGeo.scale(1.2, 1, 0.16);
    frGeo.translate(0, 0.45, 0);
    disp.push(frGeo);
    for (let i = 0; i < 8; i++) {
      const fr = new THREE.Mesh(frGeo, p.foliage);
      fr.position.set(0, 0.46, 0);
      fr.rotation.y = (i / 8) * Math.PI * 2;
      fr.rotation.x = 0.46 + (i % 2) * 0.18;
      g.add(fr);
    }
  } else {
    const trGeo = new THREE.CylinderGeometry(0.04, 0.055, 0.8, 6);
    const tr = new THREE.Mesh(trGeo, p.darkTrim);
    tr.position.y = 0.76;
    const bGeo = new THREE.IcosahedronGeometry(0.32, 0);
    disp.push(trGeo, bGeo);
    g.add(tr);
    for (const [bx, by, bz, bs] of [
      [0, 1.28, 0, 1.05],
      [0.24, 1.08, 0.12, 0.74],
      [-0.22, 1.12, -0.1, 0.72],
    ]) {
      const b = new THREE.Mesh(bGeo, p.foliage);
      b.position.set(bx, by, bz);
      b.scale.setScalar(bs);
      b.castShadow = true;
      g.add(b);
    }
  }
  g.scale.setScalar(scale);
  parent.add(g);
}

/** Add a grounded stone-pedestal brass/iron courtyard lantern post. */
function addCourtyardLanternPost(
  parent: THREE.Group,
  x: number,
  z: number,
  stoneMat: THREE.Material,
  metalMat: THREE.Material,
  glowMat: THREE.Material,
  disp: Array<{ dispose: () => void }>
) {
  addBox(parent, 0.56, 0.45, 0.56, x, 0, z, stoneMat, disp);
  addBox(parent, 0.64, 0.08, 0.64, x, 0.45, z, stoneMat, disp);
  addBox(parent, 0.1, 1.15, 0.1, x, 0.53, z, metalMat, disp);
  const lan = buildExteriorLantern(metalMat, glowMat, disp);
  lan.position.set(x, 1.68, z);
  parent.add(lan);
}

/** Add a cedar window planter box with foliage & warm blossoms under a front window. */
function addWindowPlanter(
  parent: THREE.Group,
  w: number,
  x: number,
  y: number,
  z: number,
  p: ExteriorPalette,
  disp: Array<{ dispose: () => void }>
) {
  addBox(parent, w, 0.2, 0.26, x, y, z, p.darkTrim, disp);
  const tuftGeo = new THREE.IcosahedronGeometry(0.11, 0);
  disp.push(tuftGeo);
  const count = Math.max(3, Math.floor(w / 0.26));
  for (let i = 0; i < count; i++) {
    const tx = x + THREE.MathUtils.lerp(-w * 0.38, w * 0.38, i / (count - 1));
    const tuft = new THREE.Mesh(tuftGeo, i % 3 === 1 ? p.bloomWarm : p.foliage);
    tuft.position.set(tx, y + 0.23, z + 0.02);
    tuft.scale.set(1.1, 0.78, 0.9);
    parent.add(tuft);
  }
}

/** Add angled rustic timber knee braces under porch roof beam columns. */
function addPorchKneeBraces(
  parent: THREE.Group,
  xs: number[],
  topY: number,
  z: number,
  trimMat: THREE.Material,
  disp: Array<{ dispose: () => void }>
) {
  const bGeo = new THREE.BoxGeometry(0.1, 0.52, 0.1);
  disp.push(bGeo);
  for (const x of xs) {
    for (const sx of [-1, 1]) {
      const br = new THREE.Mesh(bGeo, trimMat);
      br.position.set(x + sx * 0.18, topY - 0.18, z);
      br.rotation.z = sx * Math.PI * 0.25;
      parent.add(br);
    }
  }
}

/* ─────────────────────────── TIMBERLINE (Lv 2–4; Lv 1 stays /1.glb) ─────────────────────────── */
function buildTimberlineExterior(level: number, p: ExteriorPalette, disp: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();

  if (level === 2) {
    // Rectangle notched-log trapper cabin + front porch deck + side stone chimney + firewood lean-to
    addGabledWing(
      g,
      {
        x: 0,
        z: -0.4,
        w: 6.4,
        d: 4.8,
        plinthH: 0.48,
        wallH: 2.8,
        ridgeH: 1.85,
        ridgeAlongZ: false,
        plinthMat: p.riverStone,
        wallMat: p.logWall,
        roofMat: p.mossRoof,
        trimMat: p.darkTrim,
        overhang: 0.45,
      },
      disp
    );

    // Front porch deck + shed roof + timber columns + railings
    addBox(g, 6.4, 0.44, 1.9, 0, 0, 2.95, p.plankDeck, disp);
    addSteps(g, 1.8, 0.44, 0, 3.9, p.plankDeck, disp);
    const porchRoof = addBox(g, 6.8, 0.14, 2.25, 0, 2.75, 2.98, p.mossRoof, disp);
    porchRoof.rotation.x = 0.16;
    for (const px of [-2.95, -1.1, 1.1, 2.95]) {
      addBox(g, 0.18, 2.38, 0.18, px, 0.44, 3.78, p.darkTrim, disp);
    }
    const rL = buildPorchRailing(1.75, 0.85, p.darkTrim, disp);
    rL.position.set(-2.02, 0.44, 3.78);
    const rR = buildPorchRailing(1.75, 0.85, p.darkTrim, disp);
    rR.position.set(2.02, 0.44, 3.78);
    g.add(rL, rR);

    // Front door & warm mullioned windows + lanterns
    const door = buildRusticEntryDoor(1.16, 2.15, p.cedarWall, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.48, 2.02);
    g.add(door);
    for (const wx of [-2.0, 2.0]) {
      const win = buildArchWindow(1.15, 1.15, p.creamTrim, p.warmGlass, disp, { cols: 2, rows: 2, shuttersMat: p.shutterGreen });
      win.position.set(wx, 1.95, 2.02);
      g.add(win);
      const backW = buildArchWindow(1.2, 1.1, p.creamTrim, p.warmGlass, disp, { cols: 2, rows: 2 });
      backW.position.set(wx, 1.95, -2.82);
      backW.rotation.y = Math.PI;
      g.add(backW);
    }
    const lL = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
    lL.position.set(-0.88, 2.05, 2.04);
    const lR = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
    lR.position.set(0.88, 2.05, 2.04);
    g.add(lL, lR);

    // River-cobble chimney + firewood rack
    const chim = buildStoneChimney(1.1, 0.85, 5.6, p.riverStone, p.blackSteel, disp);
    chim.position.set(-3.35, 0, -0.4);
    g.add(chim);
    const rack = buildFirewoodRack(1.85, p.logWall, p.logEnd, p.darkTrim, disp);
    rack.position.set(3.65, 0, -0.4);
    rack.rotation.y = Math.PI / 2;
    g.add(rack);
    addPorchKneeBraces(g, [-2.95, -1.1, 1.1, 2.95], 2.75, 3.78, p.darkTrim, disp);
    for (const wx of [-2.0, 2.0]) {
      addWindowPlanter(g, 1.15, wx, 1.18, 2.15, p, disp);
    }
    addExteriorPlanter(g, -1.42, 0, 4.18, 'pine', p.darkTrim, p, disp, 0.85);
    addExteriorPlanter(g, 1.42, 0, 4.18, 'pine', p.darkTrim, p, disp, 0.85);
    addSteppingStonePath(g, 0, 4.6, 4, p.riverStone, disp, 1.35);
  } else if (level === 3) {
    // L-Lodge: Cedar Valley Lodge — main hall + perpendicular East sleeping wing + wrap-around porch
    addGabledWing(
      g,
      {
        x: -1.4,
        z: -0.9,
        w: 7.4,
        d: 5.4,
        plinthH: 0.56,
        wallH: 3.4,
        ridgeH: 2.3,
        ridgeAlongZ: false,
        plinthMat: p.riverStone,
        wallMat: p.logWall,
        roofMat: p.cedarRoof,
        trimMat: p.darkTrim,
        overhang: 0.5,
      },
      disp
    );
    // Perpendicular L-wing projecting forward on the east side
    addGabledWing(
      g,
      {
        x: 3.2,
        z: 1.55,
        w: 4.1,
        d: 5.8,
        plinthH: 0.56,
        wallH: 3.1,
        ridgeH: 2.05,
        ridgeAlongZ: true,
        plinthMat: p.riverStone,
        wallMat: p.cedarWall,
        roofMat: p.cedarRoof,
        trimMat: p.darkTrim,
        overhang: 0.48,
      },
      disp
    );
    // L-courtyard porch deck
    addBox(g, 6.8, 0.52, 2.4, -1.7, 0, 2.9, p.plankDeck, disp);
    addSteps(g, 2.0, 0.52, -1.4, 4.1, p.plankDeck, disp);
    const pRoof = addBox(g, 7.1, 0.16, 2.75, -1.65, 3.05, 2.98, p.mossRoof, disp);
    pRoof.rotation.x = 0.15;
    for (const px of [-4.8, -2.6, -0.2, 1.0]) {
      addBox(g, 0.22, 2.65, 0.22, px, 0.52, 3.92, p.darkTrim, disp);
    }
    const r1 = buildPorchRailing(2.05, 0.88, p.darkTrim, disp);
    r1.position.set(-3.7, 0.52, 3.92);
    g.add(r1);

    const door = buildRusticEntryDoor(1.42, 2.35, p.darkCedar, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(-1.4, 0.56, 1.82);
    g.add(door);
    const wLeft = buildArchWindow(1.3, 1.45, p.creamTrim, p.warmGlass, disp, { cols: 2, rows: 2 });
    wLeft.position.set(-3.6, 2.15, 1.82);
    const wRight = buildArchWindow(1.05, 1.35, p.creamTrim, p.warmGlass, disp, { cols: 2, rows: 2 });
    wRight.position.set(0.22, 2.15, 1.82);
    g.add(wLeft, wRight);
    // Big L-wing gable window facing camp courtyard
    const wingWin = buildArchWindow(2.1, 1.65, p.creamTrim, p.warmGlass, disp, { cols: 3, rows: 2 });
    wingWin.position.set(3.2, 2.1, 4.47);
    g.add(wingWin);
    const wingLoft = buildArchWindow(1.3, 1.0, p.creamTrim, p.warmGlass, disp, { cols: 2, rows: 1 });
    wingLoft.position.set(3.2, 4.35, 4.47);
    g.add(wingLoft);

    const chim = buildStoneChimney(1.35, 1.0, 6.9, p.riverStone, p.blackSteel, disp);
    chim.position.set(-5.25, 0, -0.9);
    g.add(chim);
    const l1 = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
    l1.position.set(-2.35, 2.25, 1.85);
    const l2 = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
    l2.position.set(-0.45, 2.25, 1.85);
    g.add(l1, l2);
    addPorchKneeBraces(g, [-4.8, -2.6, -0.2, 1.0], 3.05, 3.92, p.darkTrim, disp);
    addWindowPlanter(g, 1.25, -3.6, 1.26, 1.96, p, disp);
    addExteriorPlanter(g, -2.95, 0, 4.42, 'pine', p.riverStone, p, disp, 0.95);
    addExteriorPlanter(g, 0.15, 0, 4.42, 'pine', p.riverStone, p, disp, 0.95);
    addSteppingStonePath(g, -1.4, 4.85, 4, p.riverStone, disp, 1.55);
  } else {
    // Lv 4: T-Wing Grand Trophy Estate — central great hall, flanking gables, arched porte-cochère, twin chimneys, copper cupola
    addGabledWing(
      g,
      {
        x: 0,
        z: -1.4,
        w: 11.4,
        d: 6.2,
        plinthH: 0.68,
        wallH: 4.35,
        ridgeH: 2.85,
        ridgeAlongZ: false,
        plinthMat: p.riverStone,
        wallMat: p.logWall,
        roofMat: p.cedarRoof,
        trimMat: p.darkTrim,
        overhang: 0.56,
      },
      disp
    );
    // Central forward T-wing great hall bay
    addGabledWing(
      g,
      {
        x: 0,
        z: 2.2,
        w: 5.2,
        d: 4.8,
        plinthH: 0.68,
        wallH: 4.35,
        ridgeH: 2.65,
        ridgeAlongZ: true,
        plinthMat: p.riverStone,
        wallMat: p.riverStone,
        roofMat: p.cedarRoof,
        trimMat: p.darkTrim,
        overhang: 0.52,
      },
      disp
    );
    // Porte-cochère covered arrival porch
    addBox(g, 5.4, 0.62, 2.6, 0, 0, 5.2, p.plankDeck, disp);
    addSteps(g, 2.6, 0.62, 0, 6.5, p.riverStone, disp);
    const pcRoof = makeGableRoofGeometry(5.6, 1.45, 2.8, 0.35);
    const pcM = new THREE.Mesh(pcRoof, p.mossRoof);
    pcM.position.set(0, 3.65, 5.45);
    g.add(pcM);
    disp.push(pcRoof);
    for (const px of [-2.45, -1.35, 1.35, 2.45]) {
      addBox(g, 0.34, 3.1, 0.34, px, 0.62, 6.25, p.riverStone, disp);
    }

    // Copper rooftop cupola
    addBox(g, 1.65, 1.15, 1.65, 0, 6.9, -1.4, p.darkCedar, disp);
    const cupWin = buildArchWindow(0.95, 0.62, p.creamTrim, p.warmGlass, disp, { cols: 2, rows: 1, sill: false });
    cupWin.position.set(0, 7.45, -0.56);
    g.add(cupWin);
    const cupRoofGeo = new THREE.ConeGeometry(1.42, 1.15, 4);
    const cupRoof = new THREE.Mesh(cupRoofGeo, p.copper);
    cupRoof.position.set(0, 8.62, -1.4);
    cupRoof.rotation.y = Math.PI / 4;
    g.add(cupRoof);
    disp.push(cupRoofGeo);

    // Grand entry door & flanking bay windows
    const door = buildRusticEntryDoor(1.85, 2.75, p.darkCedar, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.68, 4.62);
    g.add(door);
    const upperWin = buildArchWindow(2.35, 1.25, p.creamTrim, p.warmGlass, disp, { cols: 3, rows: 1 });
    upperWin.position.set(0, 5.62, 4.62);
    g.add(upperWin);

    for (const wx of [-4.1, 4.1]) {
      const wLow = buildArchWindow(2.1, 1.7, p.creamTrim, p.warmGlass, disp, { cols: 3, rows: 2, shuttersMat: p.shutterGreen });
      wLow.position.set(wx, 2.25, 1.72);
      const wHi = buildArchWindow(1.8, 1.25, p.creamTrim, p.warmGlass, disp, { cols: 2, rows: 2 });
      wHi.position.set(wx, 4.15, 1.72);
      g.add(wLow, wHi);
    }
    const cL = buildStoneChimney(1.45, 1.15, 8.6, p.riverStone, p.blackSteel, disp);
    cL.position.set(-5.95, 0, -1.4);
    const cR = buildStoneChimney(1.45, 1.15, 8.6, p.riverStone, p.blackSteel, disp);
    cR.position.set(5.95, 0, -1.4);
    g.add(cL, cR);

    for (const lx of [-1.45, 1.45]) {
      const l = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
      l.position.set(lx, 2.55, 6.26);
      g.add(l);
    }
    for (const px of [-2.05, 2.05]) {
      addExteriorPlanter(g, px, 0, 6.85, 'pine', p.riverStone, p, disp, 1.08);
      addCourtyardLanternPost(g, px * 1.15, 8.2, p.riverStone, p.blackSteel, p.lanternGlow, disp);
    }
    addSteppingStonePath(g, 0, 7.3, 5, p.riverStone, disp, 1.85);
  }
  return g;
}

/* ─────────────────────────── YUKON DIVIDE (Lv 1–4) ─────────────────────────── */
function buildYukonExterior(level: number, p: ExteriorPalette, disp: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();

  if (level === 1) {
    // Compact rectangle arctic wall-tent cabin on timber skids + storm vestibule + stovepipe
    for (const sx of [-1.85, 1.85]) {
      addBox(g, 0.24, 0.26, 4.9, sx, 0, 0, p.darkTrim, disp);
    }
    addBox(g, 4.4, 0.16, 4.4, 0, 0.26, 0, p.plankDeck, disp);
    addGabledWing(
      g,
      {
        x: 0,
        z: -0.25,
        w: 4.1,
        d: 3.7,
        plinthH: 0.42,
        wallH: 1.75,
        ridgeH: 1.45,
        ridgeAlongZ: true,
        plinthMat: p.darkTrim,
        wallMat: p.canvas,
        roofMat: p.slateRoof,
        trimMat: p.darkTrim,
        overhang: 0.34,
        snowMat: p.snow,
      },
      disp
    );
    // Covered storm vestibule facing camp
    addGabledWing(
      g,
      {
        x: 0,
        z: 2.0,
        w: 1.9,
        d: 1.15,
        plinthH: 0.42,
        wallH: 1.9,
        ridgeH: 0.72,
        ridgeAlongZ: true,
        plinthMat: p.darkTrim,
        wallMat: p.darkCedar,
        roofMat: p.slateRoof,
        trimMat: p.darkTrim,
        overhang: 0.22,
        snowMat: p.snow,
      },
      disp
    );
    const door = buildRusticEntryDoor(1.05, 1.85, p.darkCedar, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.42, 2.58);
    g.add(door);
    const flueGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.8, 10);
    const flue = new THREE.Mesh(flueGeo, p.blackSteel);
    flue.position.set(1.15, 3.6, -0.8);
    g.add(flue);
    disp.push(flueGeo);
    const rack = buildFirewoodRack(1.4, p.logWall, p.logEnd, p.darkTrim, disp);
    rack.position.set(-2.45, 0, -0.2);
    rack.rotation.y = -Math.PI / 2;
    g.add(rack);
    addExteriorPlanter(g, -1.05, 0, 2.95, 'pine', p.darkTrim, p, disp, 0.72);
    addExteriorPlanter(g, 1.05, 0, 2.95, 'pine', p.darkTrim, p, disp, 0.72);
    addSteppingStonePath(g, 0, 2.9, 3, p.basalt, disp, 1.15);
  } else if (level === 2) {
    // Steep 60° Nordic A-Frame cabin + triangular panoramic glass gable + snow cornices + antler finial
    addBox(g, 6.2, 0.56, 6.6, 0, 0, 0, p.basalt, disp);
    addBox(g, 6.0, 0.5, 1.95, 0, 0, 3.85, p.plankDeck, disp);
    addSteps(g, 2.0, 0.5, 0, 4.82, p.plankDeck, disp);

    const aShape = makeGableTriangleGeometry(6.1, 5.9, 6.0);
    const aBody = new THREE.Mesh(aShape, p.darkCedar);
    aBody.position.set(0, 0.56, 0);
    g.add(aBody);
    const aRoofGeo = makeGableRoofGeometry(6.35, 6.15, 6.45, 0.42);
    const aRoof = new THREE.Mesh(aRoofGeo, p.slateRoof);
    aRoof.position.set(0, 0.52, 0);
    g.add(aRoof);
    const snowGeo = makeGableRoofGeometry(6.2, 6.28, 6.3, 0.35);
    const snow = new THREE.Mesh(snowGeo, p.snow);
    snow.position.set(0, 0.65, 0);
    g.add(snow);
    disp.push(aShape, aRoofGeo, snowGeo);

    // Triangular panoramic glass gable wall positioned cleanly ABOVE the entry door
    const glassTri = makeGableTriangleGeometry(3.35, 3.2, 0.08);
    const glassMesh = new THREE.Mesh(glassTri, p.warmGlass);
    glassMesh.position.set(0, 2.92, 3.04);
    g.add(glassMesh);
    disp.push(glassTri);

    // Crisp vertical black-steel mullions across the A-frame glass
    for (const mx of [-1.05, -0.52, 0, 0.52, 1.05]) {
      const h = Math.max(0.32, (1 - Math.abs(mx) / 1.675) * 3.2);
      addBox(g, 0.075, h, 0.14, mx, 2.92, 3.06, p.blackSteel, disp);
    }
    addBox(g, 3.35, 0.085, 0.14, 0, 4.05, 3.06, p.blackSteel, disp);

    const door = buildRusticEntryDoor(1.22, 2.2, p.darkCedar, p.blackSteel, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.56, 3.06);
    g.add(door);

    const chim = buildStoneChimney(0.95, 0.85, 7.1, p.basalt, p.blackSteel, disp);
    chim.position.set(-1.95, 0, -1.6);
    g.add(chim);

    const lL = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
    lL.position.set(-1.05, 2.2, 3.1);
    const lR = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
    lR.position.set(1.05, 2.2, 3.1);
    g.add(lL, lR);
    addExteriorPlanter(g, -1.75, 0, 4.95, 'pine', p.basalt, p, disp, 0.92);
    addExteriorPlanter(g, 1.75, 0, 4.95, 'pine', p.basalt, p, disp, 0.92);
    addSteppingStonePath(g, 0, 5.45, 4, p.basalt, disp, 1.45);
  } else if (level === 3) {
    // Cruciform (+) Klondike Clerestory Timber Hall with intersecting cross-gables & basalt buttresses
    addGabledWing(
      g,
      {
        x: 0,
        z: 0,
        w: 5.0,
        d: 9.2,
        plinthH: 0.62,
        wallH: 3.3,
        ridgeH: 2.0,
        ridgeAlongZ: true,
        plinthMat: p.basalt,
        wallMat: p.logWall,
        roofMat: p.slateRoof,
        trimMat: p.darkTrim,
        overhang: 0.48,
        snowMat: p.snow,
      },
      disp
    );
    addGabledWing(
      g,
      {
        x: 0,
        z: 0,
        w: 9.6,
        d: 4.8,
        plinthH: 0.62,
        wallH: 3.3,
        ridgeH: 2.0,
        ridgeAlongZ: false,
        plinthMat: p.basalt,
        wallMat: p.logWall,
        roofMat: p.slateRoof,
        trimMat: p.darkTrim,
        overhang: 0.48,
        snowMat: p.snow,
      },
      disp
    );
    // Raised central clerestory lantern tower
    addBox(g, 3.4, 1.35, 3.4, 0, 5.1, 0, p.darkCedar, disp);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const cw = buildArchWindow(2.3, 0.72, p.blackSteel, p.warmGlass, disp, { cols: 3, rows: 1, sill: false });
      cw.position.set(Math.sin(a) * 1.72, 5.82, Math.cos(a) * 1.72);
      cw.rotation.y = a;
      g.add(cw);
    }
    const clRoof = new THREE.ConeGeometry(2.75, 1.3, 4);
    const clM = new THREE.Mesh(clRoof, p.slateRoof);
    clM.position.set(0, 7.08, 0);
    clM.rotation.y = Math.PI / 4;
    g.add(clM);
    disp.push(clRoof);

    // Basalt corner buttresses
    for (const bx of [-2.6, 2.6]) {
      for (const bz of [-4.6, 4.6]) {
        addBox(g, 0.55, 2.5, 0.55, bx, 0, bz, p.basalt, disp);
      }
    }
    addSteps(g, 2.2, 0.62, 0, 4.65, p.basalt, disp);
    const door = buildRusticEntryDoor(1.42, 2.38, p.darkCedar, p.blackSteel, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.62, 4.62);
    g.add(door);
    for (const wx of [-3.5, 3.5]) {
      const w = buildArchWindow(1.5, 1.45, p.blackSteel, p.warmGlass, disp, { cols: 2, rows: 2 });
      w.position.set(wx, 2.15, 2.42);
      g.add(w);
    }
    const chim = buildStoneChimney(1.3, 1.0, 7.4, p.basalt, p.blackSteel, disp);
    chim.position.set(-4.9, 0, 0);
    g.add(chim);
    addExteriorPlanter(g, -1.85, 0, 5.0, 'pine', p.basalt, p, disp, 0.96);
    addExteriorPlanter(g, 1.85, 0, 5.0, 'pine', p.basalt, p, disp, 0.96);
    addSteppingStonePath(g, 0, 5.5, 4, p.basalt, disp, 1.6);
  } else {
    // Lv 4: Old Rustic Glacier Crest U-Lodge + Attached Octagonal Glass Sunroom Bay!
    addGabledWing(
      g,
      {
        x: 0,
        z: -2.0,
        w: 11.4,
        d: 5.2,
        plinthH: 0.72,
        wallH: 4.1,
        ridgeH: 2.6,
        ridgeAlongZ: false,
        plinthMat: p.basalt,
        wallMat: p.logWall,
        roofMat: p.slateRoof,
        trimMat: p.darkTrim,
        overhang: 0.54,
        snowMat: p.snow,
      },
      disp
    );
    // West & East U-arms framing a sheltered courtyard
    for (const sx of [-1, 1]) {
      addGabledWing(
        g,
        {
          x: sx * 4.1,
          z: 2.15,
          w: 3.6,
          d: 4.6,
          plinthH: 0.72,
          wallH: 3.4,
          ridgeH: 1.9,
          ridgeAlongZ: true,
          plinthMat: p.basalt,
          wallMat: p.darkCedar,
          roofMat: p.slateRoof,
          trimMat: p.darkTrim,
          overhang: 0.45,
          snowMat: p.snow,
        },
        disp
      );
      const ww = buildArchWindow(2.0, 1.65, p.blackSteel, p.warmGlass, disp, { cols: 3, rows: 2 });
      ww.position.set(sx * 4.1, 2.25, 4.48);
      g.add(ww);
    }
    // Sheltered courtyard timber deck
    addBox(g, 5.4, 0.58, 3.8, 0, 0, 2.3, p.plankDeck, disp);
    addSteps(g, 2.6, 0.58, 0, 4.2, p.basalt, disp);
    const door = buildRusticEntryDoor(1.68, 2.65, p.darkCedar, p.blackSteel, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.72, 0.62);
    g.add(door);

    // Attached Octagonal Glass Sunroom Bay off the East Wing!
    const sunroom = buildOctagonalSunroomBay(
      2.35,
      0.72,
      2.65,
      1.65,
      p.basalt,
      p.blackSteel,
      p.warmGlass,
      p.slateRoof,
      disp,
      { snowMat: p.snow }
    );
    sunroom.position.set(7.45, 0, 2.0);
    g.add(sunroom);

    // Twin flared basalt chimneys
    const cL = buildStoneChimney(1.4, 1.05, 8.1, p.basalt, p.blackSteel, disp);
    cL.position.set(-5.9, 0, -2.0);
    const cR = buildStoneChimney(1.4, 1.05, 8.1, p.basalt, p.blackSteel, disp);
    cR.position.set(5.9, 0, -2.0);
    g.add(cL, cR);
    for (const sx of [-1, 1]) {
      addExteriorPlanter(g, sx * 2.1, 0, 4.65, 'olive', p.basalt, p, disp, 1.08);
      addCourtyardLanternPost(g, sx * 2.1, 6.2, p.basalt, p.blackSteel, p.lanternGlow, disp);
    }
    addSteppingStonePath(g, 0, 5.15, 5, p.basalt, disp, 1.85);
  }
  return g;
}

/* ─────────────────────────── TIAN SHAN HIGHLANDS (Lv 1–4) ─────────────────────────── */
function buildTianShanExterior(level: number, p: ExteriorPalette, disp: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();

  if (level === 1) {
    // Square raised-teak ridge pavilion with swept-corner canvas roof & bamboo poles
    addBox(g, 5.2, 0.48, 5.2, 0, 0, 0, p.teak, disp);
    addSteps(g, 1.8, 0.48, 0, 2.6, p.teak, disp);
    addBox(g, 3.8, 2.25, 3.8, 0, 0.48, 0, p.canvas, disp);
    // Bamboo corner columns
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.12, 2.75, 8);
    for (const sx of [-2.25, 2.25]) {
      for (const sz of [-2.25, 2.25]) {
        const pole = new THREE.Mesh(poleGeo, p.bamboo);
        pole.position.set(sx, 1.85, sz);
        g.add(pole);
      }
    }
    disp.push(poleGeo);
    // Two-tier swept hip roof
    const rLow = new THREE.ConeGeometry(4.3, 1.25, 4);
    const mLow = new THREE.Mesh(rLow, p.canvas);
    mLow.position.y = 3.35;
    mLow.rotation.y = Math.PI / 4;
    const rTop = new THREE.ConeGeometry(2.15, 0.9, 4);
    const mTop = new THREE.Mesh(rTop, p.terracotta);
    mTop.position.y = 4.25;
    mTop.rotation.y = Math.PI / 4;
    g.add(mLow, mTop);
    disp.push(rLow, rTop);
    const door = buildRusticEntryDoor(1.12, 2.0, p.teak, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.48, 1.92);
    g.add(door);
    const lan = buildExteriorLantern(p.brass, p.lanternGlow, disp);
    lan.position.set(0, 2.7, 2.15);
    g.add(lan);
    addExteriorPlanter(g, -1.55, 0, 3.0, 'palm', p.terracotta, p, disp, 0.85);
    addExteriorPlanter(g, 1.55, 0, 3.0, 'palm', p.terracotta, p, disp, 0.85);
    addSteppingStonePath(g, 0, 3.25, 3, p.riverStone, disp, 1.25);
  } else if (level === 2) {
    // Compact Square tiered-roof limewashed stone & teak cottage (distinct from Timberline's rectangle!)
    addBox(g, 5.6, 0.56, 5.6, 0, 0, 0, p.riverStone, disp);
    addBox(g, 5.2, 2.95, 5.2, 0, 0.56, 0, p.limewash, disp);
    // Horizontal teak dado trim
    addBox(g, 5.36, 0.92, 5.36, 0, 0.56, 0, p.teak, disp);
    // Carved corner posts
    for (const sx of [-2.55, 2.55]) {
      for (const sz of [-2.55, 2.55]) {
        addBox(g, 0.24, 3.0, 0.24, sx, 0.56, sz, p.teak, disp);
      }
    }
    // Swept overhanging lower eaves + upper tiered gable cap
    const eaveGeo = new THREE.ConeGeometry(4.65, 1.35, 4);
    const eave = new THREE.Mesh(eaveGeo, p.terracotta);
    eave.position.y = 4.1;
    eave.rotation.y = Math.PI / 4;
    const capGeo = new THREE.ConeGeometry(2.6, 1.15, 4);
    const cap = new THREE.Mesh(capGeo, p.terracotta);
    cap.position.y = 5.0;
    cap.rotation.y = Math.PI / 4;
    g.add(eave, cap);
    disp.push(eaveGeo, capGeo);

    addSteps(g, 2.0, 0.56, 0, 2.8, p.riverStone, disp);
    const door = buildRusticEntryDoor(1.24, 2.18, p.teak, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.56, 2.62);
    g.add(door);
    for (const wx of [-1.65, 1.65]) {
      const w = buildArchWindow(1.05, 1.15, p.teak, p.warmGlass, disp, { cols: 2, rows: 3, shuttersMat: p.teak });
      w.position.set(wx, 2.12, 2.62);
      g.add(w);
    }
    const chim = buildStoneChimney(0.95, 0.85, 5.4, p.riverStone, p.terracotta, disp);
    chim.position.set(-2.6, 0, -1.6);
    g.add(chim);
    for (const wx of [-1.65, 1.65]) {
      addWindowPlanter(g, 1.05, wx, 1.38, 2.74, p, disp);
    }
    addExteriorPlanter(g, -1.6, 0, 3.2, 'palm', p.terracotta, p, disp, 0.92);
    addExteriorPlanter(g, 1.6, 0, 3.2, 'palm', p.terracotta, p, disp, 0.92);
    addSteppingStonePath(g, 0, 3.6, 4, p.riverStone, disp, 1.4);
  } else if (level === 3) {
    // L-Shaped Courtyard Veranda Villa with sandstone/limewash walls, teak columns & terracotta patio
    addGabledWing(
      g,
      {
        x: -1.4,
        z: -1.1,
        w: 7.4,
        d: 5.0,
        plinthH: 0.58,
        wallH: 3.3,
        ridgeH: 1.95,
        ridgeAlongZ: false,
        plinthMat: p.riverStone,
        wallMat: p.limewash,
        roofMat: p.terracotta,
        trimMat: p.teak,
        overhang: 0.65,
      },
      disp
    );
    addGabledWing(
      g,
      {
        x: 3.1,
        z: 1.4,
        w: 4.2,
        d: 5.6,
        plinthH: 0.58,
        wallH: 3.1,
        ridgeH: 1.85,
        ridgeAlongZ: true,
        plinthMat: p.riverStone,
        wallMat: p.limewash,
        roofMat: p.terracotta,
        trimMat: p.teak,
        overhang: 0.62,
      },
      disp
    );
    // Terracotta courtyard patio & carved veranda colonnade
    addBox(g, 6.2, 0.48, 2.8, -1.8, 0, 2.6, p.terracotta, disp);
    addSteps(g, 2.4, 0.48, -1.5, 4.0, p.riverStone, disp);
    const vRoof = addBox(g, 6.6, 0.16, 3.0, -1.8, 3.2, 2.65, p.terracotta, disp);
    vRoof.rotation.x = 0.14;
    for (const px of [-4.6, -2.6, -0.5, 0.95]) {
      addBox(g, 0.24, 2.75, 0.24, px, 0.48, 3.8, p.teak, disp);
    }
    const door = buildRusticEntryDoor(1.48, 2.35, p.teak, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(-1.4, 0.58, 1.42);
    g.add(door);
    const wWing = buildArchWindow(2.0, 1.65, p.teak, p.diamondGlass, disp, { cols: 3, rows: 3 });
    wWing.position.set(3.1, 2.15, 4.22);
    g.add(wWing);
    const chim = buildStoneChimney(1.15, 0.95, 6.4, p.riverStone, p.terracotta, disp);
    chim.position.set(-5.25, 0, -1.1);
    g.add(chim);
    addPorchKneeBraces(g, [-4.6, -2.6, -0.5, 0.95], 3.15, 3.8, p.teak, disp);
    // Horizontal dark-teak architectural trim band across limewash courtyard wing
    addBox(g, 4.34, 0.14, 5.74, 3.1, 1.45, 1.4, p.teak, disp);
    addExteriorPlanter(g, -3.2, 0, 4.35, 'palm', p.terracotta, p, disp, 1.0);
    addExteriorPlanter(g, 0.15, 0, 4.35, 'palm', p.terracotta, p, disp, 1.0);
    addCourtyardLanternPost(g, -3.2, 5.45, p.riverStone, p.brass, p.lanternGlow, disp);
    addCourtyardLanternPost(g, 0.15, 5.45, p.riverStone, p.brass, p.lanternGlow, disp);
    addSteppingStonePath(g, -1.5, 4.85, 4, p.riverStone, disp, 1.6);
  } else {
    // Lv 4: Wide U-Shaped Highland Veranda Manor + Attached Octagonal Tea Sunroom!
    addGabledWing(
      g,
      {
        x: 0,
        z: -2.0,
        w: 11.6,
        d: 5.2,
        plinthH: 0.68,
        wallH: 4.15,
        ridgeH: 2.35,
        ridgeAlongZ: false,
        plinthMat: p.riverStone,
        wallMat: p.limewash,
        roofMat: p.terracotta,
        trimMat: p.teak,
        overhang: 0.72,
      },
      disp
    );
    for (const sx of [-1, 1]) {
      addGabledWing(
        g,
        {
          x: sx * 4.2,
          z: 2.2,
          w: 3.6,
          d: 4.8,
          plinthH: 0.68,
          wallH: 3.55,
          ridgeH: 1.9,
          ridgeAlongZ: true,
          plinthMat: p.riverStone,
          wallMat: p.limewash,
          roofMat: p.terracotta,
          trimMat: p.teak,
          overhang: 0.62,
        },
        disp
      );
      const ww = buildArchWindow(2.1, 1.75, p.teak, p.diamondGlass, disp, { cols: 3, rows: 3 });
      ww.position.set(sx * 4.2, 2.3, 4.62);
      g.add(ww);
    }
    addBox(g, 5.4, 0.56, 3.8, 0, 0, 2.4, p.terracotta, disp);
    addSteps(g, 2.8, 0.56, 0, 4.3, p.riverStone, disp);
    const door = buildRusticEntryDoor(1.75, 2.65, p.teak, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(0, 0.68, 0.62);
    g.add(door);

    // Attached Octagonal Glass Tea Sunroom off the East Wing!
    const teaRoom = buildOctagonalSunroomBay(
      2.3,
      0.68,
      2.6,
      1.6,
      p.riverStone,
      p.teak,
      p.warmGlass,
      p.terracotta,
      disp,
      { crownGlassMat: p.diamondGlass }
    );
    teaRoom.position.set(7.5, 0, 2.0);
    g.add(teaRoom);

    // Carved teak pergola colonnade across the terracotta courtyard patio
    for (const px of [-2.45, -1.15, 1.15, 2.45]) {
      addBox(g, 0.24, 3.1, 0.24, px, 0.56, 4.08, p.teak, disp);
    }
    addBox(g, 5.5, 0.22, 0.28, 0, 3.66, 4.08, p.teak, disp);
    for (let i = 0; i < 6; i++) {
      const rx = THREE.MathUtils.lerp(-2.35, 2.35, i / 5);
      addBox(g, 0.14, 0.16, 3.85, rx, 3.88, 2.35, p.teak, disp);
    }
    addPorchKneeBraces(g, [-2.45, -1.15, 1.15, 2.45], 3.66, 4.08, p.teak, disp);

    // Horizontal dark-teak facade banding for authentic highland manor detailing
    for (const sx of [-1, 1]) {
      addBox(g, 3.74, 0.14, 4.94, sx * 4.2, 1.48, 2.2, p.teak, disp);
      addBox(g, 3.74, 0.14, 4.94, sx * 4.2, 3.4, 2.2, p.teak, disp);
      addWindowPlanter(g, 2.0, sx * 4.2, 1.25, 4.74, p, disp);
    }
    addBox(g, 11.74, 0.16, 5.34, 0, 2.05, -2.0, p.teak, disp);

    // West river-stone chimney completing the grand U-manor silhouette
    const chim = buildStoneChimney(1.35, 1.05, 8.2, p.riverStone, p.terracotta, disp);
    chim.position.set(-5.95, 0, -2.0);
    g.add(chim);

    for (const lx of [-1.45, 1.45]) {
      const lan = buildExteriorLantern(p.brass, p.lanternGlow, disp);
      lan.position.set(lx, 2.6, 0.65);
      g.add(lan);
    }
    // Lush symmetrical courtyard arrival palms, olive accents, stone-base brass lanterns & stepping stones
    for (const sx of [-1, 1]) {
      addExteriorPlanter(g, sx * 2.05, 0, 4.75, 'palm', p.terracotta, p, disp, 1.15);
      addExteriorPlanter(g, sx * 3.15, 0, 5.15, 'olive', p.riverStone, p, disp, 0.96);
      addCourtyardLanternPost(g, sx * 2.15, 6.25, p.riverStone, p.brass, p.lanternGlow, disp);
    }
    addSteppingStonePath(g, 0, 5.2, 5, p.riverStone, disp, 1.9);
  }
  return g;
}

/* ─────────────────────────── THUNDERHEAD PEAKS (Lv 1–7 Rustic-Modern + Big & Decorated Windows) ─────────────────────────── */
function buildThunderheadExterior(level: number, p: ExteriorPalette, disp: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();

  if (level === 1) {
    // Compact Rectangle storm-braced dark timber & basalt outpost w/ corner picture window
    addBox(g, 4.8, 0.52, 4.4, 0, 0, 0, p.basalt, disp);
    addBox(g, 4.5, 2.55, 4.0, 0, 0.52, 0, p.darkCedar, disp);
    const shed = addBox(g, 5.2, 0.22, 5.0, 0, 3.25, 0, p.slateRoof, disp);
    shed.rotation.x = -0.14;
    const snow = addBox(g, 5.05, 0.14, 4.8, 0, 3.4, 0, p.snow, disp);
    snow.rotation.x = -0.14;
    const door = buildRusticEntryDoor(1.12, 2.08, p.blackSteel, p.darkTrim, p.brass, p.warmGlass, disp);
    door.position.set(-0.9, 0.52, 2.02);
    g.add(door);
    const pic = buildArchWindow(1.95, 1.55, p.blackSteel, p.warmGlass, disp, { cols: 2, rows: 1 });
    pic.position.set(1.0, 1.9, 2.02);
    g.add(pic);
    addSteps(g, 1.8, 0.52, -0.9, 2.2, p.basalt, disp);
    addExteriorPlanter(g, 1.35, 0, 2.55, 'pine', p.basalt, p, disp, 0.78);
    addSteppingStonePath(g, -0.9, 2.75, 3, p.basalt, disp, 1.25);
  } else if (level === 2) {
    // Square Mono-Slope (Shed Roof) cabin w/ full-height front glass wall & chevron decorated transom
    addBox(g, 6.2, 0.58, 6.0, 0, 0, 0, p.basalt, disp);
    addBox(g, 5.8, 3.45, 5.4, 0, 0.58, -0.1, p.darkCedar, disp);
    // Cantilevered mono-slope roof angled upward toward front panoramic glass
    const roof = addBox(g, 6.8, 0.28, 7.2, 0, 4.45, 0.25, p.slateRoof, disp);
    roof.rotation.x = -0.18;
    const snow = addBox(g, 6.65, 0.16, 7.0, 0, 4.62, 0.25, p.snow, disp);
    snow.rotation.x = -0.18;

    // Expansive front glass wall + decorated chevron transom band fitting cleanly below roof overhang
    const mainGlass = buildArchWindow(3.3, 2.25, p.blackSteel, p.warmGlass, disp, { cols: 3, rows: 2 });
    mainGlass.position.set(0.9, 1.88, 2.62);
    const transom = buildArchWindow(5.2, 0.72, p.blackSteel, p.chevronGlass, disp, { cols: 4, rows: 1, sill: false });
    transom.position.set(0, 3.55, 2.62);
    g.add(mainGlass, transom);

    const door = buildRusticEntryDoor(1.24, 2.35, p.darkCedar, p.blackSteel, p.brass, p.warmGlass, disp);
    door.position.set(-1.65, 0.58, 2.62);
    g.add(door);
    addBox(g, 6.2, 0.52, 2.0, 0, 0, 3.85, p.plankDeck, disp);
    addSteps(g, 2.2, 0.52, -1.65, 4.85, p.basalt, disp);
    const chim = buildStoneChimney(1.1, 0.9, 5.6, p.basalt, p.blackSteel, disp);
    chim.position.set(-3.1, 0, -1.2);
    g.add(chim);
    addExteriorPlanter(g, 1.95, 0, 4.95, 'pine', p.basalt, p, disp, 0.92);
    addExteriorPlanter(g, -0.15, 0, 4.95, 'pine', p.basalt, p, disp, 0.92);
    addSteppingStonePath(g, -1.65, 5.45, 4, p.basalt, disp, 1.45);
  } else if (level === 3) {
    // L-Shape 2-Story Alpine Stone & Cedar Chalet + stained-glass mountain crest peak window
    addGabledWing(
      g,
      {
        x: -1.5,
        z: -0.9,
        w: 7.4,
        d: 5.8,
        plinthH: 0.65,
        wallH: 4.5,
        ridgeH: 2.65,
        ridgeAlongZ: false,
        plinthMat: p.basalt,
        wallMat: p.darkCedar,
        roofMat: p.slateRoof,
        trimMat: p.blackSteel,
        overhang: 0.58,
        snowMat: p.snow,
      },
      disp
    );
    addGabledWing(
      g,
      {
        x: 3.4,
        z: 1.8,
        w: 4.4,
        d: 6.2,
        plinthH: 0.65,
        wallH: 4.1,
        ridgeH: 2.3,
        ridgeAlongZ: true,
        plinthMat: p.basalt,
        wallMat: p.basalt,
        roofMat: p.slateRoof,
        trimMat: p.blackSteel,
        overhang: 0.54,
        snowMat: p.snow,
      },
      disp
    );
    // Wrap corner panoramic glass + stained-glass mountain crest peak window fitted cleanly inside gable
    const tallGlass = buildArchWindow(3.3, 3.1, p.blackSteel, p.warmGlass, disp, { cols: 3, rows: 2 });
    tallGlass.position.set(3.4, 2.38, 4.92);
    const peakArt = buildArchWindow(1.9, 1.08, p.blackSteel, p.mountainGlass, disp, { cols: 2, rows: 1, sill: false });
    peakArt.position.set(3.4, 5.4, 4.92);
    g.add(tallGlass, peakArt);

    addBox(g, 6.4, 0.58, 2.4, -1.7, 0, 3.1, p.plankDeck, disp);
    addSteps(g, 2.4, 0.58, -1.5, 4.3, p.basalt, disp);
    const door = buildRusticEntryDoor(1.5, 2.55, p.darkCedar, p.blackSteel, p.brass, p.diamondGlass, disp);
    door.position.set(-1.5, 0.65, 2.02);
    g.add(door);
    const chim = buildStoneChimney(1.35, 1.05, 8.2, p.basalt, p.blackSteel, disp);
    chim.position.set(-5.35, 0, -0.9);
    g.add(chim);
    addExteriorPlanter(g, -3.1, 0, 4.7, 'pine', p.basalt, p, disp, 0.98);
    addExteriorPlanter(g, 0.1, 0, 4.7, 'pine', p.basalt, p, disp, 0.98);
    addSteppingStonePath(g, -1.5, 5.2, 4, p.basalt, disp, 1.6);
  } else if (level === 4) {
    // U-Shape Glass Lodge w/ recessed arrival courtyard, towering prow glass, decorated rose window, twin chimneys
    addGabledWing(
      g,
      {
        x: 0,
        z: -2.2,
        w: 11.8,
        d: 5.8,
        plinthH: 0.74,
        wallH: 4.85,
        ridgeH: 2.9,
        ridgeAlongZ: false,
        plinthMat: p.basalt,
        wallMat: p.darkCedar,
        roofMat: p.slateRoof,
        trimMat: p.blackSteel,
        overhang: 0.62,
        snowMat: p.snow,
      },
      disp
    );
    for (const sx of [-1, 1]) {
      addGabledWing(
        g,
        {
          x: sx * 4.3,
          z: 2.2,
          w: 3.8,
          d: 5.2,
          plinthH: 0.74,
          wallH: 4.0,
          ridgeH: 2.15,
          ridgeAlongZ: true,
          plinthMat: p.basalt,
          wallMat: p.darkCedar,
          roofMat: p.slateRoof,
          trimMat: p.blackSteel,
          overhang: 0.52,
          snowMat: p.snow,
        },
        disp
      );
      const wg = buildArchWindow(2.8, 3.0, p.blackSteel, p.warmGlass, disp, { cols: 3, rows: 2 });
      wg.position.set(sx * 4.3, 2.45, 4.82);
      const tr = buildArchWindow(2.6, 0.85, p.blackSteel, p.chevronGlass, disp, { cols: 3, rows: 1, sill: false });
      tr.position.set(sx * 4.3, 4.45, 4.82);
      g.add(wg, tr);
    }
    // Decorated stained-glass compass rose window above grand entry!
    const rose = buildRoseWindow(1.15, p.blackSteel, p.roseGlass, disp);
    rose.position.set(0, 5.15, 0.74);
    g.add(rose);

    addBox(g, 5.2, 0.64, 4.2, 0, 0, 2.6, p.plankDeck, disp);
    addSteps(g, 2.8, 0.64, 0, 4.7, p.basalt, disp);
    const door = buildRusticEntryDoor(1.8, 2.75, p.darkCedar, p.blackSteel, p.brass, p.diamondGlass, disp);
    door.position.set(0, 0.74, 0.72);
    g.add(door);

    const cL = buildStoneChimney(1.4, 1.1, 8.8, p.basalt, p.blackSteel, disp);
    cL.position.set(-6.1, 0, -2.2);
    const cR = buildStoneChimney(1.4, 1.1, 8.8, p.basalt, p.blackSteel, disp);
    cR.position.set(6.1, 0, -2.2);
    g.add(cL, cR);
    for (const sx of [-1, 1]) {
      addExteriorPlanter(g, sx * 2.15, 0, 5.1, 'pine', p.basalt, p, disp, 1.1);
      addCourtyardLanternPost(g, sx * 2.15, 6.65, p.basalt, p.blackSteel, p.lanternGlow, disp);
    }
    addSteppingStonePath(g, 0, 5.7, 5, p.basalt, disp, 1.85);
  } else if (level === 5) {
    // Lv 5: Expanded 3-Room Asymmetrical L-Wing Manor (Great Hall + East Trophy Wing + Glass Sunroom Alcove)
    addGabledWing(
      g,
      {
        x: -2.0,
        z: -1.8,
        w: 11.2,
        d: 6.4,
        plinthH: 0.78,
        wallH: 5.2,
        ridgeH: 3.1,
        ridgeAlongZ: false,
        plinthMat: p.basalt,
        wallMat: p.darkCedar,
        roofMat: p.slateRoof,
        trimMat: p.blackSteel,
        overhang: 0.65,
        snowMat: p.snow,
      },
      disp
    );
    // East Trophy Wing Gallery projecting forward
    addGabledWing(
      g,
      {
        x: 5.1,
        z: 1.5,
        w: 5.8,
        d: 8.8,
        plinthH: 0.78,
        wallH: 4.5,
        ridgeH: 2.6,
        ridgeAlongZ: true,
        plinthMat: p.basalt,
        wallMat: p.basalt,
        roofMat: p.slateRoof,
        trimMat: p.blackSteel,
        overhang: 0.6,
        snowMat: p.snow,
      },
      disp
    );
    // Expansive curtain glass + decorated leaded transoms & mountain crest peak
    const hallGlass = buildArchWindow(6.4, 3.6, p.blackSteel, p.warmGlass, disp, { cols: 5, rows: 2 });
    hallGlass.position.set(-3.1, 2.85, 1.42);
    const hallTransom = buildArchWindow(6.4, 0.95, p.blackSteel, p.chevronGlass, disp, { cols: 5, rows: 1, sill: false });
    hallTransom.position.set(-3.1, 5.2, 1.42);
    g.add(hallGlass, hallTransom);

    const eastGlass = buildArchWindow(4.4, 3.4, p.blackSteel, p.warmGlass, disp, { cols: 4, rows: 2 });
    eastGlass.position.set(5.1, 2.75, 5.92);
    const eastMountain = buildArchWindow(3.0, 1.25, p.blackSteel, p.mountainGlass, disp, { cols: 3, rows: 1, sill: false });
    eastMountain.position.set(5.1, 5.65, 5.92);
    g.add(eastGlass, eastMountain);

    // Front terrace & door
    addBox(g, 8.2, 0.68, 3.6, -1.8, 0, 3.2, p.plankDeck, disp);
    addSteps(g, 3.0, 0.68, -1.8, 5.0, p.basalt, disp);
    const door = buildRusticEntryDoor(1.9, 2.85, p.darkCedar, p.blackSteel, p.brass, p.diamondGlass, disp);
    door.position.set(-1.8, 0.78, 1.44);
    g.add(door);

    const cL = buildStoneChimney(1.55, 1.15, 9.6, p.basalt, p.blackSteel, disp);
    cL.position.set(-7.8, 0, -1.8);
    const cR = buildStoneChimney(1.4, 1.05, 8.8, p.basalt, p.blackSteel, disp);
    cR.position.set(8.2, 0, 1.5);
    g.add(cL, cR);
    for (const sx of [-1, 1]) {
      addExteriorPlanter(g, -1.8 + sx * 2.35, 0, 5.45, 'pine', p.basalt, p, disp, 1.12);
      addCourtyardLanternPost(g, -1.8 + sx * 2.35, 7.05, p.basalt, p.blackSteel, p.lanternGlow, disp);
    }
    addSteppingStonePath(g, -1.8, 6.0, 5, p.basalt, disp, 2.0);
  } else if (level === 6) {
    // Lv 6: Sprawling H-Shape Compound (Great Hall + East Trophy Hall + West Armory & Optics Wing + Upper Loft Bridge)
    addGabledWing(
      g,
      {
        x: 0,
        z: 0,
        w: 9.2,
        d: 6.0,
        plinthH: 0.82,
        wallH: 5.5,
        ridgeH: 3.1,
        ridgeAlongZ: false,
        plinthMat: p.basalt,
        wallMat: p.darkCedar,
        roofMat: p.slateRoof,
        trimMat: p.blackSteel,
        overhang: 0.68,
        snowMat: p.snow,
      },
      disp
    );
    // West Armory & Optics Wing + East Trophy Hall forming true H-compound
    for (const sx of [-1, 1]) {
      addGabledWing(
        g,
        {
          x: sx * 6.8,
          z: 0.4,
          w: 5.4,
          d: 12.2,
          plinthH: 0.82,
          wallH: 4.85,
          ridgeH: 2.75,
          ridgeAlongZ: true,
          plinthMat: p.basalt,
          wallMat: sx > 0 ? p.darkCedar : p.basalt,
          roofMat: p.slateRoof,
          trimMat: p.blackSteel,
          overhang: 0.62,
          snowMat: p.snow,
        },
        disp
      );
      const wingGlass = buildArchWindow(4.1, 3.55, p.blackSteel, p.warmGlass, disp, { cols: 4, rows: 2 });
      wingGlass.position.set(sx * 6.8, 2.9, 6.52);
      const wingPeak = buildArchWindow(2.75, 1.25, p.blackSteel, sx > 0 ? p.mountainGlass : p.chevronGlass, disp, {
        cols: 3,
        rows: 1,
        sill: false,
      });
      wingPeak.position.set(sx * 6.8, 6.08, 6.52);
      g.add(wingGlass, wingPeak);
    }
    // Central grand courtyard terrace & upper glass bridge windows (zero overlap with rose window!)
    addBox(g, 8.2, 0.72, 4.2, 0, 0, 4.8, p.plankDeck, disp);
    addSteps(g, 3.2, 0.72, 0, 6.9, p.basalt, disp);
    const door = buildRusticEntryDoor(2.1, 2.95, p.darkCedar, p.blackSteel, p.brass, p.diamondGlass, disp);
    door.position.set(0, 0.82, 3.02);
    g.add(door);
    const bridgeWin = buildArchWindow(7.2, 1.0, p.blackSteel, p.diamondGlass, disp, { cols: 6, rows: 1, sill: false });
    bridgeWin.position.set(0, 4.35, 3.02);
    g.add(bridgeWin);
    const rose = buildRoseWindow(1.1, p.blackSteel, p.roseGlass, disp);
    rose.position.set(0, 6.18, 3.04);
    g.add(rose);

    const cL = buildStoneChimney(1.6, 1.2, 10.2, p.basalt, p.blackSteel, disp);
    cL.position.set(-9.7, 0, -2.5);
    const cR = buildStoneChimney(1.6, 1.2, 10.2, p.basalt, p.blackSteel, disp);
    cR.position.set(9.7, 0, -2.5);
    g.add(cL, cR);
    for (const sx of [-1, 1]) {
      addExteriorPlanter(g, sx * 2.45, 0, 7.35, 'pine', p.basalt, p, disp, 1.2);
      addCourtyardLanternPost(g, sx * 2.45, 8.9, p.basalt, p.blackSteel, p.lanternGlow, disp);
    }
    addSteppingStonePath(g, 0, 7.85, 5, p.basalt, disp, 2.2);
  } else {
    // Lv 7: Colossal U/Cross-Wing Sovereign Manor + Attached Octagonal Glass Lake Observatory!
    addGabledWing(
      g,
      {
        x: 0,
        z: -2.4,
        w: 16.4,
        d: 6.8,
        plinthH: 0.88,
        wallH: 6.0,
        ridgeH: 3.45,
        ridgeAlongZ: false,
        plinthMat: p.basalt,
        wallMat: p.darkCedar,
        roofMat: p.slateRoof,
        trimMat: p.blackSteel,
        overhang: 0.75,
        snowMat: p.snow,
      },
      disp
    );
    // Flanking monumental gallery wings
    for (const sx of [-1, 1]) {
      addGabledWing(
        g,
        {
          x: sx * 6.8,
          z: 3.1,
          w: 5.8,
          d: 8.8,
          plinthH: 0.88,
          wallH: 5.1,
          ridgeH: 2.85,
          ridgeAlongZ: true,
          plinthMat: p.basalt,
          wallMat: sx > 0 ? p.darkCedar : p.basalt,
          roofMat: p.slateRoof,
          trimMat: p.blackSteel,
          overhang: 0.68,
          snowMat: p.snow,
        },
        disp
      );
      const bigG = buildArchWindow(4.6, 3.9, p.blackSteel, p.warmGlass, disp, { cols: 4, rows: 2 });
      bigG.position.set(sx * 6.8, 3.1, 7.52);
      const crest = buildArchWindow(3.0, 1.35, p.blackSteel, sx > 0 ? p.mountainGlass : p.chevronGlass, disp, {
        cols: 3,
        rows: 1,
        sill: false,
      });
      crest.position.set(sx * 6.8, 6.45, 7.52);
      g.add(bigG, crest);
    }
    // Central grand courtyard + sweeping arrival steps
    addBox(g, 8.8, 0.78, 6.2, 0, 0, 4.1, p.plankDeck, disp);
    addSteps(g, 3.8, 0.78, 0, 7.2, p.basalt, disp);
    const door = buildRusticEntryDoor(2.35, 3.25, p.darkCedar, p.blackSteel, p.brass, p.diamondGlass, disp);
    door.position.set(0, 0.88, 1.02);
    g.add(door);
    const rose = buildRoseWindow(1.65, p.blackSteel, p.roseGlass, disp);
    rose.position.set(0, 6.1, 1.06);
    g.add(rose);

    // Attached Octagonal Glass Lake Observatory / Sunroom off the East Gallery!
    const obs = buildOctagonalSunroomBay(
      3.15,
      0.88,
      3.8,
      2.35,
      p.basalt,
      p.blackSteel,
      p.warmGlass,
      p.slateRoof,
      disp,
      { crownGlassMat: p.observatoryGlass, snowMat: p.snow }
    );
    obs.position.set(11.6, 0, 3.1);
    g.add(obs);

    // Twin sovereign basalt chimneys + front glowing arrival lanterns
    const cL = buildStoneChimney(1.85, 1.35, 11.4, p.basalt, p.blackSteel, disp);
    cL.position.set(-8.6, 0, -2.4);
    const cR = buildStoneChimney(1.85, 1.35, 11.4, p.basalt, p.blackSteel, disp);
    cR.position.set(8.6, 0, -2.4);
    g.add(cL, cR);

    for (const lx of [-1.7, 1.7]) {
      const l = buildExteriorLantern(p.blackSteel, p.lanternGlow, disp);
      l.position.set(lx, 2.85, 1.08);
      g.add(l);
    }
    for (const sx of [-1, 1]) {
      addExteriorPlanter(g, sx * 2.75, 0, 7.75, 'pine', p.basalt, p, disp, 1.3);
      addCourtyardLanternPost(g, sx * 2.75, 9.45, p.basalt, p.blackSteel, p.lanternGlow, disp);
    }
    addSteppingStonePath(g, 0, 8.2, 6, p.basalt, disp, 2.45);
  }
  return g;
}

/**
 * Builds the procedural exterior model for any reserve & house level EXCEPT
 * Timberline Reserve Level 1 (which retains its original `/1.glb` tent asset).
 */
export function buildReserveHouseExterior(
  reserveId: ReserveId,
  level: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const palette = makePalette(disposables);
  const wrapper = new THREE.Group();
  let built: THREE.Group;

  if (reserveId === 'thunderhead_peaks') {
    built = buildThunderheadExterior(level, palette, disposables);
  } else if (reserveId === 'tian_shan') {
    built = buildTianShanExterior(level, palette, disposables);
  } else if (reserveId === 'glacier_basin') {
    built = buildYukonExterior(level, palette, disposables);
  } else {
    built = buildTimberlineExterior(level, palette, disposables);
  }

  wrapper.add(built);
  return wrapper;
}
