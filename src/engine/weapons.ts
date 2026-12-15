import * as THREE from 'three';
import { ReserveId, Stance, WeaponCategory } from '../types/game';
import { MaterialLibrary } from './materials';

export interface WeaponViewModel {
  root: THREE.Group;
  setActiveWeapon: (
    category: WeaponCategory,
    tier: number,
    hasScope: boolean,
    scopeId?: string | null,
    weaponOrigin?: ReserveId | 'global' | boolean
  ) => void;
  triggerRecoil: (category: WeaponCategory) => void;
  update: (
    dt: number,
    elapsed: number,
    moveSpeedRatio: number,
    isScoped: boolean,
    swayX: number,
    swayY: number,
    isSprinting?: boolean,
    stance?: Stance,
    airVelY?: number,
    landDip?: number,
    isInWater?: boolean
  ) => void;
  dispose: () => void;
}

/**
 * Builds bespoke, man-made 3D weapon viewmodels matching every firearm, scope,
 * and blade in the catalog:
 * - Rifles: Frontier .243 Lever Carbine, Timberline .308 Bolt, Apex .338 Alpine Magnum w/ Bipod
 * - Shotguns: Timberline 12ga Pump, Silver Creek Over/Under
 * - Pistols: .357 Trail Revolver, Grizzly .44 Magnum
 * - Melee Blades: Trapper Pocket Knife, Carbon Hunter Knife, Outfitter Stiletto,
 *                 Damascus Ridge Dagger, Frontier Cavalry Saber, Masterwork Dragoon Saber
 */
export function createWeaponViewModel(
  camera: THREE.Camera,
  materials: MaterialLibrary
): WeaponViewModel {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.9, metalness: 0.06 });
  const matteFinishMat = new THREE.MeshPhysicalMaterial({ color: 0x2a3138, roughness: 0.3, metalness: 0.88 });
  const silverSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xc5cfd8,
    roughness: 0.14,
    metalness: 0.96,
    clearcoat: 0.35,
  });
  const forgedBladeMat = new THREE.MeshPhysicalMaterial({ color: 0x5c646c, roughness: 0.34, metalness: 0.88 });
  const alpineOliveMat = new THREE.MeshStandardMaterial({ color: 0x5d684b, roughness: 0.62, metalness: 0.16 });
  const darkWalnutMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.52, metalness: 0.05 });
  const pocketBoneMat = new THREE.MeshStandardMaterial({ color: 0x7b4c2b, roughness: 0.45, metalness: 0.06 });
  const frostLaminateMat = new THREE.MeshStandardMaterial({ color: 0x8ea0ad, roughness: 0.48, metalness: 0.14 });
  const cryoSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9e4ec,
    roughness: 0.18,
    metalness: 0.94,
    clearcoat: 0.45,
  });
  const cryoOpticMat = new THREE.MeshPhysicalMaterial({
    color: 0x2b6fa3,
    roughness: 0.06,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const tianShanLacquerMat = new THREE.MeshStandardMaterial({ color: 0x6b221a, roughness: 0.38, metalness: 0.12 });
  const damascusSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b444b,
    roughness: 0.22,
    metalness: 0.94,
    clearcoat: 0.42,
  });
  const jadeOpticMat = new THREE.MeshPhysicalMaterial({
    color: 0x059669,
    roughness: 0.06,
    metalness: 0.28,
    clearcoat: 1.0,
  });
  const thCarbonMat = new THREE.MeshStandardMaterial({ color: 0x1e2429, roughness: 0.34, metalness: 0.36 });
  const thTitaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0xb6bec6,
    roughness: 0.16,
    metalness: 0.96,
    clearcoat: 0.55,
  });
  const thGoldAccentMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a83c,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.45,
  });
  const thAlpineOpticMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    roughness: 0.05,
    metalness: 0.32,
    clearcoat: 1.0,
  });
  disposables.push(
    rubberMat,
    matteFinishMat,
    silverSteelMat,
    forgedBladeMat,
    alpineOliveMat,
    darkWalnutMat,
    pocketBoneMat,
    frostLaminateMat,
    cryoSteelMat,
    cryoOpticMat,
    tianShanLacquerMat,
    damascusSteelMat,
    jadeOpticMat,
    thCarbonMat,
    thTitaniumMat,
    thGoldAccentMat,
    thAlpineOpticMat
  );

  // =========================================================================
  // 1. RIFLES (3 DISTINCT SILHOUETTES: LEVER CARBINE, BOLT SPORTER, ALPINE MAGNUM)
  // =========================================================================
  const rifleGroup = new THREE.Group();
  root.add(rifleGroup);

  // Shared Receiver & Bolt Assemblies per Rifle Tier
  const carbineVariant = new THREE.Group();
  const boltVariant = new THREE.Group();
  const alpineVariant = new THREE.Group();
  rifleGroup.add(carbineVariant, boltVariant, alpineVariant);

  // --- 1A. FRONTIER .243 CARBINE (Lever-Action Walnut Stock + Brass Band + Tubular Mag) ---
  const carbineStockShape = new THREE.Shape();
  carbineStockShape.moveTo(-0.33, -0.072);
  carbineStockShape.lineTo(-0.34, 0.012);
  carbineStockShape.quadraticCurveTo(-0.18, 0.016, -0.05, 0.008);
  carbineStockShape.lineTo(0.25, 0.01);
  carbineStockShape.quadraticCurveTo(0.27, 0.002, 0.26, -0.016);
  carbineStockShape.lineTo(0.02, -0.022);
  carbineStockShape.quadraticCurveTo(-0.04, -0.028, -0.1, -0.048);
  carbineStockShape.closePath();
  const carbineStockGeo = new THREE.ExtrudeGeometry(carbineStockShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 4,
    curveSegments: 14,
  });
  carbineStockGeo.translate(0, 0, -0.018);
  carbineStockGeo.rotateY(Math.PI / 2);
  carbineStockGeo.computeVertexNormals();
  const carbineStockMesh = new THREE.Mesh(carbineStockGeo, materials.rifleStock);
  carbineVariant.add(carbineStockMesh);
  disposables.push(carbineStockGeo);

  const carbineBarrelPts = [
    new THREE.Vector2(0, -0.1),
    new THREE.Vector2(0.021, -0.1),
    new THREE.Vector2(0.022, 0.06),
    new THREE.Vector2(0.014, 0.1),
    new THREE.Vector2(0.0105, 0.56),
    new THREE.Vector2(0.0115, 0.575),
    new THREE.Vector2(0.004, 0.575),
    new THREE.Vector2(0, 0.56),
  ];
  const carbineBarrelGeo = new THREE.LatheGeometry(carbineBarrelPts, 16);
  carbineBarrelGeo.rotateX(-Math.PI / 2);
  const carbineBarrel = new THREE.Mesh(carbineBarrelGeo, materials.rifleSteel);
  carbineBarrel.position.set(0, 0.022, -0.02);

  // Under-barrel tubular magazine + brass barrel band
  const tubeMagGeo = new THREE.LatheGeometry(
    [new THREE.Vector2(0, 0), new THREE.Vector2(0.0085, 0), new THREE.Vector2(0.0085, 0.44), new THREE.Vector2(0, 0.445)],
    12
  );
  tubeMagGeo.rotateX(-Math.PI / 2);
  const tubeMag = new THREE.Mesh(tubeMagGeo, matteFinishMat);
  tubeMag.position.set(0, 0.004, -0.1);

  const bandGeo = new THREE.TorusGeometry(0.019, 0.0038, 6, 14);
  const bandMesh = new THREE.Mesh(bandGeo, materials.brassAccent);
  bandMesh.position.set(0, 0.012, -0.25);

  // Curved Brass Lever-Action Loop
  const leverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.018, 0.015),
    new THREE.Vector3(0, -0.056, 0.028),
    new THREE.Vector3(0, -0.062, 0.088),
    new THREE.Vector3(0, -0.028, 0.105),
    new THREE.Vector3(0, -0.018, 0.06),
  ]);
  const leverGeo = new THREE.TubeGeometry(leverCurve, 14, 0.0045, 7, false);
  const leverMesh = new THREE.Mesh(leverGeo, materials.brassAccent);

  const frontPostShape = new THREE.Shape();
  frontPostShape.moveTo(-0.0035, 0);
  frontPostShape.lineTo(0.0035, 0);
  frontPostShape.lineTo(0.0018, 0.016);
  frontPostShape.lineTo(-0.0018, 0.016);
  frontPostShape.closePath();
  const sightGeo = new THREE.ExtrudeGeometry(frontPostShape, { depth: 0.006, bevelEnabled: false });
  const cFrontSight = new THREE.Mesh(sightGeo, materials.brassAccent);
  cFrontSight.position.set(0, 0.032, -0.56);
  const cRearSight = new THREE.Mesh(sightGeo, materials.rifleSteel);
  cRearSight.position.set(0, 0.035, -0.14);

  carbineVariant.add(carbineBarrel, tubeMag, bandMesh, leverMesh, cFrontSight, cRearSight);
  disposables.push(carbineBarrelGeo, tubeMagGeo, bandGeo, leverGeo, sightGeo);

  // --- 1B. TIMBERLINE .308 BOLT (Monte Carlo Walnut Stock + Tapered Barrel + Bolt Handle) ---
  const stockShape = new THREE.Shape();
  stockShape.moveTo(-0.34, -0.075);
  stockShape.lineTo(-0.35, 0.015);
  stockShape.quadraticCurveTo(-0.24, 0.025, -0.15, 0.02);
  stockShape.quadraticCurveTo(-0.08, 0.008, -0.04, 0.005);
  stockShape.lineTo(0.28, 0.008);
  stockShape.quadraticCurveTo(0.32, 0.002, 0.31, -0.022);
  stockShape.lineTo(0.02, -0.028);
  stockShape.quadraticCurveTo(-0.03, -0.035, -0.055, -0.082);
  stockShape.quadraticCurveTo(-0.085, -0.095, -0.11, -0.068);
  stockShape.quadraticCurveTo(-0.14, -0.048, -0.34, -0.075);
  const stockGeo = new THREE.ExtrudeGeometry(stockShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 4,
    curveSegments: 14,
  });
  stockGeo.translate(0, 0, -0.019);
  stockGeo.rotateY(Math.PI / 2);
  stockGeo.computeVertexNormals();
  const boltStockMesh = new THREE.Mesh(stockGeo, darkWalnutMat);
  boltVariant.add(boltStockMesh);
  disposables.push(stockGeo);

  const barrelPts = [
    new THREE.Vector2(0, -0.12),
    new THREE.Vector2(0.022, -0.12),
    new THREE.Vector2(0.023, 0.06),
    new THREE.Vector2(0.02, 0.08),
    new THREE.Vector2(0.016, 0.14),
    new THREE.Vector2(0.012, 0.34),
    new THREE.Vector2(0.0105, 0.62),
    new THREE.Vector2(0.012, 0.635),
    new THREE.Vector2(0.0115, 0.66),
    new THREE.Vector2(0.005, 0.66),
    new THREE.Vector2(0, 0.645),
  ];
  const rBarrelGeo = new THREE.LatheGeometry(barrelPts, 18);
  rBarrelGeo.rotateX(-Math.PI / 2);
  const rifleBarrel = new THREE.Mesh(rBarrelGeo, matteFinishMat);
  rifleBarrel.position.set(0, 0.022, -0.02);

  const boltCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.018, 0.022, 0.045),
    new THREE.Vector3(0.042, 0.02, 0.05),
    new THREE.Vector3(0.056, 0.004, 0.062),
  ]);
  const boltGeo = new THREE.TubeGeometry(boltCurve, 8, 0.0045, 7, false);
  const knobGeo = new THREE.SphereGeometry(0.011, 10, 10);
  const boltStem = new THREE.Mesh(boltGeo, silverSteelMat);
  const boltKnob = new THREE.Mesh(knobGeo, materials.brassAccent);
  boltKnob.position.set(0.057, -0.003, 0.066);
  const bFrontSight = new THREE.Mesh(sightGeo, materials.brassAccent);
  bFrontSight.position.set(0, 0.033, -0.64);
  boltVariant.add(rifleBarrel, boltStem, boltKnob, bFrontSight);
  disposables.push(rBarrelGeo, boltGeo, knobGeo);

  // --- 1C. APEX .338 ALPINE MAGNUM (Olive-Drab Chassis + Muzzle Brake + Mag + Bipod) ---
  const alpineShape = new THREE.Shape();
  alpineShape.moveTo(-0.35, -0.072);
  alpineShape.lineTo(-0.35, 0.005);
  alpineShape.lineTo(-0.23, 0.028); // raised cheek piece
  alpineShape.lineTo(-0.14, 0.026);
  alpineShape.lineTo(-0.1, 0.005);
  alpineShape.lineTo(0.32, 0.006); // extended chassis forend
  alpineShape.lineTo(0.33, -0.026);
  alpineShape.lineTo(0.05, -0.028);
  alpineShape.lineTo(0.02, -0.035);
  alpineShape.lineTo(-0.04, -0.034);
  alpineShape.lineTo(-0.07, -0.095); // vertical tactical pistol grip
  alpineShape.lineTo(-0.11, -0.095);
  alpineShape.lineTo(-0.125, -0.042);
  alpineShape.quadraticCurveTo(-0.24, -0.044, -0.35, -0.072);
  const alpineStockGeo = new THREE.ExtrudeGeometry(alpineShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 3,
    curveSegments: 12,
  });
  alpineStockGeo.translate(0, 0, -0.02);
  alpineStockGeo.rotateY(Math.PI / 2);
  const alpineStockMesh = new THREE.Mesh(alpineStockGeo, alpineOliveMat);
  alpineVariant.add(alpineStockMesh);
  disposables.push(alpineStockGeo);

  // Heavy Fluted Barrel + Muzzle Brake
  const alpineBarrelPts = [
    new THREE.Vector2(0, -0.12),
    new THREE.Vector2(0.024, -0.12),
    new THREE.Vector2(0.024, 0.08),
    new THREE.Vector2(0.017, 0.12),
    new THREE.Vector2(0.014, 0.64),
    new THREE.Vector2(0.02, 0.65), // brake collar
    new THREE.Vector2(0.02, 0.71),
    new THREE.Vector2(0.008, 0.71),
    new THREE.Vector2(0, 0.69),
  ];
  const alpineBarrelGeo = new THREE.LatheGeometry(alpineBarrelPts, 18);
  alpineBarrelGeo.rotateX(-Math.PI / 2);
  const alpineBarrel = new THREE.Mesh(alpineBarrelGeo, matteFinishMat);
  alpineBarrel.position.set(0, 0.024, -0.02);

  // Detachable Box Magazine
  const boxMagShape = new THREE.Shape();
  boxMagShape.moveTo(-0.034, 0);
  boxMagShape.lineTo(0.036, 0);
  boxMagShape.lineTo(0.028, -0.068);
  boxMagShape.lineTo(-0.038, -0.062);
  boxMagShape.closePath();
  const boxMagGeo = new THREE.ExtrudeGeometry(boxMagShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  boxMagGeo.translate(0, 0, -0.013);
  boxMagGeo.rotateY(Math.PI / 2);
  const boxMagMesh = new THREE.Mesh(boxMagGeo, rubberMat);
  boxMagMesh.position.set(0, -0.022, -0.045);

  // Deployed Front Twin-Leg Bipod (distinctive Apex .338 Alpine Magnum silhouette!)
  const bipodGroup = new THREE.Group();
  bipodGroup.position.set(0, -0.024, -0.28);
  const legPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.009, 0),
    new THREE.Vector2(0.007, -0.12),
    new THREE.Vector2(0.011, -0.145),
    new THREE.Vector2(0, -0.15),
  ];
  const bipodLegGeo = new THREE.LatheGeometry(legPts, 10);
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(bipodLegGeo, matteFinishMat);
    leg.position.set(side * 0.016, 0, 0);
    leg.rotation.set(-0.22, 0, side * 0.34);
    bipodGroup.add(leg);
  });
  const alpineBoltStem = new THREE.Mesh(boltGeo, silverSteelMat);
  const alpineBoltKnob = new THREE.Mesh(knobGeo, rubberMat);
  alpineBoltKnob.position.set(0.057, -0.003, 0.066);

  alpineVariant.add(alpineBarrel, boxMagMesh, bipodGroup, alpineBoltStem, alpineBoltKnob);
  disposables.push(alpineBarrelGeo, boxMagGeo, bipodLegGeo);

  // --- CONDITIONAL VARIABLE SCOPES (2-4x Stalker, 4-8x Marksman, 8-16x Summit) ---
  const scopeAttachGroup = new THREE.Group();
  rifleGroup.add(scopeAttachGroup);

  const ringGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.016, 16);
  ringGeo.rotateX(Math.PI / 2);
  const r1 = new THREE.Mesh(ringGeo, matteFinishMat);
  r1.position.set(0, 0.064, -0.085);
  const r2 = new THREE.Mesh(ringGeo, matteFinishMat);
  r2.position.set(0, 0.064, 0.015);
  scopeAttachGroup.add(r1, r2);
  disposables.push(ringGeo);

  const scopePts = [
    new THREE.Vector2(0, -0.135),
    new THREE.Vector2(0.021, -0.135),
    new THREE.Vector2(0.022, -0.095),
    new THREE.Vector2(0.018, -0.082),
    new THREE.Vector2(0.015, -0.065),
    new THREE.Vector2(0.015, 0.065),
    new THREE.Vector2(0.025, 0.115),
    new THREE.Vector2(0.027, 0.175),
    new THREE.Vector2(0.024, 0.175),
    new THREE.Vector2(0.021, 0.145),
    new THREE.Vector2(0, 0.145),
  ];
  const scopeGeo = new THREE.LatheGeometry(scopePts, 20);
  scopeGeo.rotateX(-Math.PI / 2);
  const scopeTube = new THREE.Mesh(scopeGeo, matteFinishMat);
  scopeTube.position.set(0, 0.064, -0.035);
  const turretGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.016, 12);
  const topTurret = new THREE.Mesh(turretGeo, materials.brassAccent);
  topTurret.position.set(0, 0.083, -0.035);
  const sideTurret = new THREE.Mesh(turretGeo, materials.brassAccent);
  sideTurret.rotation.z = Math.PI / 2;
  sideTurret.position.set(0.02, 0.064, -0.035);
  const lensGeo = new THREE.CircleGeometry(0.02, 16);
  const rearLens = new THREE.Mesh(lensGeo, materials.scopeGlass);
  rearLens.position.set(0, 0.064, 0.102);
  const frontLens = new THREE.Mesh(lensGeo, materials.scopeGlass);
  frontLens.position.set(0, 0.064, -0.2);
  frontLens.rotation.y = Math.PI;
  scopeAttachGroup.add(scopeTube, topTurret, sideTurret, rearLens, frontLens);
  disposables.push(scopeGeo, turretGeo, lensGeo);

  // =========================================================================
  // 2. SHOTGUNS (12GA PUMP vs SILVER CREEK OVER/UNDER)
  // =========================================================================
  const shotgunGroup = new THREE.Group();
  shotgunGroup.visible = false;
  root.add(shotgunGroup);

  const pumpShotgunVariant = new THREE.Group();
  const ouShotgunVariant = new THREE.Group();
  shotgunGroup.add(pumpShotgunVariant, ouShotgunVariant);

  // --- 2A. TIMBERLINE 12GA PUMP (Dark Synthetic Stock + Single Barrel + Magazine Tube + Ribbed Forend) ---
  const pumpStockMesh = new THREE.Mesh(stockGeo, rubberMat);
  pumpShotgunVariant.add(pumpStockMesh);
  const sgBarrelPts = [
    new THREE.Vector2(0, -0.1),
    new THREE.Vector2(0.023, -0.1),
    new THREE.Vector2(0.023, 0.08),
    new THREE.Vector2(0.014, 0.1),
    new THREE.Vector2(0.0135, 0.68),
    new THREE.Vector2(0.0145, 0.69),
    new THREE.Vector2(0.01, 0.69),
    new THREE.Vector2(0, 0.67),
  ];
  const sgBarrelGeo = new THREE.LatheGeometry(sgBarrelPts, 16);
  sgBarrelGeo.rotateX(-Math.PI / 2);
  const pumpTopBarrel = new THREE.Mesh(sgBarrelGeo, matteFinishMat);
  pumpTopBarrel.position.set(0, 0.028, -0.02);
  const pumpMagTube = new THREE.Mesh(sgBarrelGeo, materials.rifleSteel);
  pumpMagTube.scale.set(0.84, 0.84, 0.82);
  pumpMagTube.position.set(0, 0.004, -0.02);

  const forendPts = [
    new THREE.Vector2(0.015, 0),
    new THREE.Vector2(0.026, 0.02),
    new THREE.Vector2(0.027, 0.16),
    new THREE.Vector2(0.023, 0.2),
    new THREE.Vector2(0.015, 0.21),
  ];
  const forendGeo = new THREE.LatheGeometry(forendPts, 14);
  forendGeo.rotateX(-Math.PI / 2);
  const pumpForend = new THREE.Mesh(forendGeo, rubberMat);
  pumpForend.position.set(0, -0.001, -0.15);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), materials.brassAccent);
  bead.position.set(0, 0.044, -0.68);
  pumpShotgunVariant.add(pumpTopBarrel, pumpMagTube, pumpForend, bead);
  disposables.push(sgBarrelGeo, forendGeo, bead.geometry);

  // --- 2B. SILVER CREEK OVER/UNDER (Walnut Stock + Engraved Silver Receiver + Twin Stacked Barrels) ---
  const ouStockMesh = new THREE.Mesh(stockGeo, materials.rifleStock);
  ouShotgunVariant.add(ouStockMesh);
  const ouReceiverGeo = new THREE.ExtrudeGeometry(
    (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.06, -0.022);
      s.lineTo(0.09, -0.022);
      s.lineTo(0.09, 0.044);
      s.lineTo(-0.04, 0.044);
      s.quadraticCurveTo(-0.07, 0.015, -0.06, -0.022);
      return s;
    })(),
    { depth: 0.042, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 }
  );
  ouReceiverGeo.translate(0, 0, -0.021);
  ouReceiverGeo.rotateY(Math.PI / 2);
  const ouReceiver = new THREE.Mesh(ouReceiverGeo, silverSteelMat);
  const ouTopBarrel = new THREE.Mesh(sgBarrelGeo, materials.rifleSteel);
  ouTopBarrel.position.set(0, 0.032, -0.02);
  const ouBotBarrel = new THREE.Mesh(sgBarrelGeo, materials.rifleSteel);
  ouBotBarrel.scale.set(0.95, 0.95, 0.99);
  ouBotBarrel.position.set(0, 0.006, -0.02);
  const ouForend = new THREE.Mesh(forendGeo, materials.rifleStock);
  ouForend.scale.set(0.88, 0.85, 1.08);
  ouForend.position.set(0, -0.002, -0.12);
  const ouBead = new THREE.Mesh(bead.geometry, materials.brassAccent);
  ouBead.position.set(0, 0.048, -0.68);
  ouShotgunVariant.add(ouReceiver, ouTopBarrel, ouBotBarrel, ouForend, ouBead);
  disposables.push(ouReceiverGeo);

  // =========================================================================
  // 3. PISTOLS (.357 TRAIL REVOLVER vs GRIZZLY .44 MAGNUM)
  // =========================================================================
  const pistolGroup = new THREE.Group();
  pistolGroup.visible = false;
  root.add(pistolGroup);

  const trailRevolverVariant = new THREE.Group();
  const grizzlyMagnumVariant = new THREE.Group();
  pistolGroup.add(trailRevolverVariant, grizzlyMagnumVariant);

  // Shared Grip & Frame base shapes
  const gripShape = new THREE.Shape();
  gripShape.moveTo(-0.02, 0.0);
  gripShape.lineTo(0.032, 0.0);
  gripShape.quadraticCurveTo(0.02, -0.05, 0.0, -0.105);
  gripShape.quadraticCurveTo(-0.035, -0.12, -0.052, -0.09);
  gripShape.quadraticCurveTo(-0.032, -0.04, -0.02, 0.0);
  const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  gripGeo.translate(0, 0, -0.013);
  gripGeo.rotateY(Math.PI / 2);

  const frameShape = new THREE.Shape();
  frameShape.moveTo(-0.03, 0.0);
  frameShape.lineTo(0.11, 0.0);
  frameShape.lineTo(0.11, 0.056);
  frameShape.lineTo(-0.025, 0.052);
  frameShape.lineTo(-0.042, 0.032);
  frameShape.closePath();
  const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  frameGeo.translate(0, 0, -0.012);
  frameGeo.rotateY(Math.PI / 2);
  const cylGeo = new THREE.CylinderGeometry(0.023, 0.023, 0.052, 12);
  cylGeo.rotateX(Math.PI / 2);
  disposables.push(gripGeo, frameGeo, cylGeo);

  // --- 3A. .357 TRAIL REVOLVER (Blued Steel + Walnut Grip + Compact 4-inch Barrel) ---
  const tCyl = new THREE.Mesh(cylGeo, matteFinishMat);
  tCyl.position.set(0, 0.03, -0.055);
  const tBarrelGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.013, 0),
      new THREE.Vector2(0.012, 0.145),
      new THREE.Vector2(0.0135, 0.155),
      new THREE.Vector2(0.005, 0.155),
      new THREE.Vector2(0, 0.142),
    ],
    14
  );
  tBarrelGeo.rotateX(-Math.PI / 2);
  const tBarrel = new THREE.Mesh(tBarrelGeo, matteFinishMat);
  tBarrel.position.set(0, 0.04, -0.1);
  trailRevolverVariant.add(
    new THREE.Mesh(gripGeo, materials.rifleStock),
    new THREE.Mesh(frameGeo, matteFinishMat),
    tCyl,
    tBarrel
  );
  disposables.push(tBarrelGeo);

  // --- 3B. GRIZZLY .44 MAGNUM (Satin Stainless + Black Grip + Heavy 6.5" Full-Underlug Barrel) ---
  const gCyl = new THREE.Mesh(cylGeo, silverSteelMat);
  gCyl.position.set(0, 0.03, -0.055);
  const gUnderlugShape = new THREE.Shape();
  gUnderlugShape.moveTo(0, -0.012);
  gUnderlugShape.lineTo(0.22, -0.012);
  gUnderlugShape.lineTo(0.22, 0.022);
  gUnderlugShape.lineTo(0, 0.022);
  gUnderlugShape.closePath();
  const gBarrelGeo = new THREE.ExtrudeGeometry(gUnderlugShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  gBarrelGeo.translate(0, 0, -0.012);
  gBarrelGeo.rotateY(Math.PI / 2);
  const gBarrel = new THREE.Mesh(gBarrelGeo, silverSteelMat);
  gBarrel.position.set(0, 0.034, -0.1);
  const gSight = new THREE.Mesh(sightGeo, materials.brassAccent);
  gSight.position.set(0, 0.056, -0.31);
  grizzlyMagnumVariant.add(
    new THREE.Mesh(gripGeo, rubberMat),
    new THREE.Mesh(frameGeo, silverSteelMat),
    gCyl,
    gBarrel,
    gSight
  );
  disposables.push(gBarrelGeo);

  // =========================================================================
  // 4. HUNTING KNIVES (TRAPPER POCKET KNIFE vs CARBON HUNTER KNIFE)
  // =========================================================================
  const knifeGroup = new THREE.Group();
  knifeGroup.visible = false;
  root.add(knifeGroup);

  const pocketKnifeVariant = new THREE.Group();
  const skinnerKnifeVariant = new THREE.Group();
  knifeGroup.add(pocketKnifeVariant, skinnerKnifeVariant);

  // --- 4A. TRAPPER POCKET KNIFE (Brass Bolster Folder + Drop-Point Blade) ---
  const pocketHandleShape = new THREE.Shape();
  pocketHandleShape.moveTo(-0.015, -0.105);
  pocketHandleShape.quadraticCurveTo(-0.018, -0.05, -0.014, 0.005);
  pocketHandleShape.lineTo(0.014, 0.005);
  pocketHandleShape.quadraticCurveTo(0.018, -0.05, 0.015, -0.105);
  pocketHandleShape.closePath();
  const pocketHandleGeo = new THREE.ExtrudeGeometry(pocketHandleShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
  });
  pocketHandleGeo.translate(0, 0, -0.008);
  pocketHandleGeo.rotateY(Math.PI / 2);
  const bolsterGeo = new THREE.LatheGeometry(
    [new THREE.Vector2(0, 0), new THREE.Vector2(0.015, 0), new THREE.Vector2(0.015, 0.022), new THREE.Vector2(0, 0.022)],
    12
  );
  const topBolster = new THREE.Mesh(bolsterGeo, materials.brassAccent);
  topBolster.position.y = -0.016;
  const botBolster = new THREE.Mesh(bolsterGeo, materials.brassAccent);
  botBolster.position.y = -0.106;

  const pocketBladeShape = new THREE.Shape();
  pocketBladeShape.moveTo(-0.009, 0.0);
  pocketBladeShape.lineTo(0.011, 0.0);
  pocketBladeShape.lineTo(0.012, 0.11);
  pocketBladeShape.quadraticCurveTo(0.007, 0.148, -0.003, 0.165);
  pocketBladeShape.quadraticCurveTo(-0.009, 0.125, -0.009, 0.0);
  const pocketBladeGeo = new THREE.ExtrudeGeometry(pocketBladeShape, {
    depth: 0.003,
    bevelEnabled: true,
    bevelThickness: 0.0024,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  pocketBladeGeo.translate(0, 0, -0.0015);
  pocketBladeGeo.rotateY(Math.PI / 2);
  pocketKnifeVariant.add(
    new THREE.Mesh(pocketHandleGeo, pocketBoneMat),
    topBolster,
    botBolster,
    new THREE.Mesh(pocketBladeGeo, silverSteelMat)
  );
  disposables.push(pocketHandleGeo, bolsterGeo, pocketBladeGeo);

  // --- 4B. CARBON HUNTER KNIFE (Fixed Clip-Point Blade + Brass Bolster + Stacked Grip) ---
  const knifeBladeShape = new THREE.Shape();
  knifeBladeShape.moveTo(-0.011, 0.0);
  knifeBladeShape.lineTo(0.013, 0.0);
  knifeBladeShape.lineTo(0.015, 0.125);
  knifeBladeShape.quadraticCurveTo(0.013, 0.165, 0.002, 0.215);
  knifeBladeShape.quadraticCurveTo(-0.009, 0.185, -0.011, 0.155);
  knifeBladeShape.closePath();
  const knifeBladeGeo = new THREE.ExtrudeGeometry(knifeBladeShape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0022,
    bevelSegments: 2,
  });
  knifeBladeGeo.translate(0, 0, -0.002);
  knifeBladeGeo.rotateY(Math.PI / 2);
  const knifeBladeMesh = new THREE.Mesh(knifeBladeGeo, forgedBladeMat);

  const knifeGuardShape = new THREE.Shape();
  knifeGuardShape.moveTo(-0.022, -0.006);
  knifeGuardShape.quadraticCurveTo(0, -0.009, 0.022, -0.006);
  knifeGuardShape.lineTo(0.022, 0.006);
  knifeGuardShape.quadraticCurveTo(0, 0.009, -0.022, 0.006);
  knifeGuardShape.closePath();
  const knifeGuardGeo = new THREE.ExtrudeGeometry(knifeGuardShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  knifeGuardGeo.rotateX(Math.PI / 2);
  knifeGuardGeo.rotateY(Math.PI / 2);
  const knifeGuardMesh = new THREE.Mesh(knifeGuardGeo, materials.brassAccent);
  knifeGuardMesh.position.y = 0.002;

  const knifeGripPts = [
    new THREE.Vector2(0, -0.105),
    new THREE.Vector2(0.014, -0.095),
    new THREE.Vector2(0.012, -0.07),
    new THREE.Vector2(0.015, -0.045),
    new THREE.Vector2(0.0125, -0.02),
    new THREE.Vector2(0.014, 0),
    new THREE.Vector2(0, 0),
  ];
  const knifeGripGeo = new THREE.LatheGeometry(knifeGripPts, 14);
  const knifeGripMesh = new THREE.Mesh(knifeGripGeo, materials.leatherMat);
  const knifePommelGeo = new THREE.LatheGeometry(
    [new THREE.Vector2(0, -0.118), new THREE.Vector2(0.015, -0.108), new THREE.Vector2(0.013, -0.095), new THREE.Vector2(0, -0.095)],
    14
  );
  const knifePommelMesh = new THREE.Mesh(knifePommelGeo, materials.brassAccent);
  skinnerKnifeVariant.add(knifeBladeMesh, knifeGuardMesh, knifeGripMesh, knifePommelMesh);
  knifeGroup.rotation.set(-0.58, 0.12, 0.16);
  disposables.push(knifeBladeGeo, knifeGuardGeo, knifeGripGeo, knifePommelGeo);

  // =========================================================================
  // 5. DAGGERS (OUTFITTER STILETTO vs DAMASCUS RIDGE DAGGER)
  // =========================================================================
  const daggerGroup = new THREE.Group();
  daggerGroup.visible = false;
  root.add(daggerGroup);

  const stilettoVariant = new THREE.Group();
  const damascusVariant = new THREE.Group();
  daggerGroup.add(stilettoVariant, damascusVariant);

  // --- 5A. OUTFITTER STILETTO DAGGER (Needle Blade + Straight Crossguard + Dark Ribbed Grip) ---
  const stilettoShape = new THREE.Shape();
  stilettoShape.moveTo(-0.011, 0.0);
  stilettoShape.lineTo(0.011, 0.0);
  stilettoShape.lineTo(0.0, 0.27);
  stilettoShape.closePath();
  const stilettoBladeGeo = new THREE.ExtrudeGeometry(stilettoShape, {
    depth: 0.0035,
    bevelEnabled: true,
    bevelThickness: 0.0032,
    bevelSize: 0.0018,
    bevelSegments: 2,
  });
  stilettoBladeGeo.translate(0, 0, -0.0018);
  stilettoBladeGeo.rotateY(Math.PI / 2);
  const straightGuardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.042),
    new THREE.Vector3(0, 0, 0.042),
  ]);
  const straightGuardGeo = new THREE.TubeGeometry(straightGuardCurve, 6, 0.005, 8, false);
  const stilettoGripGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.115),
      new THREE.Vector2(0.011, -0.105),
      new THREE.Vector2(0.0135, -0.06),
      new THREE.Vector2(0.011, -0.012),
      new THREE.Vector2(0.014, 0),
    ],
    14
  );
  stilettoVariant.add(
    new THREE.Mesh(stilettoBladeGeo, silverSteelMat),
    new THREE.Mesh(straightGuardGeo, matteFinishMat),
    new THREE.Mesh(stilettoGripGeo, rubberMat)
  );
  disposables.push(stilettoBladeGeo, straightGuardGeo, stilettoGripGeo);

  // --- 5B. DAMASCUS RIDGE DAGGER (Broad Fuller Blade + Brass S-Quillon + Leather Grip) ---
  const daggerShape = new THREE.Shape();
  daggerShape.moveTo(-0.018, 0.0);
  daggerShape.lineTo(0.018, 0.0);
  daggerShape.quadraticCurveTo(0.014, 0.16, 0.0, 0.288);
  daggerShape.quadraticCurveTo(-0.014, 0.16, -0.018, 0.0);
  const daggerBladeGeo = new THREE.ExtrudeGeometry(daggerShape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.0038,
    bevelSize: 0.0024,
    bevelSegments: 2,
  });
  daggerBladeGeo.translate(0, 0, -0.002);
  daggerBladeGeo.rotateY(Math.PI / 2);
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, 0),
    new THREE.Vector3(0, 0.255, 0),
  ]);
  const daggerRibGeo = new THREE.TubeGeometry(ribCurve, 4, 0.0036, 6, false);
  const quillonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.014, -0.052),
    new THREE.Vector3(0, -0.004, -0.022),
    new THREE.Vector3(0, 0.0, 0.0),
    new THREE.Vector3(0, 0.004, 0.022),
    new THREE.Vector3(0, -0.014, 0.052),
  ]);
  const quillonGeo = new THREE.TubeGeometry(quillonCurve, 14, 0.0055, 8, false);
  const daggerPommelGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.138),
      new THREE.Vector2(0.016, -0.122),
      new THREE.Vector2(0.012, -0.108),
      new THREE.Vector2(0, -0.108),
    ],
    8
  );
  damascusVariant.add(
    new THREE.Mesh(daggerBladeGeo, silverSteelMat),
    new THREE.Mesh(daggerRibGeo, matteFinishMat),
    new THREE.Mesh(quillonGeo, materials.brassAccent),
    new THREE.Mesh(stilettoGripGeo, materials.leatherMat),
    new THREE.Mesh(daggerPommelGeo, materials.brassAccent)
  );
  daggerGroup.rotation.set(-0.62, 0.08, 0.14);
  disposables.push(daggerBladeGeo, daggerRibGeo, quillonGeo, daggerPommelGeo);

  // =========================================================================
  // 6. SABERS (FRONTIER CAVALRY SABER vs MASTERWORK DRAGOON BASKET SABER)
  // =========================================================================
  const saberGroup = new THREE.Group();
  saberGroup.visible = false;
  root.add(saberGroup);

  const saberShape = new THREE.Shape();
  saberShape.moveTo(-0.014, 0.0);
  saberShape.lineTo(0.014, 0.0);
  saberShape.quadraticCurveTo(0.026, 0.22, 0.068, 0.43);
  saberShape.quadraticCurveTo(0.072, 0.455, 0.056, 0.485);
  saberShape.quadraticCurveTo(0.036, 0.42, 0.022, 0.34);
  saberShape.quadraticCurveTo(0.002, 0.18, -0.014, 0.0);
  const saberBladeGeo = new THREE.ExtrudeGeometry(saberShape, {
    depth: 0.0045,
    bevelEnabled: true,
    bevelThickness: 0.0032,
    bevelSize: 0.0022,
    bevelSegments: 2,
    curveSegments: 18,
  });
  saberBladeGeo.translate(0, 0, -0.0022);
  saberBladeGeo.rotateY(Math.PI / 2);
  const saberBladeMesh = new THREE.Mesh(saberBladeGeo, silverSteelMat);

  const fullerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, -0.006),
    new THREE.Vector3(0, 0.19, -0.012),
    new THREE.Vector3(0, 0.36, -0.038),
  ]);
  const fullerGeo = new THREE.TubeGeometry(fullerCurve, 12, 0.0032, 6, false);
  const fullerMesh = new THREE.Mesh(fullerGeo, matteFinishMat);

  const knuckleBowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.004, 0.034),
    new THREE.Vector3(0, 0.0, -0.032),
    new THREE.Vector3(0, -0.028, -0.056),
    new THREE.Vector3(0, -0.088, -0.052),
    new THREE.Vector3(0, -0.125, -0.012),
  ]);
  const knuckleBowGeo = new THREE.TubeGeometry(knuckleBowCurve, 18, 0.0055, 8, false);
  const saberGuardMesh = new THREE.Mesh(knuckleBowGeo, materials.brassAccent);

  // Extra Dragoon side-branch basket bar (visible on Tier 3 Masterwork Dragoon Saber)
  const dragoonBranchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.012, -0.044),
    new THREE.Vector3(0.026, -0.055, -0.046),
    new THREE.Vector3(0.018, -0.11, -0.018),
  ]);
  const dragoonBranchGeo = new THREE.TubeGeometry(dragoonBranchCurve, 12, 0.0042, 7, false);
  const dragoonBranchMesh = new THREE.Mesh(dragoonBranchGeo, materials.brassAccent);

  const saberGripGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.125),
      new THREE.Vector2(0.014, -0.115),
      new THREE.Vector2(0.016, -0.065),
      new THREE.Vector2(0.013, -0.02),
      new THREE.Vector2(0.016, 0),
    ],
    14
  );
  const saberGripMesh = new THREE.Mesh(saberGripGeo, materials.leatherMat);
  const saberPommelGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.145),
      new THREE.Vector2(0.019, -0.13),
      new THREE.Vector2(0.015, -0.115),
      new THREE.Vector2(0, -0.115),
    ],
    14
  );
  const saberPommelMesh = new THREE.Mesh(saberPommelGeo, materials.brassAccent);

  saberGroup.add(
    saberBladeMesh,
    fullerMesh,
    saberGuardMesh,
    dragoonBranchMesh,
    saberGripMesh,
    saberPommelMesh
  );
  saberGroup.rotation.set(-0.48, 0.08, 0.14);
  disposables.push(saberBladeGeo, fullerGeo, knuckleBowGeo, dragoonBranchGeo, saberGripGeo, saberPommelGeo);

  // =========================================================================
  // 7. LONG-RANGE FIELD BINOCULARS (20x–60x ROOF-PRISM SPOTTING GLASS)
  // =========================================================================
  const binocularsGroup = new THREE.Group();
  binocularsGroup.visible = false;
  root.add(binocularsGroup);

  const binoTubeGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.019, 0),
      new THREE.Vector2(0.02, 0.05),
      new THREE.Vector2(0.022, 0.08),
      new THREE.Vector2(0.027, 0.14),
      new THREE.Vector2(0.028, 0.185),
      new THREE.Vector2(0.024, 0.185),
      new THREE.Vector2(0.021, 0.16),
      new THREE.Vector2(0, 0.16),
    ],
    16
  );
  binoTubeGeo.rotateX(-Math.PI / 2);
  const binoObjLensGeo = new THREE.CircleGeometry(0.023, 16);
  const binoEyeLensGeo = new THREE.CircleGeometry(0.015, 14);
  const binoBridgeGeo = new THREE.BoxGeometry(0.056, 0.016, 0.042);
  const binoWheelGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.028, 14);
  binoWheelGeo.rotateX(Math.PI / 2);
  const binoStrapLugGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.014, 8);
  binoStrapLugGeo.rotateZ(Math.PI / 2);

  for (const side of [-1, 1]) {
    const barrel = new THREE.Mesh(binoTubeGeo, rubberMat);
    barrel.position.set(side * 0.031, 0, 0.06);
    const collar = new THREE.Mesh(ringGeo, thGoldAccentMat);
    collar.scale.set(1.42, 1.42, 0.7);
    collar.position.set(side * 0.031, 0, -0.105);
    const objLens = new THREE.Mesh(binoObjLensGeo, thAlpineOpticMat);
    objLens.position.set(side * 0.031, 0, -0.125);
    objLens.rotation.y = Math.PI;
    const eyeLens = new THREE.Mesh(binoEyeLensGeo, cryoOpticMat);
    eyeLens.position.set(side * 0.031, 0, 0.062);
    const lug = new THREE.Mesh(binoStrapLugGeo, materials.brassAccent);
    lug.position.set(side * 0.06, 0, 0.01);
    binocularsGroup.add(barrel, collar, objLens, eyeLens, lug);
  }
  const binoBridge = new THREE.Mesh(binoBridgeGeo, matteFinishMat);
  binoBridge.position.set(0, 0.004, -0.02);
  const binoWheel = new THREE.Mesh(binoWheelGeo, thGoldAccentMat);
  binoWheel.position.set(0, 0.016, -0.015);
  binocularsGroup.add(binoBridge, binoWheel);
  binocularsGroup.rotation.set(0.08, -0.06, 0);
  disposables.push(binoTubeGeo, binoObjLensGeo, binoEyeLensGeo, binoBridgeGeo, binoWheelGeo, binoStrapLugGeo);

  root.position.set(0.22, -0.21, -0.4);
  camera.add(root);

  let activeCat: WeaponCategory = 'rifle';
  let recoilAmt = 0;
  let recoilVel = 0;
  let meleeSwingProgress = 0;
  let meleeSwingDur = 0.36;

  return {
    root,
    setActiveWeapon: (category, tier, hasScope, scopeId, weaponOrigin = false) => {
      const origin: ReserveId | 'global' =
        weaponOrigin === true
          ? 'glacier_basin'
          : weaponOrigin === false
            ? 'timberline'
            : weaponOrigin;
      const isYukonOrigin = origin === 'glacier_basin';
      const isTianShanOrigin = origin === 'tian_shan';
      const isThunderheadOrigin = origin === 'thunderhead_peaks';

      activeCat = category;
      rifleGroup.visible = category === 'rifle';
      shotgunGroup.visible = category === 'shotgun';
      pistolGroup.visible = category === 'pistol';
      knifeGroup.visible = category === 'knife';
      daggerGroup.visible = category === 'dagger';
      saberGroup.visible = category === 'saber';
      binocularsGroup.visible = category === 'binoculars';

      // Select exact bespoke rifle model by tier
      carbineVariant.visible = category === 'rifle' && tier <= 1;
      boltVariant.visible = category === 'rifle' && tier === 2;
      alpineVariant.visible = category === 'rifle' && tier >= 3;

      const pickStock = (fallbackMat: THREE.Material) =>
        isThunderheadOrigin
          ? thCarbonMat
          : isYukonOrigin
            ? frostLaminateMat
            : isTianShanOrigin
              ? tianShanLacquerMat
              : fallbackMat;
      const pickBarrel = (fallbackMat: THREE.Material) =>
        isThunderheadOrigin
          ? tier >= 3
            ? thGoldAccentMat
            : thTitaniumMat
          : isYukonOrigin
            ? cryoSteelMat
            : isTianShanOrigin
              ? damascusSteelMat
              : fallbackMat;

      (carbineStockMesh.material as any) = pickStock(materials.rifleStock);
      (carbineBarrel.material as any) = pickBarrel(materials.rifleSteel);
      (boltStockMesh.material as any) = pickStock(darkWalnutMat);
      (rifleBarrel.material as any) = pickBarrel(matteFinishMat);
      (alpineStockMesh.material as any) = pickStock(alpineOliveMat);
      (alpineBarrel.material as any) = pickBarrel(matteFinishMat);
      (pumpStockMesh.material as any) = pickStock(rubberMat);
      (pumpTopBarrel.material as any) = pickBarrel(matteFinishMat);
      (ouStockMesh.material as any) = pickStock(materials.rifleStock);
      (ouTopBarrel.material as any) = pickBarrel(materials.rifleSteel);
      (ouBotBarrel.material as any) = isThunderheadOrigin ? thGoldAccentMat : pickBarrel(materials.rifleSteel);

      // Select exact bespoke shotgun & revolver model by tier
      pumpShotgunVariant.visible = category === 'shotgun' && tier <= 2;
      ouShotgunVariant.visible = category === 'shotgun' && tier >= 2 && (tier >= 3 || !isThunderheadOrigin);
      if (category === 'shotgun' && isThunderheadOrigin && tier === 2) {
        pumpShotgunVariant.visible = true;
        ouShotgunVariant.visible = false;
      }
      trailRevolverVariant.visible = category === 'pistol' && tier <= 1;
      grizzlyMagnumVariant.visible = category === 'pistol' && tier >= 2;

      // Select exact bespoke melee blade model by tier
      pocketKnifeVariant.visible = category === 'knife' && tier <= 1;
      skinnerKnifeVariant.visible = category === 'knife' && tier >= 2;
      stilettoVariant.visible = category === 'dagger' && tier <= 1;
      damascusVariant.visible = category === 'dagger' && tier >= 2;
      dragoonBranchMesh.visible = category === 'saber' && tier >= 3;
      saberBladeMesh.material = tier >= 3 ? silverSteelMat : forgedBladeMat;

      scopeAttachGroup.visible = hasScope && (category === 'rifle' || category === 'pistol');
      if (category === 'pistol') {
        scopeAttachGroup.position.set(0, -0.008, -0.04);
        scopeAttachGroup.scale.setScalar(0.75);
      } else {
        scopeAttachGroup.position.set(0, tier >= 3 ? 0.004 : 0, 0);
        const lenScale =
          scopeId === 'scope_th_12_40x'
            ? 1.36
            : scopeId === 'scope_glacier_6_24x' || scopeId === 'scope_celestial_6_24x' || scopeId === 'scope_th_6_24x'
              ? 1.24
              : scopeId === 'scope_8_16x'
                ? 1.18
                : scopeId === 'scope_cryo_3_9x' || scopeId === 'scope_tian_shan_3_9x'
                  ? 1.04
                  : scopeId === 'scope_4_8x'
                    ? 1.0
                    : 0.82;
        const radScale =
          scopeId === 'scope_th_12_40x'
            ? 1.18
            : scopeId === 'scope_glacier_6_24x' || scopeId === 'scope_celestial_6_24x' || scopeId === 'scope_th_6_24x'
              ? 1.12
              : scopeId === 'scope_8_16x'
                ? 1.08
                : 0.96;
        scopeAttachGroup.scale.set(radScale, radScale, lenScale);
      }
      const isCryoScope = scopeId === 'scope_cryo_3_9x' || scopeId === 'scope_glacier_6_24x';
      const isJadeScope = scopeId === 'scope_tian_shan_3_9x' || scopeId === 'scope_celestial_6_24x';
      const isThScope = scopeId === 'scope_th_6_24x' || scopeId === 'scope_th_12_40x';
      scopeTube.material = isThScope
        ? scopeId === 'scope_th_12_40x'
          ? thGoldAccentMat
          : thTitaniumMat
        : isCryoScope
          ? cryoSteelMat
          : isJadeScope
            ? damascusSteelMat
            : scopeId === 'scope_8_16x'
              ? matteFinishMat
              : materials.rifleSteel;
      frontLens.material = isThScope
        ? thAlpineOpticMat
        : isCryoScope
          ? cryoOpticMat
          : isJadeScope
            ? jadeOpticMat
            : materials.scopeGlass;
      rearLens.material = isThScope
        ? thAlpineOpticMat
        : isCryoScope
          ? cryoOpticMat
          : isJadeScope
            ? jadeOpticMat
            : materials.scopeGlass;
    },
    triggerRecoil: (category) => {
      if (category === 'knife' || category === 'dagger' || category === 'saber') {
        meleeSwingDur = category === 'saber' ? 0.42 : category === 'dagger' ? 0.34 : 0.3;
        meleeSwingProgress = 1.0;
        return;
      }
      recoilVel = category === 'shotgun' ? 2.4 : category === 'pistol' ? 1.9 : 1.7;
    },
    update: (
      dt,
      elapsed,
      moveSpeedRatio,
      isScoped,
      swayX,
      swayY,
      isSprinting = false,
      stance = 'standing',
      airVelY = 0,
      landDip = 0,
      isInWater = false
    ) => {
      root.visible = !isScoped;
      if (isScoped) return;

      recoilAmt += recoilVel * dt;
      recoilVel -= recoilAmt * 85 * dt;
      recoilVel *= Math.exp(-12 * dt);
      recoilAmt = Math.max(0, recoilAmt);

      const isMelee = activeCat === 'knife' || activeCat === 'dagger' || activeCat === 'saber';
      if (meleeSwingProgress > 0) {
        meleeSwingProgress = Math.max(0, meleeSwingProgress - dt / meleeSwingDur);
      }

      const isSwimmingCrawl = isInWater && isSprinting && moveSpeedRatio > 0.15;
      const bobFreq = isSwimmingCrawl ? 8.2 : isInWater ? 3.8 : isSprinting ? 11.4 : stance === 'prone' ? 5.2 : 7.2;
      const bobAmp = isSwimmingCrawl ? 1.7 : isInWater ? 0.85 : isSprinting ? 1.45 : stance === 'prone' ? 0.55 : 1.0;
      const walkBobX = Math.cos(elapsed * bobFreq) * 0.0085 * moveSpeedRatio * bobAmp;
      const walkBobY = Math.abs(Math.sin(elapsed * bobFreq)) * 0.0125 * moveSpeedRatio * bobAmp;

      // Sprint barrel cant across chest + energetic arm pump
      const sprintBlend = isSprinting && moveSpeedRatio > 0.15 ? 1 : 0;
      const swimStrokeX = isSwimmingCrawl ? Math.sin(elapsed * 7.6) * 0.065 : 0;
      const swimStrokeY = isSwimmingCrawl ? -0.055 + Math.cos(elapsed * 7.6) * 0.025 : 0;
      const swimStrokeRotZ = isSwimmingCrawl ? Math.sin(elapsed * 7.6) * 0.24 : 0;
      const sprintOffX = sprintBlend * (isMelee ? -0.025 : -0.045) + swimStrokeX;
      const sprintOffY = sprintBlend * -0.028 + swimStrokeY;
      const sprintOffZ = sprintBlend * 0.024;
      const sprintRotX = sprintBlend * (isMelee ? -0.14 : -0.09) + (isSwimmingCrawl ? -0.22 : 0);
      const sprintRotY = sprintBlend * (isMelee ? 0.24 : 0.38);
      const sprintRotZ = sprintBlend * (isMelee ? -0.22 : -0.16) + swimStrokeRotZ;

      // Jump / fall inertia lag & cushioned landing dip
      const airOffY = THREE.MathUtils.clamp(-airVelY * 0.008, -0.055, 0.045) - landDip * 0.42;
      const airRotX = THREE.MathUtils.clamp(airVelY * 0.02, -0.14, 0.12) - landDip * 0.65;

      // Water high-ready sway & stance tuck
      const waterOffY = isInWater ? 0.026 + Math.sin(elapsed * 3.1) * 0.014 : 0;
      const waterRotZ = isInWater ? Math.cos(elapsed * 3.1) * 0.055 : 0;
      const stanceOffY = stance === 'prone' ? 0.014 : stance === 'crouch' ? -0.006 : 0;

      const baseX = activeCat === 'binoculars' ? 0.18 : activeCat === 'pistol' ? 0.19 : isMelee ? 0.24 : 0.22;
      const baseY = activeCat === 'binoculars' ? -0.17 : activeCat === 'pistol' ? -0.18 : activeCat === 'saber' ? -0.22 : isMelee ? -0.19 : -0.21;
      const baseZ = activeCat === 'binoculars' ? -0.32 : activeCat === 'pistol' ? -0.34 : isMelee ? -0.36 : -0.4;

      let swingOffX = 0;
      let swingOffY = 0;
      let swingOffZ = 0;
      let swingRotX = 0;
      let swingRotY = 0;
      let swingRotZ = 0;

      if (isMelee && meleeSwingProgress > 0) {
        const p = 1 - meleeSwingProgress;
        const arc = Math.sin(Math.pow(p, 0.72) * Math.PI);
        if (activeCat === 'dagger') {
          swingOffX = -0.13 * arc;
          swingOffY = 0.04 * arc;
          swingOffZ = -0.24 * arc;
          swingRotX = -0.52 * arc;
          swingRotY = 0.22 * arc;
          swingRotZ = 0.42 * arc;
        } else {
          const sweep = activeCat === 'saber' ? 1.18 : 0.92;
          swingOffX = -0.24 * arc * sweep;
          swingOffY = 0.06 * arc;
          swingOffZ = -0.18 * arc;
          swingRotX = -0.78 * arc;
          swingRotY = 0.62 * arc;
          swingRotZ = 0.92 * arc * sweep;
        }
      }

      root.position.x = THREE.MathUtils.damp(
        root.position.x,
        baseX + walkBobX + swayX * 0.3 + swingOffX + sprintOffX,
        16,
        dt
      );
      root.position.y = THREE.MathUtils.damp(
        root.position.y,
        baseY - walkBobY + swayY * 0.3 + swingOffY + sprintOffY + airOffY + waterOffY + stanceOffY,
        16,
        dt
      );
      root.position.z = THREE.MathUtils.damp(
        root.position.z,
        baseZ + recoilAmt * 0.14 + swingOffZ + sprintOffZ,
        isMelee ? 20 : 16,
        dt
      );

      root.rotation.x = THREE.MathUtils.damp(
        root.rotation.x,
        recoilAmt * 0.26 + swayY * 0.6 + swingRotX + sprintRotX + airRotX,
        isMelee ? 20 : 14,
        dt
      );
      root.rotation.y = THREE.MathUtils.damp(
        root.rotation.y,
        (isMelee ? 0.08 : 0.035) - swayX * 0.6 + swingRotY + sprintRotY,
        isMelee ? 20 : 14,
        dt
      );
      root.rotation.z = THREE.MathUtils.damp(
        root.rotation.z,
        swingRotZ + sprintRotZ + waterRotZ,
        18,
        dt
      );
    },
    dispose: () => {
      camera.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
