import * as THREE from 'three';
import { PlacedMount, ReserveId } from '../types/game';
import {
  buildEmptyFloorPedestalMesh,
  buildEmptyWallPlaqueMesh,
  buildTrophyMountMesh,
} from './camp';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import { getHouseUpgrade } from './shopCatalog';
import { TaxidermyModelFactory } from './wildlife';

export type HomeInteractTarget = 'bed' | 'chest' | 'desk' | 'bench' | 'tracker' | 'ledger' | 'door' | null;

export interface BedAnchorInfo {
  x: number;
  z: number;
  rotY: number;
  isCanopy: boolean;
}

export interface HomeInteriorSystem {
  group: THREE.Group;
  getBounds: () => { halfW: number; halfD: number; doorX: number; doorZ: number };
  getBedInfo: () => BedAnchorInfo;
  getObstacles: () => TreeObstacle[];
  checkInteraction: (playerX: number, playerZ: number) => HomeInteractTarget;
  setReserve: (reserveId: ReserveId) => void;
  update: (
    dt: number,
    elapsed: number,
    houseLevel: number,
    placedMounts: PlacedMount[],
    isNightOrDusk: boolean
  ) => void;
  dispose: () => void;
}

function makeRugTexture(level: number, isYukon: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (isYukon) {
    if (level === 1) {
      // Yukon Lv 1: Frost-slate & caribou wool runner
      ctx.fillStyle = '#334656';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#d4e2ec';
      ctx.lineWidth = 10;
      ctx.strokeRect(18, 18, 220, 220);
      ctx.strokeStyle = '#6da3c7';
      ctx.lineWidth = 4;
      ctx.strokeRect(32, 32, 192, 192);
      for (const sy of [72, 128, 184]) {
        ctx.fillStyle = '#dce6ee';
        ctx.fillRect(38, sy - 4, 180, 8);
      }
    } else if (level === 2) {
      // Yukon Lv 2: Circular Nordic spruce-slate & glacier-ice woven hearth rug
      ctx.fillStyle = '#1f2e3b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#92bedc';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 128, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#e5eef5';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(128, 128, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c9e0f0';
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.translate(128, 128);
        ctx.rotate((i * Math.PI) / 4);
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(9, -14);
        ctx.lineTo(0, 0);
        ctx.lineTo(-9, -14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else {
      // Yukon Lv 3-4: Deep midnight-fjord & frost-silver Klondike carpet
      ctx.fillStyle = level === 4 ? '#152232' : '#213344';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#b9d6eb';
      ctx.lineWidth = 11;
      ctx.strokeRect(12, 12, 232, 232);
      ctx.strokeStyle = '#527c99';
      ctx.lineWidth = 5;
      ctx.strokeRect(28, 28, 200, 200);
      for (let i = 0; i < 3; i++) {
        const cy = 66 + i * 62;
        ctx.fillStyle = '#2d4b63';
        ctx.beginPath();
        ctx.moveTo(128, cy - 22);
        ctx.lineTo(170, cy);
        ctx.lineTo(128, cy + 22);
        ctx.lineTo(86, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#d8e8f5';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  if (level === 1) {
    // Lv 1: Braided burlap & terracotta camp trail rug
    ctx.fillStyle = '#7b5f42';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#a44a2a';
    ctx.lineWidth = 14;
    ctx.strokeRect(16, 16, 224, 224);
    ctx.strokeStyle = '#dfd0b4';
    ctx.lineWidth = 5;
    ctx.strokeRect(30, 30, 196, 196);
    // Horizontal woven stripes
    const stripes = [62, 128, 194];
    for (const sy of stripes) {
      ctx.fillStyle = '#3f523a';
      ctx.fillRect(36, sy - 6, 184, 12);
      ctx.fillStyle = '#d49b35';
      ctx.fillRect(36, sy - 2, 184, 4);
    }
  } else if (level === 2) {
    // Lv 2: Circular forest-green & harvest-gold woven cabin hearth rug
    ctx.fillStyle = '#263e2d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#c88d2f';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#8b2e24';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#e5dac3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 72, 0, Math.PI * 2);
    ctx.stroke();
    // 8-point compass star in center
    ctx.fillStyle = '#d49b35';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(10, -14);
      ctx.lineTo(0, 0);
      ctx.lineTo(-10, -14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (level === 3) {
    // Lv 3: Slate-indigo & ochre geometric lodge carpet
    ctx.fillStyle = '#243547';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#c97e38';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 232, 232);
    ctx.strokeStyle = '#d9ccb2';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, 204, 204);
    ctx.strokeStyle = '#3c5a47';
    ctx.lineWidth = 6;
    ctx.strokeRect(38, 38, 180, 180);

    for (let i = 0; i < 3; i++) {
      const cy = 68 + i * 60;
      ctx.fillStyle = i === 1 ? '#8a3428' : '#3a5748';
      ctx.beginPath();
      ctx.moveTo(128, cy - 22);
      ctx.lineTo(166, cy);
      ctx.lineTo(128, cy + 22);
      ctx.lineTo(90, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e3b254';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  } else {
    // Lv 4: Grand crimson & burnished gold estate runner / tapestry carpet
    ctx.fillStyle = '#5e1c1b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#e0ad42';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.strokeStyle = '#1c2a3a';
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, 208, 208);
    ctx.strokeStyle = '#efe2c4';
    ctx.lineWidth = 3;
    ctx.strokeRect(34, 34, 188, 188);

    // Ornate diamond medallions
    for (let i = 0; i < 3; i++) {
      const cy = 66 + i * 62;
      ctx.fillStyle = '#1d322b';
      ctx.beginPath();
      ctx.moveTo(128, cy - 26);
      ctx.lineTo(174, cy);
      ctx.lineTo(128, cy + 26);
      ctx.lineTo(82, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e0ad42';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#e0ad42';
      ctx.beginPath();
      ctx.arc(128, cy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,245,220,0.06)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeAccentRugTexture(variant: 'foyer' | 'suite' | 'pelt', isYukon = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (variant === 'foyer') {
    ctx.fillStyle = isYukon ? '#203245' : '#6c2b23';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = isYukon ? '#94c0df' : '#d49b35';
    ctx.lineWidth = 9;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.strokeStyle = '#e5dac3';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, 204, 204);
  } else if (variant === 'suite') {
    ctx.fillStyle = isYukon ? '#1c2f42' : '#203b31';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = isYukon ? '#b8d7ee' : '#d49b35';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.strokeStyle = '#1b2736';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 200, 200);
    ctx.fillStyle = isYukon ? '#355470' : '#8b2e24';
    ctx.beginPath();
    ctx.moveTo(128, 72);
    ctx.lineTo(184, 128);
    ctx.lineTo(128, 184);
    ctx.lineTo(72, 128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isYukon ? '#b8d7ee' : '#d49b35';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    // Rich tan/espresso fur pelt or Arctic white wolf/bear pelt
    ctx.fillStyle = isYukon ? '#dfe7ee' : '#8f6942';
    ctx.fillRect(0, 0, 256, 256);
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
    if (isYukon) {
      grad.addColorStop(0, '#c6d2dd');
      grad.addColorStop(0.55, '#eef3f7');
      grad.addColorStop(1, '#ffffff');
    } else {
      grad.addColorStop(0, '#4c321d');
      grad.addColorStop(0.55, '#8c633b');
      grad.addColorStop(1, '#c7a474');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = isYukon
        ? i % 2 === 0
          ? 'rgba(130,150,170,0.2)'
          : 'rgba(255,255,255,0.28)'
        : i % 2 === 0
          ? 'rgba(42,26,14,0.28)'
          : 'rgba(240,218,180,0.16)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 6);
    }
  }

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 256, 1.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBlanketTexture(level: number, isYukon: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (isYukon) {
    if (level === 1) {
      // Yukon Lv 1: Expedition down sleeping quilt (cobalt slate + cream stripe)
      ctx.fillStyle = '#334d66';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#d7e3ec';
      ctx.fillRect(0, 28, 256, 16);
      ctx.fillRect(0, 212, 256, 16);
    } else if (level === 2) {
      // Yukon Lv 2: Nordic glacier-blue & charcoal snowflake knit
      ctx.fillStyle = '#253c52';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#dce8f2';
      ctx.fillRect(0, 42, 256, 12);
      ctx.fillRect(0, 202, 256, 12);
      ctx.fillStyle = '#79a8c9';
      for (let x = 24; x < 240; x += 36) {
        ctx.fillRect(x, 118, 16, 16);
      }
    } else {
      // Yukon Lv 3-4: Royal glacial wool & silver trim
      ctx.fillStyle = level === 4 ? '#152234' : '#1f364d';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#c8dfef';
      ctx.lineWidth = 10;
      ctx.strokeRect(16, 16, 224, 224);
      ctx.fillStyle = '#89b8d9';
      ctx.fillRect(0, 44, 256, 6);
      ctx.fillRect(0, 206, 256, 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  if (level === 1) {
    // Lv 1: Olive-drab canvas & wool camp blanket with khaki stripe
    ctx.fillStyle = '#4f5d3f';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#8b6d43';
    ctx.fillRect(0, 28, 256, 14);
    ctx.fillRect(0, 214, 256, 14);
    ctx.fillStyle = '#d7cbb2';
    ctx.fillRect(0, 46, 256, 5);
    ctx.fillRect(0, 204, 256, 5);
  } else if (level === 2) {
    // Lv 2: Crimson & forest-charcoal tartan cabin quilt
    ctx.fillStyle = '#8b2e24';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 48) {
      ctx.fillStyle = 'rgba(24, 38, 28, 0.55)';
      ctx.fillRect(x, 0, 14, 256);
      ctx.fillRect(0, x, 256, 14);
    }
    ctx.fillStyle = '#d49b35';
    ctx.fillRect(0, 52, 256, 8);
    ctx.fillRect(0, 196, 256, 8);
  } else if (level === 3) {
    // Lv 3: Emerald & burnished copper jacquard lodge comforter
    ctx.fillStyle = '#254a3b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#b97736';
    ctx.fillRect(0, 22, 256, 14);
    ctx.fillRect(0, 220, 256, 14);
    ctx.fillStyle = '#e7dac0';
    ctx.fillRect(0, 42, 256, 6);
    ctx.fillRect(0, 208, 256, 6);
    ctx.strokeStyle = 'rgba(227, 178, 84, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 64; y <= 192; y += 32) {
      for (let x = 32; x <= 224; x += 32) {
        ctx.strokeRect(x - 10, y - 10, 20, 20);
      }
    }
  } else {
    // Lv 4: Midnight-navy & gold-trimmed velvet estate canopy quilt
    ctx.fillStyle = '#1b2940';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#e0ad42';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.strokeStyle = '#7b2220';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 200, 200);
    ctx.fillStyle = '#e0ad42';
    for (let x = 48; x <= 208; x += 32) {
      for (let y = 56; y <= 200; y += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = 'rgba(255,240,220,0.07)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeMapTexture(isYukon: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isYukon ? '#dce6ee' : '#decba6';
  ctx.fillRect(0, 0, 512, 512);

  if (isYukon) {
    // Arctic glacier washes (Glacier peaks north, Boreal Spruce center, Tundra Kettle Lakes south)
    ctx.fillStyle = 'rgba(175, 205, 228, 0.36)';
    ctx.fillRect(0, 0, 512, 170);
    ctx.fillStyle = 'rgba(65, 92, 108, 0.22)';
    ctx.fillRect(0, 170, 512, 180);
    ctx.fillStyle = 'rgba(130, 152, 168, 0.28)';
    ctx.fillRect(0, 350, 512, 162);

    ctx.strokeStyle = 'rgba(48, 72, 92, 0.5)';
    ctx.lineWidth = 2;
    for (let r = 36; r < 210; r += 30) {
      ctx.beginPath();
      ctx.ellipse(256, 240, r * 1.15, r * 0.82, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3b82b8';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(120, 420);
    ctx.quadraticCurveTo(250, 290, 390, 110);
    ctx.stroke();
    ctx.strokeStyle = '#1b3a54';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 492);
  } else {
    // Biome washes (Alpine north, Forest center, Meadow Plains south-east)
    ctx.fillStyle = 'rgba(130, 145, 160, 0.22)';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = 'rgba(65, 112, 72, 0.2)';
    ctx.fillRect(0, 160, 512, 200);
    ctx.fillStyle = 'rgba(196, 164, 92, 0.22)';
    ctx.fillRect(0, 360, 512, 152);

    // Topographic contour rings
    ctx.strokeStyle = 'rgba(105, 76, 46, 0.55)';
    ctx.lineWidth = 2;
    for (let r = 36; r < 210; r += 30) {
      ctx.beginPath();
      ctx.ellipse(256, 240, r * 1.15, r * 0.82, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(90, 64, 38, 0.45)';
    ctx.lineWidth = 1.6;
    for (let r = 24; r < 110; r += 22) {
      ctx.beginPath();
      ctx.ellipse(150, 95, r * 1.1, r * 0.72, -0.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Winding creek / lake river bend
    ctx.strokeStyle = '#2d6c82';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(190, 14);
    ctx.quadraticCurveTo(320, 235, 220, 498);
    ctx.stroke();

    // Dashed hunting trails
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = '#6f4226';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(96, 415);
    ctx.lineTo(250, 260);
    ctx.lineTo(395, 130);
    ctx.stroke();
    ctx.setLineDash([]);

    // Compass rose top-right
    ctx.save();
    ctx.translate(442, 68);
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#8b2e24';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(7, 0);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Frame border
    ctx.strokeStyle = '#4e3520';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 492);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeLedgerTexture(isYukon: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isYukon ? '#e5eef5' : '#efe4ca';
  ctx.fillRect(0, 0, 256, 192);

  ctx.fillStyle = 'rgba(70, 48, 28, 0.25)';
  ctx.fillRect(124, 0, 8, 192);

  ctx.strokeStyle = 'rgba(110, 90, 68, 0.36)';
  ctx.lineWidth = 1.5;
  for (let y = 26; y < 176; y += 16) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(116, y);
    ctx.moveTo(140, y);
    ctx.lineTo(240, y);
    ctx.stroke();
  }
  ctx.fillStyle = isYukon ? '#1c3347' : '#3b2416';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText(isYukon ? 'KLONDIKE LEDGER' : 'BOUNTY LEDGER', 16, 20);
  ctx.fillText('FIELD NOTES', 144, 20);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createHomeInteriorSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  createTaxidermyPoseModel: TaxidermyModelFactory,
  reserveId: ReserveId = 'timberline'
): HomeInteriorSystem {
  let currentReserveId: ReserveId = reserveId;
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const staticDisposables: Array<{ dispose: () => void }> = [];
  const levelDisposables: Array<{ dispose: () => void }> = [];

  const linenMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.88, metalness: 0.0 });
  const mapMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.0 });
  const ledgerMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.0 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0x385746, roughness: 0.32, metalness: 0.12 });
  const windowDayMat = new THREE.MeshBasicMaterial({ color: 0xb7d1de });
  const windowNightMat = new THREE.MeshBasicMaterial({ color: 0x263a5c });
  staticDisposables.push(
    linenMat,
    mapMat,
    ledgerMat,
    ceramicMat,
    windowDayMat,
    windowNightMat
  );

  // Soft interior lighting
  const hemi = new THREE.HemisphereLight(0xf3d7b3, 0x3b2c20, 0.78);
  group.add(hemi);

  const lanternLight = new THREE.PointLight(0xffa44c, 4.4, 24, 1.4);
  group.add(lanternLight);

  const hearthLight = new THREE.PointLight(0xff7728, 3.8, 20, 1.45);
  group.add(hearthLight);

  const roomContent = new THREE.Group();
  group.add(roomContent);

  let builtLevel = -1;
  let builtMountSig = '';
  let roomHalfW = 3.2;
  let roomHalfD = 3.6;
  let bedPos = new THREE.Vector3(-1.8, 0, -1.6);
  let bedRotY = 0;
  let bedIsCanopy = false;
  let chestPos = new THREE.Vector3(1.9, 0, -1.0);
  let deskPos = new THREE.Vector3(1.8, 0, 0.5);
  let benchPos = new THREE.Vector3(-2.1, 0, -0.35);
  let hasBench = false;
  let trackerPos = new THREE.Vector3(0, 0, 1.35);
  let hasTracker = false;
  let ledgerPos = new THREE.Vector3(-4.5, 0, 0.35);
  let hasLedger = false;
  let doorPos = new THREE.Vector3(0, 0, 3.15);
  let obstacles: TreeObstacle[] = [];

  const flameMeshes: THREE.Mesh[] = [];
  const innerFlameMeshes: THREE.Mesh[] = [];
  const emberMeshes: THREE.Mesh[] = [];
  const windowMeshes: THREE.Mesh[] = [];

  let hearthSparksGeo: THREE.BufferGeometry | null = null;
  let hearthSparkCount = 0;
  let hearthSparkBasePos = new THREE.Vector3(0, 0, 0);
  let hearthSparkMaxY = 2.0;
  let hearthSparkMinY = 0.25;
  let hearthSparkSpread = 0.35;
  let targetHearthIntensity = 3.8;

  const rebuildInterior = (level: number, placedMounts: PlacedMount[]) => {
    while (roomContent.children.length > 0) {
      roomContent.remove(roomContent.children[0]);
    }
    levelDisposables.forEach((d) => d.dispose());
    levelDisposables.length = 0;
    flameMeshes.length = 0;
    innerFlameMeshes.length = 0;
    emberMeshes.length = 0;
    windowMeshes.length = 0;
    obstacles = [];
    hasBench = false;
    hasTracker = false;
    hasLedger = false;
    hearthSparksGeo = null;
    hearthSparkCount = 0;
    targetHearthIntensity = level === 1 ? 2.15 : level === 2 ? 3.8 : level === 3 ? 4.3 : 4.9;

    const isYukon = currentReserveId === 'glacier_basin';
    // Tier-specific textures & materials (disposed on next rebuild)
    const mapTex = makeMapTexture(isYukon);
    const ledgerTex = makeLedgerTexture(isYukon);
    mapMat.map = mapTex;
    mapMat.needsUpdate = true;
    ledgerMat.map = ledgerTex;
    ledgerMat.needsUpdate = true;

    const rugTex = makeRugTexture(level, isYukon);
    const blanketTex = makeBlanketTexture(level, isYukon);
    const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92, metalness: 0.0 });
    const blanketMat = new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 0.88, metalness: 0.0 });
    const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.94 });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff4914, transparent: true, opacity: 0.92 });
    const palePineMat = new THREE.MeshStandardMaterial({
      color: isYukon ? 0x8ea0b0 : 0x9c7648,
      roughness: 0.78,
      metalness: 0.04,
    });
    const darkWalnutMat = new THREE.MeshStandardMaterial({
      color: isYukon ? 0x2b3642 : 0x3b2214,
      roughness: 0.56,
      metalness: 0.06,
    });
    const mahoganyMat = new THREE.MeshStandardMaterial({
      color: isYukon ? 0x1d2b3b : 0x4b1c15,
      roughness: 0.44,
      metalness: 0.08,
    });
    const goldThrowMat = new THREE.MeshStandardMaterial({
      color: isYukon ? 0xeef3f8 : 0xd9c7a3,
      roughness: 0.9,
      metalness: 0.02,
    });
    const suedeThrowMat = new THREE.MeshStandardMaterial({
      color: isYukon ? 0x4e6478 : 0x6b4728,
      roughness: 0.88,
      metalness: 0.02,
    });
    const castIronMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.65, metalness: 0.72 });
    const yukonDomeInnerMat = new THREE.MeshStandardMaterial({ color: 0x5d7284, roughness: 0.88, metalness: 0.04 });
    levelDisposables.push(
      mapTex,
      ledgerTex,
      rugTex,
      blanketTex,
      rugMat,
      blanketMat,
      innerFlameMat,
      emberMat,
      palePineMat,
      darkWalnutMat,
      mahoganyMat,
      goldThrowMat,
      suedeThrowMat,
      castIronMat,
      yukonDomeInnerMat
    );

    const width = level === 1 ? 6.6 : level === 2 ? (isYukon ? 8.8 : 8.2) : level === 3 ? 10.4 : 12.6;
    const depth = level === 1 ? 7.4 : level === 2 ? 8.6 : level === 3 ? 10.4 : 11.6;
    const wallH = level === 1 ? 1.85 : level === 2 ? (isYukon ? 1.35 : 3.1) : level === 3 ? 3.7 : 4.4;
    const peakH = level === 1 ? 3.8 : level === 2 ? (isYukon ? 5.65 : 5.1) : level === 3 ? 6.1 : 7.1;

    roomHalfW = width * 0.45;
    roomHalfD = depth * 0.44;
    const hw = width * 0.5;
    const hd = depth * 0.5;

    // 1. Sculpted Timber Plank Floor Platform
    const floorShape = new THREE.Shape();
    floorShape.moveTo(-hw, -hd);
    floorShape.lineTo(hw, -hd);
    floorShape.lineTo(hw, hd);
    floorShape.lineTo(-hw, hd);
    floorShape.closePath();
    const floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.16, bevelEnabled: false });
    floorGeo.rotateX(-Math.PI / 2);
    const floorMesh = new THREE.Mesh(
      floorGeo,
      level === 4 ? darkWalnutMat : isYukon ? materials.frostTimber : materials.cedarWood
    );
    floorMesh.position.y = -0.16;
    floorMesh.receiveShadow = true;
    roomContent.add(floorMesh);
    levelDisposables.push(floorGeo);

    // Helper: Timber Beam
    const addBeam = (p0: THREE.Vector3, p1: THREE.Vector3, radius: number, mat: THREE.Material) => {
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1]), 2, radius, 6, false);
      roomContent.add(new THREE.Mesh(geo, mat));
      levelDisposables.push(geo);
    };

    // Helper: Iron & Antler Wheel Chandelier (for Level 3 & 4)
    const addChandelier = (cx: number, cy: number, cz: number, scale = 1.0, isGold = false) => {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      const metalMat = isGold ? materials.brassAccent : materials.rifleSteel;
      const chainGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6);
      const chain = new THREE.Mesh(chainGeo, metalMat);
      chain.position.y = 0.68;
      const wheelGeo = new THREE.TorusGeometry(0.68 * scale, 0.055 * scale, 8, 18);
      wheelGeo.rotateX(Math.PI / 2);
      const wheel = new THREE.Mesh(wheelGeo, metalMat);
      cg.add(chain, wheel);
      levelDisposables.push(chainGeo, wheelGeo);

      const candleGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.18, 6);
      const glowGeo = new THREE.SphereGeometry(0.048, 8, 8);
      levelDisposables.push(candleGeo, glowGeo);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const lx = Math.cos(ang) * 0.68 * scale;
        const lz = Math.sin(ang) * 0.68 * scale;
        const candle = new THREE.Mesh(candleGeo, linenMat);
        candle.position.set(lx, 0.1, lz);
        const glow = new THREE.Mesh(glowGeo, materials.fireGlow);
        glow.position.set(lx, 0.22, lz);
        cg.add(candle, glow);
        if (i % 2 === 0) {
          addBeam(
            new THREE.Vector3(cx, cy, cz),
            new THREE.Vector3(cx + lx, cy, cz + lz),
            0.024,
            metalMat
          );
        }
      }
      roomContent.add(cg);
    };

    // Helper: Progressive Tiered Bed (Lv1 Camp Cot -> Lv2 Rustic Double -> Lv3 Walnut Queen -> Lv4 Mahogany King Canopy)
    const addBed = (bx: number, bz: number, rotY: number, tier: number) => {
      const isCanopy = tier >= 4;
      bedPos = new THREE.Vector3(bx, 0, bz);
      bedRotY = rotY;
      bedIsCanopy = isCanopy;

      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      bg.rotation.y = rotY;

      const sc = tier === 1 ? 0.86 : tier === 2 ? 1.0 : tier === 3 ? 1.15 : 1.28;
      const woodMat =
        tier === 1
          ? palePineMat
          : tier === 2
            ? materials.cedarWood
            : tier === 3
              ? darkWalnutMat
              : mahoganyMat;

      if (tier === 1) {
        // Level 1: Sturdy folding pine & olive-canvas outfitter camp cot
        const frameGeo = new THREE.BoxGeometry(1.12, 0.1, 1.98);
        const frame = new THREE.Mesh(frameGeo, woodMat);
        frame.position.y = 0.34;
        const legGeo = new THREE.CylinderGeometry(0.032, 0.028, 0.36, 6);
        for (const [lx, lz] of [
          [-0.48, -0.88],
          [0.48, -0.88],
          [-0.48, 0.88],
          [0.48, 0.88],
        ]) {
          const l = new THREE.Mesh(legGeo, castIronMat);
          l.position.set(lx, 0.18, lz);
          bg.add(l);
        }
        const railGeo = new THREE.BoxGeometry(1.16, 0.32, 0.07);
        const headRail = new THREE.Mesh(railGeo, woodMat);
        headRail.position.set(0, 0.52, -0.96);

        const padGeo = new THREE.BoxGeometry(1.02, 0.14, 1.84);
        const pad = new THREE.Mesh(padGeo, linenMat);
        pad.position.set(0, 0.45, 0);

        const blkGeo = new THREE.BoxGeometry(1.06, 0.08, 1.26);
        const blk = new THREE.Mesh(blkGeo, blanketMat);
        blk.position.set(0, 0.53, 0.28);

        const pilGeo = new THREE.BoxGeometry(0.56, 0.11, 0.34);
        const pil = new THREE.Mesh(pilGeo, linenMat);
        pil.position.set(0, 0.56, -0.66);

        bg.add(frame, headRail, pad, blk, pil);
        levelDisposables.push(frameGeo, legGeo, railGeo, padGeo, blkGeo, pilGeo);
        obstacles.push({ x: bx, z: bz, radius: 1.12 });
      } else {
        // Levels 2..4: Framed Double / Queen / Grand Canopy King Bed
        const frameShape = new THREE.Shape();
        frameShape.moveTo(-0.92 * sc, -1.12 * sc);
        frameShape.lineTo(0.92 * sc, -1.12 * sc);
        frameShape.lineTo(0.92 * sc, 1.12 * sc);
        frameShape.lineTo(-0.92 * sc, 1.12 * sc);
        frameShape.closePath();
        const frameGeo = new THREE.ExtrudeGeometry(frameShape, {
          depth: 0.22,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.025,
          bevelSegments: 2,
        });
        frameGeo.rotateX(-Math.PI / 2);
        const frameMesh = new THREE.Mesh(frameGeo, woodMat);
        frameMesh.position.y = 0.3;
        bg.add(frameMesh);

        const postPts = [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.068, 0),
          new THREE.Vector2(0.056, 0.52),
          new THREE.Vector2(0.078, 0.64),
          new THREE.Vector2(0.048, 0.74),
          new THREE.Vector2(0.068, 0.82),
          new THREE.Vector2(0, 0.9),
        ];
        const postGeo = new THREE.LatheGeometry(postPts, 10);
        const postCorners: Array<[number, number]> = [
          [-0.86 * sc, -1.06 * sc],
          [0.86 * sc, -1.06 * sc],
          [-0.86 * sc, 1.06 * sc],
          [0.86 * sc, 1.06 * sc],
        ];
        const finialGeo = tier >= 3 ? new THREE.SphereGeometry(0.055, 8, 8) : null;
        if (finialGeo) levelDisposables.push(finialGeo);

        for (const [px, pz] of postCorners) {
          const p = new THREE.Mesh(postGeo, woodMat);
          p.position.set(px, 0, pz);
          const postScaleY = isCanopy ? 2.28 : tier === 3 ? (pz > 0 ? 1.08 : 1.48) : pz > 0 ? 0.75 : 1.05;
          p.scale.y = postScaleY;
          bg.add(p);

          if (finialGeo) {
            const fin = new THREE.Mesh(finialGeo, materials.brassAccent);
            fin.position.set(px, 0.9 * postScaleY + 0.04, pz);
            bg.add(fin);
          }
        }

        if (isCanopy) {
          const railY = 1.98;
          for (const [rx0, rz0, rx1, rz1] of [
            [-0.86 * sc, -1.06 * sc, 0.86 * sc, -1.06 * sc],
            [-0.86 * sc, 1.06 * sc, 0.86 * sc, 1.06 * sc],
            [-0.86 * sc, -1.06 * sc, -0.86 * sc, 1.06 * sc],
            [0.86 * sc, -1.06 * sc, 0.86 * sc, 1.06 * sc],
          ]) {
            const rGeo = new THREE.TubeGeometry(
              new THREE.CatmullRomCurve3([new THREE.Vector3(rx0, railY, rz0), new THREE.Vector3(rx1, railY, rz1)]),
              2,
              0.048,
              6,
              false
            );
            bg.add(new THREE.Mesh(rGeo, woodMat));
            levelDisposables.push(rGeo);
          }
          // Valance crown trim along canopy sides
          const valGeo = new THREE.BoxGeometry(1.78 * sc, 0.14, 0.03);
          const valFront = new THREE.Mesh(valGeo, blanketMat);
          valFront.position.set(0, railY - 0.08, 1.06 * sc);
          const valBack = new THREE.Mesh(valGeo, blanketMat);
          valBack.position.set(0, railY - 0.08, -1.06 * sc);
          bg.add(valFront, valBack);
          levelDisposables.push(valGeo);
        }

        const hbHeight = tier === 2 ? 1.15 : tier === 3 ? 1.38 : 1.56;
        const hbShape = new THREE.Shape();
        hbShape.moveTo(-0.84 * sc, 0.42);
        hbShape.lineTo(0.84 * sc, 0.42);
        hbShape.lineTo(0.84 * sc, hbHeight - 0.18);
        hbShape.quadraticCurveTo(0, hbHeight + 0.14, -0.84 * sc, hbHeight - 0.18);
        hbShape.closePath();
        const hbGeo = new THREE.ExtrudeGeometry(hbShape, {
          depth: 0.075,
          bevelEnabled: true,
          bevelThickness: 0.015,
          bevelSize: 0.015,
          bevelSegments: 2,
        });
        const hb = new THREE.Mesh(hbGeo, woodMat);
        hb.position.set(0, 0, -1.08 * sc);
        bg.add(hb);

        // Footboard trim on Lv 3 & Lv 4
        if (tier >= 3) {
          const fbGeo = new THREE.BoxGeometry(1.68 * sc, 0.34, 0.065);
          const fb = new THREE.Mesh(fbGeo, woodMat);
          fb.position.set(0, 0.56, 1.06 * sc);
          bg.add(fb);
          levelDisposables.push(fbGeo);
        }

        const matShape = new THREE.Shape();
        matShape.moveTo(-0.82 * sc, -1.0 * sc);
        matShape.lineTo(0.82 * sc, -1.0 * sc);
        matShape.lineTo(0.82 * sc, 1.0 * sc);
        matShape.lineTo(-0.82 * sc, 1.0 * sc);
        matShape.closePath();
        const matGeo = new THREE.ExtrudeGeometry(matShape, {
          depth: tier >= 3 ? 0.2 : 0.16,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.04,
          bevelSegments: 2,
        });
        matGeo.rotateX(-Math.PI / 2);
        const matMesh = new THREE.Mesh(matGeo, linenMat);
        matMesh.position.y = 0.52;
        bg.add(matMesh);

        const blkShape = new THREE.Shape();
        blkShape.moveTo(-0.85 * sc, -0.35 * sc);
        blkShape.lineTo(0.85 * sc, -0.35 * sc);
        blkShape.lineTo(0.85 * sc, 1.03 * sc);
        blkShape.lineTo(-0.85 * sc, 1.03 * sc);
        blkShape.closePath();
        const blkGeo = new THREE.ExtrudeGeometry(blkShape, {
          depth: 0.075,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.025,
          bevelSegments: 2,
        });
        blkGeo.rotateX(-Math.PI / 2);
        const blk = new THREE.Mesh(blkGeo, blanketMat);
        blk.position.y = tier >= 3 ? 0.73 : 0.69;
        bg.add(blk);

        // Folded Luxury Foot-Throw Blanket (Lv 3 & Lv 4)
        if (tier >= 3) {
          const throwGeo = new THREE.BoxGeometry(1.74 * sc, 0.09, 0.44 * sc);
          const throwMesh = new THREE.Mesh(throwGeo, tier === 4 ? goldThrowMat : suedeThrowMat);
          throwMesh.position.set(0, 0.81, 0.72 * sc);
          bg.add(throwMesh);
          levelDisposables.push(throwGeo);
        }

        const pilPts = [
          new THREE.Vector2(0, -0.34),
          new THREE.Vector2(0.11, -0.28),
          new THREE.Vector2(0.15, 0),
          new THREE.Vector2(0.11, 0.28),
          new THREE.Vector2(0, 0.34),
        ];
        const pilGeo = new THREE.LatheGeometry(pilPts, 10);
        pilGeo.rotateZ(Math.PI / 2);
        pilGeo.scale(0.55 * sc, 0.68, 1.05);
        const pillowOffsets =
          tier === 2
            ? [-0.38 * sc, 0.38 * sc]
            : tier === 3
              ? [-0.46 * sc, 0, 0.46 * sc]
              : [-0.54 * sc, -0.18 * sc, 0.18 * sc, 0.54 * sc];
        for (const px of pillowOffsets) {
          const pillow = new THREE.Mesh(pilGeo, linenMat);
          pillow.position.set(px, tier >= 3 ? 0.79 : 0.74, -0.74 * sc);
          bg.add(pillow);
        }

        levelDisposables.push(frameGeo, postGeo, hbGeo, matGeo, blkGeo, pilGeo);
        obstacles.push({ x: bx, z: bz, radius: tier === 4 ? 1.65 : tier === 3 ? 1.48 : 1.32 });
      }

      roomContent.add(bg);
    };

    // Helper: Progressive Tiered Stash Chest (Lv1 Pine Footlocker -> Lv2 Cedar Trapper -> Lv3 Brass Armory Trunk -> Lv4 Gilded Vault Chest)
    const addChest = (cx: number, cz: number, rotY: number, tier: number) => {
      chestPos = new THREE.Vector3(cx, 0, cz);
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = rotY;
      const sc = tier === 1 ? 0.84 : tier === 2 ? 1.02 : tier === 3 ? 1.15 : 1.28;
      const bodyMat =
        tier === 1
          ? palePineMat
          : tier === 2
            ? materials.cedarWood
            : tier === 3
              ? darkWalnutMat
              : mahoganyMat;
      const trimMat = tier <= 2 ? castIronMat : materials.brassAccent;

      if (tier === 1) {
        // Lv 1: Compact flat-top pine camp footlocker with iron corners
        const boxGeo = new THREE.BoxGeometry(1.06 * sc, 0.46 * sc, 0.58 * sc);
        const box = new THREE.Mesh(boxGeo, bodyMat);
        box.position.y = 0.23 * sc;
        const lidGeo = new THREE.BoxGeometry(1.1 * sc, 0.08 * sc, 0.62 * sc);
        const lid = new THREE.Mesh(lidGeo, bodyMat);
        lid.position.y = 0.5 * sc;
        const claspGeo = new THREE.BoxGeometry(0.14 * sc, 0.14 * sc, 0.05);
        const clasp = new THREE.Mesh(claspGeo, trimMat);
        clasp.position.set(0, 0.44 * sc, 0.31 * sc);
        const strapGeo = new THREE.BoxGeometry(0.06, 0.54 * sc, 0.64 * sc);
        for (const sx of [-0.36 * sc, 0.36 * sc]) {
          const st = new THREE.Mesh(strapGeo, trimMat);
          st.position.set(sx, 0.27 * sc, 0);
          cg.add(st);
        }
        cg.add(box, lid, clasp);
        levelDisposables.push(boxGeo, lidGeo, claspGeo, strapGeo);
      } else {
        // Lv 2..4: Domed Chest escalating in iron/brass straps, plinth & hardware
        let baseOffset = 0;
        if (tier >= 4) {
          const plinthGeo = new THREE.BoxGeometry(1.42 * sc, 0.14, 0.82 * sc);
          const plinth = new THREE.Mesh(plinthGeo, darkWalnutMat);
          plinth.position.y = 0.07;
          cg.add(plinth);
          levelDisposables.push(plinthGeo);
          baseOffset = 0.14;
        }

        const chestShape = new THREE.Shape();
        chestShape.moveTo(-0.62 * sc, 0);
        chestShape.lineTo(0.62 * sc, 0);
        chestShape.lineTo(0.62 * sc, 0.56 * sc);
        chestShape.quadraticCurveTo(0, 0.78 * sc, -0.62 * sc, 0.56 * sc);
        chestShape.closePath();
        const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
          depth: 0.66 * sc,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.03,
          bevelSegments: 2,
        });
        chestGeo.translate(0, baseOffset, -0.33 * sc);
        const chestBody = new THREE.Mesh(chestGeo, bodyMat);
        cg.add(chestBody);

        const strapOffsets =
          tier === 2 ? [-0.38 * sc, 0.38 * sc] : tier === 3 ? [-0.46 * sc, 0, 0.46 * sc] : [-0.48 * sc, -0.18 * sc, 0.18 * sc, 0.48 * sc];
        const bandGeo = new THREE.BoxGeometry(tier === 4 ? 0.075 : 0.06, 0.6 * sc, 0.72 * sc);
        for (const bx of strapOffsets) {
          const band = new THREE.Mesh(bandGeo, trimMat);
          band.position.set(bx, baseOffset + 0.32 * sc, 0);
          cg.add(band);
        }

        const claspGeo = new THREE.BoxGeometry(0.16 * sc, 0.16 * sc, 0.055);
        if (tier >= 4) {
          for (const cxOff of [-0.3 * sc, 0.3 * sc]) {
            const clasp = new THREE.Mesh(claspGeo, trimMat);
            clasp.position.set(cxOff, baseOffset + 0.54 * sc, 0.37 * sc);
            cg.add(clasp);
          }
          // Crest plate
          const crestGeo = new THREE.CylinderGeometry(0.12 * sc, 0.12 * sc, 0.04, 12);
          crestGeo.rotateX(Math.PI / 2);
          const crest = new THREE.Mesh(crestGeo, materials.brassAccent);
          crest.position.set(0, baseOffset + 0.36 * sc, 0.37 * sc);
          cg.add(crest);
          levelDisposables.push(crestGeo);
        } else {
          const clasp = new THREE.Mesh(claspGeo, trimMat);
          clasp.position.set(0, baseOffset + 0.54 * sc, 0.36 * sc);
          cg.add(clasp);
        }

        // Side carry ring handles on Lv 3 & Lv 4
        if (tier >= 3) {
          const ringGeo = new THREE.TorusGeometry(0.08 * sc, 0.018, 6, 12);
          ringGeo.rotateY(Math.PI / 2);
          for (const side of [-1, 1]) {
            const ring = new THREE.Mesh(ringGeo, materials.brassAccent);
            ring.position.set(side * 0.66 * sc, baseOffset + 0.36 * sc, 0);
            cg.add(ring);
          }
          levelDisposables.push(ringGeo);
        }

        levelDisposables.push(chestGeo, bandGeo, claspGeo);
      }

      roomContent.add(cg);
      obstacles.push({ x: cx, z: cz, radius: tier === 4 ? 1.08 : tier === 3 ? 0.96 : 0.84 });
    };

    // Helper: Hunter's Writing Desk + Drawers + Open Ledger + Quill + Compass + Map + Lantern
    const addDesk = (dx: number, dz: number, rotY: number) => {
      deskPos = new THREE.Vector3(dx, 0, dz);
      const dg = new THREE.Group();
      dg.position.set(dx, 0, dz);
      dg.rotation.y = rotY;

      const deskTopShape = new THREE.Shape();
      deskTopShape.moveTo(-0.8, -0.46);
      deskTopShape.lineTo(0.8, -0.46);
      deskTopShape.lineTo(0.8, 0.46);
      deskTopShape.lineTo(-0.8, 0.46);
      deskTopShape.closePath();
      const deskTopGeo = new THREE.ExtrudeGeometry(deskTopShape, {
        depth: 0.075,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 2,
      });
      deskTopGeo.rotateX(-Math.PI / 2);
      const deskTop = new THREE.Mesh(deskTopGeo, materials.cedarWood);
      deskTop.position.y = 0.78;
      dg.add(deskTop);

      const apronGeo = new THREE.BoxGeometry(1.42, 0.16, 0.78);
      const apron = new THREE.Mesh(apronGeo, materials.pineBark);
      apron.position.set(0, 0.69, 0);
      const drawerFaceGeo = new THREE.BoxGeometry(0.58, 0.11, 0.03);
      const pullGeo = new THREE.TorusGeometry(0.025, 0.008, 6, 10);
      for (const sx of [-0.36, 0.36]) {
        const df = new THREE.Mesh(drawerFaceGeo, materials.cedarWood);
        df.position.set(sx, 0.69, 0.4);
        const pull = new THREE.Mesh(pullGeo, materials.brassAccent);
        pull.position.set(sx, 0.69, 0.422);
        dg.add(df, pull);
      }
      dg.add(apron);

      const legPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.035, 0),
        new THREE.Vector2(0.048, 0.35),
        new THREE.Vector2(0.032, 0.6),
        new THREE.Vector2(0.045, 0.78),
        new THREE.Vector2(0, 0.78),
      ];
      const legGeo = new THREE.LatheGeometry(legPts, 8);
      for (const [lx, lz] of [
        [-0.68, -0.36],
        [0.68, -0.36],
        [-0.68, 0.36],
        [0.68, 0.36],
      ]) {
        const leg = new THREE.Mesh(legGeo, materials.cedarWood);
        leg.position.set(lx, 0, lz);
        dg.add(leg);
      }

      const coverGeo = new THREE.BoxGeometry(0.46, 0.02, 0.34);
      const cover = new THREE.Mesh(coverGeo, materials.leatherMat);
      cover.position.set(-0.26, 0.865, 0.12);
      cover.rotation.y = 0.08;
      const pagesGeo = new THREE.BoxGeometry(0.42, 0.018, 0.3);
      const pages = new THREE.Mesh(pagesGeo, ledgerMat);
      pages.position.set(-0.26, 0.878, 0.12);
      pages.rotation.y = 0.08;
      dg.add(cover, pages);

      const inkGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.065, 10);
      const inkwell = new THREE.Mesh(inkGeo, ceramicMat);
      inkwell.position.set(0.08, 0.885, 0.19);
      const quillShape = new THREE.Shape();
      quillShape.moveTo(0, 0);
      quillShape.quadraticCurveTo(0.03, 0.12, 0.01, 0.26);
      quillShape.quadraticCurveTo(-0.022, 0.12, 0, 0);
      const quillGeo = new THREE.ExtrudeGeometry(quillShape, { depth: 0.008, bevelEnabled: false });
      const quill = new THREE.Mesh(quillGeo, linenMat);
      quill.position.set(0.08, 0.91, 0.19);
      quill.rotation.z = -0.45;
      quill.rotation.x = 0.18;
      dg.add(inkwell, quill);

      const compGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12);
      const comp = new THREE.Mesh(compGeo, materials.brassAccent);
      comp.position.set(0.08, 0.865, -0.05);
      dg.add(comp);

      const scrollGeo = new THREE.PlaneGeometry(0.48, 0.36);
      scrollGeo.rotateX(-Math.PI / 2);
      const scroll = new THREE.Mesh(scrollGeo, mapMat);
      scroll.position.set(-0.3, 0.858, -0.22);
      dg.add(scroll);

      const mugPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.048, 0),
        new THREE.Vector2(0.052, 0.11),
        new THREE.Vector2(0.045, 0.11),
        new THREE.Vector2(0.042, 0.02),
        new THREE.Vector2(0, 0.02),
      ];
      const mugGeo = new THREE.LatheGeometry(mugPts, 12);
      const mug = new THREE.Mesh(mugGeo, ceramicMat);
      mug.position.set(0.42, 0.85, 0.22);
      dg.add(mug);

      const lanPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.09, 0.02),
        new THREE.Vector2(0.07, 0.09),
        new THREE.Vector2(0.065, 0.25),
        new THREE.Vector2(0.1, 0.29),
        new THREE.Vector2(0.03, 0.38),
        new THREE.Vector2(0, 0.4),
      ];
      const lanGeo = new THREE.LatheGeometry(lanPts, 12);
      const lan = new THREE.Mesh(lanGeo, materials.brassAccent);
      lan.position.set(0.48, 0.85, -0.18);
      const lanGlow = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), materials.fireGlow);
      lanGlow.position.set(0.48, 1.02, -0.18);
      dg.add(lan, lanGlow);

      roomContent.add(dg);
      levelDisposables.push(
        deskTopGeo,
        apronGeo,
        drawerFaceGeo,
        pullGeo,
        legGeo,
        coverGeo,
        pagesGeo,
        inkGeo,
        quillGeo,
        compGeo,
        scrollGeo,
        mugGeo,
        lanGeo,
        lanGlow.geometry
      );
      obstacles.push({ x: dx, z: dz, radius: 0.92 });
    };

    // Helper: Level 2+ Ultra-Detailed Reloading Press & Private Optics Tuning Bench
    const addReloadingBench = (bx: number, bz: number, rotY: number) => {
      hasBench = true;
      benchPos.set(bx, 0, bz);
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      bg.rotation.y = rotY;

      const velvetMat = new THREE.MeshStandardMaterial({ color: 0x204233, roughness: 0.92, metalness: 0.0 });
      const powderRedMat = new THREE.MeshStandardMaterial({ color: 0x8f221d, roughness: 0.34, metalness: 0.1 });
      const copperBulletMat = new THREE.MeshStandardMaterial({ color: 0xb86835, roughness: 0.35, metalness: 0.8 });

      // Heavy Timber Workbench Body + Lower Ammunition Shelf
      const topGeo = new THREE.BoxGeometry(1.56, 0.08, 0.72);
      const shelfGeo = new THREE.BoxGeometry(1.42, 0.05, 0.58);
      const legGeo = new THREE.BoxGeometry(0.11, 0.84, 0.11);
      const backrailGeo = new THREE.BoxGeometry(1.54, 0.14, 0.05);

      const top = new THREE.Mesh(topGeo, materials.cedarWood);
      top.position.y = 0.84;
      const shelf = new THREE.Mesh(shelfGeo, darkWalnutMat);
      shelf.position.y = 0.24;
      const rail = new THREE.Mesh(backrailGeo, darkWalnutMat);
      rail.position.set(0, 0.93, -0.33);
      bg.add(top, shelf, rail);
      for (const [lx, lz] of [
        [-0.68, -0.28],
        [0.68, -0.28],
        [-0.68, 0.28],
        [0.68, 0.28],
      ]) {
        const leg = new THREE.Mesh(legGeo, materials.pineBark);
        leg.position.set(lx, 0.42, lz);
        bg.add(leg);
      }

      // Cast-Iron C-Frame Reloading Press + Brass Lever Handle
      const pressBaseGeo = new THREE.BoxGeometry(0.22, 0.04, 0.22);
      const pressPostGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.32, 8);
      const pressTopGeo = new THREE.BoxGeometry(0.14, 0.05, 0.2);
      const ramGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8);
      const leverGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8);
      const knobGeo = new THREE.SphereGeometry(0.032, 8, 8);

      const pBase = new THREE.Mesh(pressBaseGeo, castIronMat);
      pBase.position.set(-0.48, 0.9, 0.2);
      const pPost = new THREE.Mesh(pressPostGeo, castIronMat);
      pPost.position.set(-0.48, 1.06, 0.12);
      const pTop = new THREE.Mesh(pressTopGeo, castIronMat);
      pTop.position.set(-0.48, 1.22, 0.18);
      const ram = new THREE.Mesh(ramGeo, materials.rifleSteel);
      ram.position.set(-0.48, 1.04, 0.24);
      const lever = new THREE.Mesh(leverGeo, materials.brassAccent);
      lever.position.set(-0.36, 1.04, 0.28);
      lever.rotation.z = -0.52;
      lever.rotation.x = 0.25;
      const knob = new THREE.Mesh(knobGeo, mahoganyMat);
      knob.position.set(-0.27, 1.19, 0.32);
      bg.add(pBase, pPost, pTop, ram, lever, knob);

      // Powder Measure Cylinder + Brass Funnel Dish
      const standGeo = new THREE.CylinderGeometry(0.014, 0.018, 0.28, 8);
      const hopperGeo = new THREE.CylinderGeometry(0.075, 0.06, 0.22, 10);
      const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.025, 10);
      const dishGeo = new THREE.ConeGeometry(0.065, 0.05, 10, 1, true);
      dishGeo.rotateX(Math.PI);
      const pStand = new THREE.Mesh(standGeo, castIronMat);
      pStand.position.set(-0.18, 1.02, -0.1);
      const hopper = new THREE.Mesh(hopperGeo, powderRedMat);
      hopper.position.set(-0.18, 1.21, -0.1);
      const pCap = new THREE.Mesh(capGeo, castIronMat);
      pCap.position.set(-0.18, 1.33, -0.1);
      const dish = new THREE.Mesh(dishGeo, materials.brassAccent);
      dish.position.set(-0.18, 0.91, 0.1);
      bg.add(pStand, hopper, pCap, dish);

      // Cartridge Loading Tray with Brass Casings & Copper-Tipped Bullets
      const trayGeo = new THREE.BoxGeometry(0.28, 0.032, 0.18);
      const caseGeo = new THREE.CylinderGeometry(0.011, 0.012, 0.065, 7);
      const tipGeo = new THREE.ConeGeometry(0.01, 0.032, 7);
      const tray = new THREE.Mesh(trayGeo, darkWalnutMat);
      tray.position.set(0.08, 0.896, 0.14);
      bg.add(tray);
      for (let rx = 0; rx < 4; rx++) {
        for (let rz = 0; rz < 2; rz++) {
          const cx = -0.01 + rx * 0.06;
          const cz = 0.1 + rz * 0.08;
          const brassCase = new THREE.Mesh(caseGeo, materials.brassAccent);
          brassCase.position.set(cx, 0.94, cz);
          const bulletTip = new THREE.Mesh(tipGeo, copperBulletMat);
          bulletTip.position.set(cx, 0.985, cz);
          bg.add(brassCase, bulletTip);
        }
      }

      // Velvet-Lined Private Optics Case Holding Spare Scope & Turret Tools
      const caseBoxGeo = new THREE.BoxGeometry(0.48, 0.065, 0.28);
      const feltGeo = new THREE.BoxGeometry(0.44, 0.02, 0.24);
      const scopeTubeGeo = new THREE.CylinderGeometry(0.028, 0.024, 0.34, 12);
      scopeTubeGeo.rotateZ(Math.PI / 2);
      const bellGeo = new THREE.CylinderGeometry(0.042, 0.028, 0.09, 12);
      bellGeo.rotateZ(Math.PI / 2);
      const lensGeo = new THREE.CircleGeometry(0.038, 12);
      lensGeo.rotateY(Math.PI / 2);

      const caseBox = new THREE.Mesh(caseBoxGeo, mahoganyMat);
      caseBox.position.set(0.46, 0.91, 0.06);
      const felt = new THREE.Mesh(feltGeo, velvetMat);
      felt.position.set(0.46, 0.94, 0.06);
      const scTube = new THREE.Mesh(scopeTubeGeo, castIronMat);
      scTube.position.set(0.43, 0.975, 0.06);
      const scBell = new THREE.Mesh(bellGeo, castIronMat);
      scBell.position.set(0.59, 0.975, 0.06);
      const scLens = new THREE.Mesh(lensGeo, materials.scopeGlass);
      scLens.position.set(0.636, 0.975, 0.06);
      bg.add(caseBox, felt, scTube, scBell, scLens);

      // Gooseneck Brass Bench Work Lamp
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.56, 0.88, -0.22),
        new THREE.Vector3(0.58, 1.24, -0.22),
        new THREE.Vector3(0.48, 1.32, -0.06),
      ]);
      const lampArmGeo = new THREE.TubeGeometry(lampCurve, 10, 0.012, 6, false);
      const shadeGeo = new THREE.ConeGeometry(0.095, 0.09, 12, 1, true);
      const bulbGeo = new THREE.SphereGeometry(0.035, 8, 8);
      const lampArm = new THREE.Mesh(lampArmGeo, materials.brassAccent);
      const shade = new THREE.Mesh(shadeGeo, velvetMat);
      shade.position.set(0.48, 1.3, -0.04);
      shade.rotation.x = 0.35;
      const bulb = new THREE.Mesh(bulbGeo, materials.fireGlow);
      bulb.position.set(0.48, 1.26, -0.03);
      bg.add(lampArm, shade, bulb);

      // Ammo Crate Boxes Beneath Bench
      const ammoBoxGeo = new THREE.BoxGeometry(0.38, 0.22, 0.26);
      const ammoBox = new THREE.Mesh(ammoBoxGeo, materials.pineBark);
      ammoBox.position.set(-0.34, 0.37, 0);
      bg.add(ammoBox);

      roomContent.add(bg);
      levelDisposables.push(
        velvetMat,
        powderRedMat,
        copperBulletMat,
        topGeo,
        shelfGeo,
        legGeo,
        backrailGeo,
        pressBaseGeo,
        pressPostGeo,
        pressTopGeo,
        ramGeo,
        leverGeo,
        knobGeo,
        standGeo,
        hopperGeo,
        capGeo,
        dishGeo,
        trayGeo,
        caseGeo,
        tipGeo,
        caseBoxGeo,
        feltGeo,
        scopeTubeGeo,
        bellGeo,
        lensGeo,
        lampArmGeo,
        shadeGeo,
        bulbGeo,
        ammoBoxGeo
      );
      obstacles.push({ x: bx, z: bz, radius: 0.95 });
    };

    // Helper: Level 3+ Ultra-Detailed Wildlife Map & Hotspot Tracker Table
    const addWildlifeTrackerTable = (tx: number, tz: number, rotY: number) => {
      hasTracker = true;
      trackerPos.set(tx, 0, tz);
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      tg.rotation.y = rotY;

      const pinRedMat = new THREE.MeshStandardMaterial({ color: 0xc84b31, roughness: 0.4, metalness: 0.1 });
      const pinGreenMat = new THREE.MeshStandardMaterial({ color: 0x359668, roughness: 0.4, metalness: 0.1 });
      const tableTopGeo = new THREE.BoxGeometry(1.56, 0.08, 1.12);
      const frameLipGeo = new THREE.BoxGeometry(1.62, 0.04, 1.18);
      const legGeo = new THREE.CylinderGeometry(0.048, 0.036, 0.78, 8);
      const lowerShelfGeo = new THREE.BoxGeometry(1.24, 0.04, 0.8);
      const mapSheetGeo = new THREE.PlaneGeometry(1.36, 0.94);
      mapSheetGeo.rotateX(-Math.PI / 2);

      const top = new THREE.Mesh(tableTopGeo, darkWalnutMat);
      top.position.y = 0.8;
      const frameLip = new THREE.Mesh(frameLipGeo, materials.cedarWood);
      frameLip.position.y = 0.76;
      const shelf = new THREE.Mesh(lowerShelfGeo, darkWalnutMat);
      shelf.position.y = 0.24;
      const mapSheet = new THREE.Mesh(mapSheetGeo, mapMat);
      mapSheet.position.y = 0.844;
      tg.add(top, frameLip, shelf, mapSheet);

      for (const [lx, lz] of [
        [-0.64, -0.44],
        [0.64, -0.44],
        [-0.64, 0.44],
        [0.64, 0.44],
      ]) {
        const leg = new THREE.Mesh(legGeo, materials.pineBark);
        leg.position.set(lx, 0.4, lz);
        tg.add(leg);
      }

      // Corner Brass Corner Plates
      const cornerGeo = new THREE.BoxGeometry(0.11, 0.055, 0.11);
      for (const [cx, cz] of [
        [-0.76, -0.54],
        [0.76, -0.54],
        [-0.76, 0.54],
        [0.76, 0.54],
      ]) {
        const cPlate = new THREE.Mesh(cornerGeo, materials.brassAccent);
        cPlate.position.set(cx, 0.83, cz);
        tg.add(cPlate);
      }

      // Miniature Carved Wildlife Hotspot Tokens & Colored Survey Pins on Map
      const pinShaftGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.07, 6);
      const pinHeadGeo = new THREE.SphereGeometry(0.022, 8, 8);
      const tokenGeo = new THREE.BoxGeometry(0.06, 0.045, 0.04);
      const pinCoords: Array<[number, number, THREE.Material]> = [
        [-0.36, -0.25, pinRedMat],
        [0.32, -0.18, pinGreenMat],
        [-0.12, 0.04, materials.brassAccent],
        [0.24, 0.26, pinGreenMat],
        [-0.42, 0.22, pinRedMat],
      ];
      for (const [px, pz, pMat] of pinCoords) {
        const shaft = new THREE.Mesh(pinShaftGeo, materials.rifleSteel);
        shaft.position.set(px, 0.875, pz);
        const head = new THREE.Mesh(pinHeadGeo, pMat);
        head.position.set(px, 0.912, pz);
        tg.add(shaft, head);
      }
      for (const [kx, kz, kr] of [
        [-0.22, -0.22, 0.4],
        [0.14, 0.08, -0.5],
        [-0.26, 0.25, 0.8],
      ]) {
        const tok = new THREE.Mesh(tokenGeo, materials.brassAccent);
        tok.position.set(kx, 0.868, kz);
        tok.rotation.y = kr;
        tg.add(tok);
      }

      // Magnifying Loupe + Brass Divider Calipers + Rolled Chart Tube
      const loupeRingGeo = new THREE.TorusGeometry(0.065, 0.01, 7, 16);
      loupeRingGeo.rotateX(Math.PI / 2);
      const loupeLensGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.008, 16);
      const loupeHandleGeo = new THREE.CylinderGeometry(0.012, 0.015, 0.14, 8);
      loupeHandleGeo.rotateX(Math.PI / 2);
      const loupeRing = new THREE.Mesh(loupeRingGeo, materials.brassAccent);
      loupeRing.position.set(0.45, 0.865, -0.28);
      const loupeLens = new THREE.Mesh(loupeLensGeo, materials.scopeGlass);
      loupeLens.position.set(0.45, 0.865, -0.28);
      const loupeHandle = new THREE.Mesh(loupeHandleGeo, mahoganyMat);
      loupeHandle.position.set(0.52, 0.865, -0.18);
      loupeHandle.rotation.y = -0.55;

      const rollGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.46, 10);
      rollGeo.rotateZ(Math.PI / 2);
      const roll = new THREE.Mesh(rollGeo, linenMat);
      roll.position.set(-0.36, 0.88, 0.39);
      tg.add(loupeRing, loupeLens, loupeHandle, roll);

      roomContent.add(tg);
      levelDisposables.push(
        pinRedMat,
        pinGreenMat,
        tableTopGeo,
        frameLipGeo,
        legGeo,
        lowerShelfGeo,
        mapSheetGeo,
        cornerGeo,
        pinShaftGeo,
        pinHeadGeo,
        tokenGeo,
        loupeRingGeo,
        loupeLensGeo,
        loupeHandleGeo,
        rollGeo
      );
      obstacles.push({ x: tx, z: tz, radius: 1.05 });
    };

    // Helper: Level 4 Carved Mahogany Estate Ledger Stand & Patronage Plaque
    const addEstateLedgerStand = (lx: number, lz: number, rotY: number) => {
      hasLedger = true;
      ledgerPos.set(lx, 0, lz);
      const lg = new THREE.Group();
      lg.position.set(lx, 0, lz);
      lg.rotation.y = rotY;

      const sealMat = new THREE.MeshStandardMaterial({ color: 0x92231e, roughness: 0.45, metalness: 0.05 });
      const plinthGeo = new THREE.BoxGeometry(0.68, 0.08, 0.56);
      const colPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.14, 0.04),
        new THREE.Vector2(0.09, 0.25),
        new THREE.Vector2(0.105, 0.56),
        new THREE.Vector2(0.08, 0.82),
        new THREE.Vector2(0.15, 0.94),
        new THREE.Vector2(0, 0.96),
      ];
      const colGeo = new THREE.LatheGeometry(colPts, 12);
      const deskSlopeGeo = new THREE.BoxGeometry(0.86, 0.055, 0.62);
      const bookCoverGeo = new THREE.BoxGeometry(0.66, 0.025, 0.44);
      const bookPagesGeo = new THREE.BoxGeometry(0.62, 0.024, 0.4);
      const sealGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12);

      const plinth = new THREE.Mesh(plinthGeo, materials.stoneHearth);
      plinth.position.y = 0.04;
      const col = new THREE.Mesh(colGeo, mahoganyMat);
      col.position.y = 0.08;

      const lecternTop = new THREE.Group();
      lecternTop.position.set(0, 1.06, 0);
      lecternTop.rotation.x = 0.28;

      const deskSlope = new THREE.Mesh(deskSlopeGeo, mahoganyMat);
      const bookCover = new THREE.Mesh(bookCoverGeo, darkWalnutMat);
      bookCover.position.set(-0.04, 0.036, 0.01);
      const bookPages = new THREE.Mesh(bookPagesGeo, ledgerMat);
      bookPages.position.set(-0.04, 0.05, 0.01);
      const seal = new THREE.Mesh(sealGeo, sealMat);
      seal.position.set(0.18, 0.064, 0.11);

      const stickGeo = new THREE.CylinderGeometry(0.024, 0.048, 0.22, 10);
      const candleGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.14, 8);
      const candleFlameGeo = new THREE.SphereGeometry(0.026, 8, 8);
      const stick = new THREE.Mesh(stickGeo, materials.brassAccent);
      stick.position.set(0.32, 0.12, -0.18);
      const candle = new THREE.Mesh(candleGeo, linenMat);
      candle.position.set(0.32, 0.27, -0.18);
      const cFlame = new THREE.Mesh(candleFlameGeo, materials.fireGlow);
      cFlame.position.set(0.32, 0.36, -0.18);

      const brassPlaqueGeo = new THREE.BoxGeometry(0.44, 0.14, 0.025);
      const brassPlaque = new THREE.Mesh(brassPlaqueGeo, materials.brassAccent);
      brassPlaque.position.set(0, 0.72, 0.15);

      lecternTop.add(deskSlope, bookCover, bookPages, seal, stick, candle, cFlame);
      lg.add(plinth, col, lecternTop, brassPlaque);

      roomContent.add(lg);
      levelDisposables.push(
        sealMat,
        plinthGeo,
        colGeo,
        deskSlopeGeo,
        bookCoverGeo,
        bookPagesGeo,
        sealGeo,
        stickGeo,
        candleGeo,
        candleFlameGeo,
        brassPlaqueGeo
      );
      obstacles.push({ x: lx, z: lz, radius: 0.78 });
    };

    // Helper: Lodge Dining / Strategy Table with Carved Chairs
    const addDiningGroup = (tx: number, tz: number, isBanquet: boolean) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);

      const topGeo = isBanquet
        ? new THREE.BoxGeometry(1.18, 0.08, 2.05)
        : new THREE.CylinderGeometry(0.76, 0.76, 0.08, 16);
      const top = new THREE.Mesh(topGeo, materials.cedarWood);
      top.position.y = 0.76;
      const pedGeo = isBanquet
        ? new THREE.BoxGeometry(0.18, 0.74, 1.1)
        : new THREE.CylinderGeometry(0.14, 0.24, 0.74, 10);
      const ped = new THREE.Mesh(pedGeo, materials.pineBark);
      ped.position.y = 0.37;

      const mapGeo = new THREE.PlaneGeometry(0.68, 0.56);
      mapGeo.rotateX(-Math.PI / 2);
      const mapPlane = new THREE.Mesh(mapGeo, mapMat);
      mapPlane.position.set(0, 0.805, 0);
      tg.add(top, ped, mapPlane);

      const chairSeatGeo = new THREE.BoxGeometry(0.42, 0.06, 0.42);
      const chairBackGeo = new THREE.BoxGeometry(0.42, 0.48, 0.06);
      const chairLegGeo = new THREE.CylinderGeometry(0.03, 0.025, 0.44, 6);
      const chairPositions: Array<[number, number, number]> = isBanquet
        ? [
            [-0.78, -0.52, Math.PI * 0.5],
            [-0.78, 0.52, Math.PI * 0.5],
            [0.78, 0, -Math.PI * 0.5],
          ]
        : [
            [-0.86, 0, Math.PI * 0.5],
            [0.86, 0, -Math.PI * 0.5],
          ];
      for (const [cx, cz, cr] of chairPositions) {
        const ch = new THREE.Group();
        ch.position.set(cx, 0, cz);
        ch.rotation.y = cr;
        const seat = new THREE.Mesh(chairSeatGeo, materials.cedarWood);
        seat.position.y = 0.44;
        const back = new THREE.Mesh(chairBackGeo, materials.cedarWood);
        back.position.set(0, 0.68, -0.18);
        ch.add(seat, back);
        for (const [lx, lz] of [
          [-0.16, -0.16],
          [0.16, -0.16],
          [-0.16, 0.16],
          [0.16, 0.16],
        ]) {
          const cl = new THREE.Mesh(chairLegGeo, materials.pineBark);
          cl.position.set(lx, 0.22, lz);
          ch.add(cl);
        }
        tg.add(ch);
      }

      roomContent.add(tg);
      levelDisposables.push(topGeo, pedGeo, mapGeo, chairSeatGeo, chairBackGeo, chairLegGeo);
      obstacles.push({ x: tx, z: tz, radius: isBanquet ? 1.25 : 1.05 });
    };

    // Helper: Walnut Rifle Display Rack
    const addGunRack = (rx: number, rz: number, rotY: number, gunCount = 2) => {
      const rg = new THREE.Group();
      rg.position.set(rx, 0, rz);
      rg.rotation.y = rotY;
      const halfSpan = gunCount >= 3 ? 0.56 : 0.42;
      const rackPostCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-halfSpan, 0, 0),
        new THREE.Vector3(-halfSpan, 1.48, 0),
        new THREE.Vector3(halfSpan, 1.48, 0),
        new THREE.Vector3(halfSpan, 0, 0),
      ]);
      const rackGeo = new THREE.TubeGeometry(rackPostCurve, 10, 0.04, 6, false);
      rg.add(new THREE.Mesh(rackGeo, materials.cedarWood));
      levelDisposables.push(rackGeo);

      const offsets = gunCount >= 3 ? [-0.32, 0, 0.32] : [-0.18, 0.18];
      for (const gx of offsets) {
        const stkShape = new THREE.Shape();
        stkShape.moveTo(-0.06, 0);
        stkShape.lineTo(0.06, 0);
        stkShape.lineTo(0.04, 0.65);
        stkShape.lineTo(-0.04, 0.65);
        stkShape.closePath();
        const stkGeo = new THREE.ExtrudeGeometry(stkShape, { depth: 0.045, bevelEnabled: false });
        const stk = new THREE.Mesh(stkGeo, materials.rifleStock);
        stk.position.set(gx, 0.14, -0.02);
        const brlGeo = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([new THREE.Vector3(gx, 0.65, 0), new THREE.Vector3(gx, 1.32, 0)]),
          4,
          0.016,
          7,
          false
        );
        rg.add(stk, new THREE.Mesh(brlGeo, materials.rifleSteel));
        levelDisposables.push(stkGeo, brlGeo);
      }
      roomContent.add(rg);
      obstacles.push({ x: rx, z: rz, radius: 0.72 });
    };

    // Helper: Level 1 Cast-Iron Potbelly Camp Stove with Glowing Embers & Sparks
    const addPotbellyStove = (sx: number, sz: number) => {
      const sg = new THREE.Group();
      sg.position.set(sx, 0, sz);

      const slatePadGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.06, 12);
      const slatePad = new THREE.Mesh(slatePadGeo, materials.stoneHearth);
      slatePad.position.y = 0.03;

      const bellyPts = [
        new THREE.Vector2(0, 0.14),
        new THREE.Vector2(0.28, 0.16),
        new THREE.Vector2(0.36, 0.42),
        new THREE.Vector2(0.31, 0.68),
        new THREE.Vector2(0.24, 0.86),
        new THREE.Vector2(0.29, 0.9),
        new THREE.Vector2(0, 0.92),
      ];
      const bellyGeo = new THREE.LatheGeometry(bellyPts, 14);
      const belly = new THREE.Mesh(bellyGeo, castIronMat);

      const legGeo = new THREE.CylinderGeometry(0.035, 0.025, 0.18, 6);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const l = new THREE.Mesh(legGeo, castIronMat);
        l.position.set(Math.cos(a) * 0.25, 0.11, Math.sin(a) * 0.25);
        sg.add(l);
      }

      const pipeGeo = new THREE.CylinderGeometry(0.075, 0.08, peakH - 1.2, 10);
      const pipe = new THREE.Mesh(pipeGeo, castIronMat);
      pipe.position.set(0, 0.9 + (peakH - 1.2) * 0.5, -0.06);

      // Glowing grate window on front of stove
      const emberGeo = new THREE.SphereGeometry(0.11, 8, 6);
      emberGeo.scale(1.1, 0.45, 0.8);
      const coal = new THREE.Mesh(emberGeo, emberMat);
      coal.position.set(0, 0.34, 0.28);
      emberMeshes.push(coal);

      const flameShape = new THREE.Shape();
      flameShape.moveTo(0, 0);
      flameShape.quadraticCurveTo(0.11, 0.12, 0.05, 0.28);
      flameShape.quadraticCurveTo(0, 0.38, 0, 0.44);
      flameShape.quadraticCurveTo(0, 0.38, -0.05, 0.28);
      flameShape.quadraticCurveTo(-0.11, 0.12, 0, 0);
      const fGeo = new THREE.ExtrudeGeometry(flameShape, { depth: 0.025, bevelEnabled: false });
      for (let f = 0; f < 3; f++) {
        const fm = new THREE.Mesh(fGeo, materials.fireGlow);
        fm.position.set((f - 1) * 0.06, 0.32, 0.31);
        sg.add(fm);
        flameMeshes.push(fm);
      }
      const core = new THREE.Mesh(fGeo, innerFlameMat);
      core.scale.set(0.65, 0.72, 1);
      core.position.set(0, 0.33, 0.32);
      sg.add(core);
      innerFlameMeshes.push(core);

      // Small iron grate bars across stove mouth
      const barGeo = new THREE.BoxGeometry(0.015, 0.24, 0.02);
      for (const bx of [-0.08, 0, 0.08]) {
        const bar = new THREE.Mesh(barGeo, castIronMat);
        bar.position.set(bx, 0.43, 0.35);
        sg.add(bar);
      }

      sg.add(slatePad, belly, pipe, coal);
      roomContent.add(sg);
      levelDisposables.push(slatePadGeo, bellyGeo, legGeo, pipeGeo, emberGeo, fGeo, barGeo);

      hearthLight.position.set(sx, 0.68, sz + 0.52);
      hearthLight.intensity = targetHearthIntensity;
      obstacles.push({ x: sx, z: sz, radius: 0.76 });
    };

    // Helper: Ultra-Detailed Masonry Fieldstone Fireplace (Cobbles + Iron Grate + Embers + Stacked Logs + Multi-Layer Flames + Rising Sparks)
    const addFireplace = (
      fx: number,
      fz: number,
      rotY: number,
      scaleW: number,
      heightTop: number,
      tier: number
    ) => {
      const fg = new THREE.Group();
      fg.position.set(fx, 0, fz);
      fg.rotation.y = rotY;

      // 1. Stone Chimney Breast
      const fpShape = new THREE.Shape();
      fpShape.moveTo(-1.14 * scaleW, 0);
      fpShape.lineTo(1.14 * scaleW, 0);
      fpShape.lineTo(0.94 * scaleW, heightTop);
      fpShape.lineTo(-0.94 * scaleW, heightTop);
      fpShape.closePath();
      const fpGeo = new THREE.ExtrudeGeometry(fpShape, {
        depth: 0.68,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      const fp = new THREE.Mesh(fpGeo, materials.stoneHearth);

      // 2. Sculpted Protruding River Cobbles & Stone Voussoirs across front masonry
      const cobbleGeo = new THREE.DodecahedronGeometry(0.15, 1);
      cobbleGeo.scale(1.25, 0.75, 0.65);
      levelDisposables.push(cobbleGeo);

      const archCount = tier >= 4 ? 11 : 9;
      for (let i = 0; i < archCount; i++) {
        const t = i / (archCount - 1);
        const ang = Math.PI * (0.1 + t * 0.8);
        const stone = new THREE.Mesh(cobbleGeo, materials.stoneHearth);
        stone.position.set(
          Math.cos(ang) * 0.68 * scaleW,
          0.92 + Math.sin(ang) * 0.36,
          0.69
        );
        stone.rotation.z = ang - Math.PI * 0.5;
        fg.add(stone);
      }

      // Flanking stone pier cobbles + upper chimney cobbles
      for (let row = 0; row < 4; row++) {
        const sy = 0.24 + row * 0.24;
        for (const side of [-1, 1]) {
          const pierStone = new THREE.Mesh(cobbleGeo, materials.stoneHearth);
          pierStone.position.set(side * (0.88 + (row % 2) * 0.06) * scaleW, sy, 0.7);
          pierStone.rotation.y = side * 0.15;
          fg.add(pierStone);
        }
      }
      const upperRows = tier >= 4 ? 5 : 3;
      for (let r = 0; r < upperRows; r++) {
        const sy = 2.15 + r * 0.42;
        for (let c = -1; c <= 1; c++) {
          const chStone = new THREE.Mesh(cobbleGeo, materials.stoneHearth);
          chStone.position.set(
            (c * 0.45 + (r % 2 === 0 ? 0.12 : -0.12)) * scaleW,
            sy,
            0.66
          );
          chStone.scale.set(1.15, 0.9, 0.8);
          fg.add(chStone);
        }
      }

      // 3. Raised Beveled Hearthstone Slab + Dark Firebox Opening
      const hearthGeo = new THREE.BoxGeometry(2.6 * scaleW, 0.14, 0.86);
      const hearth = new THREE.Mesh(hearthGeo, materials.stoneHearth);
      hearth.position.set(0, 0.07, 0.92);

      const fireboxGeo = new THREE.ExtrudeGeometry(
        (() => {
          const s = new THREE.Shape();
          s.moveTo(-0.58 * scaleW, 0.14);
          s.lineTo(0.58 * scaleW, 0.14);
          s.lineTo(0.58 * scaleW, 0.98);
          s.quadraticCurveTo(0, 1.28, -0.58 * scaleW, 0.98);
          s.closePath();
          return s;
        })(),
        { depth: 0.26, bevelEnabled: false }
      );
      const firebox = new THREE.Mesh(fireboxGeo, materials.charredLog);
      firebox.position.set(0, 0, 0.51);

      // 4. Wrought-Iron Log Grate & Andiron Spikes inside Firebox
      const ironBarGeo = new THREE.BoxGeometry(0.95 * scaleW, 0.032, 0.035);
      const grateCrossGeo = new THREE.BoxGeometry(0.032, 0.032, 0.36);
      const andironGeo = new THREE.CylinderGeometry(0.024, 0.034, 0.28, 8);
      for (const gz of [0.64, 0.78]) {
        const rail = new THREE.Mesh(ironBarGeo, castIronMat);
        rail.position.set(0, 0.21, gz);
        fg.add(rail);
      }
      for (let g = -2; g <= 2; g++) {
        const rib = new THREE.Mesh(grateCrossGeo, castIronMat);
        rib.position.set(g * 0.19 * scaleW, 0.23, 0.71);
        fg.add(rib);
      }
      for (const side of [-1, 1]) {
        const andiron = new THREE.Mesh(andironGeo, tier >= 4 ? materials.brassAccent : castIronMat);
        andiron.position.set(side * 0.46 * scaleW, 0.26, 0.84);
        fg.add(andiron);
      }

      // 5. Glowing Ember Coal Bed (pulsing luminous coals under the logs)
      const emberGeo = new THREE.DodecahedronGeometry(0.11, 0);
      emberGeo.scale(1.3, 0.45, 1.1);
      levelDisposables.push(emberGeo);
      const emberPositions: Array<[number, number]> = [
        [-0.28, 0.68],
        [-0.12, 0.76],
        [0.02, 0.69],
        [0.16, 0.77],
        [0.3, 0.7],
        [-0.2, 0.82],
        [0.08, 0.83],
      ];
      for (const [ex, ez] of emberPositions) {
        const em = new THREE.Mesh(emberGeo, emberMat);
        em.position.set(ex * scaleW, 0.19, ez);
        fg.add(em);
        emberMeshes.push(em);
      }

      // 6. Crossed Charred Firewood Logs (Lofted CatmullRom curves just like outdoor campfire!)
      const logCurves: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [
        [
          new THREE.Vector3(-0.46 * scaleW, 0.24, 0.62),
          new THREE.Vector3(0, 0.3, 0.72),
          new THREE.Vector3(0.46 * scaleW, 0.24, 0.65),
        ],
        [
          new THREE.Vector3(-0.42 * scaleW, 0.26, 0.84),
          new THREE.Vector3(0.02, 0.35, 0.76),
          new THREE.Vector3(0.44 * scaleW, 0.27, 0.82),
        ],
        [
          new THREE.Vector3(-0.34 * scaleW, 0.25, 0.86),
          new THREE.Vector3(-0.04, 0.44, 0.73),
          new THREE.Vector3(0.24 * scaleW, 0.56, 0.63),
        ],
        [
          new THREE.Vector3(0.34 * scaleW, 0.25, 0.86),
          new THREE.Vector3(0.05, 0.46, 0.73),
          new THREE.Vector3(-0.24 * scaleW, 0.58, 0.64),
        ],
        [
          new THREE.Vector3(-0.18 * scaleW, 0.36, 0.79),
          new THREE.Vector3(0, 0.52, 0.71),
          new THREE.Vector3(0.18 * scaleW, 0.38, 0.75),
        ],
      ];
      for (const pts of logCurves) {
        const lg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.068, 7, false);
        const lm = new THREE.Mesh(lg, materials.charredLog);
        fg.add(lm);
        levelDisposables.push(lg);
      }

      // 7. Layered Animated Outer Amber Flames + Inner Gold Core Flames
      const flameShape = new THREE.Shape();
      flameShape.moveTo(0, 0);
      flameShape.quadraticCurveTo(0.22, 0.22, 0.1, 0.54);
      flameShape.quadraticCurveTo(0.02, 0.78, 0, 0.92);
      flameShape.quadraticCurveTo(-0.02, 0.78, -0.1, 0.54);
      flameShape.quadraticCurveTo(-0.22, 0.22, 0, 0);
      const fGeo = new THREE.ExtrudeGeometry(flameShape, { depth: 0.035, bevelEnabled: false });

      const flameCount = tier >= 4 ? 7 : 6;
      for (let f = 0; f < flameCount; f++) {
        const frac = f / (flameCount - 1) - 0.5;
        const fm = new THREE.Mesh(fGeo, materials.fireGlow);
        fm.position.set(frac * 0.66 * scaleW, 0.26, 0.72 + (f % 2 === 0 ? 0.06 : -0.04));
        fm.rotation.y = (f - 2.5) * 0.34;
        fg.add(fm);
        flameMeshes.push(fm);
      }

      for (let c = 0; c < 4; c++) {
        const frac = c / 3 - 0.5;
        const core = new THREE.Mesh(fGeo, innerFlameMat);
        core.scale.set(0.58, 0.68, 0.9);
        core.position.set(frac * 0.42 * scaleW, 0.27, 0.75);
        core.rotation.y = c * 0.55;
        fg.add(core);
        innerFlameMeshes.push(core);
      }

      // 8. Rising Hearth Sparks inside Firebox & Chimney Throat
      const sparkCenterLocal = new THREE.Vector3(0, 0, 0.74);
      const sparkCenterWorld = sparkCenterLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(fg.position);
      hearthSparkBasePos.copy(sparkCenterWorld);
      hearthSparkMinY = 0.28;
      hearthSparkMaxY = 1.38;
      hearthSparkSpread = 0.52 * scaleW;
      hearthSparkCount = tier >= 4 ? 40 : 28;

      const sPos = new Float32Array(hearthSparkCount * 3);
      for (let i = 0; i < hearthSparkCount; i++) {
        sPos[i * 3] = hearthSparkBasePos.x + (Math.random() - 0.5) * hearthSparkSpread;
        sPos[i * 3 + 1] = hearthSparkMinY + Math.random() * (hearthSparkMaxY - hearthSparkMinY);
        sPos[i * 3 + 2] = hearthSparkBasePos.z + (Math.random() - 0.5) * 0.22;
      }
      const spGeo = new THREE.BufferGeometry();
      spGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      const spMat = new THREE.PointsMaterial({ color: 0xffc154, size: 0.07, transparent: true, opacity: 0.9 });
      const spPoints = new THREE.Points(spGeo, spMat);
      roomContent.add(spPoints);
      hearthSparksGeo = spGeo;
      levelDisposables.push(spGeo, spMat);

      // 9. Hearth Side Tools (Poker & Shovel Stand) + Tier-Specific Kettle / Brass Screen / Mantel Decor
      const toolBaseGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.04, 8);
      const toolStandGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.72, 6);
      const toolBase = new THREE.Mesh(toolBaseGeo, castIronMat);
      toolBase.position.set(1.06 * scaleW, 0.16, 0.96);
      const toolStand = new THREE.Mesh(toolStandGeo, castIronMat);
      toolStand.position.set(1.06 * scaleW, 0.52, 0.96);
      fg.add(toolBase, toolStand);
      levelDisposables.push(toolBaseGeo, toolStandGeo);

      // Carved Timber Mantel Shelf + Tier Props
      const mantelShape = new THREE.Shape();
      mantelShape.moveTo(-1.24 * scaleW, -0.17);
      mantelShape.lineTo(1.24 * scaleW, -0.17);
      mantelShape.lineTo(1.24 * scaleW, 0.17);
      mantelShape.lineTo(-1.24 * scaleW, 0.17);
      mantelShape.closePath();
      const mantelGeo = new THREE.ExtrudeGeometry(mantelShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.018,
        bevelSegments: 2,
      });
      mantelGeo.rotateX(-Math.PI / 2);
      const mantel = new THREE.Mesh(mantelGeo, tier >= 3 ? darkWalnutMat : materials.cedarWood);
      mantel.position.set(0, 1.92, 0.72);
      fg.add(mantel);

      if (tier === 2) {
        // Hanging iron kettle inside Level 2 cabin hearth
        const kettleGeo = new THREE.SphereGeometry(0.14, 10, 8);
        kettleGeo.scale(1.1, 0.82, 1.1);
        const kettle = new THREE.Mesh(kettleGeo, castIronMat);
        kettle.position.set(-0.32 * scaleW, 0.68, 0.74);
        fg.add(kettle);
        levelDisposables.push(kettleGeo);
      } else {
        // Mantel brass candlesticks on Level 3 & 4
        const stickGeo = new THREE.CylinderGeometry(0.025, 0.055, 0.22, 8);
        const waxGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.12, 6);
        const glowGeo = new THREE.SphereGeometry(0.032, 6, 6);
        for (const sx of [-0.88 * scaleW, 0.88 * scaleW]) {
          const st = new THREE.Mesh(stickGeo, materials.brassAccent);
          st.position.set(sx, 2.04, 0.76);
          const wx = new THREE.Mesh(waxGeo, linenMat);
          wx.position.set(sx, 2.2, 0.76);
          const gl = new THREE.Mesh(glowGeo, materials.fireGlow);
          gl.position.set(sx, 2.28, 0.76);
          fg.add(st, wx, gl);
        }
        levelDisposables.push(stickGeo, waxGeo, glowGeo);

        if (tier >= 4) {
          // Brass fire-screen rail frame pillars flanking the Great Hall fire
          const fenderGeo = new THREE.BoxGeometry(1.48 * scaleW, 0.04, 0.04);
          const fender = new THREE.Mesh(fenderGeo, materials.brassAccent);
          fender.position.set(0, 0.2, 1.18);
          fg.add(fender);
          levelDisposables.push(fenderGeo);
        }
      }

      fg.add(fp, hearth, firebox);
      roomContent.add(fg);
      levelDisposables.push(fpGeo, hearthGeo, fireboxGeo, ironBarGeo, grateCrossGeo, andironGeo, fGeo, mantelGeo);

      const lightFwd = new THREE.Vector3(0, 0.82, 1.15).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      hearthLight.position.set(fx + lightFwd.x, lightFwd.y, fz + lightFwd.z);
      hearthLight.intensity = targetHearthIntensity;
      obstacles.push({ x: fx + Math.sin(rotY) * 0.45, z: fz + Math.cos(rotY) * 0.45, radius: 1.28 * scaleW });
    };

    // 2. Architectural Shell & Floorplan per Level
    if (level === 1) {
      // LEVEL 1 SHELL: Arched Outfitter Canvas Tent (Timberline) or Arctic Expedition Dome (Yukon)
      const shellWallMat = isYukon ? yukonDomeInnerMat : materials.canvasTent;
      const shellTrimMat = isYukon ? materials.frostTimber : materials.canvasTrim;
      const ribMat = isYukon ? materials.galvanizedZinc : materials.cedarWood;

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
      roomContent.add(new THREE.Mesh(tentGeo, shellWallMat));
      levelDisposables.push(tentGeo);

      const gableShape = new THREE.Shape();
      gableShape.moveTo(-hw, 0);
      gableShape.lineTo(-hw * 0.96, wallH);
      gableShape.quadraticCurveTo(-hw * 0.44, peakH * 0.8, 0, peakH);
      gableShape.quadraticCurveTo(hw * 0.44, peakH * 0.8, hw * 0.96, wallH);
      gableShape.lineTo(hw, 0);
      gableShape.closePath();
      const gableGeo = new THREE.ShapeGeometry(gableShape);
      const backWall = new THREE.Mesh(gableGeo, shellTrimMat);
      backWall.position.set(0, 0, -hd + 0.04);
      const frontWall = new THREE.Mesh(gableGeo, shellWallMat);
      frontWall.position.set(0, 0, hd - 0.04);
      roomContent.add(backWall, frontWall);
      levelDisposables.push(gableGeo);

      [-1, 1].forEach((side) => {
        const fShape = new THREE.Shape();
        fShape.moveTo(side * 0.01, 0);
        fShape.lineTo(side * 0.9, 0);
        fShape.lineTo(side * 0.72, 2.35);
        fShape.lineTo(side * 0.01, 2.35);
        fShape.closePath();
        const fg = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
        const fm = new THREE.Mesh(fg, shellTrimMat);
        fm.position.set(0, 0, hd - 0.09);
        roomContent.add(fm);
        levelDisposables.push(fg);
      });

      addBeam(new THREE.Vector3(0, peakH - 0.08, -hd), new THREE.Vector3(0, peakH - 0.08, hd), 0.07, ribMat);
      for (const rz of [-hd * 0.65, 0, hd * 0.65]) {
        const rib = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-hw * 0.94, 0, rz),
          new THREE.Vector3(-hw * 0.92, wallH, rz),
          new THREE.Vector3(0, peakH - 0.08, rz),
          new THREE.Vector3(hw * 0.92, wallH, rz),
          new THREE.Vector3(hw * 0.94, 0, rz),
        ]);
        const rg = new THREE.TubeGeometry(rib, 10, 0.055, 6, false);
        roomContent.add(new THREE.Mesh(rg, ribMat));
        levelDisposables.push(rg);
      }

      // Level 1 Woven Camp Runner Carpet + Cast-Iron Potbelly Ember Stove
      const rugGeo = new THREE.PlaneGeometry(2.6, 3.6);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, 0.35);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      if (isYukon) {
        // Yukon Lv 1 Arctic Expedition Dome extras: basalt frost floor curb, frosted back porthole & expedition gear shelf
        const curbFBGeo = new THREE.BoxGeometry(width - 0.1, 0.24, 0.22);
        const curbLRGeo = new THREE.BoxGeometry(0.22, 0.24, depth - 0.1);
        const bc = new THREE.Mesh(curbFBGeo, materials.stoneHearth);
        bc.position.set(0, 0.12, -hd + 0.12);
        const lc = new THREE.Mesh(curbLRGeo, materials.stoneHearth);
        lc.position.set(-hw + 0.12, 0.12, 0);
        const rc = new THREE.Mesh(curbLRGeo, materials.stoneHearth);
        rc.position.set(hw - 0.12, 0.12, 0);
        const portFrameGeo = new THREE.TorusGeometry(0.42, 0.055, 8, 18);
        const portGlassGeo = new THREE.CircleGeometry(0.4, 18);
        const portFrame = new THREE.Mesh(portFrameGeo, materials.galvanizedZinc);
        portFrame.position.set(0, 2.25, -hd + 0.1);
        const portGlass = new THREE.Mesh(portGlassGeo, windowDayMat);
        portGlass.position.set(0, 2.25, -hd + 0.09);
        const shelfGeo = new THREE.BoxGeometry(0.32, 0.06, 1.35);
        const shelf = new THREE.Mesh(shelfGeo, materials.frostTimber);
        shelf.position.set(hw - 0.28, 1.38, 0.05);
        const canisterGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10);
        const can1 = new THREE.Mesh(canisterGeo, materials.brassAccent);
        can1.position.set(hw - 0.28, 1.55, -0.25);
        const can2 = new THREE.Mesh(canisterGeo, ceramicMat);
        can2.position.set(hw - 0.28, 1.55, 0.25);
        roomContent.add(bc, lc, rc, portFrame, portGlass, shelf, can1, can2);
        windowMeshes.push(portGlass);
        levelDisposables.push(curbFBGeo, curbLRGeo, portFrameGeo, portGlassGeo, shelfGeo, canisterGeo);
      }

      addPotbellyStove(-hw * 0.56, hd * 0.42);
      addDesk(hw * 0.56, hd * 0.16, -Math.PI * 0.5);
      addGunRack(-hw * 0.62, -hd * 0.02, Math.PI * 0.48, 2);

      addBed(-hw * 0.56, -hd * 0.42, 0, 1);
      addChest(hw * 0.56, -hd * 0.38, -0.35, 1);
      lanternLight.position.set(0, peakH - 0.45, 0.2);
    } else if (isYukon) {
      // YUKON LEVELS 2..4 ARCHITECTURAL INTERIORS (completely bespoke per tier)
      if (level === 2) {
        // YUKON LV 2: True Steep Nordic A-Frame Interior (basalt knee walls + steep 55° sloped plank shell + loft beam)
        const kneeH = 1.25;
        const basaltWallGeo = new THREE.BoxGeometry(0.28, kneeH, depth);
        const lWall = new THREE.Mesh(basaltWallGeo, materials.stoneHearth);
        lWall.position.set(-hw + 0.12, kneeH * 0.5, 0);
        const rWall = new THREE.Mesh(basaltWallGeo, materials.stoneHearth);
        rWall.position.set(hw - 0.12, kneeH * 0.5, 0);
        const capGeo = new THREE.BoxGeometry(0.32, 0.1, depth);
        const lCap = new THREE.Mesh(capGeo, materials.frostTimber);
        lCap.position.set(-hw + 0.12, kneeH + 0.04, 0);
        const rCap = new THREE.Mesh(capGeo, materials.frostTimber);
        rCap.position.set(hw - 0.12, kneeH + 0.04, 0);
        roomContent.add(lWall, rWall, lCap, rCap);
        levelDisposables.push(basaltWallGeo, capGeo);

        // Full A-Frame Sloped Ceiling/Wall Shell climbing from kneeH to peakH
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
        levelDisposables.push(aFrameGeo);

        // Full Vertical Triangular Front & Back Gable Walls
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
        levelDisposables.push(triGeo);

        // Exposed Heavy A-Frame Rafter Trusses + Collar Beams + Ridge Beam
        addBeam(new THREE.Vector3(0, peakH - 0.1, -hd), new THREE.Vector3(0, peakH - 0.1, hd), 0.14, materials.frostTimber);
        for (const tz of [-1.8, 0.2, 2.2]) {
          addBeam(new THREE.Vector3(-hw + 0.08, kneeH, tz), new THREE.Vector3(0, peakH - 0.1, tz), 0.12, materials.frostTimber);
          addBeam(new THREE.Vector3(hw - 0.08, kneeH, tz), new THREE.Vector3(0, peakH - 0.1, tz), 0.12, materials.frostTimber);
          addBeam(new THREE.Vector3(-hw * 0.48, 3.38, tz), new THREE.Vector3(hw * 0.48, 3.38, tz), 0.095, materials.frostTimber);
        }

        // Upper A-Frame Sleeping Loft Shelf & Timber Ladder in Front-Right Corner
        const loftDeckGeo = new THREE.BoxGeometry(3.4, 0.14, 1.85);
        const loftDeck = new THREE.Mesh(loftDeckGeo, materials.frostTimber);
        loftDeck.position.set(1.55, 3.38, hd - 1.05);
        const loftRailGeo = new THREE.BoxGeometry(3.4, 0.08, 0.08);
        const loftRail = new THREE.Mesh(loftRailGeo, materials.arcticSlateFur);
        loftRail.position.set(1.55, 3.92, hd - 1.92);
        roomContent.add(loftDeck, loftRail);
        levelDisposables.push(loftDeckGeo, loftRailGeo);
        addBeam(new THREE.Vector3(3.15, 0, hd - 2.02), new THREE.Vector3(3.15, 3.45, hd - 2.02), 0.05, materials.frostTimber);
        addBeam(new THREE.Vector3(3.65, 0, hd - 2.02), new THREE.Vector3(3.65, 3.45, hd - 2.02), 0.05, materials.frostTimber);
        for (let ry = 0.5; ry <= 3.1; ry += 0.52) {
          addBeam(new THREE.Vector3(3.15, ry, hd - 2.02), new THREE.Vector3(3.65, ry, hd - 2.02), 0.032, materials.birchBark);
        }

        // High Triangular Frosted A-Frame Gable Window
        const gableWinGeo = new THREE.PlaneGeometry(1.75, 1.35);
        const gableWin = new THREE.Mesh(gableWinGeo, windowDayMat);
        gableWin.position.set(0, 3.92, hd - 0.08);
        gableWin.rotation.y = Math.PI;
        roomContent.add(gableWin);
        windowMeshes.push(gableWin);
        levelDisposables.push(gableWinGeo);

        // Freestanding Scandinavian Soapstone & Cast-Iron Hearth Stove + Tall Ridge Stovepipe
        const sx = -hw + 1.45;
        const sz = -hd + 1.35;
        const padGeo = new THREE.CylinderGeometry(0.95, 1.02, 0.1, 8);
        const stoveBodyGeo = new THREE.BoxGeometry(0.86, 1.12, 0.78);
        const stovePipeGeo = new THREE.CylinderGeometry(0.11, 0.12, 3.85, 10);
        const fireboxGeo = new THREE.BoxGeometry(0.54, 0.42, 0.08);
        const pad = new THREE.Mesh(padGeo, materials.stoneHearth);
        pad.position.set(sx, 0.05, sz);
        const stoveBody = new THREE.Mesh(stoveBodyGeo, castIronMat);
        stoveBody.position.set(sx, 0.66, sz);
        stoveBody.rotation.y = 0.72;
        const pipe = new THREE.Mesh(stovePipeGeo, castIronMat);
        pipe.position.set(sx, 3.12, sz);
        const fBox = new THREE.Mesh(fireboxGeo, materials.fireGlow);
        fBox.position.set(sx + 0.26, 0.56, sz + 0.28);
        fBox.rotation.y = 0.72;
        roomContent.add(pad, stoveBody, pipe, fBox);
        levelDisposables.push(padGeo, stoveBodyGeo, stovePipeGeo, fireboxGeo);

        const fShape = new THREE.Shape();
        fShape.moveTo(0, 0);
        fShape.quadraticCurveTo(0.14, 0.18, 0.05, 0.45);
        fShape.quadraticCurveTo(0, 0.62, -0.05, 0.45);
        fShape.quadraticCurveTo(-0.14, 0.18, 0, 0);
        const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
        levelDisposables.push(fGeo);
        for (let i = 0; i < 3; i++) {
          const fm = new THREE.Mesh(fGeo, materials.fireGlow);
          fm.position.set(sx + 0.28 + (i - 1) * 0.08, 0.42, sz + 0.31 - (i - 1) * 0.08);
          fm.rotation.y = 0.72;
          roomContent.add(fm);
          flameMeshes.push(fm);
        }
        hearthLight.position.set(sx + 0.85, 0.88, sz + 0.85);
        hearthLight.intensity = targetHearthIntensity;
        obstacles.push({ x: sx, z: sz, radius: 1.02 });
      } else {
        // YUKON LV 3 & LV 4: Basalt Masonry Lower Walls + Frost-Timber / Slate Upper Walls + Skylight Monitor / Cupola
        const lowerH = level === 4 ? 1.85 : 0.85;
        const lowerFBGeo = new THREE.BoxGeometry(width - 0.1, lowerH, 0.28);
        const lowerLRGeo = new THREE.BoxGeometry(0.28, lowerH, depth - 0.1);
        const lb = new THREE.Mesh(lowerFBGeo, materials.stoneHearth);
        lb.position.set(0, lowerH * 0.5, -hd + 0.14);
        const lf = new THREE.Mesh(lowerFBGeo, materials.stoneHearth);
        lf.position.set(0, lowerH * 0.5, hd - 0.14);
        const ll = new THREE.Mesh(lowerLRGeo, materials.stoneHearth);
        ll.position.set(-hw + 0.14, lowerH * 0.5, 0);
        const lr = new THREE.Mesh(lowerLRGeo, materials.stoneHearth);
        lr.position.set(hw - 0.14, lowerH * 0.5, 0);
        roomContent.add(lb, lf, ll, lr);
        levelDisposables.push(lowerFBGeo, lowerLRGeo);

        const upperMatA = level === 4 ? darkWalnutMat : materials.frostTimber;
        const upperMatB = materials.arcticSlateFur;
        const upperCourses = Math.max(2, Math.floor((wallH - lowerH) / 0.36));
        for (let c = 0; c < upperCourses; c++) {
          const y = lowerH + 0.18 + c * 0.36;
          if (y >= wallH) break;
          for (const [p0, p1] of [
            [new THREE.Vector3(-hw, y, -hd), new THREE.Vector3(hw, y, -hd)],
            [new THREE.Vector3(-hw, y, -hd), new THREE.Vector3(-hw, y, hd)],
            [new THREE.Vector3(hw, y, -hd), new THREE.Vector3(hw, y, hd)],
            [new THREE.Vector3(-hw, y, hd), new THREE.Vector3(hw, y, hd)],
          ] as Array<[THREE.Vector3, THREE.Vector3]>) {
            addBeam(p0, p1, 0.17, c % 2 === 0 ? upperMatA : upperMatB);
          }
        }

        // Pitched Roof + Skylight Well / Cupola Opening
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
        roomContent.add(new THREE.Mesh(roofGeo, darkWalnutMat));
        levelDisposables.push(roofGeo);

        const gableFillShape = new THREE.Shape();
        gableFillShape.moveTo(-hw, wallH - 0.08);
        gableFillShape.lineTo(0, peakH);
        gableFillShape.lineTo(hw, wallH - 0.08);
        gableFillShape.closePath();
        const gableFillGeo = new THREE.ShapeGeometry(gableFillShape);
        const backGable = new THREE.Mesh(gableFillGeo, upperMatA);
        backGable.position.set(0, 0, -hd + 0.04);
        const frontGable = new THREE.Mesh(gableFillGeo, upperMatA);
        frontGable.position.set(0, 0, hd - 0.04);
        roomContent.add(backGable, frontGable);
        levelDisposables.push(gableFillGeo);

        if (level === 3) {
          // Clerestory Monitor Skylight Light-Well + Mounted Crossed Skis & Birch Snowshoes
          const wellGeo = new THREE.BoxGeometry(3.2, 0.35, 3.6);
          const wellGlass = new THREE.Mesh(wellGeo, windowDayMat);
          wellGlass.position.set(0, peakH - 0.38, 0.4);
          roomContent.add(wellGlass);
          windowMeshes.push(wellGlass);
          levelDisposables.push(wellGeo);

          for (const tz of [-3.2, 0.4, 3.4]) {
            addBeam(new THREE.Vector3(-hw, wallH - 0.1, tz), new THREE.Vector3(hw, wallH - 0.1, tz), 0.14, materials.frostTimber);
            addBeam(new THREE.Vector3(0, wallH - 0.1, tz), new THREE.Vector3(0, peakH - 0.3, tz), 0.11, materials.birchBark);
          }

          // Crossed birch skis mounted on left wall
          const skiGeo = new THREE.BoxGeometry(0.05, 1.85, 0.11);
          for (const ang of [-0.42, 0.42]) {
            const ski = new THREE.Mesh(skiGeo, materials.birchBark);
            ski.position.set(-hw + 0.28, 2.25, -0.35);
            ski.rotation.x = ang;
            roomContent.add(ski);
          }
          levelDisposables.push(skiGeo);
        } else {
          // Lv 4: Bright Octagonal Frosted Cupola Skylight Ring + Radial Hammer-Beam Struts
          const cupRingGeo = new THREE.CylinderGeometry(1.55, 1.72, 0.55, 8, 1, true);
          const cupGlassGeo = new THREE.CircleGeometry(1.55, 8);
          cupGlassGeo.rotateX(Math.PI * 0.5);
          const cupRing = new THREE.Mesh(cupRingGeo, materials.frostTimber);
          cupRing.position.set(0, peakH - 0.55, 0);
          const cupGlass = new THREE.Mesh(cupGlassGeo, windowDayMat);
          cupGlass.position.set(0, peakH - 0.42, 0);
          roomContent.add(cupRing, cupGlass);
          windowMeshes.push(cupGlass);
          levelDisposables.push(cupRingGeo, cupGlassGeo);

          for (const tz of [-3.4, 0, 3.4]) {
            addBeam(new THREE.Vector3(-hw, wallH - 0.1, tz), new THREE.Vector3(hw, wallH - 0.1, tz), 0.15, materials.frostTimber);
            addBeam(new THREE.Vector3(-hw + 0.2, wallH - 0.9, tz), new THREE.Vector3(-hw + 1.4, wallH - 0.1, tz), 0.1, materials.frostTimber);
            addBeam(new THREE.Vector3(hw - 0.2, wallH - 0.9, tz), new THREE.Vector3(hw - 1.4, wallH - 0.1, tz), 0.1, materials.frostTimber);
          }
        }

        const winZs = [-1.9, 1.9];
        for (const wz of winZs) {
          [-hw + 0.22, hw - 0.22].forEach((wx, idx) => {
            const winGeo = new THREE.PlaneGeometry(1.5, 1.15);
            winGeo.rotateY(idx === 0 ? Math.PI / 2 : -Math.PI / 2);
            const win = new THREE.Mesh(winGeo, windowDayMat);
            win.position.set(wx, level === 4 ? 2.45 : 1.95, wz);
            roomContent.add(win);
            windowMeshes.push(win);
            levelDisposables.push(winGeo);
          });
        }
      }

      // Yukon Exit Door
      const doorW = level >= 3 ? 2.1 : 1.8;
      const doorShape = new THREE.Shape();
      doorShape.moveTo(-doorW * 0.5, 0);
      doorShape.lineTo(doorW * 0.5, 0);
      doorShape.lineTo(doorW * 0.5, level >= 3 ? 2.6 : 2.35);
      doorShape.lineTo(-doorW * 0.5, level >= 3 ? 2.6 : 2.35);
      doorShape.closePath();
      const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      const doorMesh = new THREE.Mesh(doorGeo, level >= 3 ? darkWalnutMat : materials.frostTimber);
      doorMesh.position.set(0, 0, hd - 0.22);
      const handleGeo = new THREE.TorusGeometry(0.075, 0.02, 8, 12);
      const handle = new THREE.Mesh(handleGeo, materials.brassAccent);
      handle.position.set(doorW * 0.36, 1.2, hd - 0.25);
      roomContent.add(doorMesh, handle);
      levelDisposables.push(doorGeo, handleGeo);

      if (level === 2) {
        const rugGeo = new THREE.CircleGeometry(1.92, 28);
        rugGeo.rotateX(-Math.PI / 2);
        const rug = new THREE.Mesh(rugGeo, rugMat);
        rug.position.set(-0.35, 0.02, -0.25);
        roomContent.add(rug);
        levelDisposables.push(rugGeo);

        addDesk(-hw + 1.15, hd * 0.32, Math.PI * 0.5);
        addReloadingBench(-hw + 1.05, -0.35, Math.PI * 0.5);
        addGunRack(hw - 1.05, hd * 0.48, -Math.PI * 0.42, 2);

        addBed(hw - 1.4, -0.65, -Math.PI * 0.5, 2);
        addChest(1.35, -hd + 1.05, -0.15, 2);
        lanternLight.position.set(-1.5, 2.25, 0.8);
      } else if (level === 3) {
        addFireplace(0, -hd + 0.22, 0, 1.14, wallH + 0.8, 3);
        addChandelier(0, wallH - 0.65, 0.35, 1.0, false);

        for (const px of [-2.15, 2.15]) {
          addBeam(new THREE.Vector3(px, 0, -0.45), new THREE.Vector3(px, wallH - 0.1, -0.45), 0.16, darkWalnutMat);
          addBeam(
            new THREE.Vector3(px, wallH - 0.95, -0.45),
            new THREE.Vector3(px * 0.52, wallH - 0.1, -0.45),
            0.09,
            materials.frostTimber
          );
          obstacles.push({ x: px, z: -0.45, radius: 0.38 });
        }

        const foyerTex = makeAccentRugTexture('foyer', true);
        const foyerMat = new THREE.MeshStandardMaterial({ map: foyerTex, roughness: 0.92, metalness: 0.0 });
        const galleryRugGeo = new THREE.PlaneGeometry(5.8, 4.3);
        galleryRugGeo.rotateX(-Math.PI / 2);
        const galleryRug = new THREE.Mesh(galleryRugGeo, rugMat);
        galleryRug.position.set(0, 0.02, -1.75);
        const foyerRugGeo = new THREE.PlaneGeometry(3.4, 2.8);
        foyerRugGeo.rotateX(-Math.PI / 2);
        const foyerRug = new THREE.Mesh(foyerRugGeo, foyerMat);
        foyerRug.position.set(0, 0.022, 2.25);
        roomContent.add(galleryRug, foyerRug);
        levelDisposables.push(foyerTex, foyerMat, galleryRugGeo, foyerRugGeo);

        addDiningGroup(-hw + 1.95, hd * 0.32, false);
        addDesk(hw - 1.25, hd * 0.12, -Math.PI * 0.5);
        addReloadingBench(hw - 1.15, -1.35, -Math.PI * 0.5);
        addWildlifeTrackerTable(0, 1.35, 0);
        addGunRack(hw - 1.15, hd * 0.58, -Math.PI * 0.38, 3);

        addBed(-hw + 1.55, -hd + 2.35, Math.PI * 0.5, 3);
        addChest(hw - 1.35, -hd + 1.45, -0.45, 3);
        lanternLight.position.set(0, wallH - 0.35, 0.4);
      } else {
        addFireplace(0, -hd + 0.26, 0, 1.4, wallH + 1.1, 4);
        addChandelier(0, wallH - 0.55, -1.65, 1.25, false);
        addChandelier(0, wallH - 0.55, 1.85, 1.15, false);

        const suiteTex = makeAccentRugTexture('suite', true);
        const suiteMat = new THREE.MeshStandardMaterial({ map: suiteTex, roughness: 0.9, metalness: 0.0 });
        const peltTex = makeAccentRugTexture('pelt', true);
        const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });

        const runnerGeo = new THREE.PlaneGeometry(3.2, depth - 2.6);
        runnerGeo.rotateX(-Math.PI / 2);
        const runner = new THREE.Mesh(runnerGeo, rugMat);
        runner.position.set(0, 0.02, 0.35);

        const suiteRugGeo = new THREE.PlaneGeometry(3.5, 4.2);
        suiteRugGeo.rotateX(-Math.PI / 2);
        const suiteRug = new THREE.Mesh(suiteRugGeo, suiteMat);
        suiteRug.position.set(-hw + 2.15, 0.022, -1.6);

        const loungeRug = new THREE.Mesh(suiteRugGeo, rugMat);
        loungeRug.position.set(hw - 2.15, 0.022, 1.1);

        const peltShape = new THREE.Shape();
        peltShape.moveTo(0, -1.05);
        peltShape.quadraticCurveTo(0.95, -0.88, 1.15, -0.2);
        peltShape.quadraticCurveTo(1.25, 0.45, 0.85, 0.98);
        peltShape.quadraticCurveTo(0.25, 1.18, 0, 1.05);
        peltShape.quadraticCurveTo(-0.25, 1.18, -0.85, 0.98);
        peltShape.quadraticCurveTo(-1.25, 0.45, -1.15, -0.2);
        peltShape.quadraticCurveTo(-0.95, -0.88, 0, -1.05);
        const peltGeo = new THREE.ShapeGeometry(peltShape);
        peltGeo.rotateX(-Math.PI / 2);
        const peltRug = new THREE.Mesh(peltGeo, peltMat);
        peltRug.position.set(0, 0.028, -hd + 2.35);

        roomContent.add(runner, suiteRug, loungeRug, peltRug);
        levelDisposables.push(suiteTex, suiteMat, peltTex, peltMat, runnerGeo, suiteRugGeo, peltGeo);

        addDesk(-hw + 1.45, hd * 0.46, Math.PI * 0.5);
        addEstateLedgerStand(-hw + 1.45, 0.35, Math.PI * 0.5);
        addReloadingBench(hw - 1.35, -0.75, -Math.PI * 0.5);
        addWildlifeTrackerTable(0, 0.35, 0);
        addDiningGroup(hw - 2.1, hd * 0.18, true);
        addGunRack(hw - 1.45, -hd + 3.25, -Math.PI * 0.5, 3);

        const plinthGeo = new THREE.BoxGeometry(0.54, 0.85, 0.54);
        levelDisposables.push(plinthGeo);
        for (const px of [-2.75, 2.75]) {
          for (const pz of [-1.25, 1.85]) {
            const pl = new THREE.Mesh(plinthGeo, materials.stoneHearth);
            pl.position.set(px, 0.425, pz);
            roomContent.add(pl);
            addBeam(new THREE.Vector3(px, 0.85, pz), new THREE.Vector3(px, wallH - 0.1, pz), 0.16, mahoganyMat);
            obstacles.push({ x: px, z: pz, radius: 0.42 });
          }
          addBeam(
            new THREE.Vector3(px, wallH - 0.25, -hd + 0.4),
            new THREE.Vector3(px, wallH - 0.25, hd - 0.4),
            0.14,
            materials.frostTimber
          );
        }

        addBed(-hw + 1.85, -hd + 2.95, Math.PI * 0.5, 4);
        addChest(hw - 1.5, -hd + 1.55, -0.45, 4);
        lanternLight.position.set(0, wallH - 0.35, 1.8);
      }
    } else {
      // TIMBERLINE LEVELS 2..4 SHELL: Stacked Hewn Log Walls + Pitched Roof Trusses (100% unchanged!)
      const logMatA = materials.pineBark;
      const logMatB = materials.cedarWood;
      const courses = Math.floor(wallH / 0.34);
      for (let c = 0; c < courses; c++) {
        const y = 0.17 + c * 0.34;
        const wallSegs: Array<[THREE.Vector3, THREE.Vector3]> = [
          [new THREE.Vector3(-hw, y, -hd), new THREE.Vector3(hw, y, -hd)],
          [new THREE.Vector3(-hw, y, -hd), new THREE.Vector3(-hw, y, hd)],
          [new THREE.Vector3(hw, y, -hd), new THREE.Vector3(hw, y, hd)],
          [new THREE.Vector3(-hw, y, hd), new THREE.Vector3(hw, y, hd)],
        ];
        for (const [p0, p1] of wallSegs) {
          addBeam(p0, p1, 0.18, c % 2 === 0 ? logMatA : logMatB);
        }
      }

      if (level === 4) {
        const skirtH = 0.82;
        const skirtGeo = new THREE.BoxGeometry(width - 0.15, skirtH, 0.28);
        const sideSkirtGeo = new THREE.BoxGeometry(0.28, skirtH, depth - 0.15);
        const backSkirt = new THREE.Mesh(skirtGeo, materials.stoneHearth);
        backSkirt.position.set(0, skirtH * 0.5, -hd + 0.14);
        const leftSkirt = new THREE.Mesh(sideSkirtGeo, materials.stoneHearth);
        leftSkirt.position.set(-hw + 0.14, skirtH * 0.5, 0);
        const rightSkirt = new THREE.Mesh(sideSkirtGeo, materials.stoneHearth);
        rightSkirt.position.set(hw - 0.14, skirtH * 0.5, 0);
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
      levelDisposables.push(roofGeo);

      // Enclose high A-frame front/back gable walls cleanly so there is no sky gap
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
      roomContent.add(backGable, frontGable);
      levelDisposables.push(gableFillGeo);

      const trussZs = level === 2 ? [-1.5, 1.5] : level === 3 ? [-2.6, 0.2, 2.8] : [-3.2, 0, 3.2];
      for (const tz of trussZs) {
        addBeam(new THREE.Vector3(-hw, wallH - 0.1, tz), new THREE.Vector3(hw, wallH - 0.1, tz), 0.13, logMatA);
        addBeam(new THREE.Vector3(0, wallH - 0.1, tz), new THREE.Vector3(0, peakH - 0.15, tz), 0.11, logMatB);
      }

      const winZs = level >= 3 ? [-1.8, 1.9] : [0.2];
      for (const wz of winZs) {
        [-hw + 0.22, hw - 0.22].forEach((wx, idx) => {
          const winGeo = new THREE.PlaneGeometry(1.45, 1.05);
          winGeo.rotateY(idx === 0 ? Math.PI / 2 : -Math.PI / 2);
          const win = new THREE.Mesh(winGeo, windowDayMat);
          win.position.set(wx, 1.85, wz);
          roomContent.add(win);
          windowMeshes.push(win);
          levelDisposables.push(winGeo);
        });
      }

      const doorW = level >= 3 ? 2.1 : 1.8;
      const doorShape = new THREE.Shape();
      doorShape.moveTo(-doorW * 0.5, 0);
      doorShape.lineTo(doorW * 0.5, 0);
      doorShape.lineTo(doorW * 0.5, level >= 3 ? 2.6 : 2.35);
      doorShape.lineTo(-doorW * 0.5, level >= 3 ? 2.6 : 2.35);
      doorShape.closePath();
      const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      const doorMesh = new THREE.Mesh(doorGeo, level >= 3 ? darkWalnutMat : materials.cedarWood);
      doorMesh.position.set(0, 0, hd - 0.22);
      const handleGeo = new THREE.TorusGeometry(0.075, 0.02, 8, 12);
      const handle = new THREE.Mesh(handleGeo, materials.brassAccent);
      handle.position.set(doorW * 0.36, 1.2, hd - 0.25);
      roomContent.add(doorMesh, handle);
      levelDisposables.push(doorGeo, handleGeo);

      if (level === 2) {
        // LEVEL 2 LAYOUT: Timber Trapper Cabin
        addFireplace(-hw + 1.05, -hd + 1.05, 0.78, 0.92, wallH + 0.6, 2);

        const rugGeo = new THREE.CircleGeometry(1.92, 28);
        rugGeo.rotateX(-Math.PI / 2);
        const rug = new THREE.Mesh(rugGeo, rugMat);
        rug.position.set(-0.35, 0.02, -0.25);
        roomContent.add(rug);
        levelDisposables.push(rugGeo);

        addDesk(-hw + 1.15, hd * 0.32, Math.PI * 0.5);
        addReloadingBench(-hw + 1.05, -0.35, Math.PI * 0.5);
        addGunRack(hw - 1.05, hd * 0.48, -Math.PI * 0.42, 2);

        addBed(hw - 1.4, -0.65, -Math.PI * 0.5, 2);
        addChest(1.35, -hd + 1.05, -0.15, 2);
        lanternLight.position.set(-1.5, 1.85, 0.8);
      } else if (level === 3) {
        // LEVEL 3 LAYOUT: Cedar Valley Lodge
        addFireplace(0, -hd + 0.22, 0, 1.14, wallH + 0.8, 3);
        addChandelier(0, wallH - 0.65, 0.35, 1.0, false);

        for (const px of [-2.15, 2.15]) {
          addBeam(new THREE.Vector3(px, 0, -0.45), new THREE.Vector3(px, wallH - 0.1, -0.45), 0.16, darkWalnutMat);
          addBeam(
            new THREE.Vector3(px, wallH - 0.95, -0.45),
            new THREE.Vector3(px * 0.52, wallH - 0.1, -0.45),
            0.09,
            materials.pineBark
          );
          obstacles.push({ x: px, z: -0.45, radius: 0.38 });
        }

        const foyerTex = makeAccentRugTexture('foyer', isYukon);
        const foyerMat = new THREE.MeshStandardMaterial({ map: foyerTex, roughness: 0.92, metalness: 0.0 });
        const galleryRugGeo = new THREE.PlaneGeometry(5.8, 4.3);
        galleryRugGeo.rotateX(-Math.PI / 2);
        const galleryRug = new THREE.Mesh(galleryRugGeo, rugMat);
        galleryRug.position.set(0, 0.02, -1.75);
        const foyerRugGeo = new THREE.PlaneGeometry(3.4, 2.8);
        foyerRugGeo.rotateX(-Math.PI / 2);
        const foyerRug = new THREE.Mesh(foyerRugGeo, foyerMat);
        foyerRug.position.set(0, 0.022, 2.25);
        roomContent.add(galleryRug, foyerRug);
        levelDisposables.push(foyerTex, foyerMat, galleryRugGeo, foyerRugGeo);

        addDiningGroup(-hw + 1.95, hd * 0.32, false);
        addDesk(hw - 1.25, hd * 0.12, -Math.PI * 0.5);
        addReloadingBench(hw - 1.15, -1.35, -Math.PI * 0.5);
        addWildlifeTrackerTable(0, 1.35, 0);
        addGunRack(hw - 1.15, hd * 0.58, -Math.PI * 0.38, 3);

        addBed(-hw + 1.55, -hd + 2.35, Math.PI * 0.5, 3);
        addChest(hw - 1.35, -hd + 1.45, -0.45, 3);
        lanternLight.position.set(0, wallH - 0.35, 0.4);
      } else {
        // LEVEL 4 LAYOUT: Grand Trophy Estate / Glacier Crest Basalt Manor
        addFireplace(0, -hd + 0.26, 0, 1.4, wallH + 1.1, 4);
        addChandelier(0, wallH - 0.55, -1.65, 1.25, !isYukon);
        addChandelier(0, wallH - 0.55, 1.85, 1.15, !isYukon);

        const suiteTex = makeAccentRugTexture('suite', isYukon);
        const suiteMat = new THREE.MeshStandardMaterial({ map: suiteTex, roughness: 0.9, metalness: 0.0 });
        const peltTex = makeAccentRugTexture('pelt', isYukon);
        const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });

        const runnerGeo = new THREE.PlaneGeometry(3.2, depth - 2.6);
        runnerGeo.rotateX(-Math.PI / 2);
        const runner = new THREE.Mesh(runnerGeo, rugMat);
        runner.position.set(0, 0.02, 0.35);

        const suiteRugGeo = new THREE.PlaneGeometry(3.5, 4.2);
        suiteRugGeo.rotateX(-Math.PI / 2);
        const suiteRug = new THREE.Mesh(suiteRugGeo, suiteMat);
        suiteRug.position.set(-hw + 2.15, 0.022, -1.6);

        const loungeRug = new THREE.Mesh(suiteRugGeo, rugMat);
        loungeRug.position.set(hw - 2.15, 0.022, 1.1);

        // Organic Pelt Rug in front of the Great Hall fireplace
        const peltShape = new THREE.Shape();
        peltShape.moveTo(0, -1.05);
        peltShape.quadraticCurveTo(0.95, -0.88, 1.15, -0.2);
        peltShape.quadraticCurveTo(1.25, 0.45, 0.85, 0.98);
        peltShape.quadraticCurveTo(0.25, 1.18, 0, 1.05);
        peltShape.quadraticCurveTo(-0.25, 1.18, -0.85, 0.98);
        peltShape.quadraticCurveTo(-1.25, 0.45, -1.15, -0.2);
        peltShape.quadraticCurveTo(-0.95, -0.88, 0, -1.05);
        const peltGeo = new THREE.ShapeGeometry(peltShape);
        peltGeo.rotateX(-Math.PI / 2);
        const peltRug = new THREE.Mesh(peltGeo, peltMat);
        peltRug.position.set(0, 0.028, -hd + 2.35);

        roomContent.add(runner, suiteRug, loungeRug, peltRug);
        levelDisposables.push(suiteTex, suiteMat, peltTex, peltMat, runnerGeo, suiteRugGeo, peltGeo);

        addDesk(-hw + 1.45, hd * 0.46, Math.PI * 0.5);
        addEstateLedgerStand(-hw + 1.45, 0.35, Math.PI * 0.5);
        addReloadingBench(hw - 1.35, -0.75, -Math.PI * 0.5);
        addWildlifeTrackerTable(0, 0.35, 0);
        addDiningGroup(hw - 2.1, hd * 0.18, true);
        addGunRack(hw - 1.45, -hd + 3.25, -Math.PI * 0.5, 3);

        const plinthGeo = new THREE.BoxGeometry(0.54, 0.85, 0.54);
        levelDisposables.push(plinthGeo);
        for (const px of [-2.75, 2.75]) {
          for (const pz of [-1.25, 1.85]) {
            const pl = new THREE.Mesh(plinthGeo, materials.stoneHearth);
            pl.position.set(px, 0.425, pz);
            roomContent.add(pl);
            addBeam(new THREE.Vector3(px, 0.85, pz), new THREE.Vector3(px, wallH - 0.1, pz), 0.16, mahoganyMat);
            obstacles.push({ x: px, z: pz, radius: 0.42 });
          }
          addBeam(
            new THREE.Vector3(px, wallH - 0.25, -hd + 0.4),
            new THREE.Vector3(px, wallH - 0.25, hd - 0.4),
            0.14,
            materials.pineBark
          );
        }

        addBed(-hw + 1.85, -hd + 2.95, Math.PI * 0.5, 4);
        addChest(hw - 1.5, -hd + 1.55, -0.45, 4);
        lanternLight.position.set(0, wallH - 0.35, 1.8);
      }
    }

    // 8. PAIR OF LEATHER HUNTING BOOTS BESIDE EXIT DOOR
    doorPos = new THREE.Vector3(0, 0, hd - 0.55);
    const bootPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.07, 0),
      new THREE.Vector2(0.068, 0.24),
      new THREE.Vector2(0.055, 0.3),
      new THREE.Vector2(0, 0.3),
    ];
    const bootGeo = new THREE.LatheGeometry(bootPts, 10);
    levelDisposables.push(bootGeo);
    for (const bx of [1.05, 1.25]) {
      const b = new THREE.Mesh(bootGeo, materials.leatherMat);
      b.position.set(bx, 0, hd - 0.55);
      roomContent.add(b);
    }

    // 9. ALL WALL PLAQUE SLOTS & FLOOR TROPHY PEDESTALS
    const houseSpec = getHouseUpgrade(level, currentReserveId);
    interface MountSlot {
      x: number;
      y: number;
      z: number;
      rotY: number;
      standPost?: boolean;
    }

    const plaqueSlots: MountSlot[] = [];
    const pedestalSlots: MountSlot[] = [];

    if (level === 1) {
      plaqueSlots.push({ x: -0.58, y: 1.66, z: -hd + 0.34, rotY: 0.14, standPost: true });
      pedestalSlots.push({ x: 0.45, y: 0, z: -hd + 1.45, rotY: -0.2 });
    } else if (level === 2) {
      plaqueSlots.push(
        { x: -1.15, y: 2.05, z: -hd + 0.24, rotY: 0 },
        { x: 0.3, y: 2.05, z: -hd + 0.24, rotY: 0 },
        isYukon
          ? { x: 1.75, y: 2.05, z: -hd + 0.24, rotY: 0 }
          : { x: hw - 0.24, y: 2.05, z: -1.8, rotY: -Math.PI / 2 }
      );
      pedestalSlots.push(
        { x: -0.65, y: 0, z: -hd + 1.35, rotY: 0.25 },
        { x: 2.45, y: 0, z: -hd + 2.15, rotY: -0.35 }
      );
    } else if (level === 3) {
      plaqueSlots.push(
        { x: -3.2, y: 2.05, z: -hd + 0.24, rotY: 0 },
        { x: -1.95, y: 2.05, z: -hd + 0.24, rotY: 0 },
        { x: -0.55, y: 2.66, z: -hd + 0.92, rotY: 0 },
        { x: 0.55, y: 2.66, z: -hd + 0.92, rotY: 0 },
        { x: 1.95, y: 2.05, z: -hd + 0.24, rotY: 0 },
        { x: 3.2, y: 2.05, z: -hd + 0.24, rotY: 0 }
      );
      pedestalSlots.push(
        { x: -1.85, y: 0, z: -hd + 1.42, rotY: 0.24 },
        { x: 1.85, y: 0, z: -hd + 1.42, rotY: -0.24 },
        { x: -1.75, y: 0, z: hd - 1.38, rotY: Math.PI - 0.3 },
        { x: 1.75, y: 0, z: hd - 1.38, rotY: -Math.PI + 0.3 }
      );
    } else {
      plaqueSlots.push(
        { x: -4.85, y: 2.15, z: -hd + 0.24, rotY: 0 },
        { x: -3.55, y: 2.15, z: -hd + 0.24, rotY: 0 },
        { x: -2.25, y: 2.15, z: -hd + 0.24, rotY: 0 },
        { x: -0.62, y: 2.82, z: -hd + 0.96, rotY: 0 },
        { x: 0.62, y: 2.82, z: -hd + 0.96, rotY: 0 },
        { x: 2.25, y: 2.15, z: -hd + 0.24, rotY: 0 },
        { x: 3.55, y: 2.15, z: -hd + 0.24, rotY: 0 },
        { x: 4.85, y: 2.15, z: -hd + 0.24, rotY: 0 },
        { x: -2.55, y: 2.1, z: hd - 0.24, rotY: Math.PI },
        { x: 2.55, y: 2.1, z: hd - 0.24, rotY: Math.PI }
      );
      pedestalSlots.push(
        { x: -2.05, y: 0, z: -hd + 1.48, rotY: 0.22 },
        { x: 2.05, y: 0, z: -hd + 1.48, rotY: -0.22 },
        { x: -1.85, y: 0, z: -1.35, rotY: 0.38 },
        { x: 1.85, y: 0, z: -1.35, rotY: -0.38 },
        { x: -1.85, y: 0, z: 1.85, rotY: 0.45 },
        { x: 1.85, y: 0, z: 1.85, rotY: -0.45 },
        { x: -2.4, y: 0, z: hd - 1.38, rotY: Math.PI - 0.24 },
        { x: 2.4, y: 0, z: hd - 1.38, rotY: -Math.PI + 0.24 }
      );
    }

    const smallMounts = placedMounts.filter((m) => m.sizeClass === 'small');
    const bigMounts = placedMounts.filter((m) => m.sizeClass === 'big');

    for (let i = 0; i < Math.min(houseSpec.smallMountsMax, plaqueSlots.length); i++) {
      const slot = plaqueSlots[i];
      const mount = smallMounts[i];
      const obj = mount
        ? buildTrophyMountMesh(
            mount,
            materials,
            levelDisposables,
            createTaxidermyPoseModel,
            Boolean(slot.standPost)
          )
        : buildEmptyWallPlaqueMesh(materials, levelDisposables, Boolean(slot.standPost));
      obj.position.set(slot.x, slot.y, slot.z);
      obj.rotation.y = slot.rotY;
      roomContent.add(obj);
    }

    for (let j = 0; j < Math.min(houseSpec.bigMountsMax, pedestalSlots.length); j++) {
      const slot = pedestalSlots[j];
      const mount = bigMounts[j];
      const obj = mount
        ? buildTrophyMountMesh(mount, materials, levelDisposables, createTaxidermyPoseModel)
        : buildEmptyFloorPedestalMesh(materials, levelDisposables);
      obj.position.set(slot.x, slot.y, slot.z);
      obj.rotation.y = slot.rotY;
      roomContent.add(obj);
      obstacles.push({ x: slot.x, z: slot.z, radius: 0.62 });
    }
  };

  rebuildInterior(1, []);
  builtLevel = 1;

  return {
    group,
    getBounds: () => ({
      halfW: roomHalfW,
      halfD: roomHalfD,
      doorX: doorPos.x,
      doorZ: doorPos.z,
    }),
    getBedInfo: () => ({
      x: bedPos.x,
      z: bedPos.z,
      rotY: bedRotY,
      isCanopy: bedIsCanopy,
    }),
    getObstacles: () => obstacles,
    checkInteraction: (playerX, playerZ) => {
      const dBed = Math.hypot(playerX - bedPos.x, playerZ - bedPos.z);
      const dChest = Math.hypot(playerX - chestPos.x, playerZ - chestPos.z);
      const dDesk = Math.hypot(playerX - deskPos.x, playerZ - deskPos.z);
      const dBench = hasBench ? Math.hypot(playerX - benchPos.x, playerZ - benchPos.z) : Infinity;
      const dTracker = hasTracker ? Math.hypot(playerX - trackerPos.x, playerZ - trackerPos.z) : Infinity;
      const dLedger = hasLedger ? Math.hypot(playerX - ledgerPos.x, playerZ - ledgerPos.z) : Infinity;
      const dDoor = Math.hypot(playerX - doorPos.x, playerZ - doorPos.z);
      let best: { target: HomeInteractTarget; d: number } | null = null;
      if (dBed < 2.95) best = { target: 'bed', d: dBed };
      if (dChest < 2.65 && (!best || dChest < best.d)) best = { target: 'chest', d: dChest };
      if (dDesk < 2.55 && (!best || dDesk < best.d)) best = { target: 'desk', d: dDesk };
      if (dBench < 2.45 && (!best || dBench < best.d)) best = { target: 'bench', d: dBench };
      if (dTracker < 2.55 && (!best || dTracker < best.d)) best = { target: 'tracker', d: dTracker };
      if (dLedger < 2.45 && (!best || dLedger < best.d)) best = { target: 'ledger', d: dLedger };
      if (dDoor < 2.4 && (!best || dDoor < best.d)) best = { target: 'door', d: dDoor };
      return best ? best.target : null;
    },
    setReserve: (nextReserveId: ReserveId) => {
      if (nextReserveId !== currentReserveId) {
        currentReserveId = nextReserveId;
        builtLevel = -1;
      }
    },
    update: (dt, elapsed, houseLevel, placedMounts, isNightOrDusk) => {
      const sig = placedMounts.map((m) => `${m.id}:${m.duckVariant ?? ''}`).join(',');
      if (houseLevel !== builtLevel || sig !== builtMountSig) {
        builtLevel = houseLevel;
        builtMountSig = sig;
        rebuildInterior(houseLevel, placedMounts);
      }

      lanternLight.intensity = 4.0 + Math.sin(elapsed * 9) * 0.3 + Math.cos(elapsed * 15) * 0.2;

      if (flameMeshes.length > 0) {
        for (let i = 0; i < flameMeshes.length; i++) {
          const fm = flameMeshes[i];
          const flicker = 0.84 + Math.sin(elapsed * 11.5 + i * 2.1) * 0.24;
          fm.scale.set(0.88 + Math.cos(elapsed * 8.5 + i) * 0.16, flicker, 1);
          fm.rotation.z = Math.sin(elapsed * 7.2 + i * 1.45) * 0.14;
        }
        for (let i = 0; i < innerFlameMeshes.length; i++) {
          const cf = innerFlameMeshes[i];
          const flicker = 0.56 + Math.cos(elapsed * 14 + i * 1.9) * 0.18;
          cf.scale.set(0.52 + Math.sin(elapsed * 10 + i) * 0.1, flicker, 0.9);
          cf.rotation.z = Math.cos(elapsed * 9.5 + i) * 0.11;
        }
        for (let i = 0; i < emberMeshes.length; i++) {
          const em = emberMeshes[i];
          const s = 0.92 + Math.sin(elapsed * 4.5 + i * 1.3) * 0.12;
          em.scale.set(s, s, s);
        }
        hearthLight.intensity =
          targetHearthIntensity + Math.sin(elapsed * 13) * 0.55 + Math.cos(elapsed * 21) * 0.25;
      } else {
        hearthLight.intensity = 0;
      }

      if (hearthSparksGeo && hearthSparkCount > 0) {
        const spAttr = hearthSparksGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < hearthSparkCount; i++) {
          let sy = spAttr.getY(i) + dt * (0.72 + (i % 4) * 0.18);
          let sx = spAttr.getX(i) + Math.sin(elapsed * 3.5 + i) * dt * 0.14;
          if (sy > hearthSparkMaxY) {
            sy = hearthSparkMinY;
            sx = hearthSparkBasePos.x + (Math.random() - 0.5) * hearthSparkSpread;
          }
          spAttr.setXY(i, sx, sy);
        }
        spAttr.needsUpdate = true;
      }

      const targetWinMat = isNightOrDusk ? windowNightMat : windowDayMat;
      for (const w of windowMeshes) {
        if (w.material !== targetWinMat) w.material = targetWinMat;
      }
    },
    dispose: () => {
      scene.remove(group);
      staticDisposables.forEach((d) => d.dispose());
      levelDisposables.forEach((d) => d.dispose());
    },
  };
}
