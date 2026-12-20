import * as THREE from 'three';
import { PlacedMount, ReserveId } from '../types/game';
import {
  buildEmptyFloorPedestalMesh,
  buildEmptyWallPlaqueMesh,
  buildTrophyMountMesh,
} from './camp';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import { makeBeveledSlab } from './shopArchitecture';
import { getHouseUpgrade } from './shopCatalog';
import { TaxidermyModelFactory } from './wildlife';
import { buildAllReserveInteriors, SunroomZone } from './homeInteriorLayouts';

export type HomeInteractTarget = 'bed' | 'chest' | 'desk' | 'bench' | 'tracker' | 'ledger' | 'door' | null;

export interface BedAnchorInfo {
  x: number;
  z: number;
  rotY: number;
  isCanopy: boolean;
}

export interface HomeObstacle extends TreeObstacle {
  minY?: number;
  maxY?: number;
  /** Height above floor/base at which a jumping player clears this obstacle cleanly. */
  jumpClearY?: number;
}

export interface HomeInteriorSystem {
  group: THREE.Group;
  getBounds: () => { halfW: number; halfD: number; doorX: number; doorZ: number };
  clampPlayerPos: (playerX: number, playerZ: number) => { x: number; z: number };
  getCeilingHeightAt: (playerX: number, playerZ: number) => number;
  getBedInfo: () => BedAnchorInfo;
  getObstacles: (currentY?: number, jumpOffsetY?: number) => HomeObstacle[];
  getWalkableY: (playerX: number, playerZ: number, currentY?: number) => number;
  checkInteraction: (playerX: number, playerZ: number, playerY?: number) => HomeInteractTarget;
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

function makeRugTexture(
  level: number,
  isYukon: boolean,
  isTianShan = false,
  isThunderhead = false
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (isThunderhead) {
    if (level <= 2) {
      ctx.fillStyle = level === 1 ? '#29343e' : '#1d2b36';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#d49d3b';
      ctx.lineWidth = 11;
      ctx.strokeRect(14, 14, 228, 228);
      ctx.strokeStyle = '#6f8799';
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, 200, 200);
    } else if (level <= 4) {
      ctx.fillStyle = '#20313d';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#d8a340';
      ctx.lineWidth = 12;
      ctx.strokeRect(12, 12, 232, 232);
      ctx.strokeStyle = '#732822';
      ctx.lineWidth = 6;
      ctx.strokeRect(28, 28, 200, 200);
    } else {
      // Layton Crest Guild Crimson, Emerald & Burnished Alpine Gold Manor Carpet (Lv 5-7)
      ctx.fillStyle = level >= 7 ? '#4a151b' : '#571c1c';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#e5b84b';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 236, 236);
      ctx.strokeStyle = '#182b27';
      ctx.lineWidth = 7;
      ctx.strokeRect(26, 26, 204, 204);
      for (let i = 0; i < 3; i++) {
        const cy = 66 + i * 62;
        ctx.fillStyle = '#19312a';
        ctx.beginPath();
        ctx.moveTo(128, cy - 26);
        ctx.lineTo(176, cy);
        ctx.lineTo(128, cy + 26);
        ctx.lineTo(80, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e5b84b';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  if (isTianShan) {
    if (level === 1) {
      // Safari Lv 1: Woven golden sisal bush mat with terracotta & espresso edge weave
      ctx.fillStyle = '#c4a66a';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#7e361b';
      ctx.lineWidth = 14;
      ctx.strokeRect(14, 14, 228, 228);
      ctx.strokeStyle = '#2d1c10';
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, 200, 200);
      for (let sy = 56; sy <= 200; sy += 48) {
        ctx.fillStyle = '#7e361b';
        ctx.fillRect(34, sy - 5, 188, 10);
        ctx.fillStyle = '#e8d7b2';
        ctx.fillRect(34, sy - 1.5, 188, 3);
      }
    } else if (level === 2) {
      // Safari Lv 2: Circular Maasai ochre, rust & charcoal woven rondavel hearth rug
      ctx.fillStyle = '#8b371b';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#e0b458';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(128, 128, 112, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#23160d';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 128, 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#eedcc0';
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.translate(128, 128);
        ctx.rotate((i * Math.PI) / 6);
        ctx.beginPath();
        ctx.moveTo(0, -64);
        ctx.lineTo(10, -24);
        ctx.lineTo(0, -10);
        ctx.lineTo(-10, -24);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#23160d';
      ctx.beginPath();
      ctx.arc(128, 128, 18, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Safari Lv 3-4: Geometric Kuba raffia & mudcloth estate carpet
      ctx.fillStyle = level === 4 ? '#cfa96c' : '#b88f54';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#28180e';
      ctx.lineWidth = 12;
      ctx.strokeRect(12, 12, 232, 232);
      ctx.strokeStyle = '#7e3018';
      ctx.lineWidth = 6;
      ctx.strokeRect(28, 28, 200, 200);
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          const cx = 56 + col * 48;
          const cy = 56 + r * 48;
          ctx.fillStyle = (r + col) % 2 === 0 ? '#28180e' : '#7e3018';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 16);
          ctx.lineTo(cx + 16, cy);
          ctx.lineTo(cx, cy + 16);
          ctx.lineTo(cx - 16, cy);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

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

function makeAccentRugTexture(
  variant: 'foyer' | 'suite' | 'pelt',
  isYukon = false,
  isTianShan = false,
  isThunderhead = false
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (variant === 'foyer') {
    ctx.fillStyle = isThunderhead ? '#283640' : isTianShan ? '#7d341a' : isYukon ? '#203245' : '#6c2b23';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = isThunderhead ? '#e2b24a' : isTianShan ? '#dfc07c' : isYukon ? '#94c0df' : '#d49b35';
    ctx.lineWidth = 9;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.strokeStyle = isTianShan ? '#2a180c' : '#e5dac3';
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, 204, 204);
  } else if (variant === 'suite') {
    ctx.fillStyle = isTianShan ? '#b99056' : isYukon ? '#1c2f42' : '#203b31';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = isTianShan ? '#2a180c' : isYukon ? '#b8d7ee' : '#d49b35';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.strokeStyle = isTianShan ? '#7d341a' : '#1b2736';
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 200, 200);
    ctx.fillStyle = isTianShan ? '#7d341a' : isYukon ? '#355470' : '#8b2e24';
    ctx.beginPath();
    ctx.moveTo(128, 72);
    ctx.lineTo(184, 128);
    ctx.lineTo(128, 184);
    ctx.lineTo(72, 128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isTianShan ? '#eedbc0' : isYukon ? '#b8d7ee' : '#d49b35';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (isTianShan) {
    // Realistic African Zebra-Hide Pelt Accent Rug
    ctx.fillStyle = '#efe7d6';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#201812';
    for (let y = -16; y < 272; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(64, y + 12, 128, y + 2);
      ctx.quadraticCurveTo(192, y - 8, 256, y + 10);
      ctx.lineTo(256, y + 20);
      ctx.quadraticCurveTo(192, y + 4, 128, y + 13);
      ctx.quadraticCurveTo(64, y + 23, 0, y + 11);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(122, 0, 12, 256);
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

function makeBlanketTexture(
  level: number,
  isYukon: boolean,
  isTianShan = false,
  isThunderhead = false
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (isThunderhead) {
    ctx.fillStyle = level >= 5 ? '#3e1820' : level >= 3 ? '#1c3530' : '#2a3946';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = level >= 5 ? '#e4b850' : '#c79746';
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, 224, 224);
    ctx.fillStyle = '#e4d5b6';
    ctx.fillRect(0, 44, 256, 7);
    ctx.fillRect(0, 205, 256, 7);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  if (isTianShan) {
    if (level === 1) {
      // Safari Lv 1: Olive-khaki canvas campaign bedroll with rust stripe
      ctx.fillStyle = '#736544';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#9c4322';
      ctx.fillRect(0, 32, 256, 14);
      ctx.fillRect(0, 210, 256, 14);
    } else if (level === 2) {
      // Safari Lv 2: Warm terracotta & ochre striped kikoy woven throw
      ctx.fillStyle = '#9e4420';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#dfb15b';
      ctx.fillRect(0, 36, 256, 14);
      ctx.fillRect(0, 206, 256, 14);
      ctx.fillStyle = '#2c1c12';
      ctx.fillRect(0, 120, 256, 16);
    } else {
      // Safari Lv 3-4: Woven cream linen & bronze-terracotta safari coverlet
      ctx.fillStyle = level === 4 ? '#e5d8bf' : '#cbb692';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#7e341b';
      ctx.lineWidth = 12;
      ctx.strokeRect(16, 16, 224, 224);
      ctx.fillStyle = '#2d1c10';
      ctx.fillRect(0, 56, 256, 8);
      ctx.fillRect(0, 192, 256, 8);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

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

function makeSafariFloorTileTexture(isSisal = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  if (isSisal) {
    ctx.fillStyle = '#b4945a';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(90, 66, 30, 0.28)' : 'rgba(230, 210, 165, 0.22)';
      ctx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 12) {
      ctx.fillStyle = 'rgba(72, 52, 24, 0.16)';
      ctx.fillRect(x, 0, 2, 256);
    }
  } else {
    ctx.fillStyle = '#8b492b';
    ctx.fillRect(0, 0, 256, 256);
    const step = 64;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        const s = (x / step + y / step) % 2 === 0 ? 7 : -7;
        ctx.fillStyle = `rgb(${139 + s}, ${73 + Math.round(s * 0.6)}, ${43 + Math.round(s * 0.4)})`;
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
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function makeSafariMakutiTexture(): THREE.CanvasTexture {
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

function makeSafariKopjeStoneTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#655641';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 5;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      const shade = ((r * 7 + x) % 18) - 9;
      ctx.fillStyle = `rgb(${141 + shade}, ${123 + shade}, ${99 + shade})`;
      ctx.fillRect(x + off + 3, r * rowH + 3, 58, rowH - 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

function makeMapTexture(isYukon: boolean, isTianShan = false, isThunderhead = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isThunderhead ? '#d7e2e8' : isTianShan ? '#ead8b2' : isYukon ? '#dce6ee' : '#decba6';
  ctx.fillRect(0, 0, 512, 512);

  if (isThunderhead) {
    // 4 Mountain Biomes + Giant Central Lake + 3 Rivers
    ctx.fillStyle = 'rgba(72, 108, 76, 0.25)';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(182, 208, 226, 0.35)';
    ctx.fillRect(256, 0, 256, 256);
    ctx.fillStyle = 'rgba(130, 118, 92, 0.26)';
    ctx.fillRect(0, 256, 256, 256);
    ctx.fillStyle = 'rgba(205, 222, 238, 0.42)';
    ctx.fillRect(256, 256, 256, 256);

    ctx.fillStyle = '#2a6f96';
    ctx.beginPath();
    ctx.arc(256, 256, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a6f96';
    ctx.lineWidth = 10;
    for (const [ex, ey] of [
      [445, 72],
      [445, 440],
      [75, 445],
    ]) {
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.strokeStyle = '#22313f';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 492);
  } else if (isYukon) {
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
  } else if (isTianShan) {
    // African Safari Highlands, Bamboo Groves & Golden Savanna map
    ctx.fillStyle = 'rgba(148, 134, 116, 0.26)';
    ctx.fillRect(0, 0, 512, 155);
    ctx.fillStyle = 'rgba(72, 118, 66, 0.24)';
    ctx.fillRect(0, 155, 512, 185);
    ctx.fillStyle = 'rgba(208, 154, 72, 0.28)';
    ctx.fillRect(0, 340, 512, 172);

    ctx.strokeStyle = 'rgba(122, 62, 28, 0.48)';
    ctx.lineWidth = 2;
    for (let r = 32; r < 195; r += 32) {
      ctx.beginPath();
      ctx.ellipse(225, 195, r * 1.2, r * 0.78, -0.18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#2d6e7e';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(410, 22);
    ctx.quadraticCurveTo(295, 210, 145, 488);
    ctx.stroke();
    ctx.strokeStyle = '#7e3018';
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

function makeLedgerTexture(isYukon: boolean, isTianShan = false, isThunderhead = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isThunderhead ? '#ede4cf' : isTianShan ? '#f4e8cd' : isYukon ? '#e5eef5' : '#efe4ca';
  ctx.fillRect(0, 0, 256, 192);

  ctx.fillStyle = isTianShan ? 'rgba(130, 56, 26, 0.28)' : 'rgba(70, 48, 28, 0.25)';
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
  ctx.fillStyle = isThunderhead ? '#2c1c14' : isTianShan ? '#6d2b15' : isYukon ? '#1c3347' : '#3b2416';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText(
    isThunderhead ? 'ALPINE GOLD' : isTianShan ? 'SAFARI LEDGER' : isYukon ? 'KLONDIKE LEDGER' : 'BOUNTY LEDGER',
    16,
    20
  );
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
  let roomFullHalfW = 3.2;
  let roomWallH = 2.0;
  let roomPeakH = 3.15;
  let roomIsAFrame = false;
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
  let obstacles: HomeObstacle[] = [];

  interface MezzanineZone {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    floorY: number;
  }

  interface StaircaseZone {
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

  let activeMezzanines: MezzanineZone[] = [];
  let activeStairs: StaircaseZone[] = [];
  let activeSunrooms: SunroomZone[] = [];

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
    activeMezzanines = [];
    activeStairs = [];
    activeSunrooms = [];
    hasBench = false;
    hasTracker = false;
    hasLedger = false;
    hearthSparksGeo = null;
    hearthSparkCount = 0;
    targetHearthIntensity = level === 1 ? 2.15 : level === 2 ? 3.8 : level === 3 ? 4.3 : 4.9;

    const isYukon = currentReserveId === 'glacier_basin';
    const isTianShan = currentReserveId === 'tian_shan';
    const isThunderhead = currentReserveId === 'thunderhead_peaks';
    // Tier-specific textures & materials (disposed on next rebuild)
    const mapTex = makeMapTexture(isYukon, isTianShan, isThunderhead);
    const ledgerTex = makeLedgerTexture(isYukon, isTianShan, isThunderhead);
    mapMat.map = mapTex;
    mapMat.needsUpdate = true;
    ledgerMat.map = ledgerTex;
    ledgerMat.needsUpdate = true;

    const rugTex = makeRugTexture(level, isYukon, isTianShan, isThunderhead);
    const blanketTex = makeBlanketTexture(level, isYukon, isTianShan, isThunderhead);
    const safariFloorTex = makeSafariFloorTileTexture(level === 1);
    const safariMakutiTex = makeSafariMakutiTexture();
    const safariKopjeTex = makeSafariKopjeStoneTexture();

    const rugMat = new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.92,
      metalness: 0.0,
    });
    const blanketMat = new THREE.MeshStandardMaterial({
      map: blanketTex,
      roughness: 0.88,
      metalness: 0.0,
    });
    const safariFloorMat = new THREE.MeshStandardMaterial({
      map: safariFloorTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const safariMakutiMat = new THREE.MeshStandardMaterial({
      map: safariMakutiTex,
      roughness: 0.94,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const safariKopjeMat = new THREE.MeshStandardMaterial({
      map: safariKopjeTex,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const safariLimewashMat = new THREE.MeshStandardMaterial({
      color: 0xe7d6b8,
      roughness: 0.88,
      metalness: 0.01,
      side: THREE.DoubleSide,
    });
    const safariOchreMat = new THREE.MeshStandardMaterial({
      color: 0xc58954,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const safariAcaciaMat = new THREE.MeshStandardMaterial({
      color: 0x4d331d,
      roughness: 0.72,
      metalness: 0.04,
    });
    const safariKhakiCanvasMat = new THREE.MeshStandardMaterial({
      color: 0xd3c098,
      roughness: 0.92,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const safariOliveTrimMat = new THREE.MeshStandardMaterial({
      color: 0x4c5938,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const safariMosquitoNetMat = new THREE.MeshStandardMaterial({
      color: 0xf6f0e4,
      transparent: true,
      opacity: 0.42,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.94 });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff4914, transparent: true, opacity: 0.92 });
    const palePineMat = new THREE.MeshStandardMaterial({
      color: isTianShan ? 0x6b4b2a : isYukon ? 0x8ea0b0 : 0x9c7648,
      roughness: 0.78,
      metalness: 0.04,
    });
    const darkWalnutMat = new THREE.MeshStandardMaterial({
      color: isTianShan ? 0x432a17 : isYukon ? 0x2b3642 : 0x3b2214,
      roughness: 0.56,
      metalness: 0.06,
    });
    const mahoganyMat = new THREE.MeshStandardMaterial({
      color: isTianShan ? 0x5c2718 : isYukon ? 0x1d2b3b : 0x4b1c15,
      roughness: 0.44,
      metalness: 0.08,
    });
    const goldThrowMat = new THREE.MeshStandardMaterial({
      color: isTianShan ? 0xdfac51 : isYukon ? 0xeef3f8 : 0xd9c7a3,
      roughness: 0.9,
      metalness: 0.02,
    });
    const suedeThrowMat = new THREE.MeshStandardMaterial({
      color: isTianShan ? 0x863b1e : isYukon ? 0x4e6478 : 0x6b4728,
      roughness: 0.88,
      metalness: 0.02,
    });
    const castIronMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.65, metalness: 0.72 });
    const yukonDomeInnerMat = new THREE.MeshStandardMaterial({
      color: 0x3b5368,
      roughness: 0.86,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const yukonSlateMat = new THREE.MeshStandardMaterial({ color: 0x263544, roughness: 0.78, metalness: 0.08 });
    const yukonCryoBlueMat = new THREE.MeshStandardMaterial({ color: 0x295477, roughness: 0.42, metalness: 0.14 });
    const safariRattanMat = new THREE.MeshStandardMaterial({ color: 0xc29e63, roughness: 0.86, metalness: 0.02 });
    const safariBambooMat = new THREE.MeshStandardMaterial({ color: 0x9b8245, roughness: 0.74, metalness: 0.03 });
    const safariRosewoodMat = new THREE.MeshStandardMaterial({ color: 0x4b1d12, roughness: 0.46, metalness: 0.08 });
    levelDisposables.push(
      mapTex,
      ledgerTex,
      rugTex,
      blanketTex,
      safariFloorTex,
      safariMakutiTex,
      safariKopjeTex,
      rugMat,
      blanketMat,
      safariFloorMat,
      safariMakutiMat,
      safariKopjeMat,
      safariLimewashMat,
      safariOchreMat,
      safariAcaciaMat,
      safariKhakiCanvasMat,
      safariOliveTrimMat,
      safariMosquitoNetMat,
      innerFlameMat,
      emberMat,
      palePineMat,
      darkWalnutMat,
      mahoganyMat,
      goldThrowMat,
      suedeThrowMat,
      castIronMat,
      yukonDomeInnerMat,
      yukonSlateMat,
      yukonCryoBlueMat,
      safariRattanMat,
      safariBambooMat,
      safariRosewoodMat
    );

    const width = isThunderhead
      ? level === 1
        ? 6.8
        : level === 2
          ? 9.4
          : level === 3
            ? 13.4
            : level === 4
              ? 15.8
              : level === 5
                ? 19.2
                : level === 6
                  ? 22.2
                  : 25.0
      : isTianShan
        ? level === 1
          ? 6.8
          : level === 2
            ? 9.2
            : level === 3
              ? 13.2
              : 15.6
        : isYukon
          ? level === 1
            ? 7.0
            : level === 2
              ? 9.4
              : level === 3
                ? 13.2
                : 15.4
          : level === 1
            ? 6.6
            : level === 2
              ? 9.0
              : level === 3
                ? 12.8
                : 15.2;
    const depth = isThunderhead
      ? level === 1
        ? 6.8
        : level === 2
          ? 9.0
          : level === 3
            ? 12.2
            : level === 4
              ? 14.2
              : level === 5
                ? 15.4
                : level === 6
                  ? 16.8
                  : 18.2
      : isTianShan
        ? level === 1
          ? 6.6
          : level === 2
            ? 8.8
            : level === 3
              ? 11.8
              : 14.0
        : isYukon
          ? level === 1
            ? 6.8
            : level === 2
              ? 9.0
              : level === 3
                ? 12.0
                : 14.0
          : level === 1
            ? 6.4
            : level === 2
              ? 8.8
              : level === 3
                ? 11.8
                : 13.8;
    const wallH = isThunderhead
      ? level === 1
        ? 2.6
        : level === 2
          ? 4.7
          : level === 3
            ? 5.0
            : level === 4
              ? 5.15
              : level === 5
                ? 5.25
                : level === 6
                  ? 5.4
                  : 5.55
      : isTianShan
        ? level === 1
          ? 2.6
          : level === 2
            ? 4.65
            : level === 3
              ? 4.9
              : 5.15
        : isYukon
          ? level === 1
            ? 2.55
            : level === 2
              ? 4.7
              : level === 3
                ? 4.95
                : 5.1
          : level === 1
            ? 2.55
            : level === 2
              ? 4.6
              : level === 3
                ? 4.9
                : 5.1;
    const peakH = isThunderhead
      ? level === 1
        ? 3.95
        : level === 2
          ? 6.85
          : level === 3
            ? 7.45
            : level === 4
              ? 7.95
              : level === 5
                ? 8.05
                : level === 6
                  ? 8.3
                  : 8.6
      : isTianShan
        ? level === 1
          ? 3.9
          : level === 2
            ? 6.75
            : level === 3
              ? 7.35
              : 7.85
        : isYukon
          ? level === 1
            ? 3.9
            : level === 2
              ? 7.05
              : level === 3
                ? 7.4
                : 7.8
          : level === 1
            ? 3.85
            : level === 2
              ? 6.65
              : level === 3
                ? 7.25
                : 7.75;

    const hw = width * 0.5;
    const hd = depth * 0.5;
    roomHalfW = hw - 0.52;
    roomHalfD = hd - 0.52;
    roomFullHalfW = hw;
    roomWallH = wallH;
    roomPeakH = peakH;
    roomIsAFrame = false;

    // 1. Floor Platform (Unified rectangular/square base — custom wing floors & sunrooms built in houseInteriorsRebuilt)
    if (false) {
      const rondavelFloorGeo = new THREE.CylinderGeometry(5.15, 5.25, 0.16, 28);
      const rFloor = new THREE.Mesh(rondavelFloorGeo, safariFloorMat);
      rFloor.position.y = -0.08;
      rFloor.receiveShadow = true;
      roomContent.add(rFloor);
      levelDisposables.push(rondavelFloorGeo);
    } else if (false) {
      const domeFloorGeo = new THREE.CylinderGeometry(4.65, 4.75, 0.16, 8);
      domeFloorGeo.rotateY(Math.PI / 8);
      const dFloor = new THREE.Mesh(domeFloorGeo, materials.frostTimber);
      dFloor.position.y = -0.08;
      dFloor.receiveShadow = true;
      roomContent.add(dFloor);
      levelDisposables.push(domeFloorGeo);
    } else {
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
        isThunderhead
          ? level >= 4
            ? darkWalnutMat
            : materials.cedarWood
          : isTianShan
            ? level === 1
              ? safariAcaciaMat
              : safariFloorMat
            : isYukon
              ? level === 4
                ? yukonSlateMat
                : materials.frostTimber
              : level === 4
                ? darkWalnutMat
                : materials.cedarWood
      );
      floorMesh.position.y = -0.16;
      floorMesh.receiveShadow = true;
      roomContent.add(floorMesh);
      levelDisposables.push(floorGeo);
    }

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

    // Helper: Progressive Tiered & Regional Bed (Timberline / Yukon / Africa Safari across Tiers 1..4)
    const addBed = (bx: number, bz: number, rotY: number, tier: number) => {
      const isCanopy = tier >= 4;
      bedPos = new THREE.Vector3(bx, 0, bz);
      bedRotY = rotY;
      bedIsCanopy = isCanopy;

      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      bg.rotation.y = rotY;

      const sc = tier === 1 ? 0.86 : tier === 2 ? 1.0 : tier === 3 ? 1.15 : 1.28;
      const woodMat = isTianShan
        ? tier === 1
          ? safariBambooMat
          : tier === 2
            ? safariAcaciaMat
            : tier === 3
              ? darkWalnutMat
              : safariRosewoodMat
        : isYukon
          ? tier === 1
            ? materials.galvanizedZinc
            : tier === 2
              ? materials.birchBark
              : tier === 3
                ? materials.frostTimber
                : castIronMat
          : tier === 1
            ? palePineMat
            : tier === 2
              ? materials.cedarWood
              : tier === 3
                ? darkWalnutMat
                : mahoganyMat;

      if (tier === 1) {
        if (isYukon) {
          // Yukon Lv 1: Riveted Aluminum & Thermal-Pad Arctic Expedition Bunk
          const frameGeo = new THREE.BoxGeometry(1.16, 0.12, 2.02);
          const frame = new THREE.Mesh(frameGeo, materials.galvanizedZinc);
          frame.position.y = 0.42;
          const skidGeo = new THREE.BoxGeometry(0.08, 0.42, 2.08);
          for (const sx of [-0.52, 0.52]) {
            const skid = new THREE.Mesh(skidGeo, castIronMat);
            skid.position.set(sx, 0.21, 0);
            bg.add(skid);
          }
          const railGeo = new THREE.BoxGeometry(1.2, 0.48, 0.08);
          const headRail = new THREE.Mesh(railGeo, materials.frostTimber);
          headRail.position.set(0, 0.64, -0.98);
          const padGeo = new THREE.BoxGeometry(1.06, 0.16, 1.88);
          const pad = new THREE.Mesh(padGeo, yukonSlateMat);
          pad.position.set(0, 0.54, 0);
          const bagGeo = new THREE.CylinderGeometry(0.42, 0.44, 1.48, 10, 1, false, 0, Math.PI);
          bagGeo.rotateZ(Math.PI * 0.5);
          bagGeo.rotateY(Math.PI * 0.5);
          bagGeo.scale(1.18, 0.42, 1.0);
          const bag = new THREE.Mesh(bagGeo, blanketMat);
          bag.position.set(0, 0.62, 0.16);
          const pilGeo = new THREE.BoxGeometry(0.62, 0.13, 0.34);
          const pil = new THREE.Mesh(pilGeo, linenMat);
          pil.position.set(0, 0.66, -0.7);
          bg.add(frame, headRail, pad, bag, pil);
          levelDisposables.push(frameGeo, skidGeo, railGeo, padGeo, bagGeo, pilGeo);
        } else if (isTianShan) {
          // Africa Lv 1: Acacia X-Brace Safari Campaign Cot with Bolster & Brass Hinges
          const frameGeo = new THREE.BoxGeometry(1.14, 0.08, 2.02);
          const frame = new THREE.Mesh(frameGeo, safariAcaciaMat);
          frame.position.y = 0.42;
          const xLegGeo = new THREE.BoxGeometry(0.055, 0.58, 0.055);
          for (const lz of [-0.74, 0, 0.74]) {
            for (const tilt of [-0.62, 0.62]) {
              const xl = new THREE.Mesh(xLegGeo, safariAcaciaMat);
              xl.position.set(0, 0.22, lz);
              xl.rotation.z = tilt;
              bg.add(xl);
            }
          }
          const railGeo = new THREE.BoxGeometry(1.16, 0.06, 0.06);
          const padGeo = new THREE.BoxGeometry(1.02, 0.12, 1.88);
          const pad = new THREE.Mesh(padGeo, safariKhakiCanvasMat);
          pad.position.set(0, 0.5, 0);
          const blkGeo = new THREE.BoxGeometry(1.06, 0.075, 1.24);
          const blk = new THREE.Mesh(blkGeo, blanketMat);
          blk.position.set(0, 0.57, 0.3);
          const bolsterGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.72, 10);
          bolsterGeo.rotateZ(Math.PI * 0.5);
          const bolster = new THREE.Mesh(bolsterGeo, linenMat);
          bolster.position.set(0, 0.62, -0.7);
          const headBar = new THREE.Mesh(railGeo, safariBambooMat);
          headBar.position.set(0, 0.68, -0.96);
          bg.add(frame, pad, blk, bolster, headBar);
          levelDisposables.push(frameGeo, xLegGeo, railGeo, padGeo, blkGeo, bolsterGeo);
        } else {
          // Timberline Lv 1: Classic pine & olive-canvas outfitter camp cot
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
        }
        obstacles.push({ x: bx, z: bz, radius: 1.12 });
      } else {
        // Levels 2..4: Regional Framed Double / Queen / Grand Canopy Bed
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

        // Yukon Lv 2 has curved Nordic sleigh runners; Safari Lv 2 has woven rattan headboard; Lv 3/4 vary posts & finials
        const postGeo = isYukon
          ? new THREE.CylinderGeometry(0.056, 0.068, 0.9, 8)
          : isTianShan
            ? new THREE.CylinderGeometry(0.048, 0.058, 0.9, 10)
            : new THREE.LatheGeometry(
                [
                  new THREE.Vector2(0, 0),
                  new THREE.Vector2(0.068, 0),
                  new THREE.Vector2(0.056, 0.52),
                  new THREE.Vector2(0.078, 0.64),
                  new THREE.Vector2(0.048, 0.74),
                  new THREE.Vector2(0.068, 0.82),
                  new THREE.Vector2(0, 0.9),
                ],
                10
              );
        if (!isYukon && !isTianShan) {
          // already centered at bottom
        } else {
          postGeo.translate(0, 0.45, 0);
        }

        const postCorners: Array<[number, number]> = [
          [-0.86 * sc, -1.06 * sc],
          [0.86 * sc, -1.06 * sc],
          [-0.86 * sc, 1.06 * sc],
          [0.86 * sc, 1.06 * sc],
        ];
        const finialGeo = tier >= 3 || isTianShan ? new THREE.SphereGeometry(0.055, 8, 8) : null;
        if (finialGeo) levelDisposables.push(finialGeo);

        for (const [px, pz] of postCorners) {
          const p = new THREE.Mesh(postGeo, woodMat);
          p.position.set(px, 0, pz);
          const postScaleY = isCanopy
            ? 2.28
            : isTianShan && tier === 2
              ? (pz > 0 ? 0.82 : 1.38)
              : tier === 3
                ? (pz > 0 ? 1.08 : 1.48)
                : pz > 0
                  ? 0.75
                  : 1.05;
          p.scale.y = postScaleY;
          bg.add(p);

          if (finialGeo) {
            const fin = new THREE.Mesh(finialGeo, isYukon ? materials.galvanizedZinc : materials.brassAccent);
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
          if (isTianShan) {
            // Flowing sheer mosquito-net canopy drapes on all 4 sides of Rosewood Canopy Bed
            const netSideGeo = new THREE.BoxGeometry(0.025, 1.54, 2.08 * sc);
            const netEndGeo = new THREE.BoxGeometry(1.7 * sc, 1.54, 0.025);
            const nL = new THREE.Mesh(netSideGeo, safariMosquitoNetMat);
            nL.position.set(-0.85 * sc, 1.2, 0);
            const nR = new THREE.Mesh(netSideGeo, safariMosquitoNetMat);
            nR.position.set(0.85 * sc, 1.2, 0);
            const nB = new THREE.Mesh(netEndGeo, safariMosquitoNetMat);
            nB.position.set(0, 1.2, -1.04 * sc);
            bg.add(nL, nR, nB);
            levelDisposables.push(netSideGeo, netEndGeo);
          } else {
            const valGeo = new THREE.BoxGeometry(1.78 * sc, 0.14, 0.03);
            const valFront = new THREE.Mesh(valGeo, isYukon ? materials.arcticSlateFur : blanketMat);
            valFront.position.set(0, railY - 0.08, 1.06 * sc);
            const valBack = new THREE.Mesh(valGeo, isYukon ? materials.arcticSlateFur : blanketMat);
            valBack.position.set(0, railY - 0.08, -1.06 * sc);
            bg.add(valFront, valBack);
            levelDisposables.push(valGeo);
          }
        }

        const hbHeight = tier === 2 ? 1.18 : tier === 3 ? 1.42 : 1.58;
        let hbGeo: THREE.BufferGeometry;
        if (isTianShan) {
          // Woven Rattan / Louvered Acacia Curved Arch Headboard
          const hbShape = new THREE.Shape();
          hbShape.moveTo(-0.84 * sc, 0.42);
          hbShape.lineTo(0.84 * sc, 0.42);
          hbShape.lineTo(0.84 * sc, hbHeight - 0.12);
          hbShape.absarc(0, hbHeight - 0.12, 0.84 * sc, 0, Math.PI, false);
          hbShape.closePath();
          hbGeo = new THREE.ExtrudeGeometry(hbShape, { depth: 0.065, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2 });
          const hb = new THREE.Mesh(hbGeo, tier === 2 ? safariRattanMat : woodMat);
          hb.position.set(0, 0, -1.08 * sc);
          bg.add(hb);
        } else if (isYukon) {
          // Stepped Nordic Timber & Slat Headboard
          const hbShape = new THREE.Shape();
          hbShape.moveTo(-0.88 * sc, 0.42);
          hbShape.lineTo(0.88 * sc, 0.42);
          hbShape.lineTo(0.88 * sc, hbHeight - 0.32);
          hbShape.lineTo(0.45 * sc, hbHeight);
          hbShape.lineTo(-0.45 * sc, hbHeight);
          hbShape.lineTo(-0.88 * sc, hbHeight - 0.32);
          hbShape.closePath();
          hbGeo = new THREE.ExtrudeGeometry(hbShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
          const hb = new THREE.Mesh(hbGeo, woodMat);
          hb.position.set(0, 0, -1.08 * sc);
          bg.add(hb);
        } else {
          const hbShape = new THREE.Shape();
          hbShape.moveTo(-0.84 * sc, 0.42);
          hbShape.lineTo(0.84 * sc, 0.42);
          hbShape.lineTo(0.84 * sc, hbHeight - 0.18);
          hbShape.quadraticCurveTo(0, hbHeight + 0.14, -0.84 * sc, hbHeight - 0.18);
          hbShape.closePath();
          hbGeo = new THREE.ExtrudeGeometry(hbShape, {
            depth: 0.075,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.015,
            bevelSegments: 2,
          });
          const hb = new THREE.Mesh(hbGeo, woodMat);
          hb.position.set(0, 0, -1.08 * sc);
          bg.add(hb);
        }

        if (tier >= 3 || isYukon) {
          const fbGeo = new THREE.BoxGeometry(1.68 * sc, tier >= 3 ? 0.34 : 0.22, 0.065);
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

        // Fur / Woven / Gold Foot-Throw Blanket
        if (tier >= 3 || isYukon) {
          const throwGeo = new THREE.BoxGeometry(1.74 * sc, 0.09, 0.44 * sc);
          const throwMesh = new THREE.Mesh(
            throwGeo,
            isYukon
              ? materials.arcticSlateFur
              : tier === 4
                ? goldThrowMat
                : suedeThrowMat
          );
          throwMesh.position.set(0, tier >= 3 ? 0.81 : 0.77, 0.72 * sc);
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

    // Helper: Progressive Tiered & Regional Stash Chest
    const addChest = (cx: number, cz: number, rotY: number, tier: number) => {
      chestPos = new THREE.Vector3(cx, 0, cz);
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = rotY;
      const sc = tier === 1 ? 0.84 : tier === 2 ? 1.02 : tier === 3 ? 1.15 : 1.28;
      const bodyMat = isTianShan
        ? tier === 1
          ? safariKhakiCanvasMat
          : tier === 2
            ? safariAcaciaMat
            : tier === 3
              ? safariRattanMat
              : safariRosewoodMat
        : isYukon
          ? tier === 1
            ? materials.galvanizedZinc
            : tier === 2
              ? materials.frostTimber
              : tier === 3
                ? yukonSlateMat
                : castIronMat
          : tier === 1
            ? palePineMat
            : tier === 2
              ? materials.cedarWood
              : tier === 3
                ? darkWalnutMat
                : mahoganyMat;
      const trimMat = isTianShan
        ? materials.brassAccent
        : isYukon
          ? tier === 4
            ? materials.brassAccent
            : castIronMat
          : tier <= 2
            ? castIronMat
            : materials.brassAccent;

      if (tier === 1) {
        if (isYukon) {
          // Yukon Lv 1: Ribbed Brushed-Aluminum Arctic Expedition Case
          const boxGeo = new THREE.BoxGeometry(1.12 * sc, 0.44 * sc, 0.64 * sc);
          const box = new THREE.Mesh(boxGeo, bodyMat);
          box.position.y = 0.22 * sc;
          const ribGeo = new THREE.BoxGeometry(1.16 * sc, 0.06 * sc, 0.68 * sc);
          const lidRib = new THREE.Mesh(ribGeo, yukonCryoBlueMat);
          lidRib.position.y = 0.47 * sc;
          const claspGeo = new THREE.BoxGeometry(0.11 * sc, 0.16 * sc, 0.05);
          for (const sx of [-0.34 * sc, 0.34 * sc]) {
            const cl = new THREE.Mesh(claspGeo, castIronMat);
            cl.position.set(sx, 0.38 * sc, 0.33 * sc);
            cg.add(cl);
          }
          cg.add(box, lidRib);
          levelDisposables.push(boxGeo, ribGeo, claspGeo);
        } else if (isTianShan) {
          // Africa Lv 1: Khaki Canvas & Leather-Strapped Safari Campaign Locker on X-Stand
          const standLegGeo = new THREE.BoxGeometry(0.05, 0.3, 0.56 * sc);
          for (const sx of [-0.42 * sc, 0.42 * sc]) {
            const leg = new THREE.Mesh(standLegGeo, safariAcaciaMat);
            leg.position.set(sx, 0.15, 0);
            cg.add(leg);
          }
          const boxGeo = new THREE.BoxGeometry(1.1 * sc, 0.42 * sc, 0.6 * sc);
          const box = new THREE.Mesh(boxGeo, bodyMat);
          box.position.y = 0.24 + 0.21 * sc;
          const strapGeo = new THREE.BoxGeometry(0.075, 0.46 * sc, 0.64 * sc);
          for (const sx of [-0.35 * sc, 0.35 * sc]) {
            const st = new THREE.Mesh(strapGeo, materials.leatherMat);
            st.position.set(sx, 0.24 + 0.22 * sc, 0);
            cg.add(st);
          }
          const claspGeo = new THREE.BoxGeometry(0.12 * sc, 0.12 * sc, 0.05);
          const clasp = new THREE.Mesh(claspGeo, materials.brassAccent);
          clasp.position.set(0, 0.24 + 0.36 * sc, 0.32 * sc);
          cg.add(box, clasp);
          levelDisposables.push(standLegGeo, boxGeo, strapGeo, claspGeo);
        } else {
          // Timberline Lv 1: Compact flat-top pine camp footlocker with iron corners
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
        }
      } else if (isYukon) {
        // Yukon Lv 2..4: Sled-Runner Trunk (2), Riveted Steamer Chest (3), Cast-Iron Bullion Safe (4)
        const baseOffset = tier === 2 ? 0.1 : tier >= 4 ? 0.16 : 0.04;
        if (tier === 2) {
          const runnerGeo = new THREE.BoxGeometry(0.08, 0.09, 0.86 * sc);
          for (const rx of [-0.46 * sc, 0.46 * sc]) {
            const r = new THREE.Mesh(runnerGeo, materials.birchBark);
            r.position.set(rx, 0.045, 0);
            cg.add(r);
          }
          levelDisposables.push(runnerGeo);
        } else if (tier >= 4) {
          const plinthGeo = new THREE.BoxGeometry(1.42 * sc, 0.16, 0.86 * sc);
          const plinth = new THREE.Mesh(plinthGeo, materials.stoneHearth);
          plinth.position.y = 0.08;
          cg.add(plinth);
          levelDisposables.push(plinthGeo);
        }

        const boxGeo = new THREE.BoxGeometry(1.26 * sc, (tier === 4 ? 0.68 : 0.58) * sc, 0.68 * sc);
        const box = new THREE.Mesh(boxGeo, bodyMat);
        box.position.y = baseOffset + (tier === 4 ? 0.34 : 0.29) * sc;
        const lidGeo = new THREE.BoxGeometry(1.32 * sc, 0.1 * sc, 0.72 * sc);
        const lid = new THREE.Mesh(lidGeo, tier === 3 ? materials.frostTimber : bodyMat);
        lid.position.y = baseOffset + (tier === 4 ? 0.72 : 0.62) * sc;
        cg.add(box, lid);

        const strapGeo = new THREE.BoxGeometry(0.065, (tier === 4 ? 0.74 : 0.64) * sc, 0.74 * sc);
        for (const bx of [-0.46 * sc, 0, 0.46 * sc]) {
          const band = new THREE.Mesh(strapGeo, trimMat);
          band.position.set(bx, baseOffset + (tier === 4 ? 0.37 : 0.32) * sc, 0);
          cg.add(band);
        }

        if (tier >= 4) {
          const wheelGeo = new THREE.TorusGeometry(0.11 * sc, 0.022, 8, 14);
          const wheel = new THREE.Mesh(wheelGeo, materials.brassAccent);
          wheel.position.set(0, baseOffset + 0.38 * sc, 0.36 * sc);
          cg.add(wheel);
          levelDisposables.push(wheelGeo);
        }
        levelDisposables.push(boxGeo, lidGeo, strapGeo);
      } else if (isTianShan) {
        // Africa Lv 2..4: Brass-Studded Swahili Dowry Chest (2), Woven-Cane Safari Trunk (3), Lion-Paw Rosewood Treasury Chest (4)
        const baseOffset = tier >= 4 ? 0.16 : 0.08;
        const footGeo = new THREE.CylinderGeometry(0.055 * sc, 0.08 * sc, baseOffset, 8);
        for (const [fx, fz] of [
          [-0.54 * sc, -0.26 * sc],
          [0.54 * sc, -0.26 * sc],
          [-0.54 * sc, 0.26 * sc],
          [0.54 * sc, 0.26 * sc],
        ]) {
          const foot = new THREE.Mesh(footGeo, safariAcaciaMat);
          foot.position.set(fx, baseOffset * 0.5, fz);
          cg.add(foot);
        }

        const boxGeo = new THREE.BoxGeometry(1.28 * sc, 0.54 * sc, 0.66 * sc);
        const box = new THREE.Mesh(boxGeo, bodyMat);
        box.position.y = baseOffset + 0.27 * sc;
        const lidGeo = new THREE.CylinderGeometry(0.32 * sc, 0.32 * sc, 1.3 * sc, 12, 1, false, 0, Math.PI);
        lidGeo.rotateZ(Math.PI * 0.5);
        lidGeo.rotateX(Math.PI * 0.5);
        lidGeo.scale(1, 0.55, 1.04);
        const lid = new THREE.Mesh(lidGeo, tier === 3 ? safariAcaciaMat : bodyMat);
        lid.position.y = baseOffset + 0.54 * sc;
        cg.add(box, lid);

        const studGeo = new THREE.SphereGeometry(0.032 * sc, 8, 8);
        for (const sx of [-0.36 * sc, 0, 0.36 * sc]) {
          const stud = new THREE.Mesh(studGeo, materials.brassAccent);
          stud.position.set(sx, baseOffset + 0.34 * sc, 0.34 * sc);
          cg.add(stud);
        }
        const trimBandGeo = new THREE.BoxGeometry(0.07, 0.58 * sc, 0.7 * sc);
        for (const bx of [-0.52 * sc, 0.52 * sc]) {
          const tb = new THREE.Mesh(trimBandGeo, materials.brassAccent);
          tb.position.set(bx, baseOffset + 0.29 * sc, 0);
          cg.add(tb);
        }
        levelDisposables.push(footGeo, boxGeo, lidGeo, studGeo, trimBandGeo);
      } else {
        // Timberline Lv 2..4: Classic Cedar / Walnut / Mahogany Domed Chest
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

    // Helper: Regional Writing Desk (Timberline Cedar Desk / Yukon Arctic Drafting Desk / Africa Folding Campaign Desk)
    const addDesk = (dx: number, dz: number, rotY: number) => {
      deskPos = new THREE.Vector3(dx, 0, dz);
      const dg = new THREE.Group();
      dg.position.set(dx, 0, dz);
      dg.rotation.y = rotY;

      const deskWoodMat = isTianShan ? safariAcaciaMat : isYukon ? materials.frostTimber : materials.cedarWood;
      const deskAccentMat = isTianShan ? safariBambooMat : isYukon ? yukonSlateMat : materials.pineBark;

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
      const deskTop = new THREE.Mesh(deskTopGeo, deskWoodMat);
      deskTop.position.y = 0.78;
      dg.add(deskTop);

      const apronGeo = new THREE.BoxGeometry(1.42, 0.16, 0.78);
      const apron = new THREE.Mesh(apronGeo, deskAccentMat);
      apron.position.set(0, 0.69, 0);
      const drawerFaceGeo = new THREE.BoxGeometry(0.58, 0.11, 0.03);
      const pullGeo = new THREE.TorusGeometry(0.025, 0.008, 6, 10);
      for (const sx of [-0.36, 0.36]) {
        const df = new THREE.Mesh(drawerFaceGeo, deskWoodMat);
        df.position.set(sx, 0.69, 0.4);
        const pull = new THREE.Mesh(pullGeo, isYukon ? materials.galvanizedZinc : materials.brassAccent);
        pull.position.set(sx, 0.69, 0.422);
        dg.add(df, pull);
      }
      dg.add(apron);

      if (isTianShan) {
        // Folding X-Leg Safari Campaign Trestle Legs + Brass Corner Brackets
        const xLegGeo = new THREE.BoxGeometry(0.055, 0.94, 0.065);
        for (const sx of [-0.66, 0.66]) {
          for (const tilt of [-0.52, 0.52]) {
            const xl = new THREE.Mesh(xLegGeo, safariAcaciaMat);
            xl.position.set(sx, 0.39, 0);
            xl.rotation.x = tilt;
            dg.add(xl);
          }
        }
        // Brass Safari Spyglass Telescope on top of desk
        const spyGeo = new THREE.CylinderGeometry(0.022, 0.036, 0.36, 10);
        spyGeo.rotateZ(Math.PI * 0.5);
        const spy = new THREE.Mesh(spyGeo, materials.brassAccent);
        spy.position.set(0.32, 0.88, -0.02);
        spy.rotation.y = 0.35;
        dg.add(spy);
        levelDisposables.push(xLegGeo, spyGeo);
      } else if (isYukon) {
        // Heavy Squared Timber & Cross-Braced Arctic Drafting Legs + Angled Drawing Board Lip
        const sqLegGeo = new THREE.BoxGeometry(0.085, 0.78, 0.085);
        for (const [lx, lz] of [
          [-0.68, -0.36],
          [0.68, -0.36],
          [-0.68, 0.36],
          [0.68, 0.36],
        ]) {
          const leg = new THREE.Mesh(sqLegGeo, yukonSlateMat);
          leg.position.set(lx, 0.39, lz);
          dg.add(leg);
        }
        const baroGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.035, 12);
        const baro = new THREE.Mesh(baroGeo, materials.brassAccent);
        baro.position.set(0.28, 0.87, 0.02);
        dg.add(baro);
        levelDisposables.push(sqLegGeo, baroGeo);
      } else {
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
        levelDisposables.push(legGeo);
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
      const lan = new THREE.Mesh(lanGeo, isYukon ? materials.galvanizedZinc : materials.brassAccent);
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

      const velvetMat = new THREE.MeshStandardMaterial({
        color: isTianShan ? 0x6f2a18 : isYukon ? 0x1c3a56 : 0x204233,
        roughness: 0.92,
        metalness: 0.0,
      });
      const powderRedMat = new THREE.MeshStandardMaterial({
        color: isTianShan ? 0xc27f2a : isYukon ? 0x2a6a99 : 0x8f221d,
        roughness: 0.34,
        metalness: 0.14,
      });
      const copperBulletMat = new THREE.MeshStandardMaterial({ color: 0xb86835, roughness: 0.35, metalness: 0.8 });

      const benchTopMat = isTianShan ? safariAcaciaMat : isYukon ? materials.frostTimber : materials.cedarWood;
      const benchBaseMat = isTianShan ? safariRosewoodMat : isYukon ? yukonSlateMat : darkWalnutMat;
      const benchLegMat = isTianShan ? safariBambooMat : isYukon ? materials.galvanizedZinc : materials.pineBark;
      const leverMetalMat = isYukon ? materials.galvanizedZinc : materials.brassAccent;

      // Heavy Timber Workbench Body + Lower Ammunition Shelf
      const topGeo = new THREE.BoxGeometry(1.56, 0.08, 0.72);
      const shelfGeo = new THREE.BoxGeometry(1.42, 0.05, 0.58);
      const legGeo = new THREE.BoxGeometry(0.11, 0.84, 0.11);
      const backrailGeo = new THREE.BoxGeometry(1.54, 0.14, 0.05);

      const top = new THREE.Mesh(topGeo, benchTopMat);
      top.position.y = 0.84;
      const shelf = new THREE.Mesh(shelfGeo, benchBaseMat);
      shelf.position.y = 0.24;
      const rail = new THREE.Mesh(backrailGeo, benchBaseMat);
      rail.position.set(0, 0.93, -0.33);
      bg.add(top, shelf, rail);
      for (const [lx, lz] of [
        [-0.68, -0.28],
        [0.68, -0.28],
        [-0.68, 0.28],
        [0.68, 0.28],
      ]) {
        const leg = new THREE.Mesh(legGeo, benchLegMat);
        leg.position.set(lx, 0.42, lz);
        bg.add(leg);
      }

      // Cast-Iron C-Frame Reloading Press + Lever Handle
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
      const lever = new THREE.Mesh(leverGeo, leverMetalMat);
      lever.position.set(-0.36, 1.04, 0.28);
      lever.rotation.z = -0.52;
      lever.rotation.x = 0.25;
      const knob = new THREE.Mesh(knobGeo, benchBaseMat);
      knob.position.set(-0.27, 1.19, 0.32);
      bg.add(pBase, pPost, pTop, ram, lever, knob);

      // Powder Measure Cylinder + Funnel Dish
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
      const dish = new THREE.Mesh(dishGeo, leverMetalMat);
      dish.position.set(-0.18, 0.91, 0.1);
      bg.add(pStand, hopper, pCap, dish);

      // Cartridge Loading Tray (heavy magnum safari casings for Africa, cryo silvered casings for Yukon)
      const trayGeo = new THREE.BoxGeometry(0.28, 0.032, 0.18);
      const caseGeo = new THREE.CylinderGeometry(
        isTianShan ? 0.014 : 0.011,
        isTianShan ? 0.015 : 0.012,
        isTianShan ? 0.082 : 0.065,
        7
      );
      const tipGeo = new THREE.ConeGeometry(isTianShan ? 0.013 : 0.01, 0.034, 7);
      const tray = new THREE.Mesh(trayGeo, benchBaseMat);
      tray.position.set(0.08, 0.896, 0.14);
      bg.add(tray);
      for (let rx = 0; rx < 4; rx++) {
        for (let rz = 0; rz < 2; rz++) {
          const cx = -0.01 + rx * 0.06;
          const cz = 0.1 + rz * 0.08;
          const brassCase = new THREE.Mesh(caseGeo, isYukon ? materials.galvanizedZinc : materials.brassAccent);
          brassCase.position.set(cx, 0.94, cz);
          const bulletTip = new THREE.Mesh(tipGeo, copperBulletMat);
          bulletTip.position.set(cx, isTianShan ? 0.996 : 0.985, cz);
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

      const caseBox = new THREE.Mesh(caseBoxGeo, benchBaseMat);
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

      // Gooseneck Bench Work Lamp
      const lampCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.56, 0.88, -0.22),
        new THREE.Vector3(0.58, 1.24, -0.22),
        new THREE.Vector3(0.48, 1.32, -0.06),
      ]);
      const lampArmGeo = new THREE.TubeGeometry(lampCurve, 10, 0.012, 6, false);
      const shadeGeo = new THREE.ConeGeometry(0.095, 0.09, 12, 1, true);
      const bulbGeo = new THREE.SphereGeometry(0.035, 8, 8);
      const lampArm = new THREE.Mesh(lampArmGeo, leverMetalMat);
      const shade = new THREE.Mesh(shadeGeo, velvetMat);
      shade.position.set(0.48, 1.3, -0.04);
      shade.rotation.x = 0.35;
      const bulb = new THREE.Mesh(bulbGeo, materials.fireGlow);
      bulb.position.set(0.48, 1.26, -0.03);
      bg.add(lampArm, shade, bulb);

      // Ammo Crate Boxes Beneath Bench
      const ammoBoxGeo = new THREE.BoxGeometry(0.38, 0.22, 0.26);
      const ammoBox = new THREE.Mesh(ammoBoxGeo, benchLegMat);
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

    // Helper: Level 3+ Reserve-Specific Wildlife Map & Hotspot Tracker Table
    const addWildlifeTrackerTable = (tx: number, tz: number, rotY: number) => {
      hasTracker = true;
      trackerPos.set(tx, 0, tz);
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      tg.rotation.y = rotY;

      const pinRedMat = new THREE.MeshStandardMaterial({ color: 0xc84b31, roughness: 0.4, metalness: 0.1 });
      const pinGreenMat = new THREE.MeshStandardMaterial({ color: 0x359668, roughness: 0.4, metalness: 0.1 });

      const tableTopGeo = isYukon
        ? new THREE.CylinderGeometry(0.86, 0.9, 0.08, 8)
        : isTianShan
          ? new THREE.CylinderGeometry(0.84, 0.84, 0.075, 20)
          : new THREE.BoxGeometry(1.56, 0.08, 1.12);
      const frameLipGeo = isYukon
        ? new THREE.CylinderGeometry(0.92, 0.94, 0.045, 8)
        : isTianShan
          ? new THREE.TorusGeometry(0.84, 0.032, 8, 24)
          : new THREE.BoxGeometry(1.62, 0.04, 1.18);
      if (isTianShan) (frameLipGeo as THREE.TorusGeometry).rotateX(Math.PI / 2);

      const legGeo = new THREE.CylinderGeometry(0.048, 0.036, 0.78, 8);
      const lowerShelfGeo = isYukon || isTianShan
        ? new THREE.CylinderGeometry(0.56, 0.56, 0.04, isYukon ? 8 : 16)
        : new THREE.BoxGeometry(1.24, 0.04, 0.8);
      const mapSheetGeo = isYukon || isTianShan
        ? new THREE.CircleGeometry(0.72, isYukon ? 8 : 20)
        : new THREE.PlaneGeometry(1.36, 0.94);
      mapSheetGeo.rotateX(-Math.PI / 2);

      const topMat = isYukon ? yukonSlateMat : isTianShan ? safariRosewoodMat : darkWalnutMat;
      const lipMat = isYukon ? castIronMat : isTianShan ? materials.brassAccent : materials.cedarWood;
      const legMat = isYukon ? castIronMat : isTianShan ? safariBambooMat : materials.pineBark;

      const top = new THREE.Mesh(tableTopGeo, topMat);
      top.position.y = 0.8;
      const frameLip = new THREE.Mesh(frameLipGeo, lipMat);
      frameLip.position.y = isTianShan ? 0.82 : 0.76;
      const shelf = new THREE.Mesh(lowerShelfGeo, isYukon ? materials.frostTimber : isTianShan ? safariRattanMat : darkWalnutMat);
      shelf.position.y = 0.24;
      const mapSheet = new THREE.Mesh(mapSheetGeo, mapMat);
      mapSheet.position.y = 0.844;
      tg.add(top, frameLip, shelf, mapSheet);

      if (isYukon) {
        // Heavy central steel survey column + 4 diagonal gussets
        const colGeo = new THREE.CylinderGeometry(0.18, 0.26, 0.76, 8);
        const col = new THREE.Mesh(colGeo, castIronMat);
        col.position.y = 0.38;
        tg.add(col);
        levelDisposables.push(colGeo);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(Math.cos(a) * 0.56, 0.4, Math.sin(a) * 0.56);
          tg.add(leg);
        }
      } else if (isTianShan) {
        // Bundled bamboo tripod/quad-splay legs
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(Math.cos(a) * 0.54, 0.4, Math.sin(a) * 0.54);
          leg.rotation.z = Math.cos(a) * 0.14;
          leg.rotation.x = -Math.sin(a) * 0.14;
          tg.add(leg);
        }
      } else {
        for (const [lx, lz] of [
          [-0.64, -0.44],
          [0.64, -0.44],
          [-0.64, 0.44],
          [0.64, 0.44],
        ]) {
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(lx, 0.4, lz);
          tg.add(leg);
        }
      }

      // Corner plates for rectangular Timberline table or compass markers on Yukon/Safari
      const cornerGeo = new THREE.BoxGeometry(0.11, 0.055, 0.11);
      if (!isYukon && !isTianShan) {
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
      }

      // Miniature Carved Wildlife Hotspot Tokens & Colored Survey Pins on Map
      const pinShaftGeo = new THREE.CylinderGeometry(0.008, 0.006, 0.07, 6);
      const pinHeadGeo = new THREE.SphereGeometry(0.022, 8, 8);
      const tokenGeo = new THREE.BoxGeometry(0.06, 0.045, 0.04);
      const pinCoords: Array<[number, number, THREE.Material]> = [
        [-0.3, -0.22, pinRedMat],
        [0.28, -0.16, pinGreenMat],
        [-0.1, 0.04, materials.brassAccent],
        [0.2, 0.24, pinGreenMat],
        [-0.32, 0.2, pinRedMat],
      ];
      for (const [px, pz, pMat] of pinCoords) {
        const shaft = new THREE.Mesh(pinShaftGeo, materials.rifleSteel);
        shaft.position.set(px, 0.875, pz);
        const head = new THREE.Mesh(pinHeadGeo, pMat);
        head.position.set(px, 0.912, pz);
        tg.add(shaft, head);
      }
      for (const [kx, kz, kr] of [
        [-0.2, -0.2, 0.4],
        [0.12, 0.06, -0.5],
        [-0.24, 0.22, 0.8],
      ]) {
        const tok = new THREE.Mesh(tokenGeo, materials.brassAccent);
        tok.position.set(kx, 0.868, kz);
        tok.rotation.y = kr;
        tg.add(tok);
      }

      // Magnifying Loupe + Rolled Chart Tube
      const loupeRingGeo = new THREE.TorusGeometry(0.065, 0.01, 7, 16);
      loupeRingGeo.rotateX(Math.PI / 2);
      const loupeLensGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.008, 16);
      const loupeHandleGeo = new THREE.CylinderGeometry(0.012, 0.015, 0.14, 8);
      loupeHandleGeo.rotateX(Math.PI / 2);
      const loupeRing = new THREE.Mesh(loupeRingGeo, materials.brassAccent);
      loupeRing.position.set(0.38, 0.865, -0.24);
      const loupeLens = new THREE.Mesh(loupeLensGeo, isYukon ? yukonCryoBlueMat : materials.scopeGlass);
      loupeLens.position.set(0.38, 0.865, -0.24);
      const loupeHandle = new THREE.Mesh(loupeHandleGeo, isTianShan ? safariRosewoodMat : mahoganyMat);
      loupeHandle.position.set(0.45, 0.865, -0.14);
      loupeHandle.rotation.y = -0.55;

      const rollGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.46, 10);
      rollGeo.rotateZ(Math.PI / 2);
      const roll = new THREE.Mesh(rollGeo, linenMat);
      roll.position.set(-0.28, 0.88, 0.34);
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

    // Helper: Level 4 Reserve-Specific Estate Ledger Stand & Patronage Plaque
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
      const colGeo = isYukon
        ? new THREE.BoxGeometry(0.24, 0.94, 0.24)
        : isTianShan
          ? new THREE.CylinderGeometry(0.09, 0.14, 0.94, 8)
          : new THREE.LatheGeometry(colPts, 12);
      const deskSlopeGeo = new THREE.BoxGeometry(0.86, 0.055, 0.62);
      const bookCoverGeo = new THREE.BoxGeometry(0.66, 0.025, 0.44);
      const bookPagesGeo = new THREE.BoxGeometry(0.62, 0.024, 0.4);
      const sealGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12);

      const plinth = new THREE.Mesh(plinthGeo, isTianShan ? safariRosewoodMat : materials.stoneHearth);
      plinth.position.y = 0.04;
      const bodyMat = isYukon ? yukonSlateMat : isTianShan ? safariRosewoodMat : mahoganyMat;
      const col = new THREE.Mesh(colGeo, bodyMat);
      col.position.y = isYukon || isTianShan ? 0.55 : 0.08;

      if (isTianShan) {
        // Bamboo X-brace around safari rosewood pedestal
        const braceGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.92, 6);
        for (const sx of [-0.2, 0.2]) {
          const b = new THREE.Mesh(braceGeo, safariBambooMat);
          b.position.set(sx, 0.54, 0);
          b.rotation.z = sx > 0 ? 0.16 : -0.16;
          lg.add(b);
        }
        levelDisposables.push(braceGeo);
      } else if (isYukon) {
        // Iron corner straps on slate pier
        const strapGeo = new THREE.BoxGeometry(0.27, 0.04, 0.27);
        for (const sy of [0.22, 0.85]) {
          const st = new THREE.Mesh(strapGeo, castIronMat);
          st.position.y = sy;
          lg.add(st);
        }
        levelDisposables.push(strapGeo);
      }

      const lecternTop = new THREE.Group();
      lecternTop.position.set(0, 1.06, 0);
      lecternTop.rotation.x = 0.28;

      const deskSlope = new THREE.Mesh(deskSlopeGeo, bodyMat);
      const bookCover = new THREE.Mesh(bookCoverGeo, isYukon ? castIronMat : darkWalnutMat);
      bookCover.position.set(-0.04, 0.036, 0.01);
      const bookPages = new THREE.Mesh(bookPagesGeo, ledgerMat);
      bookPages.position.set(-0.04, 0.05, 0.01);
      const seal = new THREE.Mesh(sealGeo, isYukon ? yukonCryoBlueMat : sealMat);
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

    // Helper: Reserve-Specific Lodge Dining / Strategy Table with Chairs
    const addDiningGroup = (tx: number, tz: number, isBanquet: boolean) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);

      const topGeo = isBanquet
        ? isTianShan
          ? new THREE.CylinderGeometry(0.95, 0.95, 0.07, 12)
          : new THREE.BoxGeometry(1.18, 0.08, 2.05)
        : isYukon
          ? new THREE.CylinderGeometry(0.76, 0.76, 0.08, 8)
          : new THREE.CylinderGeometry(0.76, 0.76, 0.08, 16);
      const topMat = isYukon ? materials.frostTimber : isTianShan ? safariRosewoodMat : materials.cedarWood;
      const baseMat = isYukon ? yukonSlateMat : isTianShan ? safariBambooMat : materials.pineBark;
      const chairSeatMat = isTianShan ? safariRattanMat : topMat;

      const top = new THREE.Mesh(topGeo, topMat);
      top.position.y = 0.76;
      const pedGeo = isBanquet && !isTianShan
        ? new THREE.BoxGeometry(0.18, 0.74, 1.1)
        : new THREE.CylinderGeometry(0.14, 0.24, 0.74, isYukon ? 8 : 10);
      const ped = new THREE.Mesh(pedGeo, baseMat);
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
        ? isTianShan
          ? [
              [-0.95, -0.45, Math.PI * 0.42],
              [-0.95, 0.45, Math.PI * 0.58],
              [0.95, 0, -Math.PI * 0.5],
            ]
          : [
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
        const seat = new THREE.Mesh(chairSeatGeo, chairSeatMat);
        seat.position.y = 0.44;
        const back = new THREE.Mesh(chairBackGeo, isTianShan ? safariRosewoodMat : topMat);
        back.position.set(0, 0.68, -0.18);
        ch.add(seat, back);
        for (const [lx, lz] of [
          [-0.16, -0.16],
          [0.16, -0.16],
          [-0.16, 0.16],
          [0.16, 0.16],
        ]) {
          const cl = new THREE.Mesh(chairLegGeo, baseMat);
          cl.position.set(lx, 0.22, lz);
          ch.add(cl);
        }
        tg.add(ch);
      }

      roomContent.add(tg);
      levelDisposables.push(topGeo, pedGeo, mapGeo, chairSeatGeo, chairBackGeo, chairLegGeo);
      obstacles.push({ x: tx, z: tz, radius: isBanquet ? 1.25 : 1.05 });
    };

    // Helper: Reserve-Specific Rifle Display Rack
    const addGunRack = (rx: number, rz: number, rotY: number, gunCount = 2) => {
      const rg = new THREE.Group();
      rg.position.set(rx, 0, rz);
      rg.rotation.y = rotY;
      const halfSpan = gunCount >= 3 ? 0.56 : 0.42;

      if (isYukon) {
        // Heavy slate plinth & frosted-birch vertical upright stand with steel clamps
        const baseGeo = new THREE.BoxGeometry(halfSpan * 2 + 0.18, 0.14, 0.34);
        const postGeo = new THREE.BoxGeometry(0.08, 1.48, 0.12);
        const railGeo = new THREE.BoxGeometry(halfSpan * 2 + 0.12, 0.08, 0.16);
        const base = new THREE.Mesh(baseGeo, yukonSlateMat);
        base.position.y = 0.07;
        const rail = new THREE.Mesh(railGeo, castIronMat);
        rail.position.y = 1.08;
        rg.add(base, rail);
        for (const sx of [-halfSpan, halfSpan]) {
          const p = new THREE.Mesh(postGeo, materials.frostTimber);
          p.position.set(sx, 0.8, 0);
          rg.add(p);
        }
        levelDisposables.push(baseGeo, postGeo, railGeo);
      } else if (isTianShan) {
        // Bundled bamboo tripod-frame & rosewood base rifle rack with brass bands
        const baseGeo = new THREE.BoxGeometry(halfSpan * 2 + 0.14, 0.1, 0.3);
        const poleGeo = new THREE.CylinderGeometry(0.034, 0.04, 1.54, 7);
        const crossGeo = new THREE.CylinderGeometry(0.03, 0.03, halfSpan * 2 + 0.18, 7);
        crossGeo.rotateZ(Math.PI / 2);
        const base = new THREE.Mesh(baseGeo, safariRosewoodMat);
        base.position.y = 0.05;
        const cross = new THREE.Mesh(crossGeo, safariBambooMat);
        cross.position.y = 1.28;
        rg.add(base, cross);
        for (const sx of [-halfSpan, halfSpan]) {
          const p = new THREE.Mesh(poleGeo, safariBambooMat);
          p.position.set(sx, 0.78, 0);
          rg.add(p);
        }
        levelDisposables.push(baseGeo, poleGeo, crossGeo);
      } else {
        const rackPostCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-halfSpan, 0, 0),
          new THREE.Vector3(-halfSpan, 1.48, 0),
          new THREE.Vector3(halfSpan, 1.48, 0),
          new THREE.Vector3(halfSpan, 0, 0),
        ]);
        const rackGeo = new THREE.TubeGeometry(rackPostCurve, 10, 0.04, 6, false);
        rg.add(new THREE.Mesh(rackGeo, materials.cedarWood));
        levelDisposables.push(rackGeo);
      }

      const offsets = gunCount >= 3 ? [-0.32, 0, 0.32] : [-0.18, 0.18];
      for (const gx of offsets) {
        const stkShape = new THREE.Shape();
        stkShape.moveTo(-0.06, 0);
        stkShape.lineTo(0.06, 0);
        stkShape.lineTo(0.04, 0.65);
        stkShape.lineTo(-0.04, 0.65);
        stkShape.closePath();
        const stkGeo = new THREE.ExtrudeGeometry(stkShape, { depth: 0.045, bevelEnabled: false });
        const stk = new THREE.Mesh(stkGeo, isTianShan ? safariRosewoodMat : materials.rifleStock);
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

    // Safari Helper: Copper & Iron Braai Charcoal Brazier (for Safari Lv 1 Tent & Lv 2 Rondavel)
    const addSafariBraaiBrazier = (bx: number, bz: number) => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      const padGeo = new THREE.CylinderGeometry(0.72, 0.78, 0.08, 12);
      const pad = new THREE.Mesh(padGeo, safariKopjeMat);
      pad.position.y = 0.04;
      const legGeo = new THREE.CylinderGeometry(0.025, 0.02, 0.42, 6);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const l = new THREE.Mesh(legGeo, castIronMat);
        l.position.set(Math.cos(a) * 0.34, 0.24, Math.sin(a) * 0.34);
        l.rotation.z = -Math.cos(a) * 0.2;
        l.rotation.x = Math.sin(a) * 0.2;
        bg.add(l);
      }
      const bowlGeo = new THREE.CylinderGeometry(0.46, 0.28, 0.26, 14);
      const bowl = new THREE.Mesh(bowlGeo, castIronMat);
      bowl.position.y = 0.44;
      const rimGeo = new THREE.TorusGeometry(0.46, 0.035, 8, 18);
      rimGeo.rotateX(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, materials.brassAccent);
      rim.position.y = 0.57;
      const coalGeo = new THREE.DodecahedronGeometry(0.11, 0);
      coalGeo.scale(1.2, 0.55, 1.1);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const coal = new THREE.Mesh(coalGeo, emberMat);
        coal.position.set(Math.cos(a) * 0.16, 0.55, Math.sin(a) * 0.16);
        bg.add(coal);
        emberMeshes.push(coal);
      }
      const fShape = new THREE.Shape();
      fShape.moveTo(0, 0);
      fShape.quadraticCurveTo(0.14, 0.15, 0.05, 0.38);
      fShape.quadraticCurveTo(0, 0.52, -0.05, 0.38);
      fShape.quadraticCurveTo(-0.14, 0.15, 0, 0);
      const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.028, bevelEnabled: false });
      for (let f = 0; f < 3; f++) {
        const fm = new THREE.Mesh(fGeo, materials.fireGlow);
        fm.position.set((f - 1) * 0.09, 0.54, 0);
        fm.rotation.y = f * 0.7;
        bg.add(fm);
        flameMeshes.push(fm);
      }
      bg.add(pad, bowl, rim);
      roomContent.add(bg);
      levelDisposables.push(padGeo, legGeo, bowlGeo, rimGeo, coalGeo, fGeo);
      hearthLight.position.set(bx, 0.85, bz);
      hearthLight.intensity = targetHearthIntensity;
      obstacles.push({ x: bx, z: bz, radius: 0.82 });
    };

    // Safari Helper: Brass & Woven-Bead Hanging Safari Chandelier
    const addSafariChandelier = (cx: number, cy: number, cz: number, scale = 1.0) => {
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      const chainGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.45, 6);
      const chain = new THREE.Mesh(chainGeo, materials.brassAccent);
      chain.position.y = 0.72;
      const ringGeo = new THREE.TorusGeometry(0.72 * scale, 0.05 * scale, 8, 20);
      ringGeo.rotateX(Math.PI / 2);
      const ring = new THREE.Mesh(ringGeo, safariAcaciaMat);
      const innerRingGeo = new THREE.TorusGeometry(0.38 * scale, 0.03 * scale, 6, 16);
      innerRingGeo.rotateX(Math.PI / 2);
      const innerRing = new THREE.Mesh(innerRingGeo, materials.brassAccent);
      innerRing.position.y = 0.12;
      cg.add(chain, ring, innerRing);
      const shadeGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.16, 10);
      const glowGeo = new THREE.SphereGeometry(0.048, 8, 8);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const lx = Math.cos(ang) * 0.72 * scale;
        const lz = Math.sin(ang) * 0.72 * scale;
        const sh = new THREE.Mesh(shadeGeo, safariLimewashMat);
        sh.position.set(lx, 0.08, lz);
        const gl = new THREE.Mesh(glowGeo, materials.fireGlow);
        gl.position.set(lx, -0.01, lz);
        cg.add(sh, gl);
        if (i % 2 === 0) {
          addBeam(
            new THREE.Vector3(cx, cy + 0.12, cz),
            new THREE.Vector3(cx + lx, cy, cz + lz),
            0.018,
            materials.brassAccent
          );
        }
      }
      roomContent.add(cg);
      levelDisposables.push(chainGeo, ringGeo, innerRingGeo, shadeGeo, glowGeo);
    };

    const layoutResult = buildAllReserveInteriors({
      reserveId: currentReserveId,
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
      activeSunrooms,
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
      addFireplace: (fx, fz, rotY, scaleW = 1, chimneyH = wallH, tier = level) =>
        addFireplace(fx, fz, rotY, scaleW, chimneyH, tier),
      addSafariBraaiBrazier,
      makeAccentRugTexture,
    });
    doorPos = layoutResult.doorPos;
    const plaqueSlots = layoutResult.plaqueSlots;
    const pedestalSlots = layoutResult.pedestalSlots;

    // Prevent downstairs furniture/decor without explicit vertical bounds from blocking mezzanine movement
    if (activeMezzanines.length > 0) {
      const lowestMezY = Math.min(...activeMezzanines.map((m) => m.floorY));
      for (const obs of obstacles) {
        if (obs.minY === undefined && obs.maxY === undefined) {
          obs.maxY = lowestMezY - 0.35;
        }
      }
    }

    const houseSpec = getHouseUpgrade(level, currentReserveId);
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
      const riserPad = slot.riserH ?? 0;
      if (riserPad > 0.005) {
        const riserH = riserPad + 0.004;
        const riserGeo = new THREE.CylinderGeometry(0.61, 0.64, riserH, 16);
        const riserMesh = new THREE.Mesh(riserGeo, darkWalnutMat);
        riserMesh.position.set(slot.x, slot.y - riserPad + riserH * 0.5, slot.z);
        riserMesh.receiveShadow = true;
        riserMesh.castShadow = true;
        roomContent.add(riserMesh);
        levelDisposables.push(riserGeo);
      }
      obstacles.push({
        x: slot.x,
        z: slot.z,
        radius: 0.62,
        minY: slot.y - 0.2,
        maxY: slot.y + 1.8,
        jumpClearY: slot.y + 0.42,
      });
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
    clampPlayerPos: (playerX: number, playerZ: number) => {
      const clampMain = (x: number, z: number) => ({
        x: THREE.MathUtils.clamp(x, -roomHalfW, roomHalfW),
        z: THREE.MathUtils.clamp(z, -roomHalfD, roomHalfD),
      });
      if (activeSunrooms.length === 0) return clampMain(playerX, playerZ);

      // Union of: (1) Main Room box, (2) Sunroom Archway corridor, (3) Octagonal Sunroom disk
      const sr = activeSunrooms[0];
      const inMain =
        playerX >= -roomHalfW &&
        playerX <= roomHalfW &&
        playerZ >= -roomHalfD &&
        playerZ <= roomHalfD;
      if (inMain) return { x: playerX, z: playerZ };

      const corrMinX = roomHalfW - 0.12;
      const corrMaxX = sr.cx + 0.25;
      const corrHalfW = Math.max(0.55, sr.doorHalfW - 0.36);
      const inCorr =
        playerX >= corrMinX &&
        playerX <= corrMaxX &&
        Math.abs(playerZ - sr.doorZ) <= corrHalfW;
      if (inCorr) return { x: playerX, z: playerZ };

      const srMaxR = Math.max(1.0, sr.radius - 0.52);
      const dxS = playerX - sr.cx;
      const dzS = playerZ - sr.cz;
      const dS = Math.hypot(dxS, dzS);
      if (dS <= srMaxR && playerX >= roomFullHalfW - 0.25) {
        return { x: playerX, z: playerZ };
      }

      // Project onto nearest valid point across all 3 regions for silky-smooth sliding
      const cMain = clampMain(playerX, playerZ);
      const cCorr = {
        x: THREE.MathUtils.clamp(playerX, corrMinX, corrMaxX),
        z: THREE.MathUtils.clamp(playerZ, sr.doorZ - corrHalfW, sr.doorZ + corrHalfW),
      };
      const invS = dS > 0.001 ? srMaxR / dS : 0;
      const cDisk = {
        x: Math.max(roomFullHalfW - 0.2, dS > srMaxR ? sr.cx + dxS * invS : playerX),
        z: dS > srMaxR ? sr.cz + dzS * invS : playerZ,
      };
      const dMain = Math.hypot(playerX - cMain.x, playerZ - cMain.z);
      const dCorr = Math.hypot(playerX - cCorr.x, playerZ - cCorr.z);
      const dDisk = Math.hypot(playerX - cDisk.x, playerZ - cDisk.z);
      if (dCorr <= dMain && dCorr <= dDisk) return cCorr;
      if (dDisk <= dMain) return cDisk;
      return cMain;
    },
    getCeilingHeightAt: (playerX: number, playerZ: number) => {
      for (const sr of activeSunrooms) {
        if (playerX > roomFullHalfW - 0.15) {
          const d = Math.hypot(playerX - sr.cx, playerZ - sr.cz);
          const t = Math.min(1, d / Math.max(0.5, sr.radius));
          return Math.max(2.1, THREE.MathUtils.lerp(sr.roofPeakY, sr.roofBaseY, t));
        }
      }
      const t = Math.min(1, Math.abs(playerX) / Math.max(0.5, roomFullHalfW));
      const eaveH = roomIsAFrame ? 0.6 : roomWallH;
      return Math.max(1.9, THREE.MathUtils.lerp(roomPeakH, eaveH, t));
    },
    getBedInfo: () => ({
      x: bedPos.x,
      z: bedPos.z,
      rotY: bedRotY,
      isCanopy: bedIsCanopy,
    }),
    getObstacles: (currentY?: number, jumpOffsetY = 0) => {
      if (currentY === undefined) return obstacles;
      const effectiveY = currentY + Math.max(0, jumpOffsetY);
      return obstacles.filter((obs) => {
        if (obs.minY !== undefined && currentY < obs.minY) return false;
        if (obs.maxY !== undefined && currentY > obs.maxY) return false;
        if (obs.jumpClearY !== undefined && jumpOffsetY > 0 && effectiveY >= obs.jumpClearY) {
          return false;
        }
        return true;
      });
    },
    getWalkableY: (playerX: number, playerZ: number, currentY = 0) => {
      for (const s of activeStairs) {
        if (s.axis === 'x' && s.xStart !== undefined && s.xEnd !== undefined) {
          const zMin = s.minZ ?? Math.min(s.zStart, s.zEnd);
          const zMax = s.maxZ ?? Math.max(s.zStart, s.zEnd);
          const xMin = Math.min(s.xStart, s.xEnd);
          const xMax = Math.max(s.xStart, s.xEnd);
          if (playerZ >= zMin && playerZ <= zMax && playerX >= xMin && playerX <= xMax) {
            const t = THREE.MathUtils.clamp((playerX - s.xStart) / (s.xEnd - s.xStart), 0, 1);
            return THREE.MathUtils.lerp(s.yStart, s.yEnd, t);
          }
        } else if (playerX >= s.minX && playerX <= s.maxX) {
          const zMin = Math.min(s.zStart, s.zEnd);
          const zMax = Math.max(s.zStart, s.zEnd);
          if (playerZ >= zMin && playerZ <= zMax) {
            const t = THREE.MathUtils.clamp((playerZ - s.zStart) / (s.zEnd - s.zStart), 0, 1);
            return THREE.MathUtils.lerp(s.yStart, s.yEnd, t);
          }
        }
      }
      for (const m of activeMezzanines) {
        if (playerX >= m.minX && playerX <= m.maxX && playerZ >= m.minZ && playerZ <= m.maxZ) {
          if (currentY > m.floorY * 0.45) {
            return m.floorY;
          }
        }
      }
      for (const sr of activeSunrooms) {
        if (
          playerX > roomFullHalfW - 0.15 &&
          Math.hypot(playerX - sr.cx, playerZ - sr.cz) <= sr.radius
        ) {
          return sr.floorY;
        }
      }
      return 0;
    },
    checkInteraction: (playerX, playerZ, playerY = 0) => {
      if (playerY > 1.5) return null;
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
