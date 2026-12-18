import * as THREE from 'three';
import { ReserveId } from '../types/game';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Compute a tangent-space normal map from a grayscale height array [0..1]
 */
function heightToNormalCanvas(heights: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const nz = 1.0;
      const len = Math.hypot(dx, dy, nz);
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function tileableNoise(x: number, y: number, period: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;
  const a = hash2(x0, y0);
  const b = hash2(x1, y0);
  const c = hash2(x0, y1);
  const d = hash2(x1, y1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function tileableFbm(x: number, y: number, basePeriod: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += tileableNoise(x * freq, y * freq, basePeriod * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

export interface MaterialLibrary {
  terrain: THREE.MeshStandardMaterial;
  pineBark: THREE.MeshStandardMaterial;
  pineFoliage: THREE.MeshStandardMaterial;
  spruceFoliage: THREE.MeshStandardMaterial;
  birchBark: THREE.MeshStandardMaterial;
  birchFoliage: THREE.MeshStandardMaterial;
  oakBark: THREE.MeshStandardMaterial;
  oakFoliage: THREE.MeshStandardMaterial;
  fernMat: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  elkFur: THREE.MeshStandardMaterial;
  elkMane: THREE.MeshStandardMaterial;
  deerFur: THREE.MeshStandardMaterial;
  deerBelly: THREE.MeshStandardMaterial;
  bearFur: THREE.MeshStandardMaterial;
  antler: THREE.MeshStandardMaterial;
  rifleStock: THREE.MeshStandardMaterial;
  rifleSteel: THREE.MeshPhysicalMaterial;
  scopeGlass: THREE.MeshPhysicalMaterial;
  brassAccent: THREE.MeshPhysicalMaterial;
  canvasTent: THREE.MeshStandardMaterial;
  canvasTrim: THREE.MeshStandardMaterial;
  cedarWood: THREE.MeshStandardMaterial;
  stoneHearth: THREE.MeshStandardMaterial;
  charredLog: THREE.MeshStandardMaterial;
  fireGlow: THREE.MeshBasicMaterial;
  skinMat: THREE.MeshStandardMaterial;
  leatherMat: THREE.MeshStandardMaterial;
  clothButcher: THREE.MeshStandardMaterial;
  clothGunsmith: THREE.MeshStandardMaterial;
  clothRealtor: THREE.MeshStandardMaterial;
  clothRealEstate: THREE.MeshStandardMaterial;
  clothTaxidermist: THREE.MeshStandardMaterial;
  clothVehicle: THREE.MeshStandardMaterial;
  clothTrader: THREE.MeshStandardMaterial;
  snowWhiteFur: THREE.MeshStandardMaterial;
  muskoxFur: THREE.MeshStandardMaterial;
  mooseFur: THREE.MeshStandardMaterial;
  arcticSlateFur: THREE.MeshStandardMaterial;
  frostTimber: THREE.MeshStandardMaterial;
  galvanizedZinc: THREE.MeshStandardMaterial;
  yukonSnowMat: THREE.MeshStandardMaterial;
  yukonRockMat: THREE.MeshStandardMaterial;
  yukonWinterBrushMat: THREE.MeshStandardMaterial;
  yukonSpruceFoliage: THREE.MeshStandardMaterial;
  yukonPineFoliage: THREE.MeshStandardMaterial;
  yukonOakBark: THREE.MeshStandardMaterial;
  yukonOakFoliage: THREE.MeshStandardMaterial;
  yukonDarkOakBark: THREE.MeshStandardMaterial;
  yukonDarkOakFoliage: THREE.MeshStandardMaterial;
  tianShanSpruceBark: THREE.MeshStandardMaterial;
  tianShanSpruceFoliage: THREE.MeshStandardMaterial;
  wildPeachBark: THREE.MeshStandardMaterial;
  wildPeachFoliage: THREE.MeshStandardMaterial;
  bambooCulmMat: THREE.MeshStandardMaterial;
  bambooFoliageMat: THREE.MeshStandardMaterial;
  goldenGinkgoBark: THREE.MeshStandardMaterial;
  goldenGinkgoFoliage: THREE.MeshStandardMaterial;
  asianRedLacquer: THREE.MeshStandardMaterial;
  asianGoldTrim: THREE.MeshPhysicalMaterial;
  asianRoofTile: THREE.MeshStandardMaterial;
  feltYurtMat: THREE.MeshStandardMaterial;
  carvedJade: THREE.MeshPhysicalMaterial;
  snowLeopardFur: THREE.MeshStandardMaterial;
  redPandaFur: THREE.MeshStandardMaterial;
  moonBearFur: THREE.MeshStandardMaterial;
  monalFeather: THREE.MeshPhysicalMaterial;
  asianHornMat: THREE.MeshStandardMaterial;
  gemsbokFur: THREE.MeshStandardMaterial;
  capeBuffaloFur: THREE.MeshStandardMaterial;
  alpineCedarBark: THREE.MeshStandardMaterial;
  alpineCedarFoliage: THREE.MeshStandardMaterial;
  alpineLarchFoliage: THREE.MeshStandardMaterial;
  alpineHemlockFoliage: THREE.MeshStandardMaterial;
  whitebarkPineMat: THREE.MeshStandardMaterial;
  cinnamonBearFur: THREE.MeshStandardMaterial;
  grizzlyFur: THREE.MeshStandardMaterial;
  wolfFur: THREE.MeshStandardMaterial;
  silverFoxFur: THREE.MeshStandardMaterial;
  cougarFur: THREE.MeshStandardMaterial;
  duckPlumage: THREE.MeshPhysicalMaterial;
  setReserveMode: (reserveId: ReserveId) => void;
  setShaderRanges: (grassFadeStart: number, grassFadeEnd: number, foliageCullDist: number) => void;
  updateShaders: (elapsed: number, windX: number, windZ: number, playerX?: number, playerZ?: number) => void;
  dispose: () => void;
}

export function createMaterialLibrary(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): MaterialLibrary {
  const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const textures: THREE.Texture[] = [];

  // 1. Forest Floor Albedo + Normal Map
  const floorSize = 256;
  const [fCanvas, fCtx] = makeCanvas(floorSize);
  const fImg = fCtx.createImageData(floorSize, floorSize);
  const fHeight = new Float32Array(floorSize * floorSize);
  for (let y = 0; y < floorSize; y++) {
    for (let x = 0; x < floorSize; x++) {
      const u = (x / floorSize) * 8;
      const v = (y / floorSize) * 8;
      const n1 = tileableFbm(u, v, 8, 4);
      const n2 = tileableFbm(u * 4, v * 4, 32, 3);
      const h = n1 * 0.65 + n2 * 0.35;
      fHeight[y * floorSize + x] = h;
      const idx = (y * floorSize + x) * 4;
      fImg.data[idx] = Math.round(52 + h * 46 + n2 * 18);
      fImg.data[idx + 1] = Math.round(64 + h * 52 - (1 - n1) * 10);
      fImg.data[idx + 2] = Math.round(34 + h * 26);
      fImg.data[idx + 3] = 255;
    }
  }
  fCtx.putImageData(fImg, 0, 0);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * floorSize;
    const y = Math.random() * floorSize;
    const ang = Math.random() * Math.PI * 2;
    const len = 3 + Math.random() * 6;
    fCtx.strokeStyle =
      Math.random() > 0.45 ? 'rgba(92, 68, 40, 0.48)' : 'rgba(46, 62, 30, 0.42)';
    fCtx.lineWidth = 1;
    fCtx.beginPath();
    fCtx.moveTo(x, y);
    fCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    fCtx.stroke();
  }
  const floorTex = finalizeTexture(fCanvas, maxAniso, true, 1, 1);
  const floorNormalTex = finalizeTexture(heightToNormalCanvas(fHeight, floorSize, 4.4), maxAniso, false, 1, 1);
  textures.push(floorTex, floorNormalTex);

  // 2. Crisp Fractured Granite & Stratified Slate Rock Albedo + Normal Map
  const rockSize = 256;
  const [rkCanvas, rkCtx] = makeCanvas(rockSize);
  const rkImg = rkCtx.createImageData(rockSize, rockSize);
  const rkHeight = new Float32Array(rockSize * rockSize);
  for (let y = 0; y < rockSize; y++) {
    for (let x = 0; x < rockSize; x++) {
      const u = (x / rockSize) * 8;
      const v = (y / rockSize) * 8;
      const warp = tileableFbm(u, v, 8, 4) * 1.65;
      const strata = Math.pow(Math.abs(Math.sin((v * 2.6 + warp) * Math.PI)), 0.72);
      const cracks = Math.abs(tileableFbm(u * 3.5 + 1.2, v * 3.5 + 4.1, 28, 3) - 0.5) * 2.0;
      const crystal = tileableFbm(u * 7, v * 7, 56, 3);
      const h = strata * 0.42 + cracks * 0.34 + crystal * 0.24;
      rkHeight[y * rockSize + x] = h;
      const base = 68 + h * 86;
      const lichen = crystal > 0.72 && strata > 0.45 ? 18 : 0;
      const quartz = crystal > 0.8 ? 16 : 0;
      const idx = (y * rockSize + x) * 4;
      rkImg.data[idx] = Math.round(Math.min(255, base + 4 - lichen * 0.25 + quartz));
      rkImg.data[idx + 1] = Math.round(Math.min(255, base + 5 + lichen * 0.65 + quartz));
      rkImg.data[idx + 2] = Math.round(Math.min(255, base + 2 - lichen * 0.45 + quartz * 0.9));
      rkImg.data[idx + 3] = 255;
    }
  }
  rkCtx.putImageData(rkImg, 0, 0);
  // Subtle mineral fracture seams
  for (let i = 0; i < 65; i++) {
    let cx = Math.random() * rockSize;
    let cy = Math.random() * rockSize;
    rkCtx.strokeStyle = 'rgba(26, 28, 29, 0.38)';
    rkCtx.lineWidth = 1 + Math.random() * 1.4;
    rkCtx.beginPath();
    rkCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (Math.random() - 0.5) * 48;
      cy += (Math.random() - 0.35) * 32;
      rkCtx.lineTo(cx, cy);
    }
    rkCtx.stroke();
  }
  const rockTex = finalizeTexture(rkCanvas, maxAniso, true, 1, 1);
  const rockNormalTex = finalizeTexture(heightToNormalCanvas(rkHeight, rockSize, 8.2), maxAniso, false, 1, 1);
  textures.push(rockTex, rockNormalTex);

  // 3A. Furrowed Pine Bark Albedo + Normal Map
  const barkSize = 256;
  const [bkCanvas, bkCtx] = makeCanvas(barkSize);
  const bkImg = bkCtx.createImageData(barkSize, barkSize);
  const bkHeight = new Float32Array(barkSize * barkSize);
  for (let y = 0; y < barkSize; y++) {
    for (let x = 0; x < barkSize; x++) {
      const u = (x / barkSize) * 12;
      const v = (y / barkSize) * 4;
      const ridge = tileableFbm(u, v, 12, 4);
      const furrow = Math.pow(Math.abs(Math.sin((u * 1.5 + ridge * 1.6) * Math.PI)), 0.6);
      const h = furrow * 0.72 + ridge * 0.28;
      bkHeight[y * barkSize + x] = h;
      const idx = (y * barkSize + x) * 4;
      bkImg.data[idx] = Math.round(42 + h * 58);
      bkImg.data[idx + 1] = Math.round(28 + h * 40);
      bkImg.data[idx + 2] = Math.round(20 + h * 26);
      bkImg.data[idx + 3] = 255;
    }
  }
  bkCtx.putImageData(bkImg, 0, 0);
  const barkTex = finalizeTexture(bkCanvas, maxAniso, true, 2, 5);
  const barkNormalTex = finalizeTexture(heightToNormalCanvas(bkHeight, barkSize, 7.0), maxAniso, false, 2, 5);
  textures.push(barkTex, barkNormalTex);

  // 3B. Silver Birch / Quaking Aspen Bark (Creamy white with dark horizontal lenticel scars)
  const [biCanvas, biCtx] = makeCanvas(256);
  const biImg = biCtx.createImageData(256, 256);
  const biHeight = new Float32Array(256 * 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * 8;
      const v = (y / 256) * 16;
      const grain = tileableFbm(u * 0.6, v * 2.2, 16, 3);
      const paper = grain * 0.65 + tileableFbm(u * 2, v * 5, 32, 2) * 0.35;
      biHeight[y * 256 + x] = paper;
      const shade = 192 + paper * 48;
      const idx = (y * 256 + x) * 4;
      biImg.data[idx] = Math.round(shade);
      biImg.data[idx + 1] = Math.round(shade - 4);
      biImg.data[idx + 2] = Math.round(shade - 12);
      biImg.data[idx + 3] = 255;
    }
  }
  biCtx.putImageData(biImg, 0, 0);
  // Horizontal dark lenticel bark marks & peeling fissures
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 10 + Math.random() * 34;
    const h = 1.5 + Math.random() * 3.5;
    biCtx.fillStyle = Math.random() > 0.3 ? 'rgba(38, 34, 30, 0.82)' : 'rgba(66, 56, 44, 0.55)';
    biCtx.beginPath();
    biCtx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    biCtx.fill();
  }
  const birchBarkTex = finalizeTexture(biCanvas, maxAniso, true, 2, 5);
  const birchBarkNormal = finalizeTexture(heightToNormalCanvas(biHeight, 256, 4.5), maxAniso, false, 2, 5);
  textures.push(birchBarkTex, birchBarkNormal);

  // 3C. Deeply Furrowed Mountain Oak Bark
  const [okCanvas, okCtx] = makeCanvas(256);
  const okImg = okCtx.createImageData(256, 256);
  const okHeight = new Float32Array(256 * 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * 10;
      const v = (y / 256) * 5;
      const warp = tileableFbm(u, v, 10, 4) * 1.8;
      const plate = Math.pow(Math.abs(Math.sin((u * 1.9 + warp) * Math.PI)), 0.45);
      const cross = Math.abs(Math.sin((v * 3.0 + warp * 0.7) * Math.PI)) * 0.28;
      const h = plate * 0.74 + cross;
      okHeight[y * 256 + x] = h;
      const idx = (y * 256 + x) * 4;
      okImg.data[idx] = Math.round(48 + h * 46);
      okImg.data[idx + 1] = Math.round(43 + h * 42);
      okImg.data[idx + 2] = Math.round(35 + h * 34);
      okImg.data[idx + 3] = 255;
    }
  }
  okCtx.putImageData(okImg, 0, 0);
  const oakBarkTex = finalizeTexture(okCanvas, maxAniso, true, 2, 4);
  const oakBarkNormal = finalizeTexture(heightToNormalCanvas(okHeight, 256, 8.5), maxAniso, false, 2, 4);
  textures.push(oakBarkTex, oakBarkNormal);

  // 4A. Pine Needle Bough Texture (Radiating needles with upward & downward shoots)
  const [pCanvas, pCtx] = makeCanvas(512);
  pCtx.clearRect(0, 0, 512, 512);
  const drawBranchStem = (
    ctx: CanvasRenderingContext2D,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    w0: number,
    w1: number
  ) => {
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, '#3a271a');
    grad.addColorStop(1, '#583f28');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = (w0 + w1) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  const drawNeedleCluster = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    baseAngle: number,
    scale: number,
    palette: string[]
  ) => {
    const count = 28;
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * 1.55;
      const len = (24 + Math.random() * 28) * scale;
      ctx.strokeStyle = palette[Math.floor(Math.random() * palette.length)];
      ctx.lineWidth = 2.1 + Math.random() * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }
  };

  const pineColors = ['#1b311d', '#274428', '#335731', '#476b3b'];
  drawBranchStem(pCtx, 256, 502, 256, 62, 14, 4);
  const subBranches: Array<[number, number, number, number, number]> = [
    [256, 420, 128, 300, 0.95],
    [256, 420, 384, 300, 0.95],
    [256, 330, 96, 200, 0.9],
    [256, 330, 416, 200, 0.9],
    [256, 240, 124, 126, 0.8],
    [256, 240, 388, 126, 0.8],
    [256, 155, 178, 72, 0.65],
    [256, 155, 334, 72, 0.65],
  ];
  for (const [x0, y0, x1, y1, sc] of subBranches) {
    drawBranchStem(pCtx, x0, y0, x1, y1, 7 * sc, 2.5);
    for (let s = 1; s <= 6; s++) {
      const t = s / 6;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      drawNeedleCluster(pCtx, px, py, ang, sc * (0.75 + (1 - t) * 0.35), pineColors);
    }
  }
  for (let s = 0; s < 10; s++) {
    const t = s / 9;
    drawNeedleCluster(pCtx, 256, 440 - t * 380, -Math.PI / 2, 0.95 - t * 0.35, pineColors);
  }
  const pineBoughTex = finalizeTexture(pCanvas, maxAniso, true, 1, 1);
  pineBoughTex.wrapS = THREE.ClampToEdgeWrapping;
  pineBoughTex.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(pineBoughTex);

  // 4B. Weeping Subalpine Spruce / Larch Curtain Texture (Pendulous downward-pointing needles!)
  const [spCanvas, spCtx] = makeCanvas(512);
  spCtx.clearRect(0, 0, 512, 512);
  // Horizontal arching woody branch along the top
  spCtx.strokeStyle = '#3f2c1f';
  spCtx.lineWidth = 10;
  spCtx.lineCap = 'round';
  spCtx.beginPath();
  spCtx.moveTo(40, 62);
  spCtx.quadraticCurveTo(256, 30, 472, 82);
  spCtx.stroke();

  const spruceColors = ['#264022', '#35562b', '#4d6f34', '#6b853c', '#3d5e2f'];
  // 14 hanging vertical/curving pendulous branchlets draping downward!
  for (let b = 0; b < 14; b++) {
    const t = b / 13;
    const sx = 64 + t * 384;
    const sy = 56 - Math.sin(t * Math.PI) * 18 + t * 14;
    const dropLen = 210 + Math.sin(t * Math.PI) * 195 + (Math.random() - 0.5) * 65;
    const swayX = (Math.random() - 0.5) * 38;
    drawBranchStem(spCtx, sx, sy, sx + swayX, sy + dropLen, 4.5, 1.5);

    const steps = 9;
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const px = sx + swayX * f;
      const py = sy + dropLen * f;
      // Needles point distinctly DOWNWARD (+Math.PI / 2)
      drawNeedleCluster(
        spCtx,
        px,
        py,
        Math.PI * 0.5 + (Math.random() - 0.5) * 0.25,
        0.58 * (1 - f * 0.3),
        spruceColors
      );
    }
  }
  const spruceTex = finalizeTexture(spCanvas, maxAniso, true, 1, 1);
  spruceTex.wrapS = THREE.ClampToEdgeWrapping;
  spruceTex.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(spruceTex);

  // 4C. Silver Birch / Quaking Aspen Ovate Leaf Spray Texture (Leaves pointing UP & DOWN!)
  const [blCanvas, blCtx] = makeCanvas(512);
  blCtx.clearRect(0, 0, 512, 512);
  drawBranchStem(blCtx, 256, 490, 256, 85, 9, 2.5);
  const birchForks: Array<[number, number, number, number]> = [
    [256, 410, 118, 285],
    [256, 385, 392, 268],
    [256, 305, 102, 175],
    [256, 285, 410, 165],
    [256, 200, 155, 86],
    [256, 195, 355, 92],
  ];
  for (const [x0, y0, x1, y1] of birchForks) {
    drawBranchStem(blCtx, x0, y0, x1, y1, 4.5, 1.5);
  }
  const drawOvateLeaf = (cx: number, cy: number, ang: number, size: number, fill: string) => {
    blCtx.save();
    blCtx.translate(cx, cy);
    blCtx.rotate(ang);
    blCtx.fillStyle = fill;
    blCtx.beginPath();
    blCtx.moveTo(0, 0);
    blCtx.quadraticCurveTo(size * 0.55, -size * 0.48, size, 0);
    blCtx.quadraticCurveTo(size * 0.55, size * 0.48, 0, 0);
    blCtx.fill();
    blCtx.strokeStyle = 'rgba(42, 62, 22, 0.55)';
    blCtx.lineWidth = 1.2;
    blCtx.beginPath();
    blCtx.moveTo(0, 0);
    blCtx.lineTo(size * 0.85, 0);
    blCtx.stroke();
    blCtx.restore();
  };
  const birchShades = ['#4d7a2f', '#618f38', '#79a441', '#95b246', '#c6a840', '#3f6726'];
  for (let i = 0; i < 190; i++) {
    const cx = 86 + Math.random() * 340;
    const cy = 62 + Math.random() * 365;
    if (Math.hypot((cx - 256) / 180, (cy - 240) / 195) > 1.05) continue;
    // Mix of upward & downward angled individual leaves on twigs
    const dir = Math.random() > 0.45 ? -Math.PI * 0.5 : Math.PI * 0.5;
    const ang = dir + (Math.random() - 0.5) * 1.4;
    const sz = 22 + Math.random() * 20;
    drawOvateLeaf(cx, cy, ang, sz, birchShades[Math.floor(Math.random() * birchShades.length)]);
  }
  const birchLeafTex = finalizeTexture(blCanvas, maxAniso, true, 1, 1);
  birchLeafTex.wrapS = THREE.ClampToEdgeWrapping;
  birchLeafTex.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(birchLeafTex);

  // 4D. Ancient Mountain Oak Lobed Leaf Cluster Texture (Deeply lobed dark forest & russet leaves)
  const [olCanvas, olCtx] = makeCanvas(512);
  olCtx.clearRect(0, 0, 512, 512);
  drawBranchStem(olCtx, 256, 488, 256, 130, 11, 3.5);
  drawBranchStem(olCtx, 256, 370, 122, 240, 6, 2);
  drawBranchStem(olCtx, 256, 360, 392, 245, 6, 2);
  drawBranchStem(olCtx, 256, 250, 138, 120, 5, 1.8);
  drawBranchStem(olCtx, 256, 250, 372, 125, 5, 1.8);

  const drawOakLeaf = (cx: number, cy: number, ang: number, size: number, fill: string) => {
    olCtx.save();
    olCtx.translate(cx, cy);
    olCtx.rotate(ang);
    olCtx.fillStyle = fill;
    olCtx.beginPath();
    olCtx.moveTo(0, 0);
    // Lobed silhouette
    olCtx.bezierCurveTo(size * 0.2, -size * 0.25, size * 0.32, -size * 0.42, size * 0.42, -size * 0.26);
    olCtx.bezierCurveTo(size * 0.55, -size * 0.45, size * 0.72, -size * 0.42, size * 0.8, -size * 0.22);
    olCtx.quadraticCurveTo(size * 1.02, -size * 0.14, size, 0);
    olCtx.quadraticCurveTo(size * 1.02, size * 0.14, size * 0.8, size * 0.22);
    olCtx.bezierCurveTo(size * 0.72, size * 0.42, size * 0.55, size * 0.45, size * 0.42, size * 0.26);
    olCtx.bezierCurveTo(size * 0.32, size * 0.42, size * 0.2, size * 0.25, 0, 0);
    olCtx.fill();
    olCtx.restore();
  };
  const oakShades = ['#2b4a22', '#395e29', '#4a7031', '#5a7836', '#7d6b2c', '#233c1b'];
  for (let i = 0; i < 165; i++) {
    const cx = 82 + Math.random() * 348;
    const cy = 66 + Math.random() * 365;
    if (Math.hypot((cx - 256) / 185, (cy - 245) / 190) > 1.04) continue;
    const ang = (Math.random() > 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5) + (Math.random() - 0.5) * 1.8;
    const sz = 28 + Math.random() * 24;
    drawOakLeaf(cx, cy, ang, sz, oakShades[Math.floor(Math.random() * oakShades.length)]);
  }
  const oakLeafTex = finalizeTexture(olCanvas, maxAniso, true, 1, 1);
  oakLeafTex.wrapS = THREE.ClampToEdgeWrapping;
  oakLeafTex.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(oakLeafTex);

  // 5. Detailed Chlorophyll Grass Blade & Wild Sedge Texture (for 3D Curved Grass Blades)
  const [gCanvas, gCtx] = makeCanvas(256);
  const gGrad = gCtx.createLinearGradient(0, 256, 0, 0);
  gGrad.addColorStop(0, '#223015');
  gGrad.addColorStop(0.45, '#466127');
  gGrad.addColorStop(0.8, '#6f8537');
  gGrad.addColorStop(1, '#a3a452');
  gCtx.fillStyle = gGrad;
  gCtx.fillRect(0, 0, 256, 256);
  // Longitudinal chlorophyll blade veins
  for (let i = 0; i < 42; i++) {
    const x = (i / 41) * 256;
    gCtx.strokeStyle = i % 3 === 0 ? 'rgba(22, 34, 14, 0.35)' : 'rgba(170, 184, 92, 0.25)';
    gCtx.lineWidth = 2 + Math.random() * 2;
    gCtx.beginPath();
    gCtx.moveTo(x, 256);
    gCtx.lineTo(x, 0);
    gCtx.stroke();
  }
  const grassTex = finalizeTexture(gCanvas, maxAniso, true, 1, 1);
  textures.push(grassTex);

  // 6. Alpha-Cutout Alpine Fern Frond Texture
  const [fnCanvas, fnCtx] = makeCanvas(256);
  fnCtx.clearRect(0, 0, 256, 256);
  fnCtx.strokeStyle = '#314922';
  fnCtx.lineWidth = 4;
  fnCtx.beginPath();
  fnCtx.moveTo(128, 252);
  fnCtx.quadraticCurveTo(132, 130, 128, 16);
  fnCtx.stroke();
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const y = 232 - t * 204;
    const span = (1 - Math.pow(t, 1.3)) * 96 + 8;
    for (const side of [-1, 1]) {
      fnCtx.fillStyle = i % 2 === 0 ? '#385625' : '#46682c';
      fnCtx.beginPath();
      fnCtx.moveTo(128, y);
      fnCtx.quadraticCurveTo(128 + side * span * 0.5, y - 9, 128 + side * span, y - 4);
      fnCtx.quadraticCurveTo(128 + side * span * 0.5, y + 6, 128, y + 5);
      fnCtx.closePath();
      fnCtx.fill();
    }
  }
  const fernTex = finalizeTexture(fnCanvas, maxAniso, true, 1, 1);
  fernTex.wrapS = THREE.ClampToEdgeWrapping;
  fernTex.wrapT = THREE.ClampToEdgeWrapping;
  textures.push(fernTex);

  // 7. Walnut Rifle Stock & Wildlife Fur Maps
  const [wCanvas, wCtx] = makeCanvas(256);
  wCtx.fillStyle = '#4a2b18';
  wCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    wCtx.fillStyle = y % 6 === 0 ? 'rgba(28,13,5,0.45)' : 'rgba(96,56,30,0.3)';
    wCtx.fillRect(0, y, 256, 2);
  }
  const walnutTex = finalizeTexture(wCanvas, maxAniso, true, 1, 1);
  textures.push(walnutTex);

  const makeFurTex = (base: string, streak1: string, streak2: string) => {
    const [fc, fCtx] = makeCanvas(256);
    fCtx.fillStyle = base;
    fCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2800; i++) {
      fCtx.fillStyle = Math.random() > 0.5 ? streak1 : streak2;
      fCtx.fillRect(Math.random() * 256, Math.random() * 256, 1.4, 7 + Math.random() * 7);
    }
    const tex = finalizeTexture(fc, maxAniso, true, 2, 2);
    textures.push(tex);
    return tex;
  };
  const elkFurTex = makeFurTex('#8c6745', 'rgba(120,89,60,0.45)', 'rgba(60,41,24,0.38)');
  const deerFurTex = makeFurTex('#94613b', 'rgba(130,88,56,0.45)', 'rgba(68,42,24,0.35)');
  const bearFurTex = makeFurTex('#211e1c', 'rgba(54,48,42,0.45)', 'rgba(12,10,9,0.52)');

  // Shared Terrain & Foliage Uniforms
  const terrainUniforms = {
    uFloorMap: { value: floorTex },
    uFloorNormal: { value: floorNormalTex },
    uRockMap: { value: rockTex },
    uRockNormal: { value: rockNormalTex },
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector2(1, 0) },
    uPlayerXZ: { value: new THREE.Vector2(0, 0) },
    uIsYukon: { value: 0.0 },
    uGrassCull: { value: new THREE.Vector2(88, 132) },
    uFoliageCullDist: { value: 360.0 },
  };

  const terrain = new THREE.MeshStandardMaterial({
    map: floorTex,
    normalMap: floorNormalTex,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.92,
    metalness: 0.02,
  });

  terrain.onBeforeCompile = (shader) => {
    shader.uniforms.uFloorMap = terrainUniforms.uFloorMap;
    shader.uniforms.uRockMap = terrainUniforms.uRockMap;
    shader.uniforms.uIsYukon = terrainUniforms.uIsYukon;
    shader.uniforms.uPlayerXZ = terrainUniforms.uPlayerXZ;

    shader.vertexShader =
      `
      varying vec3 vWorldPosition;
      varying vec3 vTerrainNormal;
      ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainNormal = normalize(mat3(modelMatrix) * normal);
        `
      );

    shader.fragmentShader =
      `
      uniform sampler2D uFloorMap;
      uniform sampler2D uRockMap;
      uniform float uIsYukon;
      uniform vec2 uPlayerXZ;
      varying vec3 vWorldPosition;
      varying vec3 vTerrainNormal;
      ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec2 tileUv = vWorldPosition.xz * 0.062;
        vec2 cliffUv = vec2(vWorldPosition.x + vWorldPosition.z, vWorldPosition.y * 1.45) * 0.045;
        vec3 floorCol = texture2D(uFloorMap, tileUv).rgb;
        vec3 rockCol = texture2D(uRockMap, cliffUv).rgb;
        vec3 snowCol = vec3(0.86, 0.89, 0.92);
        vec3 riverStone = rockCol * vec3(0.55, 0.56, 0.52);

        float upDot = clamp(vTerrainNormal.y, 0.0, 1.0);
        float rockMask = smoothstep(0.86, 0.64, upDot);
        float highRockMask = smoothstep(26.0, 44.0, vWorldPosition.y);
        rockMask = max(rockMask, highRockMask * 0.78);

        float snowMask = smoothstep(42.0, 68.0, vWorldPosition.y) * smoothstep(0.54, 0.80, upDot);
        float wetMask = 1.0 - smoothstep(-1.55, -0.45, vWorldPosition.y);

        float macro = sin(vWorldPosition.x * 0.014) * cos(vWorldPosition.z * 0.013) * 0.14;
        floorCol *= (0.95 + macro);

        if (uIsYukon > 2.5) {
          // Thunderhead Peaks 4 Mountain Biomes around Giant Central Lake:
          // West (x <= -|z|): hilly_treed | North (z < -|x|): snowy_treed | East (x >= |z|): hilly_barren | South (z > |x|): snowy_barren
          float ax = abs(vWorldPosition.x);
          float az = abs(vWorldPosition.z);
          float diagDiffA = vWorldPosition.x - vWorldPosition.z;
          float diagSum = vWorldPosition.x + vWorldPosition.z;

          float westMask = (1.0 - smoothstep(-55.0, 55.0, diagSum)) * (1.0 - smoothstep(-55.0, 55.0, vWorldPosition.x - vWorldPosition.z));
          float northMask = (1.0 - smoothstep(-55.0, 55.0, diagSum)) * smoothstep(-55.0, 55.0, vWorldPosition.x - vWorldPosition.z);
          float eastMask = smoothstep(-55.0, 55.0, diagSum) * smoothstep(-55.0, 55.0, diagDiffA);
          float southMask = smoothstep(-55.0, 55.0, diagSum) * (1.0 - smoothstep(-55.0, 55.0, diagDiffA));
          float wSum = max(0.0001, westMask + northMask + eastMask + southMask);
          westMask /= wSum;
          northMask /= wSum;
          eastMask /= wSum;
          southMask /= wSum;

          float cliffSlope = smoothstep(0.88, 0.50, upDot);
          float altRock = smoothstep(22.0, 52.0, vWorldPosition.y);
          float strata = sin(vWorldPosition.y * 1.45 + rockCol.r * 3.8 + vWorldPosition.x * 0.025) * 0.5 + 0.5;
          vec3 alpineGranite = mix(rockCol * vec3(0.46, 0.48, 0.53), rockCol * vec3(0.92, 0.89, 0.84), strata * 0.65);
          vec3 rustTalus = mix(alpineGranite, rockCol * vec3(0.74, 0.56, 0.42), smoothstep(0.45, 0.9, sin(vWorldPosition.x * 0.02 - vWorldPosition.z * 0.018) * 0.5 + 0.5) * 0.45);
          vec3 deepSnow = mix(vec3(0.84, 0.91, 0.98), vec3(0.97, 0.99, 1.0), smoothstep(0.3, 0.8, rockCol.r));
          vec3 glacierIce = mix(vec3(0.64, 0.83, 0.97), deepSnow, 0.52);

          // 1. Hilly Timberlands: rich conifer turf + mossy scree + jagged granite faces
          vec3 hillyTreedCol = mix(floorCol * vec3(0.66, 0.92, 0.48), alpineGranite, clamp(max(cliffSlope, altRock * 0.72), 0.0, 0.92));
          hillyTreedCol = mix(hillyTreedCol, deepSnow, smoothstep(56.0, 78.0, vWorldPosition.y) * smoothstep(0.55, 0.82, upDot));

          // Base Camp Alpine Snow Basin at (-265, 0): heavy snowpack basin across coastal plateau & framing pine slopes
          float dCamp = length(vWorldPosition.xz - vec2(-265.0, 0.0));
          float campSnowMask = (1.0 - smoothstep(68.0, 102.0, dCamp)) * smoothstep(0.42, 0.84, upDot);
          float campSnowRipple = sin(vWorldPosition.x * 0.12 + cos(vWorldPosition.z * 0.09) * 2.2) * 0.5 + 0.5;
          vec3 campBasinSnow = mix(vec3(0.86, 0.92, 0.98), vec3(0.97, 0.99, 1.0), campSnowRipple * 0.45 + 0.55);
          hillyTreedCol = mix(hillyTreedCol, campBasinSnow, campSnowMask);

          // 2. Snowy Boreal Ridges: snow-draped pine floor + dark boreal soil patches + snowy crags
          float borePatch = smoothstep(0.42, 0.78, sin(vWorldPosition.x * 0.045) * cos(vWorldPosition.z * 0.045) * 0.5 + 0.5);
          vec3 borealBase = mix(deepSnow, floorCol * vec3(0.58, 0.66, 0.52), borePatch * 0.32 * smoothstep(0.75, 0.95, upDot) * (1.0 - smoothstep(18.0, 42.0, vWorldPosition.y)));
          vec3 snowyTreedCol = mix(borealBase, alpineGranite, cliffSlope * 0.82);

          // 3. Barren Rocky Crags: pure exposed alpine granite, rust talus & dry gravel (zero green grass)
          vec3 hillyBarrenCol = mix(rustTalus * 0.92, alpineGranite, clamp(cliffSlope * 0.85 + altRock * 0.4, 0.0, 1.0));

          // 4. Glacier Spires: pure blinding high-alpine snowfields, glacial ice veins & dark slate cliff walls
          vec3 snowyBarrenCol = mix(glacierIce, alpineGranite * 0.82, smoothstep(0.74, 0.42, upDot));

          vec3 thBase =
            hillyTreedCol * westMask +
            snowyTreedCol * northMask +
            hillyBarrenCol * eastMask +
            snowyBarrenCol * southMask;

          vec3 shorelineShingle = mix(rockCol * vec3(0.54, 0.57, 0.60), vec3(0.72, 0.82, 0.90), northMask * 0.5 + southMask * 0.75);
          thBase = mix(thBase, shorelineShingle, wetMask * 0.82);
          diffuseColor.rgb *= thBase * 1.42;
        } else if (uIsYukon > 1.5) {
          // Tian Shan Highlands: Continuous Mainland Bamboo Groves (Central/West), Golden Steppe (South/East), and Celestial Peaks (North)
          float mtnBiome = 1.0 - smoothstep(-195.0, -105.0, vWorldPosition.z);
          float steppeZ = smoothstep(135.0, 225.0, vWorldPosition.z);
          float steppeX = smoothstep(100.0, 190.0, vWorldPosition.x) * smoothstep(-185.0, -105.0, vWorldPosition.z);
          float steppeBiome = clamp(steppeZ + steppeX, 0.0, 1.0) * (1.0 - mtnBiome);
          float bambooBiome = clamp(1.0 - mtnBiome - steppeBiome, 0.0, 1.0);

          vec3 peakSnow = vec3(0.96, 0.98, 1.0);
          vec3 peakRock = rockCol * vec3(0.48, 0.50, 0.56);
          vec3 celestialPeak = mix(peakRock, peakSnow, smoothstep(26.0, 46.0, vWorldPosition.y) * smoothstep(0.45, 0.82, upDot));

          vec3 bambooEarth = floorCol * vec3(0.68, 0.96, 0.54);
          vec3 goldenSteppe = floorCol * vec3(1.22, 1.04, 0.46);

          vec3 tianShanBase = mix(goldenSteppe, bambooEarth, bambooBiome);
          tianShanBase = mix(tianShanBase, celestialPeak, mtnBiome);

          float cliffFactor = smoothstep(0.82, 0.48, upDot);
          tianShanBase = mix(tianShanBase, peakRock * 1.15, cliffFactor * 0.88);

          vec3 riverBank = rockCol * vec3(0.74, 0.68, 0.56);
          tianShanBase = mix(tianShanBase, riverBank, wetMask * 0.72);

          diffuseColor.rgb *= tianShanBase * 1.38;
        } else if (uIsYukon > 0.5) {
          // Yukon Divide Deep Subarctic Snowscape: Crisp Wind-Sculpted Snowdrifts, Frosted Basalt Crags & Glacial Ice Veins (zero green grass)
          float glacierBiome = 1.0 - smoothstep(-205.0, -125.0, vWorldPosition.z);
          float tundraZ = smoothstep(125.0, 215.0, vWorldPosition.z);
          float tundraX = smoothstep(100.0, 190.0, vWorldPosition.x) * smoothstep(-190.0, -100.0, vWorldPosition.z);
          float tundraBiome = clamp(tundraZ + tundraX, 0.0, 1.0) * (1.0 - glacierBiome);

          float sastrugi1 = sin(vWorldPosition.x * 0.048 + cos(vWorldPosition.z * 0.034) * 2.4) * 0.5 + 0.5;
          float sastrugi2 = sin(vWorldPosition.x * 0.19 - vWorldPosition.z * 0.14 + rockCol.r * 1.5) * 0.5 + 0.5;
          float snowRipple = sastrugi1 * 0.65 + sastrugi2 * 0.35;

          vec3 freshSnow = vec3(0.97, 0.99, 1.0);
          vec3 windTroughSnow = vec3(0.84, 0.91, 0.98);
          vec3 driftedSnow = mix(windTroughSnow, freshSnow, smoothstep(0.18, 0.84, snowRipple));
          // Subtle powder grain from floor map luminance without any green tint
          float snowGrain = dot(floorCol, vec3(0.3, 0.4, 0.3));
          driftedSnow *= (0.98 + snowGrain * 0.22);

          vec3 basaltRock = rockCol * vec3(0.56, 0.60, 0.68);
          vec3 glacierIce = mix(rockCol * vec3(0.58, 0.82, 0.98), vec3(0.70, 0.90, 1.0), 0.55);

          // Steep rocky faces show frosted slate + blue glacier veins, while ledges & valleys stay blanketed in deep snow
          float steepCliff = smoothstep(0.76, 0.44, upDot);
          float highPeakExposure = glacierBiome * smoothstep(22.0, 48.0, vWorldPosition.y) * smoothstep(0.88, 0.54, upDot);
          float exposedRock = clamp(max(steepCliff, highPeakExposure), 0.0, 0.92);
          // Even steep slopes hold snow shelves where sastrugi catches
          exposedRock *= (1.0 - smoothstep(0.58, 0.92, upDot) * 0.75);

          vec3 slopeCol = mix(basaltRock, glacierIce, smoothstep(14.0, 46.0, vWorldPosition.y) * 0.68 + tundraBiome * 0.12);
          vec3 yukonBlend = mix(driftedSnow, slopeCol, exposedRock);

          // Frozen icy shoreline crust right at water edge
          vec3 frozenShore = mix(vec3(0.76, 0.86, 0.95), basaltRock * 0.95, 0.28);
          yukonBlend = mix(yukonBlend, frozenShore, wetMask * 0.85);
          diffuseColor.rgb *= yukonBlend * 1.46;
        } else {
          // Timberline Reserve 3-Biome Ground Tinting + Stratified Stony Hills & Green Pocket Benches
          float mtnBiome = 1.0 - smoothstep(-215.0, -135.0, vWorldPosition.z);
          float plainsZ = smoothstep(135.0, 225.0, vWorldPosition.z);
          float plainsX = smoothstep(105.0, 195.0, vWorldPosition.x) * smoothstep(-200.0, -110.0, vWorldPosition.z);
          float plainsBiome = clamp(plainsZ + plainsX, 0.0, 1.0) * (1.0 - mtnBiome);

          // Multi-scale rock strata & crevice detail near player; fast rockCol blend in far distance
          float distCam = length(vWorldPosition.xz - uPlayerXZ);
          vec3 rockDetail = rockCol;
          if (distCam < 220.0) {
            vec2 rockDetailUv = vWorldPosition.xz * 0.145 + vec2(vWorldPosition.y * 0.18, -vWorldPosition.y * 0.13);
            rockDetail = texture2D(uRockMap, rockDetailUv).rgb;
          }
          float strataBand = sin(vWorldPosition.y * 1.38 + rockCol.r * 3.6 + vWorldPosition.x * 0.035) * 0.5 + 0.5;
          float grainCrevice = smoothstep(0.18, 0.88, rockCol.g * rockDetail.g * 2.25);

          vec3 graniteLight = mix(rockCol * vec3(1.02, 0.96, 0.89), rockDetail * vec3(0.86, 0.82, 0.76), 0.42);
          vec3 slateShadow = rockCol * vec3(0.42, 0.45, 0.49);
          vec3 layeredStone = mix(slateShadow, graniteLight, clamp(strataBand * 0.45 + grainCrevice * 0.55, 0.0, 1.0));
          // Subtle warm iron/granite ochre stain on mid-cliff ledges
          float ochreWash = smoothstep(0.55, 0.92, sin(vWorldPosition.x * 0.025 - vWorldPosition.z * 0.021) * 0.5 + 0.5);
          layeredStone = mix(layeredStone, layeredStone * vec3(1.12, 0.98, 0.84), ochreWash * 0.34);

          // Exact harmonic green pocket field matching terrain.ts mountainGreenPocketFactor
          float pw1 = sin(vWorldPosition.x * 0.032 + vWorldPosition.z * 0.025 + 1.1)
                    * cos(vWorldPosition.x * 0.021 - vWorldPosition.z * 0.036 - 0.7);
          float pw2 = sin(vWorldPosition.x * 0.064 - vWorldPosition.z * 0.044 + 2.4)
                    * cos(vWorldPosition.x * 0.048 + vWorldPosition.z * 0.058 + 1.3);
          float pw3 = sin(vWorldPosition.x * 0.115 + vWorldPosition.z * 0.092 - 0.5) * 0.35;
          float pocketRaw = pw1 * 0.58 + pw2 * 0.30 + pw3 * 0.12;
          float pocketMask = smoothstep(0.05, 0.31, pocketRaw);
          float alpineBand = 1.0 - smoothstep(42.0, 56.0, vWorldPosition.y);
          float mtnPocket = mtnBiome * pocketMask * smoothstep(0.68, 0.87, upDot) * alpineBand;

          vec3 alpineTurf = floorCol * vec3(0.76, 1.14, 0.58);
          vec3 mossyRim = mix(layeredStone * vec3(0.72, 0.86, 0.60), alpineTurf, 0.55);
          float rimHalo = smoothstep(0.02, 0.16, pocketRaw) * (1.0 - smoothstep(0.18, 0.36, pocketRaw)) * mtnBiome * smoothstep(0.62, 0.85, upDot) * alpineBand;

          vec3 plainsFloor = floorCol * vec3(1.38, 1.18, 0.72);
          // Bare stony hill ground outside green pockets: crushed scree & weathered slate
          vec3 mtnStonyFloor = mix(layeredStone * vec3(0.86, 0.84, 0.80), floorCol * vec3(0.76, 0.74, 0.66), 0.28);
          vec3 mtnFloor = mix(mtnStonyFloor, mossyRim, rimHalo * 0.82);
          mtnFloor = mix(mtnFloor, alpineTurf, mtnPocket);

          floorCol = mix(floorCol, plainsFloor, plainsBiome);
          floorCol = mix(floorCol, mtnFloor, mtnBiome);

          rockMask = max(rockMask, mtnBiome * 0.68 * smoothstep(8.0, 24.0, vWorldPosition.y));
          rockMask *= (1.0 - mtnPocket * 0.94);

          float mtnSnowMask = smoothstep(50.0, 74.0, vWorldPosition.y) * smoothstep(0.54, 0.80, upDot);
          vec3 blended = mix(floorCol, layeredStone, rockMask);
          blended = mix(blended, riverStone, wetMask * 0.85);
          blended = mix(blended, snowCol, mtnSnowMask);
          diffuseColor.rgb *= blended * 1.45;
        }
        `
      );
  };

  const applyFoliageWind = (mat: THREE.MeshStandardMaterial, heightScale: number, amp: number) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = terrainUniforms.uTime;
      shader.uniforms.uWind = terrainUniforms.uWind;
      shader.uniforms.uPlayerXZ = terrainUniforms.uPlayerXZ;
      shader.uniforms.uFoliageCullDist = terrainUniforms.uFoliageCullDist;
      shader.vertexShader =
        `
        uniform float uTime;
        uniform vec2 uWind;
        uniform vec2 uPlayerXZ;
        uniform float uFoliageCullDist;
        ` +
        shader.vertexShader
          .replace(
            '#include <begin_vertex>',
            `
            #include <begin_vertex>
            float _foliageCulled = 0.0;
            #ifdef USE_INSTANCING
              vec2 _fInstXZ = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
              if (distance(_fInstXZ, uPlayerXZ) > uFoliageCullDist) {
                _foliageCulled = 1.0;
                transformed = vec3(0.0);
              } else {
                float hFrac = clamp(position.y / ${heightScale.toFixed(1)}, 0.0, 1.0);
                float phase = _fInstXZ.x * 0.25 + _fInstXZ.y * 0.29;
                float flutter = sin(uTime * 1.85 + phase + position.y * 0.4) * ${amp.toFixed(2)};
                transformed.x += uWind.x * flutter * hFrac;
                transformed.z += uWind.y * flutter * hFrac;
              }
            #endif
            `
          )
          .replace(
            '#include <fog_vertex>',
            `
            #include <fog_vertex>
            if (_foliageCulled > 0.5) {
              gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            }
            `
          );
    };
  };

  const pineBark = new THREE.MeshStandardMaterial({
    map: barkTex,
    normalMap: barkNormalTex,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.94,
    metalness: 0.02,
  });

  const pineFoliage = new THREE.MeshStandardMaterial({
    map: pineBoughTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.02,
  });
  applyFoliageWind(pineFoliage, 14.0, 0.16);

  const spruceFoliage = new THREE.MeshStandardMaterial({
    map: spruceTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.02,
  });
  applyFoliageWind(spruceFoliage, 15.0, 0.22);

  const birchBark = new THREE.MeshStandardMaterial({
    map: birchBarkTex,
    normalMap: birchBarkNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.78,
    metalness: 0.02,
  });

  const birchFoliage = new THREE.MeshStandardMaterial({
    map: birchLeafTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.02,
  });
  applyFoliageWind(birchFoliage, 11.0, 0.26);

  const oakBark = new THREE.MeshStandardMaterial({
    map: oakBarkTex,
    normalMap: oakBarkNormal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughness: 0.95,
    metalness: 0.02,
  });

  const oakFoliage = new THREE.MeshStandardMaterial({
    map: oakLeafTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  });
  applyFoliageWind(oakFoliage, 12.0, 0.18);

  const fernMat = new THREE.MeshStandardMaterial({
    map: fernTex,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.0,
  });
  applyFoliageWind(fernMat, 0.85, 0.1);

  const rock = new THREE.MeshStandardMaterial({
    map: rockTex,
    normalMap: rockNormalTex,
    normalScale: new THREE.Vector2(1.65, 1.65),
    vertexColors: true,
    roughness: 0.84,
    metalness: 0.05,
  });

  // 3D Curved Grass Blades Material (vertexColors + chlorophyll gradient texture + rich wind wave)
  const grass = new THREE.MeshStandardMaterial({
    map: grassTex,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.02,
  });
  grass.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = terrainUniforms.uTime;
    shader.uniforms.uWind = terrainUniforms.uWind;
    shader.uniforms.uPlayerXZ = terrainUniforms.uPlayerXZ;
    shader.uniforms.uGrassCull = terrainUniforms.uGrassCull;
    shader.vertexShader =
      `
      uniform float uTime;
      uniform vec2 uWind;
      uniform vec2 uPlayerXZ;
      uniform vec2 uGrassCull;
      ` +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float _grassCulled = 0.0;
          #ifdef USE_INSTANCING
            vec2 instXZ = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
            float distToPlayer = distance(instXZ, uPlayerXZ);
            float distScale = 1.0 - smoothstep(uGrassCull.x, uGrassCull.y, distToPlayer);
            if (distScale <= 0.01) {
              _grassCulled = 1.0;
              transformed = vec3(0.0);
            } else {
              float hFactor = clamp(position.y / 0.85, 0.0, 1.0);
              float phase = instXZ.x * 0.28 + instXZ.y * 0.34;
              float gust = sin(uTime * 2.2 + phase) * 0.22 + sin(uTime * 4.3 + phase * 1.6) * 0.07;
              transformed *= distScale;
              transformed.x += uWind.x * gust * hFactor * hFactor;
              transformed.z += uWind.y * gust * hFactor * hFactor;
            }
          #endif
          `
        )
        .replace(
          '#include <fog_vertex>',
          `
          #include <fog_vertex>
          if (_grassCulled > 0.5) {
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          }
          `
        );
  };

  const water = new THREE.MeshStandardMaterial({
    color: 0x1b3c41,
    roughness: 0.12,
    metalness: 0.24,
    transparent: true,
    opacity: 0.88,
  });
  water.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = terrainUniforms.uTime;
    shader.vertexShader =
      `
      uniform float uTime;
      ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.y += sin(position.x * 0.9 + uTime * 2.1) * 0.025 + cos(position.z * 1.1 - uTime * 1.7) * 0.02;
        `
      );
  };

  const elkFur = new THREE.MeshStandardMaterial({ map: elkFurTex, roughness: 0.85, metalness: 0.02 });
  const elkMane = new THREE.MeshStandardMaterial({ color: 0x3b281a, roughness: 0.9, metalness: 0.02 });
  const deerFur = new THREE.MeshStandardMaterial({ map: deerFurTex, roughness: 0.82, metalness: 0.02 });
  const deerBelly = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.86, metalness: 0.0 });
  const bearFur = new THREE.MeshStandardMaterial({ map: bearFurTex, roughness: 0.92, metalness: 0.03 });
  const antler = new THREE.MeshStandardMaterial({ color: 0xd5c4a1, roughness: 0.62, metalness: 0.04 });
  const rifleStock = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.56, metalness: 0.06 });
  const rifleSteel = new THREE.MeshPhysicalMaterial({
    color: 0x20262c,
    roughness: 0.24,
    metalness: 0.92,
    anisotropy: 0.65,
  });
  const scopeGlass = new THREE.MeshPhysicalMaterial({
    color: 0x7cb0c4,
    roughness: 0.05,
    metalness: 0.14,
    transparent: true,
    opacity: 0.44,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const brassAccent = new THREE.MeshPhysicalMaterial({
    color: 0xd49b35,
    roughness: 0.22,
    metalness: 0.94,
    anisotropy: 0.5,
  });

  // Woven Canvas & Base Camp Materials
  const [cvCanvas, cvCtx] = makeCanvas(256);
  cvCtx.fillStyle = '#d4c8ae';
  cvCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) {
    cvCtx.fillStyle = i % 8 === 0 ? 'rgba(95,82,64,0.12)' : 'rgba(255,250,238,0.15)';
    cvCtx.fillRect(i, 0, 2, 256);
    cvCtx.fillRect(0, i, 256, 2);
  }
  const canvasTex = finalizeTexture(cvCanvas, maxAniso, true, 3, 3);
  textures.push(canvasTex);

  const canvasTent = new THREE.MeshStandardMaterial({
    map: canvasTex,
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const canvasTrim = new THREE.MeshStandardMaterial({ color: 0x3b4938, roughness: 0.86, side: THREE.DoubleSide });
  const cedarWood = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.72, metalness: 0.04 });
  const stoneHearth = new THREE.MeshStandardMaterial({
    map: rockTex,
    normalMap: rockNormalTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const charredLog = new THREE.MeshStandardMaterial({ color: 0x221b17, roughness: 0.95, metalness: 0.02 });
  const fireGlow = new THREE.MeshBasicMaterial({ color: 0xff8a24, transparent: true, opacity: 0.92 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd19c78, roughness: 0.72, metalness: 0.02 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.68, metalness: 0.05 });
  const clothButcher = new THREE.MeshStandardMaterial({ color: 0xb93f32, roughness: 0.84 });
  const clothGunsmith = new THREE.MeshStandardMaterial({ color: 0x374c5e, roughness: 0.84 });
  const clothRealtor = new THREE.MeshStandardMaterial({ color: 0x3f5e42, roughness: 0.84 });
  const clothRealEstate = clothRealtor;
  const clothTaxidermist = new THREE.MeshStandardMaterial({ color: 0x6f5438, roughness: 0.84 });
  const clothVehicle = new THREE.MeshStandardMaterial({ color: 0x4b555c, roughness: 0.84 });
  const clothTrader = new THREE.MeshStandardMaterial({ color: 0x8f4328, roughness: 0.84 });

  const snowWhiteFur = new THREE.MeshStandardMaterial({
    color: 0xeef3f7,
    roughness: 0.88,
    metalness: 0.01,
  });
  const muskoxFur = new THREE.MeshStandardMaterial({
    color: 0x2c201a,
    roughness: 0.94,
    metalness: 0.02,
  });
  const mooseFur = new THREE.MeshStandardMaterial({
    color: 0x35251a,
    roughness: 0.88,
    metalness: 0.02,
  });
  const arcticSlateFur = new THREE.MeshStandardMaterial({
    color: 0x515862,
    roughness: 0.86,
    metalness: 0.02,
  });
  const frostTimber = new THREE.MeshStandardMaterial({
    map: birchBarkTex,
    color: 0x8b959d,
    roughness: 0.84,
    metalness: 0.04,
  });
  const galvanizedZinc = new THREE.MeshStandardMaterial({
    color: 0x7a8a97,
    roughness: 0.44,
    metalness: 0.62,
  });

  // =========================================================================
  // YUKON-EXCLUSIVE SNOW, FROSTED BOULDER, DORMANT WINTER BRUSH & 4 SNOWY TREE MATERIALS
  // =========================================================================
  // Sculpted Wind-Packed Snow Texture + Normal Map
  const snowSize = 256;
  const [snCanvas, snCtx] = makeCanvas(snowSize);
  const snImg = snCtx.createImageData(snowSize, snowSize);
  const snHeight = new Float32Array(snowSize * snowSize);
  for (let y = 0; y < snowSize; y++) {
    for (let x = 0; x < snowSize; x++) {
      const u = (x / snowSize) * 8;
      const v = (y / snowSize) * 8;
      const drift = tileableFbm(u * 0.9, v * 1.4, 8, 3);
      const sparkle = tileableFbm(u * 6, v * 6, 48, 2);
      const h = drift * 0.72 + sparkle * 0.28;
      snHeight[y * snowSize + x] = h;
      const idx = (y * snowSize + x) * 4;
      const base = 236 + h * 19;
      snImg.data[idx] = Math.round(Math.min(255, base - 2));
      snImg.data[idx + 1] = Math.round(Math.min(255, base + 1));
      snImg.data[idx + 2] = Math.round(Math.min(255, base + 5));
      snImg.data[idx + 3] = 255;
    }
  }
  snCtx.putImageData(snImg, 0, 0);
  const yukonSnowTex = finalizeTexture(snCanvas, maxAniso, true, 2, 2);
  const yukonSnowNormTex = finalizeTexture(heightToNormalCanvas(snHeight, snowSize, 3.2), maxAniso, false, 2, 2);
  textures.push(yukonSnowTex, yukonSnowNormTex);

  const yukonSnowMat = new THREE.MeshStandardMaterial({
    map: yukonSnowTex,
    normalMap: yukonSnowNormTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.74,
    metalness: 0.02,
  });

  // Frosted Basalt Boulder Material (piles white snow on upward-facing facets!)
  const yukonRockMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    normalMap: rockNormalTex,
    normalScale: new THREE.Vector2(1.55, 1.55),
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.05,
  });
  yukonRockMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `varying float vYukonTopCap;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vYukonTopCap = smoothstep(0.18, 0.62, normal.y);`
      );
    shader.fragmentShader =
      `varying float vYukonTopCap;\n` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.74, 0.80, 0.90), vec3(0.91, 0.95, 0.99), vYukonTopCap * 0.92);`
      );
  };

  // Dormant Frosted Winter Sedge & Twigs (zero green!)
  const [wbCanvas, wbCtx] = makeCanvas(256);
  const wbGrad = wbCtx.createLinearGradient(0, 256, 0, 0);
  wbGrad.addColorStop(0, '#5a5f66');
  wbGrad.addColorStop(0.45, '#969da6');
  wbGrad.addColorStop(0.78, '#ced8e2');
  wbGrad.addColorStop(1, '#f0f6fc');
  wbCtx.fillStyle = wbGrad;
  wbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    const x = (i / 39) * 256;
    wbCtx.strokeStyle = i % 3 === 0 ? 'rgba(65, 72, 82, 0.35)' : 'rgba(248, 252, 255, 0.45)';
    wbCtx.lineWidth = 2;
    wbCtx.beginPath();
    wbCtx.moveTo(x, 256);
    wbCtx.lineTo(x, 0);
    wbCtx.stroke();
  }
  const yukonBrushTex = finalizeTexture(wbCanvas, maxAniso, true, 1, 1);
  textures.push(yukonBrushTex);

  const yukonWinterBrushMat = new THREE.MeshStandardMaterial({
    map: yukonBrushTex,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  });
  yukonWinterBrushMat.onBeforeCompile = grass.onBeforeCompile;

  // Helper to paint snow-frosted foliage card texture for the 4 distinct Yukon trees
  const makeFrostedConiferTex = (palette: string[], snowAmt: number, isSpruceCurtain: boolean): THREE.CanvasTexture => {
    const [fc, fCtx] = makeCanvas(512);
    fCtx.clearRect(0, 0, 512, 512);
    if (isSpruceCurtain) {
      fCtx.strokeStyle = '#312b26';
      fCtx.lineWidth = 10;
      fCtx.lineCap = 'round';
      fCtx.beginPath();
      fCtx.moveTo(40, 62);
      fCtx.quadraticCurveTo(256, 30, 472, 82);
      fCtx.stroke();
      for (let b = 0; b < 14; b++) {
        const t = b / 13;
        const sx = 64 + t * 384;
        const sy = 56 - Math.sin(t * Math.PI) * 18 + t * 14;
        const dropLen = 210 + Math.sin(t * Math.PI) * 190 + (Math.random() - 0.5) * 60;
        const swayX = (Math.random() - 0.5) * 34;
        drawBranchStem(fCtx, sx, sy, sx + swayX, sy + dropLen, 4.5, 1.5);
        for (let k = 0; k <= 9; k++) {
          const f = k / 9;
          const px = sx + swayX * f;
          const py = sy + dropLen * f;
          drawNeedleCluster(fCtx, px, py, Math.PI * 0.5 + (Math.random() - 0.5) * 0.25, 0.58 * (1 - f * 0.28), palette);
        }
      }
      // Heavy frost snow cap along the upper bough ridge & draping snow tips
      for (let i = 0; i < Math.round(95 * snowAmt); i++) {
        const t = Math.random();
        const sx = 54 + t * 404;
        const sy = 44 - Math.sin(t * Math.PI) * 16 + t * 16 + Math.random() * 58;
        fCtx.fillStyle = Math.random() > 0.3 ? '#edf5fb' : '#d6e7f4';
        fCtx.beginPath();
        fCtx.ellipse(sx, sy, 14 + Math.random() * 18, 7 + Math.random() * 10, 0, 0, Math.PI * 2);
        fCtx.fill();
      }
    } else {
      drawBranchStem(fCtx, 256, 502, 256, 62, 14, 4);
      for (const [x0, y0, x1, y1, sc] of subBranches) {
        drawBranchStem(fCtx, x0, y0, x1, y1, 7 * sc, 2.5);
        for (let s = 1; s <= 6; s++) {
          const t = s / 6;
          const px = x0 + (x1 - x0) * t;
          const py = y0 + (y1 - y0) * t;
          const ang = Math.atan2(y1 - y0, x1 - x0);
          drawNeedleCluster(fCtx, px, py, ang, sc * (0.75 + (1 - t) * 0.35), palette);
        }
      }
      for (let s = 0; s < 10; s++) {
        const t = s / 9;
        drawNeedleCluster(fCtx, 256, 440 - t * 380, -Math.PI / 2, 0.95 - t * 0.35, palette);
      }
      for (let i = 0; i < Math.round(115 * snowAmt); i++) {
        const cx = 84 + Math.random() * 344;
        const cy = 62 + Math.random() * 310;
        if (Math.hypot((cx - 256) / 185, (cy - 230) / 185) > 1.0) continue;
        fCtx.fillStyle = Math.random() > 0.35 ? '#eef6fc' : '#d7e6f2';
        fCtx.beginPath();
        fCtx.ellipse(cx, cy, 12 + Math.random() * 16, 6 + Math.random() * 9, (Math.random() - 0.5) * 0.5, 0, Math.PI * 2);
        fCtx.fill();
      }
    }
    const tex = finalizeTexture(fc, maxAniso, true, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    textures.push(tex);
    return tex;
  };

  const makeFrostedOakTex = (leafPalette: string[], snowCount: number): THREE.CanvasTexture => {
    const [oc, oCtx] = makeCanvas(512);
    oCtx.clearRect(0, 0, 512, 512);
    drawBranchStem(oCtx, 256, 488, 256, 130, 11, 3.5);
    drawBranchStem(oCtx, 256, 370, 122, 240, 6, 2);
    drawBranchStem(oCtx, 256, 360, 392, 245, 6, 2);
    drawBranchStem(oCtx, 256, 250, 138, 120, 5, 1.8);
    drawBranchStem(oCtx, 256, 250, 372, 125, 5, 1.8);
    const drawWinterOakLeaf = (cx: number, cy: number, ang: number, size: number, fill: string) => {
      oCtx.save();
      oCtx.translate(cx, cy);
      oCtx.rotate(ang);
      oCtx.fillStyle = fill;
      oCtx.beginPath();
      oCtx.moveTo(0, 0);
      oCtx.bezierCurveTo(size * 0.2, -size * 0.25, size * 0.32, -size * 0.42, size * 0.42, -size * 0.26);
      oCtx.bezierCurveTo(size * 0.55, -size * 0.45, size * 0.72, -size * 0.42, size * 0.8, -size * 0.22);
      oCtx.quadraticCurveTo(size * 1.02, -size * 0.14, size, 0);
      oCtx.quadraticCurveTo(size * 1.02, size * 0.14, size * 0.8, size * 0.22);
      oCtx.bezierCurveTo(size * 0.72, size * 0.42, size * 0.55, size * 0.45, size * 0.42, size * 0.26);
      oCtx.bezierCurveTo(size * 0.32, size * 0.42, size * 0.2, size * 0.25, 0, 0);
      oCtx.fill();
      oCtx.restore();
    };
    for (let i = 0; i < 155; i++) {
      const cx = 82 + Math.random() * 348;
      const cy = 66 + Math.random() * 350;
      if (Math.hypot((cx - 256) / 185, (cy - 245) / 185) > 1.02) continue;
      const ang = (Math.random() > 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5) + (Math.random() - 0.5) * 1.8;
      drawWinterOakLeaf(cx, cy, ang, 26 + Math.random() * 22, leafPalette[Math.floor(Math.random() * leafPalette.length)]);
    }
    for (let i = 0; i < snowCount; i++) {
      const cx = 86 + Math.random() * 340;
      const cy = 62 + Math.random() * 290;
      if (Math.hypot((cx - 256) / 182, (cy - 220) / 175) > 1.0) continue;
      oCtx.fillStyle = Math.random() > 0.3 ? '#f0f6fc' : '#d5e4f0';
      oCtx.beginPath();
      oCtx.ellipse(cx, cy, 14 + Math.random() * 18, 8 + Math.random() * 11, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
      oCtx.fill();
    }
    const tex = finalizeTexture(oc, maxAniso, true, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    textures.push(tex);
    return tex;
  };

  // Yukon Tree 0: Snow-Capped Boreal Black/Blue Spruce
  const yukonSpruceTex = makeFrostedConiferTex(['#26443f', '#335852', '#446f67', '#dcecf7'], 1.2, true);
  const yukonSpruceFoliage = new THREE.MeshStandardMaterial({
    map: yukonSpruceTex,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  });
  applyFoliageWind(yukonSpruceFoliage, 15.0, 0.2);

  // Yukon Tree 1: Snow-Crusted Subarctic Scots Pine
  const yukonPineTex = makeFrostedConiferTex(['#2a4d3b', '#39634b', '#4d7a5e', '#e1eef8'], 1.15, false);
  const yukonPineFoliage = new THREE.MeshStandardMaterial({
    map: yukonPineTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  });
  applyFoliageWind(yukonPineFoliage, 14.0, 0.16);

  // Yukon Tree 2: Frosted Boreal White Oak (pale ash-silver bark + snow-dusted marcescent amber/frost leaves)
  const yukonOakBark = new THREE.MeshStandardMaterial({
    map: oakBarkTex,
    normalMap: oakBarkNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: 0xb9c2ca,
    roughness: 0.92,
    metalness: 0.02,
  });
  const yukonOakTex = makeFrostedOakTex(['#7a6750', '#8f7b62', '#64594a', '#a89a87', '#d8e4ee'], 115);
  const yukonOakFoliage = new THREE.MeshStandardMaterial({
    map: yukonOakTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  });
  applyFoliageWind(yukonOakFoliage, 12.0, 0.16);

  // Yukon Tree 3: Subarctic Dark Oak (charcoal-ebony bark + deep winter umber/crimson leaves + thick white snow patches)
  const yukonDarkOakBark = new THREE.MeshStandardMaterial({
    map: oakBarkTex,
    normalMap: oakBarkNormal,
    normalScale: new THREE.Vector2(1.55, 1.55),
    color: 0x3b383d,
    roughness: 0.94,
    metalness: 0.03,
  });
  const yukonDarkOakTex = makeFrostedOakTex(['#3b2a25', '#4c342b', '#2b2528', '#5e4438', '#dde8f2'], 135);
  const yukonDarkOakFoliage = new THREE.MeshStandardMaterial({
    map: yukonDarkOakTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  });
  applyFoliageWind(yukonDarkOakFoliage, 12.0, 0.14);

  // Tian Shan Asian Exclusive Materials
  // 1. Tien Shan Spruce (Schrenk's Spruce)
  const tianShanSpruceBark = new THREE.MeshStandardMaterial({
    map: barkTex,
    normalMap: barkNormalTex,
    color: 0x42342c,
    roughness: 0.92,
    metalness: 0.02,
  });
  const tianShanSpruceTex = makeFrostedConiferTex(['#193930', '#204a3e', '#2c5d4f', '#3b7060'], 0.95, false);
  const tianShanSpruceFoliage = new THREE.MeshStandardMaterial({
    map: tianShanSpruceTex,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.75,
    metalness: 0.02,
  });
  applyFoliageWind(tianShanSpruceFoliage, 16.0, 0.18);

  // 2. Wild Peach / Cherry Blossom
  const wildPeachBark = new THREE.MeshStandardMaterial({
    map: birchBarkTex,
    color: 0x543c32,
    roughness: 0.85,
    metalness: 0.02,
  });
  const makePeachBlossomTex = (): THREE.CanvasTexture => {
    const [pc, pCtx] = makeCanvas(512);
    pCtx.clearRect(0, 0, 512, 512);
    drawBranchStem(pCtx, 256, 490, 256, 140, 10, 3);
    drawBranchStem(pCtx, 256, 380, 110, 230, 6, 2);
    drawBranchStem(pCtx, 256, 370, 400, 240, 6, 2);
    const petals = ['#f472b6', '#fca5a5', '#fbcfe8', '#fda4af', '#fff1f2'];
    for (let i = 0; i < 220; i++) {
      const cx = 70 + Math.random() * 372;
      const cy = 50 + Math.random() * 380;
      if (Math.hypot((cx - 256) / 195, (cy - 240) / 185) > 1.0) continue;
      pCtx.fillStyle = petals[Math.floor(Math.random() * petals.length)];
      pCtx.beginPath();
      pCtx.arc(cx, cy, 7 + Math.random() * 9, 0, Math.PI * 2);
      pCtx.fill();
    }
    const tex = finalizeTexture(pc, maxAniso, true, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    textures.push(tex);
    return tex;
  };
  const wildPeachFoliage = new THREE.MeshStandardMaterial({
    map: makePeachBlossomTex(),
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  });
  applyFoliageWind(wildPeachFoliage, 13.0, 0.22);

  // 3. Highland Giant Bamboo
  const bambooCulmMat = new THREE.MeshStandardMaterial({
    color: 0x588142,
    roughness: 0.42,
    metalness: 0.08,
  });
  const makeBambooFanTex = (): THREE.CanvasTexture => {
    const [bc, bCtx] = makeCanvas(512);
    bCtx.clearRect(0, 0, 512, 512);
    bCtx.fillStyle = '#4d7c0f';
    const drawLeaf = (x0: number, y0: number, len: number, w: number, ang: number) => {
      bCtx.save();
      bCtx.translate(x0, y0);
      bCtx.rotate(ang);
      bCtx.beginPath();
      bCtx.moveTo(0, 0);
      bCtx.quadraticCurveTo(len * 0.4, -w * 0.5, len, 0);
      bCtx.quadraticCurveTo(len * 0.4, w * 0.5, 0, 0);
      bCtx.fill();
      bCtx.restore();
    };
    for (let i = 0; i < 35; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.8;
      drawLeaf(256 + (Math.random() - 0.5) * 120, 360 + (Math.random() - 0.5) * 80, 110 + Math.random() * 60, 16 + Math.random() * 8, ang);
    }
    const tex = finalizeTexture(bc, maxAniso, true, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    textures.push(tex);
    return tex;
  };
  const bambooFoliageMat = new THREE.MeshStandardMaterial({
    map: makeBambooFanTex(),
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.05,
  });
  applyFoliageWind(bambooFoliageMat, 15.0, 0.26);

  // 4. Ancient Golden Ginkgo
  const goldenGinkgoBark = new THREE.MeshStandardMaterial({
    map: oakBarkTex,
    color: 0x6e594a,
    roughness: 0.9,
    metalness: 0.02,
  });
  const makeGinkgoFoliageTex = (): THREE.CanvasTexture => {
    const [gc, gCtx] = makeCanvas(512);
    gCtx.clearRect(0, 0, 512, 512);
    drawBranchStem(gCtx, 256, 490, 256, 140, 10, 3);
    drawBranchStem(gCtx, 256, 380, 120, 240, 6, 2);
    drawBranchStem(gCtx, 256, 370, 390, 240, 6, 2);
    const yellows = ['#eab308', '#facc15', '#fde047', '#ca8a04', '#fef08a'];
    for (let i = 0; i < 240; i++) {
      const cx = 80 + Math.random() * 352;
      const cy = 60 + Math.random() * 360;
      if (Math.hypot((cx - 256) / 190, (cy - 240) / 180) > 1.0) continue;
      gCtx.fillStyle = yellows[Math.floor(Math.random() * yellows.length)];
      gCtx.beginPath();
      gCtx.arc(cx, cy, 9 + Math.random() * 8, 0, Math.PI, false);
      gCtx.fill();
    }
    const tex = finalizeTexture(gc, maxAniso, true, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    textures.push(tex);
    return tex;
  };
  const goldenGinkgoFoliage = new THREE.MeshStandardMaterial({
    map: makeGinkgoFoliageTex(),
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  });
  applyFoliageWind(goldenGinkgoFoliage, 12.0, 0.18);

  // Asian Camp & Building Materials
  const asianRedLacquer = new THREE.MeshStandardMaterial({
    color: 0x9b1c1c, // Vermilion lacquer
    roughness: 0.28,
    metalness: 0.18,
  });
  const asianGoldTrim = new THREE.MeshPhysicalMaterial({
    color: 0xd97706, // Gilded bronze/gold
    metalness: 0.88,
    roughness: 0.25,
    reflectivity: 0.9,
    clearcoat: 0.4,
  });
  const asianRoofTile = new THREE.MeshStandardMaterial({
    color: 0x334155, // Glazed slate-grey tile
    roughness: 0.45,
    metalness: 0.12,
  });
  const feltYurtMat = new THREE.MeshStandardMaterial({
    color: 0xf1f0ea, // Nomadic wool felt
    roughness: 0.96,
    metalness: 0.0,
  });
  const carvedJade = new THREE.MeshPhysicalMaterial({
    color: 0x059669,
    roughness: 0.15,
    transmission: 0.35,
    thickness: 0.5,
    ior: 1.6,
  });

  // Asian Animal Materials
  const snowLeopardFur = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.88,
    metalness: 0.02,
  });
  const redPandaFur = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.85,
    metalness: 0.02,
  });
  const moonBearFur = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.92,
    metalness: 0.02,
  });
  const monalFeather = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    roughness: 0.22,
    metalness: 0.75,
    iridescence: 0.85,
    iridescenceIOR: 1.3,
  });
  const asianHornMat = new THREE.MeshStandardMaterial({
    color: 0xd4c29a,
    roughness: 0.72,
    metalness: 0.05,
  });
  const gemsbokFur = new THREE.MeshStandardMaterial({
    color: 0xc2a882,
    roughness: 0.86,
    metalness: 0.02,
  });
  const capeBuffaloFur = new THREE.MeshStandardMaterial({
    color: 0x1a1715,
    roughness: 0.9,
    metalness: 0.04,
  });

  // Thunderhead Peaks Alpine Tree & Wildlife Materials (8 Tree Archetypes & 16 Species)
  const alpineCedarBark = new THREE.MeshStandardMaterial({
    map: barkTex,
    normalMap: barkNormalTex,
    color: 0x7c4f38,
    roughness: 0.92,
    metalness: 0.02,
  });
  const alpineCedarFoliage = new THREE.MeshStandardMaterial({
    map: pineBoughTex,
    color: 0x98c28a,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  });
  applyFoliageWind(alpineCedarFoliage, 15.0, 0.16);

  const alpineLarchFoliage = new THREE.MeshStandardMaterial({
    map: spruceTex,
    color: 0xe6b84c,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  });
  applyFoliageWind(alpineLarchFoliage, 14.0, 0.22);

  const alpineHemlockFoliage = new THREE.MeshStandardMaterial({
    map: spruceTex,
    color: 0x7aa487,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.02,
  });
  applyFoliageWind(alpineHemlockFoliage, 16.0, 0.18);

  const whitebarkPineMat = new THREE.MeshStandardMaterial({
    map: birchBarkTex,
    color: 0xb7b1a6,
    roughness: 0.88,
    metalness: 0.02,
  });

  const cinnamonBearFur = new THREE.MeshStandardMaterial({
    map: bearFurTex,
    color: 0x9c5531,
    roughness: 0.9,
    metalness: 0.02,
  });
  const grizzlyFur = new THREE.MeshStandardMaterial({
    map: bearFurTex,
    color: 0x6b5848,
    roughness: 0.92,
    metalness: 0.02,
  });
  const wolfFur = new THREE.MeshStandardMaterial({
    map: elkFurTex,
    color: 0x8e9399,
    roughness: 0.88,
    metalness: 0.02,
  });
  const silverFoxFur = new THREE.MeshStandardMaterial({
    color: 0x4b515c,
    roughness: 0.85,
    metalness: 0.03,
  });
  const cougarFur = new THREE.MeshStandardMaterial({
    color: 0xb88b5a,
    roughness: 0.84,
    metalness: 0.02,
  });
  const duckPlumage = new THREE.MeshPhysicalMaterial({
    color: 0x166534,
    roughness: 0.25,
    metalness: 0.65,
    iridescence: 0.78,
    iridescenceIOR: 1.32,
  });

  const allMaterials = [
    terrain,
    pineBark,
    pineFoliage,
    spruceFoliage,
    birchBark,
    birchFoliage,
    oakBark,
    oakFoliage,
    fernMat,
    rock,
    grass,
    water,
    elkFur,
    elkMane,
    deerFur,
    deerBelly,
    bearFur,
    antler,
    rifleStock,
    rifleSteel,
    scopeGlass,
    brassAccent,
    canvasTent,
    canvasTrim,
    cedarWood,
    stoneHearth,
    charredLog,
    fireGlow,
    skinMat,
    leatherMat,
    clothButcher,
    clothGunsmith,
    clothRealtor,
    clothTaxidermist,
    clothVehicle,
    clothTrader,
    snowWhiteFur,
    muskoxFur,
    mooseFur,
    arcticSlateFur,
    frostTimber,
    galvanizedZinc,
    yukonSnowMat,
    yukonRockMat,
    yukonWinterBrushMat,
    yukonSpruceFoliage,
    yukonPineFoliage,
    yukonOakBark,
    yukonOakFoliage,
    yukonDarkOakBark,
    yukonDarkOakFoliage,
    tianShanSpruceBark,
    tianShanSpruceFoliage,
    wildPeachBark,
    wildPeachFoliage,
    bambooCulmMat,
    bambooFoliageMat,
    goldenGinkgoBark,
    goldenGinkgoFoliage,
    asianRedLacquer,
    asianGoldTrim,
    asianRoofTile,
    feltYurtMat,
    carvedJade,
    snowLeopardFur,
    redPandaFur,
    moonBearFur,
    monalFeather,
    asianHornMat,
    gemsbokFur,
    capeBuffaloFur,
    alpineCedarBark,
    alpineCedarFoliage,
    alpineLarchFoliage,
    alpineHemlockFoliage,
    whitebarkPineMat,
    cinnamonBearFur,
    grizzlyFur,
    wolfFur,
    silverFoxFur,
    cougarFur,
    duckPlumage,
  ];

  const reflectiveMats = new Set<THREE.Material>([
    water,
    rifleStock,
    rifleSteel,
    scopeGlass,
    brassAccent,
    galvanizedZinc,
    asianGoldTrim,
    carvedJade,
    monalFeather,
    duckPlumage,
  ]);
  for (const m of allMaterials) {
    if (!reflectiveMats.has(m) && 'envMapIntensity' in m) {
      (m as THREE.MeshStandardMaterial).envMapIntensity = 0;
    }
  }

  return {
    terrain,
    pineBark,
    pineFoliage,
    spruceFoliage,
    birchBark,
    birchFoliage,
    oakBark,
    oakFoliage,
    fernMat,
    rock,
    grass,
    water,
    elkFur,
    elkMane,
    deerFur,
    deerBelly,
    bearFur,
    antler,
    rifleStock,
    rifleSteel,
    scopeGlass,
    brassAccent,
    canvasTent,
    canvasTrim,
    cedarWood,
    stoneHearth,
    charredLog,
    fireGlow,
    skinMat,
    leatherMat,
    clothButcher,
    clothGunsmith,
    clothRealtor,
    clothRealEstate,
    clothTaxidermist,
    clothVehicle,
    clothTrader,
    snowWhiteFur,
    muskoxFur,
    mooseFur,
    arcticSlateFur,
    frostTimber,
    galvanizedZinc,
    yukonSnowMat,
    yukonRockMat,
    yukonWinterBrushMat,
    yukonSpruceFoliage,
    yukonPineFoliage,
    yukonOakBark,
    yukonOakFoliage,
    yukonDarkOakBark,
    yukonDarkOakFoliage,
    tianShanSpruceBark,
    tianShanSpruceFoliage,
    wildPeachBark,
    wildPeachFoliage,
    bambooCulmMat,
    bambooFoliageMat,
    goldenGinkgoBark,
    goldenGinkgoFoliage,
    asianRedLacquer,
    asianGoldTrim,
    asianRoofTile,
    feltYurtMat,
    carvedJade,
    snowLeopardFur,
    redPandaFur,
    moonBearFur,
    monalFeather,
    asianHornMat,
    gemsbokFur,
    capeBuffaloFur,
    alpineCedarBark,
    alpineCedarFoliage,
    alpineLarchFoliage,
    alpineHemlockFoliage,
    whitebarkPineMat,
    cinnamonBearFur,
    grizzlyFur,
    wolfFur,
    silverFoxFur,
    cougarFur,
    duckPlumage,
    setReserveMode: (reserveId: ReserveId) => {
      const isYukon = reserveId === 'glacier_basin';
      const isTianShan = reserveId === 'tian_shan';
      const isThunderhead = reserveId === 'thunderhead_peaks';
      terrainUniforms.uIsYukon.value = isThunderhead
        ? 3.0
        : isTianShan
          ? 2.0
          : isYukon
            ? 1.0
            : 0.0;
      water.color.setHex(
        isThunderhead ? 0x0e384b : isYukon ? 0x0f2d3c : isTianShan ? 0x14403a : 0x1b3c41
      );
      pineFoliage.color.setHex(0xffffff);
      spruceFoliage.color.setHex(0xffffff);
      birchFoliage.color.setHex(0xffffff);
      rock.color.setHex(0xffffff);
    },
    setShaderRanges: (grassFadeStart: number, grassFadeEnd: number, foliageCullDist: number) => {
      terrainUniforms.uGrassCull.value.set(grassFadeStart, grassFadeEnd);
      terrainUniforms.uFoliageCullDist.value = foliageCullDist;
    },
    updateShaders: (elapsed: number, windX: number, windZ: number, playerX = 0, playerZ = 0) => {
      terrainUniforms.uTime.value = elapsed;
      terrainUniforms.uWind.value.set(windX, windZ);
      terrainUniforms.uPlayerXZ.value.set(playerX, playerZ);
    },
    dispose: () => {
      textures.forEach((t) => t.dispose());
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
