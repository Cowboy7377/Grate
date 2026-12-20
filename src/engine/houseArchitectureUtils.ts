import * as THREE from 'three';

/**
 * Shared procedural PBR texture & architectural detail kit for all rebuilt
 * house exteriors and interiors. Zero external assets, zero heavy multi-pass
 * transmission shaders — crisp on both desktop and mobile GPUs.
 */

export type DecoratedGlassVariant = 'chevron' | 'mountain' | 'rose' | 'diamond' | 'observatory';

export interface HouseTextureSet {
  logWall: THREE.CanvasTexture;
  cedarSiding: THREE.CanvasTexture;
  darkCedar: THREE.CanvasTexture;
  basaltStone: THREE.CanvasTexture;
  riverStone: THREE.CanvasTexture;
  limewash: THREE.CanvasTexture;
  teakWood: THREE.CanvasTexture;
  plankFloor: THREE.CanvasTexture;
  slateRoof: THREE.CanvasTexture;
  mossRoof: THREE.CanvasTexture;
  cedarShingle: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  snowLayer: THREE.CanvasTexture;
  canvasWall: THREE.CanvasTexture;
  glassChevron: THREE.CanvasTexture;
  glassMountain: THREE.CanvasTexture;
  glassRose: THREE.CanvasTexture;
  glassDiamond: THREE.CanvasTexture;
  glassObservatory: THREE.CanvasTexture;
}

function makeCanvas(w = 512, h = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finishTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  disposables?: Array<{ dispose: () => void }>
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  disposables?.push(tex);
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createLogWallTexture(disposables?: Array<{ dispose: () => void }>): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(101);
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const tone = Math.floor((rand() - 0.5) * 20);
    const g = ctx.createLinearGradient(0, y, 0, y + rowH);
    g.addColorStop(0, `rgb(${62 + tone},${38 + Math.floor(tone * 0.6)},${22 + Math.floor(tone * 0.4)})`);
    g.addColorStop(0.28, `rgb(${128 + tone},${84 + Math.floor(tone * 0.7)},${48 + Math.floor(tone * 0.5)})`);
    g.addColorStop(0.68, `rgb(${106 + tone},${68 + Math.floor(tone * 0.6)},${38 + Math.floor(tone * 0.4)})`);
    g.addColorStop(0.92, `rgb(${48 + tone},${30 + Math.floor(tone * 0.5)},${18 + Math.floor(tone * 0.3)})`);
    g.addColorStop(1, '#c8b89a'); // subtle pale chinking line
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 512, rowH);
    // wood grain streaks
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(35,18,8,0.18)' : 'rgba(185,130,82,0.12)';
      ctx.fillRect(rand() * 512, y + rand() * (rowH - 6), 30 + rand() * 140, 1 + rand() * 2);
    }
    // subtle knots
    if (rand() > 0.45) {
      ctx.fillStyle = 'rgba(42,24,12,0.38)';
      ctx.beginPath();
      ctx.ellipse(60 + rand() * 390, y + rowH * (0.3 + rand() * 0.4), 7 + rand() * 6, 3 + rand() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finishTex(c, 2, 1.5, disposables);
}

export function createPlankTexture(
  baseHex: string,
  darkHex: string,
  lightHex: string,
  horizontal: boolean,
  seed: number,
  repeatX = 2,
  repeatY = 2,
  disposables?: Array<{ dispose: () => void }>
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  const count = horizontal ? 12 : 10;
  const step = 512 / count;
  for (let i = 0; i < count; i++) {
    const shade = (rand() - 0.5) * 0.16;
    ctx.fillStyle = shade > 0 ? lightHex : darkHex;
    ctx.globalAlpha = Math.abs(shade) + 0.08;
    if (horizontal) ctx.fillRect(0, i * step, 512, step - 2);
    else ctx.fillRect(i * step, 0, step - 2, 512);
    ctx.globalAlpha = 1;
    // seam
    ctx.fillStyle = 'rgba(18,12,8,0.48)';
    if (horizontal) ctx.fillRect(0, i * step + step - 2, 512, 2);
    else ctx.fillRect(i * step + step - 2, 0, 2, 512);
    // wood grain
    for (let s = 0; s < 26; s++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,235,205,0.08)';
      if (horizontal) {
        ctx.fillRect(rand() * 512, i * step + rand() * (step - 4), 40 + rand() * 140, 1 + rand() * 2);
      } else {
        ctx.fillRect(i * step + rand() * (step - 4), rand() * 512, 1 + rand() * 2, 40 + rand() * 140);
      }
    }
  }
  return finishTex(c, repeatX, repeatY, disposables);
}

export function createStoneTexture(
  palette: string[],
  mortarHex: string,
  rows: number,
  seed: number,
  repeatX = 2,
  repeatY = 1.5,
  disposables?: Array<{ dispose: () => void }>
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 512);
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -28;
    const y = r * rowH;
    while (x < 512) {
      const w = 52 + rand() * 76;
      const col = palette[Math.floor(rand() * palette.length)];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, rowH - 6, 5);
      ctx.fill();
      // highlight top edge & shadow bottom
      ctx.fillStyle = 'rgba(255,255,255,0.11)';
      ctx.fillRect(x + 5, y + 4, w - 10, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 5, y + rowH - 9, w - 10, 5);
      // mineral speckles
      for (let k = 0; k < 10; k++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 6 + rand() * (w - 14), y + 6 + rand() * (rowH - 14), 3 + rand() * 5, 2 + rand() * 3);
      }
      x += w;
    }
  }
  return finishTex(c, repeatX, repeatY, disposables);
}

export function createShingleRoofTexture(
  palette: string[],
  seamHex: string,
  standingSeam: boolean,
  seed: number,
  repeatX = 3,
  repeatY = 2,
  disposables?: Array<{ dispose: () => void }>
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 512, 512);
  if (standingSeam) {
    const ribs = 10;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const col = palette[i % palette.length];
      ctx.fillStyle = col;
      ctx.fillRect(i * step, 0, step, 512);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(i * step + 3, 0, 6, 512);
      ctx.fillStyle = seamHex;
      ctx.fillRect(i * step, 0, 5, 512);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(i * step + 5, 0, 3, 512);
    }
  } else {
    const rows = 14;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -18;
      const y = r * rowH;
      while (x < 512) {
        const w = 34 + rand() * 22;
        ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
        ctx.fillRect(x, y, w - 2, rowH - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x, y, w - 2, 3);
        ctx.fillStyle = seamHex;
        ctx.fillRect(x, y + rowH - 3, w, 3);
        x += w;
      }
    }
  }
  return finishTex(c, repeatX, repeatY, disposables);
}

export function createPlasterTexture(
  baseHex: string,
  warmHex: string,
  seed: number,
  disposables?: Array<{ dispose: () => void }>
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rand = seededRand(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rand() > 0.5 ? warmHex : 'rgba(90,72,54,0.08)';
    ctx.globalAlpha = 0.08 + rand() * 0.1;
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 12 + rand() * 44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return finishTex(c, 2, 1.5, disposables);
}

export function createCanvasTexture(disposables?: Array<{ dispose: () => void }>): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const rand = seededRand(404);
  ctx.fillStyle = '#ddd0b6';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130,108,76,0.1)' : 'rgba(255,248,232,0.1)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = 'rgba(120,102,70,0.06)';
    ctx.fillRect(x, 0, 1, 256);
  }
  return finishTex(c, 2, 2, disposables);
}

/**
 * Generates crisp leaded/stained-glass architectural window textures.
 * Used for Thunderhead Peaks gable transoms, arched rose windows, and
 * octagonal conservatory crown clerestories.
 */
export function createDecoratedGlassTexture(
  variant: DecoratedGlassVariant,
  disposables?: Array<{ dispose: () => void }>
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);

  // Warm illuminated interior glow gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#ffd485');
  bg.addColorStop(0.5, '#f2b862');
  bg.addColorStop(1, '#cf8e42');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  const lead = '#20242a';
  ctx.strokeStyle = lead;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (variant === 'chevron') {
    // Alpine amber, pine green, and glacier blue geometric chevron bands
    const bands = [
      { y: 120, col: '#2d5c48' },
      { y: 210, col: '#4e83a3' },
      { y: 310, col: '#d48d3b' },
      { y: 400, col: '#3a6653' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.beginPath();
      ctx.moveTo(0, b.y + 42);
      ctx.lineTo(128, b.y - 38);
      ctx.lineTo(256, b.y + 42);
      ctx.lineTo(384, b.y - 38);
      ctx.lineTo(512, b.y + 42);
      ctx.lineTo(512, b.y + 92);
      ctx.lineTo(384, b.y + 12);
      ctx.lineTo(256, b.y + 92);
      ctx.lineTo(128, b.y + 12);
      ctx.lineTo(0, b.y + 92);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 512);
    ctx.moveTo(384, 0);
    ctx.lineTo(384, 512);
    ctx.stroke();
  } else if (variant === 'mountain') {
    // Stained-glass alpine peaks silhouette with rising amber sun
    ctx.fillStyle = '#5388ad';
    ctx.fillRect(0, 0, 512, 270);
    ctx.fillStyle = '#89b4cf';
    ctx.fillRect(0, 140, 512, 160);
    // Sunburst rays
    ctx.fillStyle = '#ffe6a3';
    ctx.beginPath();
    ctx.arc(256, 200, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.stroke();
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(ang) * 74, 200 + Math.sin(ang) * 74);
      ctx.lineTo(256 + Math.cos(ang) * 290, 200 + Math.sin(ang) * 290);
      ctx.stroke();
    }
    // Mountain peaks
    const drawPeak = (x0: number, xp: number, yp: number, x1: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x0, 512);
      ctx.lineTo(xp, yp);
      ctx.lineTo(x1, 512);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.stroke();
    };
    drawPeak(-20, 130, 230, 290, '#3a5468');
    drawPeak(210, 380, 210, 540, '#2e4557');
    drawPeak(80, 256, 175, 430, '#24473b');
    // Snow caps
    ctx.fillStyle = '#f7f3ea';
    ctx.beginPath();
    ctx.moveTo(256, 175);
    ctx.lineTo(212, 260);
    ctx.lineTo(256, 240);
    ctx.lineTo(300, 260);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'rose') {
    // Classic rustic-modern compass rose stained glass
    const cx = 256;
    const cy = 256;
    ctx.fillStyle = '#2d4e66';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#f5ca73';
    ctx.beginPath();
    ctx.arc(cx, cy, 232, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.stroke();
    const petals = 12;
    for (let i = 0; i < petals; i++) {
      const a0 = (i / petals) * Math.PI * 2;
      const a1 = ((i + 1) / petals) * Math.PI * 2;
      ctx.fillStyle = i % 3 === 0 ? '#2f614c' : i % 3 === 1 ? '#4e84a8' : '#e09a43';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 216, a0, a1);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.stroke();
    }
    ctx.fillStyle = '#ffeab5';
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.stroke();
    // 8-point compass star
    ctx.fillStyle = '#c46c2f';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 78 : 28;
      const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.stroke();
  } else if (variant === 'observatory') {
    // Celestial alpine pine & gold diamond clerestory crown
    const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 290);
    grad.addColorStop(0, '#ffe9b2');
    grad.addColorStop(0.55, '#5e8fa8');
    grad.addColorStop(1, '#263e52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) {
      for (let y = 0; y < 512; y += 64) {
        ctx.fillStyle = (x / 64 + y / 64) % 2 === 0 ? 'rgba(245,196,105,0.45)' : 'rgba(56,104,84,0.45)';
        ctx.beginPath();
        ctx.moveTo(x + 32, y + 6);
        ctx.lineTo(x + 58, y + 32);
        ctx.lineTo(x + 32, y + 58);
        ctx.lineTo(x + 6, y + 32);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.stroke();
      }
    }
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 492);
  } else {
    // Crisp leaded diamond panes with amber border jewels
    ctx.fillStyle = '#fae1a5';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#386350';
    ctx.fillRect(0, 0, 512, 54);
    ctx.fillRect(0, 458, 512, 54);
    ctx.fillStyle = '#4e7f9e';
    ctx.fillRect(0, 54, 48, 404);
    ctx.fillRect(464, 54, 48, 404);
    ctx.lineWidth = 7;
    for (let i = -512; i < 1024; i += 86) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.moveTo(i + 512, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
    }
    ctx.lineWidth = 11;
    ctx.strokeRect(48, 54, 416, 404);
  }

  return finishTex(c, 1, 1, disposables);
}

export function createHouseTextureSet(disposables?: Array<{ dispose: () => void }>): HouseTextureSet {
  return {
    logWall: createLogWallTexture(disposables),
    cedarSiding: createPlankTexture('#8c5f3b', '#6d472b', '#a8774e', true, 12, 2.2, 1.8, disposables),
    darkCedar: createPlankTexture('#4a382b', '#33251c', '#614a39', true, 22, 2.5, 1.8, disposables),
    basaltStone: createStoneTexture(['#4a4e54', '#565a61', '#3e4248', '#62666b'], '#2d3035', 7, 33, 2.2, 1.4, disposables),
    riverStone: createStoneTexture(['#7c766d', '#6b655c', '#8e8679', '#5a5650'], '#46413b', 6, 44, 2, 1.3, disposables),
    limewash: createPlasterTexture('#e4d9c5', 'rgba(202,184,152,0.42)', 55, disposables),
    teakWood: createPlankTexture('#6b4426', '#4d301a', '#855733', false, 66, 2, 1.6, disposables),
    plankFloor: createPlankTexture('#7b5231', '#5f3e24', '#94653f', false, 77, 3, 3, disposables),
    slateRoof: createShingleRoofTexture(['#343a40', '#2b3036', '#3d444b', '#2f353b'], '#1f2328', false, 88, 3, 2, disposables),
    mossRoof: createShingleRoofTexture(['#39523d', '#314734', '#405d44'], '#203022', true, 99, 3, 2, disposables),
    cedarShingle: createShingleRoofTexture(['#5c4330', '#4d3727', '#6c503a', '#443022'], '#2b1e14', false, 111, 3, 2, disposables),
    terracotta: createShingleRoofTexture(['#99553c', '#874832', '#ab6247', '#7b402c'], '#4e2719', false, 122, 3, 2, disposables),
    snowLayer: createPlasterTexture('#e8eff5', 'rgba(200,218,236,0.45)', 133, disposables),
    canvasWall: createCanvasTexture(disposables),
    glassChevron: createDecoratedGlassTexture('chevron', disposables),
    glassMountain: createDecoratedGlassTexture('mountain', disposables),
    glassRose: createDecoratedGlassTexture('rose', disposables),
    glassDiamond: createDecoratedGlassTexture('diamond', disposables),
    glassObservatory: createDecoratedGlassTexture('observatory', disposables),
  };
}

/** Build a gable prism roof aligned along Z (ridge runs front-to-back) or X (ridge runs left-to-right). */
export function makeGableRoofGeometry(
  spanW: number,
  ridgeH: number,
  lengthL: number,
  overhang = 0.35
): THREE.BufferGeometry {
  const hw = spanW * 0.5 + overhang;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(0, ridgeH);
  shape.lineTo(hw, 0);
  shape.lineTo(hw - 0.14, -0.1);
  shape.lineTo(0, ridgeH - 0.18);
  shape.lineTo(-hw + 0.14, -0.1);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthL + overhang * 2,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -(lengthL + overhang * 2) * 0.5);
  return geo;
}

/** Solid triangular gable end wall filler to close the attic triangle beneath a gable roof. */
export function makeGableTriangleGeometry(spanW: number, ridgeH: number, thickness = 0.24): THREE.BufferGeometry {
  const hw = spanW * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(0, ridgeH);
  shape.lineTo(hw, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

/** Solid mono-slope (shed) roof slab angled across depth (higher in front +Z, sloping down to -Z or vice versa). */
export function makeShedRoofSlab(
  width: number,
  depth: number,
  thickness: number,
  slopeAngle: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, thickness, depth);
  geo.rotateX(slopeAngle);
  return geo;
}

/** Helper to attach a framed panoramic or mullioned window with optional sill & shutters. */
export function buildArchWindow(
  w: number,
  h: number,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  opts?: {
    cols?: number;
    rows?: number;
    sill?: boolean;
    shuttersMat?: THREE.Material;
    archTop?: boolean;
    isDecorated?: boolean;
  }
): THREE.Group {
  const g = new THREE.Group();
  const cols = opts?.cols ?? 2;
  const rows = opts?.rows ?? 2;
  const frameT = 0.085;
  const frameD = 0.14;

  const paneGeo = new THREE.BoxGeometry(w - frameT * 1.2, h - frameT * 1.2, 0.04);
  const pane = new THREE.Mesh(paneGeo, glassMat);
  pane.position.z = 0.01;
  g.add(pane);
  disposables.push(paneGeo);

  // Outer perimeter frame
  const topBotGeo = new THREE.BoxGeometry(w + 0.04, frameT, frameD);
  const sideGeo = new THREE.BoxGeometry(frameT, h + 0.02, frameD);
  const top = new THREE.Mesh(topBotGeo, trimMat);
  top.position.set(0, h * 0.5, 0.02);
  const bot = new THREE.Mesh(topBotGeo, trimMat);
  bot.position.set(0, -h * 0.5, 0.02);
  const left = new THREE.Mesh(sideGeo, trimMat);
  left.position.set(-w * 0.5, 0, 0.02);
  const right = new THREE.Mesh(sideGeo, trimMat);
  right.position.set(w * 0.5, 0, 0.02);
  g.add(top, bot, left, right);
  disposables.push(topBotGeo, sideGeo);

  // Mullions
  if (cols > 1) {
    const mGeo = new THREE.BoxGeometry(0.038, h - frameT, 0.075);
    disposables.push(mGeo);
    for (let i = 1; i < cols; i++) {
      const m = new THREE.Mesh(mGeo, trimMat);
      m.position.set(-w * 0.5 + (w * i) / cols, 0, 0.025);
      g.add(m);
    }
  }
  if (rows > 1) {
    const hGeo = new THREE.BoxGeometry(w - frameT, 0.038, 0.075);
    disposables.push(hGeo);
    for (let j = 1; j < rows; j++) {
      const m = new THREE.Mesh(hGeo, trimMat);
      m.position.set(0, -h * 0.5 + (h * j) / rows, 0.025);
      g.add(m);
    }
  }

  if (opts?.sill !== false) {
    const sillGeo = new THREE.BoxGeometry(w + 0.22, 0.08, 0.22);
    const sill = new THREE.Mesh(sillGeo, trimMat);
    sill.position.set(0, -h * 0.5 - 0.03, 0.06);
    g.add(sill);
    disposables.push(sillGeo);
  }

  if (opts?.shuttersMat) {
    const shGeo = new THREE.BoxGeometry(Math.min(0.36, w * 0.34), h + 0.04, 0.055);
    const sL = new THREE.Mesh(shGeo, opts.shuttersMat);
    sL.position.set(-w * 0.5 - Math.min(0.22, w * 0.2), 0, 0.04);
    const sR = new THREE.Mesh(shGeo, opts.shuttersMat);
    sR.position.set(w * 0.5 + Math.min(0.22, w * 0.2), 0, 0.04);
    g.add(sL, sR);
    disposables.push(shGeo);
  }

  return g;
}

/** Build a circular decorated rose window (used on Thunderhead Peaks flagships). */
export function buildRoseWindow(
  radius: number,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const discGeo = new THREE.CylinderGeometry(radius - 0.05, radius - 0.05, 0.05, 24);
  discGeo.rotateX(Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, glassMat);
  g.add(disc);

  const ringGeo = new THREE.TorusGeometry(radius, 0.075, 10, 28);
  const ring = new THREE.Mesh(ringGeo, trimMat);
  ring.position.z = 0.025;
  g.add(ring);

  const spokeGeo = new THREE.BoxGeometry(0.038, radius * 1.92, 0.065);
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(spokeGeo, trimMat);
    sp.rotation.z = (i * Math.PI) / 4;
    sp.position.z = 0.025;
    g.add(sp);
  }
  disposables.push(discGeo, ringGeo, spokeGeo);
  return g;
}

/** Build an attached octagonal glass sunroom / observatory bay (never a whole house!). */
export function buildOctagonalSunroomBay(
  radius: number,
  baseH: number,
  wallH: number,
  roofH: number,
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
  roofMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  opts?: { crownGlassMat?: THREE.Material; snowMat?: THREE.Material }
): THREE.Group {
  const g = new THREE.Group();

  // Grounded octagonal stone kneewall plinth (flush at y = 0)
  const plinthGeo = new THREE.CylinderGeometry(radius, radius + 0.14, baseH, 8);
  const plinth = new THREE.Mesh(plinthGeo, stoneMat);
  plinth.position.y = baseH * 0.5;
  plinth.rotation.y = Math.PI / 8;
  g.add(plinth);

  // Corner timber/steel posts & tall panoramic glass panels
  const postGeo = new THREE.BoxGeometry(0.14, wallH, 0.14);
  const sillGeo = new THREE.CylinderGeometry(radius + 0.05, radius + 0.05, 0.1, 8);
  const sill = new THREE.Mesh(sillGeo, trimMat);
  sill.position.y = baseH;
  sill.rotation.y = Math.PI / 8;
  g.add(sill);

  const topRing = new THREE.Mesh(sillGeo, trimMat);
  topRing.position.y = baseH + wallH;
  topRing.rotation.y = Math.PI / 8;
  g.add(topRing);

  const glassGeo = new THREE.CylinderGeometry(radius - 0.08, radius - 0.08, wallH - 0.12, 8, 1, true);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.y = baseH + wallH * 0.5;
  glass.rotation.y = Math.PI / 8;
  g.add(glass);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const p = new THREE.Mesh(postGeo, trimMat);
    p.position.set(Math.cos(a) * (radius - 0.04), baseH + wallH * 0.5, Math.sin(a) * (radius - 0.04));
    p.rotation.y = -a;
    g.add(p);
  }

  // Optional stained-glass clerestory crown band
  let roofBaseY = baseH + wallH;
  if (opts?.crownGlassMat) {
    const crownH = 0.58;
    const crownGeo = new THREE.CylinderGeometry(radius - 0.06, radius - 0.06, crownH, 8, 1, true);
    const crown = new THREE.Mesh(crownGeo, opts.crownGlassMat);
    crown.position.y = roofBaseY + crownH * 0.5;
    crown.rotation.y = Math.PI / 8;
    g.add(crown);
    const cRing = new THREE.Mesh(sillGeo, trimMat);
    cRing.position.y = roofBaseY + crownH;
    cRing.rotation.y = Math.PI / 8;
    g.add(cRing);
    roofBaseY += crownH;
    disposables.push(crownGeo);
  }

  // Pyramidal 8-sided standing-seam / slate roof + finial
  const roofGeo = new THREE.ConeGeometry(radius + 0.42, roofH, 8);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = roofBaseY + roofH * 0.5;
  roof.rotation.y = Math.PI / 8;
  g.add(roof);

  if (opts?.snowMat) {
    const snowGeo = new THREE.ConeGeometry(radius + 0.34, roofH * 0.48, 8);
    const snow = new THREE.Mesh(snowGeo, opts.snowMat);
    snow.position.y = roofBaseY + roofH * 0.68;
    snow.rotation.y = Math.PI / 8;
    g.add(snow);
    disposables.push(snowGeo);
  }

  const finGeo = new THREE.CylinderGeometry(0.03, 0.075, 0.55, 8);
  const fin = new THREE.Mesh(finGeo, trimMat);
  fin.position.y = roofBaseY + roofH + 0.16;
  g.add(fin);

  disposables.push(plinthGeo, postGeo, sillGeo, glassGeo, roofGeo, finGeo);
  return g;
}

/** Build a flared stone chimney with concrete cap & metal spark arrestor flue. */
export function buildStoneChimney(
  width: number,
  depth: number,
  height: number,
  stoneMat: THREE.Material,
  capMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const baseGeo = new THREE.BoxGeometry(width * 1.24, height * 0.34, depth * 1.24);
  const base = new THREE.Mesh(baseGeo, stoneMat);
  base.position.y = height * 0.17;
  const shaftGeo = new THREE.BoxGeometry(width, height * 0.72, depth);
  const shaft = new THREE.Mesh(shaftGeo, stoneMat);
  shaft.position.y = height * 0.64;
  const capGeo = new THREE.BoxGeometry(width + 0.24, 0.14, depth + 0.24);
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = height + 0.05;
  const flueGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.42, 8);
  const flue = new THREE.Mesh(flueGeo, capMat);
  flue.position.y = height + 0.26;
  const hoodGeo = new THREE.ConeGeometry(0.28, 0.18, 6);
  const hood = new THREE.Mesh(hoodGeo, capMat);
  hood.position.y = height + 0.52;
  g.add(base, shaft, cap, flue, hood);
  disposables.push(baseGeo, shaftGeo, capGeo, flueGeo, hoodGeo);
  return g;
}

/** Build porch railing run between two local x offsets. */
export function buildPorchRailing(
  length: number,
  height: number,
  mat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const topGeo = new THREE.BoxGeometry(length, 0.08, 0.1);
  const top = new THREE.Mesh(topGeo, mat);
  top.position.y = height;
  const bot = new THREE.Mesh(topGeo, mat);
  bot.position.y = 0.16;
  g.add(top, bot);
  const count = Math.max(2, Math.floor(length / 0.34));
  const balGeo = new THREE.BoxGeometry(0.05, height - 0.16, 0.05);
  for (let i = 0; i <= count; i++) {
    const b = new THREE.Mesh(balGeo, mat);
    b.position.set(-length * 0.5 + (length * i) / count, 0.16 + (height - 0.16) * 0.5, 0);
    g.add(b);
  }
  disposables.push(topGeo, balGeo);
  return g;
}

/** Build a warm glowing camp lantern fixture for porches & doorways. */
export function buildExteriorLantern(
  trimMat: THREE.Material,
  glowMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const armGeo = new THREE.BoxGeometry(0.06, 0.06, 0.24);
  const arm = new THREE.Mesh(armGeo, trimMat);
  arm.position.set(0, 0.14, 0.1);
  const capGeo = new THREE.ConeGeometry(0.14, 0.1, 6);
  const cap = new THREE.Mesh(capGeo, trimMat);
  cap.position.set(0, 0.08, 0.2);
  const bulbGeo = new THREE.BoxGeometry(0.12, 0.2, 0.12);
  const bulb = new THREE.Mesh(bulbGeo, glowMat);
  bulb.position.set(0, -0.05, 0.2);
  const baseGeo = new THREE.BoxGeometry(0.15, 0.05, 0.15);
  const base = new THREE.Mesh(baseGeo, trimMat);
  base.position.set(0, -0.17, 0.2);
  g.add(arm, cap, bulb, base);
  disposables.push(armGeo, capGeo, bulbGeo, baseGeo);
  return g;
}

/** Build a firewood lean-to rack for rustic cabins. */
export function buildFirewoodRack(
  width: number,
  woodMat: THREE.Material,
  logEndMat: THREE.Material,
  trimMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const frameGeo = new THREE.BoxGeometry(0.08, 1.15, 0.56);
  const fL = new THREE.Mesh(frameGeo, trimMat);
  fL.position.set(-width * 0.5, 0.575, 0);
  const fR = new THREE.Mesh(frameGeo, trimMat);
  fR.position.set(width * 0.5, 0.575, 0);
  const roofGeo = new THREE.BoxGeometry(width + 0.28, 0.07, 0.85);
  const roof = new THREE.Mesh(roofGeo, trimMat);
  roof.position.set(0, 1.2, 0.05);
  roof.rotation.x = 0.22;
  g.add(fL, fR, roof);

  const logGeo = new THREE.CylinderGeometry(0.085, 0.09, 0.52, 7);
  logGeo.rotateX(Math.PI / 2);
  const cols = Math.max(3, Math.floor((width - 0.18) / 0.19));
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < cols; col++) {
      const log = new THREE.Mesh(logGeo, (row + col) % 2 === 0 ? woodMat : logEndMat);
      log.position.set(
        -width * 0.5 + 0.2 + col * ((width - 0.4) / Math.max(1, cols - 1)) + (row % 2) * 0.04,
        0.16 + row * 0.17,
        0
      );
      g.add(log);
    }
  }
  disposables.push(frameGeo, roofGeo, logGeo);
  return g;
}

/** Build a classic heavy double-plank front entry door with transom light & brass handles. */
export function buildRusticEntryDoor(
  w: number,
  h: number,
  doorMat: THREE.Material,
  trimMat: THREE.Material,
  brassMat: THREE.Material,
  glassMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const frameGeo = new THREE.BoxGeometry(w + 0.22, h + 0.18, 0.2);
  const frame = new THREE.Mesh(frameGeo, trimMat);
  frame.position.y = (h + 0.12) * 0.5;
  const leafGeo = new THREE.BoxGeometry(w, h, 0.1);
  const leaf = new THREE.Mesh(leafGeo, doorMat);
  leaf.position.set(0, h * 0.5, 0.06);
  const winGeo = new THREE.BoxGeometry(w * 0.62, h * 0.28, 0.05);
  const win = new THREE.Mesh(winGeo, glassMat);
  win.position.set(0, h * 0.72, 0.1);
  const knobGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const knob = new THREE.Mesh(knobGeo, brassMat);
  knob.position.set(w * 0.34, h * 0.44, 0.14);
  const barGeo = new THREE.BoxGeometry(w * 0.85, 0.06, 0.06);
  const bar = new THREE.Mesh(barGeo, trimMat);
  bar.position.set(0, h * 0.52, 0.12);
  g.add(frame, leaf, win, knob, bar);
  disposables.push(frameGeo, leafGeo, winGeo, knobGeo, barGeo);
  return g;
}
