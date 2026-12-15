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
        ? 10.6
        : level === 2
          ? 13.4
          : level === 3
            ? 16.4
            : level === 4
              ? 19.6
              : level === 5
                ? 24.0
                : level === 6
                  ? 28.0
                  : 30.0
      : isTianShan
        ? level === 1
          ? 10.8
          : level === 2
            ? 13.8
            : level === 3
              ? 16.6
              : 20.0
        : isYukon
          ? level === 1
            ? 12.0
            : level === 2
              ? 13.8
              : level === 3
                ? 16.8
                : 19.8
          : level === 1
            ? 10.2
            : level === 2
              ? 12.8
              : level === 3
                ? 16.0
                : 19.4;
    const depth = isThunderhead
      ? level === 1
        ? 11.4
        : level === 2
          ? 13.8
          : level === 3
            ? 16.4
            : level === 4
              ? 18.6
              : level === 5
                ? 19.2
                : level === 6
                  ? 20.4
                  : 24.0
      : isTianShan
        ? level === 1
          ? 12.0
          : level === 2
            ? 13.8
            : level === 3
              ? 16.4
              : 18.6
        : isYukon
          ? level === 1
            ? 12.0
            : level === 2
              ? 13.4
              : level === 3
                ? 16.4
                : 18.4
          : level === 1
            ? 11.4
            : level === 2
              ? 13.4
              : level === 3
                ? 16.0
                : 18.0;
    const wallH = isThunderhead
      ? level === 1
        ? 2.4
        : level === 2
          ? 3.5
          : level === 3
            ? 4.2
            : level === 4
              ? 4.9
              : level === 5
                ? 5.2
                : level === 6
                  ? 5.4
                  : 5.6
      : isTianShan
        ? level === 1
          ? 2.35
          : level === 2
            ? 3.15
            : level === 3
              ? 4.1
              : 4.95
        : isYukon
          ? level === 1
            ? 2.15
            : level === 2
              ? 1.75
              : level === 3
                ? 4.25
                : 4.9
          : level === 1
            ? 2.25
            : level === 2
              ? 3.45
              : level === 3
                ? 4.2
                : 4.9;
    const peakH = isThunderhead
      ? level === 1
        ? 4.6
        : level === 2
          ? 5.9
          : level === 3
            ? 7.0
            : level === 4
              ? 8.0
              : level === 5
                ? 8.4
                : level === 6
                  ? 8.8
                  : 9.4
      : isTianShan
        ? level === 1
          ? 4.4
          : level === 2
            ? 6.3
            : level === 3
              ? 7.0
              : 8.3
        : isYukon
          ? level === 1
            ? 5.0
            : level === 2
              ? 6.45
              : level === 3
                ? 7.1
                : 8.1
          : level === 1
            ? 4.45
            : level === 2
              ? 5.95
              : level === 3
                ? 7.0
                : 7.9;

    roomHalfW =
      isTianShan && level === 2
        ? 5.4
        : isYukon && level === 1
          ? 4.6
          : width * 0.45;
    roomHalfD =
      isTianShan && level === 2
        ? 5.4
        : isYukon && level === 1
          ? 4.6
          : depth * 0.44;
    const hw = width * 0.5;
    const hd = depth * 0.5;

    // 1. Floor Platform (Octagonal deck for Yukon Lv1 Dome, Circular tile for Safari Lv2 Rondavel, plank/tile for others)
    if (isTianShan && level === 2) {
      const rondavelFloorGeo = new THREE.CylinderGeometry(7.35, 7.45, 0.16, 28);
      const rFloor = new THREE.Mesh(rondavelFloorGeo, safariFloorMat);
      rFloor.position.y = -0.08;
      rFloor.receiveShadow = true;
      roomContent.add(rFloor);
      levelDisposables.push(rondavelFloorGeo);
    } else if (isYukon && level === 1) {
      const domeFloorGeo = new THREE.CylinderGeometry(6.8, 6.9, 0.16, 8);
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

    // 2. Architectural Shell & Floorplan per Level
    if (isThunderhead) {
      // THUNDERHEAD PEAKS LEVELS 1..7 INTERIORS (Levels 5..7 feature Layton Lake Multi-Room Trophy Wings!)
      const thWallMat = level === 1 ? yukonDomeInnerMat : level <= 3 ? materials.cedarWood : darkWalnutMat;
      if (level === 1) {
        // THUNDERHEAD LV 1: Storm-Braced Cragside Coastal Outpost Tent
        const skirtH = 0.72;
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
        const lowerH = level >= 4 ? 1.65 : 1.05;
        const fbStoneGeo = new THREE.BoxGeometry(width - 0.1, lowerH, 0.28);
        const lrStoneGeo = new THREE.BoxGeometry(0.28, lowerH, depth - 0.1);
        const bs = new THREE.Mesh(fbStoneGeo, materials.stoneHearth);
        bs.position.set(0, lowerH * 0.5, -hd + 0.14);
        const fs = new THREE.Mesh(fbStoneGeo, materials.stoneHearth);
        fs.position.set(0, lowerH * 0.5, hd - 0.14);
        const ls = new THREE.Mesh(lrStoneGeo, materials.stoneHearth);
        ls.position.set(-hw + 0.14, lowerH * 0.5, 0);
        const rs = new THREE.Mesh(lrStoneGeo, materials.stoneHearth);
        rs.position.set(hw - 0.14, lowerH * 0.5, 0);
        roomContent.add(bs, fs, ls, rs);

        const upH = wallH - lowerH;
        const fbUpGeo = new THREE.BoxGeometry(width - 0.1, upH, 0.24);
        const lrUpGeo = new THREE.BoxGeometry(0.24, upH, depth - 0.1);
        const bu = new THREE.Mesh(fbUpGeo, thWallMat);
        bu.position.set(0, lowerH + upH * 0.5, -hd + 0.12);
        const fu = new THREE.Mesh(fbUpGeo, thWallMat);
        fu.position.set(0, lowerH + upH * 0.5, hd - 0.12);
        const lu = new THREE.Mesh(lrUpGeo, thWallMat);
        lu.position.set(-hw + 0.12, lowerH + upH * 0.5, 0);
        const ru = new THREE.Mesh(lrUpGeo, thWallMat);
        ru.position.set(hw - 0.12, lowerH + upH * 0.5, 0);
        roomContent.add(bu, fu, lu, ru);
        levelDisposables.push(fbStoneGeo, lrStoneGeo, fbUpGeo, lrUpGeo);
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

      // Partitioned Layton Lake Multi-Room Interior Archway Wings (Lv 5..7)
      const addPartitionWingWall = (px: number, zStart: number, zEnd: number, doorGapHalf = 1.65) => {
        const wallHLocal = wallH - 0.2;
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
        for (let z = zStart + 0.45; z <= -doorGapHalf - 0.35; z += 0.8) {
          obstacles.push({ x: px, z, radius: 0.42 });
        }
        for (let z = doorGapHalf + 0.35; z <= zEnd - 0.45; z += 0.8) {
          obstacles.push({ x: px, z, radius: 0.42 });
        }
      };

      const doorW = level >= 3 ? 2.2 : 1.85;
      const doorGeo = new THREE.BoxGeometry(doorW, level >= 3 ? 2.65 : 2.35, 0.14);
      const doorMesh = new THREE.Mesh(doorGeo, darkWalnutMat);
      doorMesh.position.set(0, level >= 3 ? 1.325 : 1.175, hd - 0.22);
      const handleGeo = new THREE.TorusGeometry(0.08, 0.02, 8, 12);
      const handle = new THREE.Mesh(handleGeo, materials.brassAccent);
      handle.position.set(doorW * 0.36, 1.22, hd - 0.3);
      roomContent.add(doorMesh, handle);
      levelDisposables.push(doorGeo, handleGeo);

      for (const wz of [-hd * 0.42, hd * 0.42]) {
        [-hw + 0.2, hw - 0.2].forEach((wx, idx) => {
          const winGeo = new THREE.PlaneGeometry(1.75, 1.35);
          winGeo.rotateY(idx === 0 ? Math.PI / 2 : -Math.PI / 2);
          const win = new THREE.Mesh(winGeo, windowDayMat);
          win.position.set(wx, 2.25, wz);
          roomContent.add(win);
          windowMeshes.push(win);
          levelDisposables.push(winGeo);
        });
      }

      if (level === 1) {
        addPotbellyStove(-hw + 1.5, hd - 1.8);
        addBed(hw - 1.75, -hd + 2.2, 0, 1);
        addChest(-hw + 1.6, -hd + 1.7, 0.3, 1);
        addDesk(hw - 1.65, hd * 0.2, -Math.PI * 0.5);
        addGunRack(-hw + 1.55, 0.1, Math.PI * 0.5, 2);
        lanternLight.position.set(0, peakH - 0.5, 0);
      } else if (level === 2) {
        addFireplace(-hw + 1.35, -hd + 1.35, 0.78, 1.0, wallH + 0.6, 2);
        addBed(hw - 2.0, -hd + 2.4, -Math.PI * 0.5, 2);
        addChest(0.8, -hd + 1.3, 0, 2);
        addReloadingBench(-hw + 1.35, 0.2, Math.PI * 0.5);
        addDesk(-hw + 1.35, hd * 0.45, Math.PI * 0.5);
        addGunRack(hw - 1.35, hd * 0.45, -Math.PI * 0.42, 2);
        lanternLight.position.set(0, wallH - 0.45, 0.4);
      } else if (level === 3) {
        addFireplace(0, -hd + 0.26, 0, 1.25, wallH + 0.8, 3);
        addChandelier(0, wallH - 0.65, 0.35, 1.15, true);
        addBed(-hw + 2.0, -hd + 2.6, Math.PI * 0.5, 3);
        addChest(hw - 1.8, -hd + 1.6, -0.35, 3);
        addReloadingBench(hw - 1.4, -1.2, -Math.PI * 0.5);
        addDesk(hw - 1.4, 2.2, -Math.PI * 0.5);
        addDiningGroup(-hw + 2.5, 2.4, false);
        addWildlifeTrackerTable(0, 1.4, 0);
        addGunRack(hw - 1.4, hd - 1.8, -Math.PI * 0.4, 3);
        lanternLight.position.set(0, wallH - 0.35, 0.5);
      } else if (level === 4) {
        addFireplace(0, -hd + 0.3, 0, 1.45, wallH + 1.0, 4);
        addChandelier(0, wallH - 0.6, -2.2, 1.3, true);
        addChandelier(0, wallH - 0.6, 2.2, 1.2, true);
        addBed(-hw + 2.2, -hd + 3.0, Math.PI * 0.5, 4);
        addChest(hw - 1.8, -hd + 1.8, -0.4, 4);
        addEstateLedgerStand(-hw + 1.7, 0.6, Math.PI * 0.5);
        addDesk(-hw + 1.7, hd - 2.6, Math.PI * 0.5);
        addReloadingBench(hw - 1.6, -0.8, -Math.PI * 0.5);
        addDiningGroup(hw - 2.6, 2.6, true);
        addWildlifeTrackerTable(0, 0.8, 0);
        addGunRack(hw - 1.6, hd - 1.9, -Math.PI * 0.38, 3);
        lanternLight.position.set(0, wallH - 0.35, 1.8);
      } else {
        // LEVELS 5, 6, 7: LAYTON-STYLE MULTI-ROOM PALACE WITH DEDICATED TROPHY WINGS
        const eastWingX = level === 5 ? 3.2 : 4.6;
        addPartitionWingWall(eastWingX, -hd + 0.2, hd - 0.2, 1.85);
        if (level >= 6) {
          addPartitionWingWall(-4.6, -hd + 0.2, hd - 0.2, 1.85);
        }
        if (level >= 7) {
          // North Aurora Observatory Skylight Dome & Wing Archway Columns
          const obsGlassGeo = new THREE.CircleGeometry(3.8, 12);
          obsGlassGeo.rotateX(Math.PI * 0.5);
          const obsGlass = new THREE.Mesh(obsGlassGeo, windowDayMat);
          obsGlass.position.set(0, peakH - 0.45, -2.5);
          roomContent.add(obsGlass);
          windowMeshes.push(obsGlass);
          levelDisposables.push(obsGlassGeo);
        }

        addFireplace(0, -hd + 0.32, 0, 1.65, wallH + 1.2, 4);
        addChandelier(0, wallH - 0.65, -2.4, 1.4, true);
        addChandelier(0, wallH - 0.65, 2.4, 1.3, true);
        addChandelier(eastWingX + 4.2, wallH - 0.75, 0, 1.25, true);
        if (level >= 6) {
          addChandelier(-eastWingX - 4.2, wallH - 0.75, 0, 1.25, true);
        }

        const runnerGeo = new THREE.PlaneGeometry(4.2, depth - 3.2);
        runnerGeo.rotateX(-Math.PI * 0.5);
        const runner = new THREE.Mesh(runnerGeo, rugMat);
        runner.position.set(0, 0.02, 0.25);
        const wingCarpetGeo = new THREE.PlaneGeometry(6.2, depth - 4.0);
        wingCarpetGeo.rotateX(-Math.PI * 0.5);
        const eastCarpet = new THREE.Mesh(wingCarpetGeo, rugMat);
        eastCarpet.position.set((eastWingX + hw) * 0.5, 0.02, 0);
        roomContent.add(runner, eastCarpet);
        levelDisposables.push(runnerGeo, wingCarpetGeo);
        if (level >= 6) {
          const westCarpet = new THREE.Mesh(wingCarpetGeo, rugMat);
          westCarpet.position.set((-eastWingX - hw) * 0.5, 0.02, 0);
          roomContent.add(westCarpet);
        }

        if (level === 5) {
          addBed(-hw + 2.2, -hd + 3.0, Math.PI * 0.5, 4);
          addChest(-hw + 2.0, -hd + 6.4, Math.PI * 0.5, 4);
          addDesk(-hw + 1.8, hd - 2.6, Math.PI * 0.5);
          addEstateLedgerStand(-2.6, 2.8, Math.PI * 0.5);
          addReloadingBench(2.1, -2.6, -Math.PI * 0.5);
          addDiningGroup(-2.4, -2.2, true);
          addWildlifeTrackerTable(0, 1.6, 0);
          addGunRack(2.1, 3.2, -Math.PI * 0.5, 3);
        } else {
          // Lv 6 & 7: Dedicated West Armory & Master Quarters + Central Great Hall + Dedicated East Sovereign Trophy Wing
          addBed(-hw + 2.2, -hd + 3.2, Math.PI * 0.5, 4);
          addChest(-hw + 2.0, 0.2, Math.PI * 0.5, 4);
          addReloadingBench(-hw + 1.8, hd - 3.2, Math.PI * 0.5);
          addGunRack(-5.6, -2.8, -Math.PI * 0.5, 3);
          addGunRack(-5.6, 2.8, -Math.PI * 0.5, 3);
          addDesk(-3.2, hd - 2.8, 0);
          addEstateLedgerStand(-3.2, 1.8, Math.PI * 0.5);
          addDiningGroup(3.0, 2.8, true);
          addWildlifeTrackerTable(0, 1.2, 0);
        }
        lanternLight.position.set(0, wallH - 0.35, 2.0);
      }
    } else if (isTianShan) {
      // AFRICAN SAFARI LEVELS 1..4 INTERIORS (Completely Distinct Shells, Architecture & Floorplans!)
      if (level === 1) {
        // SAFARI LV 1: Crisp Pitched A-Ridge Canvas Bush Camp Tent + Olive Storm-Fly Trim + Acacia Pole Frame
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
          const flapGeo = new THREE.BoxGeometry(0.86, 2.25, 0.06);
          const flap = new THREE.Mesh(flapGeo, safariOliveTrimMat);
          flap.position.set(side * 0.48, 1.12, hd - 0.09);
          roomContent.add(flap);
          levelDisposables.push(flapGeo);
        });

        for (const wz of [-1.2, 1.4]) {
          [-hw + 0.08, hw - 0.08].forEach((wx, idx) => {
            const winGeo = new THREE.PlaneGeometry(1.35, 0.82);
            winGeo.rotateY(idx === 0 ? Math.PI / 2 : -Math.PI / 2);
            const win = new THREE.Mesh(winGeo, windowDayMat);
            win.position.set(wx, 1.38, wz);
            roomContent.add(win);
            windowMeshes.push(win);
            levelDisposables.push(winGeo);
          });
        }

        addBeam(new THREE.Vector3(0, peakH - 0.08, -hd), new THREE.Vector3(0, peakH - 0.08, hd), 0.065, safariAcaciaMat);
        addBeam(new THREE.Vector3(0, 0, -hd + 0.1), new THREE.Vector3(0, peakH - 0.08, -hd + 0.1), 0.06, safariAcaciaMat);
        for (const rz of [-hd * 0.55, 0, hd * 0.55]) {
          addBeam(new THREE.Vector3(-hw + 0.06, 0, rz), new THREE.Vector3(-hw + 0.06, wallH, rz), 0.05, safariAcaciaMat);
          addBeam(new THREE.Vector3(hw - 0.06, 0, rz), new THREE.Vector3(hw - 0.06, wallH, rz), 0.05, safariAcaciaMat);
          addBeam(new THREE.Vector3(-hw + 0.06, wallH, rz), new THREE.Vector3(0, peakH - 0.08, rz), 0.045, safariAcaciaMat);
          addBeam(new THREE.Vector3(hw - 0.06, wallH, rz), new THREE.Vector3(0, peakH - 0.08, rz), 0.045, safariAcaciaMat);
        }

        const rugGeo = new THREE.PlaneGeometry(2.8, 3.8);
        rugGeo.rotateX(-Math.PI / 2);
        const rug = new THREE.Mesh(rugGeo, rugMat);
        rug.position.set(0, 0.02, 0.35);
        roomContent.add(rug);
        levelDisposables.push(rugGeo);

        // Safari Lv 1 Unique Layout: Cot + Mosquito Net Back-Right, Camp Locker Back-Left, Braai Front-Right, Desk Left, Gun Rack Right
        const cotX = hw * 0.54;
        const cotZ = -hd * 0.42;
        addBed(cotX, cotZ, 0, 1);
        const netCanopyGeo = new THREE.BoxGeometry(1.18, 0.04, 2.02);
        const netCanopy = new THREE.Mesh(netCanopyGeo, safariMosquitoNetMat);
        netCanopy.position.set(cotX, 1.88, cotZ);
        const netCurtainGeo = new THREE.BoxGeometry(1.16, 1.48, 0.02);
        const netBack = new THREE.Mesh(netCurtainGeo, safariMosquitoNetMat);
        netBack.position.set(cotX, 1.15, cotZ - 1.0);
        roomContent.add(netCanopy, netBack);
        for (const [px, pz] of [
          [-0.56, -0.98],
          [0.56, -0.98],
          [-0.56, 0.98],
          [0.56, 0.98],
        ]) {
          addBeam(
            new THREE.Vector3(cotX + px, 0.35, cotZ + pz),
            new THREE.Vector3(cotX + px, 1.9, cotZ + pz),
            0.022,
            safariAcaciaMat
          );
        }
        levelDisposables.push(netCanopyGeo, netCurtainGeo);

        addChest(-hw * 0.54, -hd * 0.44, 0.32, 1);
        addSafariBraaiBrazier(hw * 0.52, hd * 0.42);
        addDesk(-hw * 0.56, hd * 0.18, Math.PI * 0.5);
        addGunRack(hw * 0.62, 0.08, -Math.PI * 0.48, 2);
        lanternLight.position.set(0, peakH - 0.5, 0.25);
      } else if (level === 2) {
        // SAFARI LV 2: True Circular 12-Sided Limewashed Mudbrick & Kopje-Stone Makuti-Thatch Rondavel (~1.5x bigger)
        const r = 7.2;
        const skirtGeo = new THREE.CylinderGeometry(r - 0.02, r, 1.1, 28, 1, true);
        const skirt = new THREE.Mesh(skirtGeo, safariKopjeMat);
        skirt.position.y = 0.55;
        const upperWallGeo = new THREE.CylinderGeometry(r, r, wallH - 1.05, 28, 1, true);
        const upperWall = new THREE.Mesh(upperWallGeo, safariLimewashMat);
        upperWall.position.y = 1.05 + (wallH - 1.05) * 0.5;
        const dadoRingGeo = new THREE.TorusGeometry(r - 0.14, 0.065, 6, 28);
        dadoRingGeo.rotateX(Math.PI / 2);
        const dadoRing = new THREE.Mesh(dadoRingGeo, safariBambooMat);
        dadoRing.position.y = 1.12;
        const coneGeo = new THREE.ConeGeometry(r + 0.18, peakH - wallH + 0.18, 28, 1, false);
        const cone = new THREE.Mesh(coneGeo, safariMakutiMat);
        cone.position.y = wallH + (peakH - wallH) * 0.5;
        roomContent.add(skirt, upperWall, dadoRing, cone);
        levelDisposables.push(skirtGeo, upperWallGeo, dadoRingGeo, coneGeo);

        const hubGeo = new THREE.TorusGeometry(0.55, 0.085, 8, 18);
        hubGeo.rotateX(Math.PI / 2);
        const hub = new THREE.Mesh(hubGeo, safariAcaciaMat);
        hub.position.y = peakH - 0.32;
        roomContent.add(hub);
        levelDisposables.push(hubGeo);
        for (let p = 0; p < 12; p++) {
          const ang = (p / 12) * Math.PI * 2;
          addBeam(
            new THREE.Vector3(Math.cos(ang) * (r - 0.16), 0, Math.sin(ang) * (r - 0.16)),
            new THREE.Vector3(Math.cos(ang) * (r - 0.16), wallH, Math.sin(ang) * (r - 0.16)),
            0.08,
            safariAcaciaMat
          );
          addBeam(
            new THREE.Vector3(Math.cos(ang) * (r - 0.16), wallH, Math.sin(ang) * (r - 0.16)),
            new THREE.Vector3(Math.cos(ang) * 0.5, peakH - 0.28, Math.sin(ang) * 0.5),
            0.065,
            safariAcaciaMat
          );
        }

        // Hanging Beaded Brass Rondavel Pendant Chandelier
        addSafariChandelier(0, peakH - 1.75, 0, 1.05);

        for (const side of [-1, 1]) {
          const winGeo = new THREE.PlaneGeometry(1.6, 1.15);
          winGeo.rotateY(side === -1 ? Math.PI / 2 : -Math.PI / 2);
          const win = new THREE.Mesh(winGeo, windowDayMat);
          win.position.set(side * (r - 0.25), 1.85, 0.3);
          roomContent.add(win);
          windowMeshes.push(win);
          levelDisposables.push(winGeo);
        }

        const rDoorGeo = new THREE.BoxGeometry(1.9, 2.45, 0.16);
        const rDoor = new THREE.Mesh(rDoorGeo, safariAcaciaMat);
        rDoor.position.set(0, 1.225, r - 0.28);
        const rHandleGeo = new THREE.TorusGeometry(0.08, 0.02, 8, 12);
        const rHandle = new THREE.Mesh(rHandleGeo, materials.brassAccent);
        rHandle.position.set(0.68, 1.24, r - 0.38);
        roomContent.add(rDoor, rHandle);
        levelDisposables.push(rDoorGeo, rHandleGeo);

        const rugGeo = new THREE.CircleGeometry(3.15, 28);
        rugGeo.rotateX(-Math.PI / 2);
        const rug = new THREE.Mesh(rugGeo, rugMat);
        rug.position.set(0, 0.02, -0.1);
        roomContent.add(rug);
        levelDisposables.push(rugGeo);

        const bhx = -3.85;
        const bhz = -3.85;
        const bhGroup = new THREE.Group();
        bhGroup.position.set(bhx, 0, bhz);
        bhGroup.rotation.y = Math.PI * 0.25;
        const bhBaseGeo = new THREE.BoxGeometry(1.65, 1.35, 1.0);
        const bhBase = new THREE.Mesh(bhBaseGeo, safariKopjeMat);
        bhBase.position.y = 0.675;
        const bhHoodGeo = new THREE.ConeGeometry(0.82, 1.25, 4);
        bhHoodGeo.rotateY(Math.PI * 0.25);
        const bhHood = new THREE.Mesh(bhHoodGeo, safariAcaciaMat);
        bhHood.position.y = 1.92;
        const bhFlueGeo = new THREE.CylinderGeometry(0.2, 0.24, 2.5, 8);
        const bhFlue = new THREE.Mesh(bhFlueGeo, castIronMat);
        bhFlue.position.y = 3.35;
        const bhFireGeo = new THREE.BoxGeometry(0.72, 0.45, 0.14);
        const bhFire = new THREE.Mesh(bhFireGeo, materials.fireGlow);
        bhFire.position.set(0, 0.45, 0.48);
        bhGroup.add(bhBase, bhHood, bhFlue, bhFire);
        const fShape = new THREE.Shape();
        fShape.moveTo(0, 0);
        fShape.quadraticCurveTo(0.15, 0.18, 0.05, 0.44);
        fShape.quadraticCurveTo(0, 0.6, -0.05, 0.44);
        fShape.quadraticCurveTo(-0.15, 0.18, 0, 0);
        const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
        for (let i = 0; i < 3; i++) {
          const fm = new THREE.Mesh(fGeo, materials.fireGlow);
          fm.position.set((i - 1) * 0.14, 0.36, 0.52);
          bhGroup.add(fm);
          flameMeshes.push(fm);
        }
        roomContent.add(bhGroup);
        levelDisposables.push(bhBaseGeo, bhHoodGeo, bhFlueGeo, bhFireGeo, fGeo);
        hearthLight.position.set(bhx + 0.85, 0.9, bhz + 0.85);
        hearthLight.intensity = targetHearthIntensity;
        obstacles.push({ x: bhx, z: bhz, radius: 1.15 });

        addDesk(-3.8, 2.0, Math.PI * 0.4);
        addReloadingBench(-4.0, -0.65, Math.PI * 0.5);
        addGunRack(3.5, 2.75, -Math.PI * 0.35, 2);

        addBed(3.6, -0.75, -Math.PI * 0.5, 2);
        addChest(2.8, -3.75, -0.55, 2);
        lanternLight.position.set(0, peakH - 1.2, 0);
      } else {
        // SAFARI LV 3 (Colonial Veranda Bungalow) & LV 4 (Serengeti Kopje-Stone Safari Manor)
        const lowerH = level === 4 ? 1.95 : 1.08;
        const lowerMat = level === 3 ? safariBambooMat : safariKopjeMat;
        const lowerFBGeo = new THREE.BoxGeometry(width - 0.1, lowerH, 0.28);
        const lowerLRGeo = new THREE.BoxGeometry(0.28, lowerH, depth - 0.1);
        const lb = new THREE.Mesh(lowerFBGeo, lowerMat);
        lb.position.set(0, lowerH * 0.5, -hd + 0.14);
        const lf = new THREE.Mesh(lowerFBGeo, lowerMat);
        lf.position.set(0, lowerH * 0.5, hd - 0.14);
        const ll = new THREE.Mesh(lowerLRGeo, lowerMat);
        ll.position.set(-hw + 0.14, lowerH * 0.5, 0);
        const lr = new THREE.Mesh(lowerLRGeo, lowerMat);
        lr.position.set(hw - 0.14, lowerH * 0.5, 0);
        roomContent.add(lb, lf, ll, lr);
        levelDisposables.push(lowerFBGeo, lowerLRGeo);

        const upperMat = level === 4 ? safariOchreMat : safariLimewashMat;
        const upperH = wallH - lowerH;
        const upperFBGeo = new THREE.BoxGeometry(width - 0.1, upperH, 0.24);
        const upperLRGeo = new THREE.BoxGeometry(0.24, upperH, depth - 0.1);
        const ub = new THREE.Mesh(upperFBGeo, upperMat);
        ub.position.set(0, lowerH + upperH * 0.5, -hd + 0.12);
        const uf = new THREE.Mesh(upperFBGeo, upperMat);
        uf.position.set(0, lowerH + upperH * 0.5, hd - 0.12);
        const ul = new THREE.Mesh(upperLRGeo, upperMat);
        ul.position.set(-hw + 0.12, lowerH + upperH * 0.5, 0);
        const ur = new THREE.Mesh(upperLRGeo, upperMat);
        ur.position.set(hw - 0.12, lowerH + upperH * 0.5, 0);
        roomContent.add(ub, uf, ul, ur);
        levelDisposables.push(upperFBGeo, upperLRGeo);

        for (const [p0, p1] of [
          [new THREE.Vector3(-hw, lowerH, -hd + 0.25), new THREE.Vector3(hw, lowerH, -hd + 0.25)],
          [new THREE.Vector3(-hw + 0.25, lowerH, -hd), new THREE.Vector3(-hw + 0.25, lowerH, hd)],
          [new THREE.Vector3(hw - 0.25, lowerH, -hd), new THREE.Vector3(hw - 0.25, lowerH, hd)],
        ] as Array<[THREE.Vector3, THREE.Vector3]>) {
          addBeam(p0, p1, 0.08, safariAcaciaMat);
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
        levelDisposables.push(roofGeo);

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
        levelDisposables.push(gableFillGeo);

        const trussZs = level === 3 ? [-3.2, 0.2, 3.4] : [-3.5, 0, 3.5];
        for (const tz of trussZs) {
          addBeam(new THREE.Vector3(-hw, wallH - 0.1, tz), new THREE.Vector3(hw, wallH - 0.1, tz), 0.14, safariAcaciaMat);
          addBeam(new THREE.Vector3(0, wallH - 0.1, tz), new THREE.Vector3(0, peakH - 0.2, tz), 0.11, safariAcaciaMat);
        }

        if (level === 3) {
          const fanHubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12);
          const fanBladeGeo = new THREE.BoxGeometry(1.15, 0.025, 0.22);
          const fanHub = new THREE.Mesh(fanHubGeo, materials.brassAccent);
          fanHub.position.set(0, wallH - 0.26, 0.35);
          roomContent.add(fanHub);
          for (let b = 0; b < 4; b++) {
            const bl = new THREE.Mesh(fanBladeGeo, safariAcaciaMat);
            const ang = (b / 4) * Math.PI * 2 + 0.4;
            bl.position.set(Math.cos(ang) * 0.65, wallH - 0.26, 0.35 + Math.sin(ang) * 0.65);
            bl.rotation.y = -ang;
            roomContent.add(bl);
          }
          levelDisposables.push(fanHubGeo, fanBladeGeo);
        } else {
          const cupBoxGeo = new THREE.CylinderGeometry(1.65, 1.85, 0.55, 8, 1, true);
          const cupGlowGeo = new THREE.CircleGeometry(1.62, 8);
          cupGlowGeo.rotateX(Math.PI * 0.5);
          const cupBox = new THREE.Mesh(cupBoxGeo, safariAcaciaMat);
          cupBox.position.set(0, peakH - 0.52, 0);
          const cupGlow = new THREE.Mesh(cupGlowGeo, windowDayMat);
          cupGlow.position.set(0, peakH - 0.38, 0);
          roomContent.add(cupBox, cupGlow);
          windowMeshes.push(cupGlow);
          levelDisposables.push(cupBoxGeo, cupGlowGeo);
        }

        const shutterGeo = new THREE.BoxGeometry(0.32, 1.38, 0.06);
        levelDisposables.push(shutterGeo);
        for (const wz of [-2.45, 2.25]) {
          [-hw + 0.22, hw - 0.22].forEach((wx, idx) => {
            if (level === 3 && idx === 1 && wz < 0) return; // Right wall north-center has Safari Lv 3 Kopje Hearth
            const winGeo = new THREE.PlaneGeometry(1.5, 1.3);
            winGeo.rotateY(idx === 0 ? Math.PI / 2 : -Math.PI / 2);
            const win = new THREE.Mesh(winGeo, windowDayMat);
            win.position.set(wx, level === 4 ? 2.65 : 2.1, wz);
            roomContent.add(win);
            windowMeshes.push(win);
            levelDisposables.push(winGeo);
            for (const sOff of [-0.92, 0.92]) {
              const sh = new THREE.Mesh(shutterGeo, safariAcaciaMat);
              sh.position.set(wx + (idx === 0 ? 0.04 : -0.04), level === 4 ? 2.65 : 2.1, wz + sOff);
              sh.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
              roomContent.add(sh);
            }
          });
        }

        const doorW = 2.15;
        const doorGeo = new THREE.BoxGeometry(doorW, 2.65, 0.12);
        const doorMesh = new THREE.Mesh(doorGeo, safariAcaciaMat);
        doorMesh.position.set(0, 1.325, hd - 0.22);
        const handleGeo = new THREE.TorusGeometry(0.08, 0.02, 8, 12);
        const handle = new THREE.Mesh(handleGeo, materials.brassAccent);
        handle.position.set(0.72, 1.22, hd - 0.3);
        roomContent.add(doorMesh, handle);
        levelDisposables.push(doorGeo, handleGeo);

        if (level === 3) {
          // SAFARI LV 3 LAYOUT: Right-Wall Kopje Hearth + Zebra Pelt + Panoramic North Wall + Left Bench/Desk
          addFireplace(hw - 0.24, -0.55, -Math.PI * 0.5, 1.12, wallH + 0.8, 3);
          addSafariChandelier(0, wallH - 0.95, 0.35, 1.05);

          for (const px of [-2.25, 2.25]) {
            addBeam(new THREE.Vector3(px, 0, -0.55), new THREE.Vector3(px, wallH - 0.1, -0.55), 0.15, safariAcaciaMat);
            addBeam(
              new THREE.Vector3(px, wallH - 0.95, -0.55),
              new THREE.Vector3(px * 0.52, wallH - 0.1, -0.55),
              0.09,
              safariAcaciaMat
            );
            obstacles.push({ x: px, z: -0.55, radius: 0.38 });
          }

          const foyerTex = makeAccentRugTexture('foyer', false, true);
          const foyerMat = new THREE.MeshStandardMaterial({ map: foyerTex, roughness: 0.92, metalness: 0.0 });
          const peltTex = makeAccentRugTexture('pelt', false, true);
          const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });
          const galleryRugGeo = new THREE.PlaneGeometry(5.6, 4.1);
          galleryRugGeo.rotateX(-Math.PI / 2);
          const galleryRug = new THREE.Mesh(galleryRugGeo, rugMat);
          galleryRug.position.set(0, 0.02, -1.75);
          const foyerRugGeo = new THREE.PlaneGeometry(3.4, 2.8);
          foyerRugGeo.rotateX(-Math.PI / 2);
          const foyerRug = new THREE.Mesh(foyerRugGeo, foyerMat);
          foyerRug.position.set(0, 0.022, 2.25);
          const peltGeo = new THREE.CircleGeometry(1.15, 16);
          peltGeo.scale(1.1, 1.0, 0.85);
          peltGeo.rotateX(-Math.PI / 2);
          const peltRug = new THREE.Mesh(peltGeo, peltMat);
          peltRug.position.set(hw - 2.15, 0.026, -0.55);
          roomContent.add(galleryRug, foyerRug, peltRug);
          levelDisposables.push(foyerTex, foyerMat, peltTex, peltMat, galleryRugGeo, foyerRugGeo, peltGeo);

          addBed(-hw + 1.65, -hd + 2.45, Math.PI * 0.5, 3);
          addChest(hw - 1.55, -hd + 1.45, -0.45, 3);
          addReloadingBench(-hw + 1.25, -0.05, Math.PI * 0.5);
          addDesk(-hw + 1.3, 1.85, Math.PI * 0.5);
          addDiningGroup(hw - 2.05, 2.25, false);
          addWildlifeTrackerTable(0, 1.15, 0);
          addGunRack(-hw + 1.35, hd - 1.6, Math.PI * 0.38, 3);
          lanternLight.position.set(0, wallH - 0.45, 0.4);
        } else {
          // SAFARI LV 4 LAYOUT: North Double-Arch Kopje Hearth + Right-Rear Mosquito-Net Rosewood Suite + Left Cane Banquet
          addFireplace(0, -hd + 0.26, 0, 1.4, wallH + 1.1, 4);
          addSafariChandelier(0, wallH - 0.65, -1.65, 1.25);
          addSafariChandelier(0, wallH - 0.65, 1.85, 1.15);

          const suiteTex = makeAccentRugTexture('suite', false, true);
          const suiteMat = new THREE.MeshStandardMaterial({ map: suiteTex, roughness: 0.9, metalness: 0.0 });
          const peltTex = makeAccentRugTexture('pelt', false, true);
          const peltMat = new THREE.MeshStandardMaterial({ map: peltTex, roughness: 0.94, metalness: 0.0 });

          const runnerGeo = new THREE.PlaneGeometry(3.2, depth - 2.6);
          runnerGeo.rotateX(-Math.PI / 2);
          const runner = new THREE.Mesh(runnerGeo, rugMat);
          runner.position.set(0, 0.02, 0.35);

          const suiteRugGeo = new THREE.PlaneGeometry(3.5, 4.2);
          suiteRugGeo.rotateX(-Math.PI / 2);
          const suiteRug = new THREE.Mesh(suiteRugGeo, suiteMat);
          suiteRug.position.set(hw - 2.15, 0.022, -1.75);

          const loungeRug = new THREE.Mesh(suiteRugGeo, rugMat);
          loungeRug.position.set(-hw + 2.15, 0.022, 0.45);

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

          addBed(hw - 2.0, -hd + 2.95, -Math.PI * 0.5, 4);
          addChest(-hw + 1.55, -hd + 1.55, 0.45, 4);
          addDiningGroup(-hw + 2.15, 0.25, true);
          addReloadingBench(-hw + 1.35, 2.75, Math.PI * 0.5);
          addEstateLedgerStand(hw - 1.5, 0.75, -Math.PI * 0.5);
          addDesk(hw - 1.45, 2.65, -Math.PI * 0.5);
          addGunRack(hw - 1.45, hd - 1.75, -Math.PI * 0.35, 3);
          addWildlifeTrackerTable(0, 1.05, 0);

          const plinthGeo = new THREE.BoxGeometry(0.56, 0.95, 0.56);
          levelDisposables.push(plinthGeo);
          for (const px of [-2.65, 2.65]) {
            for (const pz of [-1.45, 1.95]) {
              const pl = new THREE.Mesh(plinthGeo, safariKopjeMat);
              pl.position.set(px, 0.475, pz);
              roomContent.add(pl);
              addBeam(new THREE.Vector3(px, 0.95, pz), new THREE.Vector3(px, wallH - 0.1, pz), 0.16, safariAcaciaMat);
              obstacles.push({ x: px, z: pz, radius: 0.42 });
            }
            addBeam(
              new THREE.Vector3(px, wallH - 0.25, -hd + 0.4),
              new THREE.Vector3(px, wallH - 0.25, hd - 0.4),
              0.14,
              safariAcaciaMat
            );
          }
          lanternLight.position.set(0, wallH - 0.35, 1.8);
        }
      }
    } else if (isYukon && level === 1) {
      // YUKON LV 1: Octagonal Geodesic Arctic Expedition Dome (~1.55x bigger)
      const apothem = 6.2;
      const sideW = 2 * apothem * Math.tan(Math.PI / 8) + 0.2;
      const lowerWallGeo = new THREE.BoxGeometry(sideW, 2.05, 0.14);
      const curbGeo = new THREE.BoxGeometry(sideW, 0.3, 0.24);
      const upperRibStartR = 6.2;
      const oculusR = 1.45;
      const domePeakY = 4.95;

      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI * 2;
        const cx = Math.sin(ang) * apothem;
        const cz = Math.cos(ang) * apothem;
        const panel = new THREE.Mesh(lowerWallGeo, yukonDomeInnerMat);
        panel.position.set(cx, 1.025, cz);
        panel.rotation.y = ang;
        const curb = new THREE.Mesh(curbGeo, materials.stoneHearth);
        curb.position.set(cx * 0.985, 0.15, cz * 0.985);
        curb.rotation.y = ang;
        roomContent.add(panel, curb);

        const nextAng = ((s + 1) / 8) * Math.PI * 2;
        const vAng0 = ang - Math.PI / 8;
        const vAng1 = nextAng - Math.PI / 8;
        const cornerR = upperRibStartR / Math.cos(Math.PI / 8);
        const x0 = Math.sin(vAng0) * cornerR;
        const z0 = Math.cos(vAng0) * cornerR;
        const x1 = Math.sin(vAng1) * cornerR;
        const z1 = Math.cos(vAng1) * cornerR;
        addBeam(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x0, 2.05, z0), 0.065, materials.galvanizedZinc);
        addBeam(
          new THREE.Vector3(x0, 2.05, z0),
          new THREE.Vector3(Math.sin(vAng0) * oculusR, domePeakY, Math.cos(vAng0) * oculusR),
          0.055,
          materials.galvanizedZinc
        );
        const domePanelGeo = new THREE.BufferGeometry();
        const ox0 = Math.sin(vAng0) * oculusR;
        const oz0 = Math.cos(vAng0) * oculusR;
        const ox1 = Math.sin(vAng1) * oculusR;
        const oz1 = Math.cos(vAng1) * oculusR;
        domePanelGeo.setAttribute(
          'position',
          new THREE.BufferAttribute(
            new Float32Array([
              x0, 2.05, z0,
              x1, 2.05, z1,
              ox1, domePeakY, oz1,
              x0, 2.05, z0,
              ox1, domePeakY, oz1,
              ox0, domePeakY, oz0,
            ]),
            3
          )
        );
        domePanelGeo.computeVertexNormals();
        roomContent.add(new THREE.Mesh(domePanelGeo, yukonDomeInnerMat));
        levelDisposables.push(domePanelGeo);

        if (s === 2 || s === 6) {
          const portFrameGeo = new THREE.TorusGeometry(0.55, 0.065, 8, 18);
          portFrameGeo.rotateY(Math.PI / 2);
          const portGlassGeo = new THREE.CircleGeometry(0.52, 18);
          portGlassGeo.rotateY(s === 2 ? -Math.PI / 2 : Math.PI / 2);
          const pf = new THREE.Mesh(portFrameGeo, materials.galvanizedZinc);
          pf.position.set(cx * 0.97, 1.35, cz);
          const pg = new THREE.Mesh(portGlassGeo, windowDayMat);
          pg.position.set(cx * 0.96, 1.35, cz);
          roomContent.add(pf, pg);
          windowMeshes.push(pg);
          levelDisposables.push(portFrameGeo, portGlassGeo);
        }
      }
      levelDisposables.push(lowerWallGeo, curbGeo);

      const domeDoorGeo = new THREE.BoxGeometry(1.75, 2.0, 0.14);
      const domeDoor = new THREE.Mesh(domeDoorGeo, materials.galvanizedZinc);
      domeDoor.position.set(0, 1.0, apothem - 0.08);
      const domeHandleGeo = new THREE.BoxGeometry(0.24, 0.08, 0.08);
      const domeHandle = new THREE.Mesh(domeHandleGeo, materials.brassAccent);
      domeHandle.position.set(0.55, 1.05, apothem - 0.17);
      roomContent.add(domeDoor, domeHandle);
      levelDisposables.push(domeDoorGeo, domeHandleGeo);

      const oculusRimGeo = new THREE.TorusGeometry(oculusR, 0.09, 8, 16);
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

      const rugGeo = new THREE.CircleGeometry(2.65, 24);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, 0.15);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      const hx = 2.65;
      const hz = 2.55;
      const hg = new THREE.Group();
      hg.position.set(hx, 0, hz);
      const padGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.06, 12);
      const pad = new THREE.Mesh(padGeo, yukonSlateMat);
      pad.position.y = 0.03;
      const tankGeo = new THREE.CylinderGeometry(0.38, 0.42, 0.24, 14);
      const tank = new THREE.Mesh(tankGeo, materials.galvanizedZinc);
      tank.position.y = 0.18;
      const cageGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.5, 12, 1, true);
      const cage = new THREE.Mesh(cageGeo, castIronMat);
      cage.position.y = 0.55;
      const capGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.1, 12);
      const cap = new THREE.Mesh(capGeo, materials.brassAccent);
      cap.position.y = 0.84;
      const pipeGeo = new THREE.CylinderGeometry(0.075, 0.08, domePeakY - 1.25, 10);
      const pipe = new THREE.Mesh(pipeGeo, materials.galvanizedZinc);
      pipe.position.y = 0.86 + (domePeakY - 1.25) * 0.5;
      const coreGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.34, 10);
      const core = new THREE.Mesh(coreGeo, emberMat);
      core.position.y = 0.55;
      emberMeshes.push(core);
      hg.add(pad, tank, cage, cap, pipe, core);
      roomContent.add(hg);
      levelDisposables.push(padGeo, tankGeo, cageGeo, capGeo, pipeGeo, coreGeo);
      hearthLight.position.set(hx - 0.35, 0.75, hz - 0.35);
      hearthLight.intensity = targetHearthIntensity;
      obstacles.push({ x: hx, z: hz, radius: 0.78 });

      addBed(-2.6, -2.3, Math.PI * 0.5, 1);
      addChest(2.45, -2.75, -0.35, 1);
      addDesk(-3.2, 1.45, Math.PI * 0.5);
      addGunRack(3.4, -0.25, -Math.PI * 0.5, 2);
      lanternLight.position.set(0, domePeakY - 0.5, 0.2);
    } else if (level === 1) {
      // TIMBERLINE LV 1 SHELL: Arched Outfitter Canvas Tent (100% preserved)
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
      levelDisposables.push(tentGeo);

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
      levelDisposables.push(gableGeo);

      [-1, 1].forEach((side) => {
        const fShape = new THREE.Shape();
        fShape.moveTo(side * 0.01, 0);
        fShape.lineTo(side * 0.9, 0);
        fShape.lineTo(side * 0.72, 2.35);
        fShape.lineTo(side * 0.01, 2.35);
        fShape.closePath();
        const fg = new THREE.ExtrudeGeometry(fShape, { depth: 0.03, bevelEnabled: false });
        const fm = new THREE.Mesh(fg, materials.canvasTrim);
        fm.position.set(0, 0, hd - 0.09);
        roomContent.add(fm);
        levelDisposables.push(fg);
      });

      addBeam(new THREE.Vector3(0, peakH - 0.08, -hd), new THREE.Vector3(0, peakH - 0.08, hd), 0.07, materials.cedarWood);
      for (const rz of [-hd * 0.65, 0, hd * 0.65]) {
        const rib = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-hw * 0.94, 0, rz),
          new THREE.Vector3(-hw * 0.92, wallH, rz),
          new THREE.Vector3(0, peakH - 0.08, rz),
          new THREE.Vector3(hw * 0.92, wallH, rz),
          new THREE.Vector3(hw * 0.94, 0, rz),
        ]);
        const rg = new THREE.TubeGeometry(rib, 10, 0.055, 6, false);
        roomContent.add(new THREE.Mesh(rg, materials.cedarWood));
        levelDisposables.push(rg);
      }

      const rugGeo = new THREE.PlaneGeometry(2.6, 3.6);
      rugGeo.rotateX(-Math.PI / 2);
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.set(0, 0.02, 0.35);
      roomContent.add(rug);
      levelDisposables.push(rugGeo);

      addPotbellyStove(-hw * 0.56, hd * 0.42);
      addDesk(hw * 0.56, hd * 0.16, -Math.PI * 0.5);
      addGunRack(-hw * 0.62, -hd * 0.02, Math.PI * 0.48, 2);

      addBed(-hw * 0.56, -hd * 0.42, 0, 1);
      addChest(hw * 0.56, -hd * 0.38, -0.35, 1);
      lanternLight.position.set(0, peakH - 0.45, 0.2);
    } else if (isYukon) {
      // YUKON LEVELS 2..4 ARCHITECTURAL INTERIORS (completely bespoke per tier & distinct from Timberline/Africa!)
      if (level === 2) {
        // YUKON LV 2: Steep Nordic A-Frame Cabin (Loft & stove layout distinct from Timberline Lv 2)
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

        addBeam(new THREE.Vector3(0, peakH - 0.1, -hd), new THREE.Vector3(0, peakH - 0.1, hd), 0.14, materials.frostTimber);
        for (const tz of [-1.8, 0.2, 2.2]) {
          addBeam(new THREE.Vector3(-hw + 0.08, kneeH, tz), new THREE.Vector3(0, peakH - 0.1, tz), 0.12, materials.frostTimber);
          addBeam(new THREE.Vector3(hw - 0.08, kneeH, tz), new THREE.Vector3(0, peakH - 0.1, tz), 0.12, materials.frostTimber);
          addBeam(new THREE.Vector3(-hw * 0.48, 3.38, tz), new THREE.Vector3(hw * 0.48, 3.38, tz), 0.095, materials.frostTimber);
        }

        // Upper A-Frame Sleeping Loft Shelf & Birch Ladder in Front-Left Corner
        const loftDeckGeo = new THREE.BoxGeometry(3.4, 0.14, 1.85);
        const loftDeck = new THREE.Mesh(loftDeckGeo, materials.frostTimber);
        loftDeck.position.set(-1.55, 3.38, hd - 1.05);
        const loftRailGeo = new THREE.BoxGeometry(3.4, 0.08, 0.08);
        const loftRail = new THREE.Mesh(loftRailGeo, materials.arcticSlateFur);
        loftRail.position.set(-1.55, 3.92, hd - 1.92);
        roomContent.add(loftDeck, loftRail);
        levelDisposables.push(loftDeckGeo, loftRailGeo);
        addBeam(new THREE.Vector3(-3.15, 0, hd - 2.02), new THREE.Vector3(-3.15, 3.45, hd - 2.02), 0.05, materials.frostTimber);
        addBeam(new THREE.Vector3(-3.65, 0, hd - 2.02), new THREE.Vector3(-3.65, 3.45, hd - 2.02), 0.05, materials.frostTimber);
        for (let ry = 0.5; ry <= 3.1; ry += 0.52) {
          addBeam(new THREE.Vector3(-3.15, ry, hd - 2.02), new THREE.Vector3(-3.65, ry, hd - 2.02), 0.032, materials.birchBark);
        }

        const gableWinGeo = new THREE.PlaneGeometry(1.75, 1.35);
        const gableWin = new THREE.Mesh(gableWinGeo, windowDayMat);
        gableWin.position.set(0, 3.92, hd - 0.08);
        gableWin.rotation.y = Math.PI;
        roomContent.add(gableWin);
        windowMeshes.push(gableWin);
        levelDisposables.push(gableWinGeo);

        // Freestanding Soapstone & Cast-Iron Hearth Stove in Back-Right Corner
        const sx = hw - 1.45;
        const sz = -hd + 1.35;
        const padGeo = new THREE.CylinderGeometry(0.95, 1.02, 0.1, 8);
        const stoveBodyGeo = new THREE.BoxGeometry(0.86, 1.12, 0.78);
        const stovePipeGeo = new THREE.CylinderGeometry(0.11, 0.12, 3.85, 10);
        const fireboxGeo = new THREE.BoxGeometry(0.54, 0.42, 0.08);
        const pad = new THREE.Mesh(padGeo, yukonSlateMat);
        pad.position.set(sx, 0.05, sz);
        const stoveBody = new THREE.Mesh(stoveBodyGeo, castIronMat);
        stoveBody.position.set(sx, 0.66, sz);
        stoveBody.rotation.y = -0.72;
        const pipe = new THREE.Mesh(stovePipeGeo, castIronMat);
        pipe.position.set(sx, 3.12, sz);
        const fBox = new THREE.Mesh(fireboxGeo, materials.fireGlow);
        fBox.position.set(sx - 0.26, 0.56, sz + 0.28);
        fBox.rotation.y = -0.72;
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
          fm.position.set(sx - 0.28 + (i - 1) * 0.08, 0.42, sz + 0.31 + (i - 1) * 0.08);
          fm.rotation.y = -0.72;
          roomContent.add(fm);
          flameMeshes.push(fm);
        }
        hearthLight.position.set(sx - 0.85, 0.88, sz + 0.85);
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

          // Crossed birch skis mounted on left-front wall clear of left fireplace
          const skiGeo = new THREE.BoxGeometry(0.05, 1.85, 0.11);
          for (const ang of [-0.42, 0.42]) {
            const ski = new THREE.Mesh(skiGeo, materials.birchBark);
            ski.position.set(-hw + 0.28, 2.25, 2.15);
            ski.rotation.x = ang;
            roomContent.add(ski);
          }
          levelDisposables.push(skiGeo);
        } else {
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

        const winZs = [-2.55, 2.25];
        for (const wz of winZs) {
          [-hw + 0.22, hw - 0.22].forEach((wx, idx) => {
            if (idx === 0 && wz < 0) return; // Left wall north-center has basalt fireplace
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
        // YUKON LV 2 LAYOUT: Bed back-left, Sled chest back-center, Bench & Desk right, Gun rack left-front
        const rugGeo = new THREE.CircleGeometry(1.92, 28);
        rugGeo.rotateX(-Math.PI / 2);
        const rug = new THREE.Mesh(rugGeo, rugMat);
        rug.position.set(0.15, 0.02, -0.15);
        roomContent.add(rug);
        levelDisposables.push(rugGeo);

        addBed(-hw + 1.65, -hd + 2.25, Math.PI * 0.5, 2);
        addChest(-0.25, -hd + 1.15, 0.15, 2);
        addReloadingBench(hw - 1.15, -0.1, -Math.PI * 0.5);
        addDesk(hw - 1.25, 1.75, -Math.PI * 0.5);
        addGunRack(-hw + 1.15, 0.95, Math.PI * 0.45, 2);
        lanternLight.position.set(1.5, 2.25, 0.8);
      } else if (level === 3) {
        // YUKON LV 3 LAYOUT: Left-Wall Basalt Hearth + Open North Trophy Gallery + Right Sleeping Alcove
        addFireplace(-hw + 0.24, -0.55, Math.PI * 0.5, 1.12, wallH + 0.8, 3);
        addChandelier(0, wallH - 0.65, 0.35, 1.0, false);

        for (const px of [-2.15, 2.15]) {
          addBeam(new THREE.Vector3(px, 0, -0.55), new THREE.Vector3(px, wallH - 0.1, -0.55), 0.16, darkWalnutMat);
          addBeam(
            new THREE.Vector3(px, wallH - 0.95, -0.55),
            new THREE.Vector3(px * 0.52, wallH - 0.1, -0.55),
            0.09,
            materials.frostTimber
          );
          obstacles.push({ x: px, z: -0.55, radius: 0.38 });
        }

        const foyerTex = makeAccentRugTexture('foyer', true);
        const foyerMat = new THREE.MeshStandardMaterial({ map: foyerTex, roughness: 0.92, metalness: 0.0 });
        const galleryRugGeo = new THREE.PlaneGeometry(5.6, 4.1);
        galleryRugGeo.rotateX(-Math.PI / 2);
        const galleryRug = new THREE.Mesh(galleryRugGeo, rugMat);
        galleryRug.position.set(0, 0.02, -1.75);
        const foyerRugGeo = new THREE.PlaneGeometry(3.4, 2.8);
        foyerRugGeo.rotateX(-Math.PI / 2);
        const foyerRug = new THREE.Mesh(foyerRugGeo, foyerMat);
        foyerRug.position.set(0, 0.022, 2.25);
        roomContent.add(galleryRug, foyerRug);
        levelDisposables.push(foyerTex, foyerMat, galleryRugGeo, foyerRugGeo);

        addBed(hw - 1.65, -hd + 2.35, -Math.PI * 0.5, 3);
        addChest(-hw + 1.55, -hd + 1.45, 0.45, 3);
        addDesk(hw - 1.3, 0.15, -Math.PI * 0.5);
        addReloadingBench(hw - 1.25, 2.05, -Math.PI * 0.5);
        addDiningGroup(-hw + 2.05, 2.25, false);
        addWildlifeTrackerTable(0, 1.05, 0);
        addGunRack(hw - 1.35, hd - 1.6, -Math.PI * 0.38, 3);
        lanternLight.position.set(0, wallH - 0.35, 0.4);
      } else {
        // YUKON LV 4 LAYOUT: Left-Wall Grand Basalt Hearth (matches exterior chimney) + Right-Side Master Suite
        addFireplace(-hw + 0.26, -1.15, Math.PI * 0.5, 1.38, wallH + 1.1, 4);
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
        suiteRug.position.set(hw - 2.15, 0.022, -2.55);

        const loungeRug = new THREE.Mesh(suiteRugGeo, rugMat);
        loungeRug.position.set(-hw + 2.15, 0.022, 2.55);

        // Arctic White Pelt Rug in front of the Left-Wall Glacier Hearth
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
        peltRug.position.set(-hw + 2.35, 0.028, -1.15);
        peltRug.rotation.y = Math.PI * 0.5;

        roomContent.add(runner, suiteRug, loungeRug, peltRug);
        levelDisposables.push(suiteTex, suiteMat, peltTex, peltMat, runnerGeo, suiteRugGeo, peltGeo);

        addBed(hw - 2.0, -hd + 2.95, -Math.PI * 0.5, 4);
        addChest(-hw + 1.65, -hd + 1.65, 0.45, 4);
        addEstateLedgerStand(-hw + 1.5, 1.45, Math.PI * 0.5);
        addDiningGroup(-hw + 2.25, 3.45, true);
        addReloadingBench(hw - 1.35, 0.45, -Math.PI * 0.5);
        addDesk(hw - 1.45, 2.45, -Math.PI * 0.5);
        addGunRack(hw - 1.45, hd - 1.75, -Math.PI * 0.35, 3);
        addWildlifeTrackerTable(0, 0.55, 0);

        const plinthGeo = new THREE.BoxGeometry(0.54, 0.85, 0.54);
        levelDisposables.push(plinthGeo);
        for (const px of [-2.65, 2.65]) {
          for (const pz of [-1.85, 2.15]) {
            const pl = new THREE.Mesh(plinthGeo, materials.stoneHearth);
            pl.position.set(px, 0.425, pz);
            roomContent.add(pl);
            addBeam(new THREE.Vector3(px, 0.85, pz), new THREE.Vector3(px, wallH - 0.1, pz), 0.16, yukonSlateMat);
            obstacles.push({ x: px, z: pz, radius: 0.42 });
          }
          addBeam(
            new THREE.Vector3(px, wallH - 0.25, -hd + 0.4),
            new THREE.Vector3(px, wallH - 0.25, hd - 0.4),
            0.14,
            materials.frostTimber
          );
        }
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

    if (isThunderhead) {
      // Dynamic wall plaque & pedestal slots scaling smoothly across Levels 1..7 (up to 36 plaques + 26 pedestals)
      if (level === 1) {
        plaqueSlots.push({ x: -0.5, y: 1.7, z: -hd + 0.34, rotY: 0.1, standPost: true });
        pedestalSlots.push({ x: 0.4, y: 0, z: -hd + 1.65, rotY: -0.15 });
      } else if (level <= 4) {
        const plaqueCount = houseSpec.smallMountsMax;
        for (let i = 0; i < plaqueCount; i++) {
          if (i < 8) {
            const x = THREE.MathUtils.lerp(-hw + 1.8, hw - 1.8, (i + 0.5) / Math.min(8, plaqueCount));
            if (Math.abs(x) < 1.3 && level >= 3) {
              plaqueSlots.push({ x, y: 2.85, z: -hd + 0.98, rotY: 0 });
            } else {
              plaqueSlots.push({ x, y: 2.15, z: -hd + 0.26, rotY: 0 });
            }
          } else {
            const sIdx = i - 8;
            plaqueSlots.push({
              x: sIdx % 2 === 0 ? -hw + 0.28 : hw - 0.28,
              y: 2.1,
              z: -2.5 + Math.floor(sIdx / 2) * 3.2,
              rotY: sIdx % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
            });
          }
        }
        const pedCount = houseSpec.bigMountsMax;
        for (let j = 0; j < pedCount; j++) {
          const row = Math.floor(j / 2);
          const col = j % 2 === 0 ? -1 : 1;
          pedestalSlots.push({
            x: col * (hw * 0.34),
            y: 0,
            z: -hd + 2.2 + row * 2.9,
            rotY: -col * 0.26,
          });
        }
      } else {
        // THUNDERHEAD LEVELS 5..7: Multi-Room Layton Trophy Wing Plaques & Pedestals (18/12, 26/18, 36/26)
        const eastWallX = hw - 0.28;
        const westWallX = -hw + 0.28;
        const partEastX = level === 5 ? 3.2 : 4.6;
        // North wall plaques across wings
        for (let i = 0; i < 10; i++) {
          const nx = THREE.MathUtils.lerp(-hw + 2.2, hw - 2.2, i / 9);
          plaqueSlots.push({ x: nx, y: 2.25, z: -hd + 0.26, rotY: 0 });
        }
        // Dedicated East Trophy Wing east outer wall + partition face plaques (up to 14)
        for (let i = 0; i < 7; i++) {
          const pz = THREE.MathUtils.lerp(-hd + 2.0, hd - 2.0, i / 6);
          plaqueSlots.push({ x: eastWallX, y: 2.22, z: pz, rotY: -Math.PI * 0.5 });
          plaqueSlots.push({ x: partEastX + 0.2, y: 2.22, z: pz, rotY: Math.PI * 0.5 });
        }
        // Dedicated West Wing outer wall + partition face plaques (up to 14)
        for (let i = 0; i < 7; i++) {
          const pz = THREE.MathUtils.lerp(-hd + 2.0, hd - 2.0, i / 6);
          plaqueSlots.push({ x: westWallX, y: 2.22, z: pz, rotY: Math.PI * 0.5 });
          plaqueSlots.push({ x: -partEastX - 0.2, y: 2.22, z: pz, rotY: -Math.PI * 0.5 });
        }
        // South foyer gallery plaques
        for (const sx of [-3.2, -1.8, 1.8, 3.2]) {
          plaqueSlots.push({ x: sx, y: 2.15, z: hd - 0.28, rotY: Math.PI });
        }

        // Dedicated East Wing Trophy Hall Center Pedestals + West Wing + Central Great Hall
        const eastMidX = (partEastX + hw) * 0.5;
        for (let r = 0; r < 6; r++) {
          const pz = THREE.MathUtils.lerp(-hd + 2.2, hd - 2.2, r / 5);
          pedestalSlots.push({ x: eastMidX - 1.4, y: 0, z: pz, rotY: 0.25 });
          pedestalSlots.push({ x: eastMidX + 1.4, y: 0, z: pz, rotY: -0.25 });
        }
        const westMidX = (-partEastX - hw) * 0.5;
        for (let r = 0; r < 5; r++) {
          const pz = THREE.MathUtils.lerp(-hd + 2.6, hd - 2.6, r / 4);
          pedestalSlots.push({ x: westMidX - 1.3, y: 0, z: pz, rotY: 0.28 });
          pedestalSlots.push({ x: westMidX + 1.3, y: 0, z: pz, rotY: -0.28 });
        }
        for (const [cx, cz] of [
          [-2.2, -hd + 3.0],
          [2.2, -hd + 3.0],
          [-2.2, -1.8],
          [2.2, -1.8],
          [-2.2, 4.4],
          [2.2, 4.4],
        ]) {
          pedestalSlots.push({ x: cx, y: 0, z: cz, rotY: cx < 0 ? 0.2 : -0.2 });
        }
      }
    } else if (level === 1) {
      if (isYukon) {
        plaqueSlots.push({ x: 0, y: 1.72, z: -5.35, rotY: 0, standPost: true });
        pedestalSlots.push({ x: 0, y: 0, z: -3.2, rotY: 0 });
      } else if (isTianShan) {
        plaqueSlots.push({ x: -0.45, y: 1.7, z: -hd + 0.36, rotY: 0.1, standPost: true });
        pedestalSlots.push({ x: 0.25, y: 0, z: -hd + 2.1, rotY: -0.15 });
      } else {
        plaqueSlots.push({ x: -0.75, y: 1.7, z: -hd + 0.36, rotY: 0.14, standPost: true });
        pedestalSlots.push({ x: 0.55, y: 0, z: -hd + 2.0, rotY: -0.2 });
      }
    } else if (level === 2) {
      if (isTianShan) {
        // Curved Makuti-Thatch Rondavel plaque & pedestal slots (scaled for 7.2m rondavel)
        plaqueSlots.push(
          { x: -2.2, y: 1.9, z: -6.4, rotY: 0.34 },
          { x: 0.0, y: 1.98, z: -6.75, rotY: 0 },
          { x: 2.2, y: 1.9, z: -6.4, rotY: -0.34 }
        );
        pedestalSlots.push(
          { x: -0.65, y: 0, z: -4.2, rotY: 0.22 },
          { x: 1.35, y: 0, z: -4.2, rotY: -0.25 }
        );
      } else if (isYukon) {
        plaqueSlots.push(
          { x: -3.1, y: 2.05, z: -hd + 0.26, rotY: 0 },
          { x: -0.2, y: 2.05, z: -hd + 0.26, rotY: 0 },
          { x: 2.4, y: 2.05, z: -hd + 0.26, rotY: 0 }
        );
        pedestalSlots.push(
          { x: 1.75, y: 0, z: -hd + 2.25, rotY: -0.22 },
          { x: -1.15, y: 0, z: -hd + 3.25, rotY: 0.28 }
        );
      } else {
        plaqueSlots.push(
          { x: -1.85, y: 2.05, z: -hd + 0.26, rotY: 0 },
          { x: 0.45, y: 2.05, z: -hd + 0.26, rotY: 0 },
          { x: hw - 0.26, y: 2.05, z: -2.5, rotY: -Math.PI / 2 }
        );
        pedestalSlots.push(
          { x: -1.0, y: 0, z: -hd + 2.0, rotY: 0.25 },
          { x: 3.4, y: 0, z: -hd + 3.0, rotY: -0.35 }
        );
      }
    } else if (level === 3) {
      if (isYukon || isTianShan) {
        plaqueSlots.push(
          { x: -4.9, y: 2.12, z: -hd + 0.26, rotY: 0 },
          { x: -2.95, y: 2.12, z: -hd + 0.26, rotY: 0 },
          { x: -1.0, y: 2.12, z: -hd + 0.26, rotY: 0 },
          { x: 1.0, y: 2.12, z: -hd + 0.26, rotY: 0 },
          { x: 2.95, y: 2.12, z: -hd + 0.26, rotY: 0 },
          { x: 4.9, y: 2.12, z: -hd + 0.26, rotY: 0 }
        );
        pedestalSlots.push(
          { x: -2.4, y: 0, z: -hd + 2.1, rotY: 0.22 },
          { x: 2.4, y: 0, z: -hd + 2.1, rotY: -0.22 },
          { x: -2.3, y: 0, z: hd - 2.1, rotY: Math.PI - 0.28 },
          { x: 2.3, y: 0, z: hd - 2.1, rotY: -Math.PI + 0.28 }
        );
      } else {
        plaqueSlots.push(
          { x: -4.6, y: 2.1, z: -hd + 0.26, rotY: 0 },
          { x: -2.8, y: 2.1, z: -hd + 0.26, rotY: 0 },
          { x: -0.65, y: 2.7, z: -hd + 0.96, rotY: 0 },
          { x: 0.65, y: 2.7, z: -hd + 0.96, rotY: 0 },
          { x: 2.8, y: 2.1, z: -hd + 0.26, rotY: 0 },
          { x: 4.6, y: 2.1, z: -hd + 0.26, rotY: 0 }
        );
        pedestalSlots.push(
          { x: -2.6, y: 0, z: -hd + 2.0, rotY: 0.24 },
          { x: 2.6, y: 0, z: -hd + 2.0, rotY: -0.24 },
          { x: -2.5, y: 0, z: hd - 2.0, rotY: Math.PI - 0.3 },
          { x: 2.5, y: 0, z: hd - 2.0, rotY: -Math.PI + 0.3 }
        );
      }
    } else {
      if (isYukon) {
        plaqueSlots.push(
          { x: -6.8, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -4.9, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -3.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -1.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 1.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 3.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 4.9, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 6.8, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -3.6, y: 2.15, z: hd - 0.26, rotY: Math.PI },
          { x: 3.6, y: 2.15, z: hd - 0.26, rotY: Math.PI }
        );
        pedestalSlots.push(
          { x: -2.7, y: 0, z: -hd + 2.1, rotY: 0.22 },
          { x: 2.7, y: 0, z: -hd + 2.1, rotY: -0.22 },
          { x: -2.4, y: 0, z: -2.6, rotY: 0.35 },
          { x: 2.4, y: 0, z: -2.6, rotY: -0.35 },
          { x: -2.4, y: 0, z: 3.4, rotY: 0.42 },
          { x: 2.4, y: 0, z: 3.4, rotY: -0.42 },
          { x: -3.3, y: 0, z: hd - 2.1, rotY: Math.PI - 0.24 },
          { x: 3.3, y: 0, z: hd - 2.1, rotY: -Math.PI + 0.24 }
        );
      } else if (isTianShan) {
        plaqueSlots.push(
          { x: -7.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -5.1, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -3.2, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -0.75, y: 2.85, z: -hd + 0.98, rotY: 0 },
          { x: 0.75, y: 2.85, z: -hd + 0.98, rotY: 0 },
          { x: 3.2, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 5.1, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 7.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -3.6, y: 2.15, z: hd - 0.26, rotY: Math.PI },
          { x: 3.6, y: 2.15, z: hd - 0.26, rotY: Math.PI }
        );
        pedestalSlots.push(
          { x: -2.9, y: 0, z: -hd + 2.1, rotY: 0.22 },
          { x: 2.9, y: 0, z: -hd + 2.1, rotY: -0.22 },
          { x: -2.5, y: 0, z: -2.0, rotY: 0.35 },
          { x: 2.5, y: 0, z: -2.0, rotY: -0.35 },
          { x: -2.5, y: 0, z: 3.4, rotY: 0.42 },
          { x: 2.5, y: 0, z: 3.4, rotY: -0.42 },
          { x: -3.4, y: 0, z: hd - 2.1, rotY: Math.PI - 0.24 },
          { x: 3.4, y: 0, z: hd - 2.1, rotY: -Math.PI + 0.24 }
        );
      } else {
        plaqueSlots.push(
          { x: -6.8, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -4.9, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -3.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -0.75, y: 2.85, z: -hd + 0.98, rotY: 0 },
          { x: 0.75, y: 2.85, z: -hd + 0.98, rotY: 0 },
          { x: 3.0, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 4.9, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: 6.8, y: 2.2, z: -hd + 0.26, rotY: 0 },
          { x: -3.5, y: 2.15, z: hd - 0.26, rotY: Math.PI },
          { x: 3.5, y: 2.15, z: hd - 0.26, rotY: Math.PI }
        );
        pedestalSlots.push(
          { x: -2.9, y: 0, z: -hd + 2.1, rotY: 0.22 },
          { x: 2.9, y: 0, z: -hd + 2.1, rotY: -0.22 },
          { x: -2.6, y: 0, z: -2.0, rotY: 0.38 },
          { x: 2.6, y: 0, z: -2.0, rotY: -0.38 },
          { x: -2.6, y: 0, z: 2.8, rotY: 0.45 },
          { x: 2.6, y: 0, z: 2.8, rotY: -0.45 },
          { x: -3.4, y: 0, z: hd - 2.1, rotY: Math.PI - 0.24 },
          { x: 3.4, y: 0, z: hd - 2.1, rotY: -Math.PI + 0.24 }
        );
      }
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
