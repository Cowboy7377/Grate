import * as THREE from 'three';
import { CampStationId, ReserveId } from '../types/game';
import { buildForestRopeBridge } from './bridges';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import { mergeStaticGroupMeshes } from './meshMerge';
import { getOutpostsForReserve } from './reserves';
import {
  buildDetailedTireWheel,
  buildEnclosedGableRoof,
  buildHangingSignboard,
  buildOakBarrel,
  buildSculptedNpc,
  buildWoodCrate,
  makeBeveledSlab,
  makeCorrugatedMetalTexture,
  makeStoneMasonryTexture,
} from './shopArchitecture';
import {
  CAMP_ELEVATION,
  DOCK_SURFACE_Y,
  getActiveBridgeSpecs,
  getCampCoords,
  groundHeightAt,
} from './terrain';

export interface OutpostStationHit {
  station: 'dock' | 'vehicle' | 'trader';
  outpostId: string;
}

export interface OutpostSystem {
  group: THREE.Group;
  obstacles: TreeObstacle[];
  checkNearbyStation: (playerX: number, playerZ: number) => OutpostStationHit | null;
  checkDiscovery: (playerX: number, playerZ: number, discovered: string[]) => string | null;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function buildTipiTexture(isYukon = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (isYukon) {
    // Sun-bleached caribou hide & frost-tanned cream parka canvas
    ctx.fillStyle = '#ddd7cb';
    ctx.fillRect(0, 0, 256, 256);

    const topGrad = ctx.createLinearGradient(0, 0, 0, 84);
    topGrad.addColorStop(0, '#5a6875');
    topGrad.addColorStop(1, 'rgba(221, 215, 203, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, 256, 84);

    // Subarctic slate-blue lower wind skirt
    ctx.fillStyle = '#2d4559';
    ctx.fillRect(0, 198, 256, 58);

    // Glacial cyan & ember chevron band
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = '#6da7c9';
      ctx.beginPath();
      ctx.moveTo(x + 16, 148);
      ctx.lineTo(x + 30, 168);
      ctx.lineTo(x + 16, 188);
      ctx.lineTo(x + 2, 168);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#d89b44';
      ctx.beginPath();
      ctx.moveTo(x + 16, 158);
      ctx.lineTo(x + 22, 168);
      ctx.lineTo(x + 16, 178);
      ctx.lineTo(x + 10, 168);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Smoked warm buckskin hide base
    ctx.fillStyle = '#d7c39c';
    ctx.fillRect(0, 0, 256, 256);

    // Darker smoke-cured crown near top
    const topGrad = ctx.createLinearGradient(0, 0, 0, 72);
    topGrad.addColorStop(0, '#5d3e26');
    topGrad.addColorStop(1, 'rgba(215, 195, 156, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, 256, 72);

    // Terracotta earth-ochre lower skirt
    ctx.fillStyle = '#8b4125';
    ctx.fillRect(0, 196, 256, 60);

    // Turquoise & amber frontier diamond band
    ctx.fillStyle = '#2d7671';
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, 146);
      ctx.lineTo(x + 30, 166);
      ctx.lineTo(x + 16, 186);
      ctx.lineTo(x + 2, 166);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c88d32';
      ctx.beginPath();
      ctx.moveTo(x + 16, 156);
      ctx.lineTo(x + 22, 166);
      ctx.lineTo(x + 16, 176);
      ctx.lineTo(x + 10, 166);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2d7671';
    }
  }

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(65, 42, 24, 0.08)' : 'rgba(255, 245, 224, 0.06)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildSculptedTipi(
  tipiMat: THREE.Material,
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  lanterns: THREE.Mesh[],
  castShadow: boolean,
  isYukon = false
): THREE.Group {
  const g = new THREE.Group();

  // 1. Stone / Snow-Block Perimeter Ring & Floor Deck
  const ringStoneGeo = new THREE.DodecahedronGeometry(0.22, 1);
  ringStoneGeo.scale(1.2, 0.55, 0.9);
  disposables.push(ringStoneGeo);
  const blockMat = isYukon ? materials.snowWhiteFur : materials.stoneHearth;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const st = new THREE.Mesh(ringStoneGeo, blockMat);
    st.position.set(Math.cos(a) * 2.55, 0.08, Math.sin(a) * 2.55);
    st.rotation.y = a;
    g.add(st);
  }
  const matGeo = new THREE.CylinderGeometry(2.42, 2.48, 0.1, 22);
  const matMesh = new THREE.Mesh(matGeo, isYukon ? materials.frostTimber : materials.cedarWood);
  matMesh.position.y = 0.05;
  matMesh.receiveShadow = true;
  g.add(matMesh);
  disposables.push(matGeo);

  if (isYukon) {
    // YUKON DOMED CARIBOU-HIDE WINTER CACHE
    const domePts = [
      new THREE.Vector2(2.48, 0.06),
      new THREE.Vector2(2.44, 0.95),
      new THREE.Vector2(2.12, 1.85),
      new THREE.Vector2(1.42, 2.68),
      new THREE.Vector2(0.54, 3.16),
      new THREE.Vector2(0.0, 3.28),
    ];
    const domeGeo = new THREE.LatheGeometry(domePts, 24);
    const dome = new THREE.Mesh(domeGeo, tipiMat);
    dome.castShadow = castShadow;
    dome.receiveShadow = true;
    g.add(dome);

    const snowCapGeo = new THREE.ConeGeometry(1.38, 0.56, 16);
    const snowCap = new THREE.Mesh(snowCapGeo, materials.yukonSnowMat);
    snowCap.position.y = 3.12;
    const midSnowRingGeo = new THREE.TorusGeometry(1.75, 0.22, 7, 18);
    midSnowRingGeo.rotateX(Math.PI / 2);
    const midSnowRing = new THREE.Mesh(midSnowRingGeo, materials.yukonSnowMat);
    midSnowRing.position.y = 2.15;
    g.add(snowCap, midSnowRing);
    disposables.push(domeGeo, snowCapGeo, midSnowRingGeo);

    // Spruce Dome Ribs + Curved Tunnel Porch Entrance (+Z) with snow pillow roof
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 2.48, 0.06, Math.sin(a) * 2.48),
        new THREE.Vector3(Math.cos(a) * 2.1, 1.85, Math.sin(a) * 2.1),
        new THREE.Vector3(0, 3.32, 0),
      ]);
      const ribGeo = new THREE.TubeGeometry(ribCurve, 8, 0.042, 6, false);
      g.add(new THREE.Mesh(ribGeo, materials.frostTimber));
      disposables.push(ribGeo);
    }

    const tunnelArchGeo = new THREE.CylinderGeometry(0.76, 0.84, 1.05, 12, 1, false, 0, Math.PI);
    tunnelArchGeo.rotateZ(Math.PI * 0.5);
    tunnelArchGeo.rotateY(Math.PI * 0.5);
    const tunnel = new THREE.Mesh(tunnelArchGeo, materials.arcticSlateFur);
    tunnel.position.set(0, 1.08, 2.22);
    const tunnelSnowGeo = new THREE.CylinderGeometry(0.84, 0.9, 1.1, 10, 1, false, 0, Math.PI);
    tunnelSnowGeo.rotateZ(Math.PI * 0.5);
    tunnelSnowGeo.rotateY(Math.PI * 0.5);
    const tunnelSnow = new THREE.Mesh(tunnelSnowGeo, materials.yukonSnowMat);
    tunnelSnow.position.set(0, 1.15, 2.22);
    const flapGeo = makeBeveledSlab(1.12, 1.56, 0.08, 0.015);
    const flap = new THREE.Mesh(flapGeo, materials.snowWhiteFur);
    flap.position.set(0, 0.84, 2.66);
    g.add(tunnel, tunnelSnow, flap);
    disposables.push(tunnelArchGeo, tunnelSnowGeo, flapGeo);

    // Exterior Hanging White Arctic Fur Pelts on Birch Drying Rack
    const rackGeo = new THREE.CylinderGeometry(0.036, 0.04, 1.85, 7);
    const legA = new THREE.Mesh(rackGeo, materials.birchBark);
    legA.position.set(-2.55, 0.92, 0.8);
    const legB = new THREE.Mesh(rackGeo, materials.birchBark);
    legB.position.set(-2.05, 0.92, 1.72);
    const bar = new THREE.Mesh(rackGeo, materials.birchBark);
    bar.position.set(-2.3, 1.72, 1.26);
    bar.rotation.x = Math.PI * 0.5;
    bar.rotation.z = -0.5;
    const peltGeo = makeBeveledSlab(0.52, 0.85, 0.06, 0.015);
    const pelt = new THREE.Mesh(peltGeo, materials.snowWhiteFur);
    pelt.position.set(-2.3, 1.28, 1.26);
    pelt.rotation.y = 0.5;
    g.add(legA, legB, bar, pelt);
    disposables.push(rackGeo, peltGeo);
  } else {
    // TIMBERLINE CONICAL PAINTED TIPI
    const coneGeo = new THREE.ConeGeometry(2.48, 4.55, 24, 1, false);
    const cone = new THREE.Mesh(coneGeo, tipiMat);
    cone.position.y = 2.32;
    cone.castShadow = castShadow;
    cone.receiveShadow = true;
    g.add(cone);

    const collarGeo = new THREE.ConeGeometry(0.62, 0.85, 16, 1, false);
    const collar = new THREE.Mesh(collarGeo, materials.leatherMat);
    collar.position.y = 4.35;
    g.add(collar);
    disposables.push(coneGeo, collarGeo);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.68, 0.25);
    wingShape.lineTo(0.45, 0.92);
    wingShape.lineTo(-0.08, 0.72);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.04, bevelEnabled: false });
    disposables.push(wingGeo);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, materials.canvasTent);
      wing.position.set(side * 0.24, 3.82, 0.12);
      wing.rotation.y = side * 0.45;
      wing.rotation.z = side * -0.22;
      g.add(wing);
    }

    const laceGeo = makeBeveledSlab(0.14, 0.032, 0.05, 0.005);
    disposables.push(laceGeo);
    for (let i = 0; i < 6; i++) {
      const ly = 2.1 + i * 0.34;
      const t = ly / 4.55;
      const r = (1 - t) * 2.48;
      const pin = new THREE.Mesh(laceGeo, materials.cedarWood);
      pin.position.set(0, ly, r + 0.02);
      g.add(pin);
    }

    const doorFrameCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.56, 0.08, 2.26),
      new THREE.Vector3(-0.46, 1.48, 1.72),
      new THREE.Vector3(0, 1.92, 1.46),
      new THREE.Vector3(0.46, 1.48, 1.72),
      new THREE.Vector3(0.56, 0.08, 2.26),
    ]);
    const doorFrameGeo = new THREE.TubeGeometry(doorFrameCurve, 14, 0.055, 7, false);
    g.add(new THREE.Mesh(doorFrameGeo, materials.cedarWood));

    const doorShape = new THREE.Shape();
    doorShape.moveTo(-0.54, 0.06);
    doorShape.lineTo(0.54, 0.06);
    doorShape.quadraticCurveTo(0.46, 1.45, 0, 1.88);
    doorShape.quadraticCurveTo(-0.46, 1.45, -0.54, 0.06);
    doorShape.closePath();
    const doorGeo = new THREE.ExtrudeGeometry(doorShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
    const door = new THREE.Mesh(doorGeo, materials.leatherMat);
    door.position.set(0, 0, 2.04);
    door.rotation.x = -0.48;
    g.add(door);
    disposables.push(doorFrameGeo, doorGeo);

    const poleCount = 12;
    for (let i = 0; i < poleCount; i++) {
      const a = (i / poleCount) * Math.PI * 2 + 0.15;
      const poleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5),
        new THREE.Vector3(0, 4.48, 0),
        new THREE.Vector3(-Math.cos(a) * 0.46, 5.32 + (i % 3) * 0.1, -Math.sin(a) * 0.46),
      ]);
      const poleGeo = new THREE.TubeGeometry(poleCurve, 6, 0.046, 6, false);
      const pole = new THREE.Mesh(poleGeo, materials.pineBark);
      pole.castShadow = castShadow;
      g.add(pole);
      disposables.push(poleGeo);
    }

    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.35 + Math.cos(ang) * 0.65, 0, 1.25 + Math.sin(ang) * 0.65),
        new THREE.Vector3(-2.35, 1.92, 1.25),
      ]);
      const legGeo = new THREE.TubeGeometry(legCurve, 3, 0.036, 6, false);
      g.add(new THREE.Mesh(legGeo, materials.cedarWood));
      disposables.push(legGeo);
    }
  }

  const bundleGeo = new THREE.CapsuleGeometry(0.18, 0.42, 5, 8);
  bundleGeo.rotateZ(Math.PI / 2);
  const b1 = new THREE.Mesh(bundleGeo, isYukon ? materials.snowWhiteFur : materials.leatherMat);
  b1.position.set(1.92, 0.22, 1.65);
  b1.rotation.y = 0.42;
  const b2 = new THREE.Mesh(bundleGeo, isYukon ? materials.arcticSlateFur : materials.clothTrader);
  b2.position.set(2.12, 0.22, 1.38);
  b2.rotation.y = -0.3;
  g.add(b1, b2);
  disposables.push(bundleGeo);

  // Hanging Copper Trapper Lantern by Doorway
  const postCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.22, 0, 2.2),
    new THREE.Vector3(1.22, 2.18, 2.2),
    new THREE.Vector3(0.88, 2.24, 2.38),
  ]);
  const postGeo = new THREE.TubeGeometry(postCurve, 6, 0.042, 7, false);
  const lampGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const lamp = new THREE.Mesh(lampGeo, materials.fireGlow);
  lamp.position.set(0.88, 2.08, 2.38);
  g.add(new THREE.Mesh(postGeo, isYukon ? materials.frostTimber : materials.cedarWood), lamp);
  lanterns.push(lamp);
  disposables.push(postGeo, lampGeo);

  const sign = buildHangingSignboard(
    isYukon ? 'WINTER CACHE' : 'TRAPPER TIPI',
    isYukon ? 'YUKON CALLS & BARTER' : 'ANIMAL CALLS & BARTER',
    isYukon ? '#1c2b3a' : '#4f2719',
    isYukon ? '#7fb3d5' : '#d49b35',
    isYukon ? '#edf4fa' : '#f2efe9',
    materials,
    disposables
  );
  sign.position.set(-1.35, 1.75, 2.18);
  sign.scale.setScalar(0.75);
  const signLegGeo = new THREE.CylinderGeometry(0.036, 0.045, 2.05, 7);
  const signLeg = new THREE.Mesh(signLegGeo, isYukon ? materials.frostTimber : materials.cedarWood);
  signLeg.position.set(-1.35, 1.02, 2.18);
  g.add(sign, signLeg);
  disposables.push(signLegGeo);

  return g;
}

function buildVehicleShopTent(
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  lanterns: THREE.Mesh[],
  castShadow: boolean,
  isYukon = false
): THREE.Group {
  const g = new THREE.Group();
  const tinTex = makeCorrugatedMetalTexture(isYukon ? '#7f8c94' : '#636d6e');
  const tinMat = new THREE.MeshStandardMaterial({
    map: tinTex,
    roughness: isYukon ? 0.42 : 0.48,
    metalness: isYukon ? 0.72 : 0.62,
  });
  const stoneTex = makeStoneMasonryTexture('#5c5c58', '#333432');
  const padStoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.05 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xbec7cc, roughness: 0.28, metalness: 0.84 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.92, metalness: 0.05 });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: isYukon ? 0x265b86 : 0x9b2820,
    roughness: 0.44,
    metalness: 0.35,
  });
  const postTimberMat = isYukon ? materials.frostTimber : materials.pineBark;
  const trimTimberMat = isYukon ? materials.frostTimber : materials.cedarWood;
  disposables.push(tinTex, tinMat, stoneTex, padStoneMat, alloyMat, rubberMat, crimsonMat);

  const w = 5.4;
  const d = 4.6;
  const hw = w * 0.5;
  const hd = d * 0.5;

  // 1. Stone-curbed Outfitter Mechanic Pad + Timber Duckboard Strips
  const padGeo = makeBeveledSlab(w + 0.3, 0.2, d + 0.3, 0.025);
  const pad = new THREE.Mesh(padGeo, padStoneMat);
  pad.position.y = 0.1;
  pad.receiveShadow = true;
  g.add(pad);
  disposables.push(padGeo);

  const deckPlankGeo = makeBeveledSlab(w - 0.16, 0.05, 0.36, 0.008);
  disposables.push(deckPlankGeo);
  for (let i = -4; i <= 4; i++) {
    const dp = new THREE.Mesh(
      deckPlankGeo,
      isYukon ? materials.frostTimber : i % 2 === 0 ? materials.oakBark : materials.cedarWood
    );
    dp.position.set(0, 0.22, i * 0.42);
    dp.receiveShadow = true;
    g.add(dp);
  }

  // 2. 6 Heavy Timber Posts + Diagonal Steel Gusset Braces + Enclosed Corrugated Tin Roof
  const postGeo = makeBeveledSlab(0.18, 2.38, 0.18, 0.015);
  const braceGeo = makeBeveledSlab(0.65, 0.075, 0.075, 0.008);
  disposables.push(postGeo, braceGeo);
  for (const px of [-hw + 0.22, 0, hw - 0.22]) {
    for (const pz of [-hd + 0.22, hd - 0.22]) {
      const post = new THREE.Mesh(postGeo, postTimberMat);
      post.position.set(px, 1.38, pz);
      post.castShadow = castShadow;
      g.add(post);
    }
  }
  for (const side of [-1, 1]) {
    const br = new THREE.Mesh(braceGeo, materials.rifleSteel);
    br.position.set(side * (hw - 0.46), 2.32, hd - 0.22);
    br.rotation.z = side * 0.72;
    g.add(br);
  }

  // Rear Half-Clad Workshop Wall & Tool Pegboard
  const rearWallGeo = makeBeveledSlab(w - 0.44, 1.95, 0.14, 0.012);
  const rearWall = new THREE.Mesh(rearWallGeo, trimTimberMat);
  rearWall.position.set(0, 1.18, -hd + 0.22);
  const pegBoardGeo = makeBeveledSlab(2.4, 0.96, 0.04, 0.006);
  const pegBoard = new THREE.Mesh(pegBoardGeo, materials.charredLog);
  pegBoard.position.set(0, 1.68, -hd + 0.32);
  g.add(rearWall, pegBoard);
  disposables.push(rearWallGeo, pegBoardGeo);

  // Hanging Wrenches on Pegboard
  const wrenchShaftGeo = makeBeveledSlab(0.036, 0.34, 0.02, 0.004);
  const wrenchHeadGeo = new THREE.TorusGeometry(0.042, 0.014, 6, 10, Math.PI * 1.45);
  disposables.push(wrenchShaftGeo, wrenchHeadGeo);
  for (let i = 0; i < 6; i++) {
    const wx = -0.85 + i * 0.32;
    const ws = new THREE.Mesh(wrenchShaftGeo, alloyMat);
    ws.position.set(wx, 1.72 - (i % 2) * 0.05, -hd + 0.36);
    const wh = new THREE.Mesh(wrenchHeadGeo, alloyMat);
    wh.position.set(wx, 1.9 - (i % 2) * 0.05, -hd + 0.36);
    g.add(ws, wh);
  }

  // Enclosed Corrugated Steel Roof Canopy
  g.add(
    buildEnclosedGableRoof(
      w,
      d,
      2.55,
      3.48,
      tinMat,
      postTimberMat,
      isYukon ? materials.snowWhiteFur : materials.rifleSteel,
      disposables,
      castShadow
    )
  );
  if (isYukon) {
    // Multi-layered roof snow slabs, ridge drift pillows & eave icicles
    const slopeRun = w * 0.5 + 0.34;
    const slopeRise = 3.48 - 2.55;
    const slopeLen = Math.hypot(slopeRun, slopeRise);
    const slopeAng = Math.atan2(slopeRise, slopeRun);
    const baseSnowGeo = makeBeveledSlab(slopeLen * 0.98, 0.11, d + 0.56, 0.025);
    const upperDriftGeo = new THREE.SphereGeometry(0.65, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    upperDriftGeo.scale(1.65, 0.32, 1.35);
    const ridgeGeo = makeBeveledSlab(0.46, 0.14, d + 0.62, 0.03);
    const icicleGeo = new THREE.ConeGeometry(0.028, 0.25, 5);
    disposables.push(baseSnowGeo, upperDriftGeo, ridgeGeo, icicleGeo);

    for (const side of [-1, 1]) {
      const snowSlab = new THREE.Mesh(baseSnowGeo, materials.yukonSnowMat);
      snowSlab.position.set(side * slopeRun * 0.5, (2.55 + 3.48) * 0.5 + 0.09, 0);
      snowSlab.rotation.z = -side * slopeAng;
      g.add(snowSlab);

      for (const dz of [-1.25, 0.15, 1.35]) {
        const drift = new THREE.Mesh(upperDriftGeo, materials.yukonSnowMat);
        drift.position.set(side * slopeRun * 0.52, (2.55 + 3.48) * 0.5 + 0.14, dz);
        drift.rotation.z = -side * slopeAng;
        g.add(drift);
      }

      for (let zi = -d * 0.42; zi <= d * 0.44; zi += 0.52) {
        const ic = new THREE.Mesh(icicleGeo, alloyMat);
        ic.position.set(side * (w * 0.5 + 0.28), 2.43, zi);
        ic.scale.y = 0.75 + (Math.abs(Math.round(zi * 5)) % 3) * 0.22;
        ic.rotation.x = Math.PI;
        g.add(ic);
      }
    }
    const ridgeSnow = new THREE.Mesh(ridgeGeo, materials.yukonSnowMat);
    ridgeSnow.position.set(0, 3.57, 0);
    g.add(ridgeSnow);
  }

  // 3. Heavy Steel Mechanic Workbench + Bench Vise
  const benchTopGeo = makeBeveledSlab(2.45, 0.1, 0.85, 0.014);
  const benchLegGeo = makeBeveledSlab(0.1, 0.82, 0.1, 0.008);
  const benchTop = new THREE.Mesh(benchTopGeo, materials.rifleSteel);
  benchTop.position.set(0, 1.04, -hd + 0.76);
  benchTop.castShadow = castShadow;
  g.add(benchTop);
  disposables.push(benchTopGeo, benchLegGeo);
  for (const [lx, lz] of [
    [-1.08, -hd + 0.42],
    [1.08, -hd + 0.42],
    [-1.08, -hd + 1.08],
    [1.08, -hd + 1.08],
  ]) {
    const leg = new THREE.Mesh(benchLegGeo, materials.rifleSteel);
    leg.position.set(lx, 0.62, lz);
    g.add(leg);
  }
  const viseGeo = makeBeveledSlab(0.24, 0.2, 0.18, 0.015);
  const vise = new THREE.Mesh(viseGeo, crimsonMat);
  vise.position.set(0.88, 1.18, -hd + 1.04);
  g.add(vise);
  disposables.push(viseGeo);

  // 4. Spare Tires / Track Pod + 55-Gallon Oil or Antifreeze Drum
  for (let i = 0; i < 4; i++) {
    const wheel = buildDetailedTireWheel(0.38, 0.145, rubberMat, alloyMat, materials.brassAccent, disposables);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-1.62 + (i % 2) * 0.07, 0.34 + i * 0.28, 0.85);
    wheel.rotation.z = i * 0.6;
    g.add(wheel);
  }
  const uprightWheel = buildDetailedTireWheel(0.4, 0.15, rubberMat, alloyMat, materials.brassAccent, disposables);
  uprightWheel.position.set(-1.68, 0.64, -0.35);
  uprightWheel.rotation.y = 0.48;
  g.add(uprightWheel);

  const drumGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.92, 16);
  const drumRibGeo = new THREE.TorusGeometry(0.325, 0.018, 6, 16);
  drumRibGeo.rotateX(Math.PI / 2);
  const drum = new THREE.Mesh(drumGeo, crimsonMat);
  drum.position.set(1.75, 0.68, -0.95);
  drum.castShadow = castShadow;
  g.add(drum);
  for (const ry of [0.38, 0.68, 0.98]) {
    const rib = new THREE.Mesh(drumRibGeo, materials.rifleSteel);
    rib.position.set(1.75, ry, -0.95);
    g.add(rib);
  }
  const canGeo = makeBeveledSlab(0.34, 0.46, 0.22, 0.018);
  const nozzleGeo = new THREE.CylinderGeometry(0.025, 0.032, 0.14, 7);
  const can = new THREE.Mesh(canGeo, crimsonMat);
  can.position.set(1.78, 0.44, 0.65);
  const nozzle = new THREE.Mesh(nozzleGeo, materials.brassAccent);
  nozzle.position.set(1.78, 0.72, 0.65);
  g.add(can, nozzle);
  disposables.push(drumGeo, drumRibGeo, canGeo, nozzleGeo);

  const crate = buildWoodCrate(0.75, 0.48, 0.55, trimTimberMat, postTimberMat, disposables);
  crate.position.set(0.25, 0.22, -0.15);
  g.add(crate);

  const sign = buildHangingSignboard(
    isYukon ? 'TRACKED FLEET DEPOT' : 'TRAIL & TIRE BAY',
    isYukon ? 'SNOWCATS · HAULERS · QUADS' : 'ATVS · UTVS · FLEET SERVICE',
    isYukon ? '#1b2b3a' : '#2a3032',
    isYukon ? '#7fb3d5' : '#d49b35',
    isYukon ? '#edf4fa' : '#f2efe9',
    materials,
    disposables
  );
  sign.position.set(0, 2.98, hd + 0.34);
  g.add(sign);

  const lampGeo = new THREE.SphereGeometry(0.12, 8, 8);
  const lamp = new THREE.Mesh(lampGeo, materials.fireGlow);
  lamp.position.set(-1.35, 2.38, hd + 0.08);
  g.add(lamp);
  lanterns.push(lamp);
  disposables.push(lampGeo);

  const npc = buildSculptedNpc(
    materials.clothVehicle,
    isYukon ? materials.snowWhiteFur : materials.leatherMat,
    materials,
    true,
    disposables,
    { beardMat: materials.charredLog }
  );
  npc.position.set(1.38, 0.22, 1.38);
  npc.rotation.y = -0.45;
  g.add(npc);

  return g;
}

export function createOutpostSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  isSoftwareGl = false,
  reserveId: ReserveId = 'timberline'
): OutpostSystem {
  const isYukon = reserveId === 'glacier_basin';
  const reserveOutposts = getOutpostsForReserve(reserveId);
  const root = new THREE.Group();
  const obstacles: TreeObstacle[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const stationAnchors: Array<{ station: 'dock' | 'vehicle' | 'trader'; outpostId: string; x: number; z: number; r: number }> = [];
  const lanterns: THREE.Mesh[] = [];

  const camp = getCampCoords(reserveId);

  // =========================================================================
  // 1. BASE CAMP EAST HARBOR DOCK (Rebuilt Sculpted Cedar Timber + Ramp Buried Into Ground)
  // =========================================================================
  const dockGroup = new THREE.Group();
  dockGroup.position.set(camp.x, 0, camp.z);
  root.add(dockGroup);

  const deckTopY = DOCK_SURFACE_Y; // -0.54 walkable surface
  const rampStartX = 23.75;
  const rampEndX = 30.6;
  const rampDx = rampEndX - rampStartX;
  const rampDy = CAMP_ELEVATION - deckTopY;
  const rampSlopeAngle = Math.atan2(rampDy, rampDx); // downward angle going +X
  const rampLen = Math.hypot(rampDx, rampDy);

  // Reusable sculpted beveled plank builder (ExtrudeGeometry — zero bare BoxGeometry slabs)
  const makeBeveledPlank = (lenX: number, thickY: number, widthZ: number): THREE.BufferGeometry => {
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
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    g.translate(0, 0, -widthZ * 0.5);
    return g;
  };

  // A. Sculpted Stone Bank Retaining Abutment & Ground-Embedded Apron (x = 21.5 .. 24.0)
  const apronDx = 23.82 - 21.45;
  const apronDrop = 0.58;
  const apronLen = Math.hypot(apronDx, apronDrop);
  const apronAngle = -Math.atan2(apronDrop, apronDx);
  const apronStringerGeo = makeBeveledPlank(apronLen + 0.35, 0.24, 0.24);
  disposables.push(apronStringerGeo);
  for (const sz of [-1.42, -0.48, 0.48, 1.42]) {
    const str = new THREE.Mesh(apronStringerGeo, materials.pineBark);
    str.position.set(22.64, CAMP_ELEVATION - apronDrop * 0.5 - 0.1, sz);
    str.rotation.z = -apronAngle;
    str.castShadow = !isSoftwareGl;
    str.receiveShadow = true;
    dockGroup.add(str);
  }

  // Embedded ground transition planks emerging from earth (x = 21.9 .. 23.75)
  const apronPlankGeo = makeBeveledPlank(0.28, 0.075, 3.36);
  disposables.push(apronPlankGeo);
  for (let i = 0; i < 6; i++) {
    const frac = i / 5;
    const px = THREE.MathUtils.lerp(22.05, 23.68, frac);
    const py = THREE.MathUtils.lerp(CAMP_ELEVATION - 0.26, CAMP_ELEVATION - 0.035, frac);
    const pm = new THREE.Mesh(apronPlankGeo, i % 2 === 0 ? materials.cedarWood : materials.oakBark);
    pm.position.set(px, py, 0);
    pm.rotation.z = 0.14;
    pm.castShadow = !isSoftwareGl;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  // Curb Stone Headwall Cheeks flanking the buried ramp mouth
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(21.4, CAMP_ELEVATION - 0.9);
  cheekShape.lineTo(24.8, CAMP_ELEVATION - 1.9);
  cheekShape.lineTo(24.6, CAMP_ELEVATION - 0.15);
  cheekShape.quadraticCurveTo(23.1, CAMP_ELEVATION + 0.26, 21.5, CAMP_ELEVATION - 0.06);
  cheekShape.closePath();
  const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  cheekGeo.translate(0, 0, -0.18);
  disposables.push(cheekGeo);
  for (const cz of [-1.86, 1.86]) {
    const ck = new THREE.Mesh(cheekGeo, materials.stoneHearth);
    ck.position.z = cz;
    ck.castShadow = !isSoftwareGl;
    ck.receiveShadow = true;
    dockGroup.add(ck);
  }

  // B. Main Sloped Access Ramp (x = 23.75 .. 30.6)
  const rampStringerGeo = makeBeveledPlank(rampLen + 0.65, 0.24, 0.22);
  disposables.push(rampStringerGeo);
  for (const sz of [-1.42, 0, 1.42]) {
    const str = new THREE.Mesh(rampStringerGeo, materials.pineBark);
    str.position.set(
      (rampStartX + rampEndX) * 0.5 - Math.sin(rampSlopeAngle) * 0.12,
      (CAMP_ELEVATION + deckTopY) * 0.5 - Math.cos(rampSlopeAngle) * 0.14,
      sz
    );
    str.rotation.z = -rampSlopeAngle;
    str.castShadow = !isSoftwareGl;
    str.receiveShadow = true;
    dockGroup.add(str);
  }

  const rampPlankGeo = makeBeveledPlank(0.32, 0.08, 3.46);
  disposables.push(rampPlankGeo);
  const rampPlankCount = 20;
  for (let i = 0; i < rampPlankCount; i++) {
    const t = (i + 0.5) / rampPlankCount;
    const px = THREE.MathUtils.lerp(rampStartX, rampEndX, t);
    const py = THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, t) - 0.042;
    const pm = new THREE.Mesh(rampPlankGeo, i % 3 === 0 ? materials.oakBark : materials.cedarWood);
    pm.position.set(px, py, 0);
    pm.rotation.z = -rampSlopeAngle;
    pm.castShadow = false;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  // C. Main Harbor Pier (x = 30.3 .. 40.8, |z| <= 2.0)
  const pierBeamGeo = makeBeveledPlank(10.5, 0.24, 0.22);
  disposables.push(pierBeamGeo);
  for (const bz of [-1.62, 0, 1.62]) {
    const bm = new THREE.Mesh(pierBeamGeo, materials.pineBark);
    bm.position.set(35.55, deckTopY - 0.19, bz);
    bm.castShadow = false;
    dockGroup.add(bm);
  }

  const pierPlankGeo = makeBeveledPlank(0.32, 0.085, 3.92);
  disposables.push(pierPlankGeo);
  for (let i = 0; i < 29; i++) {
    const px = 30.48 + i * 0.36;
    const pm = new THREE.Mesh(pierPlankGeo, i % 4 === 0 ? materials.oakBark : materials.cedarWood);
    pm.position.set(px, deckTopY - 0.042, 0);
    pm.castShadow = false;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  // D. T-Head Mooring Platform (x = 38.2 .. 41.0, |z| <= 5.0)
  const tBeamGeo = makeBeveledPlank(0.22, 0.24, 9.8);
  disposables.push(tBeamGeo);
  for (const bx of [38.55, 40.65]) {
    const tb = new THREE.Mesh(tBeamGeo, materials.pineBark);
    tb.position.set(bx, deckTopY - 0.19, 0);
    dockGroup.add(tb);
  }
  const tWingPlankGeo = makeBeveledPlank(2.74, 0.085, 0.34);
  disposables.push(tWingPlankGeo);
  for (let zi = -12; zi <= 12; zi++) {
    const pz = zi * 0.39;
    if (Math.abs(pz) < 1.92) continue;
    const pm = new THREE.Mesh(tWingPlankGeo, zi % 3 === 0 ? materials.oakBark : materials.cedarWood);
    pm.position.set(39.6, deckTopY - 0.042, pz);
    pm.castShadow = false;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  const rubRailGeo = makeBeveledPlank(0.14, 0.14, 9.9);
  disposables.push(rubRailGeo);
  const rubRail = new THREE.Mesh(rubRailGeo, materials.charredLog);
  rubRail.position.set(40.98, deckTopY - 0.14, 0);
  dockGroup.add(rubRail);

  // E. Turned Timber Mooring Pilings + Coiled Hemp Ropes
  const buildTurnedPiling = (topAboveDeck: number) => {
    const pts = [
      new THREE.Vector2(0, -3.7),
      new THREE.Vector2(0.19, -3.7),
      new THREE.Vector2(0.165, 0),
      new THREE.Vector2(0.145, topAboveDeck * 0.72),
      new THREE.Vector2(0.118, topAboveDeck * 0.77),
      new THREE.Vector2(0.142, topAboveDeck * 0.83),
      new THREE.Vector2(0.135, topAboveDeck - 0.06),
      new THREE.Vector2(0.0, topAboveDeck + 0.04),
    ];
    return new THREE.LatheGeometry(pts, 12);
  };

  const ropeCoilGeo = new THREE.TorusGeometry(0.165, 0.032, 7, 14);
  ropeCoilGeo.rotateX(Math.PI / 2);
  const cleatGeo = makeBeveledPlank(0.11, 0.055, 0.38);
  disposables.push(ropeCoilGeo, cleatGeo);

  const pilingCoords: Array<[number, number, number, boolean]> = [
    [23.9, -1.85, 1.05, false],
    [23.9, 1.85, 1.05, false],
    [27.2, -1.85, 1.05, false],
    [27.2, 1.85, 1.05, false],
    [30.6, -2.02, 1.15, true],
    [30.6, 2.02, 1.15, true],
    [34.6, -2.02, 1.15, true],
    [34.6, 2.02, 1.15, true],
    [38.4, -4.92, 1.45, true],
    [38.4, 4.92, 1.45, true],
    [40.9, -4.92, 1.55, true],
    [40.9, 4.92, 1.55, true],
    [40.9, -2.02, 1.4, true],
    [40.9, 2.02, 1.4, true],
  ];

  for (const [px, pz, topH, hasRope] of pilingCoords) {
    const baseDeck = px < 30.6 ? THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, THREE.MathUtils.clamp((px - rampStartX) / rampDx, 0, 1)) : deckTopY;
    const pGeo = buildTurnedPiling(topH);
    const pm = new THREE.Mesh(pGeo, materials.pineBark);
    pm.position.set(px, baseDeck, pz);
    pm.castShadow = !isSoftwareGl;
    dockGroup.add(pm);
    disposables.push(pGeo);

    if (hasRope) {
      const coil = new THREE.Mesh(ropeCoilGeo, materials.antler);
      coil.position.set(px, baseDeck + topH * 0.78, pz);
      dockGroup.add(coil);
    }
  }

  for (const [cx, cz, ry] of [
    [34.2, -1.84, 0],
    [34.2, 1.84, 0],
    [40.75, -3.4, Math.PI * 0.5],
    [40.75, 3.4, Math.PI * 0.5],
    [40.75, -0.8, Math.PI * 0.5],
    [40.75, 0.8, Math.PI * 0.5],
  ] as Array<[number, number, number]>) {
    const cleat = new THREE.Mesh(cleatGeo, materials.brassAccent);
    cleat.position.set(cx, deckTopY + 0.03, cz);
    cleat.rotation.y = ry;
    dockGroup.add(cleat);
  }

  // F. Catenary Hemp Rope Guardrails
  for (const sideZ of [-1.85, 1.85]) {
    const railX = sideZ < 0 ? -1 : 1;
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(23.9, CAMP_ELEVATION + 0.84, sideZ),
      new THREE.Vector3(25.55, THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, 0.25) + 0.74, sideZ),
      new THREE.Vector3(27.2, THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, 0.5) + 0.84, sideZ),
      new THREE.Vector3(28.9, THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, 0.75) + 0.74, sideZ),
      new THREE.Vector3(30.6, deckTopY + 0.92, railX * 2.02),
      new THREE.Vector3(32.6, deckTopY + 0.8, railX * 2.02),
      new THREE.Vector3(34.6, deckTopY + 0.92, railX * 2.02),
      new THREE.Vector3(36.5, deckTopY + 0.8, railX * 2.02),
      new THREE.Vector3(38.4, deckTopY + 0.94, railX * 2.02),
    ]);
    const rGeo = new THREE.TubeGeometry(rCurve, 26, 0.028, 6, false);
    const rMesh = new THREE.Mesh(rGeo, materials.antler);
    rMesh.castShadow = !isSoftwareGl;
    dockGroup.add(rMesh);
    disposables.push(rGeo);
  }

  // G. Sculpted Wrought-Iron Gooseneck Harbor Lantern at Dock Head
  const lanternArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(40.9, deckTopY + 1.5, -4.92),
    new THREE.Vector3(40.9, deckTopY + 2.25, -4.92),
    new THREE.Vector3(40.6, deckTopY + 2.55, -4.65),
    new THREE.Vector3(40.35, deckTopY + 2.38, -4.45),
  ]);
  const armGeo = new THREE.TubeGeometry(lanternArmCurve, 12, 0.032, 7, false);
  const cowlLanternGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.11, 0.03),
      new THREE.Vector2(0.08, 0.1),
      new THREE.Vector2(0.14, 0.28),
      new THREE.Vector2(0.04, 0.36),
      new THREE.Vector2(0, 0.38),
    ],
    10
  );
  const mantleGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0.08),
      new THREE.Vector2(0.075, 0.14),
      new THREE.Vector2(0.075, 0.24),
      new THREE.Vector2(0, 0.27),
    ],
    10
  );
  const lanternCap = new THREE.Mesh(cowlLanternGeo, materials.brassAccent);
  lanternCap.position.set(40.35, deckTopY + 2.0, -4.45);
  const dockLantern = new THREE.Mesh(mantleGeo, materials.fireGlow);
  dockLantern.position.set(40.35, deckTopY + 2.0, -4.45);
  dockGroup.add(new THREE.Mesh(armGeo, materials.rifleSteel), lanternCap, dockLantern);
  lanterns.push(dockLantern);
  disposables.push(armGeo, cowlLanternGeo, mantleGeo);

  stationAnchors.push({ station: 'dock', outpostId: 'base_camp', x: camp.x + 35.5, z: camp.z, r: 7.5 });

  // =========================================================================
  // 2. THREE BIOME MINI-CAMPSITES (Procedural Vehicle Outfitter + Trapper Cache/Tipi)
  // =========================================================================
  const tipiTex = buildTipiTexture(isYukon);
  const tipiMat = new THREE.MeshStandardMaterial({
    map: tipiTex,
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  disposables.push(tipiTex, tipiMat);

  if (isYukon) {
    const harborSign = buildHangingSignboard(
      'ICEBREAKER HARBOR',
      'ARCTIC KAYAKS · JET SKIFF',
      '#1b2d3c',
      '#7fb3d5',
      '#edf4fa',
      materials,
      disposables
    );
    harborSign.position.set(24.8, CAMP_ELEVATION + 1.45, -2.25);
    harborSign.rotation.y = -Math.PI * 0.42;
    harborSign.scale.setScalar(0.75);
    dockGroup.add(harborSign);

    // Snow caps crowning mooring pilings & harbor headwall cheeks
    const pilingSnowGeo = new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    pilingSnowGeo.scale(1.05, 0.65, 1.05);
    disposables.push(pilingSnowGeo);
    for (const [px, pz, topH] of pilingCoords) {
      const baseDeck =
        px < 30.6
          ? THREE.MathUtils.lerp(
              CAMP_ELEVATION,
              deckTopY,
              THREE.MathUtils.clamp((px - rampStartX) / rampDx, 0, 1)
            )
          : deckTopY;
      const cap = new THREE.Mesh(pilingSnowGeo, materials.yukonSnowMat);
      cap.position.set(px, baseDeck + topH + 0.02, pz);
      dockGroup.add(cap);
    }
  }

  // Collapse ~120 static dock planks, pilings, cleats, ropes, and snow caps into minimal draw calls
  mergeStaticGroupMeshes(dockGroup, disposables, { exclude: new Set<THREE.Object3D>(lanterns) });

  for (const op of reserveOutposts) {
    if (op.id === 'base_camp') continue;
    const baseY = groundHeightAt(op.x, op.z, reserveId);
    const site = new THREE.Group();
    site.position.set(op.x, baseY, op.z);
    root.add(site);

    // Small Outpost Campfire & Glowing Beacon Post
    const stoneRingGeo = new THREE.TorusGeometry(0.85, 0.18, 6, 12);
    stoneRingGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(stoneRingGeo, materials.stoneHearth);
    ring.position.y = 0.08;
    const fireConeGeo = new THREE.ConeGeometry(0.36, 0.85, 7);
    const fireCone = new THREE.Mesh(fireConeGeo, materials.fireGlow);
    fireCone.position.y = 0.42;
    site.add(ring, fireCone);
    lanterns.push(fireCone);
    disposables.push(stoneRingGeo, fireConeGeo);

    // Signpost Beacon
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.1, 7);
    const post = new THREE.Mesh(postGeo, isYukon ? materials.frostTimber : materials.cedarWood);
    post.position.set(0, 1.55, -2.5);
    const lampGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const lamp = new THREE.Mesh(lampGeo, materials.fireGlow);
    lamp.position.set(0, 3.15, -2.5);
    site.add(post, lamp);
    lanterns.push(lamp);
    disposables.push(postGeo, lampGeo);

    // Station 1: Vehicle Outfitter Pavilion (West side of outpost)
    const vehHolder = buildVehicleShopTent(materials, disposables, lanterns, !isSoftwareGl, isYukon);
    vehHolder.position.set(-5.8, 0, 1.5);
    vehHolder.rotation.y = Math.PI * 0.35;
    site.add(vehHolder);
    stationAnchors.push({ station: 'vehicle', outpostId: op.id, x: op.x - 5.8, z: op.z + 1.5, r: 5.8 });
    obstacles.push({ x: op.x - 5.8, z: op.z + 1.5, radius: 2.5 });

    // Station 2: Trapper Trading Post Tipi / Caribou Winter Cache (East side of outpost)
    const tipiHolder = buildSculptedTipi(tipiMat, materials, disposables, lanterns, !isSoftwareGl, isYukon);
    tipiHolder.position.set(5.8, 0, 1.5);
    tipiHolder.rotation.y = -Math.PI * 0.35;
    site.add(tipiHolder);
    stationAnchors.push({ station: 'trader', outpostId: op.id, x: op.x + 5.8, z: op.z + 1.5, r: 5.8 });
    obstacles.push({ x: op.x + 5.8, z: op.z + 1.5, radius: 2.5 });

    mergeStaticGroupMeshes(site, disposables, { exclude: new Set<THREE.Object3D>(lanterns) });
  }

  // =========================================================================
  // 3. ISLAND SUSPENSION ROPE BRIDGES (Links Island Vehicle Depots to Mainland)
  // =========================================================================
  for (const bridgeSpec of getActiveBridgeSpecs(reserveId)) {
    const bridgeGroup = buildForestRopeBridge(
      materials,
      disposables,
      obstacles,
      lanterns,
      !isSoftwareGl,
      reserveId,
      bridgeSpec
    );
    root.add(bridgeGroup);
  }

  scene.add(root);

  return {
    group: root,
    obstacles,
    checkNearbyStation: (px, pz) => {
      let best: { hit: OutpostStationHit; d: number } | null = null;
      for (const a of stationAnchors) {
        const d = Math.hypot(px - a.x, pz - a.z);
        if (d <= a.r && (!best || d < best.d)) {
          best = { hit: { station: a.station, outpostId: a.outpostId }, d };
        }
      }
      return best ? best.hit : null;
    },
    checkDiscovery: (px, pz, discovered) => {
      for (const op of reserveOutposts) {
        if (op.alwaysUnlocked || discovered.includes(op.id)) continue;
        if (Math.hypot(px - op.x, pz - op.z) < 26) {
          return op.id;
        }
      }
      return null;
    },
    update: (elapsed) => {
      for (let i = 0; i < lanterns.length; i++) {
        const sc = 0.92 + Math.sin(elapsed * 8 + i * 1.9) * 0.12;
        lanterns[i].scale.setScalar(sc);
      }
    },
    dispose: () => {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}

export type OutpostRelatedStation = Extract<CampStationId, 'dock' | 'vehicle' | 'trader'>;
