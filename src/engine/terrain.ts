import * as THREE from 'three';
import { BiomeId, ReserveId } from '../types/game';
import { MaterialLibrary } from './materials';
import { THUNDERHEAD_WATCHTOWERS } from './watchtowersData';

// Standard reserve scale (2,600m x 2,600m total = 6.76 km^2, 680m playable radius)
// Thunderhead Peaks is 4x playable area (5,200m x 5,200m total = 27.04 km^2, 1360m playable radius)
export const WORLD_SIZE = 2600;
export const TERRAIN_SEGMENTS = 240;
export const PLAYABLE_RADIUS = 680;
export const THUNDERHEAD_WORLD_SIZE = 5200;
export const THUNDERHEAD_TERRAIN_SEGMENTS = 320;
export const THUNDERHEAD_PLAYABLE_RADIUS = 1360;

export const CREEK_WATER_LEVEL = -1.35;
export const DOCK_DECK_Y = CREEK_WATER_LEVEL + 0.72; // -0.63m pier plank center
export const DOCK_SURFACE_Y = DOCK_DECK_Y + 0.09; // -0.54m walkable top deck surface

// Watchtower structural constants shared with watchtowers.ts
export const WATCHTOWER_DECK_HEIGHT = 9.2;
export const WATCHTOWER_DECK_HALF = 3.0;

// Base Camp coordinates per reserve
export const CAMP_X = 0;
export const CAMP_Z = 0;
export const YUKON_CAMP_X = 175;
export const YUKON_CAMP_Z = 245;
export const TIAN_SHAN_CAMP_X = -32;
export const TIAN_SHAN_CAMP_Z = 50;
// Thunderhead Peaks Base Camp sits on the West Mainland Coast overlooking Giant Central Lake (+X)
export const THUNDERHEAD_CAMP_X = -265;
export const THUNDERHEAD_CAMP_Z = 0;
export const CAMP_ELEVATION = 2.6;
export const CENTER_ISLAND_RADIUS = 29;
export const CENTER_LAKE_OUTER = 82;
export const THUNDERHEAD_LAKE_RADIUS = 246;

let activeTerrainReserveId: ReserveId = 'timberline';

export function setActiveTerrainReserve(id: ReserveId): void {
  activeTerrainReserveId = id;
}

export function getActiveTerrainReserve(): ReserveId {
  return activeTerrainReserveId;
}

export function getWorldSize(reserveId: ReserveId = activeTerrainReserveId): number {
  return reserveId === 'thunderhead_peaks' ? THUNDERHEAD_WORLD_SIZE : WORLD_SIZE;
}

export function getTerrainSegments(reserveId: ReserveId = activeTerrainReserveId): number {
  return reserveId === 'thunderhead_peaks' ? THUNDERHEAD_TERRAIN_SEGMENTS : TERRAIN_SEGMENTS;
}

export function getPlayableRadius(reserveId: ReserveId = activeTerrainReserveId): number {
  return reserveId === 'thunderhead_peaks' ? THUNDERHEAD_PLAYABLE_RADIUS : PLAYABLE_RADIUS;
}

export function getCampCoords(
  reserveId: ReserveId = activeTerrainReserveId
): { x: number; z: number; elev: number } {
  if (reserveId === 'thunderhead_peaks') {
    return { x: THUNDERHEAD_CAMP_X, z: THUNDERHEAD_CAMP_Z, elev: CAMP_ELEVATION };
  }
  if (reserveId === 'glacier_basin') {
    return { x: YUKON_CAMP_X, z: YUKON_CAMP_Z, elev: CAMP_ELEVATION };
  }
  if (reserveId === 'tian_shan') {
    return { x: TIAN_SHAN_CAMP_X, z: TIAN_SHAN_CAMP_Z, elev: CAMP_ELEVATION };
  }
  return { x: CAMP_X, z: CAMP_Z, elev: CAMP_ELEVATION };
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

export const TIAN_SHAN_OUTPOST_PADS: Array<{ id: string; x: number; z: number; elev: number }> = [
  { id: 'plains_camp', x: 350, z: 245, elev: 5.6 },
  { id: 'forest_camp', x: -312, z: 48, elev: 4.8 },
  { id: 'mountain_camp', x: -110, z: -350, elev: 19.5 },
];

export const THUNDERHEAD_OUTPOST_PADS: Array<{ id: string; x: number; z: number; elev: number }> = [
  { id: 'th_hilly_treed', x: -640, z: 40, elev: 15.0 },
  { id: 'th_snowy_treed', x: -30, z: -700, elev: 18.5 },
  { id: 'th_hilly_barren', x: 650, z: 35, elev: 17.5 },
  { id: 'th_snowy_barren', x: -20, z: 720, elev: 20.5 },
];

export function getOutpostPadCoords(
  reserveId: ReserveId = activeTerrainReserveId
): Array<{ id: string; x: number; z: number; elev: number }> {
  if (reserveId === 'thunderhead_peaks') return THUNDERHEAD_OUTPOST_PADS;
  if (reserveId === 'tian_shan') return TIAN_SHAN_OUTPOST_PADS;
  return reserveId === 'glacier_basin' ? YUKON_OUTPOST_PADS : TIMBERLINE_OUTPOST_PADS;
}

export const OUTPOST_PAD_COORDS = TIMBERLINE_OUTPOST_PADS;

/**
 * Splits each reserve into clear geographical biomes:
 * - Thunderhead Peaks: 4 mountain biomes radiating around Giant Central Lake:
 *   - West (x <= -|z|): 'hilly_treed' (Hilly Timberlands — includes Coastal Base Camp)
 *   - North (z < -|x|): 'snowy_treed' (Snowy Boreal Ridges)
 *   - East (x >= |z|): 'hilly_barren' (Barren Rocky Crags)
 *   - South (z > |x|): 'snowy_barren' (Glacier Spires)
 */
export function getBiomeAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): BiomeId {
  if (reserveId === 'thunderhead_peaks') {
    if (x <= -Math.abs(z)) return 'hilly_treed';
    if (z < -Math.abs(x)) return 'snowy_treed';
    if (x >= Math.abs(z)) return 'hilly_barren';
    return 'snowy_barren';
  }
  if (reserveId === 'tian_shan') {
    if (z < -145) return 'mountains';
    if (z > 175 || (x > 135 && z >= -145)) return 'plains';
    return 'forest';
  }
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
  if (reserveId === 'thunderhead_peaks') {
    return 0;
  }
  if (reserveId === 'tian_shan') {
    return Math.sin(z * 0.0068) * 85 + Math.cos(z * 0.0031) * 40 - 55;
  }
  if (reserveId === 'glacier_basin') {
    return Math.cos(z * 0.0072) * 108 + Math.sin(z * 0.0038) * 34 - 22;
  }
  return Math.sin(z * 0.0085) * 95 + Math.cos(z * 0.0034) * 32 - 32;
}

/**
 * Computes lateral distance from Thunderhead Peaks' 3 river valleys radiating from the Giant Central Lake:
 * - NW River (x < 0, z < 0, diagonal (-1, -1)) between hilly_treed & snowy_treed
 * - NE River (x > 0, z < 0, diagonal (+1, -1)) between snowy_treed & hilly_barren
 * - SE River (x > 0, z > 0, diagonal (+1, +1)) between hilly_barren & snowy_barren
 * Note: SW quadrant (x < 0, z > 0) intentionally has NO river so hilly_treed & snowy_barren join cleanly!
 */
export function thunderheadNearestRiverDistance(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < 215 || r > 1340) return 9999;

  const invSqrt2 = Math.SQRT1_2;
  let minDist = 9999;

  // Bridge centers sit at (-320,-320), (320,-320), (320,320) -> along-ray s ≈ 452.5m
  const bridgeEase = (s: number) => Math.exp(-Math.pow((s - 452.5) / 55, 2));

  // NW River: ray (-1, -1)/sqrt(2), perpendicular (-1, 1)/sqrt(2)
  if (x < 60 && z < 60) {
    const s = (-x - z) * invSqrt2;
    if (s > 210) {
      const wobble =
        Math.sin(s * 0.0115 + 0.4) * 18 * (1 - bridgeEase(s) * 0.96);
      const lat = Math.abs((-x + z) * invSqrt2 - wobble);
      if (lat < minDist) minDist = lat;
    }
  }

  // NE River: ray (+1, -1)/sqrt(2), perpendicular (+1, +1)/sqrt(2)
  if (x > -60 && z < 60) {
    const s = (x - z) * invSqrt2;
    if (s > 210) {
      const wobble =
        Math.sin(s * 0.0108 - 0.7) * 19 * (1 - bridgeEase(s) * 0.96);
      const lat = Math.abs((x + z) * invSqrt2 - wobble);
      if (lat < minDist) minDist = lat;
    }
  }

  // SE River: ray (+1, +1)/sqrt(2), perpendicular (-1, +1)/sqrt(2)
  if (x > -60 && z > -60) {
    const s = (x + z) * invSqrt2;
    if (s > 210) {
      const wobble =
        Math.cos(s * 0.0112 + 0.3) * 17 * (1 - bridgeEase(s) * 0.96);
      const lat = Math.abs((-x + z) * invSqrt2 - wobble);
      if (lat < minDist) minDist = lat;
    }
  }

  return minDist;
}

function yukonWestTributaryZAt(x: number): number {
  const dx = x + 344;
  return -dx * 0.85 + 7 + Math.sin(dx * 0.015) * 20;
}

function tianShanWestTributaryXAt(z: number): number {
  const dz = z - 48;
  return -381 + Math.sin(dz * 0.0115) * 32 + (Math.cos(dz * 0.0062) - 1) * 14;
}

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
    valleyMacro * (1 - plainsClamp * 0.45) +
    ridgeDraws * (1 - plainsClamp * 0.38) +
    microUndulation -
    creekCut +
    mtnRidges +
    mountainRim;

  // Broad forested Base Camp Peninsula connecting seamlessly north into the mainland
  // (replaces legacy circular starter island & moat ring) while keeping the East Harbor Cove open for boats.
  const ax = 0;
  const az = 10;
  const bx = 18;
  const bz = -145;
  const abx = bx - ax;
  const abz = bz - az;
  const abLenSq = abx * abx + abz * abz;
  const tSpine = THREE.MathUtils.clamp(((x - ax) * abx + (z - az) * abz) / abLenSq, 0, 1);
  const spineX = ax + abx * tSpine;
  const spineZ = az + abz * tSpine;
  const dSpine = Math.hypot(x - spineX, z - spineZ);
  const shoreWarp = fbm2D(x * 0.015 + 2.3, z * 0.015 - 4.1, 2) * 14.0;
  const penRadius = THREE.MathUtils.lerp(96, 112, tSpine);
  const penDist = dSpine + shoreWarp;

  if (penDist < penRadius + 24) {
    const penRelief =
      2.55 +
      fbm2D(x * 0.015 + 1.1, z * 0.015 + 2.9, 3) * 1.35 +
      ridgeDraws * 0.42 +
      microUndulation;
    const campBlend = THREE.MathUtils.smoothstep(dist, 23.2, 46);
    const penSurface = THREE.MathUtils.lerp(
      CAMP_ELEVATION,
      Math.max(penRelief, h),
      campBlend
    );
    const tCoast = THREE.MathUtils.smoothstep(penDist, penRadius - 22, penRadius + 22);
    const coastTarget =
      penDist < penRadius - 22 ? penSurface : THREE.MathUtils.lerp(penSurface, h, tCoast);
    h = Math.max(h, coastTarget);
  }

  // Base Camp East Harbor Cove & Boat Channel (dock at x=23.75..41, moored vessels at x=35.6..43.4)
  if (x > 21.5 && Math.abs(z) < 34 && x <= 148) {
    const tWater = THREE.MathUtils.smoothstep(x, 23.2, 34.5);
    const tFadeLat = THREE.MathUtils.smoothstep(Math.abs(z), 16, 34);
    const tEndFade = 1 - THREE.MathUtils.smoothstep(x, 112, 148);
    const bankH = THREE.MathUtils.lerp(CAMP_ELEVATION, -3.65, tWater);
    const bayTarget = THREE.MathUtils.lerp(bankH, Math.min(h, bankH), tFadeLat);
    h = THREE.MathUtils.lerp(h, Math.min(h, bayTarget), tEndFade);
  }

  if (dist <= 23.2 && x <= 23.5) {
    return CAMP_ELEVATION;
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

function yukonGroundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  const valleyMacro = fbm2D(x * 0.0036 + 11.4, z * 0.0036 + 7.2, 4) * 15.0;
  const moraineDraws = fbm2D(x * 0.0125 + 4.1, z * 0.0125 - 3.8, 3) * 3.4;
  const microSnow = fbm2D(x * 0.045 - 2.3, z * 0.045 + 6.4, 2) * 0.6;

  const tundraT =
    THREE.MathUtils.smoothstep(z, 110, 225) * 0.68 +
    THREE.MathUtils.smoothstep(x, 85, 200) * THREE.MathUtils.smoothstep(z, -200, -90) * 0.68;
  const tundraClamp = Math.min(1, tundraT);

  const glacierT = THREE.MathUtils.smoothstep(-z, 120, 250);
  const glacierPeaks = glacierT * (ridged2D(x * 0.0074 - 5.1, z * 0.0074 + 3.4, 4) * 46 + 14);

  const creekCenterX = creekCenterXAt(z, 'glacier_basin') + fbm2D(x * 0.011, z * 0.011, 2) * 9;
  const distToCreek = Math.abs(x - creekCenterX);
  const creekStrength = (1 - glacierT * 0.72) * (1 - tundraClamp * 0.22);
  const creekCut = Math.exp(-(distToCreek * distToCreek) / (2 * 23 * 23)) * 8.6 * creekStrength;

  const tribMask =
    THREE.MathUtils.smoothstep(x, -510, -430) *
    (1 - THREE.MathUtils.smoothstep(x, -210, -135));
  const tribZ = yukonWestTributaryZAt(x) + fbm2D(x * 0.014 + 3.1, z * 0.014 - 2.4, 2) * 7.5;
  const distToTrib = Math.abs(z - tribZ) * 0.75;
  const tribCut =
    Math.exp(-(distToTrib * distToTrib) / (2 * 18.5 * 18.5)) * 8.8 * tribMask;

  const warpX = x + fbm2D(x * 0.0075 + 2.8, z * 0.0075 - 5.3, 2) * 26;
  const warpZ = z + fbm2D(x * 0.0075 - 6.1, z * 0.0075 + 4.4, 2) * 26;

  const campEastLake =
    organicLobeField(warpX, warpZ, 260, 248, 56, 46, 0.35) +
    organicLobeField(warpX, warpZ, 304, 306, 52, 40, -0.45) * 0.92 +
    organicLobeField(warpX, warpZ, 286, 178, 44, 38, 0.55) * 0.85 +
    organicLobeField(warpX, warpZ, 232, 326, 40, 32, -0.22) * 0.78;

  const northTundraLake =
    organicLobeField(warpX, warpZ, 352, 68, 52, 38, -0.4) +
    organicLobeField(warpX, warpZ, 412, 108, 42, 34, 0.35) * 0.9;

  const southTundraLake =
    organicLobeField(warpX, warpZ, 78, 392, 54, 36, 0.28) +
    organicLobeField(warpX, warpZ, 128, 428, 40, 32, -0.5) * 0.85;

  const lakeField = Math.max(campEastLake, northTundraLake, southTundraLake);
  const lakeStrength = THREE.MathUtils.smoothstep(lakeField, 0.34, 0.76);
  const lakeCut = lakeStrength * 8.4;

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

  const lx = x - YUKON_CAMP_X;
  const lz = z - YUKON_CAMP_Z;
  const dCamp = Math.hypot(lx, lz);
  if (dCamp < 68) {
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

function tianShanGroundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  const macroSteppe = fbm2D(x * 0.0031 + 4.2, z * 0.0031 - 1.8, 4) * 14.8;
  const terraceDraws = fbm2D(x * 0.0125 - 2.8, z * 0.0125 + 3.9, 3) * 3.4;
  const microSilk = fbm2D(x * 0.045 + 1.2, z * 0.045 - 0.9, 2) * 0.55;

  const steppeT =
    THREE.MathUtils.smoothstep(z, 120, 230) * 0.65 +
    THREE.MathUtils.smoothstep(x, 85, 200) * THREE.MathUtils.smoothstep(z, -210, -100) * 0.65;
  const steppeClamp = Math.min(1, steppeT);

  const mtnT = THREE.MathUtils.smoothstep(-z, 125, 260);
  const mtnClamp = Math.min(1, mtnT);

  const rawPeaks =
    ridged2D(x * 0.0062 + 5.1, z * 0.0062 - 3.4, 5) * 44 +
    ridged2D(x * 0.018 - 1.7, z * 0.018 + 2.3, 3) * 14.5 +
    12.0;
  const terraceStep = Math.sin(rawPeaks * 0.38) * 1.6;
  const peaksHeight = mtnClamp * (rawPeaks + terraceStep);

  const riverCenterX = creekCenterXAt(z, 'tian_shan') + fbm2D(x * 0.011, z * 0.011, 2) * 7.5;
  const distToRiver = Math.abs(x - riverCenterX);
  const riverStrength = 1 - mtnClamp * 0.72;
  const riverCut = Math.exp(-(distToRiver * distToRiver) / (2 * 22 * 22)) * 8.6 * riverStrength;

  const bridgeEase = Math.exp(-((x + 381) * (x + 381) + (z - 48) * (z - 48)) / (2 * 38 * 38));
  const tribWobble = fbm2D(x * 0.014 + 2.3, z * 0.014 - 1.9, 2) * 6.5 * (1 - bridgeEase * 0.9);
  const tribMask =
    THREE.MathUtils.smoothstep(z, -225, -130) *
    (1 - THREE.MathUtils.smoothstep(z, 315, 435));
  const tribX = tianShanWestTributaryXAt(z) + tribWobble;
  const distToTrib = Math.abs(x - tribX);
  const tribCut = Math.exp(-(distToTrib * distToTrib) / (2 * 16.5 * 16.5)) * 8.6 * tribMask;

  let mountainRim = 0;
  if (dist > PLAYABLE_RADIUS - 36) {
    const t = Math.min(1.9, (dist - (PLAYABLE_RADIUS - 36)) / 350);
    const ridge = ridged2D(x * 0.0044 + 6.1, z * 0.0044 - 7.5, 5);
    const crags = ridged2D(x * 0.015, z * 0.015, 3) * 30;
    mountainRim = Math.pow(t, 1.55) * (82 + ridge * 160) + t * crags;
  }

  let h =
    macroSteppe * (1 - steppeClamp * 0.42) +
    terraceDraws * (1 - steppeClamp * 0.34) +
    microSilk -
    riverCut -
    tribCut +
    peaksHeight +
    mountainRim;

  if (distToRiver < 22 && mtnClamp < 0.45) {
    const riverBedT = (1 - THREE.MathUtils.smoothstep(distToRiver, 9, 22)) * (1 - mtnClamp / 0.45);
    h = THREE.MathUtils.lerp(h, Math.min(h, -3.45), riverBedT);
  }
  if (distToTrib < 19 && tribMask > 0.05) {
    const tribBedT = (1 - THREE.MathUtils.smoothstep(distToTrib, 7.5, 19)) * tribMask;
    h = THREE.MathUtils.lerp(h, Math.min(h, -3.45), tribBedT);
  }

  const lx = x - TIAN_SHAN_CAMP_X;
  const lz = z - TIAN_SHAN_CAMP_Z;
  const dCamp = Math.hypot(lx, lz);
  if (dCamp < 68) {
    const inHarborChannel = lx > 21.5 && Math.abs(lz) < 32;
    if (dCamp <= 23.2 && lx <= 23.5) {
      return CAMP_ELEVATION;
    }
    if (inHarborChannel && lx <= 56) {
      const tWater = THREE.MathUtils.smoothstep(lx, 23.5, 34.5);
      const tFadeLat = THREE.MathUtils.smoothstep(Math.abs(lz), 16, 32);
      const bankH = THREE.MathUtils.lerp(CAMP_ELEVATION, -3.65, tWater);
      h = THREE.MathUtils.lerp(bankH, Math.min(h, bankH), tFadeLat);
    } else if (dCamp < 44 && lx <= 24) {
      const tLand = THREE.MathUtils.smoothstep(dCamp, 23.2, 44);
      const mainlandTarget = Math.max(1.85, h);
      h = THREE.MathUtils.lerp(CAMP_ELEVATION, mainlandTarget, tLand);
    }
  }

  for (let i = 0; i < TIAN_SHAN_OUTPOST_PADS.length; i++) {
    const pad = TIAN_SHAN_OUTPOST_PADS[i];
    const dPad = Math.hypot(x - pad.x, z - pad.z);
    if (dPad < 32) {
      const blend = THREE.MathUtils.smoothstep(dPad, 15, 32);
      h = THREE.MathUtils.lerp(pad.elev, h, blend);
    }
  }

  return h;
}

/**
 * Computes raw un-flattened alpine heightfield for Thunderhead Peaks (4x playable scale, steep crags).
 */
function thunderheadRawAlpineHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  // Broad mountain range ribs + sharp alpine ridges + jagged granite talus
  const macroHills = fbm2D(x * 0.0018 + 3.4, z * 0.0018 - 6.1, 4) * 28.0;
  const steepRidges = ridged2D(x * 0.0044 - 2.7, z * 0.0044 + 4.3, 5) * 62.0;
  const fineCrags = ridged2D(x * 0.0125 + 1.1, z * 0.0125 - 3.5, 3) * 18.5;
  const talusMicro = fbm2D(x * 0.038 - 0.9, z * 0.038 + 2.2, 2) * 1.6;

  // Barren quadrants (East hilly_barren & South snowy_barren) tower slightly steeper/rockier
  const barrenWeight = THREE.MathUtils.smoothstep(x - z * 0.05, -140, 180) * 0.55 +
    THREE.MathUtils.smoothstep(z - x * 0.05, -140, 180) * 0.55;
  const radialRamp = THREE.MathUtils.smoothstep(dist, 240, 920);
  const mountainBody =
    (macroHills + 16.0) +
    radialRamp * (steepRidges * (0.78 + barrenWeight * 0.34) + fineCrags * (0.65 + barrenWeight * 0.4)) +
    talusMicro;

  // Giant Central Lake (r ~ 246m, organic shoreline ripple outside West Coast harbor)
  const shoreWarp = fbm2D(x * 0.012 + 5.2, z * 0.012 - 2.1, 2) * 16.0;
  const effectiveLakeDist = dist + shoreWarp;
  let h = mountainBody;

  if (effectiveLakeDist < THUNDERHEAD_LAKE_RADIUS + 46) {
    if (effectiveLakeDist < THUNDERHEAD_LAKE_RADIUS - 18) {
      h = -5.2;
    } else {
      const tShore = THREE.MathUtils.smoothstep(
        effectiveLakeDist,
        THUNDERHEAD_LAKE_RADIUS - 18,
        THUNDERHEAD_LAKE_RADIUS + 46
      );
      h = THREE.MathUtils.lerp(-5.2, Math.max(2.0, mountainBody), tShore);
    }
  }

  // Three outward-flowing Rivers (NW, NE, SE) connecting Giant Central Lake across the mountain valleys
  const riverDist = thunderheadNearestRiverDistance(x, z);
  if (riverDist < 42 && dist >= THUNDERHEAD_LAKE_RADIUS - 20) {
    const canyonCut = Math.exp(-(riverDist * riverDist) / (2 * 20 * 20)) * (mountainBody + 14.0);
    h -= canyonCut;
    if (riverDist < 19.5) {
      const channelT = 1 - THREE.MathUtils.smoothstep(riverDist, 10, 19.5);
      h = THREE.MathUtils.lerp(h, Math.min(h, -3.7), channelT);
    }
  }

  // Towering outer Sovereign Alpine Rim beyond playable boundary (r = 1360)
  if (dist > THUNDERHEAD_PLAYABLE_RADIUS - 48) {
    const t = Math.min(2.1, (dist - (THUNDERHEAD_PLAYABLE_RADIUS - 48)) / 520);
    const rimRidge = ridged2D(x * 0.0032 + 7.1, z * 0.0032 - 5.4, 5);
    const rimCrag = ridged2D(x * 0.011, z * 0.011, 3) * 48;
    h += Math.pow(t, 1.5) * (145 + rimRidge * 240) + t * rimCrag;
  }

  return h;
}

// Compute watchtower plateau heights once lazily without circular terrain recursion
const WATCHTOWER_BASE_Y_CACHE = new Map<string, number>();

export function getWatchtowerGroundY(watchtowerId: string): number {
  const cached = WATCHTOWER_BASE_Y_CACHE.get(watchtowerId);
  if (cached !== undefined) return cached;
  const wt = THUNDERHEAD_WATCHTOWERS.find((w) => w.id === watchtowerId);
  if (!wt) return 12;
  const base = Math.max(5.5, thunderheadRawAlpineHeightAt(wt.x, wt.z));
  WATCHTOWER_BASE_Y_CACHE.set(watchtowerId, base);
  return base;
}

function thunderheadGroundHeightAt(x: number, z: number): number {
  let h = thunderheadRawAlpineHeightAt(x, z);

  // Coastal Mainland Base Camp at (-265, 0) — dry continental coast on West, harbor opening East (+X) into Giant Central Lake
  const lx = x - THUNDERHEAD_CAMP_X;
  const lz = z - THUNDERHEAD_CAMP_Z;
  const dCamp = Math.hypot(lx, lz);
  if (dCamp < 72) {
    const inHarborChannel = lx > 21.5 && Math.abs(lz) < 34;
    if (dCamp <= 23.2 && lx <= 23.5) {
      return CAMP_ELEVATION;
    }
    if (inHarborChannel && lx <= 58) {
      const tWater = THREE.MathUtils.smoothstep(lx, 23.2, 34.5);
      const tFadeLat = THREE.MathUtils.smoothstep(Math.abs(lz), 16, 34);
      const bankH = THREE.MathUtils.lerp(CAMP_ELEVATION, -3.75, tWater);
      h = THREE.MathUtils.lerp(bankH, Math.min(h, bankH), tFadeLat);
    } else if (dCamp < 52 && lx <= 24.5) {
      const tLand = THREE.MathUtils.smoothstep(dCamp, 23.2, 52);
      const mainlandTarget = Math.max(2.6, h);
      h = THREE.MathUtils.lerp(CAMP_ELEVATION, mainlandTarget, tLand);
    }
  }

  // Smooth elevated stone pads for all 4 Thunderhead Biome Outposts
  for (let i = 0; i < THUNDERHEAD_OUTPOST_PADS.length; i++) {
    const pad = THUNDERHEAD_OUTPOST_PADS[i];
    const dPad = Math.hypot(x - pad.x, z - pad.z);
    if (dPad < 36) {
      const blend = THREE.MathUtils.smoothstep(dPad, 16, 36);
      h = THREE.MathUtils.lerp(pad.elev, h, blend);
    }
  }

  // Smooth flat foundation plateaus for all 8 Thunderhead Watchtowers
  for (let i = 0; i < THUNDERHEAD_WATCHTOWERS.length; i++) {
    const wt = THUNDERHEAD_WATCHTOWERS[i];
    const dWt = Math.hypot(x - wt.x, z - wt.z);
    if (dWt < 22) {
      const wtElev = getWatchtowerGroundY(wt.id);
      const blend = THREE.MathUtils.smoothstep(dWt, 10.5, 22);
      h = THREE.MathUtils.lerp(wtElev, h, blend);
    }
  }

  return h;
}

export function analyticalGroundHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId
): number {
  if (reserveId === 'thunderhead_peaks') return thunderheadGroundHeightAt(x, z);
  if (reserveId === 'tian_shan') return tianShanGroundHeightAt(x, z);
  return reserveId === 'glacier_basin' ? yukonGroundHeightAt(x, z) : timberlineGroundHeightAt(x, z);
}

// ===========================================================================
// HIGH-SPEED PRE-BAKED HEIGHTFIELD CACHES (Per-Reserve O(1) Bilinear Lookup!)
// ===========================================================================
interface TerrainCache {
  fine: Float32Array;
  mesh: Float32Array;
  fineHalf: number;
  fineRes: number;
  fineStep: number;
  worldSize: number;
  segments: number;
}

const terrainCaches = new Map<ReserveId, TerrainCache>();

function getTerrainCache(reserveId: ReserveId): TerrainCache {
  let cache = terrainCaches.get(reserveId);
  if (cache) return cache;

  const isThunderhead = reserveId === 'thunderhead_peaks';
  const fineHalf = isThunderhead ? 1480 : 780;
  const fineRes = isThunderhead ? 740 : 624; // 4.0m exact spacing for Thunderhead, 2.5m for standard reserves
  const fineStep = (fineHalf * 2) / fineRes;
  const worldSize = getWorldSize(reserveId);
  const segments = getTerrainSegments(reserveId);

  const fineSize = fineRes + 1;
  const fine = new Float32Array(fineSize * fineSize);
  for (let iz = 0; iz <= fineRes; iz++) {
    const wz = -fineHalf + iz * fineStep;
    const rowOff = iz * fineSize;
    for (let ix = 0; ix <= fineRes; ix++) {
      const wx = -fineHalf + ix * fineStep;
      fine[rowOff + ix] = analyticalGroundHeightAt(wx, wz, reserveId);
    }
  }

  const meshSize = segments + 1;
  const mesh = new Float32Array(meshSize * meshSize);
  const half = worldSize * 0.5;
  const step = worldSize / segments;
  for (let iz = 0; iz <= segments; iz++) {
    const wz = -half + iz * step;
    const rowOff = iz * meshSize;
    for (let ix = 0; ix <= segments; ix++) {
      const wx = -half + ix * step;
      mesh[rowOff + ix] = analyticalGroundHeightAt(wx, wz, reserveId);
    }
  }

  cache = { fine, mesh, fineHalf, fineRes, fineStep, worldSize, segments };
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
  if (dxCamp * dxCamp + dzCamp * dzCamp <= 529 && dxCamp <= 23.2) {
    return CAMP_ELEVATION;
  }

  const cache = getTerrainCache(reserveId);
  if (
    x >= -cache.fineHalf &&
    x < cache.fineHalf &&
    z >= -cache.fineHalf &&
    z < cache.fineHalf
  ) {
    const gx = (x + cache.fineHalf) / cache.fineStep;
    const gz = (z + cache.fineHalf) / cache.fineStep;
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const u = gx - ix;
    const v = gz - iz;
    const stride = cache.fineRes + 1;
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
  const half = cache.worldSize * 0.5;
  const step = cache.worldSize / cache.segments;
  const gx = THREE.MathUtils.clamp((x + half) / step, 0, cache.segments - 0.0001);
  const gz = THREE.MathUtils.clamp((z + half) / step, 0, cache.segments - 0.0001);
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const u = gx - ix;
  const v = gz - iz;

  const stride = cache.segments + 1;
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
  signSubtitle: string,
  sagMeters = 1.15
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
    sagMeters,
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
export const TIAN_SHAN_JADE_ROPE_BRIDGE = buildBridgeSpec(
  -338.0,
  48.0,
  -424.0,
  48.0,
  'tian_shan',
  'BAMBOO CROSSING BRIDGE',
  'SAFARI ROVERS · VEHICLES · FOOT'
);

// 3 River Bridges crossing NW, NE, and SE rivers in Thunderhead Peaks
// (SW biome border connects Hilly Timberlands <-> Glacier Spires overland without a river!)
export const THUNDERHEAD_NW_BRIDGE = buildBridgeSpec(
  -351.0,
  -289.0,
  -289.0,
  -351.0,
  'thunderhead_peaks',
  'TIMBER-BOREAL CROSSING',
  'ROCKBOUNCERS · TRUCKS · FOOT',
  0.95
);
export const THUNDERHEAD_NE_BRIDGE = buildBridgeSpec(
  289.0,
  -351.0,
  351.0,
  -289.0,
  'thunderhead_peaks',
  'FROST-CRAG CROSSING',
  'ROCKBOUNCERS · TRUCKS · FOOT',
  0.95
);
export const THUNDERHEAD_SE_BRIDGE = buildBridgeSpec(
  351.0,
  289.0,
  289.0,
  351.0,
  'thunderhead_peaks',
  'GORGE-GLACIER CROSSING',
  'ROCKBOUNCERS · TRUCKS · FOOT',
  0.95
);

export const FOREST_ROPE_BRIDGE = TIMBERLINE_ROPE_BRIDGE;

export function getActiveBridgeSpecs(
  reserveId: ReserveId = activeTerrainReserveId
): RopeBridgeSpec[] {
  if (reserveId === 'thunderhead_peaks') {
    return [THUNDERHEAD_NW_BRIDGE, THUNDERHEAD_NE_BRIDGE, THUNDERHEAD_SE_BRIDGE];
  }
  if (reserveId === 'tian_shan') {
    return [TIAN_SHAN_JADE_ROPE_BRIDGE];
  }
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
 * Multi-floor walkable height on Thunderhead Peaks Watchtowers (ground floor Butcher Station vs steep staircase & upper window deck).
 */
export function watchtowerWalkableHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId,
  currentY?: number
): number | null {
  if (reserveId !== 'thunderhead_peaks') return null;

  for (let i = 0; i < THUNDERHEAD_WATCHTOWERS.length; i++) {
    const wt = THUNDERHEAD_WATCHTOWERS[i];
    const dx = x - wt.x;
    const dz = z - wt.z;
    if (dx * dx + dz * dz > 130) continue;

    const c = Math.cos(wt.heading);
    const s = Math.sin(wt.heading);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;

    const baseY = getWatchtowerGroundY(wt.id);
    const deckY = baseY + WATCHTOWER_DECK_HEIGHT;

    // 1. Steep Exterior Staircase along East side (lx in [2.15, 3.85], lz from +8.0 at ground to -1.2 at upper landing)
    if (lx >= 2.15 && lx <= 3.85 && lz >= -2.5 && lz <= 8.2) {
      const t = THREE.MathUtils.clamp((8.0 - lz) / 9.2, 0, 1);
      const stairY = baseY + t * WATCHTOWER_DECK_HEIGHT;
      if (currentY === undefined || currentY >= stairY - 2.4) {
        return stairY;
      }
    }

    // 2. Upper Landing & Panoramic Observation Cabin Deck (6m x 6m)
    const onCabinDeck = Math.abs(lx) <= WATCHTOWER_DECK_HALF + 0.15 && Math.abs(lz) <= WATCHTOWER_DECK_HALF + 0.15;
    const onTopLanding = lx >= 1.9 && lx <= 3.9 && lz >= -2.8 && lz <= -0.35;
    if (onCabinDeck || onTopLanding) {
      // Allow player to walk cleanly at ground level underneath if they haven't climbed the stairs!
      if (currentY !== undefined && currentY >= deckY - 2.6) {
        return deckY;
      }
      if (currentY === undefined) {
        return baseY;
      }
    }
  }
  return null;
}

/**
 * Combined walkable ground height (Watchtower upper decks & stairs, Base Camp Boat Dock, and Rope Bridges).
 */
export function walkableHeightAt(
  x: number,
  z: number,
  reserveId: ReserveId = activeTerrainReserveId,
  currentY?: number
): { y: number; onDock: boolean } {
  const towerY = watchtowerWalkableHeightAt(x, z, reserveId, currentY);
  if (towerY !== null) {
    return { y: towerY, onDock: true };
  }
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
  const geo = new THREE.PlaneGeometry(
    cache.worldSize,
    cache.worldSize,
    cache.segments,
    cache.segments
  );
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, cache.mesh[i]);
  }
  geo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(geo, materials.terrain);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'terrain';

  const waterSegs = reserveId === 'thunderhead_peaks' ? 76 : 54;
  const waterGeo = new THREE.PlaneGeometry(cache.worldSize, cache.worldSize, waterSegs, waterSegs);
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
