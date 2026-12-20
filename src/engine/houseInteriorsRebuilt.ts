import * as THREE from 'three';
import {
  buildArchWindow,
  buildRoseWindow,
  createHouseTextureSet,
  HouseTextureSet,
} from './houseArchitectureUtils';
import {
  InteriorStyleId,
  makeArmchair,
  makeCoatAndGearRack,
  makeCoffeeTable,
  makeCrateBarrelCluster,
  makeFirewoodAndToolsRack,
  makeFloorLamp,
  makeFramedPainting,
  makePottedPlant,
  makeSofa,
  makeStockedBookcase,
  makeWallSconce,
  makeWallSkiDisplay,
  makeWindowAssembly,
  makeWovenWallTapestry,
} from './interiorDecor';
import type { InteriorLayoutContext, InteriorLayoutResult, MountSlot } from './homeInteriorLayouts';

/**
 * Complete architectural rebuild of ALL 19 house interiors across all 4 reserves.
 *
 * Key upgrades:
 * - Expanded, uncrowded room footprints across every tier (Lv 1–4 / Lv 1–7).
 * - Walkable multi-style MEZZANINES starting at Lv 2 with distinct floorplans,
 *   staircase orientations (Z-axis, X-axis, twin grand flanking, mono-spine floating,
 *   closed riser timber, carved-teak lattice), and reserve-matched balustrades.
 * - Orderly museum-grade trophy galleries on BOTH the ground floor and upper mezzanines.
 * - Rug-overlap walnut riser pads (`riserH`) so pedestals never sink under carpets or
 *   extrude pillars down through mezzanine decks.
 * - Strict exclusion tracking for furniture, stations, partition walls, bookcases,
 *   paintings, tapestries, sconces, windows, doorways, stair runs, and sunroom arches.
 */

interface InteriorMats {
  tex: HouseTextureSet;
  style: InteriorStyleId;
  wall: THREE.MeshStandardMaterial;
  accentWall: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  chevronGlass: THREE.MeshStandardMaterial;
  mountainGlass: THREE.MeshStandardMaterial;
  roseGlass: THREE.MeshStandardMaterial;
  diamondGlass: THREE.MeshStandardMaterial;
  observatoryGlass: THREE.MeshStandardMaterial;
  cushion: THREE.MeshStandardMaterial;
  pillowAlt: THREE.MeshStandardMaterial;
  tableTop: THREE.MeshStandardMaterial;
  rug: THREE.MeshStandardMaterial;
  runnerRug: THREE.MeshStandardMaterial;
  drape: THREE.MeshStandardMaterial;
  lampShade: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  pot: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  splitWood: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  canvas: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
}

type WallSide = 'north' | 'south' | 'west' | 'east';

interface RugRect {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  floorY: number;
  topY: number;
}

interface FloorBlockRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  levelY: number; // 0 for ground, mezY for mezzanine
}

interface WallBlockRect {
  wall: WallSide;
  minU: number;
  maxU: number;
  minY: number;
  maxY: number;
}

interface PlacementTracker {
  rugs: RugRect[];
  floorBlocks: FloorBlockRect[];
  wallBlocks: WallBlockRect[];
}

interface MezDeckRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
}

function addFloorBlock(
  tracker: PlacementTracker,
  cx: number,
  cz: number,
  w: number,
  d: number,
  rotY = 0,
  levelY = 0
) {
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  const halfW = (w * cos + d * sin) * 0.5;
  const halfD = (w * sin + d * cos) * 0.5;
  tracker.floorBlocks.push({
    minX: cx - halfW,
    maxX: cx + halfW,
    minZ: cz - halfD,
    maxZ: cz + halfD,
    levelY,
  });
}

function addFloorRect(
  tracker: PlacementTracker,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  levelY = 0
) {
  tracker.floorBlocks.push({ minX, maxX, minZ, maxZ, levelY });
}

function addWallBlock(
  tracker: PlacementTracker,
  wall: WallSide,
  centerU: number,
  widthU: number,
  minY: number,
  maxY: number
) {
  const halfU = widthU * 0.5;
  tracker.wallBlocks.push({
    wall,
    minU: centerU - halfU,
    maxU: centerU + halfU,
    minY,
    maxY,
  });
}

function registerNearWallBlocks(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  cx: number,
  cz: number,
  w: number,
  d: number,
  rotY: number,
  minY: number,
  maxY: number,
  wallProximity = 1.05
) {
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  const halfW = (w * cos + d * sin) * 0.5;
  const halfD = (w * sin + d * cos) * 0.5;
  const { hw, hd } = ctx;
  if (cz - halfD <= -hd + wallProximity) {
    addWallBlock(tracker, 'north', cx, halfW * 2 + 0.24, minY, maxY);
  }
  if (cz + halfD >= hd - wallProximity) {
    addWallBlock(tracker, 'south', cx, halfW * 2 + 0.24, minY, maxY);
  }
  if (cx - halfW <= -hw + wallProximity) {
    addWallBlock(tracker, 'west', cz, halfD * 2 + 0.24, minY, maxY);
  }
  if (cx + halfW >= hw - wallProximity) {
    addWallBlock(tracker, 'east', cz, halfD * 2 + 0.24, minY, maxY);
  }
}

function getWallForCoords(
  hw: number,
  hd: number,
  x: number,
  z: number,
  rotY: number
): { wall: WallSide; u: number } | null {
  const eps = 0.6;
  if (Math.abs(z + hd) < eps && Math.abs(Math.sin(rotY)) < 0.4) return { wall: 'north', u: x };
  if (Math.abs(z - hd) < eps && Math.abs(Math.sin(rotY)) < 0.4) return { wall: 'south', u: x };
  if (Math.abs(x + hw) < eps && Math.abs(Math.cos(rotY)) < 0.4) return { wall: 'west', u: z };
  if (Math.abs(x - hw) < eps && Math.abs(Math.cos(rotY)) < 0.4) return { wall: 'east', u: z };
  return null;
}

function getStyleId(reserveId: string): InteriorStyleId {
  if (reserveId === 'glacier_basin') return 'yukon';
  if (reserveId === 'tian_shan') return 'tian_shan';
  if (reserveId === 'thunderhead_peaks') return 'thunderhead';
  return 'timberline';
}

function makeReserveRugTexture(
  reserveId: string,
  disposables: Array<{ dispose: () => void }>,
  variant: 'main' | 'runner' = 'main'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = variant === 'runner' ? 256 : 512;
  const ctx = c.getContext('2d')!;
  const isYukon = reserveId === 'glacier_basin';
  const isTian = reserveId === 'tian_shan';
  const isTh = reserveId === 'thunderhead_peaks';

  const base = isYukon ? '#2c4257' : isTian ? '#7c3328' : isTh ? '#2c343a' : '#5e2b24';
  const border = isYukon ? '#a4b9ca' : isTian ? '#d4a34c' : isTh ? '#9b815c' : '#c29b59';
  const accent = isYukon ? '#e4edf4' : isTian ? '#295244' : isTh ? '#4d6570' : '#3d523d';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 22;
  ctx.strokeRect(20, 20, c.width - 40, c.height - 40);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 48, c.width - 96, c.height - 96);

  if (variant === 'main') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(256, 118);
    ctx.lineTo(394, 256);
    ctx.lineTo(256, 394);
    ctx.lineTo(118, 256);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.fillStyle = border;
    ctx.beginPath();
    ctx.arc(256, 256, 42, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (const sx of [128, 256, 384]) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(sx, 78);
      ctx.lineTo(sx + 48, 128);
      ctx.lineTo(sx, 178);
      ctx.lineTo(sx - 48, 128);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(tex);
  return tex;
}

function makeMats(ctx: InteriorLayoutContext): InteriorMats {
  const disp = ctx.levelDisposables;
  const tex = createHouseTextureSet(disp);
  const track = <T extends THREE.Material>(m: T): T => {
    disp.push(m);
    return m;
  };
  const isYukon = ctx.reserveId === 'glacier_basin';
  const isTian = ctx.reserveId === 'tian_shan';
  const isTh = ctx.reserveId === 'thunderhead_peaks';

  return {
    tex,
    style: getStyleId(ctx.reserveId),
    wall: track(
      new THREE.MeshStandardMaterial({
        map: isTh
          ? tex.darkCedar
          : isTian
            ? ctx.level === 1
              ? tex.canvasWall
              : tex.limewash
            : isYukon && ctx.level === 1
              ? tex.canvasWall
              : tex.logWall,
        roughness: 0.88,
        metalness: 0.02,
      })
    ),
    accentWall: track(
      new THREE.MeshStandardMaterial({
        map: isTh || isYukon ? tex.basaltStone : tex.riverStone,
        roughness: 0.92,
        metalness: 0.03,
      })
    ),
    floor: track(
      new THREE.MeshStandardMaterial({
        map: isTian && ctx.level >= 3 ? tex.terracotta : isTh ? tex.darkCedar : tex.plankFloor,
        roughness: 0.82,
        metalness: 0.04,
      })
    ),
    trim: track(
      new THREE.MeshStandardMaterial({
        color: isTian ? 0x5c361c : isTh ? 0x26292e : isYukon ? 0x383430 : 0x452d1a,
        roughness: 0.72,
        metalness: isTh ? 0.28 : 0.05,
      })
    ),
    ceiling: track(
      new THREE.MeshStandardMaterial({
        map: ctx.level === 1 && !isTh ? tex.canvasWall : isTh ? tex.darkCedar : tex.cedarSiding,
        roughness: 0.9,
        side: THREE.DoubleSide,
      })
    ),
    steel: track(new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.42, metalness: 0.65 })),
    brass: track(new THREE.MeshStandardMaterial({ color: 0xc99c4a, roughness: 0.34, metalness: 0.78 })),
    chevronGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassChevron,
        emissive: 0xffc06a,
        emissiveMap: tex.glassChevron,
        emissiveIntensity: 0.55,
        roughness: 0.18,
      })
    ),
    mountainGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassMountain,
        emissive: 0xffcc7c,
        emissiveMap: tex.glassMountain,
        emissiveIntensity: 0.6,
        roughness: 0.18,
      })
    ),
    roseGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassRose,
        emissive: 0xffd080,
        emissiveMap: tex.glassRose,
        emissiveIntensity: 0.65,
        roughness: 0.18,
      })
    ),
    diamondGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassDiamond,
        emissive: 0xffc674,
        emissiveMap: tex.glassDiamond,
        emissiveIntensity: 0.52,
        roughness: 0.18,
      })
    ),
    observatoryGlass: track(
      new THREE.MeshStandardMaterial({
        map: tex.glassObservatory,
        emissive: 0xffd488,
        emissiveMap: tex.glassObservatory,
        emissiveIntensity: 0.62,
        roughness: 0.18,
      })
    ),
    cushion: track(
      new THREE.MeshStandardMaterial({
        color: isYukon ? 0x2e4a63 : isTian ? 0x8f3426 : isTh ? 0x3a4f56 : 0x6e2c26,
        roughness: 0.88,
      })
    ),
    pillowAlt: track(
      new THREE.MeshStandardMaterial({
        color: isYukon ? 0xb5c7d4 : isTian ? 0xcf9b42 : isTh ? 0x8c714e : 0xb59555,
        roughness: 0.86,
      })
    ),
    tableTop: track(
      new THREE.MeshStandardMaterial({
        color: isTian ? 0x4b2615 : isTh ? 0x372b22 : 0x6a472a,
        roughness: 0.56,
      })
    ),
    rug: track(
      new THREE.MeshStandardMaterial({
        map: makeReserveRugTexture(ctx.reserveId, disp, 'main'),
        roughness: 0.94,
      })
    ),
    runnerRug: track(
      new THREE.MeshStandardMaterial({
        map: makeReserveRugTexture(ctx.reserveId, disp, 'runner'),
        roughness: 0.94,
      })
    ),
    drape: track(
      new THREE.MeshStandardMaterial({
        color: isYukon ? 0x304558 : isTian ? 0x7c3629 : isTh ? 0x384348 : 0x4a553d,
        roughness: 0.92,
      })
    ),
    lampShade: track(
      new THREE.MeshStandardMaterial({
        color: 0xf4e7cc,
        emissive: 0xffd088,
        emissiveIntensity: 0.45,
        roughness: 0.85,
        side: THREE.DoubleSide,
      })
    ),
    lampGlow: track(
      new THREE.MeshStandardMaterial({
        color: 0xfff0c4,
        emissive: 0xffb852,
        emissiveIntensity: 1.55,
        roughness: 0.25,
      })
    ),
    pot: track(
      new THREE.MeshStandardMaterial({
        color: isTian ? 0xa3563a : isTh ? 0x353b40 : 0x7d4c31,
        roughness: 0.84,
      })
    ),
    soil: track(new THREE.MeshStandardMaterial({ color: 0x32251c, roughness: 0.95 })),
    leaf: track(
      new THREE.MeshStandardMaterial({
        color: isTian ? 0x3f6b3e : isYukon ? 0x2e5140 : isTh ? 0x2d4c3b : 0x365b36,
        roughness: 0.82,
      })
    ),
    trunk: track(new THREE.MeshStandardMaterial({ color: 0x563d28, roughness: 0.9 })),
    bark: track(new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 })),
    splitWood: track(new THREE.MeshStandardMaterial({ color: 0xc29864, roughness: 0.88 })),
    leather: track(new THREE.MeshStandardMaterial({ color: 0x4b2e1b, roughness: 0.68 })),
    canvas: track(new THREE.MeshStandardMaterial({ color: 0xb9aa8a, roughness: 0.9 })),
    ceramic: track(new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.4 })),
  };
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y0: number,
  z: number,
  mat: THREE.Material,
  disp: Array<{ dispose: () => void }>
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y0 + h * 0.5, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  disp.push(geo);
  return mesh;
}

function addFlatRug(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  mat: THREE.Material,
  x: number,
  z: number,
  w: number,
  d: number,
  rotY = 0,
  floorY = 0
) {
  const geo = new THREE.PlaneGeometry(w, d);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, floorY + 0.022, z);
  mesh.rotation.y = rotY;
  mesh.receiveShadow = true;
  ctx.roomContent.add(mesh);
  ctx.levelDisposables.push(geo);

  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  tracker.rugs.push({
    x,
    z,
    halfW: (w * cos + d * sin) * 0.5,
    halfD: (w * sin + d * cos) * 0.5,
    floorY,
    topY: floorY + 0.022,
  });
}

function placeDecor(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  obj: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  obsRadius?: number,
  footprint?: { w: number; d: number; minY?: number; maxY?: number; wallItem?: boolean; levelY?: number }
) {
  obj.position.set(x, y, z);
  obj.rotation.y = rotY;
  ctx.roomContent.add(obj);
  const levelY = footprint?.levelY ?? (y > 1.2 && !footprint?.wallItem ? y : 0);
  if (obsRadius && obsRadius > 0) {
    if (levelY > 0.5) {
      ctx.obstacles.push({ x, z, radius: obsRadius, minY: levelY - 0.3, maxY: levelY + 1.8 });
    } else {
      ctx.obstacles.push({ x, z, radius: obsRadius });
    }
  }
  if (footprint) {
    if (footprint.wallItem) {
      const hit = getWallForCoords(ctx.hw, ctx.hd, x, z, rotY);
      if (hit) {
        addWallBlock(
          tracker,
          hit.wall,
          hit.u,
          footprint.w + 0.25,
          y - footprint.d * 0.5 - 0.15,
          y + footprint.d * 0.5 + 0.15
        );
      }
    } else {
      addFloorBlock(tracker, x, z, footprint.w, footprint.d, rotY, levelY);
      if ((footprint.maxY ?? 0) >= 0.85) {
        registerNearWallBlocks(
          ctx,
          tracker,
          x,
          z,
          footprint.w,
          footprint.d,
          rotY,
          levelY + (footprint.minY ?? 0),
          levelY + (footprint.maxY ?? 2.2)
        );
      }
    }
  }
}

function addSconce(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  m: InteriorMats,
  x: number,
  y: number,
  z: number,
  rotY: number
) {
  const metal = m.style === 'tian_shan' ? m.brass : m.steel;
  const s = makeWallSconce(metal, m.lampGlow, ctx.levelDisposables);
  placeDecor(ctx, tracker, s, x, y, z, rotY, undefined, { w: 0.45, d: 0.65, wallItem: true });
}

function addPlant(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  m: InteriorMats,
  x: number,
  z: number,
  scale = 1.0,
  overrideVariant?: 'pine' | 'palm' | 'olive',
  obsRadius = 0.34,
  floorY = 0
) {
  const variant =
    overrideVariant ??
    (m.style === 'tian_shan' ? 'palm' : m.style === 'yukon' ? 'olive' : 'pine');
  const plant = makePottedPlant(variant, m.pot, m.soil, m.leaf, m.trunk, scale, ctx.levelDisposables);
  placeDecor(
    ctx,
    tracker,
    plant,
    x,
    floorY,
    z,
    (x * 1.7 + z * 0.9) % (Math.PI * 2),
    obsRadius,
    { w: 0.68 * scale, d: 0.68 * scale, maxY: 1.48 * scale, levelY: floorY }
  );
}

function addTeaOrMapTable(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  m: InteriorMats,
  x: number,
  z: number,
  style: 'tea' | 'nordic_map' | 'modern_conference'
) {
  const disp = ctx.levelDisposables;
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  if (style === 'tea') {
    addBox(g, 1.56, 0.36, 1.04, 0, 0.04, 0, m.tableTop, disp);
    for (const [cx, cz] of [
      [-1.02, 0],
      [1.02, 0],
      [0, -0.78],
      [0, 0.78],
    ]) {
      addBox(g, 0.52, 0.14, 0.52, cx, 0, cz, m.cushion, disp);
      addBox(g, 0.28, 0.08, 0.28, cx, 0.14, cz, m.pillowAlt, disp);
    }
    const trayGeo = new THREE.CylinderGeometry(0.28, 0.25, 0.03, 14);
    const tray = new THREE.Mesh(trayGeo, m.brass);
    tray.position.set(0, 0.415, 0);
    const potGeo = new THREE.SphereGeometry(0.11, 10, 8);
    const pot = new THREE.Mesh(potGeo, m.brass);
    pot.position.set(-0.04, 0.52, 0);
    const cupGeo = new THREE.CylinderGeometry(0.038, 0.032, 0.075, 8);
    for (const [ux, uz] of [
      [0.14, 0.09],
      [0.12, -0.1],
    ]) {
      const cup = new THREE.Mesh(cupGeo, m.ceramic);
      cup.position.set(ux, 0.465, uz);
      g.add(cup);
    }
    g.add(tray, pot);
    disp.push(trayGeo, potGeo, cupGeo);
  } else if (style === 'nordic_map') {
    addBox(g, 2.1, 0.09, 1.06, 0, 0.78, 0, m.tableTop, disp);
    for (const lx of [-0.82, 0.82]) {
      addBox(g, 0.12, 0.78, 0.74, lx, 0, 0, m.trim, disp);
    }
    const mapGeo = new THREE.BoxGeometry(1.48, 0.02, 0.76);
    const mapMat = new THREE.MeshStandardMaterial({ color: 0xe2d4b4, roughness: 0.9 });
    const map = new THREE.Mesh(mapGeo, mapMat);
    map.position.set(0, 0.88, 0);
    g.add(map);
    disp.push(mapGeo, mapMat);
  } else {
    addBox(g, 2.9, 0.1, 1.28, 0, 0.76, 0, m.tableTop, disp);
    for (const lx of [-1.08, 1.08]) {
      addBox(g, 0.1, 0.76, 0.96, lx, 0, 0, m.steel, disp);
    }
    const glowGeo = new THREE.BoxGeometry(1.7, 0.02, 0.76);
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xb7d9e8,
      emissive: 0x3b7b99,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const screen = new THREE.Mesh(glowGeo, glowMat);
    screen.position.set(0, 0.87, 0);
    g.add(screen);
    disp.push(glowGeo, glowMat);
  }

  ctx.roomContent.add(g);
  ctx.obstacles.push({
    x,
    z,
    radius: style === 'modern_conference' ? 1.2 : style === 'tea' ? 0.95 : 0.9,
  });
  if (style === 'modern_conference') {
    addFloorBlock(tracker, x, z, 3.0, 1.4);
  } else if (style === 'tea') {
    addFloorBlock(tracker, x, z, 2.7, 2.2);
  } else {
    addFloorBlock(tracker, x, z, 2.2, 1.18);
  }
}

function addWallWithOpening(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  m: InteriorMats,
  axis: 'x' | 'z',
  pos: number,
  spanMin: number,
  spanMax: number,
  openCenter: number,
  openWidth: number,
  openHeight: number,
  wallH: number,
  registerObstacles: boolean
) {
  const disp = ctx.levelDisposables;
  const thick = 0.22;
  const dMin = openCenter - openWidth * 0.5;
  const dMax = openCenter + openWidth * 0.5;
  const segs: Array<[number, number]> = [];
  if (dMin - spanMin > 0.2) segs.push([spanMin, dMin]);
  if (spanMax - dMax > 0.2) segs.push([dMax, spanMax]);

  for (const [a, b] of segs) {
    const len = b - a;
    const mid = (a + b) * 0.5;
    if (axis === 'x') {
      addBox(ctx.roomContent, thick, wallH, len, pos, 0, mid, m.wall, disp);
      addBox(ctx.roomContent, thick + 0.05, 0.14, len, pos, 0, mid, m.trim, disp);
      addBox(ctx.roomContent, thick + 0.05, 0.12, len, pos, wallH - 0.12, mid, m.trim, disp);
      if (registerObstacles) {
        addFloorBlock(tracker, pos, mid, thick + 0.22, len);
        if (a <= -ctx.hd + 0.35) addWallBlock(tracker, 'north', pos, 0.85, 0, wallH);
        if (b >= ctx.hd - 0.35) addWallBlock(tracker, 'south', pos, 0.85, 0, wallH);
        const steps = Math.max(1, Math.ceil(len / 0.85));
        for (let i = 0; i < steps; i++) {
          const cz = THREE.MathUtils.lerp(a + 0.3, b - 0.3, steps === 1 ? 0.5 : i / (steps - 1));
          ctx.obstacles.push({ x: pos, z: cz, radius: 0.3, maxY: Math.min(wallH, 2.35) });
        }
      }
    } else {
      addBox(ctx.roomContent, len, wallH, thick, mid, 0, pos, m.wall, disp);
      addBox(ctx.roomContent, len, 0.14, thick + 0.05, mid, 0, pos, m.trim, disp);
      addBox(ctx.roomContent, len, 0.12, thick + 0.05, mid, wallH - 0.12, pos, m.trim, disp);
      if (registerObstacles) {
        addFloorBlock(tracker, mid, pos, len, thick + 0.22);
        if (a <= -ctx.hw + 0.35) addWallBlock(tracker, 'west', pos, 0.85, 0, wallH);
        if (b >= ctx.hw - 0.35) addWallBlock(tracker, 'east', pos, 0.85, 0, wallH);
        const steps = Math.max(1, Math.ceil(len / 0.85));
        for (let i = 0; i < steps; i++) {
          const cx = THREE.MathUtils.lerp(a + 0.3, b - 0.3, steps === 1 ? 0.5 : i / (steps - 1));
          ctx.obstacles.push({ x: cx, z: pos, radius: 0.3, maxY: Math.min(wallH, 2.35) });
        }
      }
    }
  }
  const lintelH = Math.max(0.32, wallH - openHeight);
  if (axis === 'x') {
    addBox(ctx.roomContent, thick + 0.08, lintelH, openWidth + 0.24, pos, openHeight, openCenter, m.trim, disp);
    addBox(ctx.roomContent, thick + 0.09, openHeight, 0.14, pos, 0, dMin, m.trim, disp);
    addBox(ctx.roomContent, thick + 0.09, openHeight, 0.14, pos, 0, dMax, m.trim, disp);
  } else {
    addBox(ctx.roomContent, openWidth + 0.24, lintelH, thick + 0.08, openCenter, openHeight, pos, m.trim, disp);
    addBox(ctx.roomContent, 0.14, openHeight, thick + 0.09, dMin, 0, pos, m.trim, disp);
    addBox(ctx.roomContent, 0.14, openHeight, thick + 0.09, dMax, 0, pos, m.trim, disp);
  }
}

function addInteriorSunroomBay(
  ctx: InteriorLayoutContext,
  m: InteriorMats,
  cx: number,
  cz: number,
  radius: number,
  wallH: number,
  isObservatory: boolean
) {
  const disp = ctx.levelDisposables;
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);

  const floorY = 0.06;
  const baseGeo = new THREE.CylinderGeometry(radius, radius + 0.08, floorY, 8);
  const base = new THREE.Mesh(baseGeo, m.accentWall);
  base.position.y = floorY * 0.5;
  base.rotation.y = Math.PI / 8;
  base.receiveShadow = true;
  g.add(base);

  // Seamless doorway bridge threshold flush with East wall opening so stepping in feels grounded
  const bridgeGeo = new THREE.BoxGeometry(radius * 0.9, floorY, 2.72);
  const bridge = new THREE.Mesh(bridgeGeo, m.accentWall);
  bridge.position.set(-radius * 0.52, floorY * 0.5, 0);
  bridge.receiveShadow = true;
  g.add(bridge);
  const brassStripGeo = new THREE.BoxGeometry(0.14, 0.025, 2.68);
  const brassStrip = new THREE.Mesh(brassStripGeo, m.brass);
  brassStrip.position.set(ctx.hw - cx, floorY + 0.005, 0);
  g.add(brassStrip);

  const bayRugGeo = new THREE.CircleGeometry(radius * 0.68, 8);
  bayRugGeo.rotateX(-Math.PI / 2);
  const bayRug = new THREE.Mesh(bayRugGeo, m.rug);
  bayRug.position.y = floorY + 0.012;
  bayRug.rotation.y = Math.PI / 8;
  bayRug.receiveShadow = true;
  g.add(bayRug);

  const paneW = radius * 0.78;
  const paneGeo = new THREE.BoxGeometry(paneW, wallH - 0.72, 0.05);
  const glassMat = isObservatory ? m.observatoryGlass : m.diamondGlass;
  const postGeo = new THREE.BoxGeometry(0.14, wallH, 0.14);
  const sillGeo = new THREE.BoxGeometry(paneW + 0.12, 0.52, 0.14);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const p = new THREE.Mesh(postGeo, m.trim);
    p.position.set(Math.cos(a) * (radius - 0.05), wallH * 0.5, Math.sin(a) * (radius - 0.05));
    p.rotation.y = -a;
    g.add(p);

    const midA = a + Math.PI / 8;
    if (Math.cos(midA) < -0.55) continue;
    const sill = new THREE.Mesh(sillGeo, m.accentWall);
    sill.position.set(Math.cos(midA) * (radius - 0.12), 0.26, Math.sin(midA) * (radius - 0.12));
    sill.rotation.y = -midA + Math.PI / 2;
    g.add(sill);

    const pane = new THREE.Mesh(paneGeo, glassMat);
    pane.position.set(Math.cos(midA) * (radius - 0.12), 0.52 + (wallH - 0.72) * 0.5, Math.sin(midA) * (radius - 0.12));
    pane.rotation.y = -midA + Math.PI / 2;
    g.add(pane);
    ctx.windowMeshes.push(pane);
  }

  // Conical dome roof + hanging brass sunroom lantern
  const coneH = 1.75;
  const coneGeo = new THREE.ConeGeometry(radius + 0.22, coneH, 8);
  const cone = new THREE.Mesh(coneGeo, m.ceiling);
  cone.position.y = wallH + coneH * 0.48;
  cone.rotation.y = Math.PI / 8;
  g.add(cone);

  const chainGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.05, 6);
  const chain = new THREE.Mesh(chainGeo, m.style === 'tian_shan' ? m.brass : m.steel);
  chain.position.set(0, wallH + 0.52, 0);
  const orbGeo = new THREE.SphereGeometry(0.18, 12, 10);
  const orb = new THREE.Mesh(orbGeo, m.lampGlow);
  orb.position.set(0, wallH - 0.02, 0);
  g.add(chain, orb);

  const pushSunroomObs = (lx: number, lz: number, r: number) => {
    ctx.obstacles.push({ x: cx + lx, z: cz + lz, radius: r, maxY: 2.0 });
  };

  if (isObservatory) {
    // Thunderhead Lv 7 Lake Observatory Dome — open central welcome mat!
    const triGeo = new THREE.CylinderGeometry(0.06, 0.3, 1.15, 6);
    const tri = new THREE.Mesh(triGeo, m.steel);
    tri.position.set(0.95, floorY + 0.58, -1.15);
    const scopeGeo = new THREE.CylinderGeometry(0.085, 0.065, 1.45, 10);
    scopeGeo.rotateX(Math.PI * 0.34);
    const scope = new THREE.Mesh(scopeGeo, m.brass);
    scope.position.set(0.95, floorY + 1.35, -1.3);
    g.add(tri, scope);
    disp.push(triGeo, scopeGeo);
    pushSunroomObs(0.95, -1.15, 0.4);

    const chair = makeArmchair(m.style, m.trim, m.cushion, m.pillowAlt, disp);
    chair.position.set(0.25, floorY, 1.65);
    chair.rotation.y = Math.PI * 0.85;
    const coffee = makeCoffeeTable(0.88, 0.54, m.tableTop, m.steel, m.brass, m.ceramic, m.lampGlow, disp);
    coffee.position.set(1.22, floorY, 1.15);
    const lamp = makeFloorLamp(m.steel, m.lampShade, m.lampGlow, disp);
    lamp.position.set(1.9, floorY, 0.65);
    g.add(chair, coffee, lamp);
    pushSunroomObs(0.25, 1.65, 0.44);
    pushSunroomObs(1.22, 1.15, 0.4);
    pushSunroomObs(1.9, 0.65, 0.22);
  } else if (m.style === 'tian_shan') {
    // Tian Shan Lv 4 Imperial Tea Conservatory — open straight entry!
    const teaBase = makeCoffeeTable(1.02, 0.64, m.tableTop, m.trim, m.brass, m.ceramic, m.lampGlow, disp);
    teaBase.position.set(1.32, floorY, 0);
    const trayGeo = new THREE.CylinderGeometry(0.25, 0.22, 0.03, 14);
    const tray = new THREE.Mesh(trayGeo, m.brass);
    tray.position.set(1.32, floorY + 0.46, 0);
    const potGeo = new THREE.SphereGeometry(0.09, 10, 8);
    const pot = new THREE.Mesh(potGeo, m.brass);
    pot.position.set(1.29, floorY + 0.54, 0);
    g.add(teaBase, tray, pot);
    disp.push(trayGeo, potGeo);
    pushSunroomObs(1.32, 0, 0.38);

    for (const sz of [-1.22, 1.22]) {
      const ch = makeArmchair(m.style, m.trim, m.cushion, m.pillowAlt, disp);
      ch.position.set(0.58, floorY, sz);
      ch.rotation.y = sz > 0 ? Math.PI - 0.22 : 0.22;
      g.add(ch);
      pushSunroomObs(0.58, sz, 0.42);
    }
    const lamp = makeFloorLamp(m.brass, m.lampShade, m.lampGlow, disp);
    lamp.position.set(1.22, floorY, -0.78);
    g.add(lamp);
    pushSunroomObs(1.22, -0.78, 0.2);
  } else if (m.style === 'yukon') {
    // Yukon Lv 4 Aurora Observation Bay — open straight entry!
    const triGeo = new THREE.CylinderGeometry(0.05, 0.24, 1.05, 6);
    const tri = new THREE.Mesh(triGeo, m.steel);
    tri.position.set(1.12, floorY + 0.52, -0.52);
    const scopeGeo = new THREE.CylinderGeometry(0.065, 0.05, 1.0, 10);
    scopeGeo.rotateX(Math.PI * 0.36);
    const scope = new THREE.Mesh(scopeGeo, m.brass);
    scope.position.set(1.12, floorY + 1.18, -0.64);
    g.add(tri, scope);
    disp.push(triGeo, scopeGeo);
    pushSunroomObs(1.12, -0.52, 0.32);

    const chair = makeArmchair(m.style, m.trim, m.cushion, m.pillowAlt, disp);
    chair.position.set(0.45, floorY, 1.15);
    chair.rotation.y = -Math.PI * 0.85;
    const lamp = makeFloorLamp(m.steel, m.lampShade, m.lampGlow, disp);
    lamp.position.set(1.08, floorY, 0.72);
    g.add(chair, lamp);
    pushSunroomObs(0.45, 1.15, 0.42);
    pushSunroomObs(1.08, 0.72, 0.2);
  } else {
    // Timberline Lv 4 Forest Conservatory — open straight entry!
    const coffee = makeCoffeeTable(0.92, 0.56, m.tableTop, m.trim, m.brass, m.ceramic, m.lampGlow, disp);
    coffee.position.set(1.32, floorY, 0);
    const ch1 = makeArmchair(m.style, m.trim, m.cushion, m.pillowAlt, disp);
    ch1.position.set(0.58, floorY, -1.2);
    ch1.rotation.y = 0.22;
    const ch2 = makeArmchair(m.style, m.trim, m.cushion, m.pillowAlt, disp);
    ch2.position.set(0.58, floorY, 1.2);
    ch2.rotation.y = Math.PI - 0.22;
    const lamp = makeFloorLamp(m.brass, m.lampShade, m.lampGlow, disp);
    lamp.position.set(1.22, floorY, -0.78);
    g.add(coffee, ch1, ch2, lamp);
    pushSunroomObs(1.32, 0, 0.38);
    pushSunroomObs(0.58, -1.2, 0.42);
    pushSunroomObs(0.58, 1.2, 0.42);
    pushSunroomObs(1.22, -0.78, 0.2);
  }

  // Lush potted plants framing the curved glass perimeter
  const pVar = m.style === 'tian_shan' ? 'palm' : m.style === 'yukon' ? 'olive' : 'pine';
  for (const ang of [-1.05, -0.58, 0.58, 1.05]) {
    const px = Math.cos(ang) * (radius - 0.58);
    const pz = Math.sin(ang) * (radius - 0.58);
    const sc = Math.abs(ang) > 0.7 ? 0.85 : 0.94;
    const plant = makePottedPlant(pVar, m.pot, m.soil, m.leaf, m.trunk, isObservatory ? sc * 1.12 : sc, disp);
    plant.position.set(px, floorY, pz);
    g.add(plant);
    pushSunroomObs(px, pz, 0.26 * sc);
  }

  ctx.roomContent.add(g);
  disp.push(baseGeo, bridgeGeo, brassStripGeo, bayRugGeo, paneGeo, postGeo, sillGeo, coneGeo, chainGeo, orbGeo);

  // Register walkable sunroom physics zone so player walks smoothly in & out!
  ctx.activeSunrooms.push({
    cx,
    cz,
    radius,
    doorZ: cz,
    doorHalfW: 1.48,
    floorY,
    roofBaseY: wallH,
    roofPeakY: wallH + coneH * 0.86,
  });
}

// =========================================================================
// DISTINCT WALKABLE MEZZANINE BUILDER HELPERS
// =========================================================================

function buildMezDeck(
  ctx: InteriorLayoutContext,
  m: InteriorMats,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  floorY: number,
  decks: MezDeckRect[]
) {
  const disp = ctx.levelDisposables;
  const w = maxX - minX;
  const d = maxZ - minZ;
  if (w < 0.8 || d < 0.8) return;
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  const isMetalFrame = m.style === 'thunderhead' || m.style === 'yukon';
  const slabMat = m.style === 'tian_shan' ? m.tableTop : m.trim;
  addBox(ctx.roomContent, w, 0.16, d, cx, floorY - 0.16, cz, m.floor, disp);
  addBox(ctx.roomContent, w + 0.04, 0.18, 0.1, cx, floorY - 0.17, maxZ, slabMat, disp);
  addBox(ctx.roomContent, w + 0.04, 0.18, 0.1, cx, floorY - 0.17, minZ, slabMat, disp);
  addBox(ctx.roomContent, 0.1, 0.18, d + 0.04, minX, floorY - 0.17, cz, slabMat, disp);
  addBox(ctx.roomContent, 0.1, 0.18, d + 0.04, maxX, floorY - 0.17, cz, slabMat, disp);

  // Subtle brass inlay fascia trim along the deck edges for rich architectural polish
  const accentBandMat = m.style === 'yukon' ? m.steel : m.brass;
  addBox(ctx.roomContent, w + 0.06, 0.032, 0.03, cx, floorY - 0.11, maxZ + 0.04, accentBandMat, disp);
  addBox(ctx.roomContent, 0.03, 0.032, d + 0.06, minX - 0.04, floorY - 0.11, cz, accentBandMat, disp);
  addBox(ctx.roomContent, 0.03, 0.032, d + 0.06, maxX + 0.04, floorY - 0.11, cz, accentBandMat, disp);
  // Top baseboard lip along wall-edge edges
  if (minZ <= -ctx.hd + 0.4) addBox(ctx.roomContent, w, 0.1, 0.06, cx, floorY, minZ + 0.03, slabMat, disp);
  if (minX <= -ctx.hw + 0.4) addBox(ctx.roomContent, 0.06, 0.1, d, minX + 0.03, floorY, cz, slabMat, disp);
  if (maxX >= ctx.hw - 0.4) addBox(ctx.roomContent, 0.06, 0.1, d, maxX - 0.03, floorY, cz, slabMat, disp);

  // Exposed underside joists + brass bracket bolts for architectural richness
  const joistMat = isMetalFrame ? m.steel : m.trim;
  if (w >= d) {
    const step = 1.15;
    for (let jx = minX + 0.7; jx <= maxX - 0.5; jx += step) {
      addBox(ctx.roomContent, 0.1, 0.12, d - 0.16, jx, floorY - 0.28, cz, joistMat, disp);
      addBox(ctx.roomContent, 0.14, 0.04, 0.04, jx, floorY - 0.23, maxZ + 0.01, accentBandMat, disp);
    }
  } else {
    const step = 1.15;
    for (let jz = minZ + 0.7; jz <= maxZ - 0.5; jz += step) {
      addBox(ctx.roomContent, w - 0.16, 0.12, 0.1, cx, floorY - 0.28, jz, joistMat, disp);
    }
  }

  ctx.activeMezzanines.push({ minX, maxX, minZ, maxZ, floorY });
  decks.push({ minX, maxX, minZ, maxZ, floorY });
}

function buildSupportColumn(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  m: InteriorMats,
  x: number,
  z: number,
  topY: number
) {
  const disp = ctx.levelDisposables;
  const plinthH = 0.42;
  addBox(ctx.roomContent, 0.36, plinthH, 0.36, x, 0, z, m.accentWall, disp);
  const postMat = m.style === 'thunderhead' || m.style === 'yukon' ? m.steel : m.trim;
  const postGeo = new THREE.CylinderGeometry(0.095, 0.11, Math.max(0.5, topY - plinthH - 0.14), 10);
  const post = new THREE.Mesh(postGeo, postMat);
  post.position.set(x, plinthH + (topY - plinthH - 0.14) * 0.5, z);
  post.castShadow = true;
  ctx.roomContent.add(post);
  disp.push(postGeo);

  const capGeo = new THREE.BoxGeometry(0.3, 0.08, 0.3);
  const cap = new THREE.Mesh(capGeo, m.style === 'tian_shan' ? m.brass : postMat);
  cap.position.set(x, topY - 0.2, z);
  ctx.roomContent.add(cap);
  disp.push(capGeo);

  ctx.obstacles.push({ x, z, radius: 0.28, maxY: topY - 0.32 });
  addFloorBlock(tracker, x, z, 0.52, 0.52, 0, 0);
}

/** Build a reserve-styled balcony railing segment between (x1,z1) and (x2,z2) at height `floorY`. */
function buildMezRailing(
  ctx: InteriorLayoutContext,
  m: InteriorMats,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  floorY: number
) {
  const disp = ctx.levelDisposables;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.25) return;
  const ang = Math.atan2(dx, dz);
  const mx = (x1 + x2) * 0.5;
  const mz = (z1 + z2) * 0.5;

  const grp = new THREE.Group();
  grp.position.set(mx, floorY, mz);
  grp.rotation.y = ang;

  const capMat = m.style === 'thunderhead' ? m.tableTop : m.style === 'tian_shan' ? m.tableTop : m.trim;
  const postMat = m.style === 'thunderhead' || m.style === 'yukon' ? m.steel : m.style === 'tian_shan' ? m.brass : m.trim;

  const topGeo = new THREE.BoxGeometry(0.11, 0.075, len + 0.06);
  const top = new THREE.Mesh(topGeo, capMat);
  top.position.y = 0.94;
  const botGeo = new THREE.BoxGeometry(0.08, 0.055, len + 0.04);
  const bot = new THREE.Mesh(botGeo, postMat);
  bot.position.y = 0.08;
  grp.add(top, bot);
  disp.push(topGeo, botGeo);

  const newelGeo = new THREE.BoxGeometry(0.14, 1.04, 0.14);
  const finialGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const lanternCapGeo = new THREE.CylinderGeometry(0.085, 0.06, 0.05, 6);
  const lanternGlowGeo = new THREE.BoxGeometry(0.075, 0.1, 0.075);
  const finialMat = m.style === 'tian_shan' || m.style === 'timberline' ? m.brass : m.steel;
  for (const ez of [-len * 0.5, len * 0.5]) {
    const nw = new THREE.Mesh(newelGeo, capMat);
    nw.position.set(0, 0.52, ez);
    grp.add(nw);
    if (len >= 1.6) {
      // Warm miniature brass-capped newel lantern for cozy upper gallery ambiance
      const gl = new THREE.Mesh(lanternGlowGeo, m.lampGlow);
      gl.position.set(0, 1.09, ez);
      const lCap = new THREE.Mesh(lanternCapGeo, finialMat);
      lCap.position.set(0, 1.16, ez);
      grp.add(gl, lCap);
    } else {
      const fn = new THREE.Mesh(finialGeo, finialMat);
      fn.position.set(0, 1.07, ez);
      grp.add(fn);
    }
  }
  disp.push(newelGeo, finialGeo, lanternCapGeo, lanternGlowGeo);

  if (m.style === 'thunderhead' || m.style === 'yukon') {
    // Sleek horizontal steel bars
    const barGeo = new THREE.BoxGeometry(0.026, 0.026, len - 0.08);
    for (const hy of [0.28, 0.5, 0.72]) {
      const b = new THREE.Mesh(barGeo, m.steel);
      b.position.y = hy;
      grp.add(b);
    }
    disp.push(barGeo);
  } else if (m.style === 'tian_shan') {
    // Decorative brass-and-teak vertical lattice rods with diamond medallions
    const rodGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6);
    const diamGeo = new THREE.BoxGeometry(0.045, 0.18, 0.18);
    const spacing = 0.42;
    const count = Math.max(1, Math.floor((len - 0.3) / spacing));
    for (let i = 1; i <= count; i++) {
      const bz = -len * 0.5 + (i / (count + 1)) * len;
      const rod = new THREE.Mesh(rodGeo, m.brass);
      rod.position.set(0, 0.5, bz);
      grp.add(rod);
      if (i % 2 === 1) {
        const dm = new THREE.Mesh(diamGeo, m.brass);
        dm.position.set(0, 0.5, bz);
        dm.rotation.x = Math.PI / 4;
        grp.add(dm);
      }
    }
    disp.push(rodGeo, diamGeo);
  } else {
    // Classic turned cedar balusters with brass collar bands
    const balGeo = new THREE.CylinderGeometry(0.024, 0.028, 0.8, 7);
    const collarGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.035, 7);
    const spacing = 0.28;
    const count = Math.max(1, Math.floor((len - 0.2) / spacing));
    for (let i = 1; i <= count; i++) {
      const bz = -len * 0.5 + (i / (count + 1)) * len;
      const bal = new THREE.Mesh(balGeo, m.trim);
      bal.position.set(0, 0.5, bz);
      grp.add(bal);
      if (i % 2 === 0) {
        const col = new THREE.Mesh(collarGeo, m.brass);
        col.position.set(0, 0.5, bz);
        grp.add(col);
      }
    }
    disp.push(balGeo, collarGeo);
  }

  ctx.roomContent.add(grp);

  // Upper-floor-only slim collision (keeps edges safe without pinching adjacent stair openings!)
  const steps = Math.max(2, Math.ceil(len / 0.62));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.obstacles.push({
      x: THREE.MathUtils.lerp(x1, x2, t),
      z: THREE.MathUtils.lerp(z1, z2, t),
      radius: 0.14,
      minY: floorY - 0.45,
      maxY: floorY + 1.85,
    });
  }
}

interface StairOpts {
  axis: 'z' | 'x';
  /** Fixed transverse center (X for z-axis stair, Z for x-axis stair). */
  crossCenter: number;
  width: number;
  /** Starting coordinate along travel axis (y = 0 bottom landing). */
  start: number;
  /** Ending coordinate along travel axis (y = mezY top landing). */
  end: number;
  mezY: number;
  /** Which side of the stair gets the open atrium handrail (-1 or +1 on transverse axis). */
  railSide: -1 | 1;
  /** Optional second handrail if freestanding. */
  bothRails?: boolean;
}

function buildMezStaircase(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  m: InteriorMats,
  opts: StairOpts
) {
  const disp = ctx.levelDisposables;
  const { axis, crossCenter, width, start, end, mezY, railSide, bothRails } = opts;
  const runLen = Math.abs(end - start);
  const dir = Math.sign(end - start);
  const numSteps = Math.max(10, Math.round(mezY / 0.19));
  const treadLen = runLen / numSteps + 0.06;
  const isFloating = m.style === 'thunderhead' || m.style === 'yukon';

  const treadMat = m.style === 'tian_shan' ? m.tableTop : m.floor;
  const spineMat = isFloating ? m.steel : m.trim;
  const railMetal = m.style === 'tian_shan' ? m.brass : isFloating ? m.steel : m.trim;

  const treadGeo =
    axis === 'z'
      ? new THREE.BoxGeometry(width - 0.04, 0.07, treadLen)
      : new THREE.BoxGeometry(treadLen, 0.07, width - 0.04);
  const riserGeo =
    axis === 'z'
      ? new THREE.BoxGeometry(width - 0.08, mezY / numSteps + 0.02, 0.035)
      : new THREE.BoxGeometry(0.035, mezY / numSteps + 0.02, width - 0.08);
  disp.push(treadGeo, riserGeo);

  for (let s = 0; s < numSteps; s++) {
    const t = (s + 0.5) / numSteps;
    const posAlong = THREE.MathUtils.lerp(start, end, t);
    const stepY = THREE.MathUtils.lerp(0.04, mezY - 0.04, t);
    const tread = new THREE.Mesh(treadGeo, treadMat);
    if (axis === 'z') {
      tread.position.set(crossCenter, stepY, posAlong);
    } else {
      tread.position.set(posAlong, stepY, crossCenter);
    }
    tread.receiveShadow = true;
    tread.castShadow = true;
    ctx.roomContent.add(tread);

    if (!isFloating) {
      const riser = new THREE.Mesh(riserGeo, m.trim);
      if (axis === 'z') {
        riser.position.set(crossCenter, stepY - mezY / (numSteps * 2), posAlong - dir * treadLen * 0.42);
      } else {
        riser.position.set(posAlong - dir * treadLen * 0.42, stepY - mezY / (numSteps * 2), crossCenter);
      }
      ctx.roomContent.add(riser);
    }
  }

  // Spine / Stringer & Sloped Handrails
  const stringerLen = Math.hypot(runLen, mezY);
  const slopeAng = Math.atan2(mezY, runLen);
  const midAlong = (start + end) * 0.5;

  const spineGeo =
    axis === 'z'
      ? new THREE.BoxGeometry(isFloating ? 0.16 : 0.08, isFloating ? 0.24 : 0.2, stringerLen)
      : new THREE.BoxGeometry(stringerLen, isFloating ? 0.24 : 0.2, isFloating ? 0.16 : 0.08);
  const spine = new THREE.Mesh(spineGeo, spineMat);
  if (axis === 'z') {
    spine.position.set(crossCenter + (isFloating ? 0 : railSide * width * 0.46), mezY * 0.5 - 0.12, midAlong);
    spine.rotation.x = -dir * slopeAng;
  } else {
    spine.position.set(midAlong, mezY * 0.5 - 0.12, crossCenter + (isFloating ? 0 : railSide * width * 0.46));
    spine.rotation.z = dir * slopeAng;
  }
  ctx.roomContent.add(spine);
  disp.push(spineGeo);

  const railSides: Array<-1 | 1> = bothRails ? [-1, 1] : [railSide];
  const hRailGeo =
    axis === 'z'
      ? new THREE.BoxGeometry(0.075, 0.075, stringerLen + 0.12)
      : new THREE.BoxGeometry(stringerLen + 0.12, 0.075, 0.075);
  const postBotGeo = new THREE.BoxGeometry(0.13, 0.98, 0.13);
  const finialGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const balGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.84, 6);
  disp.push(hRailGeo, postBotGeo, finialGeo, balGeo);

  for (const rs of railSides) {
    const railCross = crossCenter + rs * (width * 0.5);
    const hr = new THREE.Mesh(hRailGeo, railMetal);
    const bot = new THREE.Mesh(postBotGeo, m.trim);
    const cap = new THREE.Mesh(finialGeo, m.style === 'tian_shan' ? m.brass : railMetal);
    if (axis === 'z') {
      hr.position.set(railCross, mezY * 0.5 + 0.88, midAlong);
      hr.rotation.x = -dir * slopeAng;
      bot.position.set(railCross, 0.49, start);
      cap.position.set(railCross, 1.02, start);
    } else {
      hr.position.set(midAlong, mezY * 0.5 + 0.88, railCross);
      hr.rotation.z = dir * slopeAng;
      bot.position.set(start, 0.49, railCross);
      cap.position.set(start, 1.02, railCross);
    }
    ctx.roomContent.add(hr, bot, cap);

    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      const along = THREE.MathUtils.lerp(start, end, t);
      const y = THREE.MathUtils.lerp(0, mezY, t);
      const bal = new THREE.Mesh(balGeo, railMetal);
      if (axis === 'z') bal.position.set(railCross, y + 0.46, along);
      else bal.position.set(along, y + 0.46, railCross);
      ctx.roomContent.add(bal);
    }

    // Side guard obstacle positioned slightly outside the handrail so full stair treads remain wide open
    const guardCross = railCross + rs * 0.26;
    const guardSteps = Math.max(3, Math.ceil(runLen / 0.7));
    for (let i = 1; i < guardSteps; i++) {
      const t = i / guardSteps;
      const along = THREE.MathUtils.lerp(start, end, t);
      if (axis === 'z') {
        ctx.obstacles.push({ x: guardCross, z: along, radius: 0.14, maxY: mezY * 0.72 });
      } else {
        ctx.obstacles.push({ x: along, z: guardCross, radius: 0.14, maxY: mezY * 0.72 });
      }
    }
  }

  // Register walkable physics zone
  if (axis === 'z') {
    ctx.activeStairs.push({
      axis: 'z',
      minX: crossCenter - width * 0.5,
      maxX: crossCenter + width * 0.5,
      zStart: start,
      zEnd: end,
      yStart: 0,
      yEnd: mezY,
    });
    // Reserve full stair footprint + generous bottom & top landing clearances
    const zMin = Math.min(start, end);
    const zMax = Math.max(start, end);
    addFloorRect(tracker, crossCenter - width * 0.5 - 0.55, crossCenter + width * 0.5 + 0.55, zMin - 0.6, zMax + 0.6, 0);
    addFloorRect(tracker, crossCenter - width * 0.5 - 0.45, crossCenter + width * 0.5 + 0.45, Math.min(start, end) - 0.85, Math.max(start, end) + 0.85, mezY);
    registerNearWallBlocks(ctx, tracker, crossCenter, (zMin + zMax) * 0.5, width + 0.3, runLen + 0.6, 0, 0, mezY + 1.2, 0.85);
  } else {
    const xMin = Math.min(start, end);
    const xMax = Math.max(start, end);
    ctx.activeStairs.push({
      axis: 'x',
      minX: xMin,
      maxX: xMax,
      zStart: crossCenter - width * 0.5,
      zEnd: crossCenter + width * 0.5,
      xStart: start,
      xEnd: end,
      minZ: crossCenter - width * 0.5,
      maxZ: crossCenter + width * 0.5,
      yStart: 0,
      yEnd: mezY,
    });
    addFloorRect(tracker, xMin - 0.6, xMax + 0.6, crossCenter - width * 0.5 - 0.55, crossCenter + width * 0.5 + 0.55, 0);
    addFloorRect(tracker, xMin - 0.85, xMax + 0.85, crossCenter - width * 0.5 - 0.45, crossCenter + width * 0.5 + 0.45, mezY);
    registerNearWallBlocks(ctx, tracker, (xMin + xMax) * 0.5, crossCenter, runLen + 0.6, width + 0.3, 0, 0, mezY + 1.2, 0.85);
  }
}

// =========================================================================
// ORDERLY MUSEUM-GRADE TROPHY PLACEMENT (GROUND + MEZZANINE + WALLS)
// =========================================================================

function getCarpetLiftInfo(tracker: PlacementTracker, x: number, z: number, floorY: number): { y: number; riserH: number } {
  let maxTopY = -1;
  for (const rug of tracker.rugs) {
    if (Math.abs(rug.floorY - floorY) > 0.25) continue;
    if (Math.abs(x - rug.x) < rug.halfW + 0.56 && Math.abs(z - rug.z) < rug.halfD + 0.56) {
      if (rug.topY > maxTopY) maxTopY = rug.topY;
    }
  }
  if (maxTopY >= 0) {
    const lift = Number((maxTopY - floorY + 0.048).toFixed(3));
    return { y: Number((floorY + lift).toFixed(3)), riserH: lift };
  }
  return { y: floorY, riserH: 0 };
}

function makeOrderlyWallPlaqueSlots(
  hw: number,
  hd: number,
  wallH: number,
  count: number,
  tracker: PlacementTracker,
  mezDecks: MezDeckRect[],
  skipBackCenterWidth = 1.9,
  baseY = 2.05
): MountSlot[] {
  const slots: MountSlot[] = [];
  const placedMeta: Array<{ wall: WallSide; u: number; y: number }> = [];

  const isWallSpotClear = (wall: WallSide, u: number, y: number): boolean => {
    const limitU = wall === 'north' || wall === 'south' ? hw - 0.8 : hd - 0.85;
    if (Math.abs(u) > limitU) return false;
    if (y < 1.15 || y > wallH - 0.42) return false;

    const pHalfU = 0.44;
    const pHalfY = 0.46;
    for (const blk of tracker.wallBlocks) {
      if (blk.wall !== wall) continue;
      if (u + pHalfU > blk.minU && u - pHalfU < blk.maxU && y + pHalfY > blk.minY && y - pHalfY < blk.maxY) {
        return false;
      }
    }
    for (const p of placedMeta) {
      if (p.wall === wall && Math.abs(p.u - u) < 1.05 && Math.abs(p.y - y) < 0.92) {
        return false;
      }
    }
    return true;
  };

  const toSlot = (wall: WallSide, u: number, y: number): MountSlot => {
    if (wall === 'north') return { x: u, y, z: -hd + 0.16, rotY: 0 };
    if (wall === 'south') return { x: u, y, z: hd - 0.16, rotY: Math.PI };
    if (wall === 'west') return { x: -hw + 0.16, y, z: u, rotY: Math.PI / 2 };
    return { x: hw - 0.16, y, z: u, rotY: -Math.PI / 2 };
  };

  const tryAddSlot = (wall: WallSide, u: number, y: number): boolean => {
    if (slots.length >= count || !isWallSpotClear(wall, u, y)) return false;
    slots.push(toSlot(wall, u, y));
    placedMeta.push({ wall, u, y });
    return true;
  };

  const tryAddPair = (wA: WallSide, uA: number, yA: number, wB: WallSide, uB: number, yB: number) => {
    if (slots.length + 2 <= count && isWallSpotClear(wA, uA, yA) && isWallSpotClear(wB, uB, yB)) {
      tryAddSlot(wA, uA, yA);
      tryAddSlot(wB, uB, yB);
    }
  };

  if (count === 1) {
    for (const [w, u, y] of [
      ['north', -1.8, baseY],
      ['north', 1.8, baseY],
      ['east', -0.9, baseY],
      ['west', -0.9, baseY],
    ] as Array<[WallSide, number, number]>) {
      if (tryAddSlot(w, u, y)) return slots;
    }
  }

  // Orderly mezzanine upper gallery wall rows (if house has mezzanines!)
  const mezY = mezDecks.length > 0 ? mezDecks[0].floorY : 0;
  const mezEyeY = mezY > 0 ? Math.min(wallH - 0.6, mezY + 1.65) : 0;
  const hasNorthMez = mezDecks.some((d) => d.minZ <= -hd + 0.8 && d.maxX - d.minX > hw * 0.6);
  const hasWestMez = mezDecks.some((d) => d.minX <= -hw + 0.8 && d.maxZ - d.minZ > 4.0);
  const hasEastMez = mezDecks.some((d) => d.maxX >= hw - 0.8 && d.maxZ - d.minZ > 4.0);

  // Pass 1: Crisp symmetrical eye-level ground gallery pairs
  const backXs: number[] = [];
  for (let x = Math.max(skipBackCenterWidth, 1.5); x <= hw - 0.95; x += 1.28) {
    backXs.push(Number(x.toFixed(2)));
  }
  const sideZs: number[] = [];
  for (let z = -hd + 1.15; z <= hd - 1.25; z += 1.25) {
    sideZs.push(Number(z.toFixed(2)));
  }
  for (const x of backXs) tryAddPair('north', -x, baseY, 'north', x, baseY);
  for (const z of sideZs) tryAddPair('west', z, baseY, 'east', z, baseY);
  for (let x = 2.15; x <= hw - 0.95; x += 1.28) tryAddPair('south', -x, baseY, 'south', x, baseY);

  // Pass 2: Crisp symmetrical upper MEZZANINE gallery rows!
  if (mezY > 0 && slots.length < count) {
    if (hasNorthMez) {
      for (const x of backXs) tryAddPair('north', -x, mezEyeY, 'north', x, mezEyeY);
    }
    if (hasWestMez && hasEastMez) {
      for (const z of sideZs) tryAddPair('west', z, mezEyeY, 'east', z, mezEyeY);
    } else if (hasWestMez) {
      for (const z of sideZs) tryAddSlot('west', z, mezEyeY);
    } else if (hasEastMez) {
      for (const z of sideZs) tryAddSlot('east', z, mezEyeY);
    }
  }

  // Pass 3: Fine-step orderly sweep across all 4 walls (ground + mezzanine rail heights)
  if (slots.length < count) {
    const yOptions = mezY > 0
      ? [mezEyeY, baseY, Math.min(wallH - 0.52, baseY + 1.05), Math.max(1.38, baseY - 0.45)]
      : [baseY, Math.min(wallH - 0.52, baseY + 1.05), Math.max(1.35, baseY - 0.4)];
    for (const y of yOptions) {
      for (let x = -hw + 0.85; x <= hw - 0.85; x += 0.56) {
        if (slots.length >= count) break;
        tryAddSlot('north', Number(x.toFixed(2)), Number(y.toFixed(2)));
      }
      for (let z = -hd + 0.9; z <= hd - 0.9; z += 0.56) {
        if (slots.length >= count) break;
        tryAddSlot('west', Number(z.toFixed(2)), Number(y.toFixed(2)));
        if (slots.length >= count) break;
        tryAddSlot('east', Number(z.toFixed(2)), Number(y.toFixed(2)));
      }
      for (let x = -hw + 0.85; x <= hw - 0.85; x += 0.56) {
        if (slots.length >= count) break;
        tryAddSlot('south', Number(x.toFixed(2)), Number(y.toFixed(2)));
      }
    }
  }

  return slots.slice(0, count);
}

function makeOrderlyPedestalSlots(
  hw: number,
  hd: number,
  count: number,
  obstacles: Array<{ x: number; z: number; radius: number; minY?: number; maxY?: number }>,
  tracker: PlacementTracker,
  mezDecks: MezDeckRect[],
  doorPos: THREE.Vector3,
  eastSunroomZ?: number
): MountSlot[] {
  const placed: MountSlot[] = [];
  if (count <= 0) return placed;

  const pedR = 0.62;

  const isSpotClear = (x: number, z: number, floorY: number): boolean => {
    if (floorY === 0) {
      if (Math.abs(x) > hw - 0.95 || Math.abs(z) > hd - 1.05) return false;
      if (Math.hypot(x - doorPos.x, z - doorPos.z) < 2.2) return false;
      if (hw >= 4.5 && Math.abs(x) < 1.3 && z > 0.2) return false;
      if (eastSunroomZ !== undefined && x > hw - 3.0 && Math.abs(z - eastSunroomZ) < 1.9) return false;
    } else {
      // Must rest cleanly inside a mezzanine deck slab with walkway room from balcony rails
      const onDeck = mezDecks.some(
        (d) =>
          Math.abs(d.floorY - floorY) < 0.05 &&
          x >= d.minX + 0.72 &&
          x <= d.maxX - 0.72 &&
          z >= d.minZ + 0.72 &&
          z <= d.maxZ - 0.72
      );
      if (!onDeck) return false;
    }

    for (const blk of tracker.floorBlocks) {
      if (Math.abs(blk.levelY - floorY) > 0.3) continue;
      if (x + pedR > blk.minX && x - pedR < blk.maxX && z + pedR > blk.minZ && z - pedR < blk.maxZ) {
        return false;
      }
    }
    for (const o of obstacles) {
      if (o.minY !== undefined && floorY < o.minY - 0.2) continue;
      if (o.maxY !== undefined && floorY > o.maxY + 0.2) continue;
      if (Math.hypot(x - o.x, z - o.z) < o.radius + 0.72) return false;
    }
    for (const p of placed) {
      if (Math.abs(p.y - floorY) < 0.8 && Math.hypot(x - p.x, z - p.z) < 1.56) return false;
    }
    return true;
  };

  const pushPedestal = (x: number, z: number, rotY: number, floorY: number) => {
    const lift = getCarpetLiftInfo(tracker, x, z, floorY);
    placed.push({ x, y: lift.y, z, rotY, riserH: lift.riserH });
  };

  // Pass 1: Reserve up to ~40% of pedestals for UPPER MEZZANINE showcase bays (when count >= 2 & mezzanines exist!)
  const mezY = mezDecks.length > 0 ? mezDecks[0].floorY : 0;
  const targetMezCount = mezY > 0 && count >= 2 ? Math.min(Math.floor(count * 0.45), Math.max(1, count - 1)) : 0;
  if (targetMezCount > 0) {
    const mezCandidates: Array<{ x: number; z: number; rotY: number }> = [];
    for (const d of mezDecks) {
      const w = d.maxX - d.minX;
      const len = d.maxZ - d.minZ;
      if (w >= len && d.minZ < 0) {
        // Horizontal North bridge/loft — orderly row facing South into atrium!
        const z = Number(((d.minZ + d.maxZ) * 0.5).toFixed(2));
        for (let ax = 1.65; ax <= Math.min(Math.abs(d.minX), Math.abs(d.maxX)) - 0.9; ax += 1.75) {
          mezCandidates.push({ x: -ax, z, rotY: 0.14 });
          mezCandidates.push({ x: ax, z, rotY: -0.14 });
        }
      } else {
        // Side balcony wing — orderly row facing inward across atrium!
        const x = Number(((d.minX + d.maxX) * 0.5).toFixed(2));
        const rotY = x < 0 ? Math.PI * 0.46 : -Math.PI * 0.46;
        for (let z = d.minZ + 1.1; z <= d.maxZ - 1.1; z += 1.85) {
          mezCandidates.push({ x, z: Number(z.toFixed(2)), rotY });
        }
      }
    }
    for (const c of mezCandidates) {
      if (placed.length >= targetMezCount) break;
      if (isSpotClear(c.x, c.z, mezY)) pushPedestal(c.x, c.z, c.rotY, mezY);
    }
  }

  // Pass 2: Ground-floor strictly symmetrical parallel colonnade pairs flanking central promenade
  const laneXs: number[] = [];
  for (let x = hw - 1.75; x >= 1.75; x -= 1.85) {
    laneXs.push(Number(x.toFixed(2)));
  }
  const rowZs: number[] = [];
  for (let z = hd - 2.35; z >= -hd + 1.85; z -= 1.85) {
    rowZs.push(Number(z.toFixed(2)));
  }
  for (const ax of laneXs) {
    for (const z of rowZs) {
      if (placed.length + 2 > count) break;
      if (isSpotClear(-ax, z, 0) && isSpotClear(ax, z, 0)) {
        pushPedestal(-ax, z, Math.PI * 0.42, 0);
        pushPedestal(ax, z, -Math.PI * 0.42, 0);
      }
    }
  }
  if (placed.length < count) {
    for (const z of rowZs) {
      for (const ax of laneXs) {
        if (placed.length >= count) break;
        if (isSpotClear(-ax, z, 0)) pushPedestal(-ax, z, Math.PI * 0.42, 0);
        if (placed.length >= count) break;
        if (isSpotClear(ax, z, 0)) pushPedestal(ax, z, -Math.PI * 0.42, 0);
      }
    }
  }

  // Pass 3: Fine-step orderly grid sweep across ground floor, then mezzanine decks
  const tryDenseSweep = (floorY: number) => {
    if (placed.length >= count) return;
    const cands: Array<{ x: number; z: number; score: number }> = [];
    for (let x = -hw + 1.05; x <= hw - 1.05; x += 0.36) {
      for (let z = -hd + 1.1; z <= hd - 1.1; z += 0.36) {
        const rx = Number(x.toFixed(2));
        const rz = Number(z.toFixed(2));
        if (!isSpotClear(rx, rz, floorY)) continue;
        cands.push({ x: rx, z: rz, score: Math.abs(rx) * 1.4 - Math.abs(rz) * 0.2 });
      }
    }
    cands.sort((a, b) => b.score - a.score);
    for (const c of cands) {
      if (placed.length >= count) break;
      if (isSpotClear(c.x, c.z, floorY)) {
        const rotY = c.x < -0.3 ? Math.PI * 0.42 : c.x > 0.3 ? -Math.PI * 0.42 : 0;
        pushPedestal(c.x, c.z, rotY, floorY);
      }
    }
  };
  tryDenseSweep(0);
  if (mezY > 0) tryDenseSweep(mezY);

  return placed.slice(0, count);
}

// =========================================================================
// ARCHITECTURAL SHELL BUILDER
// =========================================================================

function buildRoomShell(
  ctx: InteriorLayoutContext,
  tracker: PlacementTracker,
  m: InteriorMats,
  opts: {
    nordicPeakWindow?: boolean;
    hasRoseWindow?: boolean;
    hasMountainWindow?: boolean;
    hasChevronTransom?: boolean;
    eastSunroomZ?: number;
  }
) {
  const { hw, hd, wallH, peakH, width, depth, roomContent, levelDisposables: disp } = ctx;
  const isTh = ctx.reserveId === 'thunderhead_peaks';
  const isLv1Timber = ctx.reserveId === 'timberline' && ctx.level === 1;
  const isTian = ctx.reserveId === 'tian_shan';

  const dW = ctx.level >= 4 ? 2.0 : 1.5;
  const dH = ctx.level >= 4 ? 2.75 : 2.35;

  addBox(roomContent, width, wallH, 0.24, 0, 0, -hd, m.wall, disp);
  addBox(roomContent, 0.24, wallH, depth, -hw, 0, 0, m.wall, disp);

  if (opts.eastSunroomZ !== undefined) {
    addWallWithOpening(ctx, tracker, m, 'x', hw, -hd, hd, opts.eastSunroomZ, 2.75, Math.min(wallH - 0.5, 2.95), wallH, true);
    addWallBlock(tracker, 'east', opts.eastSunroomZ, 3.35, 0, wallH);
  } else {
    addBox(roomContent, 0.24, wallH, depth, hw, 0, 0, m.wall, disp);
  }

  addWallWithOpening(ctx, tracker, m, 'z', hd, -hw, hw, 0, dW, dH, wallH, false);
  addWallBlock(tracker, 'south', 0, dW + 0.6, 0, dH + 0.35);

  const dadoH = isTh ? 1.0 : 0.85;
  addBox(roomContent, width - 0.18, dadoH, 0.06, 0, 0, -hd + 0.14, m.accentWall, disp);
  addBox(roomContent, width - 0.18, 0.07, 0.09, 0, dadoH, -hd + 0.14, m.trim, disp);
  addBox(roomContent, width - 0.18, 0.14, 0.09, 0, wallH - 0.14, -hd + 0.14, m.trim, disp);

  addBox(roomContent, 0.06, dadoH, depth - 0.18, -hw + 0.14, 0, 0, m.accentWall, disp);
  addBox(roomContent, 0.09, 0.07, depth - 0.18, -hw + 0.14, dadoH, 0, m.trim, disp);
  addBox(roomContent, 0.09, 0.14, depth - 0.18, -hw + 0.14, wallH - 0.14, 0, m.trim, disp);

  if (opts.eastSunroomZ === undefined) {
    addBox(roomContent, 0.06, dadoH, depth - 0.18, hw - 0.14, 0, 0, m.accentWall, disp);
    addBox(roomContent, 0.09, 0.07, depth - 0.18, hw - 0.14, dadoH, 0, m.trim, disp);
    addBox(roomContent, 0.09, 0.14, depth - 0.18, hw - 0.14, wallH - 0.14, 0, m.trim, disp);
  }

  // Gallery brass picture rails (lower + upper mezzanine level when tall walls!)
  const railY = ctx.level === 1 ? 1.25 : 1.72;
  addBox(roomContent, width - 0.5, 0.032, 0.04, 0, railY, -hd + 0.15, m.brass, disp);
  addBox(roomContent, 0.04, 0.032, depth - 0.6, -hw + 0.15, railY, 0, m.brass, disp);
  if (opts.eastSunroomZ === undefined) {
    addBox(roomContent, 0.04, 0.032, depth - 0.6, hw - 0.15, railY, 0, m.brass, disp);
  }
  if (ctx.level >= 2) {
    const upRailY = wallH - 1.25;
    addBox(roomContent, width - 0.5, 0.03, 0.04, 0, upRailY, -hd + 0.15, m.brass, disp);
  }

  // Vertical corner pilasters
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(roomContent, 0.24, wallH, 0.24, sx * (hw - 0.12), 0, sz * (hd - 0.12), m.trim, disp);
    }
  }

  // Floor + grand reserve centerpiece rug + aisle runner for large halls
  addBox(roomContent, width + 0.4, 0.06, depth + 0.4, 0, -0.05, 0, m.floor, disp);
  addFlatRug(
    ctx,
    tracker,
    m.rug,
    0,
    ctx.level >= 4 ? -hd * 0.25 : 0.1,
    Math.min(width * 0.44, 7.2),
    Math.min(depth * 0.36, 4.8)
  );
  if (ctx.level >= 3) {
    addFlatRug(ctx, tracker, m.runnerRug, 0, hd * 0.42, Math.min(3.1, width * 0.24), Math.min(4.8, depth * 0.32), Math.PI / 2);
  }

  // Ceiling rafters & gables
  const roofW = Math.hypot(hw, peakH - wallH) + 0.3;
  const slope = Math.atan2(peakH - wallH, hw);
  for (const sx of [-1, 1]) {
    const panelGeo = new THREE.BoxGeometry(roofW, isLv1Timber ? 0.08 : 0.14, depth + 0.35);
    const panel = new THREE.Mesh(panelGeo, m.ceiling);
    panel.position.set(sx * hw * 0.5, (wallH + peakH) * 0.5, 0);
    panel.rotation.z = -sx * slope;
    roomContent.add(panel);
    disp.push(panelGeo);
  }
  const trussCount = ctx.level >= 5 ? 6 : ctx.level >= 3 ? 5 : 4;
  for (let i = 0; i < trussCount; i++) {
    const z = THREE.MathUtils.lerp(-hd + 0.7, hd - 0.7, i / Math.max(1, trussCount - 1));
    ctx.addBeam(new THREE.Vector3(-hw, wallH, z), new THREE.Vector3(hw, wallH, z), 0.1, m.trim);
    ctx.addBeam(new THREE.Vector3(-hw, wallH, z), new THREE.Vector3(0, peakH - 0.12, z), 0.095, m.trim);
    ctx.addBeam(new THREE.Vector3(hw, wallH, z), new THREE.Vector3(0, peakH - 0.12, z), 0.095, m.trim);
  }
  ctx.addBeam(new THREE.Vector3(0, peakH - 0.12, -hd), new THREE.Vector3(0, peakH - 0.12, hd), 0.12, m.trim);

  // Recessed front door + brass handle + welcoming sconces
  addBox(roomContent, 0.14, dH + 0.08, 0.28, -dW * 0.5 - 0.04, 0, hd, m.trim, disp);
  addBox(roomContent, 0.14, dH + 0.08, 0.28, dW * 0.5 + 0.04, 0, hd, m.trim, disp);
  addBox(roomContent, dW + 0.22, 0.14, 0.28, 0, dH, hd, m.trim, disp);
  addBox(roomContent, dW - 0.06, dH - 0.02, 0.1, 0, 0, hd + 0.02, m.tableTop, disp);
  const knobGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const knob = new THREE.Mesh(knobGeo, m.brass);
  knob.position.set(dW * 0.32, dH * 0.45, hd - 0.08);
  roomContent.add(knob);
  disp.push(knobGeo);
  for (const sx of [-1, 1]) {
    addSconce(ctx, tracker, m, sx * (dW * 0.5 + 0.45), 1.9, hd - 0.14, Math.PI);
  }

  // Side Panoramic Windows
  const winCount = ctx.level >= 5 ? 3 : ctx.level >= 3 ? 2 : 1;
  const winW = ctx.level >= 5 ? 2.5 : ctx.level >= 3 ? 1.95 : 1.4;
  const winH = ctx.level >= 5 ? 2.15 : ctx.level >= 3 ? 1.7 : 1.28;
  for (let i = 0; i < winCount; i++) {
    const z = winCount === 1 ? -0.15 : THREE.MathUtils.lerp(-hd * 0.46, hd * 0.4, i / (winCount - 1));
    for (const sx of [-1, 1]) {
      if (sx > 0 && opts.eastSunroomZ !== undefined && Math.abs(z - opts.eastSunroomZ) < winW * 0.5 + 1.8) {
        continue;
      }
      const { group: wGrp, glassMesh } = makeWindowAssembly(winW, winH, m.trim, ctx.windowDayMat, m.drape, m.style, disp);
      const winY = 1.65;
      wGrp.position.set(sx * (hw - 0.15), winY, z);
      wGrp.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      roomContent.add(wGrp);
      ctx.windowMeshes.push(glassMesh);
      addWallBlock(tracker, sx > 0 ? 'east' : 'west', z, winW + 0.85, winY - winH * 0.5 - 0.3, winY + winH * 0.5 + 0.3);
    }
  }

  // Decorated Gable / Stained-Glass Accent Windows (elevated above mezzanine eye-line!)
  if (opts.hasRoseWindow) {
    const roseR = ctx.level >= 7 ? 1.35 : 1.08;
    const roseY = Math.min(peakH - 1.5, wallH + 0.25);
    const rose = buildRoseWindow(roseR, m.steel, m.roseGlass, disp);
    rose.position.set(0, roseY, -hd + 0.19);
    roomContent.add(rose);
    addWallBlock(tracker, 'north', 0, roseR * 2 + 0.45, roseY - roseR - 0.25, roseY + roseR + 0.25);
  } else if (opts.hasMountainWindow) {
    const mWinW = Math.min(4.2, width * 0.34);
    const mWinY = wallH - 0.65;
    const mWin = buildArchWindow(mWinW, 1.45, m.steel, m.mountainGlass, disp, { cols: 3, rows: 1, sill: false });
    mWin.position.set(0, mWinY, -hd + 0.19);
    roomContent.add(mWin);
    addWallBlock(tracker, 'north', 0, mWinW + 0.45, mWinY - 0.9, mWinY + 0.9);
  }
  if (opts.hasChevronTransom) {
    const cWinW = Math.min(5.2, width * 0.6);
    const cWinY = wallH - 0.52;
    const cWin = buildArchWindow(cWinW, 0.72, m.steel, m.chevronGlass, disp, { cols: 4, rows: 1, sill: false });
    cWin.position.set(0, cWinY, hd - 0.19);
    cWin.rotation.y = Math.PI;
    roomContent.add(cWin);
    addWallBlock(tracker, 'south', 0, cWinW + 0.45, cWinY - 0.55, cWinY + 0.55);
  }
  if (isTian && ctx.level >= 2) {
    const dWin = buildArchWindow(2.5, 1.35, m.trim, m.diamondGlass, disp, { cols: 3, rows: 2 });
    dWin.position.set(0, wallH - 0.78, -hd + 0.19);
    roomContent.add(dWin);
    addWallBlock(tracker, 'north', 0, 2.95, wallH - 1.65, wallH + 0.1);
  }
  if (opts.nordicPeakWindow) {
    const tri = buildArchWindow(3.2, 1.85, m.steel, ctx.windowDayMat, disp, { cols: 4, rows: 2 });
    tri.position.set(0, wallH + 0.35, -hd + 0.19);
    roomContent.add(tri);
    addWallBlock(tracker, 'north', 0, 3.6, wallH - 0.7, wallH + 1.4);
    tri.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (mesh.isMesh && mesh.material === ctx.windowDayMat) ctx.windowMeshes.push(mesh);
    });
  }
}

// =========================================================================
// MAIN ENTRYPOINT — 19 DISTINCT, SPACIOUS, MEZZANINE-EQUIPPED INTERIORS
// =========================================================================

export function buildRebuiltReserveInterior(ctx: InteriorLayoutContext): InteriorLayoutResult {
  const { reserveId, level, hw, hd, wallH, peakH, levelDisposables: disp } = ctx;
  const m = makeMats(ctx);
  const tracker: PlacementTracker = { rugs: [], floorBlocks: [], wallBlocks: [] };
  const mezDecks: MezDeckRect[] = [];

  const isYukon = reserveId === 'glacier_basin';
  const isTian = reserveId === 'tian_shan';
  const isTh = reserveId === 'thunderhead_peaks';
  const isTimber = !isYukon && !isTian && !isTh;

  const hasSunroom = level === 4 || (isTh && level >= 7);
  const eastSunroomZ = hasSunroom ? (isTh ? 2.15 : 2.35) : undefined;

  // Tracked interactive furniture helpers
  const addBedTracked = (bx: number, bz: number, rotY: number, tier: number) => {
    ctx.addBed(bx, bz, rotY, tier);
    const sc = tier === 1 ? 0.86 : tier === 2 ? 1.0 : tier === 3 ? 1.15 : 1.28;
    const bw = tier === 1 ? 1.24 : 1.92 * sc;
    const bd = tier === 1 ? 2.12 : 2.32 * sc;
    addFloorBlock(tracker, bx, bz, bw, bd, rotY);
    if (tier >= 4) registerNearWallBlocks(ctx, tracker, bx, bz, bw, bd, rotY, 0, 2.25);
  };
  const addChestTracked = (cx: number, cz: number, rotY: number, tier: number) => {
    ctx.addChest(cx, cz, rotY, tier);
    const sc = tier === 1 ? 0.84 : tier === 2 ? 1.02 : tier === 3 ? 1.15 : 1.28;
    addFloorBlock(tracker, cx, cz, 1.44 * sc, 0.86 * sc, rotY);
  };
  const addDeskTracked = (dx: number, dz: number, rotY: number) => {
    ctx.addDesk(dx, dz, rotY);
    addFloorBlock(tracker, dx, dz, 1.66, 0.98, rotY);
  };
  const addBenchTracked = (bx: number, bz: number, rotY: number) => {
    ctx.addReloadingBench(bx, bz, rotY);
    addFloorBlock(tracker, bx, bz, 1.62, 0.78, rotY);
  };
  const addTrackerTracked = (tx: number, tz: number, rotY: number) => {
    ctx.addWildlifeTrackerTable(tx, tz, rotY);
    addFloorBlock(tracker, tx, tz, 1.72, 1.24, rotY);
  };
  const addLedgerTracked = (lx: number, lz: number, rotY: number) => {
    ctx.addEstateLedgerStand(lx, lz, rotY);
    addFloorBlock(tracker, lx, lz, 0.96, 0.74, rotY);
  };
  const addDiningTracked = (tx: number, tz: number, isBanquet: boolean) => {
    ctx.addDiningGroup(tx, tz, isBanquet);
    addFloorBlock(tracker, tx, tz, isBanquet ? 2.55 : 2.3, isBanquet ? 2.2 : 1.7);
  };
  const addGunRackTracked = (rx: number, rz: number, rotY: number, gunCount = 2) => {
    ctx.addGunRack(rx, rz, rotY, gunCount);
    const w = gunCount >= 3 ? 1.32 : 1.04;
    addFloorBlock(tracker, rx, rz, w, 0.44, rotY);
    registerNearWallBlocks(ctx, tracker, rx, rz, w, 0.44, rotY, 0, 1.62);
  };
  const addStoveTracked = (sx: number, sz: number) => {
    ctx.addPotbellyStove(sx, sz);
    addFloorBlock(tracker, sx, sz, 1.46, 1.46);
    registerNearWallBlocks(ctx, tracker, sx, sz, 0.65, 0.65, 0, 0, wallH);
  };
  const addFireplaceTracked = (fx: number, fz: number, rotY: number, scaleW = 1, chimneyH = wallH, tier = level) => {
    ctx.addFireplace(fx, fz, rotY, scaleW, chimneyH, tier);
    addFloorBlock(tracker, fx, fz, 2.38 * scaleW, 1.48, rotY);
    registerNearWallBlocks(ctx, tracker, fx, fz, 2.38 * scaleW, 1.48, rotY, 0, wallH);
  };
  const addBraaiTracked = (bx: number, bz: number) => {
    ctx.addSafariBraaiBrazier(bx, bz);
    addFloorBlock(tracker, bx, bz, 1.62, 1.62);
  };

  // Helper to furnish a mezzanine reading overlook with rug, armchair, brass side table + candle, & floor lamp
  const furnishMezCorner = (x: number, z: number, mezY: number, faceRotY: number, side: 'left' | 'right') => {
    addFlatRug(ctx, tracker, m.runnerRug, x, z, 2.35, 1.55, side === 'left' ? 0 : Math.PI, mezY);
    placeDecor(ctx, tracker, makeArmchair(m.style, m.trim, m.cushion, m.pillowAlt, disp), x, mezY, z, faceRotY, 0.42, {
      w: 0.84,
      d: 0.84,
      maxY: 1.0,
      levelY: mezY,
    });
    const dx = side === 'left' ? 0.64 : -0.64;
    placeDecor(
      ctx,
      tracker,
      makeFloorLamp(m.style === 'tian_shan' ? m.brass : m.steel, m.lampShade, m.lampGlow, disp),
      x + dx,
      mezY,
      z - 0.36,
      0,
      0.2,
      { w: 0.44, d: 0.44, maxY: 1.72, levelY: mezY }
    );
    // Petite round brass-and-wood side table with warm ceramic cup / glowing mini-lantern
    const tbl = new THREE.Group();
    const legGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.52, 8);
    const baseGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.04, 12);
    const topGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.04, 14);
    const rimGeo = new THREE.TorusGeometry(0.24, 0.015, 6, 16);
    rimGeo.rotateX(Math.PI / 2);
    const cupGeo = new THREE.CylinderGeometry(0.036, 0.03, 0.075, 8);
    const candleGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.09, 8);
    const flameGeo = new THREE.SphereGeometry(0.025, 6, 6);
    const leg = new THREE.Mesh(legGeo, m.style === 'yukon' ? m.steel : m.brass);
    leg.position.y = 0.26;
    const base = new THREE.Mesh(baseGeo, m.trim);
    base.position.y = 0.02;
    const top = new THREE.Mesh(topGeo, m.tableTop);
    top.position.y = 0.52;
    const rim = new THREE.Mesh(rimGeo, m.brass);
    rim.position.y = 0.53;
    const cup = new THREE.Mesh(cupGeo, m.ceramic);
    cup.position.set(-0.07, 0.575, 0.05);
    const candle = new THREE.Mesh(candleGeo, m.ceramic);
    candle.position.set(0.08, 0.585, -0.04);
    const flame = new THREE.Mesh(flameGeo, m.lampGlow);
    flame.position.set(0.08, 0.65, -0.04);
    tbl.add(leg, base, top, rim, cup, candle, flame);
    disp.push(legGeo, baseGeo, topGeo, rimGeo, cupGeo, candleGeo, flameGeo);
    placeDecor(ctx, tracker, tbl, x + dx * 0.85, mezY, z + 0.42, 0, 0.2, {
      w: 0.48,
      d: 0.48,
      maxY: 0.72,
      levelY: mezY,
    });
  };

  // 1. Build architectural shell
  buildRoomShell(ctx, tracker, m, {
    nordicPeakWindow: isYukon && level >= 2,
    hasRoseWindow: isTh && (level === 4 || level === 6 || level === 7),
    hasMountainWindow: isTh && (level === 2 || level === 3 || level === 5),
    hasChevronTransom: isTh && level >= 2,
    eastSunroomZ,
  });

  // 2. Attached Walkable Octagonal Glass Sunroom / Lake Observatory
  if (hasSunroom && eastSunroomZ !== undefined) {
    const srRadius = isTh ? 3.1 : 2.55;
    addInteriorSunroomBay(
      ctx,
      m,
      hw + srRadius * 0.72,
      eastSunroomZ,
      srRadius,
      wallH * 0.84,
      isTh && level >= 7
    );
    if (!(isYukon && level === 4)) {
      addPlant(ctx, tracker, m, hw - 0.65, eastSunroomZ - 1.85, 1.05);
    }
    addPlant(ctx, tracker, m, hw - 0.65, eastSunroomZ + 1.85, 1.05);
    addSconce(ctx, tracker, m, hw - 0.14, 2.25, eastSunroomZ - 1.72, -Math.PI / 2);
    addSconce(ctx, tracker, m, hw - 0.14, 2.25, eastSunroomZ + 1.72, -Math.PI / 2);
  }

  // 3. Chandeliers
  if (level >= 2) {
    const chY = Math.min(peakH - 1.4, wallH + 0.55);
    if (isTian) {
      ctx.addSafariChandelier(0, chY, level >= 4 ? -hd * 0.35 : 0, level >= 4 ? 1.25 : 0.98);
      if (level >= 4) ctx.addSafariChandelier(0, chY - 0.15, hd * 0.36, 1.05);
    } else {
      ctx.addChandelier(0, chY, level >= 4 ? -hd * 0.35 : 0, level >= 6 ? 1.5 : level >= 4 ? 1.25 : 0.98, level >= 3);
      if (isTh && level >= 6) {
        ctx.addChandelier(-hw * 0.65, chY - 0.3, 0, 1.05, true);
        ctx.addChandelier(hw * 0.65, chY - 0.3, 0, 1.05, true);
      } else if (level >= 4) {
        ctx.addChandelier(0, chY - 0.15, hd * 0.36, 1.0, true);
      }
    }
  }

  // 4. RESERVE-SPECIFIC ORDERLY FLOORPLANS + DISTINCT WALKABLE MEZZANINES
  let skipBackCenterWidth = 2.0;

  if (level === 1) {
    // ── LV 1: SPACIOUS, DISTINCT STARTER SHELTERS (no mezzanine) ──
    if (isTimber) {
      addStoveTracked(0, -hd + 0.85);
      placeDecor(ctx, tracker, makeFirewoodAndToolsRack(m.bark, m.splitWood, m.steel, m.brass, disp), -1.35, 0, -hd + 0.42, 0, 0.36, { w: 1.22, d: 0.46, maxY: 0.72 });
      addBedTracked(-hw + 1.25, -hd + 2.1, 0, 1);
      addChestTracked(hw - 1.15, -hd + 0.95, 0, 1);
      addDeskTracked(hw - 1.1, 1.2, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, 1.45, Math.PI / 2, 2);
      placeDecor(ctx, tracker, makeFramedPainting(m.style, 0, 1.25, 0.8, m.trim, m.brass, disp), 1.35, 1.55, -hd + 0.15, 0, undefined, { w: 1.4, d: 0.92, wallItem: true });
    } else if (isYukon) {
      addStoveTracked(-hw + 1.25, -hd + 1.15);
      placeDecor(ctx, tracker, makeFirewoodAndToolsRack(m.bark, m.splitWood, m.steel, m.brass, disp), -hw + 0.45, 0, -0.4, Math.PI / 2, 0.36, { w: 1.22, d: 0.46, maxY: 0.72 });
      addBedTracked(hw - 1.3, -hd + 1.9, 0, 1);
      addChestTracked(0, -hd + 0.9, 0, 1);
      addDeskTracked(-hw + 1.15, 1.5, Math.PI / 2);
      addGunRackTracked(hw - 0.36, 1.55, -Math.PI / 2, 2);
      placeDecor(ctx, tracker, makeWallSkiDisplay(m.trim, m.leather, disp), -hw + 0.15, 1.58, 0.1, Math.PI / 2, undefined, { w: 1.75, d: 1.75, wallItem: true });
    } else if (isTian) {
      addBraaiTracked(0, -0.15);
      addTeaOrMapTable(ctx, tracker, m, -hw + 1.65, 1.45, 'tea');
      addBedTracked(hw - 1.35, -hd + 2.05, 0, 1);
      addChestTracked(-hw + 1.2, -hd + 0.95, 0, 1);
      addDeskTracked(hw - 1.15, 1.45, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, -0.85, Math.PI / 2, 2);
      placeDecor(ctx, tracker, makeWovenWallTapestry(m.style, 1.45, 1.05, m.trim, m.brass, disp), 0, 1.62, -hd + 0.15, 0, undefined, { w: 1.62, d: 1.22, wallItem: true });
    } else {
      addStoveTracked(hw - 1.25, -hd + 1.15);
      addBedTracked(-hw + 1.28, -hd + 2.05, 0, 1);
      addChestTracked(0, -hd + 0.95, 0, 1);
      addDeskTracked(-hw + 1.15, 1.55, Math.PI / 2);
      addGunRackTracked(hw - 0.36, 1.45, -Math.PI / 2, 2);
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), hw - 1.2, 0, 2.35, -0.25, 0.45, { w: 1.12, d: 0.78, maxY: 0.78 });
      placeDecor(ctx, tracker, makeFramedPainting(m.style, 1, 1.3, 0.85, m.trim, m.brass, disp), -0.9, 1.6, -hd + 0.15, 0, undefined, { w: 1.45, d: 0.96, wallItem: true });
    }
    placeDecor(ctx, tracker, makeCoatAndGearRack(m.trim, m.leather, m.canvas, m.brass, disp), -1.65, 0, hd - 0.5, Math.PI, 0.34, { w: 0.62, d: 0.62, maxY: 1.92 });
    placeDecor(ctx, tracker, makeFloorLamp(m.style === 'tian_shan' ? m.brass : m.steel, m.lampShade, m.lampGlow, disp), -hw + 0.56, 0, hd - 0.65, 0, 0.24, { w: 0.48, d: 0.48, maxY: 1.72 });
    if (isTimber) {
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), hw - 0.98, 0, -0.25, -0.18, 0.44, { w: 1.05, d: 0.72, maxY: 0.76 });
    } else if (isYukon) {
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), hw - 0.98, 0, 0.25, -0.2, 0.44, { w: 1.05, d: 0.72, maxY: 0.76 });
    }
    addPlant(ctx, tracker, m, 1.65, hd - 0.5, 0.88);
    if (isTian) {
      addPlant(ctx, tracker, m, hw - 0.55, hd - 0.62, 0.82);
    }
    placeDecor(ctx, tracker, makeWovenWallTapestry(m.style, 1.05, 0.95, m.trim, m.brass, disp), hw - 0.15, 1.56, -0.45, -Math.PI / 2, undefined, { w: 1.18, d: 1.1, wallItem: true });
  } else if (level === 2) {
    // ── LV 2: FIRST WALKABLE MEZZANINES — 4 UNIQUE SHAPES (100% open stair headroom!) ──
    const mezY = 2.48;
    if (isTimber) {
      // TIMBERLINE LV 2: WEST HALF-LOFT MEZZANINE + open Z-stair shifted clear of front door!
      buildMezDeck(ctx, m, -hw + 0.18, -0.78, -hd + 0.18, 0.35, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -0.78, 0.35, mezY);
      buildMezRailing(ctx, m, -0.78, -hd + 0.25, -0.78, 0.35, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, 0.35, -2.35, 0.35, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -1.55, width: 1.32, start: hd - 0.95, end: 0.35, mezY, railSide: 1 });
      furnishMezCorner(-hw + 1.5, -hd + 1.65, mezY, Math.PI * 0.45, 'left');
      placeDecor(ctx, tracker, makeStockedBookcase(1.55, 1.75, 0.36, m.trim, m.brass, m.style, disp), -hw + 1.55, mezY, -hd + 0.34, 0, 0.4, { w: 1.6, d: 0.42, maxY: 1.85, levelY: mezY });
      addPlant(ctx, tracker, m, -hw + 0.58, -0.25, 0.78, 'pine', 0.24, mezY);

      addFireplaceTracked(0.75, -hd + 0.52, 0, 0.88, wallH, 2);
      placeDecor(ctx, tracker, makeFirewoodAndToolsRack(m.bark, m.splitWood, m.steel, m.brass, disp), -0.65, 0, -hd + 0.42, 0, 0.38, { w: 1.22, d: 0.46, maxY: 0.72 });
      addBedTracked(hw - 1.45, -hd + 2.2, -Math.PI / 2, 2);
      addChestTracked(-hw + 1.2, -hd + 1.05, 0, 2);
      addBenchTracked(-hw + 1.05, 1.65, Math.PI / 2);
      addDeskTracked(hw - 1.15, 1.95, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, -0.35, Math.PI / 2, 3);
    } else if (isYukon) {
      // YUKON LV 2: NORTH RAISED-GABLE LOFT + WIDE-OPEN L-LANDING X-AXIS STAIR!
      const zEdge = -hd + 2.85;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, -2.35, -0.75, zEdge, zEdge + 1.55, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -2.15, zEdge, mezY);
      buildSupportColumn(ctx, tracker, m, 2.35, zEdge - 0.08, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, zEdge, -2.35, zEdge, mezY);
      buildMezRailing(ctx, m, -0.5, zEdge, hw - 0.25, zEdge, mezY);
      buildMezRailing(ctx, m, -2.35, zEdge, -2.35, zEdge + 1.55, mezY);
      buildMezRailing(ctx, m, -2.35, zEdge + 1.55, -0.75, zEdge + 1.55, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'x', crossCenter: zEdge + 0.8, width: 1.32, start: 3.45, end: -0.75, mezY, railSide: 1 });
      furnishMezCorner(hw - 1.5, -hd + 1.5, mezY, -Math.PI * 0.25, 'right');
      placeDecor(ctx, tracker, makeStockedBookcase(1.55, 1.75, 0.36, m.trim, m.brass, m.style, disp), -hw + 1.55, mezY, -hd + 0.34, 0, 0.4, { w: 1.6, d: 0.42, maxY: 1.85, levelY: mezY });
      addPlant(ctx, tracker, m, -hw + 0.62, zEdge - 0.62, 0.78, 'olive', 0.24, mezY);
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), -3.25, mezY, -hd + 0.92, 0.2, 0.38, { w: 0.95, d: 0.68, maxY: 0.76, levelY: mezY });

      addFireplaceTracked(0, -hd + 0.52, 0, 0.9, wallH, 2);
      addBedTracked(-hw + 1.35, -hd + 1.75, 0, 2);
      addChestTracked(hw - 1.35, -hd + 1.05, 0, 2);
      addBenchTracked(-hw + 1.15, 2.05, Math.PI / 2);
      addDeskTracked(hw - 1.15, 2.15, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, -0.1, Math.PI / 2, 3);
      placeDecor(ctx, tracker, makeWallSkiDisplay(m.trim, m.leather, disp), hw - 0.15, 1.68, -0.2, -Math.PI / 2, undefined, { w: 1.75, d: 1.75, wallItem: true });
    } else if (isTian) {
      // TIAN SHAN LV 2: EAST CARVED-TEAK HALF-LOFT + open Z-stair shifted clear of front door!
      buildMezDeck(ctx, m, 0.78, hw - 0.18, -hd + 0.18, 0.35, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, 0.78, 0.35, mezY);
      buildMezRailing(ctx, m, 0.78, -hd + 0.25, 0.78, 0.35, mezY);
      buildMezRailing(ctx, m, 2.35, 0.35, hw - 0.25, 0.35, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: 1.55, width: 1.32, start: hd - 0.95, end: 0.35, mezY, railSide: -1 });
      furnishMezCorner(hw - 1.5, -hd + 1.65, mezY, -Math.PI * 0.45, 'right');
      placeDecor(ctx, tracker, makeStockedBookcase(1.55, 1.75, 0.36, m.trim, m.brass, m.style, disp), hw - 1.55, mezY, -hd + 0.34, 0, 0.4, { w: 1.6, d: 0.42, maxY: 1.85, levelY: mezY });
      addPlant(ctx, tracker, m, hw - 0.58, -0.25, 0.78, 'palm', 0.24, mezY);

      addBraaiTracked(-1.25, 0.25);
      addBedTracked(-hw + 1.45, -hd + 2.05, 0, 2);
      addChestTracked(hw - 1.35, -hd + 1.05, 0, 2);
      addBenchTracked(-hw + 1.15, 2.05, Math.PI / 2);
      addDeskTracked(hw - 1.15, -0.7, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, -0.45, Math.PI / 2, 3);
      placeDecor(ctx, tracker, makeWovenWallTapestry(m.style, 1.75, 1.2, m.trim, m.brass, disp), -0.9, 2.0, -hd + 0.15, 0, undefined, { w: 1.9, d: 1.35, wallItem: true });
    } else {
      // THUNDERHEAD LV 2: NORTH CANTILEVERED STEEL LOFT + EAST MONO-SPINE FLOATING STAIR!
      const zEdge = -hd + 3.15;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -1.65, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, zEdge, hw - 1.85, zEdge, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: hw - 1.02, width: 1.3, start: hd - 1.45, end: zEdge - 0.02, mezY, railSide: -1 });
      furnishMezCorner(-hw + 1.5, -hd + 1.55, mezY, Math.PI * 0.25, 'left');
      placeDecor(ctx, tracker, makeStockedBookcase(1.6, 1.75, 0.36, m.trim, m.brass, m.style, disp), 0.2, mezY, -hd + 0.34, 0, 0.4, { w: 1.65, d: 0.42, maxY: 1.85, levelY: mezY });
      addPlant(ctx, tracker, m, hw - 0.65, -hd + 0.72, 0.82, 'pine', 0.24, mezY);
      addFlatRug(ctx, tracker, m.runnerRug, 0.6, zEdge - 1.05, 3.2, 1.15, 0, mezY);

      addFireplaceTracked(-0.85, -hd + 0.54, 0, 0.92, wallH, 2);
      addBedTracked(-hw + 1.45, -hd + 2.05, 0, 2);
      addChestTracked(hw - 1.45, -hd + 1.05, 0, 2);
      addBenchTracked(-hw + 1.15, 2.05, Math.PI / 2);
      addDeskTracked(0.85, 2.25, 0);
      addGunRackTracked(-hw + 0.36, -0.35, Math.PI / 2, 3);
    }
    placeDecor(ctx, tracker, makeCoatAndGearRack(m.trim, m.leather, m.canvas, m.brass, disp), isTimber ? -2.55 : -1.75, 0, hd - 0.52, Math.PI, 0.34, { w: 0.62, d: 0.62, maxY: 1.92 });
    addPlant(ctx, tracker, m, isTian ? 2.55 : 1.75, hd - 0.52, 0.95);
    if (!isTimber) {
      addPlant(ctx, tracker, m, -hw + 0.62, hd - 0.68, 0.88);
    }
    if (!isTh) {
      addPlant(ctx, tracker, m, hw - 0.62, hd - 0.68, 0.88);
    }
    placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), isTimber ? -3.35 : -2.95, 0, hd - 0.72, 0.2, 0.44, { w: 1.05, d: 0.72, maxY: 0.76 });
    placeDecor(ctx, tracker, makeFramedPainting(m.style, 0, 1.35, 0.86, m.trim, m.brass, disp), 0, mezY + 1.48, -hd + 0.15, 0, undefined, { w: 1.52, d: 1.02, wallItem: true });
    addSconce(ctx, tracker, m, -1.25, mezY + 1.48, -hd + 0.15, 0);
    addSconce(ctx, tracker, m, 1.25, mezY + 1.48, -hd + 0.15, 0);
    if (!isTh) {
      placeDecor(ctx, tracker, makeFloorLamp(m.style === 'tian_shan' ? m.brass : m.steel, m.lampShade, m.lampGlow, disp), hw - 0.6, 0, 0.65, 0, 0.24, { w: 0.48, d: 0.48, maxY: 1.72 });
    } else {
      placeDecor(ctx, tracker, makeFloorLamp(m.steel, m.lampShade, m.lampGlow, disp), 2.1, 0, 2.25, 0, 0.24, { w: 0.48, d: 0.48, maxY: 1.72 });
    }
    skipBackCenterWidth = 2.2;
  } else if (level === 3) {
    // ── LV 3: GRAND TWO-STORY HALLS — 4 DISTINCT L/BRIDGE MEZZANINES! ──
    const mezY = 2.55;
    if (isTimber) {
      // TIMBERLINE LV 3: Full-Width NORTH GREAT-HALL GALLERY + West Straight Staircase
      const zEdge = -hd + 3.4;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, 0, zEdge, mezY);
      buildSupportColumn(ctx, tracker, m, hw - 3.2, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 1.85, zEdge, hw - 0.25, zEdge, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -hw + 1.02, width: 1.38, start: 1.35, end: zEdge - 0.02, mezY, railSide: 1 });
      furnishMezCorner(hw - 1.65, -hd + 1.65, mezY, -Math.PI * 0.22, 'right');
      placeDecor(ctx, tracker, makeStockedBookcase(1.85, 1.85, 0.36, m.trim, m.brass, m.style, disp), -1.8, mezY, -hd + 0.36, 0, 0.42, { w: 1.9, d: 0.42, maxY: 1.95, levelY: mezY });
      addFlatRug(ctx, tracker, m.runnerRug, 0.2, zEdge - 1.15, 4.6, 1.2, 0, mezY);
      addPlant(ctx, tracker, m, -hw + 0.65, -hd + 0.72, 0.88, 'pine', 0.25, mezY);
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), 2.55, mezY, -hd + 0.9, -0.15, 0.38, { w: 0.95, d: 0.68, maxY: 0.76, levelY: mezY });

      addFireplaceTracked(0, -hd + 0.56, 0, 1.12, wallH, 3);
      addDiningTracked(0, -hd + 4.85, false);
      addBedTracked(hw - 1.8, -hd + 2.0, 0, 3);
      addChestTracked(hw - 1.5, 1.55, -Math.PI / 2, 3);
      addBenchTracked(-hw + 1.2, 3.8, Math.PI / 2);
      addDeskTracked(hw - 1.25, 3.45, -Math.PI / 2);
      addTrackerTracked(-2.35, hd - 2.35, Math.PI * 0.12);
      addGunRackTracked(hw - 0.36, -0.35, -Math.PI / 2, 3);
    } else if (isYukon) {
      // YUKON LV 3: EAST + NORTH WRAPAROUND L-MEZZANINE + West-side Z-stair!
      const zEdge = -hd + 3.2;
      const xEdge = hw - 3.1;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, xEdge, hw - 0.18, zEdge, hd - 2.2, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, xEdge, zEdge, mezY);
      buildSupportColumn(ctx, tracker, m, xEdge, hd - 2.2, mezY);
      buildMezRailing(ctx, m, -hw + 1.95, zEdge, xEdge, zEdge, mezY);
      buildMezRailing(ctx, m, xEdge, zEdge, xEdge, hd - 2.2, mezY);
      buildMezRailing(ctx, m, xEdge, hd - 2.2, hw - 0.25, hd - 2.2, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -hw + 1.02, width: 1.38, start: 1.55, end: zEdge - 0.02, mezY, railSide: 1 });
      furnishMezCorner(hw - 1.55, 0.25, mezY, -Math.PI * 0.5, 'right');
      addFlatRug(ctx, tracker, m.runnerRug, 0.2, zEdge - 1.15, 4.4, 1.2, 0, mezY);
      placeDecor(ctx, tracker, makeStockedBookcase(1.75, 1.85, 0.36, m.trim, m.brass, m.style, disp), -2.2, mezY, -hd + 0.36, 0, 0.4, { w: 1.8, d: 0.42, maxY: 1.95, levelY: mezY });
      addPlant(ctx, tracker, m, hw - 0.68, hd - 2.85, 0.88, 'olive', 0.24, mezY);
      placeDecor(ctx, tracker, makeWallSkiDisplay(m.trim, m.leather, disp), hw - 0.15, mezY + 1.52, -0.5, -Math.PI / 2, undefined, { w: 1.75, d: 1.75, wallItem: true });

      addFireplaceTracked(-0.4, -hd + 0.56, 0, 1.08, wallH, 3);
      addTeaOrMapTable(ctx, tracker, m, -0.4, -hd + 4.7, 'nordic_map');
      addBedTracked(hw - 1.7, -hd + 1.9, 0, 3);
      addChestTracked(-hw + 1.45, -hd + 1.15, 0, 3);
      addBenchTracked(-hw + 1.2, 4.15, Math.PI / 2);
      addDeskTracked(hw - 1.25, 3.65, -Math.PI / 2);
      addTrackerTracked(1.85, hd - 2.35, -Math.PI * 0.12);
      addGunRackTracked(hw - 0.36, -0.4, -Math.PI / 2, 3);
      placeDecor(ctx, tracker, makeWallSkiDisplay(m.trim, m.leather, disp), -hw + 0.15, 1.75, 4.2, Math.PI / 2, undefined, { w: 1.75, d: 1.75, wallItem: true });
    } else if (isTian) {
      // TIAN SHAN LV 3: WEST + NORTH COURTYARD L-MEZZANINE (mirror of Yukon!) + East Z-stair!
      const zEdge = -hd + 3.2;
      const xEdge = -hw + 3.1;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, -hw + 0.18, xEdge, zEdge, hd - 2.2, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, xEdge, zEdge, mezY);
      buildSupportColumn(ctx, tracker, m, xEdge, hd - 2.2, mezY);
      buildMezRailing(ctx, m, xEdge, zEdge, hw - 1.95, zEdge, mezY);
      buildMezRailing(ctx, m, xEdge, zEdge, xEdge, hd - 2.2, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, hd - 2.2, xEdge, hd - 2.2, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: hw - 1.02, width: 1.38, start: 1.35, end: zEdge - 0.02, mezY, railSide: -1 });
      furnishMezCorner(-hw + 1.55, 0.25, mezY, Math.PI * 0.5, 'left');
      addFlatRug(ctx, tracker, m.runnerRug, -0.2, zEdge - 1.15, 4.4, 1.2, 0, mezY);
      placeDecor(ctx, tracker, makeStockedBookcase(1.75, 1.85, 0.36, m.trim, m.brass, m.style, disp), 2.2, mezY, -hd + 0.36, 0, 0.4, { w: 1.8, d: 0.42, maxY: 1.95, levelY: mezY });
      addPlant(ctx, tracker, m, -hw + 0.68, hd - 2.85, 0.88, 'palm', 0.24, mezY);
      placeDecor(ctx, tracker, makeWovenWallTapestry(m.style, 1.55, 1.08, m.trim, m.brass, disp), -hw + 0.15, mezY + 1.52, -0.8, Math.PI / 2, undefined, { w: 1.72, d: 1.25, wallItem: true });

      addBraaiTracked(0.2, -0.15);
      addTeaOrMapTable(ctx, tracker, m, 0.2, -hd + 3.6, 'tea');
      addBedTracked(-hw + 1.7, -hd + 1.9, 0, 3);
      addChestTracked(hw - 1.45, -hd + 1.15, 0, 3);
      addBenchTracked(-hw + 1.2, 3.65, Math.PI / 2);
      addDeskTracked(hw - 1.25, 3.65, -Math.PI / 2);
      addTrackerTracked(-1.85, hd - 2.35, Math.PI * 0.12);
      addGunRackTracked(-hw + 0.36, -0.4, Math.PI / 2, 3);
    } else {
      // THUNDERHEAD LV 3: ASYMMETRIC TWIN WINGS + NORTH BRIDGE + OPEN WEST FLOATING STAIR!
      const zEdge = -hd + 3.1;
      const westEnd = 1.65;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, -hw + 0.18, -hw + 2.85, zEdge, westEnd, mezY, mezDecks);
      buildMezDeck(ctx, m, hw - 2.85, hw - 0.18, zEdge, hd - 2.2, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -hw + 2.85, westEnd, mezY);
      buildSupportColumn(ctx, tracker, m, hw - 2.85, hd - 2.2, mezY);
      buildMezRailing(ctx, m, -hw + 2.85, zEdge, hw - 2.85, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 2.85, zEdge, -hw + 2.85, westEnd, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, westEnd, -hw + 1.12, westEnd, mezY);
      buildMezRailing(ctx, m, hw - 2.85, zEdge, hw - 2.85, hd - 2.2, mezY);
      buildMezRailing(ctx, m, hw - 2.85, hd - 2.2, hw - 0.25, hd - 2.2, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -hw + 2.02, width: 1.4, start: hd - 0.8, end: westEnd, mezY, railSide: 1 });
      furnishMezCorner(hw - 1.45, 0.15, mezY, -Math.PI * 0.5, 'right');
      addFlatRug(ctx, tracker, m.runnerRug, 0, zEdge - 1.15, 4.6, 1.2, 0, mezY);
      addPlant(ctx, tracker, m, hw - 0.65, hd - 2.85, 0.88, 'pine', 0.24, mezY);
      placeDecor(ctx, tracker, makeStockedBookcase(1.75, 1.85, 0.36, m.trim, m.brass, m.style, disp), -2.2, mezY, -hd + 0.36, 0, 0.4, { w: 1.8, d: 0.42, maxY: 1.95, levelY: mezY });
      placeDecor(ctx, tracker, makeStockedBookcase(1.75, 1.85, 0.36, m.trim, m.brass, m.style, disp), 2.2, mezY, -hd + 0.36, 0, 0.4, { w: 1.8, d: 0.42, maxY: 1.95, levelY: mezY });

      addFireplaceTracked(0, -hd + 0.58, 0, 1.15, wallH, 3);
      placeDecor(ctx, tracker, makeSofa(2.2, m.steel, m.cushion, m.pillowAlt, m.drape, disp), 0, 0, -0.55, 0, 0.82, { w: 2.25, d: 0.92, maxY: 0.98 });
      placeDecor(ctx, tracker, makeCoffeeTable(1.35, 0.72, m.tableTop, m.steel, m.brass, m.ceramic, m.lampGlow, disp), 0, 0, 0.92, 0, 0.52, { w: 1.4, d: 0.78 });
      addBedTracked(hw - 1.85, -hd + 2.0, 0, 3);
      addChestTracked(-hw + 1.5, -hd + 1.2, 0, 3);
      addBenchTracked(-hw + 1.2, -0.45, Math.PI / 2);
      addDeskTracked(hw - 1.25, 3.85, -Math.PI / 2);
      addTrackerTracked(2.35, hd - 2.3, -Math.PI * 0.12);
      addGunRackTracked(-hw + 0.36, -2.1, Math.PI / 2, 3);
    }
    placeDecor(ctx, tracker, makeCoatAndGearRack(m.trim, m.leather, m.canvas, m.brass, disp), -2.0, 0, hd - 0.52, Math.PI, 0.35, { w: 0.62, d: 0.62, maxY: 1.92 });
    addPlant(ctx, tracker, m, 2.0, hd - 0.52, 1.0);
    addPlant(ctx, tracker, m, -hw + 0.68, hd - 0.72, 0.95);
    addPlant(ctx, tracker, m, hw - 0.68, hd - 0.72, 0.95);
    if (isTh) {
      placeDecor(ctx, tracker, makeStockedBookcase(1.65, 2.05, 0.38, m.trim, m.brass, m.style, disp), 3.85, 0, hd - 0.38, Math.PI, 0.42, { w: 1.72, d: 0.44, maxY: 2.15 });
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), -3.35, 0, hd - 0.78, 0.22, 0.46, { w: 1.12, d: 0.78, maxY: 0.78 });
    } else if (isTian) {
      placeDecor(ctx, tracker, makeStockedBookcase(1.65, 2.05, 0.38, m.trim, m.brass, m.style, disp), -hw + 1.65, 0, hd - 0.38, Math.PI, 0.42, { w: 1.72, d: 0.44, maxY: 2.15 });
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), 3.35, 0, hd - 0.78, -0.25, 0.46, { w: 1.12, d: 0.78, maxY: 0.78 });
    } else {
      placeDecor(ctx, tracker, makeStockedBookcase(1.65, 2.05, 0.38, m.trim, m.brass, m.style, disp), -hw + 1.65, 0, hd - 0.38, Math.PI, 0.42, { w: 1.72, d: 0.44, maxY: 2.15 });
      placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), 3.25, 0, hd - 0.78, -0.25, 0.46, { w: 1.12, d: 0.78, maxY: 0.78 });
    }
    placeDecor(ctx, tracker, makeFramedPainting(m.style, 1, 1.55, 0.98, m.trim, m.brass, disp), 0, mezY + 1.48, -hd + 0.15, 0, undefined, { w: 1.72, d: 1.15, wallItem: true });
    addSconce(ctx, tracker, m, -1.45, mezY + 1.48, -hd + 0.15, 0);
    addSconce(ctx, tracker, m, 1.45, mezY + 1.48, -hd + 0.15, 0);
    if (!isTh) {
      // Cozy fireside seating accent for Timberline, Yukon & Tian Shan Lv 3
      placeDecor(ctx, tracker, makeArmchair(m.style, m.trim, m.cushion, m.pillowAlt, disp), 2.55, 0, 0.65, -Math.PI * 0.65, 0.52, { w: 0.86, d: 0.86, maxY: 1.0 });
      placeDecor(ctx, tracker, makeFloorLamp(m.style === 'tian_shan' ? m.brass : m.steel, m.lampShade, m.lampGlow, disp), 3.15, 0, 1.15, 0, 0.24, { w: 0.48, d: 0.48, maxY: 1.72 });
      placeDecor(ctx, tracker, makeFirewoodAndToolsRack(m.bark, m.splitWood, m.steel, m.brass, disp), 1.85, 0, -hd + 0.45, 0, 0.38, { w: 1.22, d: 0.46, maxY: 0.72 });
    }
    skipBackCenterWidth = 2.3;
  } else if (level === 4) {
    // ── LV 4: MONUMENTAL ESTATES — TWIN/L/U-MEZZANINES & WALKABLE SUNROOMS! ──
    const mezY = 2.65;
    if (isTimber) {
      // TIMBERLINE LV 4: GRAND FULL U-MEZZANINE (East wing ends north of Forest Conservatory Sunroom!)
      const zEdge = -hd + 3.7;
      const wingEnd = hd - 5.15;
      const eastMaxZ = (eastSunroomZ ?? 2.35) - 1.9;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, -hw + 0.18, -hw + 3.0, zEdge, wingEnd, mezY, mezDecks);
      buildMezDeck(ctx, m, hw - 3.0, hw - 0.18, zEdge, eastMaxZ, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -hw + 3.0, zEdge, mezY);
      buildSupportColumn(ctx, tracker, m, hw - 3.0, zEdge, mezY);
      buildSupportColumn(ctx, tracker, m, -hw + 3.0, wingEnd, mezY);
      buildSupportColumn(ctx, tracker, m, hw - 3.0, eastMaxZ, mezY);
      buildMezRailing(ctx, m, -hw + 3.0, zEdge, hw - 3.0, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 3.0, zEdge, -hw + 3.0, wingEnd, mezY);
      buildMezRailing(ctx, m, hw - 3.0, zEdge, hw - 3.0, eastMaxZ, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, wingEnd, -hw + 1.12, wingEnd, mezY);
      buildMezRailing(ctx, m, hw - 3.0, eastMaxZ, hw - 0.25, eastMaxZ, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -hw + 2.02, width: 1.42, start: hd - 0.85, end: wingEnd, mezY, railSide: 1 });
      furnishMezCorner(-hw + 1.5, -0.8, mezY, Math.PI * 0.5, 'left');
      furnishMezCorner(hw - 1.5, -1.65, mezY, -Math.PI * 0.5, 'right');

      addFireplaceTracked(0, -hd + 0.6, 0, 1.3, wallH, 4);
      addDiningTracked(0, -hd + 4.85, true);
      addBedTracked(-hw + 1.9, -hd + 1.95, 0, 4);
      addChestTracked(hw - 1.65, -hd + 1.4, 0, 4);
      addBenchTracked(-hw + 1.25, -0.85, Math.PI / 2);
      addDeskTracked(hw - 1.25, -1.85, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, 1.25, Math.PI / 2, 4);
      addLedgerTracked(-hw * 0.38, hd - 2.25, Math.PI * 0.12);
      addTrackerTracked(hw * 0.38, hd - 2.25, -Math.PI * 0.12);
    } else if (isYukon) {
      // YUKON LV 4: NORTH + WEST L-MEZZANINE (leaving East wall wide open for Glass Sunroom!)
      const zEdge = -hd + 3.7;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, -hw + 0.18, -hw + 3.15, zEdge, hd - 2.5, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -hw + 3.15, zEdge, mezY);
      buildSupportColumn(ctx, tracker, m, 0.85, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 3.15, zEdge, hw - 1.95, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 3.15, zEdge, -hw + 3.15, hd - 2.5, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, hd - 2.5, -hw + 3.15, hd - 2.5, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: hw - 1.05, width: 1.4, start: (eastSunroomZ ?? 2.35) - 2.7, end: zEdge - 0.02, mezY, railSide: -1 });
      furnishMezCorner(-hw + 1.55, 0.2, mezY, Math.PI * 0.5, 'left');

      addFireplaceTracked(0, -hd + 0.6, 0, 1.25, wallH, 4);
      addTeaOrMapTable(ctx, tracker, m, 0, -hd + 4.95, 'nordic_map');
      addBedTracked(-hw + 1.9, -hd + 1.95, 0, 4);
      addChestTracked(hw - 1.65, -hd + 1.4, 0, 4);
      addBenchTracked(-hw + 1.25, 1.55, Math.PI / 2);
      addDeskTracked(-hw + 1.35, 3.65, Math.PI / 2);
      addGunRackTracked(-hw + 0.36, -0.65, Math.PI / 2, 4);
      addLedgerTracked(-hw * 0.38, hd - 2.25, Math.PI * 0.12);
      addTrackerTracked(hw * 0.38, hd - 2.25, -Math.PI * 0.12);
      placeDecor(ctx, tracker, makeWallSkiDisplay(m.trim, m.leather, disp), -hw + 0.15, 1.8, 3.6, Math.PI / 2, undefined, { w: 1.75, d: 1.75, wallItem: true });
    } else if (isTian) {
      // TIAN SHAN LV 4: IMPERIAL PAGODA U-MEZZANINE (East gallery ends north of Sunroom Arch!)
      const zEdge = -hd + 3.65;
      const westEnd = hd - 5.45;
      const eastMaxZ = (eastSunroomZ ?? 2.35) - 1.9;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, -hw + 0.18, -hw + 3.15, zEdge, westEnd, mezY, mezDecks);
      buildMezDeck(ctx, m, hw - 3.15, hw - 0.18, zEdge, eastMaxZ, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -hw + 3.15, westEnd, mezY);
      buildSupportColumn(ctx, tracker, m, hw - 3.15, eastMaxZ, mezY);
      buildMezRailing(ctx, m, -hw + 3.15, zEdge, hw - 3.15, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 3.15, zEdge, -hw + 3.15, westEnd, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, westEnd, -hw + 1.15, westEnd, mezY);
      buildMezRailing(ctx, m, hw - 3.15, zEdge, hw - 3.15, eastMaxZ, mezY);
      buildMezRailing(ctx, m, hw - 3.15, eastMaxZ, hw - 0.25, eastMaxZ, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -hw + 2.08, width: 1.44, start: hd - 0.85, end: westEnd, mezY, railSide: 1 });
      furnishMezCorner(-hw + 1.55, -0.75, mezY, Math.PI * 0.5, 'left');
      furnishMezCorner(hw - 1.55, -1.65, mezY, -Math.PI * 0.5, 'right');

      addBraaiTracked(0, -hd + 1.95);
      addTeaOrMapTable(ctx, tracker, m, 0, -hd + 4.85, 'tea');
      addBedTracked(-hw + 2.05, -hd + 2.15, 0, 4);
      addChestTracked(hw - 1.65, -hd + 1.4, 0, 4);
      addBenchTracked(-hw + 1.25, -0.85, Math.PI / 2);
      addDeskTracked(hw - 1.35, -2.55, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, 1.3, Math.PI / 2, 4);
      addLedgerTracked(-hw * 0.38, hd - 2.25, Math.PI * 0.12);
      addTrackerTracked(hw * 0.38, hd - 2.25, -Math.PI * 0.12);
    } else {
      // THUNDERHEAD LV 4: MODERN CANTILEVERED U-MEZZANINE + GRAND EAST FLOATING STAIR!
      const zEdge = -hd + 3.65;
      const eastEnd = hd - 5.45;
      buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
      buildMezDeck(ctx, m, -hw + 0.18, -hw + 3.15, zEdge, hd - 2.5, mezY, mezDecks);
      buildMezDeck(ctx, m, hw - 3.15, hw - 0.18, zEdge, eastEnd, mezY, mezDecks);
      buildSupportColumn(ctx, tracker, m, -hw + 3.15, hd - 2.5, mezY);
      buildSupportColumn(ctx, tracker, m, hw - 3.15, eastEnd, mezY);
      buildMezRailing(ctx, m, -hw + 3.15, zEdge, hw - 3.15, zEdge, mezY);
      buildMezRailing(ctx, m, -hw + 3.15, zEdge, -hw + 3.15, hd - 2.5, mezY);
      buildMezRailing(ctx, m, -hw + 0.25, hd - 2.5, -hw + 3.15, hd - 2.5, mezY);
      buildMezRailing(ctx, m, hw - 3.15, zEdge, hw - 3.15, eastEnd, mezY);
      buildMezRailing(ctx, m, hw - 1.15, eastEnd, hw - 0.25, eastEnd, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: hw - 2.08, width: 1.44, start: hd - 0.85, end: eastEnd, mezY, railSide: -1 });
      furnishMezCorner(-hw + 1.55, 0.25, mezY, Math.PI * 0.5, 'left');
      furnishMezCorner(hw - 1.55, -0.75, mezY, -Math.PI * 0.5, 'right');

      addFireplaceTracked(0, -hd + 0.62, 0, 1.32, wallH, 4);
      addTeaOrMapTable(ctx, tracker, m, 0, -hd + 4.95, 'modern_conference');
      addBedTracked(-hw + 2.0, -hd + 2.15, 0, 4);
      addChestTracked(hw - 1.65, -hd + 1.4, 0, 4);
      addBenchTracked(-hw + 1.25, -0.45, Math.PI / 2);
      addDeskTracked(hw - 1.25, -0.85, -Math.PI / 2);
      addGunRackTracked(-hw + 0.36, 1.9, Math.PI / 2, 4);
      addLedgerTracked(-hw * 0.38, hd - 2.25, Math.PI * 0.12);
      addTrackerTracked(hw * 0.38, hd - 2.25, -Math.PI * 0.12);
    }
    placeDecor(ctx, tracker, makeCoatAndGearRack(m.trim, m.leather, m.canvas, m.brass, disp), -2.2, 0, hd - 0.52, Math.PI, 0.35, { w: 0.62, d: 0.62, maxY: 1.92 });
    addPlant(ctx, tracker, m, 2.2, hd - 0.52, 1.1);
    addPlant(ctx, tracker, m, -hw + 0.72, hd - 0.75, 1.05);
    addPlant(ctx, tracker, m, hw - 0.72, hd - 0.75, 1.05);
    // Rich Lv 4 foyer lounge, library bookcases, firewood & upper mezzanine gallery details
    for (const sx of [-1, 1]) {
      addSconce(ctx, tracker, m, sx * 2.15, 2.2, -hd + 0.15, 0);
      placeDecor(ctx, tracker, makeStockedBookcase(1.55, 2.25, 0.38, m.trim, m.brass, m.style, disp), sx * 3.85, 0, -hd + 0.36, 0, 0.44, { w: 1.62, d: 0.44, maxY: 2.32 });
      addPlant(ctx, tracker, m, sx * 2.45, -hd + 1.65, 1.08);
      // Upper mezzanine gallery bookcases, sconces & plants framing the trophy atrium
      placeDecor(ctx, tracker, makeStockedBookcase(1.65, 1.95, 0.36, m.trim, m.brass, m.style, disp), sx * 3.65, mezY, -hd + 0.36, 0, 0.42, { w: 1.7, d: 0.42, maxY: 2.05, levelY: mezY });
      addSconce(ctx, tracker, m, sx * 1.45, mezY + 1.52, -hd + 0.15, 0);
      addPlant(ctx, tracker, m, sx * (hw - 0.68), -hd + 0.78, 0.92, undefined, 0.26, mezY);
    }
    addFlatRug(ctx, tracker, m.runnerRug, 0, -hd + 2.35, 5.4, 1.35, 0, mezY);
    placeDecor(ctx, tracker, makeSofa(2.3, m.trim, m.cushion, m.pillowAlt, m.drape, disp), -2.85, 0, 1.35, Math.PI * 0.5, 0.78, { w: 0.92, d: 2.35, maxY: 0.98 });
    placeDecor(ctx, tracker, makeCoffeeTable(1.3, 0.72, m.tableTop, m.trim, m.brass, m.ceramic, m.lampGlow, disp), -1.55, 0, 1.35, Math.PI * 0.5, 0.54, { w: 0.78, d: 1.35 });
    placeDecor(ctx, tracker, makeFirewoodAndToolsRack(m.bark, m.splitWood, m.steel, m.brass, disp), 2.25, 0, -hd + 0.48, 0, 0.4, { w: 1.22, d: 0.46, maxY: 0.72 });
    placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), -3.45, 0, hd - 0.78, 0.22, 0.48, { w: 1.12, d: 0.78, maxY: 0.78 });
    placeDecor(ctx, tracker, makeFramedPainting(m.style, 0, 1.72, 1.08, m.trim, m.brass, disp), 0, mezY + 1.52, -hd + 0.15, 0, undefined, { w: 1.9, d: 1.25, wallItem: true });
    placeDecor(ctx, tracker, makeWovenWallTapestry(m.style, 1.65, 1.15, m.trim, m.brass, disp), -hw + 0.15, mezY + 1.52, -1.6, Math.PI / 2, undefined, { w: 1.82, d: 1.32, wallItem: true });
    placeDecor(ctx, tracker, makeFramedPainting(m.style, 1, 1.45, 0.95, m.trim, m.brass, disp), hw - 0.15, mezY + 1.52, -1.6, -Math.PI / 2, undefined, { w: 1.6, d: 1.12, wallItem: true });
    skipBackCenterWidth = 2.45;
  } else {
    // ── THUNDERHEAD LV 5, 6, 7: SOVEREIGN DOUBLE-HEIGHT ATRIUMS WITH FULL U-MEZZANINES! ──
    const mezY = level === 5 ? 2.7 : level === 6 ? 2.75 : 2.8;
    const zEdge = -hd + (level >= 7 ? 4.0 : 3.65);
    const wingW = level >= 7 ? 3.8 : 3.35;
    const southStop = hd - 5.6;
    const eastStop = eastSunroomZ !== undefined ? eastSunroomZ - 2.2 : southStop;

    buildMezDeck(ctx, m, -hw + 0.18, hw - 0.18, -hd + 0.18, zEdge, mezY, mezDecks);
    buildMezDeck(ctx, m, -hw + 0.18, -hw + wingW, zEdge, southStop, mezY, mezDecks);
    buildMezDeck(ctx, m, hw - wingW, hw - 0.18, zEdge, eastStop, mezY, mezDecks);
    buildSupportColumn(ctx, tracker, m, -hw + wingW, zEdge, mezY);
    buildSupportColumn(ctx, tracker, m, hw - wingW, zEdge, mezY);
    buildSupportColumn(ctx, tracker, m, -hw + wingW, southStop, mezY);
    buildSupportColumn(ctx, tracker, m, hw - wingW, eastStop, mezY);
    buildMezRailing(ctx, m, -hw + wingW, zEdge, hw - wingW, zEdge, mezY);
    buildMezRailing(ctx, m, -hw + wingW, zEdge, -hw + wingW, southStop, mezY);
    buildMezRailing(ctx, m, -hw + 0.25, southStop, -hw + wingW - 1.68, southStop, mezY);
    if (eastSunroomZ !== undefined) {
      buildMezRailing(ctx, m, hw - wingW, zEdge, hw - wingW, eastStop - 1.8, mezY);
      buildMezRailing(ctx, m, hw - wingW, eastStop, hw - 0.25, eastStop, mezY);
      // Twin grand staircases: West wing straight stair + East X-axis floating stair well clear of Observatory!
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -hw + wingW - 0.84, width: 1.54, start: hd - 0.85, end: southStop, mezY, railSide: 1 });
      buildMezStaircase(ctx, tracker, m, { axis: 'x', crossCenter: eastStop - 0.82, width: 1.5, start: hw - wingW - 4.95, end: hw - wingW, mezY, railSide: 1 });
    } else {
      buildMezRailing(ctx, m, hw - wingW, zEdge, hw - wingW, southStop, mezY);
      buildMezRailing(ctx, m, hw - wingW + 1.8, southStop, hw - 0.25, southStop, mezY);
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: -hw + wingW - 0.84, width: 1.54, start: hd - 0.85, end: southStop, mezY, railSide: 1 });
      buildMezStaircase(ctx, tracker, m, { axis: 'z', crossCenter: hw - wingW + 0.84, width: 1.54, start: hd - 0.85, end: southStop, mezY, railSide: -1 });
    }

    // Subtle stone arch dividers framing the side colonnades on Lv 6–7
    if (level >= 6) {
      addWallWithOpening(ctx, tracker, m, 'x', -hw * 0.48, -hd + 0.3, hd - 0.3, 0.5, 4.4, mezY - 0.2, mezY - 0.05, true);
      addWallWithOpening(ctx, tracker, m, 'x', hw * 0.48, -hd + 0.3, hd - 0.3, 0.5, 4.4, mezY - 0.2, mezY - 0.05, true);
    }

    // Skylight circle in Apex Obsidian Sanctuary (Lv 7)
    if (level >= 7) {
      const obsGlassGeo = new THREE.CircleGeometry(3.6, 16);
      obsGlassGeo.rotateX(Math.PI * 0.5);
      const obsGlass = new THREE.Mesh(obsGlassGeo, m.observatoryGlass);
      obsGlass.position.set(0, peakH - 0.32, -1.2);
      ctx.roomContent.add(obsGlass);
      ctx.windowMeshes.push(obsGlass);
      disp.push(obsGlassGeo);
    }

    // Ground Atrium Centerpiece
    addFireplaceTracked(0, -hd + 0.68, 0, level >= 6 ? 1.48 : 1.32, wallH, 4);
    addTeaOrMapTable(ctx, tracker, m, 0, -hd + 4.75, 'modern_conference');
    placeDecor(ctx, tracker, makeFirewoodAndToolsRack(m.bark, m.splitWood, m.steel, m.brass, disp), 2.2, 0, -hd + 0.48, 0, 0.42, { w: 1.22, d: 0.46, maxY: 0.72 });
    for (const sx of [-1, 1]) {
      addSconce(ctx, tracker, m, sx * 2.35, 2.35, -hd + 0.15, 0);
      placeDecor(ctx, tracker, makeStockedBookcase(1.9, 2.35, 0.38, m.trim, m.brass, m.style, disp), sx * 4.15, 0, -hd + 0.36, 0, 0.48, { w: 1.95, d: 0.44, maxY: 2.42 });
      addPlant(ctx, tracker, m, sx * 2.85, -hd + 1.85, 1.2);
    }

    const loungeZ = level >= 7 ? 1.35 : Math.min(2.65, -hd + 8.75);
    addFlatRug(ctx, tracker, m.rug, 0, loungeZ, 6.4, 3.8);
    placeDecor(ctx, tracker, makeCoffeeTable(1.75, 0.88, m.tableTop, m.steel, m.brass, m.ceramic, m.lampGlow, disp), 0, 0, loungeZ, 0, 0.65, { w: 1.82, d: 0.94 });
    placeDecor(ctx, tracker, makeSofa(2.75, m.steel, m.cushion, m.pillowAlt, m.drape, disp), 0, 0, loungeZ + 1.72, Math.PI, 0.92, { w: 2.82, d: 0.96, maxY: 0.98 });
    for (const sx of [-1, 1]) {
      placeDecor(ctx, tracker, makeArmchair(m.style, m.steel, m.cushion, m.pillowAlt, disp), sx * 2.05, 0, loungeZ, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 0.58, { w: 0.86, d: 0.86, maxY: 1.0 });
    }

    // West Armory & Optics Wing + East Master Suite Wing (kept well clear of West stair top/bottom!)
    const westX = -hw + 1.85;
    const eastX = hw - 2.15;
    addChestTracked(westX, -hd + 1.8, 0, 4);
    addBenchTracked(westX, -1.65, Math.PI / 2);
    addDeskTracked(westX, 0.65, Math.PI / 2);
    addGunRackTracked(-hw + 0.38, -3.5, Math.PI / 2, 4);
    placeDecor(ctx, tracker, makeFramedPainting(m.style, 0, 1.85, 1.15, m.trim, m.brass, disp), westX, 2.1, -hd + 0.15, 0, undefined, { w: 2.02, d: 1.32, wallItem: true });

    addBedTracked(eastX + 0.15, -hd + 2.05, 0, 4);
    placeDecor(ctx, tracker, makeWovenWallTapestry(m.style, 2.15, 1.35, m.trim, m.brass, disp), eastX, 2.15, -hd + 0.15, 0, undefined, { w: 2.32, d: 1.52, wallItem: true });
    addPlant(ctx, tracker, m, eastX - 2.35, -hd + 1.55, 1.15, 'olive');

    // Upstairs luxury reading corners overlooking the double-height hearth + runner rug + side art
    addFlatRug(ctx, tracker, m.runnerRug, 0, -hd + 2.4, 7.2, 1.45, 0, mezY);
    furnishMezCorner(-hw + wingW * 0.5, -0.25, mezY, Math.PI * 0.5, 'left');
    if (eastSunroomZ === undefined) {
      furnishMezCorner(hw - wingW * 0.5, -0.25, mezY, -Math.PI * 0.5, 'right');
    }

    addLedgerTracked(-Math.min(3.4, hw * 0.24), hd - 2.45, Math.PI * 0.12);
    addTrackerTracked(Math.min(3.4, hw * 0.24), hd - 2.45, -Math.PI * 0.12);
    placeDecor(ctx, tracker, makeCoatAndGearRack(m.trim, m.leather, m.canvas, m.brass, disp), -2.25, 0, hd - 0.56, Math.PI, 0.35, { w: 0.62, d: 0.62, maxY: 1.92 });
    addPlant(ctx, tracker, m, 2.25, hd - 0.56, 1.2, 'pine');
    addPlant(ctx, tracker, m, -hw + 0.78, hd - 0.85, 1.15, 'olive');
    addPlant(ctx, tracker, m, hw - 0.78, hd - 0.85, 1.15, 'olive');
    placeDecor(ctx, tracker, makeCrateBarrelCluster(m.trim, m.steel, m.canvas, disp), -3.85, 0, hd - 0.85, 0.25, 0.5, { w: 1.12, d: 0.78, maxY: 0.78 });
    placeDecor(ctx, tracker, makeFloorLamp(m.steel, m.lampShade, m.lampGlow, disp), -2.2, 0, loungeZ + 1.65, 0, 0.26, { w: 0.5, d: 0.5, maxY: 1.72 });
    placeDecor(ctx, tracker, makeFloorLamp(m.steel, m.lampShade, m.lampGlow, disp), 2.2, 0, loungeZ + 1.65, 0, 0.26, { w: 0.5, d: 0.5, maxY: 1.72 });
    for (const sx of [-1, 1]) {
      placeDecor(ctx, tracker, makeStockedBookcase(1.9, 2.05, 0.38, m.trim, m.brass, m.style, disp), sx * 4.25, mezY, -hd + 0.36, 0, 0.45, { w: 1.95, d: 0.44, maxY: 2.15, levelY: mezY });
      placeDecor(ctx, tracker, makeFramedPainting(m.style, sx > 0 ? 1 : 0, 1.75, 1.08, m.trim, m.brass, disp), sx * 1.95, mezY + 1.6, -hd + 0.15, 0, undefined, { w: 1.92, d: 1.25, wallItem: true });
      addSconce(ctx, tracker, m, sx * 0.95, mezY + 1.6, -hd + 0.15, 0);
      addPlant(ctx, tracker, m, sx * (hw - 0.72), -hd + 0.78, 1.05, 'pine', 0.32, mezY);
      placeDecor(ctx, tracker, makeWovenWallTapestry(m.style, 1.75, 1.2, m.trim, m.brass, disp), sx * (hw - 0.15), mezY + 1.6, -2.0, sx > 0 ? -Math.PI / 2 : Math.PI / 2, undefined, { w: 1.9, d: 1.35, wallItem: true });
    }
    skipBackCenterWidth = 2.7;
  }

  // 5. Orderly dual-level trophy galleries (ground + mezzanine!)
  const plaqueCount = isTh
    ? level === 1 ? 1 : level === 2 ? 4 : level === 3 ? 8 : level === 4 ? 12 : level === 5 ? 18 : level === 6 ? 26 : 36
    : level === 1 ? 1 : level === 2 ? 3 : level === 3 ? 6 : 10;
  const pedestalCount = isTh
    ? level === 1 ? 1 : level === 2 ? 3 : level === 3 ? 5 : level === 4 ? 8 : level === 5 ? 12 : level === 6 ? 18 : 26
    : level === 1 ? 1 : level === 2 ? 2 : level === 3 ? 4 : 8;

  const doorPos = new THREE.Vector3(0, 0, hd - 0.9);
  const plaqueSlots = makeOrderlyWallPlaqueSlots(
    hw,
    hd,
    wallH,
    plaqueCount,
    tracker,
    mezDecks,
    skipBackCenterWidth,
    level === 1 ? 1.55 : 2.02
  );
  const pedestalSlots = makeOrderlyPedestalSlots(
    hw,
    hd,
    pedestalCount,
    ctx.obstacles,
    tracker,
    mezDecks,
    doorPos,
    eastSunroomZ
  );

  return {
    doorPos,
    plaqueSlots,
    pedestalSlots,
  };
}
