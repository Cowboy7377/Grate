import * as THREE from 'three';
import { VehicleSpecId } from '../types/game';
import { MaterialLibrary } from './materials';
import {
  InteriorStyleId,
  makeCrateBarrelCluster,
  makeWallSkiDisplay,
  makeWallSconce,
  makeWovenWallTapestry,
} from './interiorDecor';
import { makeBeveledSlab, makeShopSignTexture } from './shopArchitecture';

export interface AmphibiousWheelPod {
  pivot: THREE.Group;
  side: -1 | 1;
  baseX: number;
  baseY: number;
}

export interface AmphibiousRigParts {
  bodyLift: THREE.Group;
  wheelPods: AmphibiousWheelPod[];
  frontSteerPivots: THREE.Object3D[];
  wheels: THREE.Object3D[];
  leftPontoon: THREE.Group;
  rightPontoon: THREE.Group;
  bowPlate: THREE.Group;
  sternDrive: THREE.Group;
  propellers: THREE.Object3D[];
  leftRail: THREE.Group;
  rightRail: THREE.Group;
  pennant: THREE.Group;
}

interface AmphibiousPalette {
  primaryHex: number;
  secondaryHex: number;
  accentHex: number;
  deckHex: number;
  trimHex: number;
  signBg: string;
  signBorder: string;
  signText: string;
  title: string;
  subtitle: string;
  tapestryStyle: InteriorStyleId;
  hasSkis: boolean;
  hasBambooCanopy: boolean;
  hasIceRam: boolean;
  hasAlpineTruss: boolean;
  roughness: number;
  metalness: number;
}

const AMPHIBIOUS_PALETTES: Record<string, AmphibiousPalette> = {
  timberline_amphibian: {
    primaryHex: 0x355037, // deep cedar forest green
    secondaryHex: 0x7d4b27, // warm Western red cedar
    accentHex: 0xc98c3e, // brushed brass/amber
    deckHex: 0x9b6434, // honey cedar planking
    trimHex: 0x452b18, // dark walnut trim
    signBg: '#243625',
    signBorder: '#c98c3e',
    signText: '#f4e6c9',
    title: 'TRAIL-SKIFF',
    subtitle: 'TIMBERLINE AMPHIBIAN',
    tapestryStyle: 'timberline',
    hasSkis: false,
    hasBambooCanopy: false,
    hasIceRam: false,
    hasAlpineTruss: false,
    roughness: 0.42,
    metalness: 0.24,
  },
  yukon_amphibian: {
    primaryHex: 0xd9e4ec, // expedition frost white
    secondaryHex: 0xd95f22, // rescue orange
    accentHex: 0x3a4d5f, // arctic slate
    deckHex: 0x8b6c4a, // weathered spruce deck
    trimHex: 0x26323d, // gunmetal iron
    signBg: '#233240',
    signBorder: '#d95f22',
    signText: '#f2f7fa',
    title: 'ICE-BREAKER',
    subtitle: 'YUKON AMPHIBIAN',
    tapestryStyle: 'yukon',
    hasSkis: true,
    hasBambooCanopy: false,
    hasIceRam: true,
    hasAlpineTruss: false,
    roughness: 0.34,
    metalness: 0.28,
  },
  tian_shan_amphibian: {
    primaryHex: 0x165e4b, // lacquered emerald-jade
    secondaryHex: 0x9e2a20, // silk-road crimson
    accentHex: 0xd4a44d, // antique gold
    deckHex: 0xb08a4c, // warm bamboo teak
    trimHex: 0x4b2a19, // dark rosewood
    signBg: '#124437',
    signBorder: '#d4a44d',
    signText: '#fbf0d2',
    title: 'RIVER-CARAVAN',
    subtitle: 'TIAN SHAN AMPHIBIAN',
    tapestryStyle: 'tian_shan',
    hasSkis: false,
    hasBambooCanopy: true,
    hasIceRam: false,
    hasAlpineTruss: false,
    roughness: 0.3,
    metalness: 0.24,
  },
  thunderhead_amphibian: {
    primaryHex: 0x2b343f, // storm obsidian steel
    secondaryHex: 0x99522d, // alpine weathered copper
    accentHex: 0x5d82a6, // glacier storm blue
    deckHex: 0x6f5236, // smoked alpine oak
    trimHex: 0x1c2128, // forged iron
    signBg: '#1f2630',
    signBorder: '#b0693e',
    signText: '#eef2f5',
    title: 'PEAK-ARK',
    subtitle: 'THUNDERHEAD AMPHIBIAN',
    tapestryStyle: 'thunderhead',
    hasSkis: false,
    hasBambooCanopy: false,
    hasIceRam: false,
    hasAlpineTruss: true,
    roughness: 0.34,
    metalness: 0.44,
  },
};

function buildAmphibiousHullGeometry(
  disposables: Array<{ dispose: () => void }>
): THREE.BufferGeometry {
  // Tapered chined boat-truck body running from z = -1.95 (bow) to +2.25 (stern)
  const shape = new THREE.Shape();
  shape.moveTo(-0.74, 2.25);
  shape.lineTo(0.74, 2.25);
  shape.lineTo(0.8, 0.35);
  shape.lineTo(0.78, -1.05);
  shape.quadraticCurveTo(0.68, -1.68, 0.32, -1.96);
  shape.lineTo(-0.32, -1.96);
  shape.quadraticCurveTo(-0.68, -1.68, -0.78, -1.05);
  shape.lineTo(-0.8, 0.35);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.78, 0);
  disposables.push(geo);
  return geo;
}

function buildPontoonGeometry(
  disposables: Array<{ dispose: () => void }>
): THREE.BufferGeometry {
  // Sculpted catamaran pontoon sponson, pointing along -Z
  const pts = [
    new THREE.Vector2(0.01, -2.02),
    new THREE.Vector2(0.11, -1.78),
    new THREE.Vector2(0.18, -1.35),
    new THREE.Vector2(0.21, -0.5),
    new THREE.Vector2(0.21, 1.45),
    new THREE.Vector2(0.18, 1.98),
    new THREE.Vector2(0.11, 2.18),
    new THREE.Vector2(0.01, 2.24),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.rotateX(Math.PI / 2);
  geo.scale(0.95, 0.78, 1.0);
  disposables.push(geo);
  return geo;
}

function buildOffroadWheelMesh(
  tireGeo: THREE.BufferGeometry,
  rimGeo: THREE.BufferGeometry,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  accentMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  const rim = new THREE.Mesh(rimGeo, rimMat);
  const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.3, 8);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, accentMat);
  wheel.add(tire, rim, hub);
  disposables.push(hubGeo);
  return wheel;
}

export function buildAmphibiousVehicleModel(
  specId: VehicleSpecId,
  materials: MaterialLibrary,
  tireMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; rig: AmphibiousRigParts } {
  const pal = AMPHIBIOUS_PALETTES[specId] ?? AMPHIBIOUS_PALETTES.timberline_amphibian;

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: pal.primaryHex,
    roughness: pal.roughness,
    metalness: pal.metalness,
    clearcoat: 0.48,
    clearcoatRoughness: 0.25,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: pal.secondaryHex,
    roughness: 0.38,
    metalness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accentHex,
    roughness: 0.32,
    metalness: 0.56,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: pal.deckHex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trimHex,
    roughness: 0.65,
    metalness: 0.2,
  });
  const canvasMat = new THREE.MeshStandardMaterial({
    color: 0xc8ba9b,
    roughness: 0.92,
    metalness: 0.0,
  });
  const navRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const navGreenMat = new THREE.MeshBasicMaterial({ color: 0x34c759 });
  disposables.push(
    primaryMat,
    secondaryMat,
    accentMat,
    deckMat,
    trimMat,
    canvasMat,
    navRedMat,
    navGreenMat
  );

  const root = new THREE.Group();
  const bodyLift = new THREE.Group();
  root.add(bodyLift);

  // =========================================================================
  // 1. CORE CHINED BOAT-TRUCK HULL (same colors in Land & Boat mode)
  // =========================================================================
  const hullGeo = buildAmphibiousHullGeometry(disposables);
  const hullMesh = new THREE.Mesh(hullGeo, primaryMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  bodyLift.add(hullMesh);

  // Bold secondary waterline / beltline accent stripe wrapping sides
  const stripeGeo = makeBeveledSlab(1.68, 0.1, 3.65, 0.015);
  const stripe = new THREE.Mesh(stripeGeo, secondaryMat);
  stripe.position.set(0, 0.62, 0.32);
  bodyLift.add(stripe);
  disposables.push(stripeGeo);

  // Lower sealed steel keel belly pan
  const bellyGeo = makeBeveledSlab(1.22, 0.18, 3.5, 0.03);
  const belly = new THREE.Mesh(bellyGeo, trimMat);
  belly.position.set(0, 0.28, 0.25);
  bodyLift.add(belly);
  disposables.push(bellyGeo);

  // House-kit timber planked cargo deck (generous open rear bay for 7 Big / 21 Small)
  const deckGeo = makeBeveledSlab(1.42, 0.07, 2.25, 0.016);
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, 0.84, 1.06);
  deck.receiveShadow = true;
  bodyLift.add(deck);
  disposables.push(deckGeo);

  // Deck planking battens for tactile lodge craftsmanship
  const slatGeo = new THREE.BoxGeometry(0.06, 0.02, 2.16);
  disposables.push(slatGeo);
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(slatGeo, i % 2 === 0 ? trimMat : secondaryMat);
    slat.position.set(i * 0.2, 0.88, 1.06);
    bodyLift.add(slat);
  }

  // Forward cockpit floor & raised timber helm deck
  const helmFloorGeo = makeBeveledSlab(1.38, 0.06, 1.4, 0.014);
  const helmFloor = new THREE.Mesh(helmFloorGeo, deckMat);
  helmFloor.position.set(0, 0.84, -0.78);
  bodyLift.add(helmFloor);
  disposables.push(helmFloorGeo);

  // Raised cabin bulkhead / hood cowl
  const hoodGeo = makeBeveledSlab(1.32, 0.34, 0.92, 0.04);
  const hood = new THREE.Mesh(hoodGeo, primaryMat);
  hood.position.set(0, 0.98, -1.32);
  hood.castShadow = true;
  bodyLift.add(hood);
  disposables.push(hoodGeo);

  // Brass/accent hood stripe & louvered grille
  const hoodTrimGeo = makeBeveledSlab(0.56, 0.05, 0.84, 0.012);
  const hoodTrim = new THREE.Mesh(hoodTrimGeo, secondaryMat);
  hoodTrim.position.set(0, 1.155, -1.32);
  bodyLift.add(hoodTrim);
  disposables.push(hoodTrimGeo);

  // Twin recessed headlamps
  const lampRingGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12);
  lampRingGeo.rotateX(Math.PI / 2);
  const lensGeo = new THREE.CircleGeometry(0.072, 12);
  lensGeo.rotateY(Math.PI);
  disposables.push(lampRingGeo, lensGeo);
  for (const lx of [-0.46, 0.46]) {
    const ring = new THREE.Mesh(lampRingGeo, accentMat);
    ring.position.set(lx, 0.96, -1.78);
    const lens = new THREE.Mesh(lensGeo, materials.fireGlow);
    lens.position.set(lx, 0.96, -1.825);
    bodyLift.add(ring, lens);
  }

  // Forward helm console, steering wheel, and stitched leather bench seat
  const dashGeo = makeBeveledSlab(1.22, 0.36, 0.34, 0.024);
  const dash = new THREE.Mesh(dashGeo, trimMat);
  dash.position.set(0, 1.06, -0.78);
  const wheelGeo = new THREE.TorusGeometry(0.15, 0.024, 8, 16);
  const wheelMesh = new THREE.Mesh(wheelGeo, accentMat);
  wheelMesh.position.set(-0.28, 1.24, -0.58);
  wheelMesh.rotation.x = 0.52;
  const seatBaseGeo = makeBeveledSlab(1.16, 0.22, 0.48, 0.03);
  const seatBase = new THREE.Mesh(seatBaseGeo, materials.leatherMat);
  seatBase.position.set(0, 0.98, -0.18);
  const seatBackGeo = makeBeveledSlab(1.16, 0.42, 0.14, 0.03);
  const seatBack = new THREE.Mesh(seatBackGeo, materials.leatherMat);
  seatBack.position.set(0, 1.26, 0.02);
  seatBack.rotation.x = -0.14;
  bodyLift.add(dash, wheelMesh, seatBase, seatBack);
  disposables.push(dashGeo, wheelGeo, seatBaseGeo, seatBackGeo);

  // Slanted tinted wraparound marine windshield + timber/steel A-pillars
  const glassGeo = new THREE.BoxGeometry(1.28, 0.52, 0.04);
  const glass = new THREE.Mesh(glassGeo, materials.scopeGlass);
  glass.position.set(0, 1.46, -0.76);
  glass.rotation.x = 0.34;
  bodyLift.add(glass);
  disposables.push(glassGeo);

  const pillarGeo = new THREE.BoxGeometry(0.075, 0.72, 0.075);
  const rearPillarGeo = new THREE.BoxGeometry(0.08, 0.88, 0.08);
  disposables.push(pillarGeo, rearPillarGeo);
  for (const sx of [-0.66, 0.66]) {
    const fPil = new THREE.Mesh(pillarGeo, trimMat);
    fPil.position.set(sx, 1.46, -0.72);
    fPil.rotation.x = 0.34;
    const rPil = new THREE.Mesh(rearPillarGeo, trimMat);
    rPil.position.set(sx, 1.38, 0.16);
    bodyLift.add(fPil, rPil);
  }

  // Cabin canopy roof (reserve-distinctive style: timber truss, bamboo arch, or steel rack)
  const roofGeo = makeBeveledSlab(1.48, 0.08, 1.18, 0.024);
  const roof = new THREE.Mesh(roofGeo, pal.hasBambooCanopy ? deckMat : secondaryMat);
  roof.position.set(0, 1.82, -0.22);
  roof.castShadow = true;
  bodyLift.add(roof);
  disposables.push(roofGeo);

  if (pal.hasBambooCanopy) {
    // Tian Shan ribbed bamboo canopy rails
    const slatRoofGeo = new THREE.BoxGeometry(1.52, 0.04, 0.08);
    disposables.push(slatRoofGeo);
    for (let i = -2; i <= 2; i++) {
      const b = new THREE.Mesh(slatRoofGeo, trimMat);
      b.position.set(0, 1.87, -0.22 + i * 0.22);
      bodyLift.add(b);
    }
  } else if (pal.hasAlpineTruss) {
    // Thunderhead heavy timber cross-beam roof rack
    const beamGeo = new THREE.BoxGeometry(1.56, 0.07, 0.09);
    disposables.push(beamGeo);
    for (const bz of [-0.68, -0.22, 0.22]) {
      const beam = new THREE.Mesh(beamGeo, deckMat);
      beam.position.set(0, 1.88, bz);
      bodyLift.add(beam);
    }
  } else {
    // Brass perimeter roof gallery rail
    const railSideGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.06, 6);
    railSideGeo.rotateX(Math.PI / 2);
    const railFrontGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.38, 6);
    railFrontGeo.rotateZ(Math.PI / 2);
    disposables.push(railSideGeo, railFrontGeo);
    for (const rx of [-0.68, 0.68]) {
      const rs = new THREE.Mesh(railSideGeo, accentMat);
      rs.position.set(rx, 1.9, -0.22);
      bodyLift.add(rs);
    }
    const rf = new THREE.Mesh(railFrontGeo, accentMat);
    rf.position.set(0, 1.9, -0.74);
    bodyLift.add(rf);
  }

  // Marine navigation lights on roof corners (port red, starboard green)
  const navGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const portLight = new THREE.Mesh(navGeo, navRedMat);
  portLight.position.set(-0.7, 1.89, -0.76);
  const stbdLight = new THREE.Mesh(navGeo, navGreenMat);
  stbdLight.position.set(0.7, 1.89, -0.76);
  bodyLift.add(portLight, stbdLight);
  disposables.push(navGeo);

  // =========================================================================
  // 2. HOUSE-KIT DECORATIONS (visible on BOTH Land and Boat modes!)
  // =========================================================================
  // (a) Lodge wall sconces as glowing cabin brass/iron lanterns on both sides
  for (const side of [-1, 1] as const) {
    const sconce = makeWallSconce(accentMat, materials.fireGlow, disposables);
    sconce.scale.setScalar(0.72);
    sconce.position.set(side * 0.72, 1.52, 0.16);
    sconce.rotation.y = side * Math.PI * 0.5;
    bodyLift.add(sconce);
  }

  // (b) Reserve cargo crate, oak barrel & rolled canvas bundle tucked cleanly at deck front-port
  const cluster = makeCrateBarrelCluster(deckMat, trimMat, canvasMat, disposables);
  cluster.scale.setScalar(0.56);
  cluster.position.set(-0.4, 0.87, 0.44);
  cluster.rotation.y = 0.25;
  bodyLift.add(cluster);

  // (c) Stern wooden nameplate sign (reusing makeShopSignTexture)
  const signTex = makeShopSignTexture(
    pal.title,
    pal.subtitle,
    pal.signBg,
    pal.signBorder,
    pal.signText
  );
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.45,
    metalness: 0.18,
  });
  const signBoardGeo = new THREE.BoxGeometry(1.06, 0.24, 0.04);
  const signBoard = new THREE.Mesh(signBoardGeo, signMat);
  signBoard.position.set(0, 0.74, 2.26);
  bodyLift.add(signBoard);
  disposables.push(signTex, signMat, signBoardGeo);

  // (d) Reserve woven tapestry pennant on rear starboard mast
  const mastGeo = new THREE.CylinderGeometry(0.025, 0.032, 1.38, 8);
  const mast = new THREE.Mesh(mastGeo, trimMat);
  mast.position.set(0.68, 1.54, 2.08);
  bodyLift.add(mast);
  disposables.push(mastGeo);

  const pennant = new THREE.Group();
  pennant.position.set(0.68, 1.98, 2.08);
  const tapestry = makeWovenWallTapestry(
    pal.tapestryStyle,
    0.42,
    0.66,
    deckMat,
    accentMat,
    disposables
  );
  tapestry.rotation.y = Math.PI * 0.5;
  tapestry.position.set(0, -0.1, 0.22);
  pennant.add(tapestry);
  bodyLift.add(pennant);

  // (e) Yukon exclusive: vintage crossed timber wall skis mounted on port cabin rack
  if (pal.hasSkis) {
    const skis = makeWallSkiDisplay(deckMat, materials.leatherMat, disposables);
    skis.scale.setScalar(0.54);
    skis.position.set(-0.76, 1.34, -0.18);
    skis.rotation.y = -Math.PI * 0.5;
    skis.rotation.z = 0.45;
    bodyLift.add(skis);
  }

  // =========================================================================
  // 3. TRANSFORMING ANIMATED SUB-ASSEMBLIES
  // =========================================================================
  // (a) Left & Right Side Gunwale Safety Rails (timber cap + iron posts)
  const makeSideRail = (side: -1 | 1): THREE.Group => {
    const rg = new THREE.Group();
    rg.position.set(side * 0.74, 0.9, 1.12);
    const topRailGeo = makeBeveledSlab(0.08, 0.06, 2.18, 0.014);
    const topRail = new THREE.Mesh(topRailGeo, deckMat);
    topRail.position.set(0, 0.34, 0);
    const midRailGeo = new THREE.CylinderGeometry(0.018, 0.018, 2.12, 6);
    midRailGeo.rotateX(Math.PI / 2);
    const midRail = new THREE.Mesh(midRailGeo, accentMat);
    midRail.position.set(0, 0.19, 0);
    const postGeo = new THREE.BoxGeometry(0.045, 0.34, 0.045);
    for (const pz of [-0.95, -0.32, 0.32, 0.95]) {
      const post = new THREE.Mesh(postGeo, trimMat);
      post.position.set(0, 0.17, pz);
      rg.add(post);
    }
    rg.add(topRail, midRail);
    disposables.push(topRailGeo, midRailGeo, postGeo);
    return rg;
  };
  const leftRail = makeSideRail(-1);
  const rightRail = makeSideRail(1);
  bodyLift.add(leftRail, rightRail);

  // (b) Twin Catamaran Pontoon Sponsons (tuck flush in Land, swing down/out in Boat)
  const pontoonGeo = buildPontoonGeometry(disposables);
  const pontoonRubGeo = new THREE.BoxGeometry(0.06, 0.06, 3.6);
  disposables.push(pontoonRubGeo);

  const makePontoon = (side: -1 | 1): THREE.Group => {
    const pg = new THREE.Group();
    pg.position.set(side * 0.74, 0.56, 0.1);
    const sponson = new THREE.Mesh(pontoonGeo, secondaryMat);
    sponson.castShadow = true;
    const rub = new THREE.Mesh(pontoonRubGeo, accentMat);
    rub.position.set(side * 0.19, 0.04, 0.04);
    const braceGeo = new THREE.BoxGeometry(0.28, 0.06, 0.12);
    for (const bz of [-1.1, 0.15, 1.3]) {
      const brace = new THREE.Mesh(braceGeo, trimMat);
      brace.position.set(-side * 0.16, 0.1, bz);
      pg.add(brace);
    }
    pg.add(sponson, rub);
    disposables.push(braceGeo);
    return pg;
  };
  const leftPontoon = makePontoon(-1);
  const rightPontoon = makePontoon(1);
  bodyLift.add(leftPontoon, rightPontoon);

  // (c) Hinged Marine Bow Prow Plate (folds from rugged bullbar into flared boat bow)
  const bowPlate = new THREE.Group();
  bowPlate.position.set(0, 0.54, -1.94);

  const prowShape = new THREE.Shape();
  prowShape.moveTo(-0.76, 0);
  prowShape.lineTo(0.76, 0);
  prowShape.lineTo(0.52, -0.58);
  prowShape.lineTo(0, -0.92);
  prowShape.lineTo(-0.52, -0.58);
  prowShape.closePath();
  const prowGeo = new THREE.ExtrudeGeometry(prowShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  prowGeo.rotateX(Math.PI / 2);
  prowGeo.translate(0, 0.06, 0);
  const prowMesh = new THREE.Mesh(prowGeo, primaryMat);
  prowMesh.castShadow = true;
  bowPlate.add(prowMesh);
  disposables.push(prowGeo);

  // Bold bow trim ridge + bullbar / ice-ram accent
  const prowTrimGeo = new THREE.BoxGeometry(0.1, 0.14, 0.88);
  const prowTrim = new THREE.Mesh(prowTrimGeo, pal.hasIceRam ? secondaryMat : accentMat);
  prowTrim.position.set(0, 0.08, -0.44);
  bowPlate.add(prowTrim);
  disposables.push(prowTrimGeo);

  if (pal.hasIceRam) {
    const ramBarGeo = new THREE.TorusGeometry(0.46, 0.04, 6, 14, Math.PI);
    ramBarGeo.rotateX(Math.PI / 2);
    ramBarGeo.rotateZ(Math.PI);
    const ramBar = new THREE.Mesh(ramBarGeo, secondaryMat);
    ramBar.position.set(0, 0.14, -0.34);
    bowPlate.add(ramBar);
    disposables.push(ramBarGeo);
  }
  bodyLift.add(bowPlate);

  // (d) Hinged Stern Dual Jet-Propeller Drive (tucks up on land, drops down in water)
  const sternDrive = new THREE.Group();
  sternDrive.position.set(0, 0.56, 2.24);

  const transomGeo = makeBeveledSlab(1.16, 0.16, 0.22, 0.02);
  const transom = new THREE.Mesh(transomGeo, trimMat);
  transom.position.set(0, 0, 0.1);
  sternDrive.add(transom);
  disposables.push(transomGeo);

  const cowlGeo = new THREE.CylinderGeometry(0.16, 0.13, 0.42, 12);
  cowlGeo.rotateX(Math.PI / 2);
  const finGeo = new THREE.BoxGeometry(0.05, 0.34, 0.22);
  const bladeGeo = new THREE.BoxGeometry(0.03, 0.24, 0.07);
  disposables.push(cowlGeo, finGeo, bladeGeo);

  const propellers: THREE.Object3D[] = [];
  for (const px of [-0.36, 0.36]) {
    const pod = new THREE.Mesh(cowlGeo, secondaryMat);
    pod.position.set(px, -0.18, 0.24);
    const strut = new THREE.Mesh(finGeo, accentMat);
    strut.position.set(px, -0.06, 0.16);
    const propHub = new THREE.Group();
    propHub.position.set(px, -0.18, 0.46);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(bladeGeo, materials.brassAccent);
      blade.rotation.z = (b / 3) * Math.PI * 2;
      blade.rotation.y = 0.26;
      propHub.add(blade);
    }
    sternDrive.add(pod, strut, propHub);
    propellers.push(propHub);
  }
  bodyLift.add(sternDrive);

  // (e) Six Folding Off-Road Wheel Swing-Arm Pods (fold UP & tuck into side skirts in Boat mode)
  const tirePts = [
    new THREE.Vector2(0.18, -0.15),
    new THREE.Vector2(0.28, -0.16),
    new THREE.Vector2(0.39, -0.13),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.39, 0.13),
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.18, 0.15),
    new THREE.Vector2(0.18, -0.15),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const armGeo = new THREE.BoxGeometry(0.26, 0.09, 0.14);
  disposables.push(tireGeo, rimGeo, armGeo);

  const wheelPods: AmphibiousWheelPod[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];
  const wheels: THREE.Object3D[] = [];
  const axleZs = [-1.28, 0.22, 1.52];

  for (let ai = 0; ai < axleZs.length; ai++) {
    const az = axleZs[ai];
    for (const side of [-1, 1] as const) {
      const pivot = new THREE.Group();
      const baseX = side * 0.8;
      const baseY = 0.56;
      pivot.position.set(baseX, baseY, az);

      const arm = new THREE.Mesh(armGeo, trimMat);
      arm.position.set(side * 0.12, -0.08, 0);
      pivot.add(arm);

      const steerPivot = new THREE.Group();
      steerPivot.position.set(side * 0.24, -0.14, 0);
      const wheel = buildOffroadWheelMesh(
        tireGeo,
        rimGeo,
        tireMat,
        accentMat,
        secondaryMat,
        disposables
      );
      steerPivot.add(wheel);
      pivot.add(steerPivot);
      bodyLift.add(pivot);

      wheelPods.push({ pivot, side, baseX, baseY });
      wheels.push(wheel);
      if (ai === 0) {
        frontSteerPivots.push(steerPivot);
      }
    }
  }

  return {
    group: root,
    rig: {
      bodyLift,
      wheelPods,
      frontSteerPivots,
      wheels,
      leftPontoon,
      rightPontoon,
      bowPlate,
      sternDrive,
      propellers,
      leftRail,
      rightRail,
      pennant,
    },
  };
}

/** Smoothly applies mechanical fold-and-morph pose for progress t in [0 (Land) .. 1 (Boat)]. */
export function applyAmphibiousMorphPose(
  rig: AmphibiousRigParts,
  rawT: number,
  elapsed: number,
  speed: number,
  dt: number
): void {
  const t = THREE.MathUtils.clamp(rawT, 0, 1);
  // Smooth S-curve + tiny mid-transition hydraulic lift pulse
  const ease = t * t * (3 - 2 * t);
  const pulse = Math.sin(ease * Math.PI) * 0.08;

  // 1. Subtle hydraulic chassis rise during fold
  rig.bodyLift.position.y = ease * 0.08 + pulse;

  // 2. Wheels fold UP and tuck tightly alongside hull skirts (staggered slightly front-to-rear!)
  for (let i = 0; i < rig.wheelPods.length; i++) {
    const pod = rig.wheelPods[i];
    const stagger = (Math.floor(i / 2) * 0.08);
    const localT = THREE.MathUtils.clamp((t - stagger) / 0.84, 0, 1);
    const localEase = localT * localT * (3 - 2 * localT);
    // Swing upward by ~86° and pull slightly inward above waterline
    pod.pivot.rotation.z = -pod.side * localEase * 1.48;
    pod.pivot.position.x = pod.baseX - pod.side * localEase * 0.06;
    pod.pivot.position.y = pod.baseY + localEase * 0.24;
    const s = 1 - localEase * 0.12;
    pod.pivot.scale.setScalar(s);
  }

  // 3. Side pontoon sponsons swing DOWN & OUTWARD to form wide catamaran boat hulls
  rig.leftPontoon.position.x = THREE.MathUtils.lerp(-0.74, -1.08, ease);
  rig.leftPontoon.position.y = THREE.MathUtils.lerp(0.56, 0.2, ease);
  rig.leftPontoon.scale.set(
    THREE.MathUtils.lerp(0.74, 1.04, ease),
    THREE.MathUtils.lerp(0.68, 1.02, ease),
    THREE.MathUtils.lerp(0.92, 1.0, ease)
  );
  rig.rightPontoon.position.x = THREE.MathUtils.lerp(0.74, 1.08, ease);
  rig.rightPontoon.position.y = THREE.MathUtils.lerp(0.56, 0.2, ease);
  rig.rightPontoon.scale.set(
    THREE.MathUtils.lerp(0.74, 1.04, ease),
    THREE.MathUtils.lerp(0.68, 1.02, ease),
    THREE.MathUtils.lerp(0.92, 1.0, ease)
  );

  // 4. Bow prow folds from angled armored skid-plate/bullbar into flared marine bow
  rig.bowPlate.rotation.x = THREE.MathUtils.lerp(0.62, 0.02, ease);
  rig.bowPlate.position.y = THREE.MathUtils.lerp(0.58, 0.44, ease);
  rig.bowPlate.position.z = THREE.MathUtils.lerp(-1.92, -1.96, ease);

  // 5. Stern jet-propeller drive folds down into water & spins
  rig.sternDrive.rotation.x = THREE.MathUtils.lerp(-1.25, 0.0, ease);
  rig.sternDrive.position.y = THREE.MathUtils.lerp(0.68, 0.46, ease);

  const spinRate = ease > 0.35 ? (Math.abs(speed) > 0.6 ? 22 : 4.5) : 0;
  for (const prop of rig.propellers) {
    prop.rotation.z += dt * spinRate * ease;
  }

  // 6. Side gunwale rails widen slightly & rise in boat mode
  rig.leftRail.position.x = THREE.MathUtils.lerp(-0.74, -0.84, ease);
  rig.leftRail.position.y = THREE.MathUtils.lerp(0.9, 0.96, ease);
  rig.rightRail.position.x = THREE.MathUtils.lerp(0.74, 0.84, ease);
  rig.rightRail.position.y = THREE.MathUtils.lerp(0.9, 0.96, ease);

  // 7. Gentle breeze flutter on the reserve tapestry pennant
  const flutterAmp = 0.08 + Math.min(0.22, Math.abs(speed) * 0.015);
  rig.pennant.rotation.y = Math.sin(elapsed * (3.2 + Math.abs(speed) * 0.3)) * flutterAmp;
}
