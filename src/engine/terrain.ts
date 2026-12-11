import * as THREE from 'three';
import { BiomeId, ReserveId } from '../types/game';
import { MaterialLibrary } from './materials';

// Expanded >12x world scale (2,600m x 2,600m total = 6.76 km^2, 680m playable radius)
export const WORLD_SIZE = 2600;
export const TERRAIN_SEGMENTS = 240;
export const PLAYABLE_RADIUS = 680;
export const CREEK_WATER_LEVEL = -1.35;
export const DOCK_DECK_Y = CREEK_WATER_LEVEL + 0.72; // -0.63m pier plank center
export const DOCK_SURFACE_Y = DOCK_DECK_Y + 0.09; // -0.54m walkable top deck surface

// Base Camp sits on Center Island at (0, 0) in Timberline Reserve,
// and on the Tundra Lakes mainland shore at (175, 245) in Yukon Divide.
export const CAMP_X = 0;
export const CAMP_Z = 0;
export const YUKON_CAMP_X = 175;
export const YUKON_CAMP_Z = 245;
export const CAMP_ELEVATION = 2.6;
export const CENTER_ISLAND_RADIUS = 29;
export const CENTER_LAKE_OUTER = 82;

export function getCampCoords(
  reserveId: ReserveId = activeTerrainReserveId
): { x: number; z: number; elev: number } {
  if (reserveId === 'glacier_basin') {
    return { x: YUKON_CAMP_X, z: YUKON_CAMP_Z, elev: CAMP_ELEVATION };
  }
  return { x: CAMP_X, z: CAMP_Z, elev: CAMP_ELEVATION };
}

let activeTerrainReserveId: ReserveId = 'timberline';

export function setActiveTerrainReserve(id: ReserveId): void {
  activeTerrainReserveId = id;
}

export function getActiveTerrainReserve(): ReserveId {
  return activeTerrainReserveId;
}

export const TIMBERLINE_OUTPOST_PADS: Array<{ id: string; x: number; z: number; elev: number }> = [
  { id: 'plains_camp', x: 265, z: 295, elev: 4.8 },
  { id: 'forest_camp', x: -315, z: 35, elev: 5.2 },
  { id: 'mountain_camp', x: -75, z: -360, elev: 14.5 },
];

export const YUKON_OUTPOST_PADS: Array<{ id: string; x: number; z: number; elev: number }> = [
  { id: 'plains_camp', x: 392, z: 245, elev: 5.2 },
  { id: 'forest_camp', x: -305, z: 58, elev: 5.4 },
  { id: 'mountain_camp', x: -98, z: -340, elev: 16.5 },
];

// Backward-compatible export for helpers referencing current reserve pads
export function getOutpostPadCoords(
  reserveId: ReserveId = activeTerrainReserveId
): Array<{ id: string; x: number; z: number; elev: number }> {
  return reserveId === 'glacier_basin' ? YUKON_OUTPOST_PADS : TIMBERLINE_OUTPOST_PADS;
}

export const OUTPOST_PAD_COORDS = TIMBERLINE_OUTPOST_PADS;

/**
 * Splits each reserve into 3 clear geographical biomes:
 * - Timberline: mountains (North), plains (South/East), forest (Central/West)
 * - Yukon Divide (glacier_basin): Glacier Peaks (mountains), Tundra Lakes (plains), Black Spruce Taiga (forest)
 */
export function getBiomeAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): BiomeId {
  if (reserveId === 'glacier_basin') {
    if (z < -155) return 'mountains';
    if (z > 165 || (x > 130 && z >= -155)) return 'plains';
    return 'forest';
  }
  if (z < -165) return 'mountains';
  if (z > 175 || (x > 135 && z >= -165)) return 'plains';
  return 'forest';
}

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return (a * (1 - ux) + b * ux) * (1 - uz) + (c * (1 - ux) + d * ux) * uz;
}

function fbm2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += (valueNoise2D(x * freq, z * freq) * 2 - 1) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return value / norm;
}

function ridged2D(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise2D(x * freq, z * freq) * 2 - 1);
    sum += n * n * amp;
    norm += amp;
    amp *= 0.52;
    freq *= 2.1;
  }
  return sum / norm;
}

/**
 * Shared centerline for the meandering alpine / glacial river flowing through each reserve.
 */
export function creekCenterXAt(
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): number {
  if (reserveId === 'glacier_basin') {
    return Math.cos(z * 0.0072) * 108 + Math.sin(z * 0.0038) * 34 - 22;
  }
  return Math.sin(z * 0.0085) * 95 + Math.cos(z * 0.0034) * 32 - 32;
}

/**
 * Centerline of Yukon Divide's natural Western Glacial Tributary flowing through the Taiga
 * beneath the Black Spruce Suspension Rope Bridge (-316, 42 -> -372, -28) without circular rings.
 */
function yukonWestTributaryZAt(x: number): number {
  const dx = x + 344;
  // Smooth diagonal bend passing squarely through (-344, 7) beneath the rope bridge span
  return -dx * 0.85 + 7 + Math.sin(dx * 0.015) * 20;
}

/**
 * Deterministic multi-harmonic alpine meadow pocket field in Timberline's stony hills (0..1).
 * Shared identically with terrain GLSL and environment prop placement so green grass benches,
 * clustered alpine trees, and rocky rims align 1:1.
 */
export function mountainGreenPocketFactor(x: number, z: number): number {
  const w1 =
    Math.sin(x * 0.032 + z * 0.025 + 1.1) * Math.cos(x * 0.021 - z * 0.036 - 0.7);
  const w2 =
    Math.sin(x * 0.064 - z * 0.044 + 2.4) * Math.cos(x * 0.048 + z * 0.058 + 1.3);
  const w3 = Math.sin(x * 0.115 + z * 0.092 - 0.5) * 0.35;
  const raw = w1 * 0.58 + w2 * 0.3 + w3 * 0.12;
  return THREE.MathUtils.smoothstep(raw, 0.05, 0.31);
}

function timberlineGroundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  const valleyMacro = fbm2D(x * 0.0032 + 3.7, z * 0.0032 - 2.1, 4) * 14.5;
  const ridgeDraws = fbm2D(x * 0.0115 - 1.4, z * 0.0115 + 5.2, 3) * 3.1;
  const microUndulation = fbm2D(x * 0.042 + 0.8, z * 0.042 - 1.7, 2) * 0.55;

  const plainsT =
    THREE.MathUtils.smoothstep(z, 120, 230) * 0.65 +
    THREE.MathUtils.smoothstep(x, 85, 200) * THREE.MathUtils.smoothstep(z, -210, -100) * 0.65;
  const plainsClamp = Math.min(1, plainsT);

  const mtnT = THREE.MathUtils.smoothstep(-z, 130, 260);
  const rawCrag =
    ridged2D(x * 0.0068 + 2.2, z * 0.0068 - 1.5, 4) * 35 +
    ridged2D(x * 0.019 - 4.1, z * 0.019 + 2.7, 3) * 10.5 +
    8.5;
  // Subtle geological rock strata ledges + flatter sheltered green pocket benches
  const rockLedge = Math.sin(rawCrag * 0.48) * 1.15;
  const pocket = mountainGreenPocketFactor(x, z);
  const benchCenter = Math.round(rawCrag / 9.5) * 9.5;
  const sculptedMtn = THREE.MathUtils.lerp(
    rawCrag + rockLedge,
    THREE.MathUtils.lerp(rawCrag, benchCenter, 0.56),
    pocket * 0.88
  );
  const mtnRidges = mtnT * sculptedMtn;

  const creekCenterX = creekCenterXAt(z, 'timberline') + fbm2D(x * 0.012, z * 0.012, 2) * 7;
  const distToCreek = Math.abs(x - creekCenterX);
  const creekStrength = (1 - mtnT * 0.68) * (1 - plainsClamp * 0.35);
  const creekCut = Math.exp(-(distToCreek * distToCreek) / (2 * 21 * 21)) * 8.2 * creekStrength;

  let mountainRim = 0;
  if (dist > PLAYABLE_RADIUS - 36) {
    const t = Math.min(1.85, (dist - (PLAYABLE_RADIUS - 36)) / 360);
    const ridge = ridged2D(x * 0.0042 + 8.3, z * 0.0042 - 4.9, 5);
    const crags = ridged2D(x * 0.014, z * 0.014, 3) * 26;
    mountainRim = Math.pow(t, 1.55) * (68 + ridge * 135) + t * crags;
  }

  let h =
    (valleyMacro * (1 - plainsClamp * 0.45) + ridgeDraws * (1 - plainsClamp * 0.38) + microUndulation) -
    creekCut +
    mtnRidges +
    mountainRim;

  if (dist < 104) {
    if (dist <= 24) return CAMP_ELEVATION;
    if (dist <= 39) {
      const tDrop = THREE.MathUtils.smoothstep(dist, 24, 39);
      return THREE.MathUtils.lerp(CAMP_ELEVATION, -3.55, tDrop);
    }
    if (dist <= 71) return -3.55;
    const tShore = THREE.MathUtils.smoothstep(dist, 71, 104);
    const outerTarget = Math.max(1.4, h);
    h = THREE.MathUtils.lerp(-3.55, outerTarget, tShore);
  }

  for (let i = 0; i < TIMBERLINE_OUTPOST_PADS.length; i++) {
    const pad = TIMBERLINE_OUTPOST_PADS[i];
    const dPad = Math.hypot(x - pad.x, z - pad.z);
    if (dPad < 32) {
      const blend = THREE.MathUtils.smoothstep(dPad, 15, 32);
      h = THREE.MathUtils.lerp(pad.elev, h, blend);
    }
  }

  return h;
}

/**
 * Rotated/warped elliptical organic basin distance (<= 1.0 inside lake core)
 */
function organicLobeField(
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  rotRad: number
): number {
  const dx = x - cx;
  const dz = z - cz;
  const c = Math.cos(rotRad);
  const s = Math.sin(rotRad);
  const lx = (dx * c + dz * s) / rx;
  const lz = (-dx * s + dz * c) / rz;
  const r = Math.hypot(lx, lz);
  return Math.exp(-(r * r) * 1.15);
}

/**
 * Yukon Divide (glacier_basin) Subarctic Heightfield:
 * - Base Camp on realistic Mainland shore in Tundra Lakes at (175, 245) right beside open water
 * - Organic domain-warped Tundra Lakes & meandering Glacial River + Taiga tributary (zero fake ring islands!)
 * - Towering serrated Glacier Peaks along the North & Perimeter Rim
 */
function yukonGroundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  const valleyMacro = fbm2D(x * 0.0036 + 11.4, z * 0.0036 + 7.2, 4) * 15.0;
  const moraineDraws = fbm2D(x * 0.0125 + 4.1, z * 0.0125 - 3.8, 3) * 3.4;
  const microSnow = fbm2D(x * 0.045 - 2.3, z * 0.045 + 6.4, 2) * 0.6;

  const tundraT =
    THREE.MathUtils.smoothstep(z, 110, 225) * 0.68 +
    THREE.MathUtils.smoothstep(x, 85, 200) * THREE.MathUtils.smoothstep(z, -200, -90) * 0.68;
  const tundraClamp = Math.min(1, tundraT);

  // Towering serrated Glacier Peaks in north
  const glacierT = THREE.MathUtils.smoothstep(-z, 120, 250);
  const glacierPeaks = glacierT * (ridged2D(x * 0.0074 - 5.1, z * 0.0074 + 3.4, 4) * 46 + 14);

  // Main meandering Glacial River cutting south-to-north
  const creekCenterX = creekCenterXAt(z, 'glacier_basin') + fbm2D(x * 0.011, z * 0.011, 2) * 9;
  const distToCreek = Math.abs(x - creekCenterX);
  const creekStrength = (1 - glacierT * 0.72) * (1 - tundraClamp * 0.22);
  const creekCut = Math.exp(-(distToCreek * distToCreek) / (2 * 23 * 23)) * 8.6 * creekStrength;

  // Natural Western Taiga River Tributary passing cleanly beneath Black Spruce Suspension Rope Bridge
  const tribMask =
    THREE.MathUtils.smoothstep(x, -510, -430) *
    (1 - THREE.MathUtils.smoothstep(x, -210, -135));
  const tribZ = yukonWestTributaryZAt(x) + fbm2D(x * 0.014 + 3.1, z * 0.014 - 2.4, 2) * 7.5;
  const distToTrib = Math.abs(z - tribZ) * 0.75; // perpendicular distance approx along 40deg bend
  const tribCut =
    Math.exp(-(distToTrib * distToTrib) / (2 * 18.5 * 18.5)) * 8.8 * tribMask;

  // Domain-warped organic Tundra Lakes (zero perfect rings!)
  const warpX = x + fbm2D(x * 0.0075 + 2.8, z * 0.0075 - 5.3, 2) * 26;
  const warpZ = z + fbm2D(x * 0.0075 - 6.1, z * 0.0075 + 4.4, 2) * 26;

  // 1) Great Tundra Tarn right along the East shoreline of Tundra Lakes Base Camp (175, 245)
  const campEastLake =
    organicLobeField(warpX, warpZ, 260, 248, 56, 46, 0.35) +
    organicLobeField(warpX, warpZ, 304, 306, 52, 40, -0.45) * 0.92 +
    organicLobeField(warpX, warpZ, 286, 178, 44, 38, 0.55) * 0.85 +
    organicLobeField(warpX, warpZ, 232, 326, 40, 32, -0.22) * 0.78;

  // 2) North-East Mirror Tarn (carved organically north of Tundra Tarn Outpost)
  const northTundraLake =
    organicLobeField(warpX, warpZ, 352, 68, 52, 38, -0.4) +
    organicLobeField(warpX, warpZ, 412, 108, 42, 34, 0.35) * 0.9;

  // 3) South-West Tundra Marsh Tarn connecting toward the Glacial River
  const southTundraLake =
    organicLobeField(warpX, warpZ, 78, 392, 54, 36, 0.28) +
    organicLobeField(warpX, warpZ, 128, 428, 40, 32, -0.5) * 0.85;

  const lakeField = Math.max(campEastLake, northTundraLake, southTundraLake);
  const lakeStrength = THREE.MathUtils.smoothstep(lakeField, 0.34, 0.76);
  const lakeCut = lakeStrength * 8.4;

  // Outer Perimeter Glacier Rim
  let mountainRim = 0;
  if (dist > PLAYABLE_RADIUS - 36) {
    const t = Math.min(1.9, (dist - (PLAYABLE_RADIUS - 36)) / 350);
    const ridge = ridged2D(x * 0.0046 - 3.9, z * 0.0046 + 9.2, 5);
    const crags = ridged2D(x * 0.016, z * 0.016, 3) * 32;
    mountainRim = Math.pow(t, 1.52) * (78 + ridge * 150) + t * crags;
  }

  let h =
    valleyMacro * (1 - tundraClamp * 0.42) +
    moraineDraws * (1 - tundraClamp * 0.36) +
    microSnow -
    creekCut -
    tribCut -
    lakeCut +
    glacierPeaks +
    mountainRim;

  // Relocated Mainland Base Camp in Tundra Lakes (175, 245) — natural lakeside peninsula with ZERO surrounding moat ring!
  const lx = x - YUKON_CAMP_X;
  const lz = z - YUKON_CAMP_Z;
  const dCamp = Math.hypot(lx, lz);
  if (dCamp < 68) {
    // Keep camp shoreline peninsula dry on West/North/South while sloping smoothly into Great Tundra Tarn on East (+X)
    const inHarborChannel = lx > 21.5 && Math.abs(lz) < 34;
    if (dCamp <= 23.2 && lx <= 23.5) {
      return CAMP_ELEVATION;
    }
    if (inHarborChannel && lx <= 56) {
      const tWater = THREE.MathUtils.smoothstep(lx, 23.2, 34.5);
      const tFadeLat = THREE.MathUtils.smoothstep(Math.abs(lz), 16, 34);
      const bankH = THREE.MathUtils.lerp(CAMP_ELEVATION, -3.65, tWater);
      h = THREE.MathUtils.lerp(bankH, Math.min(h, bankH), tFadeLat);
    } else if (dCamp < 44) {
      const tLand = THREE.MathUtils.smoothstep(dCamp, 23.2, 44);
      const mainlandTarget = Math.max(1.35, h);
      h = THREE.MathUtils.lerp(CAMP_ELEVATION, mainlandTarget, tLand);
    }
  }

  // Smooth elevated pads for the 3 Biome Outposts (Black Spruce Depot sits safely on natural riverbank!)
  for (let i = 0; i < YUKON_OUTPOST_PADS.length; i++) {
    const pad = YUKON_OUTPOST_PADS[i];
    const dPad = Math.hypot(x - pad.x, z - pad.z);
    if (dPad < 32) {
      const blend = THREE.MathUtils.smoothstep(dPad, 15, 32);
      h = THREE.MathUtils.lerp(pad.elev, h, blend);
    }
  }

  return h;
}

export function analyticalGroundHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): number {
  return reserveId === 'glacier_basin' ? yukonGroundHeightAt(x, z) : timberlineGroundHeightAt(x, z);
}

// ===========================================================================
// HIGH-SPEED PRE-BAKED HEIGHTFIELD CACHES (O(1) Bilinear Lookup at Runtime!)
// ===========================================================================
const FINE_GRID_HALF = 780;
const FINE_GRID_RES = 624; // 2.5m exact spacing over [-780, +780]
const FINE_GRID_STEP = (FINE_GRID_HALF * 2) / FINE_GRID_RES;

interface TerrainCache {
  fine: Float32Array;
  mesh: Float32Array;
}

const terrainCaches = new Map<ReserveId, TerrainCache>();

function getTerrainCache(reserveId: ReserveId): TerrainCache {
  let cache = terrainCaches.get(reserveId);
  if (cache) return cache;

  const fineSize = FINE_GRID_RES + 1;
  const fine = new Float32Array(fineSize * fineSize);
  for (let iz = 0; iz <= FINE_GRID_RES; iz++) {
    const wz = -FINE_GRID_HALF + iz * FINE_GRID_STEP;
    const rowOff = iz * fineSize;
    for (let ix = 0; ix <= FINE_GRID_RES; ix++) {
      const wx = -FINE_GRID_HALF + ix * FINE_GRID_STEP;
      fine[rowOff + ix] = analyticalGroundHeightAt(wx, wz, reserveId);
    }
  }

  const meshSize = TERRAIN_SEGMENTS + 1;
  const mesh = new Float32Array(meshSize * meshSize);
  const half = WORLD_SIZE * 0.5;
  const step = WORLD_SIZE / TERRAIN_SEGMENTS;
  for (let iz = 0; iz <= TERRAIN_SEGMENTS; iz++) {
    const wz = -half + iz * step;
    const rowOff = iz * meshSize;
    for (let ix = 0; ix <= TERRAIN_SEGMENTS; ix++) {
      const wx = -half + ix * step;
      mesh[rowOff + ix] = analyticalGroundHeightAt(wx, wz, reserveId);
    }
  }

  cache = { fine, mesh };
  terrainCaches.set(reserveId, cache);
  return cache;
}

export function groundHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): number {
  const camp = getCampCoords(reserveId);
  const dxCamp = x - camp.x;
  const dzCamp = z - camp.z;
  if (dxCamp * dxCamp + dzCamp * dzCamp <= 529) {
    // Exact flat 2.6m inside Base Camp plateau (radius <= 23m)
    return CAMP_ELEVATION;
  }

  if (
    x >= -FINE_GRID_HALF &&
    x < FINE_GRID_HALF &&
    z >= -FINE_GRID_HALF &&
    z < FINE_GRID_HALF
  ) {
    const cache = getTerrainCache(reserveId);
    const gx = (x + FINE_GRID_HALF) / FINE_GRID_STEP;
    const gz = (z + FINE_GRID_HALF) / FINE_GRID_STEP;
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const u = gx - ix;
    const v = gz - iz;
    const stride = FINE_GRID_RES + 1;
    const idx = iz * stride + ix;
    const h00 = cache.fine[idx];
    const h10 = cache.fine[idx + 1];
    const h01 = cache.fine[idx + stride];
    const h11 = cache.fine[idx + stride + 1];
    const h0 = h00 + (h10 - h00) * u;
    const h1 = h01 + (h11 - h01) * u;
    return h0 + (h1 - h0) * v;
  }

  return analyticalGroundHeightAt(x, z, reserveId);
}

/**
 * Exact barycentric triangle height of the rendered PlaneGeometry terrain mesh
 * so grass tufts, ferns, and feet match the visible ground triangles with zero floating gap!
 */
export function renderedTerrainHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): number {
  const cache = getTerrainCache(reserveId);
  const half = WORLD_SIZE * 0.5;
  const step = WORLD_SIZE / TERRAIN_SEGMENTS;
  const gx = THREE.MathUtils.clamp((x + half) / step, 0, TERRAIN_SEGMENTS - 0.0001);
  const gz = THREE.MathUtils.clamp((z + half) / step, 0, TERRAIN_SEGMENTS - 0.0001);
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const u = gx - ix;
  const v = gz - iz;

  const stride = TERRAIN_SEGMENTS + 1;
  const idx = iz * stride + ix;
  const h00 = cache.mesh[idx];
  const h10 = cache.mesh[idx + 1];
  const h01 = cache.mesh[idx + stride];
  const h11 = cache.mesh[idx + stride + 1];

  if (u + v <= 1) {
    return h00 + u * (h10 - h00) + v * (h01 - h00);
  }
  return h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
}

/**
 * Walkable deck height on the Base Camp East Boat Dock (Access Ramp + Main Pier + T-Head).
 */
export function dockDeckHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): number | null {
  const camp = getCampCoords(reserveId);
  const lx = x - camp.x;
  const lz = z - camp.z;
  if (lx >= 23.75 && lx <= 30.6 && Math.abs(lz) <= 1.78) {
    const t = THREE.MathUtils.clamp((lx - 23.75) / (30.6 - 23.75), 0, 1);
    return THREE.MathUtils.lerp(CAMP_ELEVATION, DOCK_SURFACE_Y, t);
  }
  if (lx >= 30.3 && lx <= 40.8 && Math.abs(lz) <= 2.0) {
    return DOCK_SURFACE_Y;
  }
  if (lx >= 38.2 && lx <= 41.0 && Math.abs(lz) <= 5.0) {
    return DOCK_SURFACE_Y;
  }
  return null;
}

export interface RopeBridgeSpec {
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  startY: number;
  endY: number;
  length: number;
  halfWidth: number;
  sagMeters: number;
  ux: number;
  uz: number;
  rx: number;
  rz: number;
  signTitle: string;
  signSubtitle: string;
}

function buildBridgeSpec(
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
  reserveId: ReserveId,
  signTitle: string,
  signSubtitle: string
): RopeBridgeSpec {
  const dx = endX - startX;
  const dz = endZ - startZ;
  const len = Math.hypot(dx, dz);
  const ux = dx / len;
  const uz = dz / len;
  const startY = renderedTerrainHeightAt(startX, startZ, reserveId) + 0.08;
  const endY = renderedTerrainHeightAt(endX, endZ, reserveId) + 0.08;
  return {
    startX,
    startZ,
    endX,
    endZ,
    startY,
    endY,
    length: len,
    halfWidth: 2.45,
    sagMeters: 1.15,
    ux,
    uz,
    rx: -uz,
    rz: ux,
    signTitle,
    signSubtitle,
  };
}

export const TIMBERLINE_ROPE_BRIDGE = buildBridgeSpec(
  -323.0,
  23.5,
  -382.0,
  -61.2,
  'timberline',
  'MAINLAND BRIDGE',
  'VEHICLES & TRAIL ACCESS'
);
export const YUKON_ROPE_BRIDGE = buildBridgeSpec(
  -316.0,
  42.0,
  -372.0,
  -28.0,
  'glacier_basin',
  'BLACK SPRUCE BRIDGE',
  'SNOWCATS · HAULERS · FOOT'
);
export const YUKON_TUNDRA_ROPE_BRIDGE = buildBridgeSpec(
  392.0,
  259.5,
  392.0,
  366.5,
  'glacier_basin',
  'TUNDRA TARN BRIDGE',
  'SNOWCATS · HAULERS · FOOT'
);

export const FOREST_ROPE_BRIDGE = TIMBERLINE_ROPE_BRIDGE;

export function getActiveBridgeSpecs(
  reserveId: ReserveId = activeTerrainReserveId
): RopeBridgeSpec[] {
  return reserveId === 'glacier_basin'
    ? [YUKON_ROPE_BRIDGE, YUKON_TUNDRA_ROPE_BRIDGE]
    : [TIMBERLINE_ROPE_BRIDGE];
}

export function getActiveBridgeSpec(reserveId: ReserveId = activeTerrainReserveId): RopeBridgeSpec {
  return getActiveBridgeSpecs(reserveId)[0];
}

export function ropeBridgeSpecCenterYAtT(spec: RopeBridgeSpec, t: number): number {
  const ct = THREE.MathUtils.clamp(t, 0, 1);
  const base = THREE.MathUtils.lerp(spec.startY, spec.endY, ct);
  const sag = spec.sagMeters * Math.pow(Math.sin(Math.PI * ct), 1.1);
  return base - sag;
}

export function ropeBridgeCenterYAtT(
  t: number,
  reserveId: ReserveId = activeTerrainReserveId
): number {
  return ropeBridgeSpecCenterYAtT(getActiveBridgeSpec(reserveId), t);
}

/**
 * Walkable deck height on any active Suspension Rope Bridge in the reserve.
 */
export function ropeBridgeDeckHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): number | null {
  const specs = getActiveBridgeSpecs(reserveId);
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const vx = x - spec.startX;
    const vz = z - spec.startZ;
    const s = vx * spec.ux + vz * spec.uz;
    const lat = Math.abs(-vx * spec.uz + vz * spec.ux);
    if (lat > spec.halfWidth || s < -1.8 || s > spec.length + 1.8) {
      continue;
    }
    if (s < 0) {
      const tRamp = THREE.MathUtils.clamp((s + 1.8) / 1.8, 0, 1);
      const gy = renderedTerrainHeightAt(x, z, reserveId);
      return THREE.MathUtils.lerp(gy, spec.startY, tRamp);
    }
    if (s > spec.length) {
      const tRamp = THREE.MathUtils.clamp((spec.length + 1.8 - s) / 1.8, 0, 1);
      const gy = renderedTerrainHeightAt(x, z, reserveId);
      return THREE.MathUtils.lerp(gy, spec.endY, tRamp);
    }
    return ropeBridgeSpecCenterYAtT(spec, s / spec.length);
  }
  return null;
}

/**
 * Keeps trees, rocks, logs, shrubs, and grass clear of all Suspension Rope Bridges & approaches.
 */
export function isPointNearForestBridge(
  x: number,
  z: number,
  margin = 5.5,
  reserveId: ReserveId = activeTerrainReserveId
): boolean {
  const specs = getActiveBridgeSpecs(reserveId);
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const vx = x - spec.startX;
    const vz = z - spec.startZ;
    const s = vx * spec.ux + vz * spec.uz;
    if (s < -margin - 2 || s > spec.length + margin + 2) continue;
    const lat = Math.abs(-vx * spec.uz + vz * spec.ux);
    if (lat <= spec.halfWidth + margin) return true;
  }
  return false;
}

/**
 * Combined walkable ground height (Base Camp Boat Dock & Active Rope Bridge take priority over water underneath!)
 */
export function walkableHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): { y: number; onDock: boolean } {
  const gy = renderedTerrainHeightAt(x, z, reserveId);
  const dockY = dockDeckHeightAt(x, z, reserveId);
  if (dockY !== null && dockY >= gy - 0.08) {
    return { y: dockY, onDock: true };
  }
  const bridgeY = ropeBridgeDeckHeightAt(x, z, reserveId);
  if (bridgeY !== null && bridgeY >= gy - 0.1) {
    return { y: bridgeY, onDock: true };
  }
  return { y: gy, onDock: false };
}

export function walkableNormalAt(
  x: number,
  z: number,
  out = new THREE.Vector3(),
  reserveId: ReserveId = activeTerrainReserveId
): THREE.Vector3 {
  if (
    ropeBridgeDeckHeightAt(x, z, reserveId) !== null ||
    dockDeckHeightAt(x, z, reserveId) !== null
  ) {
    const e = 0.85;
    const hL = walkableHeightAt(x - e, z, reserveId).y;
    const hR = walkableHeightAt(x + e, z, reserveId).y;
    const hD = walkableHeightAt(x, z - e, reserveId).y;
    const hU = walkableHeightAt(x, z + e, reserveId).y;
    out.set(hL - hR, 2 * e, hD - hU).normalize();
    return out;
  }
  return groundNormalAt(x, z, out, reserveId);
}

export function groundNormalAt(
  x: number,
  z: number,
  out = new THREE.Vector3(),
  reserveId: ReserveId = activeTerrainReserveId
): THREE.Vector3 {
  const e = 1.1;
  const hL = groundHeightAt(x - e, z, reserveId);
  const hR = groundHeightAt(x + e, z, reserveId);
  const hD = groundHeightAt(x, z - e, reserveId);
  const hU = groundHeightAt(x, z + e, reserveId);
  out.set(hL - hR, 2 * e, hD - hU).normalize();
  return out;
}

export function isWaterAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): boolean {
  return groundHeightAt(x, z, reserveId) < CREEK_WATER_LEVEL - 0.12;
}

export function createTerrain(
  materials: MaterialLibrary,
  reserveId: ReserveId = activeTerrainReserveId
): {
  terrainMesh: THREE.Mesh;
  waterMesh: THREE.Mesh;
  dispose: () => void;
} {
  const cache = getTerrainCache(reserveId);
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, cache.mesh[i]);
  }
  geo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(geo, materials.terrain);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'terrain';

  const waterGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 54, 54);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, materials.water);
  waterMesh.position.y = CREEK_WATER_LEVEL;
  waterMesh.receiveShadow = true;

  return {
    terrainMesh,
    waterMesh,
    dispose: () => {
      geo.dispose();
      waterGeo.dispose();
    },
  };
}
