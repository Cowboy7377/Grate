import * as THREE from 'three';
import { BiomeId, ReserveId } from '../types/game';
import { MaterialLibrary } from './materials';
import { THUNDERHEAD_WATCHTOWERS } from './watchtowersData';
import { TreeObstacle } from './environment';
import { mergeStaticGroupMeshes } from './meshMerge';
import {
  buildHangingSignboard,
  buildWoodCrate,
  makeBeveledSlab,
  makeStoneMasonryTexture,
} from './shopArchitecture';
import {
  WATCHTOWER_DECK_HALF,
  WATCHTOWER_DECK_HEIGHT,
  getWatchtowerGroundY,
} from './terrain';

export type WatchtowerStationKind =
  | 'watchtower_butcher'
  | 'watchtower_chest'
  | 'watchtower_bed'
  | 'watchtower_optics'
  | 'watchtower_telescope';

export interface ActiveWatchtowerPrompt {
  watchtowerId: string;
  watchtowerName: string;
  biome: BiomeId;
  station: WatchtowerStationKind;
}

export interface WatchtowerTelescopeMount {
  watchtowerId: string;
  watchtowerName: string;
  x: number;
  y: number;
  z: number;
  initialYaw: number;
}

export interface WatchtowerSystem {
  group: THREE.Group;
  obstacles: TreeObstacle[];
  checkInteraction: (px: number, pz: number, py: number) => ActiveWatchtowerPrompt | null;
  checkDiscovery: (px: number, pz: number, discovered: string[]) => string | null;
  getTelescopeMount: (watchtowerId: string) => WatchtowerTelescopeMount | null;
  update: (elapsed: number) => void;
  dispose: () => void;
}

export function createWatchtowerSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  isSoftwareGl = false,
  reserveId: ReserveId = 'timberline'
): WatchtowerSystem {
  const root = new THREE.Group();
  const obstacles: TreeObstacle[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const lanterns: THREE.Mesh[] = [];
  const telescopeHeads: Array<{ head: THREE.Group; baseYaw: number; idx: number }> = [];
  const telescopeMounts = new Map<string, WatchtowerTelescopeMount>();

  if (reserveId !== 'thunderhead_peaks') {
    scene.add(root);
    return {
      group: root,
      obstacles,
      checkInteraction: () => null,
      checkDiscovery: () => null,
      getTelescopeMount: () => null,
      update: () => {},
      dispose: () => {
        scene.remove(root);
      },
    };
  }

  const stoneTex = makeStoneMasonryTexture('#5c6369', '#25292d');
  const stonePadMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.9,
    metalness: 0.06,
  });
  const copperRoofMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b6e61,
    roughness: 0.34,
    metalness: 0.68,
    clearcoat: 0.25,
  });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe6f2,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.32,
  });
  const warmFabricMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d23,
    roughness: 0.88,
    metalness: 0.02,
  });
  const scopeBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2228,
    roughness: 0.28,
    metalness: 0.82,
  });
  disposables.push(stoneTex, stonePadMat, copperRoofMat, windowGlassMat, warmFabricMat, scopeBodyMat);

  const castShadow = !isSoftwareGl;

  // Shared local-to-world transformer matching terrain.ts watchtowerWalkableHeightAt rotation
  const toWorldXZ = (
    wtX: number,
    wtZ: number,
    heading: number,
    lx: number,
    lz: number
  ): { x: number; z: number } => {
    const c = Math.cos(heading);
    const s = Math.sin(heading);
    return {
      x: wtX + lx * c + lz * s,
      z: wtZ - lx * s + lz * c,
    };
  };

  for (let idx = 0; idx < THUNDERHEAD_WATCHTOWERS.length; idx++) {
    const wt = THUNDERHEAD_WATCHTOWERS[idx];
    const baseY = getWatchtowerGroundY(wt.id);
    const tower = new THREE.Group();
    tower.position.set(wt.x, baseY, wt.z);
    tower.rotation.y = wt.heading;
    root.add(tower);

    const isSnowy = wt.biome === 'snowy_treed' || wt.biome === 'snowy_barren';
    const timberMat = isSnowy ? materials.frostTimber : materials.cedarWood;
    const beamMat = materials.pineBark;
    const steelMat = materials.rifleSteel;
    const brassMat = materials.brassAccent;

    // -------------------------------------------------------------------------
    // 1. GROUND STONE FOUNDATION PAD + 4 HEAVY CROSS-BRACED STEEL/TIMBER LEGS
    // -------------------------------------------------------------------------
    const padGeo = makeBeveledSlab(8.6, 0.36, 9.2, 0.04);
    const pad = new THREE.Mesh(padGeo, stonePadMat);
    pad.position.set(0.35, -0.1, 0.4);
    pad.receiveShadow = true;
    tower.add(pad);
    disposables.push(padGeo);

    const stairApronGeo = makeBeveledSlab(2.3, 0.24, 3.2, 0.03);
    const stairApron = new THREE.Mesh(stairApronGeo, stonePadMat);
    stairApron.position.set(3.0, -0.06, 7.2);
    stairApron.receiveShadow = true;
    tower.add(stairApron);
    disposables.push(stairApronGeo);

    const legGeo = makeBeveledSlab(0.42, WATCHTOWER_DECK_HEIGHT + 0.15, 0.42, 0.02);
    const footingGeo = makeBeveledSlab(0.84, 0.48, 0.84, 0.03);
    disposables.push(legGeo, footingGeo);

    const legOffset = WATCHTOWER_DECK_HALF - 0.35; // 2.65
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lx = sx * legOffset;
        const lz = sz * legOffset;
        const footing = new THREE.Mesh(footingGeo, stonePadMat);
        footing.position.set(lx, 0.24, lz);
        footing.castShadow = castShadow;
        const leg = new THREE.Mesh(legGeo, beamMat);
        leg.position.set(lx, WATCHTOWER_DECK_HEIGHT * 0.5, lz);
        leg.castShadow = castShadow;
        tower.add(footing, leg);

        const wPos = toWorldXZ(wt.x, wt.z, wt.heading, lx, lz);
        obstacles.push({ x: wPos.x, z: wPos.z, radius: 0.56 });
      }
    }

    // Horizontal girts & X-bracing bays at y = 3.2 and y = 6.2
    const girtGeo = makeBeveledSlab(legOffset * 2, 0.18, 0.18, 0.012);
    const braceLen = Math.hypot(legOffset * 2, 3.0);
    const braceGeo = makeBeveledSlab(braceLen, 0.12, 0.1, 0.01);
    const braceAng = Math.atan2(3.0, legOffset * 2);
    disposables.push(girtGeo, braceGeo);

    for (const yTier of [3.2, 6.2]) {
      for (const sz of [-1, 1]) {
        const gFB = new THREE.Mesh(girtGeo, timberMat);
        gFB.position.set(0, yTier, sz * legOffset);
        tower.add(gFB);
      }
      for (const sx of [-1, 1]) {
        const gSide = new THREE.Mesh(girtGeo, timberMat);
        gSide.position.set(sx * legOffset, yTier, 0);
        gSide.rotation.y = Math.PI * 0.5;
        tower.add(gSide);
      }
      // Cross braces on North (-Z), South (+Z), and West (-X) faces (leave East clear for stair flight)
      for (const bDir of [-1, 1]) {
        const bN = new THREE.Mesh(braceGeo, steelMat);
        bN.position.set(0, yTier - 1.5, -legOffset);
        bN.rotation.z = bDir * braceAng;
        const bW = new THREE.Mesh(braceGeo, steelMat);
        bW.position.set(-legOffset, yTier - 1.5, 0);
        bW.rotation.y = Math.PI * 0.5;
        bW.rotation.z = bDir * braceAng;
        tower.add(bN, bW);
      }
    }

    // -------------------------------------------------------------------------
    // 2. GROUND BUTCHER TRANSPORTATION STATION (Under the sheltered tower)
    // -------------------------------------------------------------------------
    const butcherGroup = new THREE.Group();
    butcherGroup.position.set(-0.45, 0.08, 0.65);
    tower.add(butcherGroup);

    const counterBaseGeo = makeBeveledSlab(2.15, 0.92, 0.92, 0.02);
    const counterTopGeo = makeBeveledSlab(2.35, 0.12, 1.08, 0.02);
    const counterBase = new THREE.Mesh(counterBaseGeo, timberMat);
    counterBase.position.y = 0.46;
    counterBase.castShadow = castShadow;
    const counterTop = new THREE.Mesh(counterTopGeo, stonePadMat);
    counterTop.position.y = 0.98;
    butcherGroup.add(counterBase, counterTop);
    disposables.push(counterBaseGeo, counterTopGeo);

    // Overhead Scale Beam + Brass Hanging Meat Hook & Scale Pan + Transport Crate
    const postScaleGeo = new THREE.CylinderGeometry(0.045, 0.055, 1.45, 8);
    const armScaleGeo = makeBeveledSlab(0.85, 0.07, 0.07, 0.01);
    const chainGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6);
    const panGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.07, 12);
    const pScale = new THREE.Mesh(postScaleGeo, steelMat);
    pScale.position.set(0.88, 1.72, 0);
    const armScale = new THREE.Mesh(armScaleGeo, steelMat);
    armScale.position.set(0.54, 2.38, 0);
    const chainScale = new THREE.Mesh(chainGeo, brassMat);
    chainScale.position.set(0.2, 2.15, 0);
    const pan = new THREE.Mesh(panGeo, brassMat);
    pan.position.set(0.2, 1.92, 0);
    butcherGroup.add(pScale, armScale, chainScale, pan);
    disposables.push(postScaleGeo, armScaleGeo, chainGeo, panGeo);

    const hoistCrate = buildWoodCrate(0.88, 0.58, 0.62, materials.oakBark, steelMat, disposables);
    hoistCrate.position.set(-1.35, 0, -0.2);
    const crate2 = buildWoodCrate(0.64, 0.44, 0.5, timberMat, brassMat, disposables);
    crate2.position.set(-1.35, 0.58, -0.2);
    crate2.rotation.y = 0.22;
    butcherGroup.add(hoistCrate, crate2);

    const signButcher = buildHangingSignboard(
      'BUTCHER TRANSPORT',
      '5% DISPATCH FEE · FREE AT LV5+',
      '#2d1b18',
      '#e2a944',
      '#f8f1e4',
      materials,
      disposables
    );
    signButcher.position.set(0, 2.55, 0.56);
    signButcher.scale.setScalar(0.72);
    const groundLanternGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const groundLantern = new THREE.Mesh(groundLanternGeo, materials.fireGlow);
    groundLantern.position.set(-0.88, 1.15, 0.35);
    butcherGroup.add(signButcher, groundLantern);
    lanterns.push(groundLantern);
    disposables.push(groundLanternGeo);

    const bWorld = toWorldXZ(wt.x, wt.z, wt.heading, -0.45, 0.65);
    obstacles.push({ x: bWorld.x, z: bWorld.z, radius: 1.25 });

    // -------------------------------------------------------------------------
    // 3. STEEP EXTERIOR EAST STAIRCASE (lx in [2.15, 3.85], lz: +8.0 -> -1.2, y: 0 -> 9.2)
    // -------------------------------------------------------------------------
    const stairStartZ = 8.0;
    const stairEndZ = -1.2;
    const stairSpanZ = stairStartZ - stairEndZ; // 9.2
    const stairLen = Math.hypot(stairSpanZ, WATCHTOWER_DECK_HEIGHT);
    const stairAngle = Math.atan2(WATCHTOWER_DECK_HEIGHT, stairSpanZ);

    const stringerGeo = makeBeveledSlab(0.14, 0.28, stairLen + 0.3, 0.012);
    const treadGeo = makeBeveledSlab(1.62, 0.08, 0.38, 0.01);
    const riserGeo = makeBeveledSlab(1.62, 0.24, 0.05, 0.008);
    disposables.push(stringerGeo, treadGeo, riserGeo);

    for (const sx of [2.18, 3.82]) {
      const str = new THREE.Mesh(stringerGeo, beamMat);
      str.position.set(sx, WATCHTOWER_DECK_HEIGHT * 0.5 - 0.14, (stairStartZ + stairEndZ) * 0.5);
      str.rotation.x = stairAngle;
      str.castShadow = castShadow;
      tower.add(str);
    }

    const numSteps = 30;
    for (let s = 0; s <= numSteps; s++) {
      const t = s / numSteps;
      const sz = THREE.MathUtils.lerp(stairStartZ, stairEndZ, t);
      const sy = t * WATCHTOWER_DECK_HEIGHT;
      const tread = new THREE.Mesh(treadGeo, timberMat);
      tread.position.set(3.0, sy - 0.04, sz);
      tread.receiveShadow = true;
      tread.castShadow = castShadow;
      tower.add(tread);
    }

    // Staircase Handrails & Intermediate Support Posts
    const railBarGeo = new THREE.CylinderGeometry(0.038, 0.038, stairLen + 0.2, 8);
    railBarGeo.rotateX(Math.PI * 0.5);
    const stairPostGeo = new THREE.CylinderGeometry(0.045, 0.05, 1.05, 7);
    const stairSupportLegGeo = makeBeveledSlab(0.18, 4.6, 0.18, 0.01);
    disposables.push(railBarGeo, stairPostGeo, stairSupportLegGeo);

    for (const rx of [2.18, 3.82]) {
      const rail = new THREE.Mesh(railBarGeo, steelMat);
      rail.position.set(rx, WATCHTOWER_DECK_HEIGHT * 0.5 + 0.98, (stairStartZ + stairEndZ) * 0.5);
      rail.rotation.x = stairAngle;
      tower.add(rail);

      for (let p = 0; p <= 5; p++) {
        const t = p / 5;
        const pz = THREE.MathUtils.lerp(stairStartZ, stairEndZ, t);
        const py = t * WATCHTOWER_DECK_HEIGHT;
        const post = new THREE.Mesh(stairPostGeo, steelMat);
        post.position.set(rx, py + 0.52, pz);
        tower.add(post);
      }
    }
    for (const rx of [2.25, 3.75]) {
      const supMid = new THREE.Mesh(stairSupportLegGeo, beamMat);
      supMid.position.set(rx, 2.25, 3.4);
      supMid.castShadow = castShadow;
      tower.add(supMid);
    }

    // Upper Landing Platform (lx in [1.9, 3.9], lz in [-2.8, -0.35]) at y = 9.2
    const landingGeo = makeBeveledSlab(2.05, 0.24, 2.55, 0.02);
    const landing = new THREE.Mesh(landingGeo, timberMat);
    landing.position.set(2.95, WATCHTOWER_DECK_HEIGHT - 0.12, -1.55);
    landing.receiveShadow = true;
    landing.castShadow = castShadow;
    tower.add(landing);
    disposables.push(landingGeo);

    // -------------------------------------------------------------------------
    // 4. ALL-WINDOW OBSERVATION CABIN AT y = +9.2m (6m x 6m) + COPPER PYRAMID ROOF
    // -------------------------------------------------------------------------
    const hw = WATCHTOWER_DECK_HALF; // 3.0
    const floorY = WATCHTOWER_DECK_HEIGHT; // 9.2

    const deckFloorGeo = makeBeveledSlab(hw * 2 + 0.45, 0.26, hw * 2 + 0.45, 0.025);
    const deckFloor = new THREE.Mesh(deckFloorGeo, timberMat);
    deckFloor.position.set(0, floorY - 0.13, 0);
    deckFloor.receiveShadow = true;
    deckFloor.castShadow = castShadow;
    tower.add(deckFloor);
    disposables.push(deckFloorGeo);

    // Lower knee walls (0.85m high) on North, South, West, plus East leaving doorway at lz in [-2.3, -0.8]
    const fullWallKneeGeo = makeBeveledSlab(hw * 2, 0.88, 0.16, 0.015);
    const eastWallKneeGeo = makeBeveledSlab(0.16, 0.88, 3.8, 0.015);
    const kneeN = new THREE.Mesh(fullWallKneeGeo, timberMat);
    kneeN.position.set(0, floorY + 0.44, -hw + 0.08);
    const kneeS = new THREE.Mesh(fullWallKneeGeo, timberMat);
    kneeS.position.set(0, floorY + 0.44, hw - 0.08);
    const kneeW = new THREE.Mesh(fullWallKneeGeo, timberMat);
    kneeW.position.set(-hw + 0.08, floorY + 0.44, 0);
    kneeW.rotation.y = Math.PI * 0.5;
    const kneeE = new THREE.Mesh(eastWallKneeGeo, timberMat);
    kneeE.position.set(hw - 0.08, floorY + 0.44, 1.1);
    tower.add(kneeN, kneeS, kneeW, kneeE);
    disposables.push(fullWallKneeGeo, eastWallKneeGeo);

    // Upper header fascia (y = floorY + 2.48) + 4 heavy corner steel/timber mullions
    const cabinPostGeo = makeBeveledSlab(0.22, 2.65, 0.22, 0.015);
    const midMullionGeo = makeBeveledSlab(0.08, 1.58, 0.08, 0.008);
    const lintelRingGeo = makeBeveledSlab(hw * 2 + 0.2, 0.24, 0.2, 0.015);
    disposables.push(cabinPostGeo, midMullionGeo, lintelRingGeo);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cp = new THREE.Mesh(cabinPostGeo, steelMat);
        cp.position.set(sx * (hw - 0.1), floorY + 1.32, sz * (hw - 0.1));
        tower.add(cp);
      }
      const lNS = new THREE.Mesh(lintelRingGeo, beamMat);
      lNS.position.set(0, floorY + 2.52, sx * (hw - 0.08));
      const lEW = new THREE.Mesh(lintelRingGeo, beamMat);
      lEW.position.set(sx * (hw - 0.08), floorY + 2.52, 0);
      lEW.rotation.y = Math.PI * 0.5;
      tower.add(lNS, lEW);
    }

    // Wraparound Panoramic Glass Windows on all 4 walls
    const fullGlassGeo = new THREE.PlaneGeometry(hw * 2 - 0.36, 1.56);
    const eastGlassGeo = new THREE.PlaneGeometry(3.55, 1.56);
    disposables.push(fullGlassGeo, eastGlassGeo);

    const glassN = new THREE.Mesh(fullGlassGeo, windowGlassMat);
    glassN.position.set(0, floorY + 1.64, -hw + 0.08);
    const glassS = new THREE.Mesh(fullGlassGeo, windowGlassMat);
    glassS.position.set(0, floorY + 1.64, hw - 0.08);
    glassS.rotation.y = Math.PI;
    const glassW = new THREE.Mesh(fullGlassGeo, windowGlassMat);
    glassW.position.set(-hw + 0.08, floorY + 1.64, 0);
    glassW.rotation.y = Math.PI * 0.5;
    const glassE = new THREE.Mesh(eastGlassGeo, windowGlassMat);
    glassE.position.set(hw - 0.08, floorY + 1.64, 1.12);
    glassE.rotation.y = -Math.PI * 0.5;
    tower.add(glassN, glassS, glassW, glassE);

    // Subtle slender window mullions
    for (const mPos of [-1.45, 0, 1.45]) {
      const mN = new THREE.Mesh(midMullionGeo, steelMat);
      mN.position.set(mPos, floorY + 1.64, -hw + 0.08);
      const mS = new THREE.Mesh(midMullionGeo, steelMat);
      mS.position.set(mPos, floorY + 1.64, hw - 0.08);
      const mW = new THREE.Mesh(midMullionGeo, steelMat);
      mW.position.set(-hw + 0.08, floorY + 1.64, mPos);
      tower.add(mN, mS, mW);
    }

    // Door Jambs Framing East Entrance (lz in [-2.3, -0.8])
    const doorJambGeo = makeBeveledSlab(0.14, 2.45, 0.14, 0.01);
    disposables.push(doorJambGeo);
    for (const dz of [-2.35, -0.78]) {
      const dj = new THREE.Mesh(doorJambGeo, timberMat);
      dj.position.set(hw - 0.08, floorY + 1.22, dz);
      tower.add(dj);
    }

    // Overhanging Copper Pyramid Roof + Lightning Finial + Warm Ceiling Lantern
    const roofGeo = new THREE.ConeGeometry(hw * 1.62, 2.1, 4);
    roofGeo.rotateY(Math.PI * 0.25);
    const roof = new THREE.Mesh(roofGeo, copperRoofMat);
    roof.position.set(0, floorY + 3.55, 0);
    roof.castShadow = castShadow;
    const finialGeo = new THREE.CylinderGeometry(0.03, 0.05, 0.85, 8);
    const finial = new THREE.Mesh(finialGeo, brassMat);
    finial.position.set(0, floorY + 4.92, 0);
    const ceilingLampGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const ceilingLamp = new THREE.Mesh(ceilingLampGeo, materials.fireGlow);
    ceilingLamp.position.set(0, floorY + 2.45, 0);
    tower.add(roof, finial, ceilingLamp);
    lanterns.push(ceilingLamp);
    disposables.push(roofGeo, finialGeo, ceilingLampGeo);

    // -------------------------------------------------------------------------
    // 5. UPPER CABIN FURNISHINGS: CHEST, BED, OPTICS BENCH, MOUNTED 20x-60x TELESCOPE
    // -------------------------------------------------------------------------
    // A. Storage Chest (North-West corner: lx = -2.05, lz = -2.0)
    const chestBodyGeo = makeBeveledSlab(1.25, 0.56, 0.68, 0.02);
    const chestLidGeo = makeBeveledSlab(1.3, 0.16, 0.72, 0.025);
    const chestBody = new THREE.Mesh(chestBodyGeo, materials.oakBark);
    chestBody.position.set(-2.05, floorY + 0.28, -2.05);
    const chestLid = new THREE.Mesh(chestLidGeo, timberMat);
    chestLid.position.set(-2.05, floorY + 0.64, -2.05);
    const chestLockGeo = makeBeveledSlab(0.16, 0.18, 0.06, 0.008);
    const chestLock = new THREE.Mesh(chestLockGeo, brassMat);
    chestLock.position.set(-2.05, floorY + 0.52, -1.68);
    tower.add(chestBody, chestLid, chestLock);
    disposables.push(chestBodyGeo, chestLidGeo, chestLockGeo);

    // B. Bunk Bed (South-West corner: lx = -1.95, lz = +1.85)
    const bedFrameGeo = makeBeveledSlab(1.45, 0.34, 2.05, 0.02);
    const mattressGeo = makeBeveledSlab(1.32, 0.2, 1.92, 0.03);
    const blanketGeo = makeBeveledSlab(1.34, 0.22, 1.25, 0.03);
    const pillowGeo = makeBeveledSlab(0.86, 0.14, 0.42, 0.03);
    const bedFrame = new THREE.Mesh(bedFrameGeo, beamMat);
    bedFrame.position.set(-1.95, floorY + 0.24, 1.75);
    const mattress = new THREE.Mesh(mattressGeo, materials.snowWhiteFur);
    mattress.position.set(-1.95, floorY + 0.48, 1.75);
    const blanket = new THREE.Mesh(blanketGeo, warmFabricMat);
    blanket.position.set(-1.95, floorY + 0.5, 2.06);
    const pillow = new THREE.Mesh(pillowGeo, materials.canvasTent);
    pillow.position.set(-1.95, floorY + 0.6, 1.05);
    tower.add(bedFrame, mattress, blanket, pillow);
    disposables.push(bedFrameGeo, mattressGeo, blanketGeo, pillowGeo);

    // C. Optics Workbench (South-East corner: lx = +1.6, lz = +2.1)
    const benchGeo = makeBeveledSlab(1.65, 0.88, 0.72, 0.02);
    const benchTopGeo = makeBeveledSlab(1.75, 0.09, 0.8, 0.015);
    const scopeSampleGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.42, 10);
    scopeSampleGeo.rotateZ(Math.PI * 0.5);
    const bench = new THREE.Mesh(benchGeo, timberMat);
    bench.position.set(1.6, floorY + 0.44, 2.1);
    const benchTop = new THREE.Mesh(benchTopGeo, steelMat);
    benchTop.position.set(1.6, floorY + 0.92, 2.1);
    const sampleOptic = new THREE.Mesh(scopeSampleGeo, brassMat);
    sampleOptic.position.set(1.5, floorY + 1.04, 2.1);
    tower.add(bench, benchTop, sampleOptic);
    disposables.push(benchGeo, benchTopGeo, scopeSampleGeo);

    // D. Mounted High-Magnification Watchtower Telescope (20x - 60x) at Center-North Window
    const tripodHubGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.12, 10);
    const tripodLegGeo = new THREE.CylinderGeometry(0.024, 0.016, 1.32, 7);
    const hubPos = new THREE.Vector3(0.0, floorY + 1.24, -1.55);
    const hub = new THREE.Mesh(tripodHubGeo, brassMat);
    hub.position.copy(hubPos);
    tower.add(hub);
    for (let l = 0; l < 3; l++) {
      const ang = (l / 3) * Math.PI * 2 + 0.35;
      const leg = new THREE.Mesh(tripodLegGeo, beamMat);
      leg.position.set(
        hubPos.x + Math.cos(ang) * 0.24,
        floorY + 0.64,
        hubPos.z + Math.sin(ang) * 0.24
      );
      leg.rotation.z = Math.cos(ang) * 0.28;
      leg.rotation.x = -Math.sin(ang) * 0.28;
      tower.add(leg);
    }

    const scopeHead = new THREE.Group();
    scopeHead.position.set(hubPos.x, floorY + 1.46, hubPos.z);
    const barrelGeo = new THREE.CylinderGeometry(0.072, 0.048, 0.92, 14);
    barrelGeo.rotateX(Math.PI * 0.5);
    const objectiveRingGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.12, 14);
    objectiveRingGeo.rotateX(Math.PI * 0.5);
    const eyepieceGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.18, 12);
    eyepieceGeo.rotateX(Math.PI * 0.5);
    const lensDiscGeo = new THREE.CircleGeometry(0.068, 14);

    const barrel = new THREE.Mesh(barrelGeo, scopeBodyMat);
    const objRing = new THREE.Mesh(objectiveRingGeo, brassMat);
    objRing.position.z = -0.46;
    const eyeRing = new THREE.Mesh(eyepieceGeo, brassMat);
    eyeRing.position.z = 0.48;
    const frontLens = new THREE.Mesh(lensDiscGeo, windowGlassMat);
    frontLens.position.z = -0.525;
    frontLens.rotation.y = Math.PI;
    scopeHead.add(barrel, objRing, eyeRing, frontLens);
    tower.add(scopeHead);
    telescopeHeads.push({ head: scopeHead, baseYaw: 0, idx });
    disposables.push(tripodHubGeo, tripodLegGeo, barrelGeo, objectiveRingGeo, eyepieceGeo, lensDiscGeo);

    // Register world pose for mounted 20x-60x Watchtower Telescope
    const mountWorld = toWorldXZ(wt.x, wt.z, wt.heading, 0.0, -2.05);
    telescopeMounts.set(wt.id, {
      watchtowerId: wt.id,
      watchtowerName: wt.name,
      x: mountWorld.x,
      y: baseY + floorY + 1.52,
      z: mountWorld.z,
      initialYaw: wt.heading,
    });

    // Merge static meshes per watchtower while leaving glow lanterns & animated telescope heads untouched
    const excludeSet = new Set<THREE.Object3D>([...lanterns, scopeHead]);
    mergeStaticGroupMeshes(tower, disposables, { exclude: excludeSet });
  }

  scene.add(root);

  return {
    group: root,
    obstacles,
    checkInteraction: (px, pz, py) => {
      for (let i = 0; i < THUNDERHEAD_WATCHTOWERS.length; i++) {
        const wt = THUNDERHEAD_WATCHTOWERS[i];
        const dx = px - wt.x;
        const dz = pz - wt.z;
        if (dx * dx + dz * dz > 144) continue;

        const c = Math.cos(wt.heading);
        const s = Math.sin(wt.heading);
        const lx = dx * c - dz * s;
        const lz = dx * s + dz * c;
        const baseY = getWatchtowerGroundY(wt.id);
        const deckY = baseY + WATCHTOWER_DECK_HEIGHT;

        // Ground floor Butcher Transportation Station (below deck)
        if (py < deckY - 3.2) {
          if (Math.hypot(lx + 0.45, lz - 0.65) <= 3.6) {
            return {
              watchtowerId: wt.id,
              watchtowerName: wt.name,
              biome: wt.biome,
              station: 'watchtower_butcher',
            };
          }
          continue;
        }

        // Upper panoramic window cabin (chest, bed, optics bench, 20x-60x telescope)
        if (Math.hypot(lx - 0.0, lz + 1.55) <= 2.15) {
          return {
            watchtowerId: wt.id,
            watchtowerName: wt.name,
            biome: wt.biome,
            station: 'watchtower_telescope',
          };
        }
        if (Math.hypot(lx + 2.05, lz + 2.05) <= 2.2) {
          return {
            watchtowerId: wt.id,
            watchtowerName: wt.name,
            biome: wt.biome,
            station: 'watchtower_chest',
          };
        }
        if (Math.hypot(lx + 1.95, lz - 1.75) <= 2.3) {
          return {
            watchtowerId: wt.id,
            watchtowerName: wt.name,
            biome: wt.biome,
            station: 'watchtower_bed',
          };
        }
        if (Math.hypot(lx - 1.6, lz - 2.1) <= 2.3) {
          return {
            watchtowerId: wt.id,
            watchtowerName: wt.name,
            biome: wt.biome,
            station: 'watchtower_optics',
          };
        }
      }
      return null;
    },
    checkDiscovery: (px, pz, discovered) => {
      for (let i = 0; i < THUNDERHEAD_WATCHTOWERS.length; i++) {
        const wt = THUNDERHEAD_WATCHTOWERS[i];
        if (discovered.includes(wt.id)) continue;
        if (Math.hypot(px - wt.x, pz - wt.z) < 24) {
          return wt.id;
        }
      }
      return null;
    },
    getTelescopeMount: (watchtowerId) => telescopeMounts.get(watchtowerId) ?? null,
    update: (elapsed) => {
      for (let i = 0; i < lanterns.length; i++) {
        const sc = 0.92 + Math.sin(elapsed * 8.5 + i * 1.7) * 0.12;
        lanterns[i].scale.setScalar(sc);
      }
      for (let i = 0; i < telescopeHeads.length; i++) {
        const th = telescopeHeads[i];
        th.head.rotation.y = th.baseYaw + Math.sin(elapsed * 0.32 + th.idx * 1.1) * 0.18;
      }
    },
    dispose: () => {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}
