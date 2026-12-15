import * as THREE from 'three';
import { CampStationId, PlacedMount, ReserveId } from '../types/game';
import { buildTrophyMountMesh } from './camp';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import {
  buildFramedWindow,
  buildHeavyEntryDoor,
  buildOakBarrel,
  buildSculptedNpc,
  buildWoodCrate,
  makeBeveledSlab,
  makeStoneMasonryTexture,
} from './shopArchitecture';
import { getShopNpcProfile, ShopNpcProfile } from './shopNpcData';
import { TaxidermyModelFactory } from './wildlife';

export type ShopInteractTarget = 'npc' | 'door' | null;

export interface ShopInteriorSystem {
  group: THREE.Group;
  getActiveStation: () => CampStationId | null;
  getBounds: () => {
    halfW: number;
    halfD: number;
    radialMax: number | null;
    doorX: number;
    doorZ: number;
  };
  getObstacles: () => TreeObstacle[];
  getNpcProfile: () => ShopNpcProfile | null;
  checkInteraction: (playerX: number, playerZ: number) => ShopInteractTarget;
  enterShop: (station: CampStationId) => void;
  setReserve: (reserveId: ReserveId) => void;
  update: (dt: number, elapsed: number, isNightOrDusk: boolean) => void;
  dispose: () => void;
}

function makeBlueprintTexture(
  mode: 'timberline' | 'yukon' | 'tian_shan' | 'thunderhead' = 'timberline'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const isYukon = mode === 'yukon';
  const isTianShan = mode === 'tian_shan';
  const isThunderhead = mode === 'thunderhead';
  ctx.fillStyle = isThunderhead ? '#1f1629' : isTianShan ? '#5e4326' : isYukon ? '#142d46' : '#1b3b5a';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = isThunderhead
    ? 'rgba(130, 224, 194, 0.24)'
    : isTianShan
      ? 'rgba(245, 213, 150, 0.25)'
      : 'rgba(180, 220, 255, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 16; i < 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  ctx.strokeStyle = isThunderhead ? '#d7f9ea' : isTianShan ? '#f5deb3' : '#e8f4ff';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, 20, 216, 216);
  if (isThunderhead) {
    // 7-Tier Layton Crown Manor Twin Trophy Wings & Cupola
    ctx.strokeRect(40, 86, 176, 98);
    ctx.strokeRect(86, 54, 84, 32);
    ctx.beginPath();
    ctx.moveTo(40, 86);
    ctx.lineTo(128, 30);
    ctx.lineTo(216, 86);
    ctx.stroke();
  } else if (isTianShan) {
    // Circular Rondavel + Veranda Safari Manor Blueprint
    ctx.beginPath();
    ctx.arc(128, 118, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 118, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(56, 152, 144, 42);
  } else if (isYukon) {
    // Steep A-frame / Clerestory elevation lines
    ctx.beginPath();
    ctx.moveTo(42, 188);
    ctx.lineTo(128, 42);
    ctx.lineTo(214, 188);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.strokeRect(48, 66, 160, 122);
    ctx.beginPath();
    ctx.moveTo(48, 66);
    ctx.lineTo(128, 32);
    ctx.lineTo(208, 66);
    ctx.stroke();
  }

  ctx.fillStyle = isThunderhead ? '#6ee7b7' : isTianShan ? '#f3c669' : isYukon ? '#7fb3d5' : '#d49b35';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    isThunderhead
      ? 'CROWN MANOR 7-TIER PLAN'
      : isTianShan
        ? 'SAFARI ESTATE SURVEY PLAN'
        : isYukon
          ? 'YUKON DIVIDE SURVEY PLAN'
          : 'TIMBERLINE ESTATE PLAN',
    128,
    224
  );

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSurveyTopoTexture(
  mode: 'timberline' | 'yukon' | 'tian_shan' | 'thunderhead' = 'timberline'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const isYukon = mode === 'yukon';
  const isTianShan = mode === 'tian_shan';
  const isThunderhead = mode === 'thunderhead';
  ctx.fillStyle = isThunderhead ? '#d3dde6' : isTianShan ? '#ebe0c6' : isYukon ? '#dde9f2' : '#dfd0ad';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = isThunderhead ? '#475569' : isTianShan ? '#7c2d12' : isYukon ? '#526e84' : '#6c5032';
  ctx.lineWidth = 1.8;
  for (let r = 22; r < 110; r += 16) {
    ctx.beginPath();
    ctx.ellipse(128, 128, r * 1.1, r * 0.78, 0.28, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = isThunderhead ? '#0284c7' : isTianShan ? '#059669' : isYukon ? '#357ca3' : '#2d687b';
  ctx.lineWidth = 4;
  if (isThunderhead) {
    // Giant Central Lake + 3 radial rivers
    ctx.beginPath();
    ctx.arc(128, 128, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.stroke();
    for (const [tx, ty] of [[248, 36], [248, 224], [52, 248]]) {
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(86, 8);
    ctx.quadraticCurveTo(160, 128, 112, 248);
    ctx.stroke();
    ctx.strokeStyle = isTianShan ? '#dc2626' : isYukon ? '#2b5876' : '#b93829';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(128, 128, 36, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTipiInteriorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b99c72';
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 96);
  grad.addColorStop(0, '#3a2515');
  grad.addColorStop(1, 'rgba(185, 156, 114, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 96);

  ctx.fillStyle = '#74341e';
  ctx.fillRect(0, 188, 256, 68);

  ctx.fillStyle = '#2a6f69';
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 16, 150);
    ctx.lineTo(x + 29, 168);
    ctx.lineTo(x + 16, 186);
    ctx.lineTo(x + 3, 168);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeWovenFloorRugTexture(accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e271d';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#d49b35';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.fillStyle = accentHex;
  for (let i = 0; i < 3; i++) {
    const cy = 64 + i * 64;
    ctx.beginPath();
    ctx.moveTo(128, cy - 22);
    ctx.lineTo(164, cy);
    ctx.lineTo(128, cy + 22);
    ctx.lineTo(92, cy);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSafariTerracottaTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8b492b';
  ctx.fillRect(0, 0, 256, 256);
  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = ((x / step + y / step) % 2 === 0 ? 8 : -8);
      ctx.fillStyle = `rgb(${139 + shade}, ${73 + Math.round(shade * 0.6)}, ${43 + Math.round(shade * 0.4)})`;
      ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
    }
  }
  ctx.strokeStyle = '#532c19';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function makeSafariMakutiThatchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8c6b35';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? '#745626' : '#a78447';
    ctx.fillRect(0, y, 256, 4);
  }
  for (let x = 0; x < 256; x += 14) {
    ctx.strokeStyle = 'rgba(56, 39, 16, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 6, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

function makeSafariKubaRugTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8a369';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#332013';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.strokeStyle = '#7d341a';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 208, 208);
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      const cx = 56 + col * 48;
      const cy = 56 + r * 48;
      ctx.fillStyle = (r + col) % 2 === 0 ? '#2b1b10' : '#7b321a';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 16);
      ctx.lineTo(cx + 16, cy);
      ctx.lineTo(cx, cy + 16);
      ctx.lineTo(cx - 16, cy);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createShopInteriorSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  createTaxidermyPoseModel: TaxidermyModelFactory,
  isSoftwareGl = false,
  reserveId: ReserveId = 'timberline'
): ShopInteriorSystem {
  let currentReserveId: ReserveId = reserveId;
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const staticDisposables: Array<{ dispose: () => void }> = [];
  const roomDisposables: Array<{ dispose: () => void }> = [];

  const stoneTex = makeStoneMasonryTexture('#64615b', '#383530');
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.05 });
  const blueprintTex = makeBlueprintTexture('timberline');
  const blueprintMat = new THREE.MeshStandardMaterial({ map: blueprintTex, roughness: 0.72, metalness: 0.05 });
  const yukonBlueprintTex = makeBlueprintTexture('yukon');
  const yukonBlueprintMat = new THREE.MeshStandardMaterial({ map: yukonBlueprintTex, roughness: 0.72, metalness: 0.05 });
  const tianShanBlueprintTex = makeBlueprintTexture('tian_shan');
  const tianShanBlueprintMat = new THREE.MeshStandardMaterial({ map: tianShanBlueprintTex, roughness: 0.72, metalness: 0.05 });
  const thunderheadBlueprintTex = makeBlueprintTexture('thunderhead');
  const thunderheadBlueprintMat = new THREE.MeshStandardMaterial({
    map: thunderheadBlueprintTex,
    roughness: 0.7,
    metalness: 0.08,
  });
  const topoTex = makeSurveyTopoTexture('timberline');
  const topoMat = new THREE.MeshStandardMaterial({ map: topoTex, roughness: 0.85, metalness: 0.0 });
  const yukonTopoTex = makeSurveyTopoTexture('yukon');
  const yukonTopoMat = new THREE.MeshStandardMaterial({ map: yukonTopoTex, roughness: 0.85, metalness: 0.0 });
  const tianShanTopoTex = makeSurveyTopoTexture('tian_shan');
  const tianShanTopoMat = new THREE.MeshStandardMaterial({ map: tianShanTopoTex, roughness: 0.85, metalness: 0.0 });
  const thunderheadTopoTex = makeSurveyTopoTexture('thunderhead');
  const thunderheadTopoMat = new THREE.MeshStandardMaterial({ map: thunderheadTopoTex, roughness: 0.85, metalness: 0.0 });
  const tipiTex = makeTipiInteriorTexture();
  const tipiInteriorMat = new THREE.MeshStandardMaterial({
    map: tipiTex,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const yukonDomeMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c4,
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const rugTex = makeWovenFloorRugTexture('#2a4837');
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92, metalness: 0.0 });
  const arcticRugTex = makeWovenFloorRugTexture('#386e8c');
  const arcticRugMat = new THREE.MeshStandardMaterial({ map: arcticRugTex, roughness: 0.92, metalness: 0.0 });
  const asianRugTex = makeWovenFloorRugTexture('#7f1d1d');
  const asianRugMat = new THREE.MeshStandardMaterial({ map: asianRugTex, roughness: 0.92, metalness: 0.0 });
  const thunderheadRugTex = makeWovenFloorRugTexture('#10b981');
  const thunderheadRugMat = new THREE.MeshStandardMaterial({ map: thunderheadRugTex, roughness: 0.9, metalness: 0.02 });
  const sovereignGraniteTex = makeStoneMasonryTexture('#4c5460', '#2a3038');
  const sovereignGraniteMat = new THREE.MeshStandardMaterial({ map: sovereignGraniteTex, roughness: 0.86, metalness: 0.06 });
  const walnutTimberMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.72, metalness: 0.05 });

  const safariKopjeStoneTex = makeStoneMasonryTexture('#8d7b63', '#524432');
  const safariKopjeStoneMat = new THREE.MeshStandardMaterial({ map: safariKopjeStoneTex, roughness: 0.92, metalness: 0.04 });
  const safariTerracottaTex = makeSafariTerracottaTileTexture();
  const safariTerracottaMat = new THREE.MeshStandardMaterial({ map: safariTerracottaTex, roughness: 0.85, metalness: 0.03 });
  const safariMakutiTex = makeSafariMakutiThatchTexture();
  const safariMakutiMat = new THREE.MeshStandardMaterial({ map: safariMakutiTex, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });
  const safariKubaRugTex = makeSafariKubaRugTexture();
  const safariKubaRugMat = new THREE.MeshStandardMaterial({ map: safariKubaRugTex, roughness: 0.92, metalness: 0.0 });
  const safariLimewashMat = new THREE.MeshStandardMaterial({ color: 0xe3d2b6, roughness: 0.88, metalness: 0.01, side: THREE.DoubleSide });
  const safariOchreWallMat = new THREE.MeshStandardMaterial({ color: 0xc28653, roughness: 0.86, metalness: 0.02 });
  const safariAcaciaMat = new THREE.MeshStandardMaterial({ color: 0x4b331d, roughness: 0.78, metalness: 0.04 });

  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xd8d0bd, roughness: 0.84, metalness: 0.02 });
  const frostWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8ee, roughness: 0.82, metalness: 0.03 });
  const sageWallMat = new THREE.MeshStandardMaterial({ color: 0x35513f, roughness: 0.8, metalness: 0.04 });
  const arcticNavyMat = new THREE.MeshStandardMaterial({ color: 0x243b4d, roughness: 0.76, metalness: 0.08 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x2c2620, roughness: 0.86, metalness: 0.06 });
  const sovereignObsidianMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.74, metalness: 0.14 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x6b3528, roughness: 0.88, metalness: 0.05 });
  const emeraldShadeMat = new THREE.MeshStandardMaterial({ color: 0x1e6043, roughness: 0.35, metalness: 0.1 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x8f5638, roughness: 0.42, metalness: 0.72 });
  const frostedGlassMat = new THREE.MeshStandardMaterial({
    color: 0xd0e4e0,
    emissive: 0x5c7c76,
    emissiveIntensity: 0.2,
    roughness: 0.28,
    metalness: 0.1,
  });
  const warmGlassDayMat = new THREE.MeshBasicMaterial({ color: 0xbcd3df });
  const warmGlassNightMat = new THREE.MeshBasicMaterial({ color: 0x2a3b56 });

  staticDisposables.push(
    stoneTex,
    stoneMat,
    blueprintTex,
    blueprintMat,
    yukonBlueprintTex,
    yukonBlueprintMat,
    tianShanBlueprintTex,
    tianShanBlueprintMat,
    thunderheadBlueprintTex,
    thunderheadBlueprintMat,
    topoTex,
    topoMat,
    yukonTopoTex,
    yukonTopoMat,
    tianShanTopoTex,
    tianShanTopoMat,
    thunderheadTopoTex,
    thunderheadTopoMat,
    tipiTex,
    tipiInteriorMat,
    yukonDomeMat,
    rugTex,
    rugMat,
    arcticRugTex,
    arcticRugMat,
    asianRugTex,
    asianRugMat,
    thunderheadRugTex,
    thunderheadRugMat,
    sovereignGraniteTex,
    sovereignGraniteMat,
    walnutTimberMat,
    safariKopjeStoneTex,
    safariKopjeStoneMat,
    safariTerracottaTex,
    safariTerracottaMat,
    safariMakutiTex,
    safariMakutiMat,
    safariKubaRugTex,
    safariKubaRugMat,
    safariLimewashMat,
    safariOchreWallMat,
    safariAcaciaMat,
    creamWallMat,
    frostWallMat,
    sageWallMat,
    arcticNavyMat,
    darkSlateMat,
    sovereignObsidianMat,
    brickMat,
    emeraldShadeMat,
    copperMat,
    frostedGlassMat,
    warmGlassDayMat,
    warmGlassNightMat
  );

  const hemi = new THREE.HemisphereLight(0xf6dec0, 0x392b1e, 0.92);
  group.add(hemi);

  const ceilingLight = new THREE.PointLight(0xffb569, 4.6, 26, 1.35);
  group.add(ceilingLight);

  const accentLight = new THREE.PointLight(0xff7929, 0, 20, 1.45);
  group.add(accentLight);

  const roomContent = new THREE.Group();
  group.add(roomContent);

  let activeStation: CampStationId | null = null;
  let roomHalfW = 4.2;
  let roomHalfD = 3.8;
  let radialMax: number | null = null;
  let doorPos = new THREE.Vector3(0, 0, 3.6);
  let npcPos = new THREE.Vector3(0, 0, -2.0);
  let obstacles: TreeObstacle[] = [];
  const flameMeshes: THREE.Mesh[] = [];
  const windowMeshes: THREE.Mesh[] = [];

  const clearRoom = () => {
    while (roomContent.children.length > 0) {
      roomContent.remove(roomContent.children[0]);
    }
    roomDisposables.forEach((d) => d.dispose());
    roomDisposables.length = 0;
    flameMeshes.length = 0;
    windowMeshes.length = 0;
    obstacles = [];
    radialMax = null;
    accentLight.intensity = 0;
  };

  const buildBoxShell = (
    w: number,
    d: number,
    wallH: number,
    peakH: number,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    floorMat: THREE.Material,
    ceilingMat?: THREE.Material
  ) => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    roomHalfW = hw - 0.52;
    roomHalfD = hd - 0.52;
    doorPos = new THREE.Vector3(0, 0, hd - 0.55);

    // Floor Platform
    const floorGeo = makeBeveledSlab(w, 0.18, d, 0.015);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.09;
    floor.receiveShadow = true;
    roomContent.add(floor);
    roomDisposables.push(floorGeo);

    // 4 Enclosed Walls
    const fbGeo = makeBeveledSlab(w, wallH, 0.24, 0.012);
    const lrGeo = makeBeveledSlab(0.24, wallH, d, 0.012);
    const backWall = new THREE.Mesh(fbGeo, wallMat);
    backWall.position.set(0, wallH * 0.5, -hd);
    const frontWall = new THREE.Mesh(fbGeo, wallMat);
    frontWall.position.set(0, wallH * 0.5, hd);
    const leftWall = new THREE.Mesh(lrGeo, wallMat);
    leftWall.position.set(-hw, wallH * 0.5, 0);
    const rightWall = new THREE.Mesh(lrGeo, wallMat);
    rightWall.position.set(hw, wallH * 0.5, 0);
    [backWall, frontWall, leftWall, rightWall].forEach((m) => {
      m.receiveShadow = true;
    });
    roomContent.add(backWall, frontWall, leftWall, rightWall);
    roomDisposables.push(fbGeo, lrGeo);

    // Corner Beams & Ceiling Baseboard
    const postGeo = makeBeveledSlab(0.24, wallH, 0.24, 0.01);
    roomDisposables.push(postGeo);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, trimMat);
        post.position.set(sx * (hw - 0.12), wallH * 0.5, sz * (hd - 0.12));
        roomContent.add(post);
      }
    }

    // Watertight Pitched Interior Ceiling + Gable Ends + Cross Trusses
    const ceilShape = new THREE.Shape();
    ceilShape.moveTo(-hw - 0.18, wallH - 0.05);
    ceilShape.lineTo(0, peakH);
    ceilShape.lineTo(hw + 0.18, wallH - 0.05);
    ceilShape.lineTo(hw + 0.18, wallH + 0.18);
    ceilShape.lineTo(0, peakH + 0.22);
    ceilShape.lineTo(-hw - 0.18, wallH + 0.18);
    ceilShape.closePath();
    const ceilGeo = new THREE.ExtrudeGeometry(ceilShape, { depth: d + 0.36, bevelEnabled: false });
    ceilGeo.translate(0, 0, -(hd + 0.18));
    const ceil = new THREE.Mesh(ceilGeo, ceilingMat ?? trimMat);
    roomContent.add(ceil);

    const gableFillShape = new THREE.Shape();
    gableFillShape.moveTo(-hw, wallH - 0.04);
    gableFillShape.lineTo(0, peakH);
    gableFillShape.lineTo(hw, wallH - 0.04);
    gableFillShape.closePath();
    const gableFillGeo = new THREE.ShapeGeometry(gableFillShape);
    const backGable = new THREE.Mesh(gableFillGeo, wallMat);
    backGable.position.z = -hd + 0.13;
    const frontGable = new THREE.Mesh(gableFillGeo, wallMat);
    frontGable.position.z = hd - 0.13;
    frontGable.rotation.y = Math.PI;
    roomContent.add(backGable, frontGable);

    const tieGeo = makeBeveledSlab(w - 0.2, 0.16, 0.16, 0.01);
    const kingGeo = makeBeveledSlab(0.14, peakH - wallH, 0.14, 0.01);
    roomDisposables.push(ceilGeo, gableFillGeo, tieGeo, kingGeo);
    for (const tz of [-hd * 0.48, 0.2, hd * 0.5]) {
      const tie = new THREE.Mesh(tieGeo, trimMat);
      tie.position.set(0, wallH - 0.08, tz);
      const king = new THREE.Mesh(kingGeo, trimMat);
      king.position.set(0, wallH + (peakH - wallH) * 0.45, tz);
      roomContent.add(tie, king);
    }

    // Interior Exit Door facing inside room
    const exitDoor = buildHeavyEntryDoor(
      1.25,
      2.18,
      materials.cedarWood,
      trimMat,
      materials,
      roomDisposables
    );
    exitDoor.position.set(0, 0, hd - 0.15);
    exitDoor.rotation.y = Math.PI;
    roomContent.add(exitDoor);

    // Side Framed Windows
    for (const wz of [-1.2, 1.35]) {
      const wL = buildFramedWindow(1.15, 1.0, trimMat, warmGlassDayMat, roomDisposables);
      wL.position.set(-hw + 0.14, 1.78, wz);
      wL.rotation.y = Math.PI * 0.5;
      const wR = buildFramedWindow(1.15, 1.0, trimMat, warmGlassDayMat, roomDisposables);
      wR.position.set(hw - 0.14, 1.78, wz);
      wR.rotation.y = -Math.PI * 0.5;
      roomContent.add(wL, wR);
      for (const m of [...wL.children, ...wR.children]) {
        if ((m as THREE.Mesh).isMesh && (m as THREE.Mesh).material === warmGlassDayMat) {
          windowMeshes.push(m as THREE.Mesh);
        }
      }
    }
  };

  const addRifleRackOnWall = (x: number, y: number, z: number, rotY: number, count: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const span = count * 0.36 + 0.25;
    const barGeo = makeBeveledSlab(span, 0.08, 0.08, 0.01);
    const botBar = new THREE.Mesh(barGeo, materials.cedarWood);
    botBar.position.y = 0.08;
    const topBar = new THREE.Mesh(barGeo, materials.cedarWood);
    topBar.position.y = 1.25;
    g.add(botBar, topBar);
    roomDisposables.push(barGeo);

    for (let i = 0; i < count; i++) {
      const gx = (i - (count - 1) * 0.5) * 0.34;
      const stkShape = new THREE.Shape();
      stkShape.moveTo(-0.055, 0);
      stkShape.lineTo(0.055, 0);
      stkShape.lineTo(0.036, 0.68);
      stkShape.lineTo(-0.036, 0.68);
      stkShape.closePath();
      const stkGeo = new THREE.ExtrudeGeometry(stkShape, { depth: 0.04, bevelEnabled: false });
      const stk = new THREE.Mesh(stkGeo, materials.rifleStock);
      stk.position.set(gx, 0.12, 0.03);
      const brlGeo = new THREE.CylinderGeometry(0.015, 0.018, 0.72, 8);
      const brl = new THREE.Mesh(brlGeo, materials.rifleSteel);
      brl.position.set(gx, 1.06, 0.05);
      g.add(stk, brl);
      roomDisposables.push(stkGeo, brlGeo);
      if (i % 2 === 0) {
        const scpGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8);
        const scp = new THREE.Mesh(scpGeo, materials.brassAccent);
        scp.position.set(gx, 0.88, 0.085);
        g.add(scp);
        roomDisposables.push(scpGeo);
      }
    }
    roomContent.add(g);
  };

  const buildGunsmithRoom = () => {
    const isYukon = currentReserveId === 'glacier_basin';
    const isTianShan = currentReserveId === 'tian_shan';
    const isThunderhead = currentReserveId === 'thunderhead_peaks';
    const w = isThunderhead ? 10.6 : 9.2;
    const d = isThunderhead ? 9.4 : 8.4;
    const hw = w * 0.5;
    const hd = d * 0.5;
    buildBoxShell(
      w,
      d,
      isThunderhead ? 3.8 : 3.4,
      isThunderhead ? 5.6 : 5.1,
      isThunderhead ? sovereignObsidianMat : isYukon ? arcticNavyMat : isTianShan ? safariOchreWallMat : darkSlateMat,
      isThunderhead ? walnutTimberMat : isYukon ? materials.frostTimber : isTianShan ? safariAcaciaMat : materials.cedarWood,
      isThunderhead ? sovereignGraniteMat : isYukon ? materials.frostTimber : isTianShan ? safariTerracottaMat : materials.oakBark,
      isTianShan ? safariMakutiMat : undefined
    );

    // Lower stone wainscot dado around armory walls
    const dadoMat = isThunderhead ? sovereignGraniteMat : isTianShan ? safariKopjeStoneMat : stoneMat;
    const dadoFBGeo = makeBeveledSlab(w - 0.1, 0.85, 0.16, 0.012);
    const dadoLRGeo = makeBeveledSlab(0.16, 0.85, d - 0.1, 0.012);
    const bDado = new THREE.Mesh(dadoFBGeo, dadoMat);
    bDado.position.set(0, 0.425, -hd + 0.16);
    const lDado = new THREE.Mesh(dadoLRGeo, dadoMat);
    lDado.position.set(-hw + 0.16, 0.425, 0);
    const rDado = new THREE.Mesh(dadoLRGeo, dadoMat);
    rDado.position.set(hw - 0.16, 0.425, 0);
    roomContent.add(bDado, lDado, rDado);
    roomDisposables.push(dadoFBGeo, dadoLRGeo);

    // Glowing Brick & Stone Blacksmith Forge on Left Wall
    const forgeGroup = new THREE.Group();
    forgeGroup.position.set(-hw + 0.88, 0, -1.35);
    forgeGroup.rotation.y = Math.PI * 0.5;
    const forgeBaseGeo = makeBeveledSlab(1.85, 0.92, 1.15, 0.02);
    const forgeHoodGeo = makeBeveledSlab(1.42, 1.35, 0.95, 0.02);
    const flueGeo = new THREE.CylinderGeometry(0.24, 0.28, 2.2, 10);
    const coalGeo = new THREE.DodecahedronGeometry(0.32, 1);
    coalGeo.scale(1.5, 0.36, 1.0);
    const forgeBase = new THREE.Mesh(forgeBaseGeo, brickMat);
    forgeBase.position.y = 0.46;
    const forgeHood = new THREE.Mesh(forgeHoodGeo, stoneMat);
    forgeHood.position.set(0, 2.02, -0.05);
    const flue = new THREE.Mesh(flueGeo, materials.rifleSteel);
    flue.position.set(0, 3.35, -0.1);
    const coals = new THREE.Mesh(coalGeo, materials.charredLog);
    coals.position.set(0, 0.94, 0.08);
    forgeGroup.add(forgeBase, forgeHood, flue, coals);
    roomDisposables.push(forgeBaseGeo, forgeHoodGeo, flueGeo, coalGeo);

    // Animated Forge Flame Tongues
    const fShape = new THREE.Shape();
    fShape.moveTo(0, 0);
    fShape.quadraticCurveTo(0.18, 0.22, 0.06, 0.52);
    fShape.quadraticCurveTo(0, 0.72, -0.06, 0.52);
    fShape.quadraticCurveTo(-0.18, 0.22, 0, 0);
    const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
    roomDisposables.push(fGeo);
    for (let i = 0; i < 4; i++) {
      const fm = new THREE.Mesh(fGeo, materials.fireGlow);
      fm.position.set((i - 1.5) * 0.16, 0.98, 0.1);
      forgeGroup.add(fm);
      flameMeshes.push(fm);
    }
    roomContent.add(forgeGroup);
    obstacles.push({ x: -hw + 0.9, z: -1.35, radius: 1.25 });

    // Blacksmith Anvil on Hewn Oak Stump
    const stumpGeo = new THREE.CylinderGeometry(0.34, 0.4, 0.62, 12);
    const anvilBaseGeo = makeBeveledSlab(0.46, 0.16, 0.28, 0.02);
    const anvilTopGeo = makeBeveledSlab(0.68, 0.18, 0.24, 0.02);
    const hornGeo = new THREE.ConeGeometry(0.11, 0.34, 10);
    hornGeo.rotateZ(Math.PI * 0.5);
    const stump = new THREE.Mesh(stumpGeo, materials.oakBark);
    stump.position.set(-hw + 2.05, 0.31, -0.2);
    const anvilBase = new THREE.Mesh(anvilBaseGeo, materials.rifleSteel);
    anvilBase.position.set(-hw + 2.05, 0.68, -0.2);
    const anvilTop = new THREE.Mesh(anvilTopGeo, materials.rifleSteel);
    anvilTop.position.set(-hw + 2.05, 0.84, -0.2);
    const horn = new THREE.Mesh(hornGeo, materials.rifleSteel);
    horn.position.set(-hw + 2.46, 0.85, -0.2);
    roomContent.add(stump, anvilBase, anvilTop, horn);
    roomDisposables.push(stumpGeo, anvilBaseGeo, anvilTopGeo, hornGeo);
    obstacles.push({ x: -hw + 2.05, z: -0.2, radius: 0.65 });

    // Dual Wall Rifle Racks & Velvet Blade Display Case
    addRifleRackOnWall(0.5, 1.05, -hd + 0.2, 0, 5);
    addRifleRackOnWall(hw - 0.2, 1.05, -1.65, -Math.PI * 0.5, 4);

    const velvetGeo = makeBeveledSlab(0.08, 1.05, 1.6, 0.01);
    const bladeGeo = makeBeveledSlab(0.02, 0.72, 0.08, 0.005);
    const velvet = new THREE.Mesh(velvetGeo, materials.clothButcher);
    velvet.position.set(hw - 0.16, 1.75, 1.35);
    roomContent.add(velvet);
    roomDisposables.push(velvetGeo, bladeGeo);
    for (const bz of [0.95, 1.35, 1.75]) {
      const blade = new THREE.Mesh(bladeGeo, materials.rifleSteel);
      blade.position.set(hw - 0.21, 1.75, bz);
      blade.rotation.x = 0.28;
      roomContent.add(blade);
    }

    // Cedar Gunsmith Counter + Reloading Press + Copper Oil Cans + Brass Scales
    const counterGeo = makeBeveledSlab(3.1, 0.96, 0.88, 0.02);
    const counter = new THREE.Mesh(counterGeo, materials.cedarWood);
    counter.position.set(0.7, 0.48, -1.35);
    roomContent.add(counter);
    roomDisposables.push(counterGeo);
    obstacles.push({ x: 0.7, z: -1.35, radius: 1.35 });

    const oilPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.08, 0),
      new THREE.Vector2(0.075, 0.12),
      new THREE.Vector2(0.02, 0.22),
      new THREE.Vector2(0, 0.24),
    ];
    const oilGeo = new THREE.LatheGeometry(oilPts, 10);
    const oil = new THREE.Mesh(oilGeo, copperMat);
    oil.position.set(1.65, 0.97, -1.25);
    const pressStandGeo = makeBeveledSlab(0.14, 0.36, 0.14, 0.01);
    const pressLeverGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6);
    const press = new THREE.Mesh(pressStandGeo, materials.rifleSteel);
    press.position.set(-0.35, 1.14, -1.25);
    const pressLever = new THREE.Mesh(pressLeverGeo, materials.brassAccent);
    pressLever.position.set(-0.24, 1.24, -1.16);
    pressLever.rotation.z = -0.45;
    roomContent.add(oil, press, pressLever);
    roomDisposables.push(oilGeo, pressStandGeo, pressLeverGeo);

    // Ammo Crates & Quench Barrel
    const barrel = buildOakBarrel(materials, roomDisposables, 0.95);
    barrel.position.set(-hw + 1.1, 0, 1.65);
    const crate1 = buildWoodCrate(0.86, 0.56, 0.56, materials.cedarWood, materials.rifleSteel, roomDisposables);
    crate1.position.set(hw - 1.1, 0, 2.35);
    roomContent.add(barrel, crate1);
    obstacles.push({ x: -hw + 1.1, z: 1.65, radius: 0.58 });
    obstacles.push({ x: hw - 1.1, z: 2.35, radius: 0.62 });

    // Weaponsmith NPC (Silas Thorne or Magnus Lindqvist) behind counter
    npcPos = new THREE.Vector3(0.7, 0, -2.35);
    const npc = buildSculptedNpc(
      materials.clothGunsmith,
      isYukon ? materials.snowWhiteFur : materials.leatherMat,
      materials,
      true,
      roomDisposables,
      { beardMat: materials.charredLog }
    );
    npc.position.copy(npcPos);
    roomContent.add(npc);
    obstacles.push({ x: npcPos.x, z: npcPos.z, radius: 0.65 });

    ceilingLight.position.set(0.3, 3.15, 0.2);
    accentLight.position.set(-hw + 1.4, 1.35, -1.35);
    accentLight.color.setHex(0xff7728);
    accentLight.intensity = 3.8;
  };

  const buildButcherRoom = () => {
    const isTianShan = currentReserveId === 'tian_shan';
    const w = 9.2;
    const d = 8.4;
    const hw = w * 0.5;
    const hd = d * 0.5;
    buildBoxShell(
      w,
      d,
      3.35,
      5.0,
      isTianShan ? safariLimewashMat : frostWallMat,
      isTianShan ? safariAcaciaMat : materials.frostTimber,
      isTianShan ? safariTerracottaMat : stoneMat,
      isTianShan ? safariMakutiMat : undefined
    );

    const wallStoneMat = isTianShan ? safariKopjeStoneMat : stoneMat;

    // Lower Stone Dado Skirt around Walls
    const dadoFBGeo = makeBeveledSlab(w - 0.1, 1.0, 0.16, 0.012);
    const dadoLRGeo = makeBeveledSlab(0.16, 1.0, d - 0.1, 0.012);
    const bDado = new THREE.Mesh(dadoFBGeo, wallStoneMat);
    bDado.position.set(0, 0.5, -hd + 0.16);
    const lDado = new THREE.Mesh(dadoLRGeo, wallStoneMat);
    lDado.position.set(-hw + 0.16, 0.5, 0);
    const rDado = new THREE.Mesh(dadoLRGeo, wallStoneMat);
    rDado.position.set(hw - 0.16, 0.5, 0);
    roomContent.add(bDado, lDado, rDado);
    roomDisposables.push(dadoFBGeo, dadoLRGeo);

    // Smoker Stone Firebox (Yukon Cold-Smoker vs Safari Biltong Curing Hearth)
    const smokerGroup = new THREE.Group();
    smokerGroup.position.set(-hw + 1.05, 0, -hd + 1.15);
    const boxGeo = makeBeveledSlab(1.45, 1.65, 1.15, 0.02);
    const hoodGeo = makeBeveledSlab(1.22, 0.85, 0.95, 0.02);
    const pipeGeo = new THREE.CylinderGeometry(0.18, 0.22, 2.2, 8);
    const boxMesh = new THREE.Mesh(boxGeo, isTianShan ? brickMat : stoneMat);
    boxMesh.position.y = 0.825;
    const hoodMesh = new THREE.Mesh(hoodGeo, isTianShan ? copperMat : materials.rifleSteel);
    hoodMesh.position.y = 2.05;
    const pipeMesh = new THREE.Mesh(pipeGeo, materials.rifleSteel);
    pipeMesh.position.y = 3.45;
    smokerGroup.add(boxMesh, hoodMesh, pipeMesh);

    const hearthGlowGeo = new THREE.BoxGeometry(0.68, 0.42, 0.12);
    const hearthGlow = new THREE.Mesh(hearthGlowGeo, materials.fireGlow);
    hearthGlow.position.set(0, 0.46, 0.56);
    smokerGroup.add(hearthGlow);
    const fShape = new THREE.Shape();
    fShape.moveTo(0, 0);
    fShape.quadraticCurveTo(0.14, 0.18, 0.05, 0.42);
    fShape.quadraticCurveTo(0, 0.56, -0.05, 0.42);
    fShape.quadraticCurveTo(-0.14, 0.18, 0, 0);
    const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
    for (let i = 0; i < 3; i++) {
      const fm = new THREE.Mesh(fGeo, materials.fireGlow);
      fm.position.set((i - 1) * 0.16, 0.28, 0.62);
      smokerGroup.add(fm);
      flameMeshes.push(fm);
    }
    roomContent.add(smokerGroup);
    roomDisposables.push(boxGeo, hoodGeo, pipeGeo, hearthGlowGeo, fGeo);
    obstacles.push({ x: -hw + 1.05, z: -hd + 1.15, radius: 1.05 });

    // Overhead Meat / Biltong Rail + Brass Hooks + Hanging Cuts behind Counter
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.45, 0, -hd + 0.65),
      new THREE.Vector3(-1.45, 2.72, -hd + 0.65),
      new THREE.Vector3(2.85, 2.72, -hd + 0.65),
      new THREE.Vector3(2.85, 0, -hd + 0.65),
    ]);
    const railGeo = new THREE.TubeGeometry(railCurve, 12, 0.05, 7, false);
    const hookGeo = new THREE.TorusGeometry(0.065, 0.015, 6, 12, Math.PI * 1.4);
    const linkGeo = new THREE.CapsuleGeometry(0.068, 0.34, 5, 8);
    roomContent.add(new THREE.Mesh(railGeo, isTianShan ? safariAcaciaMat : materials.rifleSteel));
    roomDisposables.push(railGeo, hookGeo, linkGeo);
    for (const hx of [-0.75, 0.05, 0.85, 1.65, 2.25]) {
      const hook = new THREE.Mesh(hookGeo, materials.brassAccent);
      hook.position.set(hx, 2.6, -hd + 0.65);
      hook.rotation.z = Math.PI * 0.7;
      const link = new THREE.Mesh(linkGeo, materials.clothButcher);
      link.position.set(hx, 2.25, -hd + 0.65);
      roomContent.add(hook, link);
    }

    // Butcher Block Counter + Cleaver + Brass Balance Scale
    const blockGeo = makeBeveledSlab(3.15, 0.96, 0.96, 0.02);
    const blockTopGeo = makeBeveledSlab(3.25, 0.14, 1.04, 0.015);
    const blockBase = new THREE.Mesh(blockGeo, isTianShan ? safariAcaciaMat : materials.frostTimber);
    blockBase.position.set(0.35, 0.48, -1.25);
    const blockTop = new THREE.Mesh(blockTopGeo, isTianShan ? safariLimewashMat : creamWallMat);
    blockTop.position.set(0.35, 1.01, -1.25);
    roomContent.add(blockBase, blockTop);
    roomDisposables.push(blockGeo, blockTopGeo);
    obstacles.push({ x: 0.35, z: -1.25, radius: 1.45 });

    const bladeGeo = makeBeveledSlab(0.24, 0.15, 0.02, 0.004);
    const handleGeo = new THREE.CylinderGeometry(0.024, 0.028, 0.18, 8);
    handleGeo.rotateZ(Math.PI * 0.5);
    const cleaverBlade = new THREE.Mesh(bladeGeo, materials.rifleSteel);
    cleaverBlade.position.set(1.25, 1.13, -1.12);
    cleaverBlade.rotation.z = -0.24;
    const cleaverHandle = new THREE.Mesh(handleGeo, materials.cedarWood);
    cleaverHandle.position.set(1.42, 1.19, -1.12);
    cleaverHandle.rotation.z = -0.24;
    roomContent.add(cleaverBlade, cleaverHandle);
    roomDisposables.push(bladeGeo, handleGeo);

    const scalePoleGeo = new THREE.CylinderGeometry(0.018, 0.026, 0.56, 8);
    const scaleBeamGeo = makeBeveledSlab(0.48, 0.025, 0.025, 0.005);
    const panGeo = new THREE.LatheGeometry(
      [new THREE.Vector2(0, 0), new THREE.Vector2(0.11, 0.015), new THREE.Vector2(0.13, 0.04)],
      12
    );
    const scalePole = new THREE.Mesh(scalePoleGeo, materials.brassAccent);
    scalePole.position.set(-0.62, 1.35, -1.22);
    const scaleBeam = new THREE.Mesh(scaleBeamGeo, materials.brassAccent);
    scaleBeam.position.set(-0.62, 1.62, -1.22);
    const panL = new THREE.Mesh(panGeo, copperMat);
    panL.position.set(-0.84, 1.42, -1.22);
    const panR = new THREE.Mesh(panGeo, copperMat);
    panR.position.set(-0.4, 1.42, -1.22);
    roomContent.add(scalePole, scaleBeam, panL, panR);
    roomDisposables.push(scalePoleGeo, scaleBeamGeo, panGeo);

    if (isTianShan) {
      // Safari Biltong Prep Table, Woven Spice Baskets & Copper Salt Pots
      const prepGeo = makeBeveledSlab(1.55, 0.78, 0.85, 0.02);
      const prep = new THREE.Mesh(prepGeo, safariAcaciaMat);
      prep.position.set(hw - 1.1, 0.39, -1.15);
      const basketGeo = new THREE.CylinderGeometry(0.28, 0.22, 0.24, 10);
      const b1 = new THREE.Mesh(basketGeo, safariMakutiMat);
      b1.position.set(hw - 1.32, 0.9, -1.15);
      const potGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.3, 10);
      const pot = new THREE.Mesh(potGeo, copperMat);
      pot.position.set(hw - 0.85, 0.93, -1.12);
      roomContent.add(prep, b1, pot);
      roomDisposables.push(prepGeo, basketGeo, potGeo);

      const rugGeo = new THREE.PlaneGeometry(3.8, 3.6);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, safariKubaRugMat);
      rug.position.set(0.1, 0.015, 0.65);
      roomContent.add(rug);
      roomDisposables.push(rugGeo);
    } else {
      // Riveted Zinc Ice Chests & Glacial Ice Blocks (Yukon)
      const iceChestGeo = makeBeveledSlab(1.55, 0.78, 0.85, 0.02);
      const iceChest = new THREE.Mesh(iceChestGeo, materials.galvanizedZinc);
      iceChest.position.set(hw - 1.1, 0.39, -1.15);
      const iceBlockGeo = makeBeveledSlab(0.55, 0.42, 0.45, 0.025);
      const ice1 = new THREE.Mesh(iceBlockGeo, frostedGlassMat);
      ice1.position.set(hw - 1.1, 0.99, -1.15);
      roomContent.add(iceChest, ice1);
      roomDisposables.push(iceChestGeo, iceBlockGeo);
    }

    const barrel1 = buildOakBarrel(materials, roomDisposables, 0.96);
    barrel1.position.set(-hw + 1.05, 0, 1.65);
    const barrel2 = buildOakBarrel(materials, roomDisposables, 0.86);
    barrel2.position.set(hw - 1.05, 0, 2.05);
    roomContent.add(barrel1, barrel2);
    obstacles.push({ x: hw - 1.1, z: -1.15, radius: 0.95 });
    obstacles.push({ x: -hw + 1.05, z: 1.65, radius: 0.58 });
    obstacles.push({ x: hw - 1.05, z: 2.05, radius: 0.58 });

    // Master Butcher NPC behind Counter
    npcPos = new THREE.Vector3(0.35, 0, -2.35);
    const npc = buildSculptedNpc(
      isTianShan ? materials.clothButcher : materials.arcticSlateFur,
      isTianShan ? materials.leatherMat : materials.snowWhiteFur,
      materials,
      true,
      roomDisposables,
      { beardMat: isTianShan ? materials.charredLog : creamWallMat }
    );
    npc.position.copy(npcPos);
    roomContent.add(npc);
    obstacles.push({ x: npcPos.x, z: npcPos.z, radius: 0.65 });

    ceilingLight.position.set(0.2, 3.1, 0.2);
    accentLight.position.set(-hw + 1.15, 1.05, -hd + 1.45);
    accentLight.color.setHex(0xff8432);
    accentLight.intensity = 2.8;
  };

  const buildTaxidermistRoom = () => {
    const isYukon = currentReserveId === 'glacier_basin';
    const isTianShan = currentReserveId === 'tian_shan';
    const isThunderhead = currentReserveId === 'thunderhead_peaks';
    const w = isThunderhead ? 11.2 : 9.6;
    const d = isThunderhead ? 9.8 : 8.8;
    const hw = w * 0.5;
    const hd = d * 0.5;
    buildBoxShell(
      w,
      d,
      isThunderhead ? 3.9 : 3.5,
      isThunderhead ? 5.8 : 5.2,
      isThunderhead ? sageWallMat : isYukon ? materials.frostTimber : isTianShan ? safariLimewashMat : materials.cedarWood,
      isThunderhead ? walnutTimberMat : isYukon ? materials.galvanizedZinc : isTianShan ? safariAcaciaMat : materials.pineBark,
      isThunderhead ? walnutTimberMat : isYukon ? materials.frostTimber : isTianShan ? safariTerracottaMat : materials.oakBark,
      isTianShan ? safariMakutiMat : undefined
    );

    if (isTianShan || isThunderhead) {
      // Kopje or Sovereign Granite dado skirt
      const dadoFBGeo = makeBeveledSlab(w - 0.1, 0.92, 0.16, 0.012);
      const dadoLRGeo = makeBeveledSlab(0.16, 0.92, d - 0.1, 0.012);
      const dMat = isThunderhead ? sovereignGraniteMat : safariKopjeStoneMat;
      const bD = new THREE.Mesh(dadoFBGeo, dMat);
      bD.position.set(0, 0.46, -hd + 0.16);
      const lD = new THREE.Mesh(dadoLRGeo, dMat);
      lD.position.set(-hw + 0.16, 0.46, 0);
      const rD = new THREE.Mesh(dadoLRGeo, dMat);
      rD.position.set(hw - 0.16, 0.46, 0);
      roomContent.add(bD, lD, rD);
      roomDisposables.push(dadoFBGeo, dadoLRGeo);
    }

    // Woven Center Gallery Carpet + Yukon A-Frame Rafter Skylight Panels & Basalt Curing Plinths
    const rugGeo = new THREE.PlaneGeometry(4.6, 5.2);
    rugGeo.rotateX(-Math.PI / 2);
    const rug = new THREE.Mesh(
      rugGeo,
      isThunderhead ? thunderheadRugMat : isYukon ? arcticRugMat : isTianShan ? safariKubaRugMat : rugMat
    );
    rug.position.set(0, 0.015, 0.1);
    roomContent.add(rug);
    roomDisposables.push(rugGeo);

    if (isYukon) {
      const rafterGeo = makeBeveledSlab(0.18, 4.9, 0.18, 0.01);
      const skyGlassGeo = new THREE.PlaneGeometry(1.4, 5.4);
      skyGlassGeo.rotateX(Math.PI * 0.5);
      const skyGlass = new THREE.Mesh(skyGlassGeo, frostedGlassMat);
      skyGlass.position.set(0, 4.82, 0);
      roomContent.add(skyGlass);
      for (const rz of [-2.4, 0, 2.4]) {
        for (const side of [-1, 1]) {
          const rf = new THREE.Mesh(rafterGeo, materials.frostTimber);
          rf.position.set(side * (hw * 0.48), 3.15, rz);
          rf.rotation.z = side * 0.72;
          roomContent.add(rf);
        }
      }
      roomDisposables.push(rafterGeo, skyGlassGeo);
    }

    // INDOOR TROPHY SPECIMEN GALLERY (Strictly reserve-native animals!)
    const showcaseMounts: Array<{
      mount: PlacedMount;
      x: number;
      y: number;
      z: number;
      rotY: number;
      isFloor: boolean;
    }> = isThunderhead
      ? [
          {
            mount: {
              id: 'studio_th_elk',
              species: 'roosevelt_elk',
              sex: 'male',
              speciesName: 'Thunderhead Bull Elk',
              sizeClass: 'big',
              antlerPoints: 12,
            },
            x: -3.65,
            y: 0,
            z: -2.85,
            rotY: 0.55,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_th_ibex',
              species: 'alpine_ibex',
              sex: 'male',
              speciesName: 'Alpine Ibex',
              sizeClass: 'big',
              antlerPoints: 4,
            },
            x: 3.55,
            y: 0,
            z: -2.75,
            rotY: -0.5,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_th_ram',
              species: 'rocky_ram',
              sex: 'male',
              speciesName: 'Sovereign Rocky Ram',
              sizeClass: 'big',
              antlerPoints: 6,
            },
            x: 3.65,
            y: 0,
            z: 1.65,
            rotY: -2.2,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_th_goldeneye',
              species: 'goldeneye_duck',
              sex: 'male',
              speciesName: "Barrow's Goldeneye",
              sizeClass: 'small',
            },
            x: -1.55,
            y: 2.25,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
          {
            mount: {
              id: 'studio_th_duck',
              species: 'thunderhead_duck',
              sex: 'male',
              speciesName: 'Thunderhead Emerald Duck',
              sizeClass: 'small',
            },
            x: 0.0,
            y: 2.3,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
          {
            mount: {
              id: 'studio_th_grouse',
              species: 'dusky_grouse',
              sex: 'male',
              speciesName: 'Dusky Grouse',
              sizeClass: 'small',
            },
            x: 1.55,
            y: 2.25,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
        ]
      : isTianShan
      ? [
          {
            mount: {
              id: 'studio_cape_buffalo',
              species: 'cape_buffalo',
              sex: 'male',
              speciesName: 'Cape Buffalo',
              sizeClass: 'big',
              antlerPoints: 2,
            },
            x: -3.25,
            y: 0,
            z: -2.65,
            rotY: 0.55,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_gemsbok',
              species: 'gemsbok',
              sex: 'male',
              speciesName: 'Gemsbok (Oryx)',
              sizeClass: 'big',
              antlerPoints: 2,
            },
            x: 3.15,
            y: 0,
            z: -2.55,
            rotY: -0.5,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_siberian_ibex',
              species: 'siberian_ibex',
              sex: 'male',
              speciesName: 'Siberian Ibex',
              sizeClass: 'big',
              antlerPoints: 4,
            },
            x: 3.25,
            y: 0,
            z: 1.55,
            rotY: -2.2,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_monal',
              species: 'himalayan_monal',
              sex: 'male',
              speciesName: 'Himalayan Monal',
              sizeClass: 'small',
            },
            x: -1.45,
            y: 2.1,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
          {
            mount: {
              id: 'studio_bar_headed_goose',
              species: 'bar_headed_goose',
              sex: 'male',
              speciesName: 'Bar-Headed Goose',
              sizeClass: 'small',
            },
            x: 0.0,
            y: 2.15,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
          {
            mount: {
              id: 'studio_red_panda',
              species: 'red_panda',
              sex: 'female',
              speciesName: 'Red Panda',
              sizeClass: 'small',
            },
            x: 1.45,
            y: 2.1,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
        ]
      : isYukon
      ? [
          {
            mount: {
              id: 'studio_moose',
              species: 'moose',
              sex: 'male',
              speciesName: 'Yukon Giant Moose',
              sizeClass: 'big',
              antlerPoints: 14,
            },
            x: -3.25,
            y: 0,
            z: -2.65,
            rotY: 0.55,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_muskox',
              species: 'muskox',
              sex: 'male',
              speciesName: 'Tundra Muskox',
              sizeClass: 'big',
              antlerPoints: 2,
            },
            x: 3.15,
            y: 0,
            z: -2.55,
            rotY: -0.5,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_stone_sheep',
              species: 'stone_sheep',
              sex: 'male',
              speciesName: "Stone's Sheep Ram",
              sizeClass: 'big',
              antlerPoints: 4,
            },
            x: 3.25,
            y: 0,
            z: 1.55,
            rotY: -2.2,
            isFloor: true,
          },
          {
            mount: {
              id: 'studio_ptarmigan',
              species: 'ptarmigan',
              sex: 'male',
              speciesName: 'Willow Ptarmigan',
              sizeClass: 'small',
            },
            x: -1.45,
            y: 2.1,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
          {
            mount: {
              id: 'studio_king_eider',
              species: 'king_eider',
              sex: 'male',
              speciesName: 'King Eider Drake',
              sizeClass: 'small',
            },
            x: 0.0,
            y: 2.15,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
          {
            mount: {
              id: 'studio_arctic_fox',
              species: 'arctic_fox',
              sex: 'female',
              speciesName: 'White Arctic Fox',
              sizeClass: 'small',
            },
            x: 1.45,
            y: 2.1,
            z: -hd + 0.18,
            rotY: 0,
            isFloor: false,
          },
        ]
      : [
      {
        mount: {
          id: 'studio_deer',
          species: 'deer',
          sex: 'male',
          speciesName: 'Whitetail Buck',
          sizeClass: 'big',
          antlerPoints: 8,
        },
        x: -3.25,
        y: 0,
        z: -2.65,
        rotY: 0.55,
        isFloor: true,
      },
      {
        mount: {
          id: 'studio_elk',
          species: 'elk',
          sex: 'male',
          speciesName: 'Roosevelt Elk',
          sizeClass: 'big',
          antlerPoints: 6,
        },
        x: 3.15,
        y: 0,
        z: -2.55,
        rotY: -0.5,
        isFloor: true,
      },
      {
        mount: {
          id: 'studio_bighorn',
          species: 'bighorn_sheep',
          sex: 'male',
          speciesName: 'Bighorn Ram',
          sizeClass: 'big',
          antlerPoints: 4,
        },
        x: 3.25,
        y: 0,
        z: 1.55,
        rotY: -2.2,
        isFloor: true,
      },
      {
        mount: {
          id: 'studio_pheasant',
          species: 'bird',
          sex: 'male',
          speciesName: 'Ring-Necked Pheasant',
          sizeClass: 'small',
        },
        x: -1.45,
        y: 2.1,
        z: -hd + 0.18,
        rotY: 0,
        isFloor: false,
      },
      {
        mount: {
          id: 'studio_mandarin',
          species: 'duck',
          sex: 'male',
          duckVariant: 'mandarin',
          speciesName: 'Mandarin Drake',
          sizeClass: 'small',
        },
        x: 0.0,
        y: 2.15,
        z: -hd + 0.18,
        rotY: 0,
        isFloor: false,
      },
      {
        mount: {
          id: 'studio_hare',
          species: 'hare',
          sex: 'female',
          speciesName: 'Snowshoe Hare',
          sizeClass: 'small',
        },
        x: 1.45,
        y: 2.1,
        z: -hd + 0.18,
        rotY: 0,
        isFloor: false,
      },
    ];

    for (const item of showcaseMounts) {
      const mMesh = buildTrophyMountMesh(
        item.mount,
        materials,
        roomDisposables,
        createTaxidermyPoseModel,
        false
      );
      mMesh.position.set(item.x, item.y, item.z);
      mMesh.rotation.y = item.rotY;
      roomContent.add(mMesh);
      if (item.isFloor) {
        obstacles.push({ x: item.x, z: item.z, radius: 0.85 });
      }
    }

    // Fleshing & Preservation Workbench + Glass Jars + Brass Calipers + Rolled Hides
    const benchGeo = makeBeveledSlab(2.8, 0.94, 0.92, 0.02);
    const bench = new THREE.Mesh(benchGeo, materials.cedarWood);
    bench.position.set(-0.7, 0.47, -1.25);
    roomContent.add(bench);
    roomDisposables.push(benchGeo);
    obstacles.push({ x: -0.7, z: -1.25, radius: 1.28 });

    const jarPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.08, 0),
      new THREE.Vector2(0.09, 0.18),
      new THREE.Vector2(0.045, 0.24),
      new THREE.Vector2(0, 0.24),
    ];
    const jarGeo = new THREE.LatheGeometry(jarPts, 10);
    const hideGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10);
    hideGeo.rotateZ(Math.PI * 0.5);
    roomDisposables.push(jarGeo, hideGeo);
    for (const jx of [-1.65, -1.35, -1.05]) {
      const jar = new THREE.Mesh(jarGeo, frostedGlassMat);
      jar.position.set(jx, 0.95, -1.4);
      roomContent.add(jar);
    }
    const hideRoll = new THREE.Mesh(hideGeo, materials.leatherMat);
    hideRoll.position.set(0.15, 1.05, -1.2);
    hideRoll.rotation.y = 0.35;
    roomContent.add(hideRoll);

    // Stretched Hide Tanning Frame on Left Wall
    const rackPostGeo = makeBeveledSlab(0.1, 1.9, 0.1, 0.01);
    const rackCrossGeo = makeBeveledSlab(0.1, 0.1, 1.5, 0.01);
    const peltShape = new THREE.Shape();
    peltShape.moveTo(-0.55, -0.58);
    peltShape.quadraticCurveTo(0, -0.72, 0.55, -0.58);
    peltShape.lineTo(0.45, 0.6);
    peltShape.quadraticCurveTo(0, 0.72, -0.45, 0.6);
    peltShape.closePath();
    const peltGeo = new THREE.ExtrudeGeometry(peltShape, { depth: 0.025, bevelEnabled: false });
    peltGeo.rotateY(Math.PI * 0.5);

    const rp1 = new THREE.Mesh(rackPostGeo, materials.pineBark);
    rp1.position.set(-hw + 0.6, 0.95, 0.35);
    const rp2 = new THREE.Mesh(rackPostGeo, materials.pineBark);
    rp2.position.set(-hw + 0.6, 0.95, 1.75);
    const rc = new THREE.Mesh(rackCrossGeo, materials.pineBark);
    rc.position.set(-hw + 0.6, 1.75, 1.05);
    const pelt = new THREE.Mesh(peltGeo, materials.leatherMat);
    pelt.position.set(-hw + 0.62, 1.05, 1.05);
    roomContent.add(rp1, rp2, rc, pelt);
    roomDisposables.push(rackPostGeo, rackCrossGeo, peltGeo);
    obstacles.push({ x: -hw + 0.6, z: 1.05, radius: 0.85 });

    // Taxidermist NPC (Eleanor Rook) behind studio bench
    npcPos = new THREE.Vector3(-0.7, 0, -2.25);
    const npc = buildSculptedNpc(materials.clothTaxidermist, materials.canvasTrim, materials, false, roomDisposables);
    npc.position.copy(npcPos);
    roomContent.add(npc);
    obstacles.push({ x: npcPos.x, z: npcPos.z, radius: 0.65 });

    ceilingLight.position.set(0, 3.2, -0.35);
    accentLight.position.set(0, 2.55, -hd + 1.2);
    accentLight.color.setHex(0xffcf88);
    accentLight.intensity = 2.6;
  };

  const buildRealEstateRoom = () => {
    const isYukon = currentReserveId === 'glacier_basin';
    const isTianShan = currentReserveId === 'tian_shan';
    const isThunderhead = currentReserveId === 'thunderhead_peaks';
    const w = isThunderhead ? 10.6 : 9.0;
    const d = isThunderhead ? 9.2 : 8.0;
    const hw = w * 0.5;
    const hd = d * 0.5;
    buildBoxShell(
      w,
      d,
      isThunderhead ? 3.8 : 3.4,
      isThunderhead ? 5.6 : 5.0,
      isThunderhead ? sovereignObsidianMat : isYukon ? frostWallMat : isTianShan ? safariLimewashMat : creamWallMat,
      isThunderhead ? walnutTimberMat : isYukon ? materials.frostTimber : isTianShan ? safariAcaciaMat : materials.cedarWood,
      isThunderhead ? walnutTimberMat : isYukon ? materials.frostTimber : isTianShan ? safariTerracottaMat : materials.cedarWood,
      isTianShan ? safariMakutiMat : undefined
    );

    // Wainscoting Lower Trim
    const wainFBGeo = makeBeveledSlab(w - 0.1, 1.05, 0.16, 0.01);
    const wainLRGeo = makeBeveledSlab(0.16, 1.05, d - 0.1, 0.01);
    const wainMat = isThunderhead
      ? sovereignGraniteMat
      : isYukon
        ? arcticNavyMat
        : isTianShan
          ? safariKopjeStoneMat
          : sageWallMat;
    const bw = new THREE.Mesh(wainFBGeo, wainMat);
    bw.position.set(0, 0.525, -hd + 0.15);
    const lw = new THREE.Mesh(wainLRGeo, wainMat);
    lw.position.set(-hw + 0.15, 0.525, 0);
    const rw = new THREE.Mesh(wainLRGeo, wainMat);
    rw.position.set(hw - 0.15, 0.525, 0);
    roomContent.add(bw, lw, rw);
    roomDisposables.push(wainFBGeo, wainLRGeo);

    // Woven Office Rug + Yukon Assay Tower Interior Stone Pilasters & Skylight Shaft
    const rugGeo = new THREE.PlaneGeometry(4.4, 4.6);
    rugGeo.rotateX(-Math.PI / 2);
    const rug = new THREE.Mesh(
      rugGeo,
      isThunderhead ? thunderheadRugMat : isYukon ? arcticRugMat : isTianShan ? safariKubaRugMat : rugMat
    );
    rug.position.set(0, 0.015, 0.15);
    roomContent.add(rug);
    roomDisposables.push(rugGeo);

    if (isYukon) {
      const shaftGeo = new THREE.BoxGeometry(2.3, 0.14, 2.3);
      const shaftGlow = new THREE.Mesh(shaftGeo, frostedGlassMat);
      shaftGlow.position.set(0, 4.55, 0.15);
      const pilGeo = makeBeveledSlab(0.42, 3.4, 0.42, 0.02);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const p = new THREE.Mesh(pilGeo, stoneMat);
          p.position.set(sx * (hw - 0.25), 1.7, sz * (hd - 0.25));
          roomContent.add(p);
        }
      }
      roomContent.add(shaftGlow);
      roomDisposables.push(shaftGeo, pilGeo);
    }

    // Land Agent Drafting Desk + Topo Map + Banker's Green Lamp + Blueprint Tubes
    const deskGeo = makeBeveledSlab(2.9, 0.88, 1.15, 0.02);
    const desk = new THREE.Mesh(
      deskGeo,
      isThunderhead ? walnutTimberMat : isYukon ? materials.frostTimber : isTianShan ? safariAcaciaMat : materials.cedarWood
    );
    desk.position.set(0.25, 0.44, -1.2);
    const mapPlaneGeo = new THREE.PlaneGeometry(1.08, 0.82);
    mapPlaneGeo.rotateX(-Math.PI / 2);
    const mapPlane = new THREE.Mesh(
      mapPlaneGeo,
      isThunderhead ? thunderheadTopoMat : isYukon ? yukonTopoMat : isTianShan ? tianShanTopoMat : topoMat
    );
    mapPlane.position.set(0.05, 0.892, -1.16);
    roomContent.add(desk, mapPlane);
    roomDisposables.push(deskGeo, mapPlaneGeo);
    obstacles.push({ x: 0.25, z: -1.2, radius: 1.38 });

    // Green Banker's Desk Lamp
    const lampStemGeo = new THREE.CylinderGeometry(0.024, 0.06, 0.34, 10);
    const shadeGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10);
    shadeGeo.rotateZ(Math.PI * 0.5);
    const bulbGeo = new THREE.SphereGeometry(0.05, 8, 8);
    const stem = new THREE.Mesh(lampStemGeo, materials.brassAccent);
    stem.position.set(1.22, 1.05, -1.35);
    const shade = new THREE.Mesh(shadeGeo, emeraldShadeMat);
    shade.position.set(1.22, 1.24, -1.35);
    const bulb = new THREE.Mesh(bulbGeo, materials.fireGlow);
    bulb.position.set(1.22, 1.18, -1.35);
    roomContent.add(stem, shade, bulb);
    roomDisposables.push(lampStemGeo, shadeGeo, bulbGeo);

    // Framed Reserve Blueprint Map on Back Wall
    const bpFrameGeo = makeBeveledSlab(2.2, 1.45, 0.08, 0.012);
    const bpFaceGeo = new THREE.PlaneGeometry(2.04, 1.3);
    const bpFrame = new THREE.Mesh(
      bpFrameGeo,
      isThunderhead ? walnutTimberMat : isYukon ? materials.frostTimber : isTianShan ? safariAcaciaMat : materials.cedarWood
    );
    bpFrame.position.set(0.25, 2.05, -hd + 0.16);
    const bpFace = new THREE.Mesh(
      bpFaceGeo,
      isThunderhead ? thunderheadBlueprintMat : isYukon ? yukonBlueprintMat : isTianShan ? tianShanBlueprintMat : blueprintMat
    );
    bpFace.position.set(0.25, 2.05, -hd + 0.21);
    roomContent.add(bpFrame, bpFace);
    roomDisposables.push(bpFrameGeo, bpFaceGeo);

    // Architectural Lodge Maquette Scale Model on Cedar Plinth (Left Corner)
    const plinthGeo = makeBeveledSlab(1.15, 0.92, 1.15, 0.02);
    const plinth = new THREE.Mesh(plinthGeo, materials.pineBark);
    plinth.position.set(-hw + 1.35, 0.46, -1.85);
    const miniBodyGeo = makeBeveledSlab(0.68, 0.34, 0.54, 0.01);
    const miniBody = new THREE.Mesh(miniBodyGeo, materials.cedarWood);
    miniBody.position.set(-hw + 1.35, 1.09, -1.85);
    const miniRoofShape = new THREE.Shape();
    miniRoofShape.moveTo(-0.42, 0);
    miniRoofShape.lineTo(0, 0.28);
    miniRoofShape.lineTo(0.42, 0);
    miniRoofShape.closePath();
    const miniRoofGeo = new THREE.ExtrudeGeometry(miniRoofShape, { depth: 0.64, bevelEnabled: false });
    miniRoofGeo.translate(0, 0, -0.32);
    const miniRoof = new THREE.Mesh(miniRoofGeo, copperMat);
    miniRoof.position.set(-hw + 1.35, 1.25, -1.85);
    const miniChimGeo = makeBeveledSlab(0.1, 0.36, 0.1, 0.005);
    const miniChim = new THREE.Mesh(miniChimGeo, stoneMat);
    miniChim.position.set(-hw + 1.52, 1.38, -1.96);
    roomContent.add(plinth, miniBody, miniRoof, miniChim);
    roomDisposables.push(plinthGeo, miniBodyGeo, miniRoofGeo, miniChimGeo);
    obstacles.push({ x: -hw + 1.35, z: -1.85, radius: 0.85 });

    // Rolled Blueprint Barrel + Guest Oak Chairs
    const bpBarrel = buildOakBarrel(materials, roomDisposables, 0.85);
    bpBarrel.position.set(hw - 1.15, 0, -2.55);
    roomContent.add(bpBarrel);
    obstacles.push({ x: hw - 1.15, z: -2.55, radius: 0.56 });

    const seatGeo = makeBeveledSlab(0.5, 0.07, 0.48, 0.01);
    const backGeo = makeBeveledSlab(0.5, 0.52, 0.07, 0.01);
    const legGeo = new THREE.CylinderGeometry(0.028, 0.024, 0.46, 6);
    roomDisposables.push(seatGeo, backGeo, legGeo);
    for (const cx of [-0.55, 0.85]) {
      const ch = new THREE.Group();
      ch.position.set(cx, 0, -0.15);
      ch.rotation.y = Math.PI;
      const s = new THREE.Mesh(seatGeo, materials.cedarWood);
      s.position.y = 0.46;
      const b = new THREE.Mesh(backGeo, materials.cedarWood);
      b.position.set(0, 0.72, -0.2);
      ch.add(s, b);
      for (const [lx, lz] of [
        [-0.2, -0.18],
        [0.2, -0.18],
        [-0.2, 0.18],
        [0.2, 0.18],
      ]) {
        const l = new THREE.Mesh(legGeo, materials.pineBark);
        l.position.set(lx, 0.23, lz);
        ch.add(l);
      }
      roomContent.add(ch);
      obstacles.push({ x: cx, z: -0.15, radius: 0.45 });
    }

    // Land Agent NPC (Harlan Mercer) behind drafting desk
    npcPos = new THREE.Vector3(0.25, 0, -2.35);
    const npc = buildSculptedNpc(materials.clothRealEstate, materials.brassAccent, materials, true, roomDisposables);
    npc.position.copy(npcPos);
    roomContent.add(npc);
    obstacles.push({ x: npcPos.x, z: npcPos.z, radius: 0.65 });

    ceilingLight.position.set(0.2, 3.1, 0.3);
    accentLight.position.set(1.22, 1.6, -1.35);
    accentLight.color.setHex(0xffd088);
    accentLight.intensity = 2.4;
  };

  const buildTraderTipiRoom = () => {
    const isYukon = currentReserveId === 'glacier_basin';
    const isTianShan = currentReserveId === 'tian_shan';
    const isThunderhead = currentReserveId === 'thunderhead_peaks';
    const r = isThunderhead ? 5.6 : 4.6;
    const peakH = isThunderhead ? 5.2 : isYukon ? 4.4 : isTianShan ? 4.3 : 5.4;
    roomHalfW = isThunderhead ? 5.0 : 4.1;
    roomHalfD = isThunderhead ? 5.0 : 4.1;
    radialMax = isThunderhead ? 4.75 : 3.85;
    doorPos = new THREE.Vector3(0, 0, isThunderhead ? 4.25 : 3.45);

    // Circular Floor Platform
    const floorGeo = new THREE.CylinderGeometry(r + 0.15, r + 0.2, 0.18, 28);
    const floor = new THREE.Mesh(
      floorGeo,
      isThunderhead
        ? sovereignGraniteMat
        : isYukon
          ? materials.frostTimber
          : isTianShan
            ? safariTerracottaMat
            : materials.oakBark
    );
    floor.position.y = -0.09;
    floor.receiveShadow = true;
    roomContent.add(floor);

    // Woven Center Floor Pelt Rug
    const centerPeltGeo = new THREE.CircleGeometry(2.65, 24);
    centerPeltGeo.rotateX(-Math.PI / 2);
    const centerPelt = new THREE.Mesh(
      centerPeltGeo,
      isThunderhead
        ? thunderheadRugMat
        : isYukon
          ? arcticRugMat
          : isTianShan
            ? safariKubaRugMat
            : rugMat
    );
    centerPelt.position.y = 0.015;
    roomContent.add(centerPelt);

    if (isThunderhead) {
      // Sovereign Basalt Octagonal Sanctuary Hall with Heavy Walnut Rafters & Skylight Cupola
      const stoneWallGeo = new THREE.CylinderGeometry(r - 0.02, r, 2.35, 8, 1, true);
      const stoneWall = new THREE.Mesh(stoneWallGeo, sovereignGraniteMat);
      stoneWall.material.side = THREE.DoubleSide;
      stoneWall.position.y = 1.175;
      const roofConeGeo = new THREE.ConeGeometry(r + 0.1, 2.95, 8, 1, false);
      const roofCone = new THREE.Mesh(roofConeGeo, walnutTimberMat);
      roofCone.material.side = THREE.DoubleSide;
      roofCone.position.y = 3.8;
      roomContent.add(stoneWall, roofCone);
      roomDisposables.push(floorGeo, centerPeltGeo, stoneWallGeo, roofConeGeo);

      for (let p = 0; p < 8; p++) {
        const ang = (p / 8) * Math.PI * 2;
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * (r - 0.18), 0, Math.sin(ang) * (r - 0.18)),
          new THREE.Vector3(Math.cos(ang) * (r - 0.18), 2.35, Math.sin(ang) * (r - 0.18)),
          new THREE.Vector3(Math.cos(ang) * 0.45, peakH - 0.1, Math.sin(ang) * 0.45),
        ]);
        const ribGeo = new THREE.TubeGeometry(ribCurve, 8, 0.075, 6, false);
        roomContent.add(new THREE.Mesh(ribGeo, walnutTimberMat));
        roomDisposables.push(ribGeo);
      }
    } else if (isTianShan) {
      // Safari Limewash & Kopje Stone Tracker Rondavel with Makuti Thatch Conical Roof & Acacia Pole Rafters
      const stoneSkirtGeo = new THREE.CylinderGeometry(r - 0.04, r - 0.02, 0.88, 28, 1, true);
      const stoneSkirt = new THREE.Mesh(stoneSkirtGeo, safariKopjeStoneMat);
      stoneSkirt.material.side = THREE.DoubleSide;
      stoneSkirt.position.y = 0.44;
      const wallGeo = new THREE.CylinderGeometry(r, r, 1.48, 28, 1, true);
      const wallMesh = new THREE.Mesh(wallGeo, safariLimewashMat);
      wallMesh.position.y = 1.62;
      const domeRoofGeo = new THREE.ConeGeometry(r + 0.08, 2.15, 28, 1, false);
      const domeRoof = new THREE.Mesh(domeRoofGeo, safariMakutiMat);
      domeRoof.position.y = 3.42;
      roomContent.add(stoneSkirt, wallMesh, domeRoof);
      roomDisposables.push(floorGeo, centerPeltGeo, stoneSkirtGeo, wallGeo, domeRoofGeo);

      for (let p = 0; p < 12; p++) {
        const ang = (p / 12) * Math.PI * 2;
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * (r - 0.14), 0, Math.sin(ang) * (r - 0.14)),
          new THREE.Vector3(Math.cos(ang) * (r - 0.14), 2.34, Math.sin(ang) * (r - 0.14)),
          new THREE.Vector3(Math.cos(ang) * 0.34, peakH - 0.08, Math.sin(ang) * 0.34),
        ]);
        const ribGeo = new THREE.TubeGeometry(ribCurve, 8, 0.052, 6, false);
        roomContent.add(new THREE.Mesh(ribGeo, safariAcaciaMat));
        roomDisposables.push(ribGeo);
      }
    } else if (isYukon) {
      // Domed Caribou-Hide Winter Lodge Shell + Curved Spruce Ribs
      const domePts = [
        new THREE.Vector2(r, 0),
        new THREE.Vector2(r - 0.12, 1.4),
        new THREE.Vector2(r * 0.78, 2.75),
        new THREE.Vector2(r * 0.42, 3.82),
        new THREE.Vector2(0, peakH),
      ];
      const domeGeo = new THREE.LatheGeometry(domePts, 26);
      const dome = new THREE.Mesh(domeGeo, yukonDomeMat);
      roomContent.add(dome);
      roomDisposables.push(floorGeo, centerPeltGeo, domeGeo);

      for (let p = 0; p < 10; p++) {
        const ang = (p / 10) * Math.PI * 2;
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * (r - 0.14), 0, Math.sin(ang) * (r - 0.14)),
          new THREE.Vector3(Math.cos(ang) * (r * 0.74), 2.7, Math.sin(ang) * (r * 0.74)),
          new THREE.Vector3(Math.cos(ang) * 0.3, peakH - 0.15, Math.sin(ang) * 0.3),
        ]);
        const ribGeo = new THREE.TubeGeometry(ribCurve, 8, 0.052, 6, false);
        roomContent.add(new THREE.Mesh(ribGeo, materials.frostTimber));
        roomDisposables.push(ribGeo);
      }
    } else {
      // Conical Watertight Painted Buckskin Shell
      const coneGeo = new THREE.ConeGeometry(r, peakH, 24, 1, false);
      const cone = new THREE.Mesh(coneGeo, tipiInteriorMat);
      cone.position.y = peakH * 0.5;
      roomContent.add(cone);
      roomDisposables.push(floorGeo, centerPeltGeo, coneGeo);

      for (let p = 0; p < 12; p++) {
        const ang = (p / 12) * Math.PI * 2;
        const poleCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * (r - 0.16), 0, Math.sin(ang) * (r - 0.16)),
          new THREE.Vector3(Math.cos(ang) * 0.38, peakH - 0.4, Math.sin(ang) * 0.38),
        ]);
        const poleGeo = new THREE.TubeGeometry(poleCurve, 6, 0.052, 6, false);
        roomContent.add(new THREE.Mesh(poleGeo, materials.cedarWood));
        roomDisposables.push(poleGeo);
      }
    }

    // Closed Entrance Curtain / Acacia Door at Doorway
    const curtainGeo = makeBeveledSlab(1.28, 2.05, 0.12, 0.015);
    const curtain = new THREE.Mesh(
      curtainGeo,
      isThunderhead
        ? walnutTimberMat
        : isYukon
          ? materials.snowWhiteFur
          : isTianShan
            ? safariAcaciaMat
            : materials.canvasTrim
    );
    curtain.position.set(0, 1.02, r - 0.42);
    roomContent.add(curtain);
    roomDisposables.push(curtainGeo);

    // Central Stone-Ringed Hearth Fire + Tripod Kettle
    const stoneGeo = new THREE.DodecahedronGeometry(0.18, 1);
    stoneGeo.scale(1.15, 0.6, 0.9);
    roomDisposables.push(stoneGeo);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const st = new THREE.Mesh(stoneGeo, stoneMat);
      st.position.set(Math.cos(a) * 0.78, 0.08, -0.15 + Math.sin(a) * 0.78);
      st.rotation.y = a;
      roomContent.add(st);
    }
    for (let l = 0; l < 4; l++) {
      const a = (l / 4) * Math.PI * 2 + 0.3;
      const logCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.55, 0.06, -0.15 + Math.sin(a) * 0.55),
        new THREE.Vector3(-Math.cos(a) * 0.1, 0.35, -0.15 - Math.sin(a) * 0.1),
      ]);
      const lgGeo = new THREE.TubeGeometry(logCurve, 4, 0.06, 6, false);
      roomContent.add(new THREE.Mesh(lgGeo, materials.charredLog));
      roomDisposables.push(lgGeo);
    }
    const fShape = new THREE.Shape();
    fShape.moveTo(0, 0);
    fShape.quadraticCurveTo(0.2, 0.25, 0.08, 0.62);
    fShape.quadraticCurveTo(0, 0.85, -0.08, 0.62);
    fShape.quadraticCurveTo(-0.2, 0.25, 0, 0);
    const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
    roomDisposables.push(fGeo);
    for (let f = 0; f < 4; f++) {
      const fm = new THREE.Mesh(fGeo, materials.fireGlow);
      fm.position.set(Math.cos(f * 1.5) * 0.12, 0.16, -0.15 + Math.sin(f * 1.5) * 0.12);
      fm.rotation.y = f * 0.8;
      roomContent.add(fm);
      flameMeshes.push(fm);
    }
    obstacles.push({ x: 0, z: -0.15, radius: 0.96 });

    // Trade Counter with Carved Wooden Reed Calls & Fur Bundles
    const tableGeo = makeBeveledSlab(1.85, 0.68, 0.78, 0.02);
    const table = new THREE.Mesh(tableGeo, isYukon ? materials.frostTimber : materials.cedarWood);
    table.position.set(-1.35, 0.34, -1.65);
    table.rotation.y = 0.52;
    roomContent.add(table);
    roomDisposables.push(tableGeo);
    obstacles.push({ x: -1.35, z: -1.65, radius: 0.92 });

    const callFluteGeo = new THREE.CylinderGeometry(0.024, 0.032, 0.26, 8);
    callFluteGeo.rotateZ(Math.PI * 0.5);
    const pouchGeo = new THREE.SphereGeometry(0.11, 8, 8);
    pouchGeo.scale(1.1, 0.8, 0.9);
    roomDisposables.push(callFluteGeo, pouchGeo);
    for (const dx of [-0.42, -0.12, 0.18]) {
      const fl = new THREE.Mesh(callFluteGeo, isYukon ? materials.antler : materials.brassAccent);
      fl.position.set(-1.35 + dx * 0.86, 0.71, -1.65 - dx * 0.5);
      fl.rotation.y = 0.35 + dx;
      roomContent.add(fl);
    }
    const pouch = new THREE.Mesh(pouchGeo, isYukon ? materials.snowWhiteFur : materials.leatherMat);
    pouch.position.set(-0.95, 0.76, -1.4);
    roomContent.add(pouch);

    // Barrel & Supply Crate by Rim
    const barrel = buildOakBarrel(materials, roomDisposables, 0.86);
    barrel.position.set(2.25, 0, -1.9);
    const crate = buildWoodCrate(
      0.8,
      0.48,
      0.52,
      isYukon ? materials.frostTimber : materials.cedarWood,
      isYukon ? materials.arcticSlateFur : materials.leatherMat,
      roomDisposables
    );
    crate.position.set(2.45, 0, 0.35);
    roomContent.add(barrel, crate);
    obstacles.push({ x: 2.25, z: -1.9, radius: 0.55 });
    obstacles.push({ x: 2.45, z: 0.35, radius: 0.55 });

    // Trapper NPC (Takoda Stone or Kallik Stone) beside hearth & counter
    npcPos = new THREE.Vector3(0.42, 0, -1.95);
    const npc = buildSculptedNpc(
      materials.clothTrader,
      isYukon ? materials.snowWhiteFur : materials.leatherMat,
      materials,
      false,
      roomDisposables,
      isYukon ? { beardMat: materials.charredLog } : { featherCrest: true }
    );
    npc.position.copy(npcPos);
    npc.rotation.y = -0.18;
    roomContent.add(npc);
    obstacles.push({ x: npcPos.x, z: npcPos.z, radius: 0.62 });

    ceilingLight.position.set(0, 3.3, 0);
    accentLight.position.set(0, 0.9, -0.15);
    accentLight.color.setHex(0xff842b);
    accentLight.intensity = 4.2;
  };

  const buildShop = (station: CampStationId) => {
    clearRoom();
    activeStation = station;
    if (station === 'butcher') buildButcherRoom();
    else if (station === 'gunsmith') buildGunsmithRoom();
    else if (station === 'taxidermist') buildTaxidermistRoom();
    else if (station === 'realestate') buildRealEstateRoom();
    else if (station === 'trader') buildTraderTipiRoom();
    void isSoftwareGl;
  };

  return {
    group,
    getActiveStation: () => activeStation,
    getBounds: () => ({
      halfW: roomHalfW,
      halfD: roomHalfD,
      radialMax,
      doorX: doorPos.x,
      doorZ: doorPos.z,
    }),
    getObstacles: () => obstacles,
    getNpcProfile: () => {
      if (!activeStation || activeStation === 'house') return null;
      return getShopNpcProfile(activeStation, currentReserveId) ?? null;
    },
    checkInteraction: (playerX, playerZ) => {
      if (!activeStation) return null;
      const dNpc = Math.hypot(playerX - npcPos.x, playerZ - npcPos.z);
      const dDoor = Math.hypot(playerX - doorPos.x, playerZ - doorPos.z);
      let best: { target: ShopInteractTarget; d: number } | null = null;
      if (dNpc < 2.9) best = { target: 'npc', d: dNpc };
      if (dDoor < 2.35 && (!best || dDoor < best.d)) best = { target: 'door', d: dDoor };
      return best ? best.target : null;
    },
    enterShop: (station) => {
      buildShop(station);
    },
    setReserve: (nextReserveId) => {
      currentReserveId = nextReserveId;
    },
    update: (_dt, elapsed, isNightOrDusk) => {
      ceilingLight.intensity = 4.3 + Math.sin(elapsed * 7.5) * 0.22;
      if (flameMeshes.length > 0) {
        for (let i = 0; i < flameMeshes.length; i++) {
          const fm = flameMeshes[i];
          fm.scale.set(
            0.9 + Math.sin(elapsed * 10 + i * 1.4) * 0.14,
            0.85 + Math.cos(elapsed * 13 + i) * 0.22,
            1
          );
        }
        accentLight.intensity = 3.8 + Math.sin(elapsed * 12) * 0.55;
      }
      const targetGlassMat = isNightOrDusk ? warmGlassNightMat : warmGlassDayMat;
      for (const w of windowMeshes) {
        if (w.material !== targetGlassMat) w.material = targetGlassMat;
      }
    },
    dispose: () => {
      scene.remove(group);
      staticDisposables.forEach((d) => d.dispose());
      roomDisposables.forEach((d) => d.dispose());
    },
  };
}
