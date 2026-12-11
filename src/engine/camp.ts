import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CampStationId, PlacedMount, ReserveId } from '../types/game';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import { mergeStaticGroupMeshes } from './meshMerge';
import {
  buildEnclosedGableRoof,
  buildFramedWindow,
  buildHangingSignboard,
  buildHeavyEntryDoor,
  buildOakBarrel,
  buildSculptedNpc,
  buildWoodCrate,
  makeBeveledSlab,
  makeCorrugatedMetalTexture,
  makeShingleRoofTexture,
  makeStoneMasonryTexture,
} from './shopArchitecture';
import { CAMP_ELEVATION, getCampCoords } from './terrain';
import { TaxidermyModelFactory } from './wildlife';

export interface CampSystem {
  group: THREE.Group;
  obstacles: TreeObstacle[];
  checkNearbyStation: (playerX: number, playerZ: number) => CampStationId | null;
  update: (
    dt: number,
    elapsed: number,
    houseLevel: number,
    placedMounts: PlacedMount[]
  ) => void;
  dispose: () => void;
}

interface StationAnchor {
  id: CampStationId;
  x: number;
  z: number;
  interactRadius: number;
}

function makeShieldPlaqueGeo(): THREE.ExtrudeGeometry {
  const plaqueShape = new THREE.Shape();
  plaqueShape.moveTo(0, -0.3);
  plaqueShape.quadraticCurveTo(0.26, -0.22, 0.24, 0.22);
  plaqueShape.lineTo(0, 0.3);
  plaqueShape.lineTo(-0.24, 0.22);
  plaqueShape.quadraticCurveTo(-0.26, -0.22, 0, -0.3);
  return new THREE.ExtrudeGeometry(plaqueShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
}

function makePerchShelfMesh(
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const shelfGroup = new THREE.Group();
  const shelfShape = new THREE.Shape();
  shelfShape.moveTo(-0.21, 0);
  shelfShape.lineTo(0.21, 0);
  shelfShape.quadraticCurveTo(0.23, 0.28, 0, 0.34);
  shelfShape.quadraticCurveTo(-0.23, 0.28, -0.21, 0);
  shelfShape.closePath();

  const shelfGeo = new THREE.ExtrudeGeometry(shelfShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  shelfGeo.rotateX(Math.PI / 2);
  const shelf = new THREE.Mesh(shelfGeo, materials.cedarWood);
  shelf.position.set(0, -0.115, 0.035);
  shelf.castShadow = true;
  shelf.receiveShadow = true;

  // Carved underside support corbel
  const corbelShape = new THREE.Shape();
  corbelShape.moveTo(0, 0);
  corbelShape.lineTo(0.2, 0);
  corbelShape.quadraticCurveTo(0.08, -0.06, 0, -0.14);
  corbelShape.closePath();
  const corbelGeo = new THREE.ExtrudeGeometry(corbelShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  corbelGeo.rotateY(-Math.PI / 2);
  const corbel = new THREE.Mesh(corbelGeo, materials.cedarWood);
  corbel.position.set(0.02, -0.145, 0.04);

  shelfGroup.add(shelf, corbel);
  disposables.push(shelfGeo, corbelGeo);
  return shelfGroup;
}

function makePedestalGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.58, 0),
    new THREE.Vector2(0.58, 0.055),
    new THREE.Vector2(0.54, 0.085),
    new THREE.Vector2(0.51, 0.14),
    new THREE.Vector2(0.535, 0.175),
    new THREE.Vector2(0.52, 0.185),
    new THREE.Vector2(0, 0.185),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function makePlinthTopGeo(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.47, 0),
    new THREE.Vector2(0.465, 0.012),
    new THREE.Vector2(0.44, 0.018),
    new THREE.Vector2(0, 0.018),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function makeNameplateMesh(
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  y: number,
  z: number
): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(-0.095, -0.026);
  s.lineTo(0.095, -0.026);
  s.lineTo(0.095, 0.026);
  s.lineTo(-0.095, 0.026);
  s.closePath();
  const plateGeo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  const plate = new THREE.Mesh(plateGeo, materials.brassAccent);
  plate.position.set(0, y, z);
  disposables.push(plateGeo);
  return plate;
}

/**
 * Renders an empty beveled cedar wall plaque with a protruding perch shelf so players can
 * clearly see available small-game plaque slots inside every tent/house tier.
 */
export function buildEmptyWallPlaqueMesh(
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  withStandPost = false
): THREE.Group {
  const g = new THREE.Group();
  const plaqueGeo = makeShieldPlaqueGeo();
  const plaque = new THREE.Mesh(plaqueGeo, materials.cedarWood);
  plaque.castShadow = true;
  g.add(plaque);
  disposables.push(plaqueGeo);

  g.add(makePerchShelfMesh(materials, disposables));

  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0.045),
    new THREE.Vector3(0, 0.02, 0.1),
    new THREE.Vector3(0, 0.075, 0.12),
  ]);
  const hookGeo = new THREE.TubeGeometry(hookCurve, 6, 0.011, 6, false);
  g.add(new THREE.Mesh(hookGeo, materials.brassAccent));
  disposables.push(hookGeo);

  g.add(makeNameplateMesh(materials, disposables, -0.145, 0.378));

  if (withStandPost) {
    const postCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -1.66, -0.04),
      new THREE.Vector3(0, 0.28, -0.04),
    ]);
    const postGeo = new THREE.TubeGeometry(postCurve, 6, 0.045, 7, false);
    const footGeo = makePedestalGeo();
    footGeo.scale(0.45, 0.55, 0.45);
    const post = new THREE.Mesh(postGeo, materials.cedarWood);
    const foot = new THREE.Mesh(footGeo, materials.cedarWood);
    foot.position.set(0, -1.66, -0.04);
    g.add(post, foot);
    disposables.push(postGeo, footGeo);
  }

  return g;
}

/**
 * Renders an empty museum cedar & brass floor trophy plinth so players can
 * clearly see available full-body floor mount spots inside every tent/house tier.
 */
export function buildEmptyFloorPedestalMesh(
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const pedGeo = makePedestalGeo();
  const ped = new THREE.Mesh(pedGeo, materials.cedarWood);
  ped.castShadow = true;
  ped.receiveShadow = true;
  g.add(ped);
  disposables.push(pedGeo);

  const turfGeo = makePlinthTopGeo();
  const turf = new THREE.Mesh(turfGeo, materials.oakBark);
  turf.position.y = 0.184;
  turf.receiveShadow = true;
  g.add(turf);
  disposables.push(turfGeo);

  const inlayGeo = new THREE.TorusGeometry(0.485, 0.012, 6, 20);
  inlayGeo.rotateX(Math.PI / 2);
  const inlay = new THREE.Mesh(inlayGeo, materials.brassAccent);
  inlay.position.y = 0.186;
  g.add(inlay);
  disposables.push(inlayGeo);

  g.add(makeNameplateMesh(materials, disposables, 0.095, 0.528));
  return g;
}

/**
 * Builds a stationary, museum-grade full-body taxidermy mount using the exact living 3D animal
 * model: wall shield plaque + protruding perch for birds & tiny game, or stepped cedar-and-brass
 * floor plinth for full-body big game mounts!
 */
export function buildTrophyMountMesh(
  mount: PlacedMount,
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  createTaxidermyPoseModel: TaxidermyModelFactory,
  withStandPost = false
): THREE.Group {
  const g = new THREE.Group();
  const isSmall = mount.sizeClass === 'small';

  if (isSmall) {
    const plaqueGeo = makeShieldPlaqueGeo();
    const plaque = new THREE.Mesh(plaqueGeo, materials.cedarWood);
    plaque.castShadow = true;
    g.add(plaque);
    disposables.push(plaqueGeo);

    g.add(makePerchShelfMesh(materials, disposables));

    if (withStandPost) {
      const postCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -1.66, -0.04),
        new THREE.Vector3(0, 0.28, -0.04),
      ]);
      const postGeo = new THREE.TubeGeometry(postCurve, 6, 0.045, 7, false);
      const footGeo = makePedestalGeo();
      footGeo.scale(0.45, 0.55, 0.45);
      const post = new THREE.Mesh(postGeo, materials.cedarWood);
      const foot = new THREE.Mesh(footGeo, materials.cedarWood);
      foot.position.set(0, -1.66, -0.04);
      g.add(post, foot);
      disposables.push(postGeo, footGeo);
    }

    const fullModel = createTaxidermyPoseModel(
      mount.species,
      mount.sex,
      mount.duckVariant,
      mount.antlerPoints,
      disposables
    );
    fullModel.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(fullModel);
    const size = box.getSize(new THREE.Vector3());
    const maxHoriz = Math.max(0.01, size.x, size.z);
    const maxVert = Math.max(0.01, size.y);
    const fit = Math.min(0.46 / maxHoriz, 0.44 / maxVert, 0.92);
    fullModel.scale.setScalar(fit);
    fullModel.position.set(0, -0.115, 0.21);
    fullModel.rotation.y = 0.52;
    g.add(fullModel);

    g.add(makeNameplateMesh(materials, disposables, -0.145, 0.378));
    return g;
  }

  // Big Game Full-Body Museum Floor Plinth Trophy
  const pedGeo = makePedestalGeo();
  const ped = new THREE.Mesh(pedGeo, materials.cedarWood);
  ped.castShadow = true;
  ped.receiveShadow = true;
  g.add(ped);
  disposables.push(pedGeo);

  const turfGeo = makePlinthTopGeo();
  const turf = new THREE.Mesh(turfGeo, materials.oakBark);
  turf.position.y = 0.184;
  turf.receiveShadow = true;
  g.add(turf);
  disposables.push(turfGeo);

  const inlayGeo = new THREE.TorusGeometry(0.485, 0.012, 6, 20);
  inlayGeo.rotateX(Math.PI / 2);
  const inlay = new THREE.Mesh(inlayGeo, materials.brassAccent);
  inlay.position.y = 0.186;
  g.add(inlay);
  disposables.push(inlayGeo);

  const fullAnimal = createTaxidermyPoseModel(
    mount.species,
    mount.sex,
    mount.duckVariant,
    mount.antlerPoints,
    disposables
  );
  fullAnimal.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(fullAnimal);
  const size = box.getSize(new THREE.Vector3());
  const maxSpan = Math.max(0.01, size.z, size.x * 1.1);
  const fit = Math.min(1.12 / maxSpan, 1.56 / Math.max(0.01, size.y), 0.92);
  fullAnimal.scale.setScalar(fit);
  fullAnimal.position.set(0, 0.19, 0);
  fullAnimal.rotation.y = 0.36;
  g.add(fullAnimal);

  g.add(makeNameplateMesh(materials, disposables, 0.095, 0.528));
  return g;
}

export function createCampSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  _createTaxidermyPoseModel: TaxidermyModelFactory,
  isSoftwareGl = false,
  reserveId: ReserveId = 'timberline'
): CampSystem {
  const isYukon = reserveId === 'glacier_basin';
  const camp = getCampCoords(reserveId);
  const root = new THREE.Group();
  root.position.set(camp.x, CAMP_ELEVATION, camp.z);
  const obstacles: TreeObstacle[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // =========================================================================
  // 1. CENTRAL BLAZING CAMPFIRE (Stone Ring Hearth + Charred Logs + Animated Flames & Embers)
  // =========================================================================
  const hearthGroup = new THREE.Group();
  root.add(hearthGroup);

  // 14 Sculpted Rounded River / Basalt Stones circling the pit
  const stoneGeo = new THREE.DodecahedronGeometry(0.32, 1);
  stoneGeo.scale(1.15, 0.65, 1.0);
  disposables.push(stoneGeo);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const st = new THREE.Mesh(stoneGeo, materials.stoneHearth);
    st.position.set(Math.cos(a) * 1.45, 0.14, Math.sin(a) * 1.45);
    st.rotation.y = a + 0.4;
    st.castShadow = true;
    st.receiveShadow = true;
    hearthGroup.add(st);
  }

  // Charred Teepee/Crossed Campfire Logs (Lofted curves)
  for (let l = 0; l < 6; l++) {
    const a = (l / 6) * Math.PI * 2 + 0.2;
    const logCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.95, 0.08, Math.sin(a) * 0.95),
      new THREE.Vector3(Math.cos(a) * 0.4, 0.34, Math.sin(a) * 0.4),
      new THREE.Vector3(-Math.cos(a) * 0.15, 0.72, -Math.sin(a) * 0.15),
    ]);
    const lg = new THREE.TubeGeometry(logCurve, 6, 0.095, 7, false);
    const lm = new THREE.Mesh(lg, isYukon && l % 2 === 0 ? materials.birchBark : materials.charredLog);
    lm.castShadow = true;
    hearthGroup.add(lm);
    disposables.push(lg);
  }

  // Animated Sculpted Flame Tongues (Lathe teardrop ribbons)
  const flameMeshes: THREE.Mesh[] = [];
  const flameShape = new THREE.Shape();
  flameShape.moveTo(0, 0);
  flameShape.quadraticCurveTo(0.32, 0.35, 0.14, 0.85);
  flameShape.quadraticCurveTo(0.02, 1.22, 0, 1.45);
  flameShape.quadraticCurveTo(-0.02, 1.22, -0.14, 0.85);
  flameShape.quadraticCurveTo(-0.32, 0.35, 0, 0);
  const flameGeo = new THREE.ExtrudeGeometry(flameShape, { depth: 0.05, bevelEnabled: false });
  disposables.push(flameGeo);

  for (let f = 0; f < 5; f++) {
    const fm = new THREE.Mesh(flameGeo, materials.fireGlow);
    fm.position.set(Math.cos(f * 1.25) * 0.18, 0.22, Math.sin(f * 1.25) * 0.18);
    fm.rotation.y = f * 0.9;
    hearthGroup.add(fm);
    flameMeshes.push(fm);
  }

  // Rising Campfire Sparks
  const sparkCount = 44;
  const sparkPos = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 0.8;
    sparkPos[i * 3 + 1] = 0.4 + Math.random() * 2.8;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0xffb347, size: 0.11, transparent: true, opacity: 0.88 });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  hearthGroup.add(sparks);
  disposables.push(sparkGeo, sparkMat);

  const fireLight = new THREE.PointLight(0xff8e36, 4.2, 34, 1.6);
  fireLight.position.set(0, 1.45, 0);
  hearthGroup.add(fireLight);

  obstacles.push({ x: camp.x, z: camp.z, radius: 1.75 });
  mergeStaticGroupMeshes(hearthGroup, disposables, {
    exclude: new Set<THREE.Object3D>([...flameMeshes, sparks, fireLight]),
  });

  // 4 Timber Split-Log Benches around the campfire
  for (let b = 0; b < 4; b++) {
    const ang = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
    const bx = Math.cos(ang) * 3.8;
    const bz = Math.sin(ang) * 3.8;
    const benchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.05, 0.42, 0),
      new THREE.Vector3(0, 0.44, 0),
      new THREE.Vector3(1.05, 0.42, 0),
    ]);
    const benchGeo = new THREE.TubeGeometry(benchCurve, 5, 0.18, 8, false);
    const bench = new THREE.Mesh(benchGeo, isYukon ? materials.frostTimber : materials.cedarWood);
    bench.position.set(bx, 0, bz);
    bench.rotation.y = -ang + Math.PI * 0.5;
    bench.castShadow = true;
    root.add(bench);
    disposables.push(benchGeo);
  }

  // =========================================================================
  // 2. FIVE CAMP BUILDINGS CIRCLED AROUND THE CENTRAL FIRE (Radius ~14m)
  // =========================================================================
  const stationAnchors: StationAnchor[] = [];
  let disposed = false;
  const gltfLoader = new GLTFLoader();

  const placeStation = (
    id: CampStationId,
    angleRad: number,
    dist: number,
    buildFn: (holder: THREE.Group) => void,
    interactRadius = 6.8,
    obstacleRadius = 3.3
  ) => {
    const lx = Math.cos(angleRad) * dist;
    const lz = Math.sin(angleRad) * dist;
    const holder = new THREE.Group();
    holder.position.set(lx, 0, lz);
    // Face inward toward the central fire!
    holder.rotation.y = Math.atan2(-lx, -lz);
    buildFn(holder);
    mergeStaticGroupMeshes(holder, disposables);
    root.add(holder);
    stationAnchors.push({ id, x: camp.x + lx, z: camp.z + lz, interactRadius });
    obstacles.push({ x: camp.x + lx, z: camp.z + lz, radius: obstacleRadius });
  };

  // Custom architectural textures & PBR materials for distinct Camp Buildings
  const stoneTex = makeStoneMasonryTexture(
    isYukon ? '#49515a' : '#6d6961',
    isYukon ? '#252a30' : '#3b3732'
  );
  const stoneMasonryMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.06 });
  const slateShingleTex = makeShingleRoofTexture('#2f353b', '#22262b', '#414952');
  const slateRoofMat = new THREE.MeshStandardMaterial({ map: slateShingleTex, roughness: 0.84, metalness: 0.12 });
  const cedarShingleTex = makeShingleRoofTexture('#5c3d29', '#422a1b', '#734f37');
  const cedarRoofMat = new THREE.MeshStandardMaterial({ map: cedarShingleTex, roughness: 0.88, metalness: 0.04 });
  const tinRoofTex = makeCorrugatedMetalTexture(isYukon ? '#76848f' : '#5c6668');
  const tinRoofMat = new THREE.MeshStandardMaterial({
    map: tinRoofTex,
    roughness: isYukon ? 0.44 : 0.56,
    metalness: isYukon ? 0.68 : 0.55,
  });
  const sageClapMat = new THREE.MeshStandardMaterial({
    color: isYukon ? 0xd9e1e6 : 0x3b5944,
    roughness: 0.78,
    metalness: 0.04,
  });
  const creamTrimMat = new THREE.MeshStandardMaterial({ color: 0xd9cfb8, roughness: 0.76, metalness: 0.02 });
  const darkSlateWallMat = new THREE.MeshStandardMaterial({
    color: isYukon ? 0x22303f : 0x2f2822,
    roughness: 0.84,
    metalness: 0.08,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xeaf1f7, roughness: 0.88, metalness: 0.02 });
  // Avoid MeshPhysicalMaterial.transmission here so Three.js never renders an extra full-scene pass per frame
  const icicleMat = new THREE.MeshStandardMaterial({
    color: 0xd6eeff,
    roughness: 0.14,
    metalness: 0.12,
    transparent: true,
    opacity: 0.86,
  });
  const yukonDomeCanvasMat = new THREE.MeshStandardMaterial({ color: 0x6f8496, roughness: 0.86, metalness: 0.04 });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xff9a36,
    emissiveIntensity: 0.42,
    roughness: 0.25,
    metalness: 0.1,
  });
  const frostedGlassMat = new THREE.MeshStandardMaterial({
    color: 0xcbe0dc,
    emissive: 0x62807a,
    emissiveIntensity: 0.18,
    roughness: 0.35,
    metalness: 0.08,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: isYukon ? 0x3b424b : 0x6c3529,
    roughness: 0.88,
    metalness: 0.05,
  });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x8f5638, roughness: 0.42, metalness: 0.72 });
  const zincIceMat = new THREE.MeshStandardMaterial({ color: 0x8a959c, roughness: 0.38, metalness: 0.68 });
  // Dedicated Level 2 Timber Trapper Cabin exterior finishes (hunter-moss standing-seam metal roof + walnut gable trim)
  const lv2RoofTex = makeCorrugatedMetalTexture('#2e4c3a');
  const lv2HunterMossRoofMat = new THREE.MeshStandardMaterial({ map: lv2RoofTex, roughness: 0.52, metalness: 0.34 });
  const lv2GableWalnutMat = new THREE.MeshStandardMaterial({ color: 0x4b3120, roughness: 0.84, metalness: 0.04 });
  const lv2HeatherBloomMat = new THREE.MeshStandardMaterial({ color: 0xc2543d, roughness: 0.65, metalness: 0.02 });
  const lv2SoilMat = new THREE.MeshStandardMaterial({ color: 0x2a1f16, roughness: 0.96, metalness: 0.0 });
  disposables.push(
    stoneTex,
    stoneMasonryMat,
    slateShingleTex,
    slateRoofMat,
    cedarShingleTex,
    cedarRoofMat,
    tinRoofTex,
    tinRoofMat,
    sageClapMat,
    creamTrimMat,
    darkSlateWallMat,
    snowCapMat,
    icicleMat,
    yukonDomeCanvasMat,
    warmGlassMat,
    frostedGlassMat,
    brickMat,
    copperMat,
    zincIceMat,
    lv2RoofTex,
    lv2HunterMossRoofMat,
    lv2GableWalnutMat,
    lv2HeatherBloomMat,
    lv2SoilMat
  );

  const yukonSnowLayerMat = materials.yukonSnowMat;

  const createSculptedSnowPillowGeo = (rx: number, ry: number, rz: number, seed = 1): THREE.SphereGeometry => {
    const geo = new THREE.SphereGeometry(1, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.54);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ripple = 1 + Math.sin(x * 4.2 + seed * 1.7) * 0.14 + Math.cos(z * 3.8 - seed) * 0.12;
      pos.setXYZ(i, x * rx * ripple, y * ry, z * rz * ripple);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const addYukonSnowAndIcicles = (
    holder: THREE.Group,
    w: number,
    d: number,
    eaveY: number,
    ridgeY: number,
    targetDisposables: Array<{ dispose: () => void }> = disposables
  ) => {
    // Multi-layered roof snow: base cornice slab + curled eave snow rolls + sculpted upper snowdrift pillows + ridge crest + variable icicles
    const slopeRun = w * 0.5 + 0.36;
    const slopeRise = ridgeY - eaveY;
    const slopeLen = Math.hypot(slopeRun, slopeRise);
    const slopeAng = Math.atan2(slopeRise, slopeRun);
    const snowSlabGeo = makeBeveledSlab(slopeLen * 0.98, 0.13, d + 0.6, 0.035);
    const eaveRollGeo = new THREE.CylinderGeometry(0.11, 0.125, d + 0.64, 8);
    eaveRollGeo.rotateX(Math.PI * 0.5);
    const ridgeSnowGeo = makeBeveledSlab(0.52, 0.16, d + 0.68, 0.045);
    const pillowGeoA = createSculptedSnowPillowGeo(slopeLen * 0.34, 0.17, (d + 0.4) * 0.24, 1.3);
    const pillowGeoB = createSculptedSnowPillowGeo(slopeLen * 0.28, 0.14, (d + 0.4) * 0.2, 2.7);
    const icicleGeo = new THREE.ConeGeometry(0.034, 0.28, 5);
    targetDisposables.push(snowSlabGeo, eaveRollGeo, ridgeSnowGeo, pillowGeoA, pillowGeoB, icicleGeo);

    for (const side of [-1, 1]) {
      const snowSlab = new THREE.Mesh(snowSlabGeo, yukonSnowLayerMat);
      snowSlab.position.set(side * slopeRun * 0.5, (eaveY + ridgeY) * 0.5 + 0.1, 0);
      snowSlab.rotation.z = -side * slopeAng;
      snowSlab.receiveShadow = true;
      holder.add(snowSlab);

      const eaveRoll = new THREE.Mesh(eaveRollGeo, yukonSnowLayerMat);
      eaveRoll.position.set(side * (w * 0.5 + 0.34), eaveY + 0.04, 0);
      holder.add(eaveRoll);

      // Upper & mid sculpted snowdrift pillows resting on the base blanket
      for (const pz of [-d * 0.27, 0, d * 0.27]) {
        const t = pz === 0 ? 0.58 : 0.42;
        const px = side * slopeRun * t;
        const py = ridgeY - slopeRise * t + 0.17;
        const pillow = new THREE.Mesh(pz === 0 ? pillowGeoA : pillowGeoB, yukonSnowLayerMat);
        pillow.position.set(px, py, pz);
        pillow.rotation.z = -side * slopeAng;
        pillow.rotation.y = (pz * 0.3 + side) * 0.15;
        holder.add(pillow);
      }

      // Variable-length icicle curtain along both eaves
      let idx = 0;
      for (let zi = -d * 0.45; zi <= d * 0.46; zi += 0.36) {
        const icicle = new THREE.Mesh(icicleGeo, icicleMat);
        const lenScale = 0.68 + ((idx * 37) % 10) * 0.095;
        icicle.scale.set(0.85 + ((idx % 3) * 0.14), lenScale, 0.85 + ((idx % 3) * 0.14));
        icicle.position.set(side * (w * 0.5 + 0.33), eaveY - 0.11 * lenScale, zi);
        icicle.rotation.x = Math.PI;
        holder.add(icicle);
        idx++;
      }
    }
    const ridgeSnow = new THREE.Mesh(ridgeSnowGeo, yukonSnowLayerMat);
    ridgeSnow.position.set(0, ridgeY + 0.12, 0);
    holder.add(ridgeSnow);
  };

  const addYukonMonoSlopeSnowAndIcicles = (
    holder: THREE.Group,
    w: number,
    d: number,
    centerY: number,
    centerZ: number,
    rotX: number,
    targetDisposables: Array<{ dispose: () => void }> = disposables
  ) => {
    const slabGeo = makeBeveledSlab(w + 0.18, 0.12, d + 0.14, 0.03);
    const lipGeo = new THREE.CylinderGeometry(0.095, 0.11, w + 0.22, 8);
    lipGeo.rotateZ(Math.PI * 0.5);
    const pillowGeo = createSculptedSnowPillowGeo(w * 0.26, 0.14, d * 0.34, 3.1);
    const icicleGeo = new THREE.ConeGeometry(0.032, 0.26, 5);
    targetDisposables.push(slabGeo, lipGeo, pillowGeo, icicleGeo);

    const slab = new THREE.Mesh(slabGeo, yukonSnowLayerMat);
    slab.position.set(0, centerY + 0.11, centerZ);
    slab.rotation.x = rotX;
    slab.receiveShadow = true;
    holder.add(slab);

    for (const px of [-w * 0.24, w * 0.22]) {
      const p = new THREE.Mesh(pillowGeo, yukonSnowLayerMat);
      p.position.set(px, centerY + 0.17, centerZ - 0.08);
      p.rotation.x = rotX;
      holder.add(p);
    }

    const frontDrop = Math.sin(rotX) * (d * 0.5);
    const frontZ = centerZ + Math.cos(rotX) * (d * 0.5 + 0.04);
    const frontY = centerY - frontDrop + 0.02;
    const lip = new THREE.Mesh(lipGeo, yukonSnowLayerMat);
    lip.position.set(0, frontY + 0.04, frontZ);
    holder.add(lip);

    let idx = 0;
    for (let xi = -w * 0.45; xi <= w * 0.46; xi += 0.38) {
      const icicle = new THREE.Mesh(icicleGeo, icicleMat);
      const lenScale = 0.72 + ((idx * 29) % 9) * 0.085;
      icicle.scale.set(0.9, lenScale, 0.9);
      icicle.position.set(xi, frontY - 0.11 * lenScale, frontZ);
      icicle.rotation.x = Math.PI;
      holder.add(icicle);
      idx++;
    }
  };

  const addYukonSnowCap = (
    holder: THREE.Group,
    rx: number,
    ry: number,
    rz: number,
    x: number,
    y: number,
    z: number,
    targetDisposables: Array<{ dispose: () => void }> = disposables
  ) => {
    const capGeo = createSculptedSnowPillowGeo(rx, ry, rz, x * 1.3 + z * 0.7);
    const cap = new THREE.Mesh(capGeo, yukonSnowLayerMat);
    cap.position.set(x, y, z);
    cap.receiveShadow = true;
    holder.add(cap);
    targetDisposables.push(capGeo);
  };

  const buildLanternFixture = (px: number, py: number, pz: number, holder: THREE.Group) => {
    const bracketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, py + 0.28, pz - 0.16),
      new THREE.Vector3(px, py + 0.28, pz + 0.02),
      new THREE.Vector3(px, py + 0.14, pz + 0.04),
    ]);
    const bGeo = new THREE.TubeGeometry(bracketCurve, 6, 0.018, 6, false);
    const capGeo = new THREE.ConeGeometry(0.11, 0.1, 8);
    const bulbGeo = new THREE.SphereGeometry(0.068, 8, 8);
    const bMesh = new THREE.Mesh(bGeo, materials.rifleSteel);
    const cap = new THREE.Mesh(capGeo, materials.brassAccent);
    cap.position.set(px, py + 0.1, pz + 0.04);
    const bulb = new THREE.Mesh(bulbGeo, materials.fireGlow);
    bulb.position.set(px, py + 0.02, pz + 0.04);
    holder.add(bMesh, cap, bulb);
    disposables.push(bGeo, capGeo, bulbGeo);
  };

  // =========================================================================
  // STATION A: BUTCHER
  //   - Timberline: Open-air Covered Pavilion + Outside NPC
  //   - Yukon: Enclosed Basalt & Frost-Timber Ice-House Cold-Smoke Hall (INDOOR 'closed')
  // =========================================================================
  placeStation('butcher', -Math.PI * 0.2, 13.8, (holder) => {
    if (isYukon) {
      const w = 5.6;
      const d = 4.8;
      const hw = w * 0.5;
      const hd = d * 0.5;
      const wallH = 2.65;

      // 1. Heavy Basalt Plinth & Frosted Threshold Step
      const plinthGeo = makeBeveledSlab(w + 0.34, 0.4, d + 0.45, 0.035);
      const plinth = new THREE.Mesh(plinthGeo, stoneMasonryMat);
      plinth.position.set(0, 0.2, 0.08);
      plinth.receiveShadow = true;
      const stepGeo = makeBeveledSlab(2.35, 0.16, 0.72, 0.02);
      const step = new THREE.Mesh(stepGeo, stoneMasonryMat);
      step.position.set(0, 0.08, hd + 0.85);
      holder.add(plinth, step);
      disposables.push(plinthGeo, stepGeo);

      // 2. Enclosed Frost-Timber & Basalt Cold-Smoke Hall Walls + Corner Stone Pilasters
      const fbWallGeo = makeBeveledSlab(w, wallH, 0.24, 0.015);
      const sideWallGeo = makeBeveledSlab(0.24, wallH, d, 0.015);
      const backWall = new THREE.Mesh(fbWallGeo, materials.frostTimber);
      backWall.position.set(0, 0.4 + wallH * 0.5, -hd + 0.12);
      const frontWall = new THREE.Mesh(fbWallGeo, materials.frostTimber);
      frontWall.position.set(0, 0.4 + wallH * 0.5, hd - 0.12);
      const leftWall = new THREE.Mesh(sideWallGeo, materials.frostTimber);
      leftWall.position.set(-hw + 0.12, 0.4 + wallH * 0.5, 0);
      const rightWall = new THREE.Mesh(sideWallGeo, materials.frostTimber);
      rightWall.position.set(hw - 0.12, 0.4 + wallH * 0.5, 0);
      [backWall, frontWall, leftWall, rightWall].forEach((m) => {
        m.castShadow = !isSoftwareGl;
        m.receiveShadow = true;
      });
      holder.add(backWall, frontWall, leftWall, rightWall);
      disposables.push(fbWallGeo, sideWallGeo);

      const pilGeo = makeBeveledSlab(0.38, wallH + 0.08, 0.38, 0.02);
      const wainscotGeo = makeBeveledSlab(w + 0.06, 0.85, d + 0.06, 0.02);
      const wainscot = new THREE.Mesh(wainscotGeo, stoneMasonryMat);
      wainscot.position.set(0, 0.82, 0);
      holder.add(wainscot);
      disposables.push(pilGeo, wainscotGeo);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const p = new THREE.Mesh(pilGeo, stoneMasonryMat);
          p.position.set(sx * hw, 0.4 + wallH * 0.5, sz * hd);
          holder.add(p);
        }
      }

      // 3. Steep Galvanized Zinc Roof + Multi-Layer Snow & Icicles + Basalt Cold-Smoker Chimney Stack
      holder.add(
        buildEnclosedGableRoof(
          w,
          d,
          0.4 + wallH,
          4.48,
          tinRoofMat,
          materials.frostTimber,
          materials.galvanizedZinc,
          disposables,
          !isSoftwareGl
        )
      );
      addYukonSnowAndIcicles(holder, w, d, 0.4 + wallH, 4.48);

      const chimGeo = makeBeveledSlab(0.92, 4.25, 0.92, 0.025);
      const chimCapGeo = makeBeveledSlab(1.12, 0.14, 1.12, 0.02);
      const flueGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.62, 8);
      const chim = new THREE.Mesh(chimGeo, stoneMasonryMat);
      chim.position.set(-hw + 0.62, 2.52, -hd + 0.72);
      chim.castShadow = !isSoftwareGl;
      const chimCap = new THREE.Mesh(chimCapGeo, stoneMasonryMat);
      chimCap.position.set(-hw + 0.62, 4.68, -hd + 0.72);
      const flue = new THREE.Mesh(flueGeo, materials.rifleSteel);
      flue.position.set(-hw + 0.62, 5.02, -hd + 0.72);
      holder.add(chim, chimCap, flue);
      addYukonSnowCap(holder, 0.56, 0.14, 0.56, -hw + 0.62, 4.78, -hd + 0.72);
      disposables.push(chimGeo, chimCapGeo, flueGeo);

      // 4. Protruding Front Entry Vestibule + Heavy Iron-Strapped Butcher Door + Frosted Windows
      const vestWallGeo = makeBeveledSlab(2.35, 2.35, 1.05, 0.02);
      const vestBody = new THREE.Mesh(vestWallGeo, darkSlateWallMat);
      vestBody.position.set(0, 1.56, hd + 0.42);
      vestBody.castShadow = !isSoftwareGl;
      holder.add(vestBody);
      holder.add(
        buildEnclosedGableRoof(
          2.45,
          1.18,
          2.74,
          3.48,
          tinRoofMat,
          materials.frostTimber,
          materials.galvanizedZinc,
          disposables,
          !isSoftwareGl
        )
      );
      // Shift vestibule gable & snow forward over hd + 0.45
      const vestRoof = holder.children[holder.children.length - 1];
      vestRoof.position.z = hd + 0.45;
      const vestSnowGroup = new THREE.Group();
      vestSnowGroup.position.z = hd + 0.45;
      addYukonSnowAndIcicles(vestSnowGroup, 2.45, 1.18, 2.74, 3.48);
      holder.add(vestSnowGroup);
      disposables.push(vestWallGeo);

      const door = buildHeavyEntryDoor(
        1.24,
        2.12,
        materials.frostTimber,
        materials.rifleSteel,
        materials,
        disposables,
        frostedGlassMat
      );
      door.position.set(0, 0.4, hd + 0.96);
      holder.add(door);

      for (const wx of [-1.92, 1.92]) {
        const win = buildFramedWindow(0.98, 1.02, materials.frostTimber, warmGlassMat, disposables, true, darkSlateWallMat);
        win.position.set(wx, 1.72, hd + 0.03);
        holder.add(win);
      }
      const sideWin = buildFramedWindow(1.25, 0.98, materials.frostTimber, warmGlassMat, disposables, true, darkSlateWallMat);
      sideWin.position.set(hw + 0.03, 1.72, 0.0);
      sideWin.rotation.y = Math.PI * 0.5;
      holder.add(sideWin);

      // 5. Exterior Ice-Block Storage Rack, Oak Brine Cask & Birch Firewood Stack (NO outdoor NPC!)
      const rackPostGeo = makeBeveledSlab(0.1, 0.88, 0.1, 0.01);
      const iceBlockGeo = makeBeveledSlab(0.58, 0.44, 0.44, 0.03);
      for (const rx of [1.45, 2.25]) {
        const rp = new THREE.Mesh(rackPostGeo, materials.frostTimber);
        rp.position.set(rx, 0.44, hd + 0.52);
        holder.add(rp);
      }
      for (let ix = 0; ix < 2; ix++) {
        const iceBlk = new THREE.Mesh(iceBlockGeo, icicleMat);
        iceBlk.position.set(1.62 + ix * 0.46, 0.36, hd + 0.52);
        holder.add(iceBlk);
      }
      const topIce = new THREE.Mesh(iceBlockGeo, icicleMat);
      topIce.position.set(1.85, 0.8, hd + 0.52);
      topIce.rotation.y = 0.08;
      holder.add(topIce);

      const brineBarrel = buildOakBarrel(materials, disposables, 0.92);
      brineBarrel.position.set(-1.92, 0.0, hd + 0.56);
      holder.add(brineBarrel);
      addYukonSnowCap(holder, 0.34, 0.08, 0.34, -1.92, 0.88, hd + 0.56);

      const sign = buildHangingSignboard(
        'ICE-HOUSE BUTCHER',
        'COLD-SMOKE · ARCTIC MEAT',
        '#192633',
        '#8fd0f2',
        '#f2efe9',
        materials,
        disposables
      );
      sign.position.set(0, 3.62, hd + 1.06);
      holder.add(sign);
      buildLanternFixture(0.95, 2.26, hd + 1.0, holder);
      disposables.push(rackPostGeo, iceBlockGeo);
      return;
    }

    const w = 5.4;
    const d = 4.6;
    const hw = w * 0.5;
    const hd = d * 0.5;

    // 1. Stone Perimeter Plinth + Slotted Cedar Plank Deck
    const stoneBaseGeo = makeBeveledSlab(w + 0.26, 0.22, d + 0.26, 0.03);
    const stoneBase = new THREE.Mesh(stoneBaseGeo, stoneMasonryMat);
    stoneBase.position.y = 0.11;
    stoneBase.receiveShadow = true;
    holder.add(stoneBase);
    disposables.push(stoneBaseGeo);

    const trimWoodMat = materials.cedarWood;
    const altWoodMat = materials.oakBark;
    const roofCoverMat = cedarRoofMat;
    const roofTrimAccentMat = copperMat;

    const plankGeo = makeBeveledSlab(w - 0.08, 0.06, 0.3, 0.008);
    disposables.push(plankGeo);
    for (let zi = -6; zi <= 6; zi++) {
      const plank = new THREE.Mesh(plankGeo, zi % 2 === 0 ? trimWoodMat : altWoodMat);
      plank.position.set(0, 0.24, zi * 0.33);
      plank.receiveShadow = true;
      holder.add(plank);
    }

    // 2. 6 Timber Pavilion Posts on Stone Piers + Diagonal Knee Braces
    const pierGeo = makeBeveledSlab(0.38, 0.36, 0.38, 0.02);
    const postGeo = makeBeveledSlab(0.18, 2.25, 0.18, 0.015);
    const braceGeo = makeBeveledSlab(0.68, 0.09, 0.09, 0.01);
    disposables.push(pierGeo, postGeo, braceGeo);
    for (const px of [-hw + 0.2, 0, hw - 0.2]) {
      for (const pz of [-hd + 0.2, hd - 0.2]) {
        const pier = new THREE.Mesh(pierGeo, stoneMasonryMat);
        pier.position.set(px, 0.32, pz);
        const post = new THREE.Mesh(postGeo, materials.pineBark);
        post.position.set(px, 1.56, pz);
        post.castShadow = !isSoftwareGl;
        holder.add(pier, post);
      }
    }
    for (const side of [-1, 1]) {
      for (const pz of [-hd + 0.2, hd - 0.2]) {
        const br = new THREE.Mesh(braceGeo, trimWoodMat);
        br.position.set(side * (hw - 0.45), 2.38, pz);
        br.rotation.z = side * 0.72;
        holder.add(br);
      }
    }

    // Half-height wainscot back balustrade so windbreak is open-air & approachable
    const backWallGeo = makeBeveledSlab(w - 0.45, 0.92, 0.14, 0.015);
    const backWall = new THREE.Mesh(backWallGeo, trimWoodMat);
    backWall.position.set(0, 0.72, -hd + 0.22);
    holder.add(backWall);
    disposables.push(backWallGeo);

    // 3. Enclosed Shingle Pavilion Roof Canopy
    holder.add(
      buildEnclosedGableRoof(w, d, 2.65, 3.72, roofCoverMat, trimWoodMat, roofTrimAccentMat, disposables, !isSoftwareGl)
    );

    // 4. End-Grain Maple Chopping Blocks + Steel Cleaver + Bone Saw + Brass Hanging Scale
    const blockTopGeo = makeBeveledSlab(2.35, 0.16, 0.95, 0.02);
    const blockLegGeo = makeBeveledSlab(0.14, 0.76, 0.14, 0.01);
    const blockTop = new THREE.Mesh(blockTopGeo, creamTrimMat);
    blockTop.position.set(-0.25, 1.05, 0.25);
    blockTop.castShadow = !isSoftwareGl;
    holder.add(blockTop);
    disposables.push(blockTopGeo, blockLegGeo);
    for (const [lx, lz] of [
      [-1.25, -0.12],
      [0.75, -0.12],
      [-1.25, 0.62],
      [0.75, 0.62],
    ]) {
      const leg = new THREE.Mesh(blockLegGeo, materials.pineBark);
      leg.position.set(lx, 0.64, lz);
      holder.add(leg);
    }

    // Cleaver blade + wood handle embedded cleanly in block
    const bladeGeo = makeBeveledSlab(0.24, 0.14, 0.018, 0.004);
    const handleGeo = new THREE.CylinderGeometry(0.024, 0.028, 0.18, 8);
    handleGeo.rotateZ(Math.PI / 2);
    const cleaverBlade = new THREE.Mesh(bladeGeo, materials.rifleSteel);
    cleaverBlade.position.set(0.35, 1.18, 0.35);
    cleaverBlade.rotation.z = -0.25;
    const cleaverHandle = new THREE.Mesh(handleGeo, materials.cedarWood);
    cleaverHandle.position.set(0.52, 1.24, 0.35);
    cleaverHandle.rotation.z = -0.25;
    holder.add(cleaverBlade, cleaverHandle);
    disposables.push(bladeGeo, handleGeo);

    // Hanging Iron Meat Rail + Brass Gambrel Hooks + Cured Sausage Links
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.8, 0.25, -1.45),
      new THREE.Vector3(-1.8, 2.38, -1.45),
      new THREE.Vector3(1.8, 2.38, -1.45),
      new THREE.Vector3(1.8, 0.25, -1.45),
    ]);
    const railGeo = new THREE.TubeGeometry(railCurve, 10, 0.045, 7, false);
    const hookGeo = new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI * 1.4);
    const linkGeo = new THREE.CapsuleGeometry(0.055, 0.24, 5, 8);
    holder.add(new THREE.Mesh(railGeo, materials.rifleSteel));
    disposables.push(railGeo, hookGeo, linkGeo);
    for (const hx of [-1.25, -0.55, 0.15, 0.85, 1.4]) {
      const hook = new THREE.Mesh(hookGeo, materials.brassAccent);
      hook.position.set(hx, 2.28, -1.45);
      hook.rotation.z = Math.PI * 0.7;
      holder.add(hook);
      if (hx < 0.9) {
        const link = new THREE.Mesh(linkGeo, materials.clothButcher);
        link.position.set(hx, 2.02, -1.45);
        holder.add(link);
      }
    }

    // Brass Balance Scale on Counter
    const scalePoleGeo = new THREE.CylinderGeometry(0.018, 0.025, 0.54, 8);
    const scaleBeamGeo = makeBeveledSlab(0.46, 0.025, 0.025, 0.005);
    const panGeo = new THREE.LatheGeometry(
      [new THREE.Vector2(0, 0), new THREE.Vector2(0.11, 0.015), new THREE.Vector2(0.13, 0.04)],
      12
    );
    const scalePole = new THREE.Mesh(scalePoleGeo, materials.brassAccent);
    scalePole.position.set(-1.1, 1.38, 0.22);
    const scaleBeam = new THREE.Mesh(scaleBeamGeo, materials.brassAccent);
    scaleBeam.position.set(-1.1, 1.64, 0.22);
    const panL = new THREE.Mesh(panGeo, copperMat);
    panL.position.set(-1.3, 1.45, 0.22);
    const panR = new THREE.Mesh(panGeo, copperMat);
    panR.position.set(-0.9, 1.45, 0.22);
    holder.add(scalePole, scaleBeam, panL, panR);
    disposables.push(scalePoleGeo, scaleBeamGeo, panGeo);

    // Brine Oak Barrels + Riveted Zinc Ice Chest
    const barrel1 = buildOakBarrel(materials, disposables, 0.95);
    barrel1.position.set(-1.95, 0.26, 1.35);
    const barrel2 = buildOakBarrel(materials, disposables, 0.82);
    barrel2.position.set(-1.85, 0.26, 0.45);
    const iceChestGeo = makeBeveledSlab(0.95, 0.56, 0.56, 0.02);
    const iceChest = new THREE.Mesh(iceChestGeo, zincIceMat);
    iceChest.position.set(1.65, 0.54, -0.55);
    holder.add(barrel1, barrel2, iceChest);
    disposables.push(iceChestGeo);

    // Overhead Signboard + Lantern + Outside Master Butcher NPC
    const sign = buildHangingSignboard(
      'CAMP BUTCHER',
      'FRESH MEAT & HIDES',
      '#4a1f19',
      '#d49b35',
      '#f2efe9',
      materials,
      disposables
    );
    sign.position.set(0, 3.18, hd + 0.35);
    holder.add(sign);
    buildLanternFixture(-1.6, 2.35, hd + 0.1, holder);

    const npc = buildSculptedNpc(
      materials.clothButcher,
      creamTrimMat,
      materials,
      true,
      disposables,
      {
        beardMat: materials.charredLog,
      }
    );
    npc.position.set(1.45, 0.24, 1.35);
    npc.rotation.y = -0.35;
    holder.add(npc);
  });

  // =========================================================================
  // STATION B: WEAPONSMITH
  //   - Timberline: Closed Frontier Armory Cabin (INDOOR)
  //   - Yukon: Open-Air Klondike Coal Forge & Smithy Pavilion (OUTDOOR 'outside' + Magnus NPC)
  // =========================================================================
  placeStation('gunsmith', Math.PI * 0.22, 14.0, (holder) => {
    if (isYukon) {
      const w = 5.6;
      const d = 4.6;
      const hw = w * 0.5;
      const hd = d * 0.5;

      // 1. Basalt Flagstone Forging Pad
      const padGeo = makeBeveledSlab(w + 0.32, 0.24, d + 0.32, 0.035);
      const pad = new THREE.Mesh(padGeo, stoneMasonryMat);
      pad.position.y = 0.12;
      pad.receiveShadow = true;
      holder.add(pad);
      disposables.push(padGeo);

      // 2. Heavy Frost-Timber Forge Pavilion Posts + Half Basalt Rear Windbreak Wall
      const pierGeo = makeBeveledSlab(0.4, 0.34, 0.4, 0.02);
      const backPostGeo = makeBeveledSlab(0.2, 2.95, 0.2, 0.015);
      const frontPostGeo = makeBeveledSlab(0.2, 2.45, 0.2, 0.015);
      const windWallGeo = makeBeveledSlab(w - 0.4, 1.15, 0.24, 0.02);
      const windWall = new THREE.Mesh(windWallGeo, stoneMasonryMat);
      windWall.position.set(0, 0.82, -hd + 0.22);
      holder.add(windWall);
      disposables.push(pierGeo, backPostGeo, frontPostGeo, windWallGeo);

      for (const px of [-hw + 0.24, 0, hw - 0.24]) {
        const bp = new THREE.Mesh(pierGeo, stoneMasonryMat);
        bp.position.set(px, 0.32, -hd + 0.24);
        const bPost = new THREE.Mesh(backPostGeo, materials.frostTimber);
        bPost.position.set(px, 1.92, -hd + 0.24);
        bPost.castShadow = !isSoftwareGl;

        const fp = new THREE.Mesh(pierGeo, stoneMasonryMat);
        fp.position.set(px, 0.32, hd - 0.24);
        const fPost = new THREE.Mesh(frontPostGeo, materials.frostTimber);
        fPost.position.set(px, 1.66, hd - 0.24);
        fPost.castShadow = !isSoftwareGl;
        holder.add(bp, bPost, fp, fPost);
      }

      // 3. Slanted Corrugated-Tin Mono-Slope Shed Canopy + Multi-Layer Snow & Icicles
      const roofGeo = makeBeveledSlab(w + 0.65, 0.14, d + 0.88, 0.02);
      const roof = new THREE.Mesh(roofGeo, tinRoofMat);
      roof.position.set(0, 3.16, 0.05);
      roof.rotation.x = 0.14;
      roof.castShadow = !isSoftwareGl;
      holder.add(roof);
      addYukonMonoSlopeSnowAndIcicles(holder, w + 0.58, d + 0.82, 3.16, 0.05, 0.14);
      disposables.push(roofGeo);

      // 4. Open-Air Basalt & Dark-Brick Coal Forge Hearth + Chimney Stack + Animated Forge Flames
      const forgeBaseGeo = makeBeveledSlab(1.55, 0.88, 1.25, 0.025);
      const forgeHoodGeo = makeBeveledSlab(1.25, 0.82, 1.02, 0.025);
      const forgeStackGeo = makeBeveledSlab(0.82, 2.75, 0.82, 0.025);
      const forgeCapGeo = makeBeveledSlab(1.02, 0.13, 1.02, 0.015);
      const forgeBase = new THREE.Mesh(forgeBaseGeo, brickMat);
      forgeBase.position.set(-1.35, 0.68, -0.92);
      const forgeHood = new THREE.Mesh(forgeHoodGeo, materials.rifleSteel);
      forgeHood.position.set(-1.35, 2.15, -0.92);
      const forgeStack = new THREE.Mesh(forgeStackGeo, stoneMasonryMat);
      forgeStack.position.set(-1.35, 3.35, -0.92);
      const forgeCap = new THREE.Mesh(forgeCapGeo, stoneMasonryMat);
      forgeCap.position.set(-1.35, 4.78, -0.92);
      holder.add(forgeBase, forgeHood, forgeStack, forgeCap);
      addYukonSnowCap(holder, 0.5, 0.13, 0.5, -1.35, 4.86, -0.92);

      const emberBedGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.12, 8);
      const emberBed = new THREE.Mesh(emberBedGeo, materials.fireGlow);
      emberBed.position.set(-1.35, 1.14, -0.82);
      holder.add(emberBed);
      for (let f = 0; f < 3; f++) {
        const ff = new THREE.Mesh(flameGeo, materials.fireGlow);
        ff.scale.setScalar(0.48);
        ff.position.set(-1.45 + f * 0.11, 1.16, -0.82);
        ff.rotation.y = f * 1.1;
        holder.add(ff);
        flameMeshes.push(ff);
      }
      disposables.push(forgeBaseGeo, forgeHoodGeo, forgeStackGeo, forgeCapGeo, emberBedGeo);

      // 5. Birch Anvil Stump + Horned Steel Anvil + Quench Barrel + Cold-Bore Rifle Rack & Ammo Crate
      const stumpGeo = new THREE.CylinderGeometry(0.32, 0.37, 0.58, 10);
      const anvilBodyGeo = makeBeveledSlab(0.56, 0.24, 0.24, 0.02);
      const anvilHornGeo = new THREE.ConeGeometry(0.085, 0.28, 8);
      anvilHornGeo.rotateZ(-Math.PI * 0.5);
      const stump = new THREE.Mesh(stumpGeo, materials.birchBark);
      stump.position.set(0.05, 0.53, 0.18);
      const anvilBody = new THREE.Mesh(anvilBodyGeo, materials.rifleSteel);
      anvilBody.position.set(0.05, 0.94, 0.18);
      const anvilHorn = new THREE.Mesh(anvilHornGeo, materials.rifleSteel);
      anvilHorn.position.set(0.44, 0.96, 0.18);
      holder.add(stump, anvilBody, anvilHorn);
      disposables.push(stumpGeo, anvilBodyGeo, anvilHornGeo);

      const quenchBarrel = buildOakBarrel(materials, disposables, 0.9);
      quenchBarrel.position.set(-1.95, 0.24, 0.72);
      const ammoCrate = buildWoodCrate(0.86, 0.52, 0.56, materials.frostTimber, materials.rifleSteel, disposables);
      ammoCrate.position.set(1.85, 0.24, -0.65);
      holder.add(quenchBarrel, ammoCrate);

      // Outdoor Sheltered Cold-Bore Rifle Rack
      const rackPostGeo = makeBeveledSlab(0.1, 1.18, 0.12, 0.01);
      const rackRailGeo = makeBeveledSlab(1.38, 0.08, 0.1, 0.01);
      const rifleBarrelGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.98, 6);
      const rifleStockGeo = makeBeveledSlab(0.06, 0.36, 0.1, 0.01);
      for (const rx of [0.85, 2.05]) {
        const rp = new THREE.Mesh(rackPostGeo, materials.frostTimber);
        rp.position.set(rx, 0.82, -1.55);
        holder.add(rp);
      }
      const rail = new THREE.Mesh(rackRailGeo, materials.frostTimber);
      rail.position.set(1.45, 1.18, -1.52);
      holder.add(rail);
      for (const gx of [1.15, 1.45, 1.75]) {
        const rb = new THREE.Mesh(rifleBarrelGeo, materials.rifleSteel);
        rb.position.set(gx, 0.92, -1.46);
        const rs = new THREE.Mesh(rifleStockGeo, materials.yukonDarkOakBark);
        rs.position.set(gx, 0.56, -1.46);
        holder.add(rb, rs);
      }
      disposables.push(rackPostGeo, rackRailGeo, rifleBarrelGeo, rifleStockGeo);

      const sign = buildHangingSignboard(
        'KLONDIKE COAL FORGE',
        'COLD-BORE · CRYO SMITHY',
        '#142230',
        '#8dc4e8',
        '#f2efe9',
        materials,
        disposables
      );
      sign.position.set(0, 3.05, hd + 0.52);
      holder.add(sign);
      buildLanternFixture(1.55, 2.38, hd - 0.1, holder);

      // Magnus Lindqvist standing outdoors by the forge!
      const npc = buildSculptedNpc(
        materials.clothGunsmith,
        materials.frostTimber,
        materials,
        true,
        disposables,
        { beardMat: materials.birchBark }
      );
      npc.position.set(1.35, 0.24, 1.15);
      npc.rotation.y = -0.38;
      holder.add(npc);
      return;
    }

    const w = 5.6;
    const d = 4.8;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const wallH = 2.65;

    // 1. Fieldstone Masonry Foundation Skirt & Porch Step
    const foundGeo = makeBeveledSlab(w + 0.24, 0.38, d + 0.24, 0.03);
    const found = new THREE.Mesh(foundGeo, stoneMasonryMat);
    found.position.y = 0.19;
    found.receiveShadow = true;
    holder.add(found);
    disposables.push(foundGeo);

    // 2. Enclosed Heavy Timber & Slate Armory Shell (4 solid walls + corner pilasters)
    const fbWallGeo = makeBeveledSlab(w, wallH, 0.22, 0.015);
    const sideWallGeo = makeBeveledSlab(0.22, wallH, d, 0.015);
    const backWall = new THREE.Mesh(fbWallGeo, darkSlateWallMat);
    backWall.position.set(0, 0.35 + wallH * 0.5, -hd + 0.11);
    const frontWall = new THREE.Mesh(fbWallGeo, darkSlateWallMat);
    frontWall.position.set(0, 0.35 + wallH * 0.5, hd - 0.11);
    const leftWall = new THREE.Mesh(sideWallGeo, darkSlateWallMat);
    leftWall.position.set(-hw + 0.11, 0.35 + wallH * 0.5, 0);
    const rightWall = new THREE.Mesh(sideWallGeo, darkSlateWallMat);
    rightWall.position.set(hw - 0.11, 0.35 + wallH * 0.5, 0);
    [backWall, frontWall, leftWall, rightWall].forEach((m) => {
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
    });
    holder.add(backWall, frontWall, leftWall, rightWall);
    disposables.push(fbWallGeo, sideWallGeo);

    // Corner Timber Pilasters & Vertical Board-and-Batten Strips
    const cornerGeo = makeBeveledSlab(0.28, wallH + 0.06, 0.28, 0.015);
    const battenGeo = makeBeveledSlab(0.06, wallH - 0.06, 0.05, 0.006);
    disposables.push(cornerGeo, battenGeo);
    const armoryTrimMat = materials.cedarWood;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const c = new THREE.Mesh(cornerGeo, armoryTrimMat);
        c.position.set(sx * hw, 0.35 + wallH * 0.5, sz * hd);
        holder.add(c);
      }
    }
    for (let bx = -hw + 0.55; bx <= hw - 0.55; bx += 0.55) {
      if (Math.abs(bx) < 0.72) continue;
      const bt = new THREE.Mesh(battenGeo, materials.pineBark);
      bt.position.set(bx, 0.35 + wallH * 0.5, hd + 0.01);
      holder.add(bt);
    }

    // 3. Watertight Enclosed Slate Roof + Exposed Brick Chimney Stack
    holder.add(
      buildEnclosedGableRoof(
        w,
        d,
        0.35 + wallH,
        4.35,
        slateRoofMat,
        armoryTrimMat,
        materials.rifleSteel,
        disposables,
        !isSoftwareGl
      )
    );
    const chimGeo = makeBeveledSlab(0.88, 3.9, 0.88, 0.025);
    const chimCapGeo = makeBeveledSlab(1.06, 0.14, 1.06, 0.015);
    const flueGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.55, 8);
    const chim = new THREE.Mesh(chimGeo, brickMat);
    chim.position.set(-hw + 0.65, 2.35, -0.45);
    chim.castShadow = !isSoftwareGl;
    const chimCap = new THREE.Mesh(chimCapGeo, stoneMasonryMat);
    chimCap.position.set(-hw + 0.65, 4.35, -0.45);
    const flue = new THREE.Mesh(flueGeo, materials.rifleSteel);
    flue.position.set(-hw + 0.65, 4.65, -0.45);
    holder.add(chim, chimCap, flue);
    disposables.push(chimGeo, chimCapGeo, flueGeo);

    // 4. Heavy Timber Armory Door + Warm Mullioned Windows + Forged Signboard
    const door = buildHeavyEntryDoor(1.22, 2.15, armoryTrimMat, materials.rifleSteel, materials, disposables);
    door.position.set(0, 0.36, hd + 0.02);
    holder.add(door);

    for (const wx of [-1.72, 1.72]) {
      const win = buildFramedWindow(1.05, 1.02, armoryTrimMat, warmGlassMat, disposables, true, materials.clothGunsmith);
      win.position.set(wx, 1.65, hd + 0.02);
      holder.add(win);
    }
    const sideWinL = buildFramedWindow(1.2, 0.98, armoryTrimMat, warmGlassMat, disposables, true, materials.clothGunsmith);
    sideWinL.position.set(-hw - 0.02, 1.65, 0.85);
    sideWinL.rotation.y = -Math.PI * 0.5;
    const sideWinR = buildFramedWindow(1.2, 0.98, armoryTrimMat, warmGlassMat, disposables, true, materials.clothGunsmith);
    sideWinR.position.set(hw + 0.02, 1.65, 0.0);
    sideWinR.rotation.y = Math.PI * 0.5;
    holder.add(sideWinL, sideWinR);

    const sign = buildHangingSignboard(
      'WEAPONSMITH',
      'FIREARMS · OPTICS · BLADES',
      '#1e2730',
      '#d49b35',
      '#f2efe9',
      materials,
      disposables
    );
    sign.position.set(0, 3.25, hd + 0.34);
    holder.add(sign);
    buildLanternFixture(0.95, 2.35, hd + 0.04, holder);

    // 5. Porch Accents: Grindstone Wheel, Oak Quench Barrel & Stacked Ammo Crates
    const crate1 = buildWoodCrate(0.84, 0.52, 0.58, materials.cedarWood, materials.rifleSteel, disposables);
    crate1.position.set(1.85, 0.0, hd + 0.58);
    const crate2 = buildWoodCrate(0.62, 0.42, 0.48, materials.oakBark, materials.rifleSteel, disposables);
    crate2.position.set(1.82, 0.52, hd + 0.58);
    crate2.rotation.y = 0.25;
    const quenchBarrel = buildOakBarrel(materials, disposables, 0.9);
    quenchBarrel.position.set(-1.95, 0.0, hd + 0.55);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.11, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const axleGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.44, 8);
    axleGeo.rotateZ(Math.PI / 2);
    const legGeo = makeBeveledSlab(0.07, 0.72, 0.07, 0.008);
    const wheel = new THREE.Mesh(wheelGeo, stoneMasonryMat);
    wheel.position.set(-1.15, 0.62, hd + 0.72);
    const axle = new THREE.Mesh(axleGeo, materials.rifleSteel);
    axle.position.set(-1.15, 0.62, hd + 0.72);
    holder.add(crate1, crate2, quenchBarrel, wheel, axle);
    disposables.push(wheelGeo, axleGeo, legGeo);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, materials.cedarWood);
      leg.position.set(-1.15 + side * 0.18, 0.32, hd + 0.72);
      leg.rotation.x = 0.18;
      holder.add(leg);
    }
  });

  // =========================================================================
  // STATION C: REAL ESTATE & LAND OFFICE
  //   - Timberline: Closed Veranda Clapboard Cabin
  //   - Yukon: Two-Tier Yukon Assay & Survey Watchtower (INDOOR 'closed')
  // =========================================================================
  placeStation('realestate', Math.PI * 0.65, 14.0, (holder) => {
    if (isYukon) {
      const w = 5.2;
      const d = 4.8;
      const hw = w * 0.5;
      const hd = d * 0.5;
      const wallH = 2.85;

      // 1. Battered Basalt Foundation & Entry Stone Step
      const foundGeo = makeBeveledSlab(w + 0.4, 0.45, d + 0.55, 0.04);
      const found = new THREE.Mesh(foundGeo, stoneMasonryMat);
      found.position.set(0, 0.225, 0.1);
      found.receiveShadow = true;
      const stepGeo = makeBeveledSlab(2.15, 0.18, 0.78, 0.02);
      const step = new THREE.Mesh(stepGeo, stoneMasonryMat);
      step.position.set(0, 0.09, hd + 0.95);
      holder.add(found, step);
      disposables.push(foundGeo, stepGeo);

      // 2. Heavy Basalt & Slate-Timber Lower Hall + Corner Buttresses
      const bodyGeo = makeBeveledSlab(w, wallH, d, 0.025);
      const body = new THREE.Mesh(bodyGeo, darkSlateWallMat);
      body.position.set(0, 0.45 + wallH * 0.5, 0);
      body.castShadow = !isSoftwareGl;
      body.receiveShadow = true;
      const stoneSkirtGeo = makeBeveledSlab(w + 0.12, 1.1, d + 0.12, 0.02);
      const stoneSkirt = new THREE.Mesh(stoneSkirtGeo, stoneMasonryMat);
      stoneSkirt.position.set(0, 1.0, 0);
      holder.add(body, stoneSkirt);
      disposables.push(bodyGeo, stoneSkirtGeo);

      const pilGeo = makeBeveledSlab(0.42, wallH + 0.1, 0.42, 0.02);
      disposables.push(pilGeo);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pil = new THREE.Mesh(pilGeo, stoneMasonryMat);
          pil.position.set(sx * hw, 0.45 + wallH * 0.5, sz * hd);
          holder.add(pil);
        }
      }

      // Lower Main Hip/Gable Roof + Heavy Multi-Layer Snow
      holder.add(
        buildEnclosedGableRoof(w, d, 0.45 + wallH, 4.35, tinRoofMat, materials.frostTimber, materials.galvanizedZinc, disposables, !isSoftwareGl)
      );
      addYukonSnowAndIcicles(holder, w, d, 0.45 + wallH, 4.35);

      // 3. Second-Story Timber Assay Watchtower Turret + Pyramidal Snow-Capped Roof + Compass Finial
      const turretGeo = makeBeveledSlab(2.75, 1.48, 2.75, 0.02);
      const turret = new THREE.Mesh(turretGeo, materials.frostTimber);
      turret.position.set(0, 4.55, -0.15);
      turret.castShadow = !isSoftwareGl;
      const turretRoofGeo = new THREE.ConeGeometry(2.25, 1.25, 4);
      turretRoofGeo.rotateY(Math.PI * 0.25);
      const turretRoof = new THREE.Mesh(turretRoofGeo, tinRoofMat);
      turretRoof.position.set(0, 5.88, -0.15);
      const turretSnowGeo = new THREE.ConeGeometry(2.3, 0.42, 4);
      turretSnowGeo.rotateY(Math.PI * 0.25);
      const turretSnow = new THREE.Mesh(turretSnowGeo, yukonSnowLayerMat);
      turretSnow.position.set(0, 6.26, -0.15);
      const finialPoleGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.65, 8);
      const compassGeo = new THREE.TorusGeometry(0.22, 0.032, 8, 16);
      const finial = new THREE.Mesh(finialPoleGeo, materials.brassAccent);
      finial.position.set(0, 6.72, -0.15);
      const compass = new THREE.Mesh(compassGeo, materials.brassAccent);
      compass.position.set(0, 6.92, -0.15);
      holder.add(turret, turretRoof, turretSnow, finial, compass);
      disposables.push(turretGeo, turretRoofGeo, turretSnowGeo, finialPoleGeo, compassGeo);

      for (const side of [-1, 1]) {
        const tw = buildFramedWindow(1.25, 0.72, materials.frostTimber, warmGlassMat, disposables, false);
        tw.position.set(0, 4.68, -0.15 + side * 1.39);
        if (side < 0) tw.rotation.y = Math.PI;
        holder.add(tw);
      }

      // 4. Protruding Timber Entry Vestibule + Glazed Door + Brass Surveyor Tripod
      const porchHoodGeo = makeBeveledSlab(2.4, 0.14, 1.15, 0.02);
      const porchHood = new THREE.Mesh(porchHoodGeo, tinRoofMat);
      porchHood.position.set(0, 2.86, hd + 0.56);
      porchHood.rotation.x = 0.2;
      const postGeo = makeBeveledSlab(0.18, 2.38, 0.18, 0.015);
      for (const px of [-1.02, 1.02]) {
        const post = new THREE.Mesh(postGeo, materials.frostTimber);
        post.position.set(px, 1.62, hd + 0.98);
        holder.add(post);
      }
      holder.add(porchHood);
      addYukonMonoSlopeSnowAndIcicles(holder, 2.4, 1.15, 2.86, hd + 0.56, 0.2);
      disposables.push(porchHoodGeo, postGeo);

      const door = buildHeavyEntryDoor(1.22, 2.18, materials.frostTimber, materials.brassAccent, materials, disposables, warmGlassMat);
      door.position.set(0, 0.45, hd + 0.03);
      holder.add(door);
      for (const wx of [-1.72, 1.72]) {
        const win = buildFramedWindow(0.95, 1.15, materials.frostTimber, warmGlassMat, disposables, true, darkSlateWallMat);
        win.position.set(wx, 1.85, hd + 0.03);
        holder.add(win);
      }

      const sign = buildHangingSignboard(
        'YUKON ASSAY TOWER',
        'CABIN DEEDS & SURVEYS',
        '#1d3040',
        '#8dc4e8',
        '#f2efe9',
        materials,
        disposables
      );
      sign.position.set(0, 3.42, hd + 1.18);
      holder.add(sign);
      buildLanternFixture(-1.02, 2.24, hd + 0.98, holder);

      const triHeadGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.07, 10);
      const scopeGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.42, 10);
      scopeGeo.rotateX(Math.PI / 2);
      const triLegGeo = new THREE.CylinderGeometry(0.018, 0.012, 1.25, 6);
      const triHead = new THREE.Mesh(triHeadGeo, materials.brassAccent);
      triHead.position.set(1.75, 1.32, hd + 0.68);
      const scope = new THREE.Mesh(scopeGeo, materials.brassAccent);
      scope.position.set(1.75, 1.4, hd + 0.68);
      scope.rotation.y = 0.25;
      holder.add(triHead, scope);
      disposables.push(triHeadGeo, scopeGeo, triLegGeo);
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(triLegGeo, materials.frostTimber);
        leg.position.set(1.75 + Math.cos(ang) * 0.18, 0.8, hd + 0.68 + Math.sin(ang) * 0.18);
        leg.rotation.z = Math.cos(ang) * 0.24;
        leg.rotation.x = -Math.sin(ang) * 0.24;
        holder.add(leg);
      }
      return;
    }

    const w = 5.4;
    const d = 4.6;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const wallH = 2.65;

    // 1. Stone Foundation & Forward Covered Timber Veranda Deck
    const foundGeo = makeBeveledSlab(w + 0.22, 0.34, d + 1.45, 0.03);
    const found = new THREE.Mesh(foundGeo, stoneMasonryMat);
    found.position.set(0, 0.17, 0.62);
    found.receiveShadow = true;
    const porchFloorGeo = makeBeveledSlab(w + 0.28, 0.1, 1.55, 0.015);
    const porchFloor = new THREE.Mesh(porchFloorGeo, materials.cedarWood);
    porchFloor.position.set(0, 0.36, hd + 0.64);
    porchFloor.receiveShadow = true;
    holder.add(found, porchFloor);
    disposables.push(foundGeo, porchFloorGeo);

    // 2-Step Entry Stair Treads at Center Porch
    const stepGeo = makeBeveledSlab(1.55, 0.14, 0.34, 0.015);
    disposables.push(stepGeo);
    const s1 = new THREE.Mesh(stepGeo, materials.cedarWood);
    s1.position.set(0, 0.22, hd + 1.48);
    const s2 = new THREE.Mesh(stepGeo, materials.oakBark);
    s2.position.set(0, 0.08, hd + 1.76);
    holder.add(s1, s2);

    // 2. Painted Forest-Green Clapboard Enclosed Office Walls
    const fbWallGeo = makeBeveledSlab(w, wallH, 0.22, 0.015);
    const sideWallGeo = makeBeveledSlab(0.22, wallH, d, 0.015);
    const backWall = new THREE.Mesh(fbWallGeo, sageClapMat);
    backWall.position.set(0, 0.34 + wallH * 0.5, -hd + 0.11);
    const frontWall = new THREE.Mesh(fbWallGeo, sageClapMat);
    frontWall.position.set(0, 0.34 + wallH * 0.5, hd - 0.11);
    const leftWall = new THREE.Mesh(sideWallGeo, sageClapMat);
    leftWall.position.set(-hw + 0.11, 0.34 + wallH * 0.5, 0);
    const rightWall = new THREE.Mesh(sideWallGeo, sageClapMat);
    rightWall.position.set(hw - 0.11, 0.34 + wallH * 0.5, 0);
    [backWall, frontWall, leftWall, rightWall].forEach((m) => {
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
    });
    holder.add(backWall, frontWall, leftWall, rightWall);
    disposables.push(fbWallGeo, sideWallGeo);

    // Cream Corner Trim Boards & Horizontal Clapboard Strips
    const trimCornerGeo = makeBeveledSlab(0.26, wallH + 0.06, 0.26, 0.012);
    const clapStripGeo = makeBeveledSlab(w + 0.02, 0.04, 0.04, 0.005);
    disposables.push(trimCornerGeo, clapStripGeo);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tc = new THREE.Mesh(trimCornerGeo, creamTrimMat);
        tc.position.set(sx * hw, 0.34 + wallH * 0.5, sz * hd);
        holder.add(tc);
      }
    }
    for (let cy = 0.65; cy < 2.85; cy += 0.32) {
      const cs = new THREE.Mesh(clapStripGeo, sageClapMat);
      cs.position.set(0, cy, hd + 0.01);
      holder.add(cs);
    }

    const realEstateTrimMat = creamTrimMat;
    const realEstateRoofMat = slateRoofMat;
    const realEstateAccentMat = copperMat;

    // 3. Enclosed Slate Roof + Covered Veranda Awning + Turned Columns & Balusters
    holder.add(
      buildEnclosedGableRoof(
        w,
        d,
        0.34 + wallH,
        4.35,
        realEstateRoofMat,
        realEstateTrimMat,
        realEstateAccentMat,
        disposables,
        !isSoftwareGl
      )
    );
    const awningGeo = makeBeveledSlab(w + 0.44, 0.11, 1.72, 0.015);
    const awning = new THREE.Mesh(awningGeo, realEstateAccentMat);
    awning.position.set(0, 2.74, hd + 0.72);
    awning.rotation.x = 0.16;
    awning.castShadow = !isSoftwareGl;
    holder.add(awning);
    disposables.push(awningGeo);

    const colPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.11, 0),
      new THREE.Vector2(0.085, 0.2),
      new THREE.Vector2(0.07, 1.9),
      new THREE.Vector2(0.1, 2.18),
      new THREE.Vector2(0, 2.2),
    ];
    const colGeo = new THREE.LatheGeometry(colPts, 12);
    const railTopGeo = makeBeveledSlab(1.85, 0.075, 0.09, 0.01);
    const balGeo = new THREE.CylinderGeometry(0.024, 0.028, 0.66, 6);
    disposables.push(colGeo, railTopGeo, balGeo);
    for (const cx of [-2.48, -0.82, 0.82, 2.48]) {
      const col = new THREE.Mesh(colGeo, realEstateTrimMat);
      col.position.set(cx, 0.41, hd + 1.24);
      col.castShadow = !isSoftwareGl;
      holder.add(col);
    }
    for (const rx of [-1.65, 1.65]) {
      const topRail = new THREE.Mesh(railTopGeo, realEstateTrimMat);
      topRail.position.set(rx, 1.12, hd + 1.24);
      holder.add(topRail);
      for (let bx = rx - 0.65; bx <= rx + 0.65; bx += 0.26) {
        const bal = new THREE.Mesh(balGeo, realEstateTrimMat);
        bal.position.set(bx, 0.76, hd + 1.24);
        holder.add(bal);
      }
    }

    // 4. Brass Compass Emblem in Gable Peak + Glazed Entry Door + Windows + Signboard
    const compassGeo = new THREE.TorusGeometry(0.28, 0.04, 8, 16);
    const compass = new THREE.Mesh(compassGeo, materials.brassAccent);
    compass.position.set(0, 3.65, hd + 0.02);
    holder.add(compass);
    disposables.push(compassGeo);

    const door = buildHeavyEntryDoor(
      1.18,
      2.12,
      materials.cedarWood,
      realEstateTrimMat,
      materials,
      disposables,
      warmGlassMat
    );
    door.position.set(0, 0.4, hd + 0.02);
    holder.add(door);

    for (const wx of [-1.68, 1.68]) {
      const win = buildFramedWindow(1.02, 1.08, realEstateTrimMat, warmGlassMat, disposables, true, sageClapMat);
      win.position.set(wx, 1.68, hd + 0.02);
      holder.add(win);
    }

    const sign = buildHangingSignboard(
      'LAND & REAL ESTATE',
      'LODGE BLUEPRINTS & DEEDS',
      '#1e3326',
      '#d49b35',
      '#f2efe9',
      materials,
      disposables
    );
    sign.position.set(0, 3.06, hd + 1.46);
    holder.add(sign);
    buildLanternFixture(-0.82, 2.24, hd + 1.24, holder);

    // 5. Outdoor Brass Surveyor Tripod + Transit Telescope on Veranda
    const triHeadGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.07, 10);
    const scopeGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.42, 10);
    scopeGeo.rotateX(Math.PI / 2);
    const triLegGeo = new THREE.CylinderGeometry(0.018, 0.012, 1.25, 6);
    const triHead = new THREE.Mesh(triHeadGeo, materials.brassAccent);
    triHead.position.set(1.75, 1.46, hd + 0.72);
    const scope = new THREE.Mesh(scopeGeo, materials.brassAccent);
    scope.position.set(1.75, 1.54, hd + 0.72);
    scope.rotation.y = 0.25;
    holder.add(triHead, scope);
    disposables.push(triHeadGeo, scopeGeo, triLegGeo);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(triLegGeo, materials.cedarWood);
      leg.position.set(1.75 + Math.cos(ang) * 0.18, 0.94, hd + 0.72 + Math.sin(ang) * 0.18);
      leg.rotation.z = Math.cos(ang) * 0.24;
      leg.rotation.x = -Math.sin(ang) * 0.24;
      holder.add(leg);
    }
  }, 7.4, 3.6);

  // =========================================================================
  // STATION D: TAXIDERMIST STUDIO
  //   - Timberline: Closed Cedar Lap-Sided Studio (ZERO outside mounts)
  //   - Yukon: Dramatic Steep-Gabled Arctic Salt-Curing A-Frame Lodge (INDOOR 'closed', ZERO outside mounts!)
  // =========================================================================
  placeStation('taxidermist', Math.PI * 1.12, 13.9, (holder) => {
    if (isYukon) {
      const w = 6.0;
      const d = 5.0;
      const hw = w * 0.5;
      const hd = d * 0.5;
      const kneeH = 0.95;
      const peakY = 5.15;

      // 1. Drystack Basalt Plinth + Knee Walls
      const plinthGeo = makeBeveledSlab(w + 0.35, 0.38, d + 0.35, 0.035);
      const plinth = new THREE.Mesh(plinthGeo, stoneMasonryMat);
      plinth.position.y = 0.19;
      plinth.receiveShadow = true;
      const kneeGeo = makeBeveledSlab(w, kneeH, d, 0.02);
      const knee = new THREE.Mesh(kneeGeo, stoneMasonryMat);
      knee.position.y = 0.38 + kneeH * 0.5;
      holder.add(plinth, knee);
      disposables.push(plinthGeo, kneeGeo);

      // 2. Steep Frost-Timber & Slate Gable Shell + Steep Plunging Galvanized A-Frame Roof
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-hw + 0.15, 0.38 + kneeH);
      gableShape.lineTo(0, peakY);
      gableShape.lineTo(hw - 0.15, 0.38 + kneeH);
      gableShape.closePath();
      const bodyGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d, bevelEnabled: false });
      bodyGeo.translate(0, 0, -hd);
      const body = new THREE.Mesh(bodyGeo, materials.frostTimber);
      body.castShadow = !isSoftwareGl;
      body.receiveShadow = true;
      holder.add(body);
      disposables.push(bodyGeo);

      holder.add(
        buildEnclosedGableRoof(
          w,
          d,
          0.38 + kneeH,
          peakY,
          tinRoofMat,
          materials.frostTimber,
          materials.galvanizedZinc,
          disposables,
          !isSoftwareGl
        )
      );
      addYukonSnowAndIcicles(holder, w, d, 0.38 + kneeH, peakY);

      // Raised Frosted Skylight Ridge Monitor
      const monWallGeo = makeBeveledSlab(1.85, 0.65, 2.35, 0.02);
      const monWall = new THREE.Mesh(monWallGeo, frostedGlassMat);
      monWall.position.set(0, peakY - 0.05, 0);
      holder.add(monWall);
      holder.add(
        buildEnclosedGableRoof(1.92, 2.4, peakY + 0.25, peakY + 0.85, tinRoofMat, materials.frostTimber, materials.galvanizedZinc, disposables, !isSoftwareGl)
      );
      addYukonSnowAndIcicles(holder, 1.92, 2.4, peakY + 0.25, peakY + 0.85);
      disposables.push(monWallGeo);

      // 3. Entry Door + Tall Frosted Studio Window + Signboard + Craft Supplies (ZERO animal mounts!)
      const door = buildHeavyEntryDoor(1.22, 2.15, materials.arcticSlateFur, materials.frostTimber, materials, disposables, frostedGlassMat);
      door.position.set(-0.68, 0.38, hd + 0.04);
      holder.add(door);

      const studioWin = buildFramedWindow(1.18, 1.32, materials.frostTimber, frostedGlassMat, disposables, false);
      studioWin.position.set(0.95, 1.65, hd + 0.04);
      const upperTriWin = buildFramedWindow(1.05, 0.86, materials.frostTimber, warmGlassMat, disposables, false);
      upperTriWin.position.set(0, 3.35, hd + 0.04);
      holder.add(studioWin, upperTriWin);

      const sign = buildHangingSignboard(
        'ARCTIC CURING HALL',
        'SALT CURING · SUBARCTIC MOUNTS',
        '#1b2a36',
        '#96cbe8',
        '#f2efe9',
        materials,
        disposables
      );
      sign.position.set(-0.68, 2.95, hd + 0.38);
      holder.add(sign);
      buildLanternFixture(0.18, 2.24, hd + 0.06, holder);

      const supplyCrate = buildWoodCrate(0.92, 0.54, 0.56, materials.frostTimber, materials.rifleSteel, disposables);
      supplyCrate.position.set(1.75, 0, hd + 0.58);
      const carboyPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.16, 0),
        new THREE.Vector2(0.18, 0.24),
        new THREE.Vector2(0.06, 0.38),
        new THREE.Vector2(0.055, 0.44),
        new THREE.Vector2(0, 0.44),
      ];
      const carboyGeo = new THREE.LatheGeometry(carboyPts, 12);
      const carboy = new THREE.Mesh(carboyGeo, frostedGlassMat);
      carboy.position.set(1.75, 0.54, hd + 0.58);
      const dryBarrel = buildOakBarrel(materials, disposables, 0.86);
      dryBarrel.position.set(-1.95, 0, hd + 0.58);
      addYukonSnowCap(holder, 0.32, 0.08, 0.32, -1.95, 0.84, hd + 0.58);
      holder.add(supplyCrate, carboy, dryBarrel);
      disposables.push(carboyGeo);
      return;
    }

    const w = 5.5;
    const d = 4.7;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const wallH = 2.6;

    // 1. Drystack Stone Plinth & Threshold Flagstone
    const plinthGeo = makeBeveledSlab(w + 0.22, 0.36, d + 0.22, 0.03);
    const plinth = new THREE.Mesh(plinthGeo, stoneMasonryMat);
    plinth.position.y = 0.18;
    plinth.receiveShadow = true;
    holder.add(plinth);
    disposables.push(plinthGeo);

    // 2. Enclosed Cedar Lap-Sided Studio Walls (Zero mounted animals on outside!)
    const taxWallMat = materials.cedarWood;
    const taxTrimMat = materials.pineBark;
    const fbWallGeo = makeBeveledSlab(w, wallH, 0.22, 0.015);
    const sideWallGeo = makeBeveledSlab(0.22, wallH, d, 0.015);
    const backWall = new THREE.Mesh(fbWallGeo, taxWallMat);
    backWall.position.set(0, 0.35 + wallH * 0.5, -hd + 0.11);
    const frontWall = new THREE.Mesh(fbWallGeo, taxWallMat);
    frontWall.position.set(0, 0.35 + wallH * 0.5, hd - 0.11);
    const leftWall = new THREE.Mesh(sideWallGeo, taxWallMat);
    leftWall.position.set(-hw + 0.11, 0.35 + wallH * 0.5, 0);
    const rightWall = new THREE.Mesh(sideWallGeo, taxWallMat);
    rightWall.position.set(hw - 0.11, 0.35 + wallH * 0.5, 0);
    [backWall, frontWall, leftWall, rightWall].forEach((m) => {
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = true;
    });
    holder.add(backWall, frontWall, leftWall, rightWall);
    disposables.push(fbWallGeo, sideWallGeo);

    // Horizontal Lap Siding Courses & Timber Corner Posts
    const cornerGeo = makeBeveledSlab(0.27, wallH + 0.06, 0.27, 0.014);
    const lapGeo = makeBeveledSlab(w + 0.02, 0.045, 0.035, 0.004);
    disposables.push(cornerGeo, lapGeo);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(cornerGeo, taxTrimMat);
        post.position.set(sx * hw, 0.35 + wallH * 0.5, sz * hd);
        holder.add(post);
      }
    }
    for (let ly = 0.65; ly < 2.85; ly += 0.35) {
      const lp = new THREE.Mesh(lapGeo, materials.oakBark);
      lp.position.set(0, ly, hd + 0.01);
      holder.add(lp);
    }

    // 3. Steep Pitched Enclosed Shingle Roof + Louvered Attic Vent (completely sealed!)
    holder.add(
      buildEnclosedGableRoof(
        w,
        d,
        0.35 + wallH,
        4.5,
        cedarRoofMat,
        taxTrimMat,
        copperMat,
        disposables,
        !isSoftwareGl
      )
    );
    const ventFrameGeo = new THREE.TorusGeometry(0.28, 0.045, 8, 16);
    const ventCoreGeo = new THREE.CircleGeometry(0.26, 14);
    const ventFrame = new THREE.Mesh(ventFrameGeo, taxTrimMat);
    ventFrame.position.set(0, 3.68, hd + 0.02);
    const ventCore = new THREE.Mesh(ventCoreGeo, materials.charredLog);
    ventCore.position.set(0, 3.68, hd + 0.01);
    holder.add(ventFrame, ventCore);
    disposables.push(ventFrameGeo, ventCoreGeo);

    // 4. Studio Door + Frosted Skylight Mullion Windows + Signboard
    const door = buildHeavyEntryDoor(
      1.18,
      2.1,
      materials.oakBark,
      taxTrimMat,
      materials,
      disposables,
      frostedGlassMat
    );
    door.position.set(-0.65, 0.35, hd + 0.02);
    holder.add(door);

    const frontStudioWin = buildFramedWindow(1.35, 1.15, taxTrimMat, frostedGlassMat, disposables, false);
    frontStudioWin.position.set(1.22, 1.65, hd + 0.02);
    const leftWin = buildFramedWindow(1.25, 1.05, taxTrimMat, warmGlassMat, disposables, true, materials.clothTaxidermist);
    leftWin.position.set(-hw - 0.02, 1.65, 0.15);
    leftWin.rotation.y = -Math.PI * 0.5;
    const rightWin = buildFramedWindow(1.25, 1.05, taxTrimMat, warmGlassMat, disposables, true, materials.clothTaxidermist);
    rightWin.position.set(hw + 0.02, 1.65, 0.15);
    rightWin.rotation.y = Math.PI * 0.5;
    holder.add(frontStudioWin, leftWin, rightWin);

    const sign = buildHangingSignboard(
      'TAXIDERMY STUDIO',
      'TROPHY PRESERVATION GALLERY',
      '#283029',
      '#d49b35',
      '#f2efe9',
      materials,
      disposables
    );
    sign.position.set(-0.65, 3.05, hd + 0.34);
    holder.add(sign);
    buildLanternFixture(0.25, 2.3, hd + 0.04, holder);

    // 5. Outdoor Craft Supplies Only (Cedar Shaving Crates + Glass Carboy Jug + Wooden Frame — ZERO animal mounts!)
    const supplyCrate = buildWoodCrate(0.9, 0.55, 0.56, materials.cedarWood, materials.pineBark, disposables);
    supplyCrate.position.set(1.75, 0, hd + 0.52);
    const carboyPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.16, 0),
      new THREE.Vector2(0.18, 0.24),
      new THREE.Vector2(0.06, 0.38),
      new THREE.Vector2(0.055, 0.44),
      new THREE.Vector2(0, 0.44),
    ];
    const carboyGeo = new THREE.LatheGeometry(carboyPts, 12);
    const carboy = new THREE.Mesh(carboyGeo, frostedGlassMat);
    carboy.position.set(1.75, 0.55, hd + 0.52);
    const dryBarrel = buildOakBarrel(materials, disposables, 0.85);
    dryBarrel.position.set(-1.95, 0, hd + 0.52);
    holder.add(supplyCrate, carboy, dryBarrel);
    disposables.push(carboyGeo);
  });

  // STATION E: DYNAMIC PLAYER HOUSE / LODGE (North-West of fire — upgrades Level 1..4!)
  const houseHolder = new THREE.Group();
  const hAngle = -Math.PI * 0.62;
  const hDist = 15.2;
  const hx = Math.cos(hAngle) * hDist;
  const hz = Math.sin(hAngle) * hDist;
  houseHolder.position.set(hx, 0, hz);
  houseHolder.rotation.y = Math.atan2(-hx, -hz);
  root.add(houseHolder);
  stationAnchors.push({ id: 'house', x: camp.x + hx, z: camp.z + hz, interactRadius: 8.6 });
  obstacles.push({ x: camp.x + hx, z: camp.z + hz, radius: 4.6 });

  let builtHouseLevel = 1;
  const houseDisposables: Array<{ dispose: () => void }> = [];
  const houseModels = new Map<number, THREE.Group>();
  const houseLoadStarted = new Set<number>();

  const HOUSE_GLB_URLS: Record<number, string> = {
    1: '/1.glb',
    2: '/2.glb',
    3: '/3.glb',
    4: '/4.glb',
  };

  const sharedHousePaletteMaterials = new Set<THREE.Material>([
    stoneMasonryMat,
    slateRoofMat,
    cedarRoofMat,
    tinRoofMat,
    lv2HunterMossRoofMat,
    lv2GableWalnutMat,
    lv2HeatherBloomMat,
    lv2SoilMat,
    copperMat,
    zincIceMat,
    sageClapMat,
    creamTrimMat,
    darkSlateWallMat,
    snowCapMat,
    yukonSnowLayerMat,
    yukonDomeCanvasMat,
    warmGlassMat,
    materials.canvasTent,
    materials.canvasTrim,
    materials.cedarWood,
    materials.frostTimber,
    materials.galvanizedZinc,
    materials.birchBark,
    materials.snowWhiteFur,
    materials.oakBark,
    materials.pineBark,
    materials.pineFoliage,
    materials.brassAccent,
    materials.rifleSteel,
    materials.charredLog,
    materials.fireGlow,
  ]);

  const ensureWorldBoxUVs = (
    geometry: THREE.BufferGeometry,
    worldScale: number,
    processed: WeakSet<THREE.BufferGeometry>
  ) => {
    if (processed.has(geometry)) return;
    processed.add(geometry);
    if (geometry.attributes.uv) return;

    const pos = geometry.attributes.position;
    if (!pos) return;
    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }
    const norm = geometry.attributes.normal;
    const uvArray = new Float32Array(pos.count * 2);
    const uvDensity = worldScale * 0.45;

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i) * uvDensity;
      const py = pos.getY(i) * uvDensity;
      const pz = pos.getZ(i) * uvDensity;
      const nx = norm ? Math.abs(norm.getX(i)) : 0;
      const ny = norm ? Math.abs(norm.getY(i)) : 0;
      const nz = norm ? Math.abs(norm.getZ(i)) : 1;

      if (nz >= nx && nz >= ny) {
        uvArray[i * 2] = px;
        uvArray[i * 2 + 1] = py;
      } else if (nx >= ny) {
        uvArray[i * 2] = pz;
        uvArray[i * 2 + 1] = py;
      } else {
        uvArray[i * 2] = px;
        uvArray[i * 2 + 1] = pz;
      }
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
  };

  const getSemanticLabel = (obj: THREE.Object3D, rootLimit: THREE.Object3D): string => {
    const parts: string[] = [];
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== rootLimit) {
      if (cur.name) parts.push(cur.name);
      cur = cur.parent;
    }
    return parts.reverse().join(' ').toLowerCase();
  };

  const pickHousePartMaterial = (label: string, level: number): THREE.Material => {
    if (label.includes('glass') || label.includes('glazing')) {
      return warmGlassMat;
    }
    if (label.includes('flue')) {
      return materials.charredLog;
    }
    if ((label.includes('handle') || label.includes('pull')) && !label.includes('iron')) {
      return materials.brassAccent;
    }
    if (
      label.includes('iron') ||
      label.includes('hinge') ||
      label.includes('stovepipe') ||
      label.includes('flashing') ||
      label.includes('storm collar') ||
      label.includes('cap support') ||
      label.includes('rain cap') ||
      label.includes('stake') ||
      label.includes('tensioner')
    ) {
      return materials.rifleSteel;
    }
    if (label.includes('guy rope')) {
      return materials.canvasTent;
    }
    if (level >= 2 && (label.includes('ridge cap') || label.includes('roof seam'))) {
      return copperMat;
    }
    if (
      label.includes('stone') ||
      label.includes('foundation') ||
      label.includes('plinth') ||
      label.includes('chimney') ||
      label.includes('stair') ||
      label.includes('landing') ||
      label.includes('lower entry step') ||
      label.includes('water table')
    ) {
      return stoneMasonryMat;
    }

    if (level === 1) {
      if (label.includes('seam') || label.includes('hem') || label.includes('binding')) {
        return materials.canvasTrim;
      }
      if (label.includes('canvas')) {
        return materials.canvasTent;
      }
      return materials.cedarWood;
    }

    if (
      (label.includes('roof') || label.includes('shed hood')) &&
      !label.includes('rafter') &&
      !label.includes('rake') &&
      !label.includes('fascia') &&
      !label.includes('wall plate') &&
      !label.includes('post') &&
      !label.includes('brace') &&
      !label.includes('header') &&
      !label.includes('cheek') &&
      !label.includes('facade')
    ) {
      if (level === 2) return lv2HunterMossRoofMat;
      return level === 4 ? slateRoofMat : cedarRoofMat;
    }

    if (level === 2 && (label.includes('gable rounded log') || label.includes('gable timber'))) {
      return lv2GableWalnutMat;
    }

    if (
      label.includes('gabled attic') ||
      label.includes('wainscot backing') ||
      label.includes('cross gable wall') ||
      label.includes('dormer left cheek') ||
      label.includes('dormer right cheek') ||
      label.includes('dormer gabled facade')
    ) {
      return sageClapMat;
    }

    if (
      label.includes('mullion') ||
      label.includes('transom') ||
      label.includes('jamb') ||
      label.includes('sill') ||
      label.includes('lintel') ||
      label.includes('casing') ||
      label.includes('threshold') ||
      label.includes('baluster') ||
      label.includes('porch horizontal rail')
    ) {
      return creamTrimMat;
    }

    if (
      label.includes('fascia') ||
      label.includes('rake') ||
      label.includes('wall plate') ||
      label.includes('post') ||
      label.includes('column') ||
      label.includes('capital') ||
      label.includes('brace') ||
      label.includes('diagonal') ||
      label.includes('header') ||
      label.includes('rafter') ||
      label.includes('beam') ||
      label.includes('truss') ||
      label.includes('upright') ||
      label.includes('eave timber') ||
      label.includes('gable timber') ||
      label.includes('foot')
    ) {
      return materials.pineBark;
    }

    if (label.includes('door')) {
      return materials.oakBark;
    }

    return materials.cedarWood;
  };

  const decorateLevel2CabinExterior = (wrapper: THREE.Group, modelRoot: THREE.Object3D) => {
    wrapper.updateMatrixWorld(true);
    const propsGroup = new THREE.Group();

    const expandNamedBox = (matcher: (label: string) => boolean): THREE.Box3 | null => {
      const box = new THREE.Box3();
      const tmp = new THREE.Box3();
      let found = false;
      modelRoot.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const lbl = getSemanticLabel(mesh, modelRoot);
        if (!matcher(lbl)) return;
        tmp.setFromObject(mesh);
        if (!tmp.isEmpty()) {
          box.union(tmp);
          found = true;
        }
      });
      return found ? box : null;
    };

    const frontWallBox = expandNamedBox((l) => l.includes('front saddle-notched log'));
    const foundBox = expandNamedBox((l) => l.includes('continuous stone foundation'));
    const stoopBox = expandNamedBox((l) => l.includes('stoop deck plank'));
    const hoodBox = expandNamedBox((l) => l.includes('hood front header'));
    const frontWinBox = expandNamedBox((l) => l.includes('front window projecting sill'));
    const leftWinBox = expandNamedBox((l) => l.includes('left window projecting sill'));
    const rightWinBox = expandNamedBox((l) => l.includes('right window projecting sill'));

    // 1. Entry Porch Lantern + Brass Horseshoe Gable Plaque
    if (hoodBox) {
      const hoodCenter = hoodBox.getCenter(new THREE.Vector3());
      const badgeGeo = makeBeveledSlab(0.42, 0.24, 0.04, 0.01);
      const badge = new THREE.Mesh(badgeGeo, lv2GableWalnutMat);
      badge.position.set(hoodCenter.x, hoodCenter.y + 0.04, hoodBox.max.z + 0.02);
      const horseshoeGeo = new THREE.TorusGeometry(0.068, 0.014, 8, 16, Math.PI * 1.35);
      const horseshoe = new THREE.Mesh(horseshoeGeo, materials.brassAccent);
      horseshoe.position.set(hoodCenter.x, hoodCenter.y + 0.045, hoodBox.max.z + 0.045);
      horseshoe.rotation.z = Math.PI * 0.82;
      propsGroup.add(badge, horseshoe);

      const lanternX = hoodBox.max.x + 0.22;
      const wallFaceZ = frontWallBox ? frontWallBox.max.z - 0.08 : hoodBox.min.z;
      const bracketCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(lanternX, hoodBox.min.y + 0.02, wallFaceZ),
        new THREE.Vector3(lanternX, hoodBox.min.y + 0.02, wallFaceZ + 0.18),
        new THREE.Vector3(lanternX, hoodBox.min.y - 0.11, wallFaceZ + 0.21),
      ]);
      const brGeo = new THREE.TubeGeometry(bracketCurve, 8, 0.018, 6, false);
      const capGeo = new THREE.ConeGeometry(0.11, 0.09, 8);
      const glassGeo = new THREE.CylinderGeometry(0.065, 0.052, 0.15, 8);
      const bulbGeo = new THREE.SphereGeometry(0.036, 8, 8);
      const baseRingGeo = new THREE.CylinderGeometry(0.065, 0.078, 0.032, 8);

      const brMesh = new THREE.Mesh(brGeo, materials.rifleSteel);
      const cap = new THREE.Mesh(capGeo, copperMat);
      cap.position.set(lanternX, hoodBox.min.y - 0.14, wallFaceZ + 0.21);
      const glass = new THREE.Mesh(glassGeo, warmGlassMat);
      glass.position.set(lanternX, hoodBox.min.y - 0.24, wallFaceZ + 0.21);
      const bulb = new THREE.Mesh(bulbGeo, materials.fireGlow);
      bulb.position.set(lanternX, hoodBox.min.y - 0.24, wallFaceZ + 0.21);
      const baseRing = new THREE.Mesh(baseRingGeo, materials.rifleSteel);
      baseRing.position.set(lanternX, hoodBox.min.y - 0.33, wallFaceZ + 0.21);
      propsGroup.add(brMesh, cap, glass, bulb, baseRing);
    }

    // 2. Handcrafted Cedar Window Planter Boxes with Pine Sprigs & Alpine Blooms
    const addWindowPlanter = (winBox: THREE.Box3 | null, side: 'front' | 'left' | 'right') => {
      if (!winBox) return;
      const c = winBox.getCenter(new THREE.Vector3());
      const boxGroup = new THREE.Group();
      const boxW = side === 'front' ? Math.max(0.76, winBox.getSize(new THREE.Vector3()).x * 0.92) : Math.max(0.76, winBox.getSize(new THREE.Vector3()).z * 0.92);
      const troughGeo = makeBeveledSlab(boxW, 0.16, 0.19, 0.012);
      const trimGeo = makeBeveledSlab(boxW + 0.04, 0.035, 0.22, 0.008);
      const soilGeo = new THREE.BoxGeometry(boxW - 0.06, 0.04, 0.14);
      const sprigGeo = new THREE.ConeGeometry(0.055, 0.17, 6);
      const bloomGeo = new THREE.SphereGeometry(0.028, 6, 6);

      const trough = new THREE.Mesh(troughGeo, lv2GableWalnutMat);
      const topTrim = new THREE.Mesh(trimGeo, creamTrimMat);
      topTrim.position.y = 0.075;
      const soil = new THREE.Mesh(soilGeo, lv2SoilMat);
      soil.position.y = 0.065;
      boxGroup.add(trough, topTrim, soil);

      const strapGeo = makeBeveledSlab(0.03, 0.155, 0.2, 0.004);
      for (const sx of [-boxW * 0.36, boxW * 0.36]) {
        const strap = new THREE.Mesh(strapGeo, materials.rifleSteel);
        strap.position.x = sx;
        boxGroup.add(strap);
      }

      for (let i = -2; i <= 2; i++) {
        const px = i * (boxW * 0.19);
        const sp = new THREE.Mesh(sprigGeo, materials.pineFoliage);
        sp.position.set(px, 0.14, (i % 2 === 0 ? 1 : -1) * 0.015);
        sp.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.14;
        boxGroup.add(sp);

        const bl = new THREE.Mesh(bloomGeo, i % 2 === 0 ? lv2HeatherBloomMat : materials.brassAccent);
        bl.position.set(px + 0.03, 0.17, 0.032);
        boxGroup.add(bl);
      }

      if (side === 'front') {
        boxGroup.position.set(c.x, winBox.min.y - 0.11, winBox.max.z + 0.07);
      } else if (side === 'left') {
        boxGroup.rotation.y = -Math.PI * 0.5;
        boxGroup.position.set(winBox.min.x - 0.07, winBox.min.y - 0.11, c.z);
      } else {
        boxGroup.rotation.y = Math.PI * 0.5;
        boxGroup.position.set(winBox.max.x + 0.07, winBox.min.y - 0.11, c.z);
      }
      propsGroup.add(boxGroup);
    };

    addWindowPlanter(frontWinBox, 'front');
    addWindowPlanter(leftWinBox, 'left');
    addWindowPlanter(rightWinBox, 'right');

    // 3. Forged Iron Split-Firewood Rack under Front Eave
    if (foundBox) {
      const rackGroup = new THREE.Group();
      const baseRailGeo = makeBeveledSlab(1.18, 0.06, 0.34, 0.008);
      const sidePostGeo = makeBeveledSlab(0.045, 0.68, 0.34, 0.006);
      const logGeo = new THREE.CylinderGeometry(0.062, 0.068, 0.42, 7);
      logGeo.rotateX(Math.PI / 2);

      const rackBase = new THREE.Mesh(baseRailGeo, materials.rifleSteel);
      rackBase.position.y = 0.03;
      rackGroup.add(rackBase);
      for (const sx of [-0.57, 0.57]) {
        const upright = new THREE.Mesh(sidePostGeo, materials.rifleSteel);
        upright.position.set(sx, 0.36, 0);
        rackGroup.add(upright);
      }
      const rows = [
        { y: 0.13, count: 6 },
        { y: 0.25, count: 5 },
        { y: 0.37, count: 5 },
        { y: 0.48, count: 3 },
      ];
      rows.forEach((row, rIdx) => {
        for (let i = 0; i < row.count; i++) {
          const lx = -((row.count - 1) * 0.16) * 0.5 + i * 0.16 + (rIdx % 2 === 0 ? 0.02 : -0.02);
          const log = new THREE.Mesh(logGeo, (i + rIdx) % 2 === 0 ? materials.cedarWood : materials.oakBark);
          log.position.set(lx, row.y, 0.01);
          log.rotation.z = ((i + rIdx) % 3 - 1) * 0.18;
          rackGroup.add(log);
        }
      });

      const rackX = foundBox.min.x + 0.85;
      const rackZ = foundBox.max.z + 0.24;
      rackGroup.position.set(rackX, 0, rackZ);
      propsGroup.add(rackGroup);
    }

    // 4. Galvanized Water Bucket + Coiled Hemp Climbing Rope on Front Stoop
    if (stoopBox) {
      const bucketPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.11, 0),
        new THREE.Vector2(0.145, 0.25),
        new THREE.Vector2(0.152, 0.26),
        new THREE.Vector2(0.142, 0.26),
        new THREE.Vector2(0.105, 0.02),
        new THREE.Vector2(0, 0.02),
      ];
      const bucketGeo = new THREE.LatheGeometry(bucketPts, 14);
      const bailGeo = new THREE.TorusGeometry(0.145, 0.008, 6, 16, Math.PI);
      const ropeGeo = new THREE.TorusGeometry(0.125, 0.026, 7, 18);
      ropeGeo.rotateX(Math.PI / 2);

      const bx = stoopBox.min.x + 0.24;
      const by = stoopBox.max.y;
      const bz = stoopBox.max.z - 0.24;

      const bucket = new THREE.Mesh(bucketGeo, zincIceMat);
      bucket.position.set(bx, by, bz);
      const bail = new THREE.Mesh(bailGeo, materials.rifleSteel);
      bail.position.set(bx, by + 0.25, bz);
      bail.rotation.z = 0.25;
      propsGroup.add(bucket, bail);

      const rx = stoopBox.max.x - 0.26;
      for (let cIdx = 0; cIdx < 3; cIdx++) {
        const coil = new THREE.Mesh(ropeGeo, materials.canvasTent);
        coil.position.set(rx, by + 0.026 + cIdx * 0.044, bz + (cIdx === 1 ? 0.01 : 0));
        coil.scale.setScalar(1 - cIdx * 0.09);
        propsGroup.add(coil);
      }
    }

    wrapper.add(propsGroup);
  };

  const recolorHouseExterior = (modelRoot: THREE.Object3D, level: number, worldScale: number) => {
    const processedGeos = new WeakSet<THREE.BufferGeometry>();
    const replacedMats = new Set<THREE.Material>();

    modelRoot.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      if (mesh.geometry) {
        ensureWorldBoxUVs(mesh.geometry, worldScale, processedGeos);
      }

      const oldMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of oldMats) {
        if (m && !sharedHousePaletteMaterials.has(m)) {
          replacedMats.add(m);
        }
      }

      const label = getSemanticLabel(mesh, modelRoot);
      mesh.material = pickHousePartMaterial(label, level);
    });

    replacedMats.forEach((m) => m.dispose());
  };

  const collectDisposables = (obj: THREE.Object3D) => {
    const seen = new Set<object>();
    const track = (d: { dispose?: () => void } | null | undefined) => {
      if (d && typeof d.dispose === 'function' && !seen.has(d)) {
        seen.add(d);
        houseDisposables.push(d as { dispose: () => void });
      }
    };
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = !isSoftwareGl;
      mesh.receiveShadow = true;
      track(mesh.geometry);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat || sharedHousePaletteMaterials.has(mat)) continue;
        track(mat);
        const std = mat as THREE.MeshStandardMaterial;
        track(std.map);
        track(std.normalMap);
        track(std.roughnessMap);
        track(std.metalnessMap);
        track(std.aoMap);
        track(std.emissiveMap);
      }
    });
  };

  const syncHouseVisibility = (level: number) => {
    houseModels.forEach((grp, lvl) => {
      grp.visible = lvl === level;
    });
  };

  const buildYukonHouseExterior = (level: number): THREE.Group => {
    const wrapper = new THREE.Group();
    const g = new THREE.Group();
    wrapper.add(g);

    if (level === 1) {
      // YUKON LV 1: Arctic Expedition Dome Tent (geodesic frost-canvas shelter on sled skids)
      const w = 4.6;
      const d = 5.4;
      const hw = w * 0.5;
      const hd = d * 0.5;
      const skidGeo = makeBeveledSlab(0.22, 0.18, d + 0.85, 0.02);
      for (const sx of [-hw + 0.25, hw - 0.25]) {
        const skid = new THREE.Mesh(skidGeo, materials.frostTimber);
        skid.position.set(sx, 0.09, 0);
        g.add(skid);
      }
      const deckGeo = makeBeveledSlab(w, 0.12, d, 0.02);
      const deck = new THREE.Mesh(deckGeo, materials.frostTimber);
      deck.position.set(0, 0.24, 0);
      g.add(deck);

      // Arched Geodesic Dome Shell + Multi-Layered Crown Snowdrift Blanket
      const archShape = new THREE.Shape();
      archShape.moveTo(-hw, 0);
      archShape.quadraticCurveTo(-hw * 0.96, 1.95, 0, 2.95);
      archShape.quadraticCurveTo(hw * 0.96, 1.95, hw, 0);
      archShape.closePath();
      const domeGeo = new THREE.ExtrudeGeometry(archShape, { depth: d - 0.15, bevelEnabled: false });
      domeGeo.translate(0, 0.28, -hd + 0.075);
      const dome = new THREE.Mesh(domeGeo, yukonDomeCanvasMat);
      g.add(dome);

      // Exterior frost-blue expedition frame ribs & thick layered perimeter snowdrift skirt + crest pillows
      for (const rz of [-hd + 0.1, -0.8, 0.8, hd - 0.1]) {
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-hw - 0.04, 0.28, rz),
          new THREE.Vector3(-hw * 0.72, 2.05, rz),
          new THREE.Vector3(0, 3.25, rz),
          new THREE.Vector3(hw * 0.72, 2.05, rz),
          new THREE.Vector3(hw + 0.04, 0.28, rz),
        ]);
        const ribGeo = new THREE.TubeGeometry(ribCurve, 12, 0.055, 7, false);
        g.add(new THREE.Mesh(ribGeo, materials.galvanizedZinc));
      }
      const skirtGeo = makeBeveledSlab(w + 0.65, 0.28, d + 0.55, 0.06);
      const skirt = new THREE.Mesh(skirtGeo, yukonSnowLayerMat);
      skirt.position.set(0, 0.12, 0);
      g.add(skirt);
      addYukonSnowCap(g, 1.38, 0.26, d * 0.44, 0, 3.16, 0, houseDisposables);
      addYukonSnowCap(g, 0.85, 0.2, 0.95, -1.1, 2.48, 0.8, houseDisposables);
      addYukonSnowCap(g, 0.85, 0.2, 0.95, 1.1, 2.48, -0.7, houseDisposables);

      // Storm-flap zippered vestibule entry & brass stovepipe + vestibule snow pillow
      const vestGeo = makeBeveledSlab(1.55, 1.95, 0.58, 0.04);
      const vest = new THREE.Mesh(vestGeo, materials.snowWhiteFur);
      vest.position.set(0, 1.24, hd + 0.12);
      addYukonSnowCap(g, 0.85, 0.18, 0.42, 0, 2.22, hd + 0.12, houseDisposables);
      const flapGeo = makeBeveledSlab(1.12, 1.65, 0.08, 0.02);
      const flap = new THREE.Mesh(flapGeo, darkSlateWallMat);
      flap.position.set(0, 1.12, hd + 0.4);
      const stovePipeGeo = new THREE.CylinderGeometry(0.085, 0.1, 1.4, 8);
      const stovePipe = new THREE.Mesh(stovePipeGeo, materials.brassAccent);
      stovePipe.position.set(-1.1, 3.05, -0.4);
      g.add(vest, flap, stovePipe);
    } else if (level === 2) {
      // YUKON LV 2: Nordic Steep A-Frame Cabin (dramatic 60° slate/galvanized A-frame triangle plunging to basalt plinth)
      const w = 6.2;
      const d = 6.8;
      const hw = w * 0.5;
      const hd = d * 0.5;
      const plinthGeo = makeBeveledSlab(w + 0.45, 0.45, d + 1.15, 0.04);
      const plinth = new THREE.Mesh(plinthGeo, stoneMasonryMat);
      plinth.position.set(0, 0.225, 0.35);
      g.add(plinth);

      // Frosted silver-spruce triangular front & back gable core
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-hw + 0.25, 0.45);
      gableShape.lineTo(0, 5.25);
      gableShape.lineTo(hw - 0.25, 0.45);
      gableShape.closePath();
      const bodyGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d, bevelEnabled: false });
      bodyGeo.translate(0, 0, -hd);
      const body = new THREE.Mesh(bodyGeo, materials.frostTimber);
      g.add(body);

      // Steep 60-degree A-frame galvanized zinc roof panels + Multi-layer snow blankets, drift pillows, eave snow rolls & icicles
      const slopeRun = hw + 0.32;
      const slopeRise = 5.45 - 0.25;
      const slopeLen = Math.hypot(slopeRun, slopeRise);
      const slopeAng = Math.atan2(slopeRise, slopeRun);
      const panelGeo = makeBeveledSlab(slopeLen, 0.16, d + 0.72, 0.02);
      const snowDriftGeo = makeBeveledSlab(slopeLen * 0.94, 0.15, d + 0.68, 0.04);
      const icicleGeo = new THREE.ConeGeometry(0.036, 0.26, 5);
      for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(panelGeo, tinRoofMat);
        panel.position.set(side * slopeRun * 0.5, (5.45 + 0.25) * 0.5, 0);
        panel.rotation.z = -side * slopeAng;
        const snow = new THREE.Mesh(snowDriftGeo, yukonSnowLayerMat);
        snow.position.set(side * slopeRun * 0.52, (5.45 + 0.25) * 0.5 + 0.14, 0);
        snow.rotation.z = -side * slopeAng;
        g.add(panel, snow);

        for (const pz of [-d * 0.28, 0.2, d * 0.28]) {
          addYukonSnowCap(g, 0.72, 0.18, 0.95, side * slopeRun * 0.68, 1.95, pz, houseDisposables);
        }
        for (let zi = -d * 0.42; zi <= d * 0.44; zi += 0.44) {
          const ic = new THREE.Mesh(icicleGeo, icicleMat);
          ic.position.set(side * (hw + 0.28), 0.38, zi);
          ic.rotation.x = Math.PI;
          g.add(ic);
        }
      }
      addYukonSnowCap(g, 0.42, 0.2, d * 0.48, 0, 5.56, 0, houseDisposables);

      // Tall Basalt Stone Chimney + Snow Collar + Warm Upper Triangle Gable Windows + Porch Entry
      const chimGeo = makeBeveledSlab(0.82, 5.4, 0.82, 0.03);
      const chim = new THREE.Mesh(chimGeo, stoneMasonryMat);
      chim.position.set(-1.35, 2.8, -1.6);
      addYukonSnowCap(g, 0.48, 0.14, 0.48, -1.35, 5.52, -1.6, houseDisposables);
      const door = buildHeavyEntryDoor(1.18, 2.08, darkSlateWallMat, materials.frostTimber, materials, houseDisposables, warmGlassMat);
      door.position.set(0, 0.45, hd + 0.02);
      const loftWin = buildFramedWindow(1.15, 0.92, materials.frostTimber, warmGlassMat, houseDisposables, true, darkSlateWallMat);
      loftWin.position.set(0, 3.2, hd + 0.02);
      const lowerWin = buildFramedWindow(0.88, 0.96, materials.frostTimber, warmGlassMat, houseDisposables, true, darkSlateWallMat);
      lowerWin.position.set(-1.32, 1.35, hd + 0.02);
      g.add(chim, door, loftWin, lowerWin);
      buildLanternFixture(0.95, 2.05, hd + 0.18, g);

      // Stacked split birch firewood rack under front eave
      const logGeo = new THREE.CylinderGeometry(0.06, 0.065, 0.42, 7);
      logGeo.rotateX(Math.PI / 2);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4 - (r % 2); c++) {
          const lg = new THREE.Mesh(logGeo, materials.birchBark);
          lg.position.set(1.25 + c * 0.15, 0.56 + r * 0.12, hd + 0.28);
          g.add(lg);
        }
      }
    } else if (level === 3) {
      // YUKON LV 3: Klondike Clerestory Timber Hall (silver-spruce timber hall + raised clerestory monitor gable)
      const w = 7.4;
      const d = 7.2;
      const hw = w * 0.5;
      const hd = d * 0.5;
      const wallH = 3.1;
      const plinthGeo = makeBeveledSlab(w + 0.35, 0.48, d + 1.45, 0.04);
      const plinth = new THREE.Mesh(plinthGeo, stoneMasonryMat);
      plinth.position.set(0, 0.24, 0.48);
      g.add(plinth);

      const wallGeo = makeBeveledSlab(w, wallH, d, 0.03);
      const walls = new THREE.Mesh(wallGeo, materials.frostTimber);
      walls.position.set(0, 0.48 + wallH * 0.5, 0);
      g.add(walls);

      // Main galvanized roof + multi-layer snow cap + raised clerestory dormer monitor snow
      g.add(
        buildEnclosedGableRoof(w, d, 0.48 + wallH, 5.25, tinRoofMat, materials.frostTimber, materials.galvanizedZinc, houseDisposables, !isSoftwareGl)
      );
      addYukonSnowAndIcicles(g, w, d, 0.48 + wallH, 5.25, houseDisposables);

      const monGroup = new THREE.Group();
      monGroup.position.set(0, 0, 0.6);
      const monWallGeo = makeBeveledSlab(3.4, 1.3, 3.2, 0.02);
      const monWall = new THREE.Mesh(monWallGeo, darkSlateWallMat);
      monWall.position.set(0, 4.95, 0);
      monGroup.add(monWall);
      monGroup.add(
        buildEnclosedGableRoof(3.4, 3.2, 5.6, 6.45, tinRoofMat, materials.frostTimber, materials.galvanizedZinc, houseDisposables, !isSoftwareGl)
      );
      addYukonSnowAndIcicles(monGroup, 3.4, 3.2, 5.6, 6.45, houseDisposables);
      const monWin = buildFramedWindow(1.9, 0.72, materials.frostTimber, warmGlassMat, houseDisposables, false);
      monWin.position.set(0, 5.08, 1.62);
      monGroup.add(monWin);
      g.add(monGroup);

      // Covered Veranda Porch + Snow & Icicles + Twin Lanterns + Basalt Chimney
      const porchRoofGeo = makeBeveledSlab(w + 0.3, 0.14, 1.65, 0.02);
      const porchRoof = new THREE.Mesh(porchRoofGeo, tinRoofMat);
      porchRoof.position.set(0, 2.95, hd + 0.78);
      porchRoof.rotation.x = 0.16;
      addYukonMonoSlopeSnowAndIcicles(g, w + 0.25, 1.6, 2.95, hd + 0.78, 0.16, houseDisposables);
      const postGeo = makeBeveledSlab(0.22, 2.48, 0.22, 0.02);
      for (const px of [-hw + 0.45, -1.1, 1.1, hw - 0.45]) {
        const post = new THREE.Mesh(postGeo, materials.frostTimber);
        post.position.set(px, 1.72, hd + 1.38);
        g.add(post);
      }
      const chimGeo = makeBeveledSlab(0.98, 5.8, 0.98, 0.03);
      const chim = new THREE.Mesh(chimGeo, stoneMasonryMat);
      chim.position.set(-hw + 0.65, 3.0, -1.35);
      addYukonSnowCap(g, 0.56, 0.14, 0.56, -hw + 0.65, 5.92, -1.35, houseDisposables);
      const door = buildHeavyEntryDoor(1.32, 2.25, darkSlateWallMat, materials.frostTimber, materials, houseDisposables, warmGlassMat);
      door.position.set(0, 0.48, hd + 0.02);
      g.add(porchRoof, chim, door);
      for (const wx of [-2.2, 2.2]) {
        const win = buildFramedWindow(1.18, 1.15, materials.frostTimber, warmGlassMat, houseDisposables, true, darkSlateWallMat);
        win.position.set(wx, 1.85, hd + 0.02);
        g.add(win);
      }
      buildLanternFixture(-1.05, 2.38, hd + 1.38, g);
      buildLanternFixture(1.05, 2.38, hd + 1.38, g);
    } else {
      // YUKON LV 4: Glacier Crest Basalt Manor (grand two-story basalt masonry & galvanized-zinc alpine hall with cupola)
      const w = 8.8;
      const d = 8.0;
      const hw = w * 0.5;
      const hd = d * 0.5;
      const wallH = 4.35;
      const plinthGeo = makeBeveledSlab(w + 0.5, 0.58, d + 1.8, 0.04);
      const plinth = new THREE.Mesh(plinthGeo, stoneMasonryMat);
      plinth.position.set(0, 0.29, 0.65);
      g.add(plinth);

      // First-story Basalt Masonry + Upper Silver-Spruce Half-Timber Hall
      const lowerWallGeo = makeBeveledSlab(w, 2.2, d, 0.03);
      const lowerWalls = new THREE.Mesh(lowerWallGeo, stoneMasonryMat);
      lowerWalls.position.set(0, 0.58 + 1.1, 0);
      const upperWallGeo = makeBeveledSlab(w - 0.12, 2.15, d - 0.12, 0.03);
      const upperWalls = new THREE.Mesh(upperWallGeo, darkSlateWallMat);
      upperWalls.position.set(0, 0.58 + 2.2 + 1.075, 0);
      g.add(lowerWalls, upperWalls);

      g.add(
        buildEnclosedGableRoof(w, d, 0.58 + wallH, 6.95, tinRoofMat, materials.frostTimber, copperMat, houseDisposables, !isSoftwareGl)
      );
      addYukonSnowAndIcicles(g, w, d, 0.58 + wallH, 6.95, houseDisposables);

      // Central Octagonal Observation Cupola + Snow-Capped Copper Spire
      const cupBaseGeo = new THREE.CylinderGeometry(1.05, 1.15, 1.35, 8);
      const cupGlassGeo = new THREE.CylinderGeometry(0.86, 0.86, 0.65, 8);
      const cupRoofGeo = new THREE.ConeGeometry(1.25, 1.1, 8);
      const cupSnowGeo = new THREE.ConeGeometry(1.22, 0.36, 8);
      const cupBase = new THREE.Mesh(cupBaseGeo, materials.frostTimber);
      cupBase.position.set(0, 7.1, 0);
      const cupGlass = new THREE.Mesh(cupGlassGeo, warmGlassMat);
      cupGlass.position.set(0, 7.35, 0);
      const cupRoof = new THREE.Mesh(cupRoofGeo, copperMat);
      cupRoof.position.set(0, 8.28, 0);
      const cupSnow = new THREE.Mesh(cupSnowGeo, yukonSnowLayerMat);
      cupSnow.position.set(0, 8.66, 0);
      g.add(cupBase, cupGlass, cupRoof, cupSnow);

      // Twin Towering Basalt Chimneys + Snow Caps + Grand Covered Veranda
      const chimGeo = makeBeveledSlab(1.05, 7.6, 1.05, 0.03);
      for (const side of [-1, 1]) {
        const ch = new THREE.Mesh(chimGeo, stoneMasonryMat);
        ch.position.set(side * (hw - 0.45), 3.9, -1.2);
        g.add(ch);
        addYukonSnowCap(g, 0.6, 0.14, 0.6, side * (hw - 0.45), 7.72, -1.2, houseDisposables);
      }

      const verandaRoofGeo = makeBeveledSlab(w + 0.55, 0.16, 1.95, 0.02);
      const verandaRoof = new THREE.Mesh(verandaRoofGeo, tinRoofMat);
      verandaRoof.position.set(0, 3.2, hd + 0.92);
      verandaRoof.rotation.x = 0.16;
      g.add(verandaRoof);
      addYukonMonoSlopeSnowAndIcicles(g, w + 0.5, 1.9, 3.2, hd + 0.92, 0.16, houseDisposables);
      const colGeo = new THREE.CylinderGeometry(0.14, 0.17, 2.75, 10);
      for (const px of [-hw + 0.4, -2.15, -1.0, 1.0, 2.15, hw - 0.4]) {
        const col = new THREE.Mesh(colGeo, materials.frostTimber);
        col.position.set(px, 1.92, hd + 1.62);
        g.add(col);
      }

      const door = buildHeavyEntryDoor(1.55, 2.45, materials.frostTimber, materials.brassAccent, materials, houseDisposables, warmGlassMat);
      door.position.set(0, 0.58, hd + 0.02);
      g.add(door);

      for (const wx of [-2.75, 2.75]) {
        const lowerW = buildFramedWindow(1.38, 1.32, materials.frostTimber, warmGlassMat, houseDisposables, true, darkSlateWallMat);
        lowerW.position.set(wx, 1.82, hd + 0.02);
        const upperW = buildFramedWindow(1.25, 1.18, materials.frostTimber, warmGlassMat, houseDisposables, true, darkSlateWallMat);
        upperW.position.set(wx, 3.85, hd + 0.02);
        g.add(lowerW, upperW);
      }
      const centerUpperW = buildFramedWindow(1.55, 1.12, materials.frostTimber, warmGlassMat, houseDisposables, true, darkSlateWallMat);
      centerUpperW.position.set(0, 3.95, hd + 0.02);
      g.add(centerUpperW);
      buildLanternFixture(-1.0, 2.65, hd + 1.62, g);
      buildLanternFixture(1.0, 2.65, hd + 1.62, g);
    }

    return wrapper;
  };

  const ensureHouseModelLoaded = (level: number) => {
    const clampedLevel = THREE.MathUtils.clamp(level, 1, 4);
    if (houseLoadStarted.has(clampedLevel)) return;
    houseLoadStarted.add(clampedLevel);

    if (isYukon) {
      const wrapper = buildYukonHouseExterior(clampedLevel);
      mergeStaticGroupMeshes(wrapper, houseDisposables);
      collectDisposables(wrapper);
      wrapper.visible = clampedLevel === builtHouseLevel;
      houseModels.set(clampedLevel, wrapper);
      houseHolder.add(wrapper);
      return;
    }

    const url = HOUSE_GLB_URLS[clampedLevel] ?? '/1.glb';
    gltfLoader.load(
      url,
      (gltf) => {
        const modelRoot = gltf.scene;
        // CAD-exported house GLBs are Z-up with front entrance facing -Y; rotate to Y-up facing +Z
        modelRoot.rotation.x = -Math.PI / 2;
        modelRoot.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(modelRoot);
        const size = box.getSize(new THREE.Vector3());
        const wasMillimeters = size.y > 40;
        const worldScale = wasMillimeters ? 0.001 : 1.0;
        if (wasMillimeters) {
          modelRoot.scale.multiplyScalar(0.001);
          modelRoot.updateMatrixWorld(true);
          box.setFromObject(modelRoot);
        }

        const center = box.getCenter(new THREE.Vector3());
        modelRoot.position.x -= center.x;
        modelRoot.position.z -= center.z;
        // Keep floor origin aligned at y = 0 (preserves buried tent stakes on 1.glb and stone plinth base on 2-4.glb)
        modelRoot.position.y -= 0.01;

        const wrapper = new THREE.Group();
        wrapper.add(modelRoot);

        if (disposed) {
          wrapper.traverse((child) => {
            const mesh = child as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.geometry?.dispose?.();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => m?.dispose?.());
          });
          return;
        }

        recolorHouseExterior(modelRoot, clampedLevel, worldScale);
        if (clampedLevel === 2) {
          decorateLevel2CabinExterior(wrapper, modelRoot);
        }
        mergeStaticGroupMeshes(wrapper, houseDisposables);
        collectDisposables(wrapper);
        wrapper.visible = clampedLevel === builtHouseLevel;
        houseModels.set(clampedLevel, wrapper);
        houseHolder.add(wrapper);
      },
      undefined,
      (err) => {
        console.warn(`Failed to load house model ${url}:`, err);
      }
    );
  };

  // Preload all 4 house upgrade tiers immediately (GLB for Timberline, custom Klondike/Nordic builds for Yukon Divide)
  [1, 2, 3, 4].forEach((lvl) => ensureHouseModelLoaded(lvl));

  scene.add(root);

  return {
    group: root,
    obstacles,
    checkNearbyStation: (playerX, playerZ) => {
      let best: { id: CampStationId; d: number } | null = null;
      for (const a of stationAnchors) {
        const d = Math.hypot(playerX - a.x, playerZ - a.z);
        if (d <= a.interactRadius && (!best || d < best.d)) {
          best = { id: a.id, d };
        }
      }
      return best ? best.id : null;
    },
    update: (dt, elapsed, houseLevel, _placedMounts) => {
      // Animate blazing campfire flames & rising sparks
      for (let i = 0; i < flameMeshes.length; i++) {
        const fm = flameMeshes[i];
        const flicker = 0.86 + Math.sin(elapsed * 11 + i * 2.1) * 0.22;
        fm.scale.set(0.9 + Math.cos(elapsed * 8 + i) * 0.14, flicker, 1);
        fm.rotation.z = Math.sin(elapsed * 7 + i * 1.4) * 0.14;
      }
      fireLight.intensity = 3.8 + Math.sin(elapsed * 13) * 0.65 + Math.cos(elapsed * 21) * 0.35;

      const spAttr = sparkGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        let sy = spAttr.getY(i) + dt * (1.25 + (i % 4) * 0.25);
        let sx = spAttr.getX(i) + Math.sin(elapsed * 3 + i) * dt * 0.22;
        if (sy > 3.5) {
          sy = 0.35;
          sx = (Math.random() - 0.5) * 0.7;
        }
        spAttr.setXY(i, sx, sy);
      }
      spAttr.needsUpdate = true;

      const targetLevel = THREE.MathUtils.clamp(houseLevel, 1, 4);
      if (targetLevel !== builtHouseLevel) {
        builtHouseLevel = targetLevel;
        ensureHouseModelLoaded(targetLevel);
        syncHouseVisibility(targetLevel);
      }
    },
    dispose: () => {
      disposed = true;
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
      houseDisposables.forEach((d) => d.dispose());
      houseModels.clear();
    },
  };
}
