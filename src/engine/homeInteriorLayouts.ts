import * as THREE from 'three';
import { ReserveId } from '../types/game';
import { HomeObstacle } from './homeInterior';
import { MaterialLibrary } from './materials';
import { makeBeveledSlab } from './shopArchitecture';
import {
  InteriorStyleId,
  makeArmchair,
  makeCoatAndGearRack,
  makeCoffeeTable,
  makeCrateBarrelCluster,
  makeFirewoodAndToolsRack,
  makeFloorLamp,
  makeFramedPainting,
  makePottedPlant,
  makeSofa,
  makeStockedBookcase,
  makeWallSconce,
  makeWallSkiDisplay,
  makeWindowAssembly,
  makeWovenWallTapestry,
} from './interiorDecor';
import { buildRebuiltReserveInterior } from './houseInteriorsRebuilt';

export interface MountSlot {
  x: number;
  y: number;
  z: number;
  rotY: number;
  standPost?: boolean;
  /** Optional height of a dark walnut riser pad directly beneath this pedestal (prevents mezzanine pedestals from projecting pillars to y=0). */
  riserH?: number;
}

export interface MezzanineZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
}

export interface StaircaseZone {
  axis?: 'z' | 'x';
  minX: number;
  maxX: number;
  zStart: number;
  zEnd: number;
  xStart?: number;
  xEnd?: number;
  minZ?: number;
  maxZ?: number;
  yStart: number;
  yEnd: number;
}

export interface SunroomZone {
  cx: number;
  cz: number;
  radius: number;
  doorZ: number;
  doorHalfW: number;
  floorY: number;
  roofBaseY: number;
  roofPeakY: number;
}

export interface InteriorLayoutContext {
  reserveId: ReserveId;
  level: number;
  width: number;
  depth: number;
  wallH: number;
  peakH: number;
  hw: number;
  hd: number;
  roomContent: THREE.Group;
  materials: MaterialLibrary;
  levelDisposables: Array<{ dispose: () => void }>;
  obstacles: HomeObstacle[];
  activeMezzanines: MezzanineZone[];
  activeStairs: StaircaseZone[];
  activeSunrooms: SunroomZone[];
  windowMeshes: THREE.Mesh[];
  emberMeshes: THREE.Mesh[];
  flameMeshes: THREE.Mesh[];
  lanternLight: THREE.PointLight;
  hearthLight: THREE.PointLight;
  targetHearthIntensity: number;
  windowDayMat: THREE.Material;
  // Shared dynamic mats from homeInterior
  rugMat: THREE.Material;
  safariFloorMat: THREE.Material;
  safariMakutiMat: THREE.Material;
  safariKopjeMat: THREE.Material;
  safariLimewashMat: THREE.Material;
  safariOchreMat: THREE.Material;
  safariAcaciaMat: THREE.Material;
  safariKhakiCanvasMat: THREE.Material;
  safariOliveTrimMat: THREE.Material;
  safariMosquitoNetMat: THREE.Material;
  safariRattanMat: THREE.Material;
  safariBambooMat: THREE.Material;
  safariRosewoodMat: THREE.Material;
  yukonDomeInnerMat: THREE.Material;
  yukonSlateMat: THREE.Material;
  darkWalnutMat: THREE.Material;
  mahoganyMat: THREE.Material;
  palePineMat: THREE.Material;
  castIronMat: THREE.Material;
  linenMat: THREE.Material;
  ceramicMat: THREE.Material;
  goldThrowMat: THREE.Material;
  suedeThrowMat: THREE.Material;
  emberMat: THREE.Material;
  // Existing interactive furniture helpers
  addBeam: (p0: THREE.Vector3, p1: THREE.Vector3, radius: number, mat: THREE.Material) => void;
  addChandelier: (cx: number, cy: number, cz: number, scale?: number, isGold?: boolean) => void;
  addSafariChandelier: (cx: number, cy: number, cz: number, scale?: number) => void;
  addBed: (bx: number, bz: number, rotY: number, tier: number) => void;
  addChest: (cx: number, cz: number, rotY: number, tier: number) => void;
  addDesk: (dx: number, dz: number, rotY: number) => void;
  addReloadingBench: (bx: number, bz: number, rotY: number) => void;
  addWildlifeTrackerTable: (tx: number, tz: number, rotY: number) => void;
  addEstateLedgerStand: (lx: number, lz: number, rotY: number) => void;
  addDiningGroup: (tx: number, tz: number, isBanquet: boolean) => void;
  addGunRack: (rx: number, rz: number, rotY: number, gunCount?: number) => void;
  addPotbellyStove: (sx: number, sz: number) => void;
  addFireplace: (
    fx: number,
    fz: number,
    rotY: number,
    scaleW?: number,
    chimneyH?: number,
    tier?: number
  ) => void;
  addSafariBraaiBrazier: (bx: number, bz: number) => void;
  makeAccentRugTexture: (
    variant: 'foyer' | 'suite' | 'pelt',
    isYukon?: boolean,
    isTianShan?: boolean,
    isThunderhead?: boolean
  ) => THREE.CanvasTexture;
}

export interface InteriorLayoutResult {
  doorPos: THREE.Vector3;
  plaqueSlots: MountSlot[];
  pedestalSlots: MountSlot[];
}

export function buildAllReserveInteriors(ctx: InteriorLayoutContext): InteriorLayoutResult {
  return buildRebuiltReserveInterior(ctx);
  const {
    reserveId,
    level,
    width,
    depth,
    wallH,
    peakH,
    hw,
    hd,
    roomContent,
    materials,
    levelDisposables,
    obstacles,
    activeMezzanines,
    activeStairs,
    windowMeshes,
    emberMeshes,
    flameMeshes,
    lanternLight,
    hearthLight,
    targetHearthIntensity,
    windowDayMat,
    rugMat,
    safariFloorMat,
    safariMakutiMat,
    safariKopjeMat,
    safariLimewashMat,
    safariOchreMat,
    safariAcaciaMat,
    safariKhakiCanvasMat,
    safariOliveTrimMat,
    safariMosquitoNetMat,
    safariRattanMat,
    safariBambooMat,
    safariRosewoodMat,
    yukonDomeInnerMat,
    yukonSlateMat,
    darkWalnutMat,
    mahoganyMat,
    palePineMat,
    castIronMat,
    linenMat,
    ceramicMat,
    goldThrowMat,
    suedeThrowMat,
    emberMat,
    addBeam,
    addChandelier,
    addSafariChandelier,
    addBed,
    addChest,
    addDesk,
    addReloadingBench,
    addWildlifeTrackerTable,
    addEstateLedgerStand,
    addDiningGroup,
    addGunRack,
    addPotbellyStove,
    addFireplace,
    addSafariBraaiBrazier,
    makeAccentRugTexture,
  } = ctx;

  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';
  const isThunderhead = reserveId === 'thunderhead_peaks';
  const styleId: InteriorStyleId = isThunderhead
    ? 'thunderhead'
    : isTianShan
      ? 'tian_shan'
      : isYukon
        ? 'yukon'
        : 'timberline';

  // Style-specific upholstery, drape, foliage & pottery materials
  const leatherColor = isThunderhead
    ? 0x1e3c33 // forest emerald Chesterfield leather
    : isTianShan
      ? 0x8b4c28 // cognac saddle leather
      : isYukon
        ? 0x3b4d5d // slate nordic wool
        : 0x5c2e1c; // saddle oxblood leather
  const pillowColorA = isThunderhead
    ? 0x6b2220
    : isTianShan
      ? 0xdfb15b
      : isYukon
        ? 0xdce8f2
        : 0x8c2e24;
  const pillowColorB = isThunderhead
    ? 0xc89a42
    : isTianShan
      ? 0x7e341b
      : isYukon
        ? 0x6c96b8
        : 0xd49b35;
  const drapeColor = isThunderhead
    ? 0x263238
    : isTianShan
      ? 0xe8dcc4
      : isYukon
        ? 0xcbd9e6
        : 0x6e2e24;
  const potColor = isTianShan ? 0x9b5432 : isYukon ? 0x394b5a : isThunderhead ? 0x252d30 : 0x5c4632;
  const leafColor = isTianShan ? 0x456e35 : isYukon ? 0x2f5446 : isThunderhead ? 0x224233 : 0x2d5434;
  const soilColor = 0x2b1e14;
  const shadeColor = isYukon ? 0xeaf2f7 : 0xf2dfc0;

  const leatherMat = new THREE.MeshStandardMaterial({ color: leatherColor, roughness: 0.62, metalness: 0.06 });
  const pillowMatA = new THREE.MeshStandardMaterial({ color: pillowColorA, roughness: 0.9, metalness: 0.0 });
  const pillowMatB = new THREE.MeshStandardMaterial({ color: pillowColorB, roughness: 0.9, metalness: 0.0 });
  const drapeMat = new THREE.MeshStandardMaterial({ color: drapeColor, roughness: 0.92, metalness: 0.0 });
  const potMat = new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.72, metalness: 0.08 });
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.85, metalness: 0.0 });
  const soilMat = new THREE.MeshStandardMaterial({ color: soilColor, roughness: 0.98, metalness: 0.0 });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: shadeColor,
    roughness: 0.86,
    emissive: new THREE.Color(0xffb45a),
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
  });
  const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });
  const wainscotMat = isThunderhead
    ? darkWalnutMat
    : isTianShan
      ? safariBambooMat
      : isYukon
        ? yukonSlateMat
        : materials.cedarWood;
  const stairTimberMat = isTianShan
    ? safariAcaciaMat
    : isYukon
      ? materials.frostTimber
      : darkWalnutMat;
  const stairRailMetalMat = isThunderhead || isYukon ? castIronMat : materials.brassAccent;
  const frameMat = isTianShan ? safariAcaciaMat : isYukon ? yukonSlateMat : darkWalnutMat;
  const plantVariant = isTianShan ? 'palm' : isYukon || isThunderhead ? 'pine' : 'olive';

  levelDisposables.push(
    leatherMat,
    pillowMatA,
    pillowMatB,
    drapeMat,
    potMat,
    leafMat,
    soilMat,
    shadeMat,
    warmBulbMat
  );

  // Stair & doorway no-fly clearance zones (prevents ANY prop/pedestal from ever blocking stairs!)
  interface ClearBox {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    minY?: number;
    maxY?: number;
  }
  const clearZones: ClearBox[] = [];
  const inClearZone = (x: number, z: number, r: number, y = 0): boolean => {
    for (const cz of clearZones) {
      if (cz.minY !== undefined && y < cz.minY) continue;
      if (cz.maxY !== undefined && y > cz.maxY) continue;
      if (x + r > cz.minX && x - r < cz.maxX && z + r > cz.minZ && z - r < cz.maxZ) {
        return true;
      }
    }
    return false;
  };
  const pushSafeObs = (x: number, z: number, radius: number, minY?: number, maxY?: number) => {
    const midY = minY !== undefined ? minY + 0.5 : 0.5;
    if (inClearZone(x, z, radius * 0.4, midY)) return;
    obstacles.push({ x, z, radius, minY, maxY });
  };

  // Convenience decor placers
  const placePainting = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    variant: number,
    w = 1.45,
    h = 0.96
  ) => {
    const p = makeFramedPainting(styleId, variant, w, h, frameMat, materials.brassAccent, levelDisposables);
    p.position.set(x, y, z);
    p.rotation.y = rotY;
    roomContent.add(p);
  };
  const placeTapestry = (x: number, y: number, z: number, rotY: number, w = 0.85, h = 1.45) => {
    const t = makeWovenWallTapestry(styleId, w, h, frameMat, materials.brassAccent, levelDisposables);
    t.position.set(x, y, z);
    t.rotation.y = rotY;
    roomContent.add(t);
  };
  const placeSconce = (x: number, y: number, z: number, rotY: number) => {
    const sc = makeWallSconce(stairRailMetalMat, warmBulbMat, levelDisposables);
    sc.position.set(x, y, z);
    sc.rotation.y = rotY;
    roomContent.add(sc);
  };
  const placeWindow = (x: number, y: number, z: number, rotY: number, w = 1.5, h = 1.25) => {
    const { group: wg, glassMesh } = makeWindowAssembly(
      w,
      h,
      frameMat,
      windowDayMat,
      drapeMat,
      styleId,
      levelDisposables
    );
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    roomContent.add(wg);
    windowMeshes.push(glassMesh);
  };
  const placeBookcase = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    w = 1.7,
    h = 1.9,
    d = 0.36
  ) => {
    const bc = makeStockedBookcase(w, h, d, stairTimberMat, materials.brassAccent, styleId, levelDisposables);
    bc.position.set(x, y, z);
    bc.rotation.y = rotY;
    roomContent.add(bc);
    pushSafeObs(x, z, Math.min(0.65, Math.max(w, d) * 0.28), y - 0.1, y + 1.8);
  };
  const placePlant = (x: number, y: number, z: number, scale = 1.0) => {
    const pl = makePottedPlant(
      plantVariant,
      potMat,
      soilMat,
      leafMat,
      isTianShan ? safariAcaciaMat : materials.pineBark,
      scale,
      levelDisposables
    );
    pl.position.set(x, y, z);
    roomContent.add(pl);
    pushSafeObs(x, z, 0.28 * scale, y - 0.1, y + 1.5);
  };
  const placeFloorLamp = (x: number, y: number, z: number) => {
    const fl = makeFloorLamp(stairRailMetalMat, shadeMat, warmBulbMat, levelDisposables);
    fl.position.set(x, y, z);
    roomContent.add(fl);
  };
  const placeFirewood = (x: number, z: number, rotY: number) => {
    const fw = makeFirewoodAndToolsRack(
      materials.pineBark,
      palePineMat,
      castIronMat,
      materials.brassAccent,
      levelDisposables
    );
    fw.position.set(x, 0, z);
    fw.rotation.y = rotY;
    roomContent.add(fw);
    pushSafeObs(x, z, 0.42);
  };
  const placeCoatRack = (x: number, z: number) => {
    const cr = makeCoatAndGearRack(
      stairTimberMat,
      materials.leatherMat,
      isTianShan ? safariKhakiCanvasMat : materials.canvasTent,
      materials.brassAccent,
      levelDisposables
    );
    cr.position.set(x, 0, z);
    roomContent.add(cr);
    pushSafeObs(x, z, 0.34);
  };
  const placeCrates = (x: number, z: number, rotY: number) => {
    const cl = makeCrateBarrelCluster(
      stairTimberMat,
      castIronMat,
      isTianShan ? safariKhakiCanvasMat : materials.canvasTent,
      levelDisposables
    );
    cl.position.set(x, 0, z);
    cl.rotation.y = rotY;
    roomContent.add(cl);
    pushSafeObs(x, z, 0.5);
  };
  const placeFiresideLounge = (
    cx: number,
    cz: number,
    facingRotY: number,
    useSofa = true,
    y = 0
  ) => {
    const lg = new THREE.Group();
    lg.position.set(cx, y, cz);
    lg.rotation.y = facingRotY;

    const coffee = makeCoffeeTable(
      useSofa ? 1.2 : 0.85,
      useSofa ? 0.62 : 0.52,
      isThunderhead ? yukonSlateMat : stairTimberMat,
      stairTimberMat,
      materials.brassAccent,
      ceramicMat,
      warmBulbMat,
      levelDisposables
    );
    coffee.position.set(0, 0, 0.15);
    lg.add(coffee);

    if (useSofa) {
      const sofa = makeSofa(1.9, stairTimberMat, leatherMat, pillowMatA, pillowMatB, levelDisposables);
      sofa.position.set(0, 0, -0.82);
      lg.add(sofa);
      const ch = makeArmchair(styleId, stairTimberMat, leatherMat, pillowMatB, levelDisposables);
      ch.position.set(-1.32, 0, 0.12);
      ch.rotation.y = Math.PI * 0.42;
      lg.add(ch);
    } else {
      const ch1 = makeArmchair(styleId, stairTimberMat, leatherMat, pillowMatA, levelDisposables);
      ch1.position.set(-0.78, 0, -0.45);
      ch1.rotation.y = 0.38;
      const ch2 = makeArmchair(styleId, stairTimberMat, leatherMat, pillowMatB, levelDisposables);
      ch2.position.set(0.78, 0, -0.45);
      ch2.rotation.y = -0.38;
      lg.add(ch1, ch2);
    }
    roomContent.add(lg);
    pushSafeObs(cx, cz, useSofa ? 0.92 : 0.72, y - 0.1, y + 1.4);
  };

  // Helper: Styled Interior Door (proper frame + panels + brass knob + flanking coat rack/sconce)
  const addStyledDoor = (doorZ: number, doorW: number, doorH: number) => {
    const doorMat = isThunderhead
      ? darkWalnutMat
      : isTianShan
        ? safariAcaciaMat
        : isYukon
          ? yukonSlateMat
          : materials.cedarWood;
    const doorGeo = new THREE.BoxGeometry(doorW, doorH, 0.12);
    const doorMesh = new THREE.Mesh(doorGeo, doorMat);
    doorMesh.position.set(0, doorH * 0.5, doorZ);
    const frameHGeo = new THREE.BoxGeometry(doorW + 0.32, 0.14, 0.18);
    const frameVGeo = new THREE.BoxGeometry(0.14, doorH + 0.1, 0.18);
    const fTop = new THREE.Mesh(frameHGeo, frameMat);
    fTop.position.set(0, doorH + 0.05, doorZ - 0.02);
    const fL = new THREE.Mesh(frameVGeo, frameMat);
    fL.position.set(-doorW * 0.5 - 0.07, doorH * 0.5, doorZ - 0.02);
    const fR = new THREE.Mesh(frameVGeo, frameMat);
    fR.position.set(doorW * 0.5 + 0.07, doorH * 0.5, doorZ - 0.02);
    const panelGeo = new THREE.BoxGeometry(doorW * 0.36, doorH * 0.34, 0.04);
    for (const px of [-doorW * 0.22, doorW * 0.22]) {
      for (const py of [doorH * 0.3, doorH * 0.72]) {
        const pn = new THREE.Mesh(panelGeo, frameMat);
        pn.position.set(px, py, doorZ - 0.06);
        roomContent.add(pn);
      }
    }
    const handleGeo = new THREE.TorusGeometry(0.068, 0.018, 8, 12);
    const handle = new THREE.Mesh(handleGeo, materials.brassAccent);
    handle.position.set(doorW * 0.36, 1.12, doorZ - 0.1);
    roomContent.add(doorMesh, fTop, fL, fR, handle);
    levelDisposables.push(doorGeo, frameHGeo, frameVGeo, panelGeo, handleGeo);

    // Reserve clean front entry clearance!
    clearZones.push({ minX: -1.4, maxX: 1.4, minZ: doorZ - 2.3, maxZ: doorZ + 0.2, maxY: 2.5 });
  };

  // Helper: Styled Mezzanine + Unobstructed Staircase (4 DISTINCT ARCHITECTURAL STYLES!)
  const buildStyledMezzanine = (isLv4: boolean, mirrorStair: boolean) => {
    const mezY = isLv4 ? 2.65 : 2.5;
    const mezD = isLv4 ? 2.65 : 2.75;
    const northZ0 = -hd + 0.22;
    const northZ1 = northZ0 + mezD;

    // Stair geometry: strictly flush to stair wall, generous width, gentle slope
    const stairW = 1.32;
    const stairX0 = mirrorStair ? hw - 0.28 - stairW : -hw + 0.28;
    const stairX1 = mirrorStair ? hw - 0.28 : -hw + 0.28 + stairW;
    const stairMidX = (stairX0 + stairX1) * 0.5;
    const stairInnerX = mirrorStair ? stairX0 : stairX1;
    const stairZ0 = isLv4 ? 2.15 : 1.55; // south ground entry step
    const stairZ1 = northZ1; // north mezzanine top edge

    // Register HARD clear zones for stair run + bottom landing + top landing!
    clearZones.push({
      minX: stairX0 - 0.35,
      maxX: stairX1 + 0.35,
      minZ: stairZ1 - 1.6, // generous top landing on mezzanine
      maxZ: stairZ0 + 1.95, // generous bottom landing on ground floor
    });

    // 1. North Gallery Floor Slab + Ceiling Joists + Fascia
    const nFloorGeo = makeBeveledSlab(width - 0.44, 0.16, mezD, 0.02);
    const nFloor = new THREE.Mesh(nFloorGeo, stairTimberMat);
    nFloor.position.set(0, mezY - 0.08, (northZ0 + northZ1) * 0.5);
    nFloor.receiveShadow = true;
    roomContent.add(nFloor);
    levelDisposables.push(nFloorGeo);

    const joistGeo = makeBeveledSlab(width - 0.55, 0.1, 0.12, 0.012);
    levelDisposables.push(joistGeo);
    for (let jz = northZ0 + 0.55; jz <= northZ1 - 0.25; jz += 0.72) {
      const jm = new THREE.Mesh(joistGeo, isThunderhead ? castIronMat : stairTimberMat);
      jm.position.set(0, mezY - 0.19, jz);
      roomContent.add(jm);
    }

    const fasciaGeo = makeBeveledSlab(width - 0.42, 0.22, 0.16, 0.02);
    const fascia = new THREE.Mesh(fasciaGeo, stairTimberMat);
    fascia.position.set(0, mezY - 0.06, northZ1);
    roomContent.add(fascia);
    levelDisposables.push(fasciaGeo);

    activeMezzanines.push({
      minX: -hw + 0.22,
      maxX: hw - 0.22,
      minZ: northZ0,
      maxZ: northZ1,
      floorY: mezY,
    });

    // 2. Lv 4 Side Overlook Balcony ONLY on the OPPOSITE side from the stairs (ZERO headroom clipping!)
    const wingW = 2.05;
    const wingZEnd = hd - 2.3;
    const wingLen = wingZEnd - northZ1;
    if (isLv4 && wingLen > 1.2) {
      const wingCenterX = mirrorStair ? -hw + 0.22 + wingW * 0.5 : hw - 0.22 - wingW * 0.5;
      const wingInnerX = mirrorStair ? -hw + 0.22 + wingW : hw - 0.22 - wingW;

      const wFloorGeo = makeBeveledSlab(wingW, 0.16, wingLen, 0.02);
      const wFloor = new THREE.Mesh(wFloorGeo, stairTimberMat);
      wFloor.position.set(wingCenterX, mezY - 0.08, (northZ1 + wingZEnd) * 0.5);
      wFloor.receiveShadow = true;
      roomContent.add(wFloor);
      levelDisposables.push(wFloorGeo);

      activeMezzanines.push({
        minX: mirrorStair ? -hw + 0.22 : hw - 0.22 - wingW,
        maxX: mirrorStair ? -hw + 0.22 + wingW : hw - 0.22,
        minZ: northZ1,
        maxZ: wingZEnd,
        floorY: mezY,
      });

      // Balcony railing along atrium edge
      const railGeo = makeBeveledSlab(0.09, 0.08, wingLen, 0.012);
      const topR = new THREE.Mesh(railGeo, isThunderhead || isYukon ? stairTimberMat : stairTimberMat);
      topR.position.set(wingInnerX, mezY + 0.92, (northZ1 + wingZEnd) * 0.5);
      const endRGeo = makeBeveledSlab(wingW, 0.08, 0.09, 0.012);
      const endR = new THREE.Mesh(endRGeo, stairTimberMat);
      endR.position.set(wingCenterX, mezY + 0.92, wingZEnd);
      roomContent.add(topR, endR);
      levelDisposables.push(railGeo, endRGeo);

      if (isThunderhead || isYukon) {
        // Sleek horizontal steel bars
        const barGeo = new THREE.BoxGeometry(0.03, 0.03, wingLen - 0.08);
        for (const hy of [0.24, 0.46, 0.68]) {
          const b = new THREE.Mesh(barGeo, castIronMat);
          b.position.set(wingInnerX, mezY + hy, (northZ1 + wingZEnd) * 0.5);
          roomContent.add(b);
        }
        levelDisposables.push(barGeo);
      } else {
        // Vertical turned balusters (Timberline) / teak lattice rods (Safari)
        const balGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.78, 6);
        for (let bz = northZ1 + 0.22; bz <= wingZEnd - 0.18; bz += 0.3) {
          const bm = new THREE.Mesh(balGeo, isTianShan ? safariBambooMat : stairTimberMat);
          bm.position.set(wingInnerX, mezY + 0.48, bz);
          roomContent.add(bm);
        }
        levelDisposables.push(balGeo);
      }

      // Balcony collision rail (upper level only)
      for (let oz = northZ1; oz <= wingZEnd; oz += 0.6) {
        obstacles.push({ x: wingInnerX, z: oz, radius: 0.3, minY: mezY - 0.5, maxY: mezY + 1.8 });
      }
      for (
        let ox = mirrorStair ? -hw + 0.3 : wingInnerX;
        ox <= (mirrorStair ? wingInnerX : hw - 0.3);
        ox += 0.6
      ) {
        obstacles.push({ x: ox, z: wingZEnd, radius: 0.3, minY: mezY - 0.5, maxY: mezY + 1.8 });
      }

      // Support column at south tip of side balcony (clear of stairs & doorway!)
      const colBaseGeo = makeBeveledSlab(0.42, 0.52, 0.42, 0.02);
      const colGeo = new THREE.CylinderGeometry(0.11, 0.125, mezY - 0.52, 8);
      const cb = new THREE.Mesh(colBaseGeo, isTianShan ? safariKopjeMat : materials.stoneHearth);
      cb.position.set(wingInnerX, 0.26, wingZEnd);
      const cc = new THREE.Mesh(colGeo, isThunderhead || isYukon ? castIronMat : stairTimberMat);
      cc.position.set(wingInnerX, 0.52 + (mezY - 0.52) * 0.5, wingZEnd);
      roomContent.add(cb, cc);
      levelDisposables.push(colBaseGeo, colGeo);
      obstacles.push({ x: wingInnerX, z: wingZEnd, radius: 0.32, maxY: mezY - 0.3 });

      // Balcony decor: cozy reading nook!
      const nookX = mirrorStair ? -hw + 1.15 : hw - 1.15;
      const nookCh = makeArmchair(styleId, stairTimberMat, leatherMat, pillowMatA, levelDisposables);
      nookCh.position.set(nookX, mezY, 0.55);
      nookCh.rotation.y = mirrorStair ? Math.PI * 0.45 : -Math.PI * 0.45;
      roomContent.add(nookCh);
      placeFloorLamp(nookX, mezY, -0.25);
      placePlant(nookX, mezY, wingZEnd - 0.55, 0.88);
      obstacles.push({ x: nookX, z: 0.55, radius: 0.42, minY: mezY - 0.2, maxY: mezY + 1.6 });
    }

    // 3. Support Pillars under North Mezzanine Edge (NEVER overlapping stair opening!)
    const pillarBaseGeo = makeBeveledSlab(0.42, 0.5, 0.42, 0.02);
    const pillarGeo = new THREE.CylinderGeometry(0.11, 0.125, mezY - 0.5, 8);
    levelDisposables.push(pillarBaseGeo, pillarGeo);
    const pillarXs = mirrorStair ? [-hw + 2.8, 0.0] : [0.0, hw - 2.8];
    for (const px of pillarXs) {
      if (isLv4 && Math.abs(px - 0) < 0.1) continue; // Keep Lv 4 center grand sightline open!
      const pb = new THREE.Mesh(pillarBaseGeo, isTianShan ? safariKopjeMat : materials.stoneHearth);
      pb.position.set(px, 0.25, northZ1);
      const pc = new THREE.Mesh(pillarGeo, isThunderhead || isYukon ? castIronMat : stairTimberMat);
      pc.position.set(px, 0.5 + (mezY - 0.5) * 0.5, northZ1);
      roomContent.add(pb, pc);
      pushSafeObs(px, northZ1, 0.32, undefined, mezY - 0.3);
    }

    // 4. North Mezzanine Balustrade (STOPPING CLEANLY AT STAIR OPENING!)
    const railXStart = mirrorStair ? (isLv4 ? -hw + 0.22 + wingW : -hw + 0.3) : stairInnerX + 0.04;
    const railXEnd = mirrorStair ? stairInnerX - 0.04 : isLv4 ? hw - 0.22 - wingW : hw - 0.3;
    const railLen = Math.max(0.5, railXEnd - railXStart);
    const railMidX = (railXStart + railXEnd) * 0.5;

    const topRailGeo = makeBeveledSlab(railLen, 0.085, 0.1, 0.015);
    const topRail = new THREE.Mesh(topRailGeo, stairTimberMat);
    topRail.position.set(railMidX, mezY + 0.92, northZ1);
    const botRailGeo = makeBeveledSlab(railLen, 0.06, 0.08, 0.01);
    const botRail = new THREE.Mesh(botRailGeo, stairTimberMat);
    botRail.position.set(railMidX, mezY + 0.1, northZ1);
    roomContent.add(topRail, botRail);
    levelDisposables.push(topRailGeo, botRailGeo);

    if (isThunderhead || isYukon) {
      const hBarGeo = new THREE.BoxGeometry(railLen - 0.08, 0.028, 0.028);
      for (const hy of [0.26, 0.48, 0.7]) {
        const hb = new THREE.Mesh(hBarGeo, castIronMat);
        hb.position.set(railMidX, mezY + hy, northZ1);
        roomContent.add(hb);
      }
      levelDisposables.push(hBarGeo);
    } else {
      const balGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.76, 6);
      for (let bx = railXStart + 0.2; bx <= railXEnd - 0.2; bx += 0.3) {
        const bm = new THREE.Mesh(balGeo, isTianShan ? safariBambooMat : stairTimberMat);
        bm.position.set(bx, mezY + 0.5, northZ1);
        roomContent.add(bm);
      }
      levelDisposables.push(balGeo);
    }

    // Flanking Newel Posts at Stair Head with brass finial caps
    const newelX = mirrorStair ? railXEnd : railXStart;
    const newelGeo = makeBeveledSlab(0.15, 1.06, 0.15, 0.02);
    const newel = new THREE.Mesh(newelGeo, stairTimberMat);
    newel.position.set(newelX, mezY + 0.53, northZ1);
    const finialGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const finial = new THREE.Mesh(finialGeo, stairRailMetalMat);
    finial.position.set(newelX, mezY + 1.1, northZ1);
    roomContent.add(newel, finial);
    levelDisposables.push(newelGeo, finialGeo);

    // North balcony rail collision (ONLY active when player is upstairs!)
    for (let ox = railXStart + 0.18; ox <= railXEnd - 0.18; ox += 0.62) {
      obstacles.push({ x: ox, z: northZ1, radius: 0.3, minY: mezY - 0.5, maxY: mezY + 1.8 });
    }

    // 5. Realistic Solid Staircase with Stringer, Vertical Spindles & Angled Handrail
    const numSteps = isLv4 ? 15 : 13;
    const runLen = Math.abs(stairZ1 - stairZ0);
    const treadDepth = runLen / numSteps + 0.05;
    const treadGeo = makeBeveledSlab(stairW - 0.04, 0.075, treadDepth, 0.01);
    const riserGeo = new THREE.BoxGeometry(stairW - 0.08, mezY / numSteps + 0.02, 0.035);
    levelDisposables.push(treadGeo, riserGeo);

    for (let s = 0; s < numSteps; s++) {
      const st = (s + 0.5) / numSteps;
      const stepZ = THREE.MathUtils.lerp(stairZ0, stairZ1, st);
      const stepY = THREE.MathUtils.lerp(0.04, mezY - 0.04, st);
      const tr = new THREE.Mesh(treadGeo, stairTimberMat);
      tr.position.set(stairMidX, stepY, stepZ);
      tr.receiveShadow = true;
      roomContent.add(tr);

      // Closed riser for Timberline / Tian Shan (floating open treads on steel spine for Thunderhead / Yukon!)
      if (!isThunderhead && !isYukon) {
        const rs = new THREE.Mesh(riserGeo, frameMat);
        rs.position.set(stairMidX, stepY - mezY / (numSteps * 2), stepZ + treadDepth * 0.42);
        roomContent.add(rs);
      }
    }

    const stringerLen = Math.hypot(runLen, mezY);
    const stringerAng = Math.atan2(mezY, runLen);
    const midZ = (stairZ0 + stairZ1) * 0.5;
    if (isThunderhead || isYukon) {
      // Dramatic central steel mono-spine beam under floating treads
      const spineGeo = makeBeveledSlab(0.16, 0.24, stringerLen, 0.015);
      const spine = new THREE.Mesh(spineGeo, castIronMat);
      spine.position.set(stairMidX, mezY * 0.5 - 0.14, midZ);
      spine.rotation.x = stringerAng;
      roomContent.add(spine);
      levelDisposables.push(spineGeo);
    } else {
      const strGeo = makeBeveledSlab(0.08, 0.22, stringerLen, 0.015);
      const str = new THREE.Mesh(strGeo, stairTimberMat);
      str.position.set(stairInnerX, mezY * 0.5 - 0.02, midZ);
      str.rotation.x = stringerAng;
      roomContent.add(str);
      levelDisposables.push(strGeo);
    }

    // Sloped Handrail + Posts along inner stair edge
    const hRailGeo = makeBeveledSlab(0.075, 0.075, stringerLen + 0.12, 0.01);
    const hRail = new THREE.Mesh(hRailGeo, isThunderhead ? materials.brassAccent : stairTimberMat);
    hRail.position.set(stairInnerX, mezY * 0.5 + 0.88, midZ);
    hRail.rotation.x = stringerAng;
    const postBotGeo = makeBeveledSlab(0.13, 0.98, 0.13, 0.015);
    const postBot = new THREE.Mesh(postBotGeo, stairTimberMat);
    postBot.position.set(stairInnerX, 0.49, stairZ0);
    const postBotCap = new THREE.Mesh(finialGeo, stairRailMetalMat);
    postBotCap.position.set(stairInnerX, 1.02, stairZ0);
    const stairBalGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.84, 6);
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      const bz = THREE.MathUtils.lerp(stairZ0, stairZ1, t);
      const by = THREE.MathUtils.lerp(0, mezY, t);
      const sb = new THREE.Mesh(stairBalGeo, stairRailMetalMat);
      sb.position.set(stairInnerX, by + 0.46, bz);
      roomContent.add(sb);
    }
    roomContent.add(hRail, postBot, postBotCap);
    levelDisposables.push(hRailGeo, postBotGeo, stairBalGeo);

    // Side rail obstacle stops user walking sideways off/under stairs, leaving SOUTH mouth 100% open!
    const sideBarrierX = mirrorStair ? stairInnerX - 0.12 : stairInnerX + 0.12;
    for (let sz = stairZ0 - 0.55; sz >= stairZ1 + 0.35; sz -= 0.65) {
      obstacles.push({ x: sideBarrierX, z: sz, radius: 0.25, maxY: mezY * 0.7 });
    }

    activeStairs.push({
      minX: stairX0,
      maxX: stairX1,
      zStart: stairZ0,
      zEnd: stairZ1,
      yStart: 0,
      yEnd: mezY,
    });

    // 6. Rich Mezzanine Gallery Furnishings (Bookcases, Rugs, Reading Chair, Paintings, Lamp!)
    const mezRugW = Math.min(5.2, width * 0.52);
    const mezRugGeo = new THREE.PlaneGeometry(mezRugW, 1.55);
    mezRugGeo.rotateX(-Math.PI / 2);
    const mezRug = new THREE.Mesh(mezRugGeo, rugMat);
    mezRug.position.set(mirrorStair ? -0.9 : 0.9, mezY + 0.02, northZ0 + mezD * 0.52);
    roomContent.add(mezRug);
    levelDisposables.push(mezRugGeo);

    // Stocked tall bookcase on the non-stair side of the North wall!
    const bcX = mirrorStair ? -hw + 1.55 : hw - 1.55;
    placeBookcase(bcX, mezY, northZ0 + 0.24, 0, 1.85, 1.75, 0.34);

    // Cozy corner plant + reading lamp + framed oil paintings on North upper wall!
    const lampX = mirrorStair ? -hw + 2.75 : hw - 2.75;
    placeFloorLamp(lampX, mezY, northZ0 + 0.62);
    placePlant(mirrorStair ? -hw + 0.55 : hw - 0.55, mezY, northZ0 + 0.65, 0.85);
    placeSconce(mirrorStair ? hw - 2.4 : -hw + 2.4, mezY + 1.55, northZ0 + 0.06, 0);
    placePainting(mirrorStair ? -0.45 : 0.45, mezY + 1.48, northZ0 + 0.06, 0, 1, 1.55, 0.95);
  };

  // =========================================================================
  // RESERVE 1: THUNDERHEAD PEAKS (Modern-Alpine Basalt Stone & Steel Manor)
  // =========================================================================
  const plaqueSlots: MountSlot[] = [];
  const pedestalSlots: MountSlot[] = [];
  let doorPos = new THREE.Vector3(0, 0, hd - 0.55);

  if (isThunderhead) {
    const thWallMat =
      level === 1 ? yukonDomeInnerMat : level <= 3 ? materials.cedarWood : darkWalnutMat;

    if (level === 1) {
      // Storm-Braced Cragside Coastal Outpost Tent (compact & richly outfitted!)
      const skirtH = 0.68;
      const lWallGeo = new THREE.BoxGeometry(0.18, skirtH, depth);
      const lSkirt = new THREE.Mesh(lWallGeo, materials.stoneHearth);
      lSkirt.position.set(-hw + 0.09, skirtH * 0.5, 0);
      const rSkirt = new THREE.Mesh(lWallGeo, materials.stoneHearth);
      rSkirt.position.set(hw - 0.09, skirtH * 0.5, 0);
      const tentGeo = new THREE.BoxGeometry(0.1, wallH - skirtH, depth);
      const lTen = new THREE.Mesh(tentGeo, yukonDomeInnerMat);
      lTen.position.set(-hw + 0.05, skirtH + (wallH - skirtH) * 0.5, 0);
      const rTen = new THREE.Mesh(tentGeo, yukonDomeInnerMat);
      rTen.position.set(hw - 0.05, skirtH + (wallH - skirtH) * 0.5, 0);
      roomContent.add(lSkirt, rSkirt, lTen, rTen);
      levelDisposables.push(lWallGeo, tentGeo);
    } else {
      // Stacked Charcoal Basalt Lower Walls + Smoked Hemlock Upper + Black Steel Corner Posts
      const lowerH = level >= 4 ? 1.45 : 1.05;
      const fbStoneGeo = new THREE.BoxGeometry(width - 0.1, lowerH, 0.26);
      const lrStoneGeo = new THREE.BoxGeometry(0.26, lowerH, depth - 0.1);
      const bs = new THREE.Mesh(fbStoneGeo, materials.stoneHearth);
      bs.position.set(0, lowerH * 0.5, -hd + 0.13);
      const fs = new THREE.Mesh(fbStoneGeo, materials.stoneHearth);
      fs.position.set(0, lowerH * 0.5, hd - 0.13);
      const ls = new THREE.Mesh(lrStoneGeo, materials.stoneHearth);
      ls.position.set(-hw + 0.13, lowerH * 0.5, 0);
      const rs = new THREE.Mesh(lrStoneGeo, materials.stoneHearth);
      rs.position.set(hw - 0.13, lowerH * 0.5, 0);
      roomContent.add(bs, fs, ls, rs);

      const upH = wallH - lowerH;
      const fbUpGeo = new THREE.BoxGeometry(width - 0.1, upH, 0.22);
      const lrUpGeo = new THREE.BoxGeometry(0.22, upH, depth - 0.1);
      const bu = new THREE.Mesh(fbUpGeo, thWallMat);
      bu.position.set(0, lowerH + upH * 0.5, -hd + 0.11);
      const fu = new THREE.Mesh(fbUpGeo, thWallMat);
      fu.position.set(0, lowerH + upH * 0.5, hd - 0.11);
      const lu = new THREE.Mesh(lrUpGeo, thWallMat);
      lu.position.set(-hw + 0.11, lowerH + upH * 0.5, 0);
      const ru = new THREE.Mesh(lrUpGeo, thWallMat);
      ru.position.set(hw - 0.11, lowerH + upH * 0.5, 0);
      roomContent.add(bu, fu, lu, ru);
      levelDisposables.push(fbStoneGeo, lrStoneGeo, fbUpGeo, lrUpGeo);

      // Steel wainscoting cap rail
      for (const [p0, p1] of [
        [new THREE.Vector3(-hw + 0.2, lowerH, -hd + 0.25), new THREE.Vector3(hw - 0.2, lowerH, -hd + 0.25)],
        [new THREE.Vector3(-hw + 0.25, lowerH, -hd + 0.2), new THREE.Vector3(-hw + 0.25, lowerH, hd - 0.2)],
        [new THREE.Vector3(hw - 0.25, lowerH, -hd + 0.2), new THREE.Vector3(hw - 0.25, lowerH, hd - 0.2)],
      ] as Array<[THREE.Vector3, THREE.Vector3]>) {
        addBeam(p0, p1, 0.045, castIronMat);
      }
      // Corner forged steel columns + ceiling trusses
      for (const cx of [-hw + 0.24, hw - 0.24]) {
        for (const cz of [-hd + 0.24, hd - 0.24]) {
          addBeam(new THREE.Vector3(cx, 0, cz), new THREE.Vector3(cx, wallH, cz), 0.09, castIronMat);
        }
      }
      if (level >= 3) {
        for (const tz of [-hd * 0.35, hd * 0.3]) {
          addBeam(new THREE.Vector3(-hw + 0.2, wallH - 0.12, tz), new THREE.Vector3(hw - 0.2, wallH - 0.12, tz), 0.11, castIronMat);
          addBeam(new THREE.Vector3(0, wallH - 0.12, tz), new THREE.Vector3(0, peakH - 0.2, tz), 0.085, darkWalnutMat);
        }
      }
    }

    // Pitched slate ceiling + gables
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-hw - 0.2, wallH - 0.05);
    roofShape.lineTo(0, peakH);
    roofShape.lineTo(hw + 0.2, wallH - 0.05);
    roofShape.lineTo(hw + 0.2, wallH + 0.22);
    roofShape.lineTo(0, peakH + 0.26);
    roofShape.lineTo(-hw - 0.2, wallH + 0.22);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: depth + 0.4, bevelEnabled: false });
    roofGeo.translate(0, 0, -hd - 0.2);
    roomContent.add(new THREE.Mesh(roofGeo, yukonSlateMat));

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-hw, wallH - 0.08);
    gableShape.lineTo(0, peakH);
    gableShape.lineTo(hw, wallH - 0.08);
    gableShape.closePath();
    const gableGeo = new THREE.ShapeGeometry(gableShape);
    const bg = new THREE.Mesh(gableGeo, thWallMat);
    bg.position.set(0, 0, -hd + 0.04);
    const fg = new THREE.Mesh(gableGeo, thWallMat);
    fg.position.set(0, 0, hd - 0.04);
    fg.rotation.y = Math.PI;
    roomContent.add(bg, fg);
    levelDisposables.push(roofGeo, gableGeo);

    addStyledDoor(hd - 0.22, level >= 3 ? 2.0 : 1.7, level >= 3 ? 2.5 : 2.25);

    // Tall bronze-framed alpine windows
    if (level >= 2) {
      for (const wz of level >= 3 ? [-hd * 0.35, hd * 0.38] : [0.3]) {
        placeWindow(-hw + 0.24, level >= 3 ? 2.15 : 1.6, wz, Math.PI * 0.5, level >= 3 ? 1.55 : 1.25, level >= 3 ? 1.85 : 1.1);
        if (!(level === 3 && wz < 0)) {
          placeWindow(hw - 0.24, level >= 3 ? 2.15 : 1.6, wz, -Math.PI * 0.5, level >= 3 ? 1.55 : 1.25, level >= 3 ? 1.85 : 1.1);
        }
      }
    }

    if (level === 1) {
      const rugGeo = new THREE.PlaneGeometry(2.5, 3.2);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, 0.25);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      addPotbellyStove(-hw + 1.15, hd - 1.45);
      addBed(hw - 1.35, -hd + 1.65, 0, 1);
      addChest(-hw + 1.25, -hd + 1.25, 0.28, 1);
      addDesk(hw - 1.25, hd * 0.28, -Math.PI * 0.5);
      addGunRack(-hw + 1.05, 0.15, Math.PI * 0.5, 2);
      placeCoatRack(1.35, hd - 0.72);
      placePainting(0, 1.52, -hd + 0.14, 0, 0, 1.2, 0.8);
      lanternLight.position.set(0, peakH - 0.45, 0.2);
      plaqueSlots.push({ x: -0.9, y: 1.68, z: -hd + 0.34, rotY: 0.1, standPost: true });
      pedestalSlots.push({ x: 0.2, y: 0, z: -hd + 1.8, rotY: -0.15 });
    } else if (level === 2) {
      const rugGeo = new THREE.CircleGeometry(1.95, 24);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, -0.1);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      addFireplace(-hw + 1.05, -hd + 1.05, 0.78, 0.92, wallH + 0.55, 2);
      placeFirewood(-hw + 0.65, -0.75, Math.PI * 0.5);
      addBed(hw - 1.5, -hd + 1.75, -Math.PI * 0.5, 2);
      addChest(-0.2, -hd + 0.95, 0, 2);
      addReloadingBench(-hw + 1.05, 0.65, Math.PI * 0.5);
      addDesk(-hw + 1.05, hd - 1.35, Math.PI * 0.5);
      addGunRack(hw - 1.05, hd - 1.45, -Math.PI * 0.45, 2);
      placeCoatRack(1.45, hd - 0.72);
      placePlant(hw - 0.72, 0, 0.15, 0.8);
      placePainting(0, 1.7, -hd + 0.26, 0, 1, 1.35, 0.85);
      placeSconce(hw - 0.26, 1.75, -0.35, -Math.PI * 0.5);
      lanternLight.position.set(0, wallH - 0.4, 0.2);
      plaqueSlots.push(
        { x: -1.65, y: 1.98, z: -hd + 0.26, rotY: 0 },
        { x: 1.65, y: 1.98, z: -hd + 0.26, rotY: 0 },
        { x: hw - 0.28, y: 1.98, z: 0.15, rotY: -Math.PI * 0.5 },
        { x: -1.85, y: 1.95, z: hd - 0.28, rotY: Math.PI }
      );
      pedestalSlots.push(
        { x: -1.25, y: 0, z: -0.95, rotY: 0.28 },
        { x: 1.65, y: 0, z: 0.15, rotY: -0.3 },
        { x: 0.0, y: 0, z: 1.55, rotY: Math.PI }
      );
    } else if (level === 3) {
      // THUNDERHEAD LV 3: Compact Modern-Alpine Two-Story Hall (East Hearth, West Unobstructed Stairs!)
      buildStyledMezzanine(false, false);
      addFireplace(hw - 0.26, 0.15, -Math.PI * 0.5, 1.12, wallH + 0.85, 3);
      placeFirewood(hw - 0.75, -1.65, -Math.PI * 0.5);
      addChandelier(0.35, wallH - 0.55, 0.35, 1.1, true);

      const mainRugGeo = new THREE.PlaneGeometry(4.4, 3.6);
      mainRugGeo.rotateX(-Math.PI / 2);
      const mainRug = new THREE.Mesh(mainRugGeo, rugMat);
      mainRug.position.set(1.45, 0.02, 0.2);
      roomContent.add(mainRug);
      levelDisposables.push(mainRugGeo);

      // Emerald Chesterfield sofa + coffee table facing the roaring East fireplace!
      placeFiresideLounge(2.65, 0.2, -Math.PI * 0.5, true, 0);
      placeSconce(hw - 0.26, 2.05, -1.0, -Math.PI * 0.5);
      placeSconce(hw - 0.26, 2.05, 1.3, -Math.PI * 0.5);
      placePainting(hw - 0.28, 2.75, 0.15, -Math.PI * 0.5, 0, 1.55, 0.95);

      // Sleeping alcove neatly under North mezzanine (right half, zero stair clash!)
      addBed(hw - 1.85, -hd + 1.55, -Math.PI * 0.5, 3);
      addChest(1.35, -hd + 1.1, 0, 3);
      // Ground stations cleanly spaced away from stair mouth (stair mouth is at x=-5.4..-4.1, z=1.55..3.5)
      addReloadingBench(hw - 1.05, hd - 2.75, -Math.PI * 0.5);
      addDesk(-1.5, -hd + 1.15, 0);
      addWildlifeTrackerTable(0.2, 2.55, 0);
      addGunRack(hw - 1.05, hd - 0.95, -Math.PI * 0.42, 3);
      placeCoatRack(-1.75, hd - 0.72);
      placePlant(1.85, 0, hd - 0.78, 0.95);
      placeBookcase(-hw + 1.2, 0, hd - 0.32, Math.PI, 1.55, 1.75, 0.34);
      lanternLight.position.set(0.35, wallH - 0.35, 0.5);

      plaqueSlots.push(
        { x: -3.2, y: 4.05, z: -hd + 0.26, rotY: 0 },
        { x: -1.3, y: 4.05, z: -hd + 0.26, rotY: 0 },
        { x: 1.3, y: 4.05, z: -hd + 0.26, rotY: 0 },
        { x: 3.2, y: 4.05, z: -hd + 0.26, rotY: 0 },
        { x: -2.4, y: 2.05, z: hd - 0.28, rotY: Math.PI },
        { x: 2.4, y: 2.05, z: hd - 0.28, rotY: Math.PI },
        { x: hw - 0.28, y: 2.05, z: 2.65, rotY: -Math.PI * 0.5 },
        { x: -hw + 0.28, y: 2.05, z: 3.45, rotY: Math.PI * 0.5 }
      );
      pedestalSlots.push(
        { x: -1.5, y: 2.5, z: -hd + 1.85, rotY: 0.25 },
        { x: 2.2, y: 2.5, z: -hd + 1.85, rotY: -0.25 },
        { x: -1.45, y: 0, z: -1.1, rotY: 0.3 },
        { x: 2.15, y: 0, z: -2.15, rotY: -0.28 },
        { x: 2.8, y: 0, z: 3.55, rotY: -Math.PI + 0.35 }
      );
    } else if (level === 4) {
      // THUNDERHEAD LV 4: Compact Modern-Alpine Manor (North Mezzanine + East Balcony + Open West Stairs!)
      buildStyledMezzanine(true, false);
      addFireplace(0, -hd + 0.32, 0, 1.32, wallH + 1.0, 4);
      placeFirewood(-1.95, -hd + 0.85, 0);
      addChandelier(0, wallH - 0.5, -0.45, 1.25, true);
      addChandelier(0, wallH - 0.5, 2.55, 1.05, true);

      const runnerGeo = new THREE.PlaneGeometry(3.2, depth - 3.0);
      runnerGeo.rotateX(-Math.PI / 2);
      const runner = new THREE.Mesh(runnerGeo, rugMat);
      runner.position.set(0, 0.02, 0.3);
      roomContent.add(runner);
      levelDisposables.push(runnerGeo);

      placeFiresideLounge(0, -0.65, 0, true, 0);
      placePainting(-2.8, 2.1, -hd + 0.28, 0, 0, 1.45, 0.9);
      placePainting(2.8, 2.1, -hd + 0.28, 0, 1, 1.45, 0.9);
      placeSconce(-1.35, 2.05, -hd + 0.28, 0);
      placeSconce(1.35, 2.05, -hd + 0.28, 0);
      placeTapestry(hw - 0.28, 2.15, -0.8, -Math.PI * 0.5);

      // Suite tucked cleanly on East wall under balcony, clear of stairs!
      addBed(hw - 1.95, -hd + 1.75, -Math.PI * 0.5, 4);
      addChest(hw - 1.45, -hd + 4.45, -Math.PI * 0.5, 4);
      addEstateLedgerStand(-2.1, 2.9, Math.PI * 0.45);
      addReloadingBench(hw - 1.15, 1.35, -Math.PI * 0.5);
      addDesk(hw - 1.2, 3.15, -Math.PI * 0.5);
      addWildlifeTrackerTable(0.2, 2.55, 0);
      addGunRack(hw - 1.15, hd - 1.2, -Math.PI * 0.38, 3);
      placeCoatRack(-1.95, hd - 0.72);
      placePlant(2.15, 0, hd - 0.78, 1.0);
      placeBookcase(-hw + 1.2, 0, hd - 0.32, Math.PI, 1.65, 1.9, 0.34);
      lanternLight.position.set(0, wallH - 0.35, 1.5);

      plaqueSlots.push(
        { x: -4.2, y: 4.15, z: -hd + 0.26, rotY: 0 },
        { x: -2.0, y: 4.15, z: -hd + 0.26, rotY: 0 },
        { x: 2.0, y: 4.15, z: -hd + 0.26, rotY: 0 },
        { x: 4.2, y: 4.15, z: -hd + 0.26, rotY: 0 },
        { x: hw - 0.28, y: 3.95, z: -1.6, rotY: -Math.PI * 0.5 },
        { x: hw - 0.28, y: 3.95, z: 0.6, rotY: -Math.PI * 0.5 },
        { x: -3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
        { x: 3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
        { x: -hw + 0.28, y: 2.05, z: 3.55, rotY: Math.PI * 0.5 },
        { x: hw - 0.28, y: 2.05, z: 3.55, rotY: -Math.PI * 0.5 },
        { x: -2.2, y: 2.05, z: -hd + 0.28, rotY: 0 },
        { x: 2.2, y: 2.05, z: -hd + 0.28, rotY: 0 }
      );
      pedestalSlots.push(
        { x: -2.4, y: 2.65, z: -hd + 1.8, rotY: 0.25 },
        { x: 2.4, y: 2.65, z: -hd + 1.8, rotY: -0.25 },
        { x: hw - 1.3, y: 2.65, z: -1.6, rotY: -Math.PI * 0.45 },
        { x: hw - 1.3, y: 2.65, z: 2.1, rotY: -Math.PI * 0.55 },
        { x: -2.35, y: 0, z: -1.6, rotY: 0.3 },
        { x: 2.35, y: 0, z: -1.6, rotY: -0.3 },
        { x: -2.6, y: 0, z: 4.15, rotY: Math.PI - 0.25 },
        { x: 2.6, y: 0, z: 4.15, rotY: -Math.PI + 0.25 }
      );
    } else {
      // THUNDERHEAD LEVELS 5..7: Tight, Richly Furnished Multi-Room Stone-Arch Trophy Palace
      const eastWingX = level === 5 ? 2.6 : 3.6;
      const addPartitionWall = (px: number) => {
        const wallHLocal = wallH - 0.2;
        const doorGapHalf = 1.6;
        const zStart = -hd + 0.2;
        const zEnd = hd - 0.2;
        const northLen = Math.max(0.4, -doorGapHalf - zStart);
        const southLen = Math.max(0.4, zEnd - doorGapHalf);
        const segNGeo = new THREE.BoxGeometry(0.28, wallHLocal, northLen);
        const segN = new THREE.Mesh(segNGeo, materials.stoneHearth);
        segN.position.set(px, wallHLocal * 0.5, zStart + northLen * 0.5);
        const segSGeo = new THREE.BoxGeometry(0.28, wallHLocal, southLen);
        const segS = new THREE.Mesh(segSGeo, materials.stoneHearth);
        segS.position.set(px, wallHLocal * 0.5, doorGapHalf + southLen * 0.5);
        const headerGeo = new THREE.BoxGeometry(0.32, Math.max(0.5, wallHLocal - 2.95), doorGapHalf * 2 + 0.2);
        const header = new THREE.Mesh(headerGeo, darkWalnutMat);
        header.position.set(px, 2.95 + Math.max(0.5, wallHLocal - 2.95) * 0.5, 0);
        roomContent.add(segN, segS, header);
        levelDisposables.push(segNGeo, segSGeo, headerGeo);
        for (let z = zStart + 0.45; z <= -doorGapHalf - 0.35; z += 0.8) obstacles.push({ x: px, z, radius: 0.4 });
        for (let z = doorGapHalf + 0.35; z <= zEnd - 0.45; z += 0.8) obstacles.push({ x: px, z, radius: 0.4 });
      };

      addPartitionWall(eastWingX);
      if (level >= 6) addPartitionWall(-3.6);
      if (level >= 7) {
        const obsGlassGeo = new THREE.CircleGeometry(3.2, 12);
        obsGlassGeo.rotateX(Math.PI * 0.5);
        const obsGlass = new THREE.Mesh(obsGlassGeo, windowDayMat);
        obsGlass.position.set(0, peakH - 0.42, -1.6);
        roomContent.add(obsGlass);
        windowMeshes.push(obsGlass);
        levelDisposables.push(obsGlassGeo);
      }

      addFireplace(0, -hd + 0.32, 0, 1.5, wallH + 1.1, 4);
      placeFirewood(-2.35, -hd + 0.85, 0);
      addChandelier(0, wallH - 0.55, -1.4, 1.3, true);
      addChandelier(0, wallH - 0.55, 2.2, 1.15, true);
      addChandelier((eastWingX + hw) * 0.5, wallH - 0.65, 0, 1.15, true);
      if (level >= 6) addChandelier((-eastWingX - hw) * 0.5, wallH - 0.65, 0, 1.15, true);

      const runnerGeo = new THREE.PlaneGeometry(3.8, depth - 2.8);
      runnerGeo.rotateX(-Math.PI / 2);
      const runner = new THREE.Mesh(runnerGeo, rugMat);
      runner.position.set(0, 0.02, 0.25);
      const wingCarpetGeo = new THREE.PlaneGeometry(4.4, depth - 3.2);
      wingCarpetGeo.rotateX(-Math.PI / 2);
      const eastCarpet = new THREE.Mesh(wingCarpetGeo, rugMat);
      eastCarpet.position.set((eastWingX + hw) * 0.5, 0.02, 0);
      roomContent.add(runner, eastCarpet);
      levelDisposables.push(runnerGeo, wingCarpetGeo);
      if (level >= 6) {
        const westCarpet = new THREE.Mesh(wingCarpetGeo, rugMat);
        westCarpet.position.set((-eastWingX - hw) * 0.5, 0.02, 0);
        roomContent.add(westCarpet);
      }

      placeFiresideLounge(0, -1.8, 0, true, 0);
      placePainting(-2.0, 2.2, -hd + 0.28, 0, 0, 1.4, 0.9);
      placePainting(2.0, 2.2, -hd + 0.28, 0, 1, 1.4, 0.9);
      placeSconce(-1.45, 2.05, -hd + 0.28, 0);
      placeSconce(1.45, 2.05, -hd + 0.28, 0);
      placeBookcase(hw - 0.28, 0, 0, -Math.PI * 0.5, 2.2, 2.1, 0.36);
      placeCoatRack(-1.9, hd - 0.72);
      placePlant(1.85, 0, hd - 0.78, 1.0);

      if (level === 5) {
        addBed(-hw + 1.85, -hd + 2.1, Math.PI * 0.5, 4);
        addChest(-hw + 1.75, -hd + 4.85, Math.PI * 0.5, 4);
        addDesk(-hw + 1.35, hd - 2.2, Math.PI * 0.5);
        addEstateLedgerStand(-2.1, 3.35, Math.PI * 0.5);
        addReloadingBench(hw - 1.25, -3.45, -Math.PI * 0.5);
        addDiningGroup(-4.1, 1.25, true);
        addWildlifeTrackerTable(0.2, 2.35, 0);
        addGunRack(1.65, 3.15, -Math.PI * 0.5, 3);
      } else {
        addBed(-hw + 1.9, -hd + 2.35, Math.PI * 0.5, 4);
        addChest(-hw + 1.8, 0.2, Math.PI * 0.5, 4);
        addReloadingBench(-hw + 1.3, hd - 2.4, Math.PI * 0.5);
        addGunRack(-4.15, -2.6, -Math.PI * 0.5, 3);
        addGunRack(-4.15, 2.6, -Math.PI * 0.5, 3);
        addDesk(-2.4, hd - 2.1, 0);
        addEstateLedgerStand(-2.4, 1.4, Math.PI * 0.5);
        addDiningGroup(1.85, 3.05, true);
        addWildlifeTrackerTable(0, 0.65, 0);
      }
      lanternLight.position.set(0, wallH - 0.35, 1.5);

      const eastWallX = hw - 0.28;
      const westWallX = -hw + 0.28;
      for (let i = 0; i < 10; i++) {
        plaqueSlots.push({ x: THREE.MathUtils.lerp(-hw + 2.0, hw - 2.0, i / 9), y: 2.2, z: -hd + 0.26, rotY: 0 });
      }
      for (let i = 0; i < 7; i++) {
        const pz = THREE.MathUtils.lerp(-hd + 1.8, hd - 1.8, i / 6);
        plaqueSlots.push({ x: eastWallX, y: 2.18, z: pz, rotY: -Math.PI * 0.5 });
        plaqueSlots.push({ x: eastWingX + 0.2, y: 2.18, z: pz, rotY: Math.PI * 0.5 });
        plaqueSlots.push({ x: westWallX, y: 2.18, z: pz, rotY: Math.PI * 0.5 });
        plaqueSlots.push({ x: -eastWingX - 0.2, y: 2.18, z: pz, rotY: -Math.PI * 0.5 });
      }
      for (const sx of [-2.4, -1.3, 1.3, 2.4]) {
        plaqueSlots.push({ x: sx, y: 2.1, z: hd - 0.28, rotY: Math.PI });
      }
      const eastMidX = (eastWingX + hw) * 0.5;
      for (let r = 0; r < 6; r++) {
        const pz = THREE.MathUtils.lerp(-hd + 2.0, hd - 2.0, r / 5);
        pedestalSlots.push({ x: eastMidX - 1.15, y: 0, z: pz, rotY: 0.25 });
        pedestalSlots.push({ x: eastMidX + 1.15, y: 0, z: pz, rotY: -0.25 });
      }
      const westMidX = (-eastWingX - hw) * 0.5;
      for (let r = 0; r < 5; r++) {
        const pz = THREE.MathUtils.lerp(-hd + 2.2, hd - 2.2, r / 4);
        pedestalSlots.push({ x: westMidX - 1.05, y: 0, z: pz, rotY: 0.28 });
        pedestalSlots.push({ x: westMidX + 1.05, y: 0, z: pz, rotY: -0.28 });
      }
      for (const [cx, cz] of [
        [-1.9, -hd + 2.5],
        [1.9, -hd + 2.5],
        [-1.9, 3.6],
        [1.9, 3.6],
      ]) {
        pedestalSlots.push({ x: cx, y: 0, z: cz, rotY: cx < 0 ? 0.2 : -0.2 });
      }
    }
  } else if (isTianShan) {
    // =========================================================================
    // RESERVE 2: TIAN SHAN / AFRICAN SAFARI (Colonial Teak & Kopje-Stone Villa)
    // =========================================================================
    if (level === 1) {
      const wallLGeo = new THREE.BoxGeometry(0.08, wallH, depth);
      const lCanvas = new THREE.Mesh(wallLGeo, safariKhakiCanvasMat);
      lCanvas.position.set(-hw, wallH * 0.5, 0);
      const rCanvas = new THREE.Mesh(wallLGeo, safariKhakiCanvasMat);
      rCanvas.position.set(hw, wallH * 0.5, 0);
      roomContent.add(lCanvas, rCanvas);
      levelDisposables.push(wallLGeo);

      const roofSlopeShape = new THREE.Shape();
      roofSlopeShape.moveTo(-hw - 0.12, wallH - 0.04);
      roofSlopeShape.lineTo(0, peakH);
      roofSlopeShape.lineTo(hw + 0.12, wallH - 0.04);
      roofSlopeShape.lineTo(hw + 0.12, wallH + 0.14);
      roofSlopeShape.lineTo(0, peakH + 0.18);
      roofSlopeShape.lineTo(-hw - 0.12, wallH + 0.14);
      roofSlopeShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofSlopeShape, { depth: depth + 0.24, bevelEnabled: false });
      roofGeo.translate(0, 0, -hd - 0.12);
      roomContent.add(new THREE.Mesh(roofGeo, safariOliveTrimMat));
      levelDisposables.push(roofGeo);

      const endShape = new THREE.Shape();
      endShape.moveTo(-hw, 0);
      endShape.lineTo(-hw, wallH);
      endShape.lineTo(0, peakH);
      endShape.lineTo(hw, wallH);
      endShape.lineTo(hw, 0);
      endShape.closePath();
      const endGeo = new THREE.ShapeGeometry(endShape);
      const backTent = new THREE.Mesh(endGeo, safariKhakiCanvasMat);
      backTent.position.set(0, 0, -hd + 0.04);
      const frontTent = new THREE.Mesh(endGeo, safariKhakiCanvasMat);
      frontTent.position.set(0, 0, hd - 0.04);
      frontTent.rotation.y = Math.PI;
      roomContent.add(backTent, frontTent);
      levelDisposables.push(endGeo);

      [-1, 1].forEach((side) => {
        const flapGeo = new THREE.BoxGeometry(0.8, 2.15, 0.06);
        const flap = new THREE.Mesh(flapGeo, safariOliveTrimMat);
        flap.position.set(side * 0.44, 1.08, hd - 0.09);
        roomContent.add(flap);
        levelDisposables.push(flapGeo);
      });
      placeWindow(-hw + 0.1, 1.35, 0.2, Math.PI * 0.5, 1.3, 0.85);
      placeWindow(hw - 0.1, 1.35, 0.2, -Math.PI * 0.5, 1.3, 0.85);

      addBeam(new THREE.Vector3(0, peakH - 0.08, -hd), new THREE.Vector3(0, peakH - 0.08, hd), 0.06, safariAcaciaMat);
      for (const rz of [-hd * 0.55, 0, hd * 0.55]) {
        addBeam(new THREE.Vector3(-hw + 0.06, 0, rz), new THREE.Vector3(-hw + 0.06, wallH, rz), 0.048, safariAcaciaMat);
        addBeam(new THREE.Vector3(hw - 0.06, 0, rz), new THREE.Vector3(hw - 0.06, wallH, rz), 0.048, safariAcaciaMat);
        addBeam(new THREE.Vector3(-hw + 0.06, wallH, rz), new THREE.Vector3(0, peakH - 0.08, rz), 0.045, safariAcaciaMat);
        addBeam(new THREE.Vector3(hw - 0.06, wallH, rz), new THREE.Vector3(0, peakH - 0.08, rz), 0.045, safariAcaciaMat);
      }

      const rugGeo = new THREE.PlaneGeometry(2.4, 3.2);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, 0.25);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      const cotX = hw * 0.52;
      const cotZ = -hd * 0.42;
      addBed(cotX, cotZ, 0, 1);
      const netCanopyGeo = new THREE.BoxGeometry(1.12, 0.04, 1.9);
      const netCanopy = new THREE.Mesh(netCanopyGeo, safariMosquitoNetMat);
      netCanopy.position.set(cotX, 1.85, cotZ);
      roomContent.add(netCanopy);
      for (const [px, pz] of [
        [-0.54, -0.92],
        [0.54, -0.92],
        [-0.54, 0.92],
        [0.54, 0.92],
      ]) {
        addBeam(new THREE.Vector3(cotX + px, 0.35, cotZ + pz), new THREE.Vector3(cotX + px, 1.85, cotZ + pz), 0.02, safariAcaciaMat);
      }
      levelDisposables.push(netCanopyGeo);

      addChest(-hw * 0.52, -hd * 0.44, 0.3, 1);
      addSafariBraaiBrazier(0.55, hd * 0.52);
      addDesk(-hw * 0.54, hd * 0.2, Math.PI * 0.5);
      addGunRack(hw - 0.72, 0.35, -Math.PI * 0.48, 2);
      placePlant(-hw + 0.55, 0, hd - 0.55, 0.72);
      placeTapestry(0, 1.5, -hd + 0.08, 0, 0.85, 1.2);
      lanternLight.position.set(0, peakH - 0.45, 0.25);
      plaqueSlots.push({ x: -0.95, y: 1.65, z: -hd + 0.34, rotY: 0.1, standPost: true });
      pedestalSlots.push({ x: 0.2, y: 0, z: -hd + 1.85, rotY: -0.15 });
    } else if (level === 2) {
      // Compact Circular Makuti-Thatch Rondavel (radius 4.95m — warm & intimate!)
      const r = 4.95;
      const skirtGeo = new THREE.CylinderGeometry(r - 0.02, r, 1.0, 28, 1, true);
      const skirt = new THREE.Mesh(skirtGeo, safariKopjeMat);
      skirt.position.y = 0.5;
      const upperWallGeo = new THREE.CylinderGeometry(r, r, wallH - 0.95, 28, 1, true);
      const upperWall = new THREE.Mesh(upperWallGeo, safariLimewashMat);
      upperWall.position.y = 0.95 + (wallH - 0.95) * 0.5;
      const dadoRingGeo = new THREE.TorusGeometry(r - 0.12, 0.06, 6, 28);
      dadoRingGeo.rotateX(Math.PI / 2);
      const dadoRing = new THREE.Mesh(dadoRingGeo, safariBambooMat);
      dadoRing.position.y = 1.02;
      const coneGeo = new THREE.ConeGeometry(r + 0.18, peakH - wallH + 0.18, 28, 1, false);
      const cone = new THREE.Mesh(coneGeo, safariMakutiMat);
      cone.position.y = wallH + (peakH - wallH) * 0.5;
      roomContent.add(skirt, upperWall, dadoRing, cone);
      levelDisposables.push(skirtGeo, upperWallGeo, dadoRingGeo, coneGeo);

      for (let p = 0; p < 12; p++) {
        const ang = (p / 12) * Math.PI * 2;
        addBeam(
          new THREE.Vector3(Math.cos(ang) * (r - 0.14), 0, Math.sin(ang) * (r - 0.14)),
          new THREE.Vector3(Math.cos(ang) * (r - 0.14), wallH, Math.sin(ang) * (r - 0.14)),
          0.075,
          safariAcaciaMat
        );
        addBeam(
          new THREE.Vector3(Math.cos(ang) * (r - 0.14), wallH, Math.sin(ang) * (r - 0.14)),
          new THREE.Vector3(Math.cos(ang) * 0.42, peakH - 0.25, Math.sin(ang) * 0.42),
          0.06,
          safariAcaciaMat
        );
      }
      addSafariChandelier(0, peakH - 1.35, 0, 0.95);
      addStyledDoor(r - 0.26, 1.75, 2.25);
      placeWindow(-r + 0.22, 1.65, 0.25, Math.PI * 0.5, 1.35, 1.05);
      placeWindow(r - 0.22, 1.65, 0.25, -Math.PI * 0.5, 1.35, 1.05);

      const rugGeo = new THREE.CircleGeometry(2.35, 28);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, -0.1);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      addFireplace(-2.6, -2.6, 0.78, 0.9, wallH + 0.6, 2);
      placeFirewood(-3.75, -1.65, Math.PI * 0.5);
      addDesk(-2.5, 2.25, Math.PI * 0.35);
      addReloadingBench(-3.35, 0.15, Math.PI * 0.5);
      addGunRack(2.65, 1.95, -Math.PI * 0.35, 2);
      addBed(2.5, -0.65, -Math.PI * 0.5, 2);
      addChest(1.65, -2.85, -0.5, 2);
      placePlant(2.35, 0, 0.95, 0.85);
      placeTapestry(0, 1.68, -r + 0.24, 0, 0.9, 1.2);
      lanternLight.position.set(0, peakH - 1.0, 0);
      doorPos = new THREE.Vector3(0, 0, r - 0.65);

      plaqueSlots.push(
        { x: -1.65, y: 1.85, z: -4.45, rotY: 0.34 },
        { x: 0.0, y: 1.95, z: -4.72, rotY: 0 },
        { x: 1.65, y: 1.85, z: -4.45, rotY: -0.34 }
      );
      pedestalSlots.push(
        { x: -0.75, y: 0, z: -2.9, rotY: 0.22 },
        { x: 0.35, y: 0, z: -3.15, rotY: -0.15 }
      );
    } else {
      // SAFARI LV 3 & LV 4: Sun-warmed Kopje-Stone, Limewash Plaster, Teak Trusses & Makuti Thatch!
      const lowerH = level === 4 ? 1.5 : 1.05;
      const lowerMat = level === 3 ? safariBambooMat : safariKopjeMat;
      const lowerFBGeo = new THREE.BoxGeometry(width - 0.1, lowerH, 0.26);
      const lowerLRGeo = new THREE.BoxGeometry(0.26, lowerH, depth - 0.1);
      const lb = new THREE.Mesh(lowerFBGeo, lowerMat);
      lb.position.set(0, lowerH * 0.5, -hd + 0.13);
      const lf = new THREE.Mesh(lowerFBGeo, lowerMat);
      lf.position.set(0, lowerH * 0.5, hd - 0.13);
      const ll = new THREE.Mesh(lowerLRGeo, lowerMat);
      ll.position.set(-hw + 0.13, lowerH * 0.5, 0);
      const lr = new THREE.Mesh(lowerLRGeo, lowerMat);
      lr.position.set(hw - 0.13, lowerH * 0.5, 0);
      roomContent.add(lb, lf, ll, lr);
      levelDisposables.push(lowerFBGeo, lowerLRGeo);

      const upperMat = level === 4 ? safariOchreMat : safariLimewashMat;
      const upperH = wallH - lowerH;
      const upperFBGeo = new THREE.BoxGeometry(width - 0.1, upperH, 0.22);
      const upperLRGeo = new THREE.BoxGeometry(0.22, upperH, depth - 0.1);
      const ub = new THREE.Mesh(upperFBGeo, upperMat);
      ub.position.set(0, lowerH + upperH * 0.5, -hd + 0.11);
      const uf = new THREE.Mesh(upperFBGeo, upperMat);
      uf.position.set(0, lowerH + upperH * 0.5, hd - 0.11);
      const ul = new THREE.Mesh(upperLRGeo, upperMat);
      ul.position.set(-hw + 0.11, lowerH + upperH * 0.5, 0);
      const ur = new THREE.Mesh(upperLRGeo, upperMat);
      ur.position.set(hw - 0.11, lowerH + upperH * 0.5, 0);
      roomContent.add(ub, uf, ul, ur);
      levelDisposables.push(upperFBGeo, upperLRGeo);

      for (const [p0, p1] of [
        [new THREE.Vector3(-hw + 0.2, lowerH, -hd + 0.24), new THREE.Vector3(hw - 0.2, lowerH, -hd + 0.24)],
        [new THREE.Vector3(-hw + 0.24, lowerH, -hd + 0.2), new THREE.Vector3(-hw + 0.24, lowerH, hd - 0.2)],
        [new THREE.Vector3(hw - 0.24, lowerH, -hd + 0.2), new THREE.Vector3(hw - 0.24, lowerH, hd - 0.2)],
      ] as Array<[THREE.Vector3, THREE.Vector3]>) {
        addBeam(p0, p1, 0.065, safariAcaciaMat);
      }

      const roofShape = new THREE.Shape();
      roofShape.moveTo(-hw - 0.2, wallH - 0.05);
      roofShape.lineTo(0, peakH);
      roofShape.lineTo(hw + 0.2, wallH - 0.05);
      roofShape.lineTo(hw + 0.2, wallH + 0.22);
      roofShape.lineTo(0, peakH + 0.26);
      roofShape.lineTo(-hw - 0.2, wallH + 0.22);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: depth + 0.4, bevelEnabled: false });
      roofGeo.translate(0, 0, -hd - 0.2);
      roomContent.add(new THREE.Mesh(roofGeo, safariMakutiMat));

      const gableFillShape = new THREE.Shape();
      gableFillShape.moveTo(-hw, wallH - 0.08);
      gableFillShape.lineTo(0, peakH);
      gableFillShape.lineTo(hw, wallH - 0.08);
      gableFillShape.closePath();
      const gableFillGeo = new THREE.ShapeGeometry(gableFillShape);
      const backGable = new THREE.Mesh(gableFillGeo, upperMat);
      backGable.position.set(0, 0, -hd + 0.04);
      const frontGable = new THREE.Mesh(gableFillGeo, upperMat);
      frontGable.position.set(0, 0, hd - 0.04);
      frontGable.rotation.y = Math.PI;
      roomContent.add(backGable, frontGable);
      levelDisposables.push(roofGeo, gableFillGeo);

      for (const tz of [-hd * 0.35, hd * 0.3]) {
        addBeam(new THREE.Vector3(-hw + 0.2, wallH - 0.1, tz), new THREE.Vector3(hw - 0.2, wallH - 0.1, tz), 0.12, safariAcaciaMat);
        addBeam(new THREE.Vector3(0, wallH - 0.1, tz), new THREE.Vector3(0, peakH - 0.18, tz), 0.095, safariAcaciaMat);
      }

      // Signature ceiling fan (Lv 3) or sunlit slatted cupola lantern (Lv 4)
      if (level === 3) {
        const fanHubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12);
        const fanBladeGeo = new THREE.BoxGeometry(1.05, 0.025, 0.2);
        const fanHub = new THREE.Mesh(fanHubGeo, materials.brassAccent);
        fanHub.position.set(0, wallH - 0.22, 0.45);
        roomContent.add(fanHub);
        for (let b = 0; b < 4; b++) {
          const bl = new THREE.Mesh(fanBladeGeo, safariAcaciaMat);
          const ang = (b / 4) * Math.PI * 2 + 0.4;
          bl.position.set(Math.cos(ang) * 0.58, wallH - 0.22, 0.45 + Math.sin(ang) * 0.58);
          bl.rotation.y = -ang;
          roomContent.add(bl);
        }
        levelDisposables.push(fanHubGeo, fanBladeGeo);
      } else {
        const cupBoxGeo = new THREE.CylinderGeometry(1.35, 1.5, 0.48, 8, 1, true);
        const cupGlowGeo = new THREE.CircleGeometry(1.32, 8);
        cupGlowGeo.rotateX(Math.PI * 0.5);
        const cupBox = new THREE.Mesh(cupBoxGeo, safariAcaciaMat);
        cupBox.position.set(0, peakH - 0.45, 0);
        const cupGlow = new THREE.Mesh(cupGlowGeo, windowDayMat);
        cupGlow.position.set(0, peakH - 0.34, 0);
        roomContent.add(cupBox, cupGlow);
        windowMeshes.push(cupGlow);
        levelDisposables.push(cupBoxGeo, cupGlowGeo);
      }

      // Louvered teak shuttered safari windows
      for (const wz of [-hd * 0.32, hd * 0.35]) {
        placeWindow(-hw + 0.22, 2.05, wz, Math.PI * 0.5, 1.35, 1.25);
        if (!(level === 3 && wz < 0)) {
          placeWindow(hw - 0.22, 2.05, wz, -Math.PI * 0.5, 1.35, 1.25);
        }
      }
      addStyledDoor(hd - 0.22, 2.0, 2.5);

      buildStyledMezzanine(level >= 4, false);
      const peltTex = makeAccentRugTexture('pelt', false, true);
      const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });
      levelDisposables.push(peltTex, peltMat);

      if (level === 3) {
        addFireplace(hw - 0.24, 0.15, -Math.PI * 0.5, 1.08, wallH + 0.85, 3);
        placeFirewood(hw - 0.72, -1.65, -Math.PI * 0.5);
        addSafariChandelier(0.35, wallH - 0.85, 0.4, 1.0);

        const peltGeo = new THREE.CircleGeometry(1.15, 16);
        peltGeo.scale(1.15, 1.0, 0.8);
        peltGeo.rotateX(-Math.PI / 2);
        const peltRug = new THREE.Mesh(peltGeo, peltMat);
        peltRug.position.set(2.35, 0.025, 0.2);
        roomContent.add(peltRug);
        levelDisposables.push(peltGeo);

        placeFiresideLounge(2.55, 0.2, -Math.PI * 0.5, false, 0);
        placeTapestry(hw - 0.26, 2.75, 0.15, -Math.PI * 0.5, 1.05, 1.3);
        placeSconce(hw - 0.26, 2.05, -0.95, -Math.PI * 0.5);
        placeSconce(hw - 0.26, 2.05, 1.25, -Math.PI * 0.5);
        placePlant(1.95, 0, hd - 0.82, 0.95);
        placePlant(-1.9, 0, hd - 0.85, 0.9);

        addBed(hw - 1.85, -hd + 1.55, -Math.PI * 0.5, 3);
        addChest(1.35, -hd + 1.1, 0, 3);
        addDesk(-1.5, -hd + 1.15, 0);
        addReloadingBench(hw - 1.05, hd - 2.75, -Math.PI * 0.5);
        addWildlifeTrackerTable(0.2, 2.55, 0);
        addGunRack(hw - 1.05, hd - 0.95, -Math.PI * 0.42, 3);
        lanternLight.position.set(0.3, wallH - 0.45, 0.4);

        plaqueSlots.push(
          { x: -3.2, y: 4.0, z: -hd + 0.26, rotY: 0 },
          { x: -1.3, y: 4.0, z: -hd + 0.26, rotY: 0 },
          { x: 1.3, y: 4.0, z: -hd + 0.26, rotY: 0 },
          { x: 3.2, y: 4.0, z: -hd + 0.26, rotY: 0 },
          { x: -2.5, y: 2.05, z: hd - 0.28, rotY: Math.PI },
          { x: 2.5, y: 2.05, z: hd - 0.28, rotY: Math.PI }
        );
        pedestalSlots.push(
          { x: -1.5, y: 2.5, z: -hd + 1.85, rotY: 0.25 },
          { x: 2.2, y: 2.5, z: -hd + 1.85, rotY: -0.25 },
          { x: -1.45, y: 0, z: -1.1, rotY: 0.3 },
          { x: 2.6, y: 0, z: 3.55, rotY: -Math.PI + 0.35 }
        );
      } else {
        addFireplace(0, -hd + 0.3, 0, 1.3, wallH + 1.0, 4);
        placeFirewood(-1.95, -hd + 0.85, 0);
        addSafariChandelier(0, wallH - 0.65, -0.45, 1.2);
        addSafariChandelier(0, wallH - 0.65, 2.5, 1.0);

        const runnerGeo = new THREE.PlaneGeometry(3.0, depth - 3.0);
        runnerGeo.rotateX(-Math.PI / 2);
        const runner = new THREE.Mesh(runnerGeo, rugMat);
        runner.position.set(0, 0.02, 0.3);
        const peltGeo = new THREE.CircleGeometry(1.2, 16);
        peltGeo.scale(1.15, 1.0, 0.8);
        peltGeo.rotateX(-Math.PI / 2);
        const peltRug = new THREE.Mesh(peltGeo, peltMat);
        peltRug.position.set(0, 0.028, -hd + 2.2);
        roomContent.add(runner, peltRug);
        levelDisposables.push(runnerGeo, peltGeo);

        placeFiresideLounge(0, -0.55, 0, true, 0);
        placePainting(-2.7, 2.1, -hd + 0.28, 0, 0, 1.4, 0.88);
        placePainting(2.7, 2.1, -hd + 0.28, 0, 1, 1.4, 0.88);
        placeSconce(-1.35, 2.05, -hd + 0.28, 0);
        placeSconce(1.35, 2.05, -hd + 0.28, 0);
        placePlant(2.1, 0, hd - 0.85, 1.1);
        placePlant(-2.1, 0, hd - 0.85, 1.0);
        placeBookcase(-hw + 1.2, 0, hd - 0.32, Math.PI, 1.65, 1.85, 0.34);

        addBed(hw - 1.95, -hd + 1.75, -Math.PI * 0.5, 4);
        addChest(hw - 1.45, -hd + 4.45, -Math.PI * 0.5, 4);
        addEstateLedgerStand(-2.1, 2.9, Math.PI * 0.45);
        addReloadingBench(hw - 1.15, 1.35, -Math.PI * 0.5);
        addDesk(hw - 1.2, 3.15, -Math.PI * 0.5);
        addWildlifeTrackerTable(0.2, 2.55, 0);
        addGunRack(hw - 1.15, hd - 1.2, -Math.PI * 0.38, 3);
        lanternLight.position.set(0, wallH - 0.4, 1.4);

        plaqueSlots.push(
          { x: -4.2, y: 4.1, z: -hd + 0.26, rotY: 0 },
          { x: -2.0, y: 4.1, z: -hd + 0.26, rotY: 0 },
          { x: 2.0, y: 4.1, z: -hd + 0.26, rotY: 0 },
          { x: 4.2, y: 4.1, z: -hd + 0.26, rotY: 0 },
          { x: hw - 0.28, y: 3.9, z: -1.6, rotY: -Math.PI * 0.5 },
          { x: hw - 0.28, y: 3.9, z: 0.6, rotY: -Math.PI * 0.5 },
          { x: -3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
          { x: 3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
          { x: -hw + 0.28, y: 2.05, z: 3.55, rotY: Math.PI * 0.5 },
          { x: hw - 0.28, y: 2.05, z: 3.55, rotY: -Math.PI * 0.5 }
        );
        pedestalSlots.push(
          { x: -2.4, y: 2.65, z: -hd + 1.8, rotY: 0.25 },
          { x: 2.4, y: 2.65, z: -hd + 1.8, rotY: -0.25 },
          { x: hw - 1.3, y: 2.65, z: -1.6, rotY: -Math.PI * 0.45 },
          { x: hw - 1.3, y: 2.65, z: 2.1, rotY: -Math.PI * 0.55 },
          { x: -2.35, y: 0, z: -1.6, rotY: 0.3 },
          { x: 2.35, y: 0, z: -1.6, rotY: -0.3 },
          { x: -2.6, y: 0, z: 4.15, rotY: Math.PI - 0.25 },
          { x: 2.6, y: 0, z: 4.15, rotY: -Math.PI + 0.25 }
        );
      }
    }
  } else if (isYukon) {
    // =========================================================================
    // RESERVE 3: YUKON DIVIDE (Nordic Glacier Timber & Basalt Alpine Chalet)
    // =========================================================================
    if (level === 1) {
      // Compact Octagonal Geodesic Arctic Expedition Dome (apothem 4.15m!)
      const apothem = 4.15;
      const sideW = 2 * apothem * Math.tan(Math.PI / 8) + 0.2;
      const lowerWallGeo = new THREE.BoxGeometry(sideW, 1.95, 0.14);
      const curbGeo = new THREE.BoxGeometry(sideW, 0.26, 0.22);
      const oculusR = 1.1;
      const domePeakY = 3.95;

      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI * 2;
        const cx = Math.sin(ang) * apothem;
        const cz = Math.cos(ang) * apothem;
        const panel = new THREE.Mesh(lowerWallGeo, yukonDomeInnerMat);
        panel.position.set(cx, 0.975, cz);
        panel.rotation.y = ang;
        const curb = new THREE.Mesh(curbGeo, materials.stoneHearth);
        curb.position.set(cx * 0.985, 0.13, cz * 0.985);
        curb.rotation.y = ang;
        roomContent.add(panel, curb);

        const nextAng = ((s + 1) / 8) * Math.PI * 2;
        const vAng0 = ang - Math.PI / 8;
        const vAng1 = nextAng - Math.PI / 8;
        const cornerR = apothem / Math.cos(Math.PI / 8);
        const x0 = Math.sin(vAng0) * cornerR;
        const z0 = Math.cos(vAng0) * cornerR;
        const x1 = Math.sin(vAng1) * cornerR;
        const z1 = Math.cos(vAng1) * cornerR;
        addBeam(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x0, 1.95, z0), 0.055, materials.galvanizedZinc);
        addBeam(
          new THREE.Vector3(x0, 1.95, z0),
          new THREE.Vector3(Math.sin(vAng0) * oculusR, domePeakY, Math.cos(vAng0) * oculusR),
          0.048,
          materials.galvanizedZinc
        );
        const domePanelGeo = new THREE.BufferGeometry();
        domePanelGeo.setAttribute(
          'position',
          new THREE.BufferAttribute(
            new Float32Array([
              x0, 1.95, z0,
              x1, 1.95, z1,
              Math.sin(vAng1) * oculusR, domePeakY, Math.cos(vAng1) * oculusR,
              x0, 1.95, z0,
              Math.sin(vAng1) * oculusR, domePeakY, Math.cos(vAng1) * oculusR,
              Math.sin(vAng0) * oculusR, domePeakY, Math.cos(vAng0) * oculusR,
            ]),
            3
          )
        );
        domePanelGeo.computeVertexNormals();
        roomContent.add(new THREE.Mesh(domePanelGeo, yukonDomeInnerMat));
        levelDisposables.push(domePanelGeo);

        if (s === 2 || s === 6) {
          const portFrameGeo = new THREE.TorusGeometry(0.45, 0.055, 8, 18);
          portFrameGeo.rotateY(Math.PI / 2);
          const portGlassGeo = new THREE.CircleGeometry(0.42, 18);
          portGlassGeo.rotateY(s === 2 ? -Math.PI / 2 : Math.PI / 2);
          const pf = new THREE.Mesh(portFrameGeo, materials.galvanizedZinc);
          pf.position.set(cx * 0.97, 1.28, cz);
          const pg = new THREE.Mesh(portGlassGeo, windowDayMat);
          pg.position.set(cx * 0.96, 1.28, cz);
          roomContent.add(pf, pg);
          windowMeshes.push(pg);
          levelDisposables.push(portFrameGeo, portGlassGeo);
        }
      }
      levelDisposables.push(lowerWallGeo, curbGeo);

      addStyledDoor(apothem - 0.14, 1.55, 1.95);
      const oculusRimGeo = new THREE.TorusGeometry(oculusR, 0.075, 8, 16);
      oculusRimGeo.rotateX(Math.PI / 2);
      const oculusGlassGeo = new THREE.CircleGeometry(oculusR, 16);
      oculusGlassGeo.rotateX(Math.PI * 0.5);
      const oculusRim = new THREE.Mesh(oculusRimGeo, materials.galvanizedZinc);
      oculusRim.position.y = domePeakY;
      const oculusGlass = new THREE.Mesh(oculusGlassGeo, windowDayMat);
      oculusGlass.position.y = domePeakY + 0.02;
      roomContent.add(oculusRim, oculusGlass);
      windowMeshes.push(oculusGlass);
      levelDisposables.push(oculusRimGeo, oculusGlassGeo);

      const rugGeo = new THREE.CircleGeometry(2.05, 24);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, 0.1);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      // Kerosene expedition heater
      const hx = 1.95;
      const hz = 1.8;
      const hg = new THREE.Group();
      hg.position.set(hx, 0, hz);
      const padGeo = new THREE.CylinderGeometry(0.54, 0.58, 0.05, 12);
      const pad = new THREE.Mesh(padGeo, yukonSlateMat);
      pad.position.y = 0.025;
      const tankGeo = new THREE.CylinderGeometry(0.3, 0.34, 0.22, 14);
      const tank = new THREE.Mesh(tankGeo, materials.galvanizedZinc);
      tank.position.y = 0.16;
      const cageGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.44, 12, 1, true);
      const cage = new THREE.Mesh(cageGeo, castIronMat);
      cage.position.y = 0.49;
      const pipeGeo = new THREE.CylinderGeometry(0.06, 0.065, domePeakY - 1.1, 10);
      const pipe = new THREE.Mesh(pipeGeo, materials.galvanizedZinc);
      pipe.position.y = 0.72 + (domePeakY - 1.1) * 0.5;
      const coreGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.28, 10);
      const core = new THREE.Mesh(coreGeo, emberMat);
      core.position.y = 0.48;
      emberMeshes.push(core);
      hg.add(pad, tank, cage, pipe, core);
      roomContent.add(hg);
      levelDisposables.push(padGeo, tankGeo, cageGeo, pipeGeo, coreGeo);
      hearthLight.position.set(hx - 0.3, 0.65, hz - 0.3);
      hearthLight.intensity = targetHearthIntensity;
      pushSafeObs(hx, hz, 0.6);

      addBed(-1.85, -1.65, Math.PI * 0.5, 1);
      addChest(1.75, -1.85, -0.35, 1);
      addDesk(-2.4, 0.72, Math.PI * 0.5);
      addGunRack(2.45, -0.25, -Math.PI * 0.5, 2);
      placeCrates(-1.65, 2.55, 0.4);
      lanternLight.position.set(0, domePeakY - 0.45, 0.2);
      doorPos = new THREE.Vector3(0, 0, apothem - 0.55);
      plaqueSlots.push({ x: 0, y: 1.65, z: -3.65, rotY: 0, standPost: true });
      pedestalSlots.push({ x: 0, y: 0, z: -2.25, rotY: 0 });
    } else if (level === 2) {
      // Compact Steep Nordic A-Frame Cabin
      const kneeH = 1.25;
      const basaltWallGeo = new THREE.BoxGeometry(0.26, kneeH, depth);
      const lWall = new THREE.Mesh(basaltWallGeo, materials.stoneHearth);
      lWall.position.set(-hw + 0.12, kneeH * 0.5, 0);
      const rWall = new THREE.Mesh(basaltWallGeo, materials.stoneHearth);
      rWall.position.set(hw - 0.12, kneeH * 0.5, 0);
      roomContent.add(lWall, rWall);
      levelDisposables.push(basaltWallGeo);

      const aFrameShape = new THREE.Shape();
      aFrameShape.moveTo(-hw - 0.15, kneeH - 0.05);
      aFrameShape.lineTo(0, peakH);
      aFrameShape.lineTo(hw + 0.15, kneeH - 0.05);
      aFrameShape.lineTo(hw + 0.15, kneeH + 0.2);
      aFrameShape.lineTo(0, peakH + 0.24);
      aFrameShape.lineTo(-hw - 0.15, kneeH + 0.2);
      aFrameShape.closePath();
      const aFrameGeo = new THREE.ExtrudeGeometry(aFrameShape, { depth: depth + 0.3, bevelEnabled: false });
      aFrameGeo.translate(0, 0, -hd - 0.15);
      roomContent.add(new THREE.Mesh(aFrameGeo, darkWalnutMat));

      const triShape = new THREE.Shape();
      triShape.moveTo(-hw, 0);
      triShape.lineTo(-hw, kneeH);
      triShape.lineTo(0, peakH);
      triShape.lineTo(hw, kneeH);
      triShape.lineTo(hw, 0);
      triShape.closePath();
      const triGeo = new THREE.ShapeGeometry(triShape);
      const backTri = new THREE.Mesh(triGeo, materials.frostTimber);
      backTri.position.set(0, 0, -hd + 0.04);
      const frontTri = new THREE.Mesh(triGeo, materials.frostTimber);
      frontTri.position.set(0, 0, hd - 0.04);
      frontTri.rotation.y = Math.PI;
      roomContent.add(backTri, frontTri);
      levelDisposables.push(aFrameGeo, triGeo);

      for (const tz of [-1.6, 0.2, 2.0]) {
        addBeam(new THREE.Vector3(-hw + 0.08, kneeH, tz), new THREE.Vector3(0, peakH - 0.1, tz), 0.1, materials.frostTimber);
        addBeam(new THREE.Vector3(hw - 0.08, kneeH, tz), new THREE.Vector3(0, peakH - 0.1, tz), 0.1, materials.frostTimber);
      }

      addStyledDoor(hd - 0.22, 1.7, 2.25);
      placeWindow(0, 3.0, hd - 0.12, Math.PI, 1.45, 1.05);

      const rugGeo = new THREE.CircleGeometry(1.85, 24);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, -0.15);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      addFireplace(hw - 1.05, -hd + 1.05, -0.78, 0.88, wallH + 0.55, 2);
      placeFirewood(hw - 0.65, -0.75, -Math.PI * 0.5);
      addBed(-hw + 1.45, -hd + 1.75, Math.PI * 0.5, 2);
      addChest(0.25, -hd + 0.95, 0.1, 2);
      addReloadingBench(hw - 1.0, 0.65, -Math.PI * 0.5);
      addDesk(hw - 1.05, hd - 1.35, -Math.PI * 0.5);
      addGunRack(-hw + 1.0, 0.95, Math.PI * 0.48, 2);
      const skis = makeWallSkiDisplay(materials.birchBark, materials.leatherMat, levelDisposables);
      skis.position.set(0, 2.55, -hd + 0.12);
      roomContent.add(skis);
      placeCoatRack(-1.35, hd - 0.72);
      placePlant(-hw + 0.7, 0, hd - 0.85, 0.8);
      lanternLight.position.set(0, 2.55, 0.5);

      plaqueSlots.push(
        { x: -1.85, y: 1.98, z: -hd + 0.26, rotY: 0 },
        { x: 0.45, y: 1.98, z: -hd + 0.26, rotY: 0 },
        { x: 1.95, y: 1.98, z: -hd + 0.26, rotY: 0 }
      );
      pedestalSlots.push(
        { x: 1.25, y: 0, z: -0.95, rotY: -0.25 },
        { x: -1.1, y: 0, z: 0.2, rotY: 0.28 }
      );
    } else {
      // YUKON LV 3 & LV 4: Basalt Lower Masonry + Frosted Spruce Upper + Black-Steel Beams (Mirrored RIGHT Stair!)
      const lowerH = level === 4 ? 1.55 : 1.05;
      const lowerFBGeo = new THREE.BoxGeometry(width - 0.1, lowerH, 0.26);
      const lowerLRGeo = new THREE.BoxGeometry(0.26, lowerH, depth - 0.1);
      const lb = new THREE.Mesh(lowerFBGeo, materials.stoneHearth);
      lb.position.set(0, lowerH * 0.5, -hd + 0.13);
      const lf = new THREE.Mesh(lowerFBGeo, materials.stoneHearth);
      lf.position.set(0, lowerH * 0.5, hd - 0.13);
      const ll = new THREE.Mesh(lowerLRGeo, materials.stoneHearth);
      ll.position.set(-hw + 0.13, lowerH * 0.5, 0);
      const lr = new THREE.Mesh(lowerLRGeo, materials.stoneHearth);
      lr.position.set(hw - 0.13, lowerH * 0.5, 0);
      roomContent.add(lb, lf, ll, lr);
      levelDisposables.push(lowerFBGeo, lowerLRGeo);

      const upperMat = level === 4 ? darkWalnutMat : materials.frostTimber;
      const upH = wallH - lowerH;
      const fbUpGeo = new THREE.BoxGeometry(width - 0.1, upH, 0.22);
      const lrUpGeo = new THREE.BoxGeometry(0.22, upH, depth - 0.1);
      const bu = new THREE.Mesh(fbUpGeo, upperMat);
      bu.position.set(0, lowerH + upH * 0.5, -hd + 0.11);
      const fu = new THREE.Mesh(fbUpGeo, upperMat);
      fu.position.set(0, lowerH + upH * 0.5, hd - 0.11);
      const lu = new THREE.Mesh(lrUpGeo, upperMat);
      lu.position.set(-hw + 0.11, lowerH + upH * 0.5, 0);
      const ru = new THREE.Mesh(lrUpGeo, upperMat);
      ru.position.set(hw - 0.11, lowerH + upH * 0.5, 0);
      roomContent.add(bu, fu, lu, ru);
      levelDisposables.push(fbUpGeo, lrUpGeo);

      const roofShape = new THREE.Shape();
      roofShape.moveTo(-hw - 0.2, wallH - 0.05);
      roofShape.lineTo(0, peakH);
      roofShape.lineTo(hw + 0.2, wallH - 0.05);
      roofShape.lineTo(hw + 0.2, wallH + 0.2);
      roofShape.lineTo(0, peakH + 0.24);
      roofShape.lineTo(-hw - 0.2, wallH + 0.2);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: depth + 0.4, bevelEnabled: false });
      roofGeo.translate(0, 0, -hd - 0.2);
      roomContent.add(new THREE.Mesh(roofGeo, yukonSlateMat));

      const gableFillShape = new THREE.Shape();
      gableFillShape.moveTo(-hw, wallH - 0.08);
      gableFillShape.lineTo(0, peakH);
      gableFillShape.lineTo(hw, wallH - 0.08);
      gableFillShape.closePath();
      const gableFillGeo = new THREE.ShapeGeometry(gableFillShape);
      const backGable = new THREE.Mesh(gableFillGeo, upperMat);
      backGable.position.set(0, 0, -hd + 0.04);
      const frontGable = new THREE.Mesh(gableFillGeo, upperMat);
      frontGable.position.set(0, 0, hd - 0.04);
      frontGable.rotation.y = Math.PI;
      roomContent.add(backGable, frontGable);
      levelDisposables.push(roofGeo, gableFillGeo);

      for (const tz of [-hd * 0.35, hd * 0.3]) {
        addBeam(new THREE.Vector3(-hw + 0.2, wallH - 0.1, tz), new THREE.Vector3(hw - 0.2, wallH - 0.1, tz), 0.11, castIronMat);
        addBeam(new THREE.Vector3(0, wallH - 0.1, tz), new THREE.Vector3(0, peakH - 0.2, tz), 0.085, materials.frostTimber);
      }

      // Clerestory skylight
      const skyGeo = new THREE.BoxGeometry(2.6, 0.28, 3.0);
      const skyGlass = new THREE.Mesh(skyGeo, windowDayMat);
      skyGlass.position.set(0, peakH - 0.35, 0.25);
      roomContent.add(skyGlass);
      windowMeshes.push(skyGlass);
      levelDisposables.push(skyGeo);

      for (const wz of [-hd * 0.35, hd * 0.38]) {
        if (!(level === 3 && wz < 0)) {
          placeWindow(-hw + 0.24, 2.05, wz, Math.PI * 0.5, 1.45, 1.45);
        }
        placeWindow(hw - 0.24, 2.05, wz, -Math.PI * 0.5, 1.45, 1.45);
      }
      addStyledDoor(hd - 0.22, 2.0, 2.5);

      // MIRRORED RIGHT STAIRCASE for Yukon!
      buildStyledMezzanine(level >= 4, true);
      const peltTex = makeAccentRugTexture('pelt', true);
      const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });
      levelDisposables.push(peltTex, peltMat);

      if (level === 3) {
        addFireplace(-hw + 0.26, 0.15, Math.PI * 0.5, 1.1, wallH + 0.85, 3);
        placeFirewood(-hw + 0.75, -1.65, Math.PI * 0.5);
        addChandelier(-0.35, wallH - 0.55, 0.35, 1.05, false);

        const peltGeo = new THREE.CircleGeometry(1.15, 16);
        peltGeo.scale(1.1, 1.0, 0.82);
        peltGeo.rotateX(-Math.PI / 2);
        const peltRug = new THREE.Mesh(peltGeo, peltMat);
        peltRug.position.set(-2.25, 0.025, 0.2);
        roomContent.add(peltRug);
        levelDisposables.push(peltGeo);

        placeFiresideLounge(-2.5, 0.2, Math.PI * 0.5, true, 0);
        const skis = makeWallSkiDisplay(materials.birchBark, materials.leatherMat, levelDisposables);
        skis.position.set(-hw + 0.26, 2.85, 0.15);
        skis.rotation.y = Math.PI * 0.5;
        roomContent.add(skis);
        placeSconce(-hw + 0.26, 2.05, -0.95, Math.PI * 0.5);
        placeSconce(-hw + 0.26, 2.05, 1.25, Math.PI * 0.5);
        placeCoatRack(1.75, hd - 0.72);
        placePlant(-1.85, 0, hd - 0.8, 0.95);

        addBed(-hw + 1.85, -hd + 1.55, Math.PI * 0.5, 3);
        addChest(-1.35, -hd + 1.1, 0, 3);
        addDesk(1.5, -hd + 1.15, 0);
        addReloadingBench(-hw + 1.05, hd - 2.75, Math.PI * 0.5);
        addWildlifeTrackerTable(-0.2, 2.55, 0);
        addGunRack(-hw + 1.05, hd - 0.95, Math.PI * 0.42, 3);
        lanternLight.position.set(-0.3, wallH - 0.35, 0.45);

        plaqueSlots.push(
          { x: -3.2, y: 4.05, z: -hd + 0.26, rotY: 0 },
          { x: -1.3, y: 4.05, z: -hd + 0.26, rotY: 0 },
          { x: 1.3, y: 4.05, z: -hd + 0.26, rotY: 0 },
          { x: 3.2, y: 4.05, z: -hd + 0.26, rotY: 0 },
          { x: -2.5, y: 2.05, z: hd - 0.28, rotY: Math.PI },
          { x: 2.5, y: 2.05, z: hd - 0.28, rotY: Math.PI }
        );
        pedestalSlots.push(
          { x: -2.2, y: 2.5, z: -hd + 1.85, rotY: 0.25 },
          { x: 1.5, y: 2.5, z: -hd + 1.85, rotY: -0.25 },
          { x: 1.45, y: 0, z: -1.1, rotY: -0.3 },
          { x: -2.6, y: 0, z: 3.55, rotY: Math.PI - 0.35 }
        );
      } else {
        addFireplace(0, -hd + 0.32, 0, 1.3, wallH + 1.0, 4);
        placeFirewood(1.95, -hd + 0.85, 0);
        addChandelier(0, wallH - 0.5, -0.45, 1.2, false);
        addChandelier(0, wallH - 0.5, 2.5, 1.0, false);

        const runnerGeo = new THREE.PlaneGeometry(3.0, depth - 3.0);
        runnerGeo.rotateX(-Math.PI / 2);
        const runner = new THREE.Mesh(runnerGeo, rugMat);
        runner.position.set(0, 0.02, 0.3);
        const peltGeo = new THREE.CircleGeometry(1.2, 16);
        peltGeo.scale(1.1, 1.0, 0.82);
        peltGeo.rotateX(-Math.PI / 2);
        const peltRug = new THREE.Mesh(peltGeo, peltMat);
        peltRug.position.set(0, 0.028, -hd + 2.2);
        roomContent.add(runner, peltRug);
        levelDisposables.push(runnerGeo, peltGeo);

        placeFiresideLounge(0, -0.55, 0, true, 0);
        placePainting(-2.7, 2.1, -hd + 0.28, 0, 0, 1.4, 0.88);
        placePainting(2.7, 2.1, -hd + 0.28, 0, 1, 1.4, 0.88);
        placeSconce(-1.35, 2.05, -hd + 0.28, 0);
        placeSconce(1.35, 2.05, -hd + 0.28, 0);
        const skis = makeWallSkiDisplay(materials.birchBark, materials.leatherMat, levelDisposables);
        skis.position.set(-hw + 0.28, 2.35, -0.8);
        skis.rotation.y = Math.PI * 0.5;
        roomContent.add(skis);
        placeCoatRack(1.95, hd - 0.72);
        placePlant(-2.1, 0, hd - 0.8, 1.0);
        placeBookcase(hw - 1.2, 0, hd - 0.32, Math.PI, 1.65, 1.85, 0.34);

        addBed(-hw + 1.95, -hd + 1.75, Math.PI * 0.5, 4);
        addChest(-hw + 1.45, -hd + 4.45, Math.PI * 0.5, 4);
        addEstateLedgerStand(2.1, 2.9, -Math.PI * 0.45);
        addReloadingBench(-hw + 1.15, 1.35, Math.PI * 0.5);
        addDesk(-hw + 1.2, 3.15, Math.PI * 0.5);
        addWildlifeTrackerTable(-0.2, 2.55, 0);
        addGunRack(-hw + 1.15, hd - 1.2, Math.PI * 0.38, 3);
        lanternLight.position.set(0, wallH - 0.35, 1.5);

        plaqueSlots.push(
          { x: -4.2, y: 4.15, z: -hd + 0.26, rotY: 0 },
          { x: -2.0, y: 4.15, z: -hd + 0.26, rotY: 0 },
          { x: 2.0, y: 4.15, z: -hd + 0.26, rotY: 0 },
          { x: 4.2, y: 4.15, z: -hd + 0.26, rotY: 0 },
          { x: -hw + 0.28, y: 3.9, z: -1.6, rotY: Math.PI * 0.5 },
          { x: -hw + 0.28, y: 3.9, z: 0.6, rotY: Math.PI * 0.5 },
          { x: -3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
          { x: 3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
          { x: -hw + 0.28, y: 2.05, z: 3.55, rotY: Math.PI * 0.5 },
          { x: hw - 0.28, y: 2.05, z: 3.55, rotY: -Math.PI * 0.5 }
        );
        pedestalSlots.push(
          { x: -2.4, y: 2.65, z: -hd + 1.8, rotY: 0.25 },
          { x: 2.4, y: 2.65, z: -hd + 1.8, rotY: -0.25 },
          { x: -hw + 1.3, y: 2.65, z: -1.6, rotY: Math.PI * 0.45 },
          { x: -hw + 1.3, y: 2.65, z: 2.1, rotY: Math.PI * 0.55 },
          { x: -2.35, y: 0, z: -1.6, rotY: 0.3 },
          { x: 2.35, y: 0, z: -1.6, rotY: -0.3 },
          { x: -2.6, y: 0, z: 4.15, rotY: Math.PI - 0.25 },
          { x: 2.6, y: 0, z: 4.15, rotY: -Math.PI + 0.25 }
        );
      }
    }
  } else if (level === 1) {
    // =========================================================================
    // RESERVE 4: TIMBERLINE LV 1 — Cozy Arched Outfitter Canvas Tent
    // =========================================================================
    const tentWallShape = new THREE.Shape();
    tentWallShape.moveTo(-hw, 0);
    tentWallShape.lineTo(-hw * 0.96, wallH);
    tentWallShape.quadraticCurveTo(-hw * 0.44, peakH * 0.8, 0, peakH);
    tentWallShape.quadraticCurveTo(hw * 0.44, peakH * 0.8, hw * 0.96, wallH);
    tentWallShape.lineTo(hw, 0);
    tentWallShape.lineTo(hw + 0.1, 0);
    tentWallShape.lineTo(hw * 0.96 + 0.1, wallH + 0.06);
    tentWallShape.quadraticCurveTo(hw * 0.44, peakH * 0.8 + 0.08, 0, peakH + 0.1);
    tentWallShape.quadraticCurveTo(-hw * 0.44, peakH * 0.8 + 0.08, -hw * 0.96 - 0.1, wallH + 0.06);
    tentWallShape.lineTo(-hw - 0.1, 0);
    tentWallShape.closePath();

    const tentGeo = new THREE.ExtrudeGeometry(tentWallShape, { depth, bevelEnabled: false });
    tentGeo.translate(0, 0, -hd);
    roomContent.add(new THREE.Mesh(tentGeo, materials.canvasTent));

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-hw, 0);
    gableShape.lineTo(-hw * 0.96, wallH);
    gableShape.quadraticCurveTo(-hw * 0.44, peakH * 0.8, 0, peakH);
    gableShape.quadraticCurveTo(hw * 0.44, peakH * 0.8, hw * 0.96, wallH);
    gableShape.lineTo(hw, 0);
    gableShape.closePath();
    const gableGeo = new THREE.ShapeGeometry(gableShape);
    const backWall = new THREE.Mesh(gableGeo, materials.canvasTrim);
    backWall.position.set(0, 0, -hd + 0.04);
    const frontWall = new THREE.Mesh(gableGeo, materials.canvasTent);
    frontWall.position.set(0, 0, hd - 0.04);
    roomContent.add(backWall, frontWall);
    levelDisposables.push(tentGeo, gableGeo);

    [-1, 1].forEach((side) => {
      const fShape = new THREE.Shape();
      fShape.moveTo(side * 0.01, 0);
      fShape.lineTo(side * 0.82, 0);
      fShape.lineTo(side * 0.65, 2.2);
      fShape.lineTo(side * 0.01, 2.2);
      fShape.closePath();
      const fg = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
      const fm = new THREE.Mesh(fg, materials.canvasTrim);
      fm.position.set(0, 0, hd - 0.09);
      roomContent.add(fm);
      levelDisposables.push(fg);
    });

    addBeam(new THREE.Vector3(0, peakH - 0.08, -hd), new THREE.Vector3(0, peakH - 0.08, hd), 0.065, materials.cedarWood);
    for (const rz of [-hd * 0.6, 0, hd * 0.6]) {
      const rib = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-hw * 0.94, 0, rz),
        new THREE.Vector3(-hw * 0.92, wallH, rz),
        new THREE.Vector3(0, peakH - 0.08, rz),
        new THREE.Vector3(hw * 0.92, wallH, rz),
        new THREE.Vector3(hw * 0.94, 0, rz),
      ]);
      const rg = new THREE.TubeGeometry(rib, 10, 0.05, 6, false);
      roomContent.add(new THREE.Mesh(rg, materials.cedarWood));
      levelDisposables.push(rg);
    }

    const rugGeo = new THREE.PlaneGeometry(2.35, 3.1);
    rugGeo.rotateX(-Math.PI / 2);
    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.position.set(0, 0.02, 0.25);
    roomContent.add(rug);
    levelDisposables.push(rugGeo);

    addPotbellyStove(-hw * 0.56, hd * 0.52);
    addDesk(hw * 0.56, hd * 0.12, -Math.PI * 0.5);
    addGunRack(-hw * 0.62, 0.32, Math.PI * 0.48, 2);
    addBed(-hw * 0.54, -hd * 0.52, 0, 1);
    addChest(hw * 0.52, -hd * 0.42, -0.35, 1);
    placeCrates(hw * 0.52, hd * 0.62, -0.2);
    placeTapestry(0, 1.48, -hd + 0.09, 0, 0.8, 1.15);
    lanternLight.position.set(0, peakH - 0.42, 0.2);
    plaqueSlots.push({ x: -0.9, y: 1.65, z: -hd + 0.34, rotY: 0.14, standPost: true });
    pedestalSlots.push({ x: 0.2, y: 0, z: -hd + 1.85, rotY: -0.2 });
  } else {
    // =========================================================================
    // RESERVE 4: TIMBERLINE LV 2..4 — Classic American Craftsman Log Lodge
    // =========================================================================
    const logMatA = materials.pineBark;
    const logMatB = materials.cedarWood;
    const courses = Math.floor(wallH / 0.34);
    for (let c = 0; c < courses; c++) {
      const y = 0.17 + c * 0.34;
      for (const [p0, p1] of [
        [new THREE.Vector3(-hw, y, -hd), new THREE.Vector3(hw, y, -hd)],
        [new THREE.Vector3(-hw, y, -hd), new THREE.Vector3(-hw, y, hd)],
        [new THREE.Vector3(hw, y, -hd), new THREE.Vector3(hw, y, hd)],
        [new THREE.Vector3(-hw, y, hd), new THREE.Vector3(hw, y, hd)],
      ] as Array<[THREE.Vector3, THREE.Vector3]>) {
        addBeam(p0, p1, 0.17, c % 2 === 0 ? logMatA : logMatB);
      }
    }

    if (level >= 3) {
      const skirtH = level === 4 ? 1.05 : 0.72;
      const skirtGeo = new THREE.BoxGeometry(width - 0.15, skirtH, 0.26);
      const sideSkirtGeo = new THREE.BoxGeometry(0.26, skirtH, depth - 0.15);
      const backSkirt = new THREE.Mesh(skirtGeo, level === 4 ? materials.stoneHearth : wainscotMat);
      backSkirt.position.set(0, skirtH * 0.5, -hd + 0.13);
      const leftSkirt = new THREE.Mesh(sideSkirtGeo, level === 4 ? materials.stoneHearth : wainscotMat);
      leftSkirt.position.set(-hw + 0.13, skirtH * 0.5, 0);
      const rightSkirt = new THREE.Mesh(sideSkirtGeo, level === 4 ? materials.stoneHearth : wainscotMat);
      rightSkirt.position.set(hw - 0.13, skirtH * 0.5, 0);
      roomContent.add(backSkirt, leftSkirt, rightSkirt);
      levelDisposables.push(skirtGeo, sideSkirtGeo);
    }

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-hw - 0.2, wallH - 0.05);
    roofShape.lineTo(0, peakH);
    roofShape.lineTo(hw + 0.2, wallH - 0.05);
    roofShape.lineTo(hw + 0.2, wallH + 0.2);
    roofShape.lineTo(0, peakH + 0.24);
    roofShape.lineTo(-hw - 0.2, wallH + 0.2);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: depth + 0.4, bevelEnabled: false });
    roofGeo.translate(0, 0, -hd - 0.2);
    roomContent.add(new THREE.Mesh(roofGeo, materials.oakBark));

    const gableFillShape = new THREE.Shape();
    gableFillShape.moveTo(-hw, wallH - 0.08);
    gableFillShape.lineTo(0, peakH);
    gableFillShape.lineTo(hw, wallH - 0.08);
    gableFillShape.closePath();
    const gableFillGeo = new THREE.ShapeGeometry(gableFillShape);
    const backGable = new THREE.Mesh(gableFillGeo, logMatA);
    backGable.position.set(0, 0, -hd + 0.04);
    const frontGable = new THREE.Mesh(gableFillGeo, logMatA);
    frontGable.position.set(0, 0, hd - 0.04);
    frontGable.rotation.y = Math.PI;
    roomContent.add(backGable, frontGable);
    levelDisposables.push(roofGeo, gableFillGeo);

    const trussZs = level === 2 ? [-1.5, 1.5] : [-hd * 0.35, hd * 0.3];
    for (const tz of trussZs) {
      addBeam(new THREE.Vector3(-hw, wallH - 0.1, tz), new THREE.Vector3(hw, wallH - 0.1, tz), 0.12, logMatA);
      addBeam(new THREE.Vector3(0, wallH - 0.1, tz), new THREE.Vector3(0, peakH - 0.15, tz), 0.1, logMatB);
    }

    for (const wz of level >= 3 ? [-hd * 0.32, hd * 0.35] : [0.2]) {
      placeWindow(-hw + 0.22, level >= 3 ? 2.0 : 1.55, wz, Math.PI * 0.5, 1.4, 1.2);
      if (!(level === 3 && wz < 0)) {
        placeWindow(hw - 0.22, level >= 3 ? 2.0 : 1.55, wz, -Math.PI * 0.5, 1.4, 1.2);
      }
    }
    addStyledDoor(hd - 0.22, level >= 3 ? 2.0 : 1.7, level >= 3 ? 2.5 : 2.25);

    if (level === 2) {
      // Cozy Timber Trapper Cabin
      addFireplace(-hw + 1.0, -hd + 1.0, 0.78, 0.9, wallH + 0.55, 2);
      placeFirewood(-0.85, -hd + 0.65, 0);

      const rugGeo = new THREE.CircleGeometry(1.8, 28);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, -0.15);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      addDesk(-hw + 1.05, hd - 1.4, Math.PI * 0.5);
      addReloadingBench(-hw + 0.98, 0.15, Math.PI * 0.5);
      addGunRack(hw - 1.0, hd - 1.4, -Math.PI * 0.45, 2);
      addBed(hw - 1.45, -0.6, -Math.PI * 0.5, 2);
      addChest(1.15, -hd + 0.95, -0.12, 2);
      placeCoatRack(1.45, hd - 0.72);
      placePainting(0, 1.65, -hd + 0.25, 0, 0, 1.3, 0.82);
      placeSconce(hw - 0.25, 1.7, -0.6, -Math.PI * 0.5);
      placePlant(hw - 0.7, 0, 0.85, 0.78);
      lanternLight.position.set(0, wallH - 0.35, 0.4);

      plaqueSlots.push(
        { x: -1.6, y: 1.95, z: -hd + 0.25, rotY: 0 },
        { x: 0.6, y: 1.95, z: -hd + 0.25, rotY: 0 },
        { x: hw - 0.26, y: 1.95, z: -1.8, rotY: -Math.PI * 0.5 }
      );
      pedestalSlots.push(
        { x: -0.95, y: 0, z: -1.15, rotY: 0.25 },
        { x: 1.35, y: 0, z: 0.75, rotY: -0.3 }
      );
    } else if (level === 3) {
      // Cozy Cedar Valley Grand Log Lodge (East Hearth + West Open Stairs!)
      buildStyledMezzanine(false, false);
      addFireplace(hw - 0.24, 0.15, -Math.PI * 0.5, 1.1, wallH + 0.85, 3);
      placeFirewood(hw - 0.72, -1.65, -Math.PI * 0.5);
      addChandelier(0.35, wallH - 0.55, 0.35, 1.05, false);

      const peltTex = makeAccentRugTexture('pelt', false);
      const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });
      const galleryRugGeo = new THREE.PlaneGeometry(4.2, 3.4);
      galleryRugGeo.rotateX(-Math.PI / 2);
      const galleryRug = new THREE.Mesh(galleryRugGeo, rugMat);
      galleryRug.position.set(1.5, 0.02, 0.2);
      const peltGeo = new THREE.CircleGeometry(1.1, 16);
      peltGeo.scale(1.15, 1.0, 0.8);
      peltGeo.rotateX(-Math.PI / 2);
      const peltRug = new THREE.Mesh(peltGeo, peltMat);
      peltRug.position.set(2.4, 0.026, 0.2);
      roomContent.add(galleryRug, peltRug);
      levelDisposables.push(peltTex, peltMat, galleryRugGeo, peltGeo);

      placeFiresideLounge(2.55, 0.2, -Math.PI * 0.5, true, 0);
      placePainting(hw - 0.26, 2.75, 0.15, -Math.PI * 0.5, 1, 1.48, 0.9);
      placeSconce(hw - 0.26, 2.05, -0.95, -Math.PI * 0.5);
      placeSconce(hw - 0.26, 2.05, 1.25, -Math.PI * 0.5);
      placeTapestry(-2.5, 2.15, hd - 0.26, Math.PI, 0.85, 1.35);
      placeCoatRack(-1.85, hd - 0.72);
      placePlant(1.9, 0, hd - 0.78, 0.95);

      // Clean ground stations — ZERO stair blocking!
      addBed(hw - 1.85, -hd + 1.55, -Math.PI * 0.5, 3);
      addChest(1.35, -hd + 1.1, 0, 3);
      addDesk(-1.5, -hd + 1.15, 0);
      addReloadingBench(hw - 1.05, hd - 2.75, -Math.PI * 0.5);
      addWildlifeTrackerTable(0.2, 2.55, 0);
      addGunRack(hw - 1.05, hd - 0.95, -Math.PI * 0.42, 3);
      lanternLight.position.set(0.3, wallH - 0.35, 0.45);

      plaqueSlots.push(
        { x: -3.2, y: 4.0, z: -hd + 0.26, rotY: 0 },
        { x: -1.3, y: 4.0, z: -hd + 0.26, rotY: 0 },
        { x: 1.3, y: 4.0, z: -hd + 0.26, rotY: 0 },
        { x: 3.2, y: 4.0, z: -hd + 0.26, rotY: 0 },
        { x: -2.5, y: 2.05, z: hd - 0.28, rotY: Math.PI },
        { x: 2.5, y: 2.05, z: hd - 0.28, rotY: Math.PI }
      );
      pedestalSlots.push(
        { x: -1.5, y: 2.5, z: -hd + 1.85, rotY: 0.25 },
        { x: 2.2, y: 2.5, z: -hd + 1.85, rotY: -0.25 },
        { x: -1.45, y: 0, z: -1.1, rotY: 0.3 },
        { x: 2.6, y: 0, z: 3.55, rotY: -Math.PI + 0.35 }
      );
    } else {
      // Grand Trophy Estate Lv 4 — Rich Craftsman Manor with North Gallery & East Overlook Balcony
      buildStyledMezzanine(true, false);
      addFireplace(0, -hd + 0.3, 0, 1.32, wallH + 1.0, 4);
      placeFirewood(-1.95, -hd + 0.85, 0);
      addChandelier(0, wallH - 0.5, -0.45, 1.2, true);
      addChandelier(0, wallH - 0.5, 2.5, 1.0, true);

      const peltTex = makeAccentRugTexture('pelt', false);
      const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });
      const runnerGeo = new THREE.PlaneGeometry(3.0, depth - 3.0);
      runnerGeo.rotateX(-Math.PI / 2);
      const runner = new THREE.Mesh(runnerGeo, rugMat);
      runner.position.set(0, 0.02, 0.3);
      const peltGeo = new THREE.CircleGeometry(1.18, 16);
      peltGeo.scale(1.15, 1.0, 0.8);
      peltGeo.rotateX(-Math.PI / 2);
      const peltRug = new THREE.Mesh(peltGeo, peltMat);
      peltRug.position.set(0, 0.028, -hd + 2.2);
      roomContent.add(runner, peltRug);
      levelDisposables.push(peltTex, peltMat, runnerGeo, peltGeo);

      placeFiresideLounge(0, -0.55, 0, true, 0);
      placePainting(-2.7, 2.1, -hd + 0.28, 0, 0, 1.4, 0.88);
      placePainting(2.7, 2.1, -hd + 0.28, 0, 1, 1.4, 0.88);
      placeSconce(-1.35, 2.05, -hd + 0.28, 0);
      placeSconce(1.35, 2.05, -hd + 0.28, 0);
      placeTapestry(hw - 0.28, 2.15, -0.8, -Math.PI * 0.5);
      placeCoatRack(-1.95, hd - 0.72);
      placePlant(2.15, 0, hd - 0.78, 1.0);
      placeBookcase(-hw + 1.2, 0, hd - 0.32, Math.PI, 1.65, 1.85, 0.34);

      addBed(hw - 1.95, -hd + 1.75, -Math.PI * 0.5, 4);
      addChest(hw - 1.45, -hd + 4.45, -Math.PI * 0.5, 4);
      addEstateLedgerStand(-2.1, 2.9, Math.PI * 0.45);
      addReloadingBench(hw - 1.15, 1.35, -Math.PI * 0.5);
      addDesk(hw - 1.2, 3.15, -Math.PI * 0.5);
      addWildlifeTrackerTable(0.2, 2.55, 0);
      addGunRack(hw - 1.15, hd - 1.2, -Math.PI * 0.38, 3);
      lanternLight.position.set(0, wallH - 0.35, 1.5);

      plaqueSlots.push(
        { x: -4.2, y: 4.1, z: -hd + 0.26, rotY: 0 },
        { x: -2.0, y: 4.1, z: -hd + 0.26, rotY: 0 },
        { x: 2.0, y: 4.1, z: -hd + 0.26, rotY: 0 },
        { x: 4.2, y: 4.1, z: -hd + 0.26, rotY: 0 },
        { x: hw - 0.28, y: 3.9, z: -1.6, rotY: -Math.PI * 0.5 },
        { x: hw - 0.28, y: 3.9, z: 0.6, rotY: -Math.PI * 0.5 },
        { x: -3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
        { x: 3.2, y: 2.05, z: hd - 0.28, rotY: Math.PI },
        { x: -hw + 0.28, y: 2.05, z: 3.55, rotY: Math.PI * 0.5 },
        { x: hw - 0.28, y: 2.05, z: 3.55, rotY: -Math.PI * 0.5 }
      );
      pedestalSlots.push(
        { x: -2.4, y: 2.65, z: -hd + 1.8, rotY: 0.25 },
        { x: 2.4, y: 2.65, z: -hd + 1.8, rotY: -0.25 },
        { x: hw - 1.3, y: 2.65, z: -1.6, rotY: -Math.PI * 0.45 },
        { x: hw - 1.3, y: 2.65, z: 2.1, rotY: -Math.PI * 0.55 },
        { x: -2.35, y: 0, z: -1.6, rotY: 0.3 },
        { x: 2.35, y: 0, z: -1.6, rotY: -0.3 },
        { x: -2.6, y: 0, z: 4.15, rotY: Math.PI - 0.25 },
        { x: 2.6, y: 0, z: 4.15, rotY: -Math.PI + 0.25 }
      );
    }
  }

  // Pair of weathered leather hunting boots by the exit door (classic grounded detail!)
  const bootPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.068, 0),
    new THREE.Vector2(0.065, 0.24),
    new THREE.Vector2(0.052, 0.3),
    new THREE.Vector2(0, 0.3),
  ];
  const bootGeo = new THREE.LatheGeometry(bootPts, 10);
  levelDisposables.push(bootGeo);
  for (const bx of [0.95, 1.15]) {
    const b = new THREE.Mesh(bootGeo, materials.leatherMat);
    b.position.set(bx, 0, hd - 0.58);
    roomContent.add(b);
  }

  // Keep unused-var safety happy for future expansion
  void flameMeshes;
  void suedeThrowMat;
  void goldThrowMat;
  void mahoganyMat;
  void linenMat;
  void safariRattanMat;
  void safariRosewoodMat;
  void addDiningGroup;

  return { doorPos, plaqueSlots, pedestalSlots };
}
