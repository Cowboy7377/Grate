import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ReserveId, TimeOfDay } from '../types/game';
import { MaterialLibrary } from './materials';
import { THUNDERHEAD_WATCHTOWERS } from './watchtowersData';
import {
  CREEK_WATER_LEVEL,
  creekCenterXAt,
  getBiomeAt,
  getCampCoords,
  getOutpostPadCoords,
  getPlayableRadius,
  groundHeightAt,
  groundNormalAt,
  isPointNearForestBridge,
  mountainGreenPocketFactor,
  renderedTerrainHeightAt,
  THUNDERHEAD_LAKE_RADIUS,
  thunderheadNearestRiverDistance,
} from './terrain';

export interface TreeObstacle {
  x: number;
  z: number;
  radius: number;
  kind?: 'tree' | 'rock';
}

export interface EnvironmentGraphicsOpts {
  shadowsEnabled: boolean;
  shadowMapSize: number;
  shadowBound: number;
  fogMult: number;
  snowDensity: number;
  scatterRange: number;
  treeRange: number;
}

export interface EnvironmentRig {
  group: THREE.Group;
  obstacles: TreeObstacle[];
  collidableMeshes: THREE.Object3D[];
  setTimeOfDay: (tod: TimeOfDay) => void;
  updateCycle: (cyclePhase01: number) => void;
  applyGraphicsSettings: (opts: EnvironmentGraphicsOpts) => void;
  update: (elapsed: number, windX: number, windZ: number, playerX: number, playerZ: number) => void;
  dispose: () => void;
}

const cachedEnvByRenderer = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

interface TimeLightingConfig {
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  exposure: number;
}

const YUKON_TIME_CONFIGS: Record<TimeOfDay, TimeLightingConfig> = {
  dawn: {
    skyColor: 0xa2cae6,
    fogColor: 0xc2e2f7,
    fogDensity: 0.0024,
    sunColor: 0xffe4c4,
    sunIntensity: 2.38,
    sunPos: [145, 44, -118],
    hemiSky: 0xd4edff,
    hemiGround: 0xa4bdd4,
    hemiIntensity: 1.06,
    exposure: 1.18,
  },
  golden: {
    skyColor: 0xaad8f7,
    fogColor: 0xdceeff,
    fogDensity: 0.0018,
    sunColor: 0xfff4e0,
    sunIntensity: 2.95,
    sunPos: [120, 88, 84],
    hemiSky: 0xe6f5ff,
    hemiGround: 0xc4d8eb,
    hemiIntensity: 1.24,
    exposure: 1.24,
  },
  dusk: {
    skyColor: 0x5c7fa3,
    fogColor: 0x7e9eb8,
    fogDensity: 0.0028,
    sunColor: 0xffba99,
    sunIntensity: 1.78,
    sunPos: [-148, 34, 96],
    hemiSky: 0x9ec0e2,
    hemiGround: 0x6b8196,
    hemiIntensity: 0.92,
    exposure: 1.14,
  },
  night: {
    skyColor: 0x08131f,
    fogColor: 0x0d1b2b,
    fogDensity: 0.0044,
    sunColor: 0x9ad2e8,
    sunIntensity: 0.72,
    sunPos: [-95, 110, -75],
    hemiSky: 0x325878,
    hemiGround: 0x16222c,
    hemiIntensity: 0.48,
    exposure: 1.18,
  },
};

const TIME_CONFIGS: Record<TimeOfDay, TimeLightingConfig> = {
  dawn: {
    skyColor: 0x7a8d99,
    fogColor: 0x82949e,
    fogDensity: 0.0035,
    sunColor: 0xffc694,
    sunIntensity: 1.85,
    sunPos: [140, 48, -125],
    hemiSky: 0x99b7cc,
    hemiGround: 0x3b382a,
    hemiIntensity: 0.68,
    exposure: 1.05,
  },
  golden: {
    skyColor: 0x9ab5c9,
    fogColor: 0xa2b6be,
    fogDensity: 0.0026,
    sunColor: 0xffe0ad,
    sunIntensity: 2.35,
    sunPos: [120, 96, 82],
    hemiSky: 0xa7cce3,
    hemiGround: 0x4b4730,
    hemiIntensity: 0.72,
    exposure: 1.1,
  },
  dusk: {
    skyColor: 0x3e4b59,
    fogColor: 0x45515e,
    fogDensity: 0.0038,
    sunColor: 0xf49d6e,
    sunIntensity: 1.4,
    sunPos: [-145, 34, 95],
    hemiSky: 0x627a94,
    hemiGround: 0x262920,
    hemiIntensity: 0.58,
    exposure: 1.0,
  },
  night: {
    skyColor: 0x0b1220,
    fogColor: 0x0f1829,
    fogDensity: 0.0044,
    sunColor: 0x9bbce6,
    sunIntensity: 0.65,
    sunPos: [-95, 110, -75],
    hemiSky: 0x344a6e,
    hemiGround: 0x101518,
    hemiIntensity: 0.42,
    exposure: 1.15,
  },
};

const TIAN_SHAN_TIME_CONFIGS: Record<TimeOfDay, TimeLightingConfig> = {
  dawn: {
    skyColor: 0xdca593,
    fogColor: 0xdeb9a6,
    fogDensity: 0.0029,
    sunColor: 0xffd0a1,
    sunIntensity: 2.15,
    sunPos: [150, 42, -120],
    hemiSky: 0xe6c7c2,
    hemiGround: 0x6b563a,
    hemiIntensity: 0.88,
    exposure: 1.12,
  },
  golden: {
    skyColor: 0x699cc7,
    fogColor: 0xb6cad1,
    fogDensity: 0.0021,
    sunColor: 0xffe8ba,
    sunIntensity: 2.75,
    sunPos: [115, 98, 78],
    hemiSky: 0x9fd0eb,
    hemiGround: 0x695a38,
    hemiIntensity: 0.92,
    exposure: 1.18,
  },
  dusk: {
    skyColor: 0x454f6b,
    fogColor: 0x5c5b70,
    fogDensity: 0.0034,
    sunColor: 0xff8e63,
    sunIntensity: 1.65,
    sunPos: [-145, 36, 98],
    hemiSky: 0x7683a8,
    hemiGround: 0x3a3228,
    hemiIntensity: 0.72,
    exposure: 1.06,
  },
  night: {
    skyColor: 0x0a1526,
    fogColor: 0x0d1b2c,
    fogDensity: 0.0041,
    sunColor: 0x94c9e6,
    sunIntensity: 0.78,
    sunPos: [-95, 115, -75],
    hemiSky: 0x385778,
    hemiGround: 0x151e22,
    hemiIntensity: 0.52,
    exposure: 1.18,
  },
};

const THUNDERHEAD_TIME_CONFIGS: Record<TimeOfDay, TimeLightingConfig> = {
  dawn: {
    skyColor: 0x7b98b8,
    fogColor: 0x9bb2c9,
    fogDensity: 0.00145,
    sunColor: 0xffd2a8,
    sunIntensity: 2.35,
    sunPos: [185, 58, -145],
    hemiSky: 0xbad6f2,
    hemiGround: 0x4b4e52,
    hemiIntensity: 0.88,
    exposure: 1.12,
  },
  golden: {
    skyColor: 0x79aed9,
    fogColor: 0xb2cee3,
    fogDensity: 0.00105,
    sunColor: 0xfff0d4,
    sunIntensity: 2.85,
    sunPos: [150, 115, 95],
    hemiSky: 0xc2e2fa,
    hemiGround: 0x5c5b52,
    hemiIntensity: 1.05,
    exposure: 1.16,
  },
  dusk: {
    skyColor: 0x263b59,
    fogColor: 0x435773,
    fogDensity: 0.00165,
    sunColor: 0xff9b70,
    sunIntensity: 1.72,
    sunPos: [-175, 42, 115],
    hemiSky: 0x6f8cb5,
    hemiGround: 0x31363d,
    hemiIntensity: 0.78,
    exposure: 1.08,
  },
  night: {
    skyColor: 0x050e1c,
    fogColor: 0x0a1626,
    fogDensity: 0.00205,
    sunColor: 0x8cd0ec,
    sunIntensity: 0.78,
    sunPos: [-110, 130, -85],
    hemiSky: 0x2f5a75,
    hemiGround: 0x131d26,
    hemiIntensity: 0.54,
    exposure: 1.22,
  },
};

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Helper to loft a tapered wooden branch or trunk along a CatmullRomCurve3
 * so trees have smooth branching crooks and zero blocky cylinder seams.
 */
function createWoodLimbGeo(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegs = 9,
  radialSegs = 7,
  rootFlare = false
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const flare = rootFlare && t < 0.16 ? 1 + Math.pow(1 - t / 0.16, 2) * 0.7 : 1;
    const baseR = THREE.MathUtils.lerp(rStart, rEnd, t) * flare;

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const lobe = rootFlare && t < 0.2 ? 1 + Math.sin(theta * 5) * 0.12 * (1 - t / 0.2) : 1;
      const r = baseR * lobe;

      v.copy(p)
        .addScaledVector(N, Math.cos(theta) * r)
        .addScaledVector(B, Math.sin(theta) * r);
      positions.push(v.x, v.y, v.z);
      uvs.push(u, t * 3);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tree Type 0 (Existing, Upgraded): Douglas Fir / Ponderosa Pine
 * - Lower/middle boughs droop DOWNWARD under needle weight
 * - Upper crown boughs stay pointed UPWARD toward sunlight
 */
function buildDouglasPineGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.14, 4.2, -0.08),
        new THREE.Vector3(-0.08, 8.6, 0.1),
        new THREE.Vector3(0.02, 12.6, 0),
      ],
      0.34,
      0.045,
      11,
      8,
      true
    )
  );

  for (let b = 0; b < 8; b++) {
    const y = 3.0 + (b / 7) * 7.2;
    const az = b * 2.39996;
    const len = (1 - (y - 2.4) / 11.2) * 2.1 + 0.55;
    const droop = b < 4 ? -0.45 : 0.25;
    const dx = Math.sin(az) * len;
    const dz = Math.cos(az) * len;
    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(0, y, 0),
          new THREE.Vector3(dx * 0.55, y + droop * 0.35, dz * 0.55),
          new THREE.Vector3(dx, y + droop, dz),
        ],
        0.06,
        0.015,
        4,
        5
      )
    );
  }

  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  const tierCount = 10;
  for (let tier = 0; tier < tierCount; tier++) {
    const t = tier / (tierCount - 1);
    const yBase = 2.6 + t * 9.8;
    const boughsInTier = tier > 7 ? 3 : tier > 4 ? 4 : 5;
    const boughLen = (1 - t * 0.72) * 3.2 + 0.75;
    const boughWidth = boughLen * 0.95;

    for (let j = 0; j < boughsInTier; j++) {
      const yaw = (j / boughsInTier) * Math.PI * 2 + tier * 0.85 + (rand() - 0.5) * 0.3;
      const plane = new THREE.PlaneGeometry(boughWidth, boughLen, 2, 3);
      plane.translate(0, boughLen * 0.45, 0);
      const pPos = plane.attributes.position;
      for (let k = 0; k < pPos.count; k++) {
        const px = pPos.getX(k);
        const py = pPos.getY(k);
        const frac = Math.max(0, py / boughLen);
        const droopZ = -Math.pow(frac, 1.55) * 0.62 - Math.abs(px) * 0.12;
        pPos.setZ(k, pPos.getZ(k) + droopZ);
      }
      plane.computeVertexNormals();

      // Lower boughs droop DOWNWARD (rotateX > PI/2), upper crown angles UPWARD (rotateX < PI/2)!
      const tiltAngle =
        t < 0.55 ? Math.PI * (0.64 - t * 0.18) : Math.PI * (0.38 - (t - 0.55) * 0.36);
      plane.rotateX(tiltAngle);
      plane.rotateY(yaw);
      plane.translate(0, yBase, 0);
      foliageParts.push(plane);

      const crossPlane = plane.clone();
      crossPlane.rotateY(0.28);
      crossPlane.translate(0, 0.18, 0);
      foliageParts.push(crossPlane);
    }
  }

  for (let s = 0; s < 3; s++) {
    const tip = new THREE.PlaneGeometry(1.1, 2.0, 1, 2);
    tip.translate(0, 1.0, 0);
    tip.rotateY((s * Math.PI) / 3);
    tip.translate(0, 11.7, 0);
    foliageParts.push(tip);
  }

  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Tree Type 1 (Brand New): Weeping Subalpine Spruce / Mountain Larch
 * - Slender tapering spire with sweeping downward-draped lateral limbs
 * - Pendulous curtain sprays where foliage points sharply DOWNWARD, with upward crown tip
 */
function buildWeepingSpruceGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.1, 5.0, 0.08),
        new THREE.Vector3(0.08, 10.5, -0.06),
        new THREE.Vector3(0, 14.8, 0),
      ],
      0.29,
      0.035,
      12,
      8,
      true
    )
  );

  // Sweeping weeping limb ribs
  for (let b = 0; b < 10; b++) {
    const t = b / 9;
    const y = 3.2 + t * 9.5;
    const az = b * 2.4 + 0.5;
    const reach = (1 - t * 0.72) * 2.8 + 0.55;
    const dx = Math.sin(az) * reach;
    const dz = Math.cos(az) * reach;
    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(0, y, 0),
          new THREE.Vector3(dx * 0.45, y - 0.25, dz * 0.45),
          new THREE.Vector3(dx, y - 0.95, dz),
        ],
        0.048,
        0.012,
        5,
        5
      )
    );
  }

  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  // Hanging weeping needle curtains (pointing DOWNWARD!)
  const foliageParts: THREE.BufferGeometry[] = [];
  const tiers = 9;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1);
    const yBase = 3.1 + t * 9.8;
    const count = tier > 6 ? 3 : 4;
    const curtainW = (1 - t * 0.62) * 2.6 + 0.9;
    const curtainH = (1 - t * 0.48) * 2.7 + 0.95;

    for (let j = 0; j < count; j++) {
      const yaw = (j / count) * Math.PI * 2 + tier * 0.95 + (rand() - 0.5) * 0.25;
      const radialDist = (1 - t * 0.65) * 1.45 + 0.28;

      // Vertical hanging curtain anchored at top, draping downward!
      const curtain = new THREE.PlaneGeometry(curtainW, curtainH, 2, 2);
      curtain.translate(0, -curtainH * 0.46, 0);
      curtain.rotateX(-0.18); // angled slightly outward as it hangs down
      curtain.rotateY(yaw);
      curtain.translate(Math.sin(yaw) * radialDist, yBase, Math.cos(yaw) * radialDist);
      foliageParts.push(curtain);

      // Intersected perpendicular vane so curtains look 3D from every angle
      const vane = new THREE.PlaneGeometry(curtainW * 0.72, curtainH * 0.92, 1, 2);
      vane.translate(0, -curtainH * 0.44, 0);
      vane.rotateY(yaw + Math.PI * 0.5);
      vane.translate(Math.sin(yaw) * radialDist, yBase, Math.cos(yaw) * radialDist);
      foliageParts.push(vane);
    }
  }

  // Upward-pointing crown spire tip
  for (let s = 0; s < 3; s++) {
    const spire = new THREE.PlaneGeometry(0.9, 1.9, 1, 2);
    spire.translate(0, 0.95, 0);
    spire.rotateY((s * Math.PI) / 3);
    spire.translate(0, 13.6, 0);
    foliageParts.push(spire);
  }

  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Tree Type 2 (Brand New): Silver Birch / Quaking Aspen
 * - Graceful multi-forked white-bark trunk splitting into ascending secondary boughs
 * - Airy broadleaf crown: upper canopy sprays point UPWARD, outer perimeter sprays weep DOWNWARD
 */
function buildSilverBirchGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  // Sweeping main trunk
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.18, 2.4, 0.12),
        new THREE.Vector3(0.12, 5.2, -0.08),
        new THREE.Vector3(0.05, 8.6, 0.04),
      ],
      0.24,
      0.065,
      10,
      8,
      true
    )
  );

  // 4 Major forked ascending branches
  const branchTips: Array<{ pos: THREE.Vector3; yaw: number }> = [];
  for (let b = 0; b < 4; b++) {
    const yaw = (b / 4) * Math.PI * 2 + 0.4 + (rand() - 0.5) * 0.35;
    const startY = 3.2 + b * 0.85;
    const reach = 1.65 + rand() * 0.75;
    const topY = startY + 3.4 + rand() * 1.4;
    const endPos = new THREE.Vector3(Math.sin(yaw) * reach, topY, Math.cos(yaw) * reach);
    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(0, startY, 0),
          new THREE.Vector3(endPos.x * 0.5, startY + 1.9, endPos.z * 0.5),
          endPos,
        ],
        0.095,
        0.02,
        7,
        6
      )
    );
    branchTips.push({ pos: endPos, yaw });
  }

  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  // Broadleaf Ovate Leaf Clusters (upper crown UPWARD, outer/lower sprays DOWNWARD)
  const foliageParts: THREE.BufferGeometry[] = [];
  const addSprayCluster = (cx: number, cy: number, cz: number, yaw: number, sz: number, pointDown: boolean) => {
    for (let k = 0; k < 3; k++) {
      const leafCard = new THREE.PlaneGeometry(sz, sz * 1.15, 2, 2);
      leafCard.translate(0, sz * 0.42, 0);
      const p = leafCard.attributes.position;
      for (let v = 0; v < p.count; v++) {
        const ly = p.getY(v);
        p.setZ(v, p.getZ(v) - Math.pow(Math.max(0, ly / sz), 1.5) * 0.35);
      }
      leafCard.computeVertexNormals();
      // Point downward for outer weeping twigs, upward for crown shoots!
      leafCard.rotateX(pointDown ? Math.PI * 0.74 : Math.PI * 0.24);
      leafCard.rotateY(yaw + k * ((Math.PI * 2) / 3));
      leafCard.translate(cx, cy, cz);
      foliageParts.push(leafCard);
    }
  };

  for (const tip of branchTips) {
    // Upper crown upward leaf sprays
    addSprayCluster(tip.pos.x * 0.82, tip.pos.y + 0.35, tip.pos.z * 0.82, tip.yaw, 2.3, false);
    // Outer weeping downward leaf sprays
    addSprayCluster(tip.pos.x * 1.18, tip.pos.y - 0.55, tip.pos.z * 1.18, tip.yaw + 0.4, 2.2, true);
  }
  // Top apex upward crown
  addSprayCluster(0, 8.9, 0, 0.2, 2.5, false);
  addSprayCluster(0.3, 6.2, -0.25, 1.5, 2.1, true);

  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Tree Type 3 (Brand New): Ancient Mountain Oak
 * - Heavy buttressed gnarled trunk splitting into 4 massive crooked horizontal/ascending boughs
 * - Broad domed lobed-leaf canopy: upper dome fans point UPWARD, lower skirt boughs drape DOWNWARD
 */
function buildMountainOakGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  // Heavy gnarled main bole
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.22, 1.8, -0.14),
        new THREE.Vector3(-0.15, 3.6, 0.16),
        new THREE.Vector3(0.06, 5.4, 0),
      ],
      0.56,
      0.22,
      8,
      9,
      true
    )
  );

  // 5 Massive spreading crooked oak limbs + secondary forks
  const canopyCenters: Array<{ x: number; y: number; z: number; yaw: number; down: boolean }> = [];
  for (let b = 0; b < 5; b++) {
    const yaw = (b / 5) * Math.PI * 2 + 0.25 + (rand() - 0.5) * 0.25;
    const startY = 3.2 + (b % 2) * 0.8;
    const reach = 2.9 + rand() * 1.1;
    const endY = startY + 2.2 + rand() * 1.4;
    const mid = new THREE.Vector3(Math.sin(yaw) * reach * 0.48, startY + 0.85, Math.cos(yaw) * reach * 0.48);
    const end = new THREE.Vector3(Math.sin(yaw) * reach, endY, Math.cos(yaw) * reach);

    trunkParts.push(createWoodLimbGeo([new THREE.Vector3(0, startY, 0), mid, end], 0.19, 0.045, 7, 7));

    // Sub-fork angling upward into the dome
    const subUp = end
      .clone()
      .add(new THREE.Vector3(Math.sin(yaw + 0.5) * 1.15, 1.65, Math.cos(yaw + 0.5) * 1.15));
    trunkParts.push(createWoodLimbGeo([mid.clone(), end.clone(), subUp], 0.1, 0.025, 5, 5));

    canopyCenters.push({ x: end.x, y: end.y - 0.2, z: end.z, yaw, down: true });
    canopyCenters.push({ x: subUp.x, y: subUp.y + 0.15, z: subUp.z, yaw: yaw + 0.5, down: false });
  }
  canopyCenters.push({ x: 0, y: 7.4, z: 0, yaw: 0, down: false });

  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  for (const c of canopyCenters) {
    for (let k = 0; k < 4; k++) {
      const sz = c.down ? 2.75 : 2.95;
      const spray = new THREE.PlaneGeometry(sz, sz * 1.05, 2, 2);
      spray.translate(0, sz * 0.36, 0);
      const pos = spray.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const py = pos.getY(v);
        pos.setZ(v, pos.getZ(v) - Math.pow(Math.max(0, py / sz), 1.4) * 0.35);
      }
      spray.computeVertexNormals();
      spray.rotateX(c.down ? Math.PI * 0.68 : Math.PI * 0.24);
      spray.rotateY(c.yaw + (k * Math.PI) / 2);
      spray.translate(c.x, c.y, c.z);
      foliageParts.push(spray);
    }
  }

  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Better Rock Model 1: Angular Planar-Cleaved Granite Boulder
 * Uses deterministic cleavage plane flattening + sharp fracture ridges + crevice AO + moss cap
 */
function buildGraniteBoulderGeo(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  // 7 tilted cleavage planes for crisp angular geological facets
  const planes = [
    new THREE.Vector3(0.85, 0.45, 0.25).normalize(),
    new THREE.Vector3(-0.75, 0.52, 0.4).normalize(),
    new THREE.Vector3(0.2, 0.88, -0.42).normalize(),
    new THREE.Vector3(-0.35, -0.45, 0.82).normalize(),
    new THREE.Vector3(0.62, -0.2, -0.76).normalize(),
    new THREE.Vector3(-0.88, 0.12, -0.46).normalize(),
    new THREE.Vector3(0.15, -0.95, 0.22).normalize(),
  ];

  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i));

    // Clip / bevel against angular fracture planes
    let minFactor = 1.15;
    for (const n of planes) {
      const d = v.dot(n);
      if (d > 0.56) {
        const cut = 0.56 + (d - 0.56) * 0.32;
        minFactor = Math.min(minFactor, cut / d);
      }
    }
    v.multiplyScalar(minFactor);

    // Micro geological crags
    const crag = Math.sin(v.x * 4.8 + v.z * 3.9) * Math.cos(v.y * 5.2 - v.x * 2.4) * 0.08;
    v.multiplyScalar(0.95 + crag);
    v.y *= 0.78;
    pos.setXYZ(i, v.x, v.y, v.z);

    // Crevice AO + top moss coloration
    const crevice = THREE.MathUtils.clamp((v.length() - 0.55) * 1.4, 0.38, 1.0);
    const moss = THREE.MathUtils.clamp((v.y + 0.08) * 1.1, 0, 1);
    colors[i * 3] = (0.72 - moss * 0.18) * crevice;
    colors[i * 3 + 1] = (0.73 - moss * 0.02) * crevice;
    colors[i * 3 + 2] = (0.7 - moss * 0.22) * crevice;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Better Rock Model 2: Tilted Layered Slate Cliff Outcrop (Multi-Strata Interlocking Slabs)
 */
function buildSlateOutcropGeo(): THREE.BufferGeometry {
  const slabs: THREE.BufferGeometry[] = [];
  const specs = [
    { w: 1.75, h: 0.52, d: 1.35, rx: 0.14, ry: 0.2, rz: -0.22, x: 0, y: 0.1, z: 0 },
    { w: 1.35, h: 0.48, d: 1.1, rx: 0.18, ry: 0.65, rz: -0.26, x: 0.25, y: 0.44, z: -0.15 },
    { w: 0.95, h: 0.42, d: 0.85, rx: 0.12, ry: 0.4, rz: -0.18, x: -0.35, y: 0.36, z: 0.28 },
    { w: 0.88, h: 0.58, d: 0.72, rx: -0.12, ry: -0.5, rz: 0.24, x: 0.52, y: 0.16, z: 0.42 },
  ];

  for (const sp of specs) {
    const cyl = new THREE.CylinderGeometry(sp.w * 0.42, sp.w * 0.54, sp.h, 7, 2);
    cyl.scale(1.0, 1.0, sp.d / sp.w);
    const p = cyl.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      const py = p.getY(i);
      const pz = p.getZ(i);
      const jag = Math.sin(px * 3.8 + pz * 3.1) * 0.12;
      p.setXYZ(i, px + jag, py + Math.cos(px * 4.5) * 0.04, pz - jag * 0.6);
    }
    cyl.rotateX(sp.rx);
    cyl.rotateY(sp.ry);
    cyl.rotateZ(sp.rz);
    cyl.translate(sp.x, sp.y, sp.z);
    cyl.computeVertexNormals();
    slabs.push(cyl);
  }

  const merged = mergeGeometries(slabs, false);
  slabs.forEach((s) => s.dispose());

  const pos = merged.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const shade = THREE.MathUtils.clamp(0.55 + y * 0.45, 0.42, 0.95);
    colors[i * 3] = shade * 0.92;
    colors[i * 3 + 1] = shade * 0.94;
    colors[i * 3 + 2] = shade * 0.95;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

/**
 * Better Rock Model 3: River Cobble & Granite Cairn Cluster
 */
function buildRiverCobbleClusterGeo(): THREE.BufferGeometry {
  const stones: THREE.BufferGeometry[] = [];
  const offsets = [
    { x: 0, y: 0.15, z: 0, sx: 0.72, sy: 0.46, sz: 0.64, ry: 0.4 },
    { x: 0.58, y: 0.06, z: 0.34, sx: 0.48, sy: 0.3, sz: 0.42, ry: 1.2 },
    { x: -0.52, y: 0.08, z: -0.28, sx: 0.54, sy: 0.34, sz: 0.46, ry: -0.8 },
    { x: 0.12, y: 0.38, z: -0.18, sx: 0.38, sy: 0.28, sz: 0.35, ry: 2.1 },
  ];
  for (const o of offsets) {
    const s = new THREE.DodecahedronGeometry(1, 1);
    const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const n = 0.88 + Math.sin(vx * 3.1 + vz * 2.7) * 0.12;
      p.setXYZ(i, vx * o.sx * n, vy * o.sy * n, vz * o.sz * n);
    }
    s.rotateY(o.ry);
    s.translate(o.x, o.y, o.z);
    s.computeVertexNormals();
    stones.push(s);
  }
  const merged = mergeGeometries(stones, false);
  stones.forEach((st) => st.dispose());
  const pos = merged.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const shade = THREE.MathUtils.clamp(0.62 + pos.getY(i) * 0.4, 0.45, 0.92);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.99;
    colors[i * 3 + 2] = shade * 0.95;
  }
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

/**
 * Lush Sculpted 3D Grass Tuft:
 * 16 curved, tapered 3D blades + 2 tall wild sedge seedhead stalks per tuft
 * with root-to-tip vertex color gradient (no flat rectangular billboards!).
 */
function buildLushGrassTuftGeo(rand: () => number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const addBlade = (
    bx: number,
    bz: number,
    yaw: number,
    height: number,
    baseWidth: number,
    arch: number
  ) => {
    const segs = 2;
    const baseIdx = positions.length / 3;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const w = baseWidth * (1 - Math.pow(t, 1.15));
      const y = s === 0 ? -0.3 : height * t - Math.pow(t, 2.2) * arch * 0.25;
      const fwd = Math.pow(t, 1.55) * arch;

      // Root darker shaded olive -> sunlit golden-green tip
      const rCol = THREE.MathUtils.lerp(0.32, 0.96, t);
      const gCol = THREE.MathUtils.lerp(0.42, 0.98, t);
      const bCol = THREE.MathUtils.lerp(0.24, 0.56, t);

      if (s === segs) {
        // Pointed blade tip
        positions.push(bx + sinY * fwd, y, bz + cosY * fwd);
        uvs.push(0.5, 1.0);
        colors.push(rCol, gCol, bCol);
      } else {
        const hw = w * 0.5;
        const rx = cosY * hw;
        const rz = -sinY * hw;
        positions.push(bx - rx + sinY * fwd, y, bz - rz + cosY * fwd);
        uvs.push(0.0, t);
        colors.push(rCol, gCol, bCol);

        positions.push(bx + rx + sinY * fwd, y, bz + rz + cosY * fwd);
        uvs.push(1.0, t);
        colors.push(rCol, gCol, bCol);
      }
    }

    for (let s = 0; s < segs - 1; s++) {
      const row0 = baseIdx + s * 2;
      const row1 = row0 + 2;
      indices.push(row0, row0 + 1, row1);
      indices.push(row0 + 1, row1 + 1, row1);
    }
    const lastQuad = baseIdx + (segs - 1) * 2;
    const tip = lastQuad + 2;
    indices.push(lastQuad, lastQuad + 1, tip);
  };

  // 10 varied natural blades radiating around clump
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const dist = rand() * 0.34;
    const bx = Math.sin(a) * dist;
    const bz = Math.cos(a) * dist;
    const h = 0.44 + rand() * 0.44;
    const w = 0.056 + rand() * 0.032;
    const arch = 0.14 + rand() * 0.24;
    addBlade(bx, bz, a + (rand() - 0.5) * 0.4, h, w, arch);
  }

  // 2 taller wild alpine oat stalks
  for (let i = 0; i < 2; i++) {
    const a = rand() * Math.PI * 2;
    addBlade(Math.sin(a) * 0.12, Math.cos(a) * 0.12, a, 0.88 + rand() * 0.22, 0.04, 0.28);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 5-frond radiating alpine fern clump
 */
function buildFernClumpGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const frond = new THREE.PlaneGeometry(0.68, 0.98, 1, 3);
    frond.translate(0, 0.34, 0);
    const fPos = frond.attributes.position;
    for (let k = 0; k < fPos.count; k++) {
      const y = fPos.getY(k);
      const frac = Math.max(0, y / 0.98);
      fPos.setZ(k, -Math.pow(frac, 1.7) * 0.4);
    }
    frond.computeVertexNormals();
    frond.rotateX(0.58);
    frond.rotateY((i / 5) * Math.PI * 2 + 0.2);
    parts.push(frond);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/**
 * Sculpted 3D Woody Wilderness Shrub (multi-stemmed gnarled wood limbs + outward broadleaf sprays)
 * Rooted deeply (-0.24m) so branches never float on slopes or Starter Island banks.
 */
function buildWoodyShrubGeometries(rand: () => number): {
  stemGeo: THREE.BufferGeometry;
  leafGeo: THREE.BufferGeometry;
} {
  const stemParts: THREE.BufferGeometry[] = [];
  const leafParts: THREE.BufferGeometry[] = [];
  const stemCount = 5;

  for (let i = 0; i < stemCount; i++) {
    const yaw = (i / stemCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const reach = 0.55 + rand() * 0.42;
    const topY = 0.95 + rand() * 0.65;
    const tip = new THREE.Vector3(Math.sin(yaw) * reach, topY, Math.cos(yaw) * reach);
    const mid = new THREE.Vector3(Math.sin(yaw) * reach * 0.45, topY * 0.55, Math.cos(yaw) * reach * 0.45);
    stemParts.push(
      createWoodLimbGeo([new THREE.Vector3(0, -0.24, 0), mid, tip], 0.045, 0.014, 5, 5, false)
    );

    // 3 Broadleaf clusters per woody stem (angled upward & outward)
    for (let j = 0; j < 3; j++) {
      const ly = new THREE.PlaneGeometry(0.95, 0.95, 1, 1);
      ly.rotateX(j === 0 ? -0.35 : 0.42);
      ly.rotateY(yaw + j * 1.15);
      ly.translate(tip.x * (0.65 + j * 0.16), topY * (0.68 + j * 0.14), tip.z * (0.65 + j * 0.16));
      leafParts.push(ly);
    }
  }

  // Central crown spray
  for (let c = 0; c < 2; c++) {
    const crown = new THREE.PlaneGeometry(1.1, 1.05, 1, 1);
    crown.rotateX(0.18);
    crown.rotateY(c * Math.PI * 0.5 + 0.3);
    crown.translate(0, 1.15, 0);
    leafParts.push(crown);
  }

  const stemGeo = mergeGeometries(stemParts, false);
  const leafGeo = mergeGeometries(leafParts, false);
  stemParts.forEach((p) => p.dispose());
  leafParts.forEach((p) => p.dispose());
  return { stemGeo, leafGeo };
}

/**
 * Helper: Deformed pillowy 3D snow cap / drift cushion for Yukon branches & canopies
 */
function createSnowCushionGeo(
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  hemiOnly = true
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 9, 6, 0, Math.PI * 2, 0, hemiOnly ? Math.PI * 0.56 : Math.PI * 0.72);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const wave = 1 + Math.sin(x * 4.2 + seed) * Math.cos(z * 3.8 - seed * 0.7) * 0.16;
    const lipDroop = y < 0.16 ? -0.14 * (1 - Math.abs(y) / 0.16) : 0;
    p.setXYZ(i, x * rx * wave, y * ry + lipDroop * ry, z * rz * wave);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Yukon Tree 0: Snow-Laden Boreal Black Spruce (Tall spire with heavy downward snow-capped tiers)
 */
function buildYukonSnowSpruceGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 4.8, -0.06),
        new THREE.Vector3(-0.05, 10.2, 0.05),
        new THREE.Vector3(0, 14.6, 0),
      ],
      0.28,
      0.032,
      11,
      7,
      true
    )
  );
  for (let b = 0; b < 8; b++) {
    const t = b / 7;
    const y = 3.0 + t * 9.6;
    const az = b * 2.39996 + 0.3;
    const reach = (1 - t * 0.74) * 2.35 + 0.5;
    const dx = Math.sin(az) * reach;
    const dz = Math.cos(az) * reach;
    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(0, y, 0),
          new THREE.Vector3(dx * 0.5, y - 0.32, dz * 0.5),
          new THREE.Vector3(dx, y - 0.88, dz),
        ],
        0.046,
        0.012,
        4,
        5
      )
    );
  }
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  const tiers = 9;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1);
    const yBase = 2.7 + t * 10.2;
    const boughs = tier > 6 ? 4 : 5;
    const boughR = (1 - t * 0.72) * 2.45 + 0.52;

    for (let j = 0; j < boughs; j++) {
      const yaw = (j / boughs) * Math.PI * 2 + tier * 0.85 + (rand() - 0.5) * 0.22;
      const dx = Math.sin(yaw);
      const dz = Math.cos(yaw);

      // Draped boreal spruce curtain vane
      const curtain = new THREE.PlaneGeometry(boughR * 0.95, boughR * 0.95, 2, 2);
      curtain.translate(0, -boughR * 0.36, 0);
      curtain.rotateX(-0.28);
      curtain.rotateY(yaw);
      curtain.translate(dx * boughR * 0.48, yBase, dz * boughR * 0.48);
      foliageParts.push(curtain);

      const spray = new THREE.PlaneGeometry(boughR * 0.9, boughR * 0.85, 1, 2);
      spray.translate(0, boughR * 0.32, 0);
      spray.rotateX(Math.PI * 0.62);
      spray.rotateY(yaw);
      spray.translate(0, yBase + 0.08, 0);
      foliageParts.push(spray);

      // Thick 3D snow cap perched along each spruce bough shelf
      const snowShelf = createSnowCushionGeo(boughR * 0.38, 0.24 + (1 - t) * 0.12, boughR * 0.5, tier * 3 + j, true);
      snowShelf.rotateX(0.24);
      snowShelf.rotateY(yaw);
      snowShelf.translate(dx * boughR * 0.46, yBase - 0.04, dz * boughR * 0.46);
      snowParts.push(snowShelf);
    }

    // Continuous collar snow cone hugging the inner tier
    const collar = new THREE.ConeGeometry(boughR * 0.55, 0.52, 8, 1, false);
    collar.translate(0, yBase + 0.22, 0);
    snowParts.push(collar);
  }

  for (let s = 0; s < 3; s++) {
    const tip = new THREE.PlaneGeometry(0.85, 1.8, 1, 2);
    tip.translate(0, 0.9, 0);
    tip.rotateY((s * Math.PI) / 3);
    tip.translate(0, 13.4, 0);
    foliageParts.push(tip);
  }
  const crownCap = createSnowCushionGeo(0.46, 0.68, 0.46, 7.1, true);
  crownCap.translate(0, 14.15, 0);
  snowParts.push(crownCap);

  const foliageGeo = mergeGeometries(foliageParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  foliageParts.forEach((g) => g.dispose());
  snowParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo, snowGeo };
}

/**
 * Yukon Tree 1: Snow-Laden Northern Pine (Broad tiered horizontal/ascending pine boughs + heavy snow shelves)
 */
function buildYukonSnowPineGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.14, 4.0, 0.1),
        new THREE.Vector3(0.1, 8.4, -0.08),
        new THREE.Vector3(0.02, 12.2, 0),
      ],
      0.32,
      0.045,
      10,
      8,
      true
    )
  );
  for (let b = 0; b < 7; b++) {
    const t = b / 6;
    const y = 3.6 + t * 6.8;
    const az = b * 2.5 + 0.7;
    const len = (1 - t * 0.55) * 2.4 + 0.65;
    const lift = t > 0.4 ? 0.52 : -0.15;
    const dx = Math.sin(az) * len;
    const dz = Math.cos(az) * len;
    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(0, y, 0),
          new THREE.Vector3(dx * 0.52, y + lift * 0.4, dz * 0.52),
          new THREE.Vector3(dx, y + lift, dz),
        ],
        0.075,
        0.018,
        4,
        5
      )
    );
  }
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  const tiers = 7;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1);
    const yBase = 3.5 + t * 7.6;
    const boughs = tier >= 5 ? 4 : 5;
    const len = (1 - t * 0.58) * 3.0 + 0.95;

    for (let j = 0; j < boughs; j++) {
      const yaw = (j / boughs) * Math.PI * 2 + tier * 1.08 + (rand() - 0.5) * 0.25;
      const dx = Math.sin(yaw);
      const dz = Math.cos(yaw);

      const spray = new THREE.PlaneGeometry(len * 0.92, len * 0.96, 2, 2);
      spray.translate(0, len * 0.42, 0);
      spray.rotateX(t < 0.45 ? Math.PI * 0.56 : Math.PI * 0.42);
      spray.rotateY(yaw);
      spray.translate(0, yBase, 0);
      foliageParts.push(spray);

      const cross = spray.clone();
      cross.rotateY(0.32);
      cross.translate(0, 0.2, 0);
      foliageParts.push(cross);

      // Pillowy broad 3D snow pillow sitting right on top of each horizontal pine shelf
      const snowPile = createSnowCushionGeo(len * 0.42, 0.34, len * 0.48, tier * 4 + j, true);
      snowPile.translate(dx * len * 0.48, yBase + 0.14, dz * len * 0.48);
      snowParts.push(snowPile);
    }
  }
  // Upper pine crown dome & snow cap
  for (let s = 0; s < 3; s++) {
    const crownSpray = new THREE.PlaneGeometry(1.85, 1.95, 1, 2);
    crownSpray.translate(0, 0.85, 0);
    crownSpray.rotateX(0.34);
    crownSpray.rotateY((s * Math.PI * 2) / 3);
    crownSpray.translate(0, 11.1, 0);
    foliageParts.push(crownSpray);
  }
  const topSnow = createSnowCushionGeo(1.05, 0.58, 1.05, 3.7, true);
  topSnow.translate(0, 11.95, 0);
  snowParts.push(topSnow);

  const foliageGeo = mergeGeometries(foliageParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  foliageParts.forEach((g) => g.dispose());
  snowParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo, snowGeo };
}

/**
 * Yukon Tree 2: Frosted Boreal White Oak (Gnarled pale bark limbs + russet winter leaf sprays + snow mounds)
 */
function buildYukonSnowOakGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.2, 1.5, -0.12),
        new THREE.Vector3(-0.14, 3.1, 0.14),
        new THREE.Vector3(0.05, 4.8, 0),
      ],
      0.46,
      0.19,
      8,
      8,
      true
    )
  );

  const canopyCenters: Array<{ x: number; y: number; z: number; yaw: number; r: number }> = [];
  for (let b = 0; b < 5; b++) {
    const yaw = (b / 5) * Math.PI * 2 + 0.35 + (rand() - 0.5) * 0.25;
    const startY = 2.8 + (b % 2) * 0.65;
    const reach = 2.55 + rand() * 0.85;
    const endY = startY + 2.0 + rand() * 1.1;
    const mid = new THREE.Vector3(Math.sin(yaw) * reach * 0.5, startY + 0.8, Math.cos(yaw) * reach * 0.5);
    const end = new THREE.Vector3(Math.sin(yaw) * reach, endY, Math.cos(yaw) * reach);
    trunkParts.push(createWoodLimbGeo([new THREE.Vector3(0, startY, 0), mid, end], 0.16, 0.038, 6, 6));

    const sub = end
      .clone()
      .add(new THREE.Vector3(Math.sin(yaw + 0.45) * 0.95, 1.35, Math.cos(yaw + 0.45) * 0.95));
    trunkParts.push(createWoodLimbGeo([mid.clone(), end.clone(), sub], 0.085, 0.022, 5, 5));

    canopyCenters.push({ x: end.x, y: end.y, z: end.z, yaw, r: 1.35 });
    canopyCenters.push({ x: sub.x, y: sub.y + 0.12, z: sub.z, yaw: yaw + 0.45, r: 1.45 });
  }
  canopyCenters.push({ x: 0, y: 6.8, z: 0, yaw: 0, r: 1.8 });

  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  for (let ci = 0; ci < canopyCenters.length; ci++) {
    const c = canopyCenters[ci];
    for (let k = 0; k < 3; k++) {
      const sz = c.r * 1.65;
      const card = new THREE.PlaneGeometry(sz, sz, 2, 2);
      card.translate(0, sz * 0.25, 0);
      card.rotateX(k === 0 ? Math.PI * 0.62 : Math.PI * 0.28);
      card.rotateY(c.yaw + (k * Math.PI * 2) / 3);
      card.translate(c.x, c.y - 0.15, c.z);
      foliageParts.push(card);
    }
    // Snow cushion resting cleanly on top of the gnarled winter oak canopy lobe
    const cap = createSnowCushionGeo(c.r * 0.88, 0.48, c.r * 0.88, ci * 2.1, true);
    cap.translate(c.x, c.y + 0.25, c.z);
    snowParts.push(cap);
  }

  const foliageGeo = mergeGeometries(foliageParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  foliageParts.forEach((g) => g.dispose());
  snowParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo, snowGeo };
}

/**
 * Yukon Tree 3: Subarctic Dark Oak (Massive crooked dark trunk, wide horizontal limbs, dense snow-blanketed crown)
 */
function buildYukonDarkOakGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  // Thick dark-bark bole with flared root buttress
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.24, 1.35, 0.16),
        new THREE.Vector3(0.18, 2.8, -0.14),
        new THREE.Vector3(-0.04, 4.4, 0.04),
      ],
      0.62,
      0.26,
      8,
      9,
      true
    )
  );

  const clusters: Array<{ x: number; y: number; z: number; yaw: number; r: number }> = [];
  for (let b = 0; b < 6; b++) {
    const yaw = (b / 6) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const startY = 2.4 + (b % 3) * 0.52;
    const reach = 2.85 + rand() * 0.9;
    const endY = startY + 1.45 + rand() * 0.85;
    const mid = new THREE.Vector3(Math.sin(yaw) * reach * 0.46, startY + 0.55, Math.cos(yaw) * reach * 0.46);
    const end = new THREE.Vector3(Math.sin(yaw) * reach, endY, Math.cos(yaw) * reach);
    trunkParts.push(createWoodLimbGeo([new THREE.Vector3(0, startY, 0), mid, end], 0.2, 0.048, 6, 7));

    const crownSub = mid
      .clone()
      .add(new THREE.Vector3(Math.sin(yaw - 0.38) * 1.1, 1.6, Math.cos(yaw - 0.38) * 1.1));
    trunkParts.push(createWoodLimbGeo([mid.clone(), crownSub], 0.11, 0.03, 5, 5));

    clusters.push({ x: end.x, y: end.y - 0.1, z: end.z, yaw, r: 1.52 });
    clusters.push({ x: crownSub.x, y: crownSub.y + 0.2, z: crownSub.z, yaw: yaw - 0.38, r: 1.65 });
  }
  clusters.push({ x: 0, y: 6.4, z: 0, yaw: 0.4, r: 2.15 });

  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  for (let ci = 0; ci < clusters.length; ci++) {
    const c = clusters[ci];
    for (let k = 0; k < 4; k++) {
      const sz = c.r * 1.72;
      const spray = new THREE.PlaneGeometry(sz, sz * 1.05, 2, 2);
      spray.translate(0, sz * 0.22, 0);
      spray.rotateX(k % 2 === 0 ? Math.PI * 0.65 : Math.PI * 0.25);
      spray.rotateY(c.yaw + (k * Math.PI) / 2);
      spray.translate(c.x, c.y - 0.18, c.z);
      foliageParts.push(spray);
    }
    // Thick heavy scalloped 3D snow blanket crowning the Dark Oak canopy dome
    const snowDome = createSnowCushionGeo(c.r * 0.96, 0.56, c.r * 0.96, ci * 3.3, true);
    snowDome.translate(c.x, c.y + 0.28, c.z);
    snowParts.push(snowDome);
  }

  const foliageGeo = mergeGeometries(foliageParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  foliageParts.forEach((g) => g.dispose());
  snowParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo, snowGeo };
}

/**
 * Yukon Frozen Bare Winter Shrub with 3D Snow-Pillow Caps (Zero green leaves!)
 */
function buildYukonSnowShrubGeometries(rand: () => number): {
  stemGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const stemParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  const stemCount = 6;
  for (let i = 0; i < stemCount; i++) {
    const yaw = (i / stemCount) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const reach = 0.5 + rand() * 0.4;
    const topY = 0.72 + rand() * 0.48;
    const tip = new THREE.Vector3(Math.sin(yaw) * reach, topY, Math.cos(yaw) * reach);
    const mid = new THREE.Vector3(Math.sin(yaw) * reach * 0.48, topY * 0.55, Math.cos(yaw) * reach * 0.48);
    stemParts.push(createWoodLimbGeo([new THREE.Vector3(0, -0.24, 0), mid, tip], 0.042, 0.012, 4, 5, false));

    const cap = createSnowCushionGeo(0.28 + rand() * 0.12, 0.18 + rand() * 0.08, 0.28 + rand() * 0.12, i * 1.7, true);
    cap.translate(tip.x * 0.78, topY * 0.78, tip.z * 0.78);
    snowParts.push(cap);
  }
  const baseDrift = createSnowCushionGeo(0.55, 0.26, 0.55, 4.2, true);
  baseDrift.translate(0, -0.04, 0);
  snowParts.push(baseDrift);

  const stemGeo = mergeGeometries(stemParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  stemParts.forEach((p) => p.dispose());
  snowParts.forEach((p) => p.dispose());
  return { stemGeo, snowGeo };
}

/**
 * Sculpted Wind-Swept 3D Snowdrift / Sastrugi Bank (deeply skirted so it never floats on slopes)
 */
function buildYukonSnowDriftGeo(rand: () => number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const pos = geo.attributes.position;
  const rx = 1.65 + rand() * 0.55;
  const ry = 0.42 + rand() * 0.18;
  const rz = 0.95 + rand() * 0.35;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Asymmetric windward ridge crest
    const windScoop = Math.sin(x * 2.4 + z * 1.5) * 0.12 + x * 0.14;
    const skirt = y < 0.14 ? -0.32 : 0;
    x *= rx;
    y = y * ry * (1 + windScoop) + skirt;
    z *= rz;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Dormant Frosted Arctic Sedge & Snow-Weighted Winter Twigs (100% non-green frost/slate palette)
 */
function buildYukonWinterBrushGeo(rand: () => number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const addBlade = (bx: number, bz: number, yaw: number, height: number, width: number, arch: number) => {
    const segs = 2;
    const baseIdx = positions.length / 3;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const w = width * (1 - Math.pow(t, 1.1));
      const y = s === 0 ? -0.28 : height * t - Math.pow(t, 2.0) * arch * 0.35;
      const fwd = Math.pow(t, 1.5) * arch;
      // Frosted grey-taupe base -> icy frost-white tip (zero green!)
      const rCol = THREE.MathUtils.lerp(0.55, 0.96, t);
      const gCol = THREE.MathUtils.lerp(0.58, 0.98, t);
      const bCol = THREE.MathUtils.lerp(0.64, 1.0, t);
      if (s === segs) {
        positions.push(bx + sinY * fwd, y, bz + cosY * fwd);
        uvs.push(0.5, 1.0);
        colors.push(rCol, gCol, bCol);
      } else {
        const hw = w * 0.5;
        const rx = cosY * hw;
        const rz = -sinY * hw;
        positions.push(bx - rx + sinY * fwd, y, bz - rz + cosY * fwd);
        uvs.push(0.0, t);
        colors.push(rCol, gCol, bCol);
        positions.push(bx + rx + sinY * fwd, y, bz + rz + cosY * fwd);
        uvs.push(1.0, t);
        colors.push(rCol, gCol, bCol);
      }
    }
    for (let s = 0; s < segs - 1; s++) {
      const row0 = baseIdx + s * 2;
      const row1 = row0 + 2;
      indices.push(row0, row0 + 1, row1);
      indices.push(row0 + 1, row1 + 1, row1);
    }
    const lastQuad = baseIdx + (segs - 1) * 2;
    indices.push(lastQuad, lastQuad + 1, lastQuad + 2);
  };

  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const dist = rand() * 0.3;
    addBlade(
      Math.sin(a) * dist,
      Math.cos(a) * dist,
      a + (rand() - 0.5) * 0.35,
      0.32 + rand() * 0.3,
      0.048 + rand() * 0.024,
      0.16 + rand() * 0.22
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tian Shan Asian Tree 0: Tien Shan Spruce (Schrenk's Narrow Alpine Spire)
 */
function buildTianShanSpruceGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.05, 5.2, -0.04),
        new THREE.Vector3(-0.04, 10.4, 0.05),
        new THREE.Vector3(0, 15.6, 0),
      ],
      0.32,
      0.035,
      11,
      8,
      true
    )
  );
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  const tiers = 14;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1);
    const yBase = 2.0 + t * 13.0;
    const sprays = tier > 10 ? 3 : 5;
    const boughLen = (1 - t * 0.78) * 2.25 + 0.48;
    for (let j = 0; j < sprays; j++) {
      const yaw = (j / sprays) * Math.PI * 2 + tier * 0.9 + (rand() - 0.5) * 0.25;
      const p = new THREE.PlaneGeometry(boughLen * 0.9, boughLen * 1.15, 2, 2);
      p.translate(0, boughLen * 0.5, 0);
      p.rotateX(Math.PI * (0.68 - t * 0.25));
      p.rotateY(yaw);
      p.translate(0, yBase, 0);
      foliageParts.push(p);
    }
  }
  for (let s = 0; s < 3; s++) {
    const tip = new THREE.PlaneGeometry(0.75, 1.8, 1, 2);
    tip.translate(0, 0.9, 0);
    tip.rotateY((s * Math.PI) / 3);
    tip.translate(0, 14.5, 0);
    foliageParts.push(tip);
  }
  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Tian Shan Asian Tree 1: Wild Peach / Blossom Tree (Gnarled spreading arms + pink blossom clouds)
 */
function buildWildPeachBlossomGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.28, 1.4, -0.15),
        new THREE.Vector3(-0.18, 2.8, 0.14),
      ],
      0.34,
      0.16,
      7,
      7,
      true
    )
  );
  const tips: Array<{ x: number; y: number; z: number; yaw: number }> = [];
  for (let b = 0; b < 5; b++) {
    const yaw = (b / 5) * Math.PI * 2 + rand() * 0.4;
    const r = 2.1 + rand() * 1.1;
    const ey = 3.6 + rand() * 1.6;
    const mid = new THREE.Vector3(Math.sin(yaw) * r * 0.45, 2.9, Math.cos(yaw) * r * 0.45);
    const end = new THREE.Vector3(Math.sin(yaw) * r, ey, Math.cos(yaw) * r);
    trunkParts.push(createWoodLimbGeo([new THREE.Vector3(-0.1, 2.5, 0.1), mid, end], 0.14, 0.04, 6, 6));
    tips.push({ x: end.x, y: end.y, z: end.z, yaw });
  }
  tips.push({ x: 0, y: 4.8, z: 0, yaw: 0.4 });
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  for (const c of tips) {
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.PlaneGeometry(2.5, 2.3, 2, 2);
      sp.rotateX(Math.PI * 0.32);
      sp.rotateY(c.yaw + (k * Math.PI) / 3);
      sp.translate(c.x, c.y + 0.15, c.z);
      foliageParts.push(sp);
    }
  }
  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Tian Shan Asian Tree 2: Highland Giant Bamboo Clump (4-5 segmented culms + arching leaf sprays)
 */
function buildHighlandBambooGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  const foliageParts: THREE.BufferGeometry[] = [];
  const culmCount = 5;
  for (let c = 0; c < culmCount; c++) {
    const a = (c / culmCount) * Math.PI * 2 + rand() * 0.5;
    const dist = 0.25 + rand() * 0.55;
    const bx = Math.sin(a) * dist;
    const bz = Math.cos(a) * dist;
    const h = 7.8 + rand() * 3.4;
    const leanX = Math.sin(a) * (0.45 + rand() * 0.65);
    const leanZ = Math.cos(a) * (0.45 + rand() * 0.65);

    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(bx, 0, bz),
          new THREE.Vector3(bx + leanX * 0.35, h * 0.5, bz + leanZ * 0.35),
          new THREE.Vector3(bx + leanX, h, bz + leanZ),
        ],
        0.095,
        0.038,
        8,
        6
      )
    );
    // Bamboo internode ring collars
    for (let n = 1; n <= 5; n++) {
      const nt = n / 6;
      const ny = h * nt;
      const ring = new THREE.CylinderGeometry(0.105 - nt * 0.04, 0.105 - nt * 0.04, 0.08, 6);
      ring.translate(bx + leanX * nt * nt, ny, bz + leanZ * nt * nt);
      trunkParts.push(ring);
    }
    // Delicate fan sprays near upper nodes
    for (let s = 0; s < 4; s++) {
      const st = 0.58 + (s / 3) * 0.4;
      const sx = bx + leanX * st;
      const sy = h * st;
      const sz = bz + leanZ * st;
      const leafPlane = new THREE.PlaneGeometry(2.1, 2.2, 1, 2);
      leafPlane.translate(0, 0.9, 0);
      leafPlane.rotateX(Math.PI * 0.38);
      leafPlane.rotateY(a + s * 1.45);
      leafPlane.translate(sx, sy, sz);
      foliageParts.push(leafPlane);
    }
  }
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());
  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Tian Shan Asian Tree 3: Ancient Golden Ginkgo (Broad furrowed bole + luminous yellow fan canopy)
 */
function buildGoldenGinkgoGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.15, 2.2, -0.08),
        new THREE.Vector3(-0.08, 4.4, 0.08),
        new THREE.Vector3(0.02, 6.4, 0),
      ],
      0.48,
      0.19,
      8,
      8,
      true
    )
  );
  const centers: Array<{ x: number; y: number; z: number; yaw: number }> = [];
  for (let b = 0; b < 5; b++) {
    const yaw = (b / 5) * Math.PI * 2 + 0.3 + rand() * 0.3;
    const reach = 2.6 + rand() * 0.9;
    const endY = 5.4 + rand() * 2.1;
    const mid = new THREE.Vector3(Math.sin(yaw) * reach * 0.5, 4.6, Math.cos(yaw) * reach * 0.5);
    const end = new THREE.Vector3(Math.sin(yaw) * reach, endY, Math.cos(yaw) * reach);
    trunkParts.push(createWoodLimbGeo([new THREE.Vector3(0, 3.8, 0), mid, end], 0.16, 0.045, 6, 6));
    centers.push({ x: end.x, y: end.y, z: end.z, yaw });
  }
  centers.push({ x: 0, y: 7.4, z: 0, yaw: 0 });
  const trunkGeo = mergeGeometries(trunkParts, false);
  trunkParts.forEach((g) => g.dispose());

  const foliageParts: THREE.BufferGeometry[] = [];
  for (const c of centers) {
    for (let k = 0; k < 4; k++) {
      const sz = 2.85;
      const spray = new THREE.PlaneGeometry(sz, sz, 2, 2);
      spray.translate(0, sz * 0.35, 0);
      spray.rotateX(Math.PI * 0.28);
      spray.rotateY(c.yaw + (k * Math.PI) / 2);
      spray.translate(c.x, c.y, c.z);
      foliageParts.push(spray);
    }
  }
  const foliageGeo = mergeGeometries(foliageParts, false);
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Archetype #3 for Thunderhead Peaks: Towering Western Red Cedar (fluted trunk + tiered bough sprays)
 */
function buildWesternRedCedarGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.12, 4.5, 0.05),
        new THREE.Vector3(-0.08, 9.8, -0.06),
        new THREE.Vector3(0.0, 15.2, 0.0),
      ],
      0.56,
      0.06,
      10,
      7
    )
  );
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2 + 0.35;
    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(Math.cos(a) * 0.25, 0.85, Math.sin(a) * 0.25),
          new THREE.Vector3(Math.cos(a) * 0.92, 0.15, Math.sin(a) * 0.92),
          new THREE.Vector3(Math.cos(a) * 1.45, -0.45, Math.sin(a) * 1.45),
        ],
        0.24,
        0.05,
        5,
        5
      )
    );
  }
  const foliageParts: THREE.BufferGeometry[] = [];
  for (let tier = 0; tier < 9; tier++) {
    const f = tier / 8;
    const h = 3.2 + f * 11.4;
    const wCount = Math.max(4, Math.round(7 - f * 3));
    const reach = (1 - f * 0.68) * 3.1 + 0.7;
    for (let k = 0; k < wCount; k++) {
      const yaw = (k / wCount) * Math.PI * 2 + tier * 0.85 + rand() * 0.25;
      const limbEnd = new THREE.Vector3(
        Math.cos(yaw) * reach,
        h - 0.55,
        Math.sin(yaw) * reach
      );
      trunkParts.push(
        createWoodLimbGeo(
          [
            new THREE.Vector3(0, h, 0),
            new THREE.Vector3(limbEnd.x * 0.5, h - 0.25, limbEnd.z * 0.5),
            limbEnd,
          ],
          0.085,
          0.02,
          5,
          4
        )
      );
      const sprayW = 1.9 + (1 - f) * 1.6;
      const spray = new THREE.PlaneGeometry(sprayW, sprayW * 0.85, 2, 2);
      spray.rotateX(Math.PI * 0.36);
      spray.rotateY(-yaw + Math.PI * 0.5);
      spray.translate(limbEnd.x * 0.78, h - 0.35, limbEnd.z * 0.78);
      foliageParts.push(spray);
    }
  }
  const trunkGeo = mergeGeometries(trunkParts, false);
  const foliageGeo = mergeGeometries(foliageParts, false);
  trunkParts.forEach((g) => g.dispose());
  foliageParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

/**
 * Archetype #7 for Thunderhead Peaks: Gnarled Wind-Swept Snow Whitebark Pine
 */
function buildSnowWhitebarkPineGeometries(rand: () => number): {
  trunkGeo: THREE.BufferGeometry;
  foliageGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const trunkParts: THREE.BufferGeometry[] = [];
  const foliageParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];

  const forks = 3;
  trunkParts.push(
    createWoodLimbGeo(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.32, 2.2, 0.14),
        new THREE.Vector3(-0.18, 4.4, -0.1),
      ],
      0.38,
      0.16,
      7,
      6
    )
  );
  for (let i = 0; i < forks; i++) {
    const yaw = (i / forks) * Math.PI * 2 + 0.4;
    const reach = 2.4 + rand() * 0.8;
    const topY = 7.4 + rand() * 1.8;
    const end = new THREE.Vector3(Math.cos(yaw) * reach, topY, Math.sin(yaw) * reach);
    trunkParts.push(
      createWoodLimbGeo(
        [
          new THREE.Vector3(-0.12, 4.2, -0.05),
          new THREE.Vector3(end.x * 0.48, 5.8, end.z * 0.48),
          end,
        ],
        0.15,
        0.04,
        6,
        5
      )
    );
    for (let k = 0; k < 4; k++) {
      const sp = new THREE.PlaneGeometry(2.6, 2.4, 2, 2);
      sp.rotateX(Math.PI * 0.25);
      sp.rotateY(yaw + (k * Math.PI) / 2);
      sp.translate(end.x, end.y, end.z);
      foliageParts.push(sp);
    }
    const pad = createSnowCushionGeo(1.35, 0.42, 1.35, i * 2.1);
    pad.translate(end.x, end.y + 0.45, end.z);
    snowParts.push(pad);
  }
  const trunkGeo = mergeGeometries(trunkParts, false);
  const foliageGeo = mergeGeometries(foliageParts, false);
  const snowGeo = mergeGeometries(snowParts, false);
  trunkParts.forEach((g) => g.dispose());
  foliageParts.forEach((g) => g.dispose());
  snowParts.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo, snowGeo };
}

export function createEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  materials: MaterialLibrary,
  isSoftwareGl: boolean,
  initialTod: TimeOfDay,
  reserveId: ReserveId = 'timberline'
): EnvironmentRig {
  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';
  const isThunderhead = reserveId === 'thunderhead_peaks';
  const playableRadius = getPlayableRadius(reserveId);
  const camp = getCampCoords(reserveId);
  const padCoords = getOutpostPadCoords(reserveId);
  const lightingTable = isThunderhead
    ? THUNDERHEAD_TIME_CONFIGS
    : isTianShan
      ? TIAN_SHAN_TIME_CONFIGS
      : isYukon
        ? YUKON_TIME_CONFIGS
        : TIME_CONFIGS;

  const group = new THREE.Group();
  const obstacles: TreeObstacle[] = [];
  const collidableMeshes: THREE.Object3D[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Procedural Sky Reflection Environment (cached per renderer across reserve switches)
  let envTex = cachedEnvByRenderer.get(renderer);
  if (!envTex) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    cachedEnvByRenderer.set(renderer, envTex);
  }
  scene.environment = envTex;
  scene.environmentIntensity = 0.48;

  // 3-Point Atmospheric Outdoor Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xa7cce3, 0x4b4730, 0.72);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe0ad, 2.35);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 220;
  const shadowBound = 58;
  sunLight.shadow.camera.left = -shadowBound;
  sunLight.shadow.camera.right = shadowBound;
  sunLight.shadow.camera.top = shadowBound;
  sunLight.shadow.camera.bottom = -shadowBound;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x88b4cf, 0.45);
  rimLight.position.set(-110, 65, -120);
  scene.add(rimLight);

  // Expanded Atmospheric Sky Dome supporting 4x Thunderhead map + 60x Long-Range Binoculars
  const skyGeo = new THREE.SphereGeometry(4400, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x4b7496) },
      horizonColor: { value: new THREE.Color(0xa2b6be) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y * 1.45, 0.0, 1.0);
        vec3 base = mix(horizonColor, topColor, pow(h, 0.62));
        float wisp = sin(d.x * 7.0 + d.z * 5.0) * cos(d.z * 8.0 - d.x * 4.0) * 0.04;
        base += vec3(wisp * (1.0 - h));
        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // Starfield Points
  const starCount = 540;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.12 + Math.random() * 0.88);
    const r = 4000;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe8f0ff,
    size: 2.0,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  group.add(starField);
  disposables.push(starGeo, starMat);

  // Yukon Divide & Thunderhead Peaks: Animated Northern Lights (Aurora Borealis) + GPU Snow
  let auroraMesh: THREE.Mesh | null = null;
  let auroraMeshB: THREE.Mesh | null = null;
  let auroraMat: THREE.ShaderMaterial | null = null;
  let snowPoints: THREE.Points | null = null;
  let snowShaderMat: THREE.ShaderMaterial | null = null;

  if (isYukon || isThunderhead) {
    const auroraGeo = new THREE.PlaneGeometry(
      isThunderhead ? 2400 : 920,
      isThunderhead ? 440 : 260,
      isThunderhead ? 64 : 48,
      8
    );
    auroraGeo.translate(0, isThunderhead ? 420 : 185, isThunderhead ? -1150 : -420);
    auroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.008 + uTime * 0.35) * 68.0 + cos(p.x * 0.019 - uTime * 0.24) * 28.0;
          p.y += sin(p.x * 0.012 + uTime * 0.45) * 22.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
          float curtain = pow(sin(vUv.x * 20.0 + uTime * 0.48) * 0.5 + 0.5, 2.1) * 0.65
                        + pow(sin(vUv.x * 38.0 - uTime * 0.64) * 0.5 + 0.5, 3.0) * 0.48;
          float vert = smoothstep(0.0, 0.30, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
          float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          vec3 green = vec3(0.18, 0.96, 0.58);
          vec3 cyan = vec3(0.22, 0.84, 0.98);
          vec3 violet = vec3(0.56, 0.32, 0.94);
          vec3 col = mix(green, cyan, vUv.y * 0.72);
          col = mix(col, violet, smoothstep(0.62, 1.0, vUv.y) * 0.62);
          float alpha = curtain * vert * edge * uIntensity * 0.78;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    group.add(auroraMesh);
    disposables.push(auroraGeo, auroraMat);

    if (isThunderhead) {
      const auroraGeoB = new THREE.PlaneGeometry(2100, 380, 56, 8);
      auroraGeoB.rotateY(Math.PI * 0.65);
      auroraGeoB.translate(820, 460, 420);
      auroraMeshB = new THREE.Mesh(auroraGeoB, auroraMat);
      group.add(auroraMeshB);
      disposables.push(auroraGeoB);
    }

    // Falling Snow Particle Sprite Canvas (zero per-frame JS animation / zero buffer re-uploads!)
    const sCanvas = document.createElement('canvas');
    sCanvas.width = 32;
    sCanvas.height = 32;
    const sCtx = sCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(245, 250, 255, 0.95)');
    grad.addColorStop(0.5, 'rgba(218, 236, 255, 0.55)');
    grad.addColorStop(1, 'rgba(218, 236, 255, 0.0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 32, 32);
    const snowTex = new THREE.CanvasTexture(sCanvas);
    snowTex.colorSpace = THREE.SRGBColorSpace;

    const snowCount = isSoftwareGl ? 650 : 1400;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 90;
      snowPositions[i * 3 + 1] = Math.random() * 46;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      snowSeeds[i] = 0.65 + Math.random() * 0.7;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(snowSeeds, 1));
    snowShaderMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uWindXZ: { value: new THREE.Vector2(1, 0) },
        uPlayerXZ: { value: new THREE.Vector2(camp.x, camp.z) },
        uSnowTex: { value: snowTex },
      },
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        uniform vec2 uWindXZ;
        uniform vec2 uPlayerXZ;
        void main() {
          vec3 p = position;
          float swayX = sin(uTime * 1.55 + aSeed * 19.3) * 0.65;
          float swayZ = cos(uTime * 1.35 + aSeed * 23.7) * 0.65;
          p.x += uWindXZ.x * uTime * 1.45 * aSeed + swayX - uPlayerXZ.x;
          p.z += uWindXZ.y * uTime * 1.45 * aSeed + swayZ - uPlayerXZ.y;
          p.y -= (3.6 + aSeed * 2.4) * uTime;
          p.x = mod(p.x + 45.0, 90.0) - 45.0;
          p.z = mod(p.z + 45.0, 90.0) - 45.0;
          p.y = mod(p.y, 46.0) - 2.0;
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(185.0 / max(1.0, -mvPos.z), 2.5, 13.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSnowTex;
        void main() {
          vec4 tex = texture2D(uSnowTex, gl_PointCoord);
          if (tex.a < 0.04) discard;
          gl_FragColor = vec4(tex.rgb, tex.a * 0.78);
        }
      `,
    });
    snowPoints = new THREE.Points(snowGeo, snowShaderMat);
    snowPoints.frustumCulled = false;
    group.add(snowPoints);
    disposables.push(snowTex, snowGeo, snowShaderMat);
  }

  const rand = seededRand(
    isThunderhead ? 91347 : isTianShan ? 65219 : isYukon ? 88421 : 42071
  );

  // =========================================================================
  // 1. BOTANICAL TREE SPECIES PER RESERVE (8 DISTINCT TREES IN THUNDERHEAD!)
  // =========================================================================
  interface TreeBatchSpec {
    maxCount: number;
    trunkGeo: THREE.BufferGeometry;
    foliageGeo: THREE.BufferGeometry;
    snowGeo?: THREE.BufferGeometry;
    barkMat: THREE.Material;
    foliageMat: THREE.Material;
    minAlt: number;
    maxAlt: number;
    scaleRange: [number, number];
    tintBase: [number, number, number];
    riverPrefer: number;
    snowyOnly?: boolean;
    trunkInst?: THREE.InstancedMesh;
    foliageInst?: THREE.InstancedMesh;
    snowInst?: THREE.InstancedMesh;
    count: number;
  }

  let treeSpecs: TreeBatchSpec[];
  if (isThunderhead) {
    // 8 Ultra-Realistic Distinct Alpine Tree Species across Hilly Timberlands (0..3) & Snowy Boreal Ridges (4..7)
    const thFirGeo = buildDouglasPineGeometries(rand);
    const thHemlockGeo = buildWeepingSpruceGeometries(rand);
    const thCedarGeo = buildWesternRedCedarGeometries(rand);
    const thLarchGeo = buildGoldenGinkgoGeometries(rand);
    const thBlackSpruceGeo = buildYukonSnowSpruceGeometries(rand);
    const thFrostPineGeo = buildYukonSnowPineGeometries(rand);
    const thWhitebarkGeo = buildSnowWhitebarkPineGeometries(rand);
    const thFrostOakGeo = buildYukonDarkOakGeometries(rand);
    disposables.push(
      thFirGeo.trunkGeo,
      thFirGeo.foliageGeo,
      thHemlockGeo.trunkGeo,
      thHemlockGeo.foliageGeo,
      thCedarGeo.trunkGeo,
      thCedarGeo.foliageGeo,
      thLarchGeo.trunkGeo,
      thLarchGeo.foliageGeo,
      thBlackSpruceGeo.trunkGeo,
      thBlackSpruceGeo.foliageGeo,
      thBlackSpruceGeo.snowGeo,
      thFrostPineGeo.trunkGeo,
      thFrostPineGeo.foliageGeo,
      thFrostPineGeo.snowGeo,
      thWhitebarkGeo.trunkGeo,
      thWhitebarkGeo.foliageGeo,
      thWhitebarkGeo.snowGeo,
      thFrostOakGeo.trunkGeo,
      thFrostOakGeo.foliageGeo,
      thFrostOakGeo.snowGeo
    );

    treeSpecs = [
      {
        // 1. Giant Mountain Douglas Fir (Hilly Timberlands)
        maxCount: 520,
        trunkGeo: thFirGeo.trunkGeo,
        foliageGeo: thFirGeo.foliageGeo,
        barkMat: materials.pineBark,
        foliageMat: materials.pineFoliage,
        minAlt: 0.7,
        maxAlt: 72,
        scaleRange: [0.95, 1.75],
        tintBase: [0.85, 0.95, 0.82],
        riverPrefer: 0,
        snowyOnly: false,
        count: 0,
      },
      {
        // 2. Weeping Mountain Hemlock (Hilly Timberlands)
        maxCount: 420,
        trunkGeo: thHemlockGeo.trunkGeo,
        foliageGeo: thHemlockGeo.foliageGeo,
        barkMat: materials.oakBark,
        foliageMat: materials.alpineHemlockFoliage,
        minAlt: 1.5,
        maxAlt: 74,
        scaleRange: [0.9, 1.65],
        tintBase: [0.86, 0.98, 0.9],
        riverPrefer: -0.1,
        snowyOnly: false,
        count: 0,
      },
      {
        // 3. Western Red Cedar (Hilly Timberlands)
        maxCount: 380,
        trunkGeo: thCedarGeo.trunkGeo,
        foliageGeo: thCedarGeo.foliageGeo,
        barkMat: materials.alpineCedarBark,
        foliageMat: materials.alpineCedarFoliage,
        minAlt: 0.8,
        maxAlt: 58,
        scaleRange: [0.92, 1.7],
        tintBase: [0.88, 0.98, 0.84],
        riverPrefer: 0.3,
        snowyOnly: false,
        count: 0,
      },
      {
        // 4. Golden Subalpine Larch (Hilly Timberlands)
        maxCount: 310,
        trunkGeo: thLarchGeo.trunkGeo,
        foliageGeo: thLarchGeo.foliageGeo,
        barkMat: materials.birchBark,
        foliageMat: materials.alpineLarchFoliage,
        minAlt: 2.0,
        maxAlt: 68,
        scaleRange: [0.85, 1.48],
        tintBase: [1.0, 0.96, 0.78],
        riverPrefer: 0.1,
        snowyOnly: false,
        count: 0,
      },
      {
        // 5. Snow-Laden Boreal Black Spruce (Snowy Boreal Ridges)
        maxCount: 480,
        trunkGeo: thBlackSpruceGeo.trunkGeo,
        foliageGeo: thBlackSpruceGeo.foliageGeo,
        snowGeo: thBlackSpruceGeo.snowGeo,
        barkMat: materials.pineBark,
        foliageMat: materials.yukonSpruceFoliage,
        minAlt: 0.7,
        maxAlt: 76,
        scaleRange: [0.9, 1.68],
        tintBase: [0.9, 0.96, 1.0],
        riverPrefer: 0.1,
        snowyOnly: true,
        count: 0,
      },
      {
        // 6. Frosted Ponderosa Pine (Snowy Boreal Ridges)
        maxCount: 390,
        trunkGeo: thFrostPineGeo.trunkGeo,
        foliageGeo: thFrostPineGeo.foliageGeo,
        snowGeo: thFrostPineGeo.snowGeo,
        barkMat: materials.alpineCedarBark,
        foliageMat: materials.yukonPineFoliage,
        minAlt: 1.0,
        maxAlt: 74,
        scaleRange: [0.86, 1.56],
        tintBase: [0.92, 0.97, 1.0],
        riverPrefer: 0,
        snowyOnly: true,
        count: 0,
      },
      {
        // 7. Gnarled Snowy Whitebark Pine (Snowy Boreal Ridges)
        maxCount: 320,
        trunkGeo: thWhitebarkGeo.trunkGeo,
        foliageGeo: thWhitebarkGeo.foliageGeo,
        snowGeo: thWhitebarkGeo.snowGeo,
        barkMat: materials.whitebarkPineMat,
        foliageMat: materials.yukonSpruceFoliage,
        minAlt: 2.5,
        maxAlt: 82,
        scaleRange: [0.88, 1.52],
        tintBase: [0.95, 0.97, 1.0],
        riverPrefer: -0.2,
        snowyOnly: true,
        count: 0,
      },
      {
        // 8. Snow-Draped Boreal Timber Oak (Snowy Boreal Ridges)
        maxCount: 280,
        trunkGeo: thFrostOakGeo.trunkGeo,
        foliageGeo: thFrostOakGeo.foliageGeo,
        snowGeo: thFrostOakGeo.snowGeo,
        barkMat: materials.yukonDarkOakBark,
        foliageMat: materials.yukonDarkOakFoliage,
        minAlt: 0.7,
        maxAlt: 54,
        scaleRange: [0.82, 1.44],
        tintBase: [0.94, 0.96, 1.0],
        riverPrefer: 0.25,
        snowyOnly: true,
        count: 0,
      },
    ];
  } else if (isTianShan) {
    const tsSpruceGeo = buildTianShanSpruceGeometries(rand);
    const tsPeachGeo = buildWildPeachBlossomGeometries(rand);
    const tsBambooGeo = buildHighlandBambooGeometries(rand);
    const tsGinkgoGeo = buildGoldenGinkgoGeometries(rand);
    disposables.push(
      tsSpruceGeo.trunkGeo,
      tsSpruceGeo.foliageGeo,
      tsPeachGeo.trunkGeo,
      tsPeachGeo.foliageGeo,
      tsBambooGeo.trunkGeo,
      tsBambooGeo.foliageGeo,
      tsGinkgoGeo.trunkGeo,
      tsGinkgoGeo.foliageGeo
    );

    treeSpecs = [
      {
        // 0. Tien Shan / Highland Mountain Cypress & Spruce (High peaks & foothills)
        maxCount: 520,
        trunkGeo: tsSpruceGeo.trunkGeo,
        foliageGeo: tsSpruceGeo.foliageGeo,
        barkMat: materials.tianShanSpruceBark,
        foliageMat: materials.tianShanSpruceFoliage,
        minAlt: 1.4,
        maxAlt: 48,
        scaleRange: [0.85, 1.55],
        tintBase: [0.92, 0.98, 0.94],
        riverPrefer: -0.1,
        count: 0,
      },
      {
        // 1. Savanna Wild Fig / Blossom Trees
        maxCount: 380,
        trunkGeo: tsPeachGeo.trunkGeo,
        foliageGeo: tsPeachGeo.foliageGeo,
        barkMat: materials.wildPeachBark,
        foliageMat: materials.wildPeachFoliage,
        minAlt: 0.55,
        maxAlt: 26,
        scaleRange: [0.84, 1.42],
        tintBase: [1.0, 0.96, 0.98],
        riverPrefer: 0.35,
        count: 0,
      },
      {
        // 2. Giant Bamboo Clumps (Dense across Bamboo Groves mainland & Base Camp)
        maxCount: 920,
        trunkGeo: tsBambooGeo.trunkGeo,
        foliageGeo: tsBambooGeo.foliageGeo,
        barkMat: materials.bambooCulmMat,
        foliageMat: materials.bambooFoliageMat,
        minAlt: 0.35,
        maxAlt: 24,
        scaleRange: [0.92, 1.56],
        tintBase: [0.95, 1.0, 0.88],
        riverPrefer: 0.45,
        count: 0,
      },
      {
        // 3. Ancient Golden Acacia / Ginkgo Canopy
        maxCount: 420,
        trunkGeo: tsGinkgoGeo.trunkGeo,
        foliageGeo: tsGinkgoGeo.foliageGeo,
        barkMat: materials.goldenGinkgoBark,
        foliageMat: materials.goldenGinkgoFoliage,
        minAlt: 0.7,
        maxAlt: 28,
        scaleRange: [0.88, 1.5],
        tintBase: [1.0, 0.96, 0.85],
        riverPrefer: 0.15,
        count: 0,
      },
    ];
  } else if (isYukon) {
    const ySpruceGeo = buildYukonSnowSpruceGeometries(rand);
    const yPineGeo = buildYukonSnowPineGeometries(rand);
    const yOakGeo = buildYukonSnowOakGeometries(rand);
    const yDarkOakGeo = buildYukonDarkOakGeometries(rand);
    disposables.push(
      ySpruceGeo.trunkGeo,
      ySpruceGeo.foliageGeo,
      ySpruceGeo.snowGeo,
      yPineGeo.trunkGeo,
      yPineGeo.foliageGeo,
      yPineGeo.snowGeo,
      yOakGeo.trunkGeo,
      yOakGeo.foliageGeo,
      yOakGeo.snowGeo,
      yDarkOakGeo.trunkGeo,
      yDarkOakGeo.foliageGeo,
      yDarkOakGeo.snowGeo
    );

    treeSpecs = [
      {
        // 0. Yukon Snow-Laden Black Spruce
        maxCount: 380,
        trunkGeo: ySpruceGeo.trunkGeo,
        foliageGeo: ySpruceGeo.foliageGeo,
        snowGeo: ySpruceGeo.snowGeo,
        barkMat: materials.pineBark,
        foliageMat: materials.yukonSpruceFoliage,
        minAlt: 0.7,
        maxAlt: 42,
        scaleRange: [0.82, 1.54],
        tintBase: [0.92, 0.96, 1.0],
        riverPrefer: 0.1,
        count: 0,
      },
      {
        // 1. Yukon Snow-Crusted Northern Pine
        maxCount: 290,
        trunkGeo: yPineGeo.trunkGeo,
        foliageGeo: yPineGeo.foliageGeo,
        snowGeo: yPineGeo.snowGeo,
        barkMat: materials.pineBark,
        foliageMat: materials.yukonPineFoliage,
        minAlt: 0.7,
        maxAlt: 38,
        scaleRange: [0.78, 1.46],
        tintBase: [0.92, 0.96, 1.0],
        riverPrefer: 0,
        count: 0,
      },
      {
        // 2. Yukon Frosted Boreal White Oak
        maxCount: 165,
        trunkGeo: yOakGeo.trunkGeo,
        foliageGeo: yOakGeo.foliageGeo,
        snowGeo: yOakGeo.snowGeo,
        barkMat: materials.yukonOakBark,
        foliageMat: materials.yukonOakFoliage,
        minAlt: 0.45,
        maxAlt: 22,
        scaleRange: [0.76, 1.32],
        tintBase: [0.95, 0.96, 0.98],
        riverPrefer: 0.35,
        count: 0,
      },
      {
        // 3. Yukon Heavy Snow-Blanketed Dark Oak
        maxCount: 155,
        trunkGeo: yDarkOakGeo.trunkGeo,
        foliageGeo: yDarkOakGeo.foliageGeo,
        snowGeo: yDarkOakGeo.snowGeo,
        barkMat: materials.yukonDarkOakBark,
        foliageMat: materials.yukonDarkOakFoliage,
        minAlt: 0.55,
        maxAlt: 26,
        scaleRange: [0.78, 1.36],
        tintBase: [0.96, 0.97, 1.0],
        riverPrefer: 0.15,
        count: 0,
      },
    ];
  } else {
    const pineGeo = buildDouglasPineGeometries(rand);
    const spruceGeo = buildWeepingSpruceGeometries(rand);
    const birchGeo = buildSilverBirchGeometries(rand);
    const oakGeo = buildMountainOakGeometries(rand);
    disposables.push(
      pineGeo.trunkGeo,
      pineGeo.foliageGeo,
      spruceGeo.trunkGeo,
      spruceGeo.foliageGeo,
      birchGeo.trunkGeo,
      birchGeo.foliageGeo,
      oakGeo.trunkGeo,
      oakGeo.foliageGeo
    );

    treeSpecs = [
      {
        // 0. Douglas Fir / Pine
        maxCount: 440,
        trunkGeo: pineGeo.trunkGeo,
        foliageGeo: pineGeo.foliageGeo,
        barkMat: materials.pineBark,
        foliageMat: materials.pineFoliage,
        minAlt: 0.7,
        maxAlt: 44,
        scaleRange: [0.85, 1.65],
        tintBase: [0.88, 0.96, 0.84],
        riverPrefer: 0,
        count: 0,
      },
      {
        // 1. Weeping Subalpine Spruce
        maxCount: 320,
        trunkGeo: spruceGeo.trunkGeo,
        foliageGeo: spruceGeo.foliageGeo,
        barkMat: materials.pineBark,
        foliageMat: materials.spruceFoliage,
        minAlt: 3.5,
        maxAlt: 46,
        scaleRange: [0.9, 1.55],
        tintBase: [0.9, 0.98, 0.86],
        riverPrefer: -0.2,
        count: 0,
      },
      {
        // 2. Silver Paper Birch
        maxCount: 235,
        trunkGeo: birchGeo.trunkGeo,
        foliageGeo: birchGeo.foliageGeo,
        barkMat: materials.birchBark,
        foliageMat: materials.birchFoliage,
        minAlt: 0.4,
        maxAlt: 24,
        scaleRange: [0.85, 1.45],
        tintBase: [0.98, 1.0, 0.88],
        riverPrefer: 0.45,
        count: 0,
      },
      {
        // 3. Mountain Oak
        maxCount: 175,
        trunkGeo: oakGeo.trunkGeo,
        foliageGeo: oakGeo.foliageGeo,
        barkMat: materials.oakBark,
        foliageMat: materials.oakFoliage,
        minAlt: 1.0,
        maxAlt: 24,
        scaleRange: [0.85, 1.5],
        tintBase: [0.92, 0.96, 0.84],
        riverPrefer: 0.2,
        count: 0,
      },
    ];
  }

  // Partition large world-wide InstancedMesh sets into a 4x4 spatial sector grid
  // so Three.js GPU-frustum-culls ~70% of off-screen trees, shrubs, rocks, snowdrifts, and grass!
  interface InstanceRecord {
    x: number;
    z: number;
    matrix: THREE.Matrix4;
    color?: THREE.Color;
  }

  interface SpatialSector {
    mesh: THREE.InstancedMesh;
    cx: number;
    cz: number;
    halfDiag: number;
    tier: 'scatter' | 'medium' | 'tree';
  }
  const spatialSectors: SpatialSector[] = [];

  const addSpatialBatches = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    records: InstanceRecord[],
    opts: {
      castShadow?: boolean;
      receiveShadow?: boolean;
      collidable?: boolean;
      gridSpan?: number;
      gridN?: number;
      tier?: 'scatter' | 'medium' | 'tree';
    } = {}
  ) => {
    if (records.length === 0) return;
    const gridN = opts.gridN ?? 6;
    const halfSpan = opts.gridSpan ?? 800;
    const cellSize = (halfSpan * 2) / gridN;
    const halfDiag = cellSize * 0.7071 + 14;
    const buckets: InstanceRecord[][] = Array.from({ length: gridN * gridN }, () => []);

    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      const cx = Math.max(0, Math.min(gridN - 1, Math.floor((r.x + halfSpan) / cellSize)));
      const cz = Math.max(0, Math.min(gridN - 1, Math.floor((r.z + halfSpan) / cellSize)));
      buckets[cz * gridN + cx].push(r);
    }

    const hasColor = Boolean(records[0].color);
    const tier = opts.tier ?? 'tree';
    for (let b = 0; b < buckets.length; b++) {
      const cell = buckets[b];
      if (cell.length === 0) continue;
      const bx = b % gridN;
      const bz = Math.floor(b / gridN);
      const cellCenterX = -halfSpan + (bx + 0.5) * cellSize;
      const cellCenterZ = -halfSpan + (bz + 0.5) * cellSize;
      const inst = new THREE.InstancedMesh(geo, mat, cell.length);
      inst.castShadow = Boolean(opts.castShadow);
      inst.receiveShadow = opts.receiveShadow ?? true;
      for (let i = 0; i < cell.length; i++) {
        inst.setMatrixAt(i, cell[i].matrix);
        if (hasColor && cell[i].color) {
          inst.setColorAt(i, cell[i].color!);
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
      spatialSectors.push({ mesh: inst, cx: cellCenterX, cz: cellCenterZ, halfDiag, tier });
      if (opts.collidable) collidableMeshes.push(inst);
    }
  };

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const tmpNorm = new THREE.Vector3();

  // Exact Base Camp Station positions to protect fire, tents, spawn, and East Dock
  const islandPads = [
    { x: camp.x + Math.cos(-Math.PI * 0.2) * 13.5, z: camp.z + Math.sin(-Math.PI * 0.2) * 13.5 },
    { x: camp.x + Math.cos(Math.PI * 0.22) * 13.8, z: camp.z + Math.sin(Math.PI * 0.22) * 13.8 },
    { x: camp.x + Math.cos(Math.PI * 0.65) * 13.8, z: camp.z + Math.sin(Math.PI * 0.65) * 13.8 },
    { x: camp.x + Math.cos(Math.PI * 1.12) * 13.6, z: camp.z + Math.sin(Math.PI * 1.12) * 13.6 },
    { x: camp.x + Math.cos(-Math.PI * 0.62) * 15.2, z: camp.z + Math.sin(-Math.PI * 0.62) * 15.2 },
  ];
  const isStarterCampSpotClear = (x: number, z: number, tentClearance: number): boolean => {
    const lx = x - camp.x;
    const lz = z - camp.z;
    const r = Math.hypot(lx, lz);
    if (r < 9.2) return false; // Central campfire + benches + spawn
    if (Math.hypot(lx, lz - 6.5) < 4.5) return false; // Spawn point
    if (lx > 13.5 && Math.abs(lz) < 5.3) return false; // East Boat Dock walkway corridor
    if (islandPads.some((p) => Math.hypot(x - p.x, z - p.z) < tentClearance)) return false;
    return true;
  };

  // Sample 8 perimeter points + center across footprint so props NEVER float on hills!
  const sampleFootprintMinMax = (x: number, z: number, rFoot: number, yc: number) => {
    const d = rFoot * 0.7071;
    let minY = yc;
    let maxY = yc;
    const pts: Array<[number, number]> = [
      [x + rFoot, z],
      [x - rFoot, z],
      [x, z + rFoot],
      [x, z - rFoot],
      [x + d, z + d],
      [x - d, z + d],
      [x + d, z - d],
      [x - d, z - d],
    ];
    for (let i = 0; i < pts.length; i++) {
      const h = renderedTerrainHeightAt(pts[i][0], pts[i][1], reserveId);
      if (h < minY) minY = h;
      if (h > maxY) maxY = h;
    }
    return { minY, maxY };
  };

  const treeRecordsBySpec: InstanceRecord[][] = treeSpecs.map(() => []);

  // Place sculpted 3D trees right around Base Camp perimeter & between stations first!
  const campTreePositions: Array<{ x: number; z: number }> = [];
  const campTreeTarget = isTianShan ? 46 : 26;
  const campTreeAttempts = isTianShan ? 680 : 420;
  for (let attempt = 0; attempt < campTreeAttempts && campTreePositions.length < campTreeTarget; attempt++) {
    const a = rand() * Math.PI * 2;
    const r = isTianShan ? 16.5 + rand() * 18.0 : 16.8 + rand() * 10.6;
    const x = camp.x + Math.cos(a) * r;
    const z = camp.z + Math.sin(a) * r;
    if (!isStarterCampSpotClear(x, z, 5.8)) continue;
    const y = renderedTerrainHeightAt(x, z, reserveId);
    if (y < CREEK_WATER_LEVEL + 0.95) continue;
    if (campTreePositions.some((t) => Math.hypot(x - t.x, z - t.z) < (isTianShan ? 3.4 : 4.2))) continue;
    const specIdx = isTianShan
      ? (attempt % 5 === 0 ? 3 : attempt % 5 === 1 ? 1 : 2) // Lush Bamboo Groves + Acacia/Fig framing Base Camp
      : isThunderhead
        ? (attempt % 3 === 0 ? 4 : attempt % 3 === 1 ? 5 : 6) // Snow-Laden Black Spruce, Frosted Pine, Whitebark Pine
        : attempt % 4;
    const scale = 0.8 + rand() * 0.45;
    campTreePositions.push({ x, z });

    const sp = treeSpecs[specIdx];
    dummy.position.set(x, y - 0.38, z);
    dummy.rotation.set((rand() - 0.5) * 0.04, rand() * Math.PI * 2, (rand() - 0.5) * 0.04);
    dummy.scale.set(scale * (0.9 + rand() * 0.18), scale, scale * (0.9 + rand() * 0.18));
    dummy.updateMatrix();
    const tint = isYukon ? 0.9 + rand() * 0.16 : 0.84 + rand() * 0.28;
    const col = new THREE.Color(sp.tintBase[0] * tint, sp.tintBase[1] * tint, sp.tintBase[2] * tint);
    treeRecordsBySpec[specIdx].push({ x, z, matrix: dummy.matrix.clone(), color: col });
    obstacles.push({ x, z, radius: (specIdx === 3 ? 0.85 : 0.62) * scale, kind: 'tree' });
    sp.count++;
  }

  for (let idx = 0; idx < treeSpecs.length; idx++) {
    const sp = treeSpecs[idx];
    let attempts = 0;
    const maxAttempts = isThunderhead ? sp.maxCount * 42 : isTianShan ? sp.maxCount * 22 : sp.maxCount * 16;
    while (sp.count < sp.maxCount && attempts < maxAttempts) {
      attempts++;
      const angle = rand() * Math.PI * 2;
      const radius = isThunderhead
        ? THUNDERHEAD_LAKE_RADIUS + 8 + Math.pow(rand(), 0.78) * (playableRadius + 300 - THUNDERHEAD_LAKE_RADIUS)
        : 38 + Math.pow(rand(), 0.72) * (playableRadius + 240);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = renderedTerrainHeightAt(x, z, reserveId);

      // Keep Base Camp clearing, Biome Outposts, Watchtowers & bridges clear
      if (Math.hypot(x - camp.x, z - camp.z) < (isTianShan ? 29 : 40)) continue;
      if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < (isThunderhead ? 26 : 22))) continue;
      if (isThunderhead && THUNDERHEAD_WATCHTOWERS.some((w) => Math.hypot(x - w.x, z - w.z) < 17)) continue;
      if (isPointNearForestBridge(x, z, 6.2, reserveId)) continue;

      const biome = getBiomeAt(x, z, reserveId);
      if (isThunderhead) {
        // STRICT 4-BIOME RULE: Trees grow ONLY in hilly_treed (0..3) and snowy_treed (4..7); ZERO trees in hilly_barren or snowy_barren!
        if (biome === 'hilly_barren' || biome === 'snowy_barren') continue;
        if (sp.snowyOnly && biome !== 'snowy_treed') continue;
        if (!sp.snowyOnly && biome !== 'hilly_treed') continue;
        if (y < CREEK_WATER_LEVEL + sp.minAlt || y > sp.maxAlt) continue;
        groundNormalAt(x, z, tmpNorm, reserveId);
        if (tmpNorm.y < 0.7) continue;
      } else {
        const mtnPocket = !isYukon && biome === 'mountains' ? mountainGreenPocketFactor(x, z) : 0;
        if (biome === 'plains') {
          if (isTianShan) {
            if (idx < 2 && rand() > 0.24) continue;
            if (idx === 2 && rand() > 0.14) continue;
            if (idx === 3 && rand() > 0.45) continue;
          } else {
            if (idx < 2 && rand() > (isYukon ? 0.16 : 0.1)) continue;
            if (idx >= 2 && rand() > (isYukon ? 0.18 : 0.22)) continue;
          }
        }
        if (biome === 'mountains') {
          if (isYukon) {
            if (idx >= 2 && rand() > 0.18) continue;
            if (y < CREEK_WATER_LEVEL + sp.minAlt || y > 44) continue;
          } else {
            if (mtnPocket < 0.22) {
              if (idx >= 2 || rand() > (isTianShan ? 0.22 : 0.08)) continue;
            } else {
              if (idx === 3 && y > 28) continue;
              if (idx === 2 && rand() > 0.48) continue;
            }
            if (y < CREEK_WATER_LEVEL + sp.minAlt || y > 52) continue;
          }
        } else {
          if (y < CREEK_WATER_LEVEL + sp.minAlt || y > sp.maxAlt) continue;
        }

        groundNormalAt(x, z, tmpNorm, reserveId);
        if (tmpNorm.y < (biome === 'mountains' ? (mtnPocket > 0.22 ? 0.72 : 0.78) : 0.8)) continue;

        const clearingNoise = Math.sin(x * 0.018) * Math.cos(z * 0.017);
        const clearingLimit = isTianShan ? 0.66 : 0.38;
        if (mtnPocket < 0.22 && clearingNoise > clearingLimit && radius < playableRadius - 35) continue;

        if (!isTianShan && sp.riverPrefer > 0.3 && biome === 'forest') {
          const creekDist = Math.abs(x - creekCenterXAt(z, reserveId));
          if (creekDist > 260 && rand() > 0.35) continue;
        }
      }

      const scale = sp.scaleRange[0] + rand() * (sp.scaleRange[1] - sp.scaleRange[0]);
      dummy.position.set(x, y - 0.35, z);
      dummy.rotation.set((rand() - 0.5) * 0.04, rand() * Math.PI * 2, (rand() - 0.5) * 0.04);
      dummy.scale.set(scale * (0.9 + rand() * 0.2), scale, scale * (0.9 + rand() * 0.2));
      dummy.updateMatrix();

      const tint = isYukon || sp.snowyOnly ? 0.88 + rand() * 0.18 : 0.78 + rand() * 0.36;
      const col = new THREE.Color(sp.tintBase[0] * tint, sp.tintBase[1] * tint, sp.tintBase[2] * tint);
      treeRecordsBySpec[idx].push({ x, z, matrix: dummy.matrix.clone(), color: col });

      if (Math.hypot(x, z) < playableRadius) {
        obstacles.push({ x, z, radius: (idx % 4 === 3 ? 0.88 : 0.65) * scale, kind: 'tree' });
      }
      sp.count++;
    }

    const treeGridSpan = isThunderhead ? 1720 : 920;
    const treeGridN = isThunderhead ? 8 : 6;
    const recs = treeRecordsBySpec[idx];
    const trunkRecs = recs.map((r) => ({ x: r.x, z: r.z, matrix: r.matrix }));
    addSpatialBatches(sp.trunkGeo, sp.barkMat, trunkRecs, {
      castShadow: !isSoftwareGl,
      receiveShadow: true,
      collidable: true,
      gridSpan: treeGridSpan,
      gridN: treeGridN,
    });
    addSpatialBatches(sp.foliageGeo, sp.foliageMat, recs, {
      castShadow: false,
      receiveShadow: true,
      collidable: false,
      gridSpan: treeGridSpan,
      gridN: treeGridN,
    });
    if (sp.snowGeo) {
      addSpatialBatches(sp.snowGeo, materials.yukonSnowMat, trunkRecs, {
        castShadow: false,
        receiveShadow: true,
        collidable: false,
        gridSpan: treeGridSpan,
        gridN: treeGridN,
      });
    }
  }

  // 1B. Sculpted 3D Wilderness Shrubs (frustum-culled spatial sectors, no shadow overhead)
  const shrubMax = isYukon ? 320 : 400;
  let shrubStemGeo: THREE.BufferGeometry;
  let shrubCapGeo: THREE.BufferGeometry;
  let shrubStemMat: THREE.Material;
  let shrubCapMat: THREE.Material;
  if (isYukon) {
    const yShrubGeo = buildYukonSnowShrubGeometries(rand);
    disposables.push(yShrubGeo.stemGeo, yShrubGeo.snowGeo);
    shrubStemGeo = yShrubGeo.stemGeo;
    shrubCapGeo = yShrubGeo.snowGeo;
    shrubStemMat = materials.yukonDarkOakBark;
    shrubCapMat = materials.yukonSnowMat;
  } else {
    const shrubGeo = buildWoodyShrubGeometries(rand);
    disposables.push(shrubGeo.stemGeo, shrubGeo.leafGeo);
    shrubStemGeo = shrubGeo.stemGeo;
    shrubCapGeo = shrubGeo.leafGeo;
    shrubStemMat = materials.oakBark;
    shrubCapMat = materials.birchFoliage;
  }

  const shrubStemRecs: InstanceRecord[] = [];
  const shrubCapRecs: InstanceRecord[] = [];
  for (let i = 0; i < 420 && shrubStemRecs.length < 42; i++) {
    const a = rand() * Math.PI * 2;
    const r = 10.2 + rand() * 18.2;
    const x = camp.x + Math.cos(a) * r;
    const z = camp.z + Math.sin(a) * r;
    if (!isStarterCampSpotClear(x, z, 4.9)) continue;
    const yc = renderedTerrainHeightAt(x, z, reserveId);
    if (yc < CREEK_WATER_LEVEL + 0.55) continue;
    const s = 0.72 + rand() * 0.58;
    const { minY } = sampleFootprintMinMax(x, z, 0.55 * s, yc);
    dummy.position.set(x, minY - 0.1 * s, z);
    dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    dummy.scale.set(s, s * (0.85 + rand() * 0.35), s);
    dummy.updateMatrix();
    const matCopy = dummy.matrix.clone();
    shrubStemRecs.push({ x, z, matrix: matCopy });
    let col: THREE.Color | undefined;
    if (!isYukon) {
      const tint = 0.8 + rand() * 0.34;
      col = new THREE.Color(0.86 * tint, 1.0 * tint, 0.76 * tint);
    }
    shrubCapRecs.push({ x, z, matrix: matCopy, color: col });
  }
  const shrubCountMax = isThunderhead ? 360 : isYukon ? 320 : 400;
  for (let i = 0; i < 3800 && shrubStemRecs.length < shrubCountMax; i++) {
    const a = rand() * Math.PI * 2;
    const r = 42 + Math.pow(rand(), 0.78) * (playableRadius - 55);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - camp.x, z - camp.z) < 38) continue;
    if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < 18)) continue;
    if (isThunderhead && THUNDERHEAD_WATCHTOWERS.some((w) => Math.hypot(x - w.x, z - w.z) < 16)) continue;
    if (isPointNearForestBridge(x, z, 4.5, reserveId)) continue;
    const biome = getBiomeAt(x, z, reserveId);
    if (isThunderhead && biome !== 'hilly_treed') continue;
    const mtnPocket = !isYukon && biome === 'mountains' ? mountainGreenPocketFactor(x, z) : 0;
    if (biome === 'mountains' && (isYukon ? rand() > 0.16 : mtnPocket < 0.25)) continue;
    if (biome === 'plains' && rand() > 0.38) continue;
    const yc = renderedTerrainHeightAt(x, z, reserveId);
    const maxShrubAlt = isThunderhead ? 56 : !isYukon && biome === 'mountains' ? 42 : 24;
    if (yc < CREEK_WATER_LEVEL + 0.45 || yc > maxShrubAlt) continue;
    groundNormalAt(x, z, tmpNorm, reserveId);
    if (tmpNorm.y < 0.74) continue;
    const s = 0.75 + rand() * 0.72;
    const { minY, maxY } = sampleFootprintMinMax(x, z, 0.58 * s, yc);
    if (maxY - minY > 0.55) continue;
    dummy.position.set(x, minY - 0.1 * s, z);
    dummy.rotation.set((rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1);
    dummy.scale.set(s, s * (0.85 + rand() * 0.35), s);
    dummy.updateMatrix();
    const matCopy = dummy.matrix.clone();
    shrubStemRecs.push({ x, z, matrix: matCopy });
    let col: THREE.Color | undefined;
    if (!isYukon) {
      const tint = 0.78 + rand() * 0.36;
      col = new THREE.Color(
        (biome === 'plains' ? 0.96 : 0.84) * tint,
        1.0 * tint,
        (biome === 'plains' ? 0.68 : 0.78) * tint
      );
    }
    shrubCapRecs.push({ x, z, matrix: matCopy, color: col });
  }
  const medGridSpan = isThunderhead ? 1480 : 720;
  addSpatialBatches(shrubStemGeo, shrubStemMat, shrubStemRecs, {
    castShadow: false,
    receiveShadow: true,
    gridSpan: medGridSpan,
    gridN: 8,
    tier: 'medium',
  });
  addSpatialBatches(shrubCapGeo, shrubCapMat, shrubCapRecs, {
    castShadow: false,
    receiveShadow: true,
    gridSpan: medGridSpan,
    gridN: 8,
    tier: 'medium',
  });

  // 2. Fallen Timber Logs
  const logCount = isThunderhead ? 110 : 75;
  const logGeo = new THREE.CylinderGeometry(0.24, 0.32, 6.4, 8, 2);
  logGeo.rotateZ(Math.PI / 2);
  disposables.push(logGeo);
  let logSnowGeo: THREE.BufferGeometry | null = null;
  if (isYukon) {
    logSnowGeo = createSnowCushionGeo(3.05, 0.24, 0.27, 2.5, true);
    logSnowGeo.translate(0, 0.18, 0);
    disposables.push(logSnowGeo);
  }
  const logRecs: InstanceRecord[] = [];
  for (let i = 0; i < 540 && logRecs.length < logCount; i++) {
    const a = rand() * Math.PI * 2;
    const r = 24 + rand() * (playableRadius - 40);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x - camp.x, z - camp.z) < 42) continue;
    if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < 20)) continue;
    if (isThunderhead && THUNDERHEAD_WATCHTOWERS.some((w) => Math.hypot(x - w.x, z - w.z) < 16)) continue;
    if (isPointNearForestBridge(x, z, 5.5, reserveId)) continue;
    const bLog = getBiomeAt(x, z, reserveId);
    if (isThunderhead) {
      if (bLog !== 'hilly_treed' && bLog !== 'snowy_treed') continue;
    } else if (bLog !== 'forest') {
      continue;
    }
    const y = renderedTerrainHeightAt(x, z, reserveId);
    if (y < CREEK_WATER_LEVEL + 0.6 || y > (isThunderhead ? 48 : 22)) continue;
    groundNormalAt(x, z, tmpNorm, reserveId);
    if (tmpNorm.y < 0.84) continue;

    dummy.position.set(x, y + 0.08, z);
    dummy.rotation.set(0.05, rand() * Math.PI * 2, 0.04);
    const s = 0.75 + rand() * 0.6;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    logRecs.push({ x, z, matrix: dummy.matrix.clone() });
  }
  addSpatialBatches(
    logGeo,
    isYukon ? materials.yukonDarkOakBark : materials.oakBark,
    logRecs,
    { castShadow: false, receiveShadow: true, gridSpan: medGridSpan, gridN: 6, tier: 'medium' }
  );
  if (logSnowGeo) {
    addSpatialBatches(logSnowGeo, materials.yukonSnowMat, logRecs, {
      castShadow: false,
      receiveShadow: true,
      gridSpan: medGridSpan,
      gridN: 6,
      tier: 'medium',
    });
  }

  // =========================================================================
  // 3. THREE SCULPTED GEOLOGICAL ROCK FORMATIONS (Spatial Frustum Culled!)
  // =========================================================================
  const graniteGeo = buildGraniteBoulderGeo();
  const slateGeo = buildSlateOutcropGeo();
  const cobbleGeo = buildRiverCobbleClusterGeo();
  disposables.push(graniteGeo, slateGeo, cobbleGeo);

  const rockScaleMult = isThunderhead ? 1.85 : 1.0;
  const rockConfigs = [
    { geo: graniteGeo, count: Math.round((isYukon ? 290 : 340) * rockScaleMult), scaleMin: 0.75, scaleMax: 3.9, riverOnly: false },
    { geo: slateGeo, count: Math.round((isYukon ? 205 : 240) * rockScaleMult), scaleMin: 1.0, scaleMax: 4.5, riverOnly: false },
    { geo: cobbleGeo, count: Math.round(115 * rockScaleMult), scaleMin: 0.65, scaleMax: 1.75, riverOnly: true },
  ];

  for (const rc of rockConfigs) {
    const rockRecs: InstanceRecord[] = [];
    let tries = 0;
    while (rockRecs.length < rc.count && tries < rc.count * 9) {
      tries++;
      let x = 0;
      let z = 0;
      let radius = 0;
      let mtnPocket = 0;
      if (rc.riverOnly) {
        if (isThunderhead) {
          const arm = Math.floor(rand() * 3);
          const s = THUNDERHEAD_LAKE_RADIUS + 10 + rand() * (playableRadius - THUNDERHEAD_LAKE_RADIUS - 30);
          const inv = Math.SQRT1_2;
          const off = (rand() > 0.5 ? 1 : -1) * (12 + rand() * 20);
          if (arm === 0) {
            x = -s * inv + off * inv;
            z = -s * inv - off * inv;
          } else if (arm === 1) {
            x = s * inv + off * inv;
            z = -s * inv + off * inv;
          } else {
            x = s * inv + off * inv;
            z = s * inv - off * inv;
          }
          radius = Math.hypot(x, z);
        } else {
          z = (rand() - 0.5) * (playableRadius * 1.75);
          x = creekCenterXAt(z, reserveId) + (rand() > 0.5 ? 1 : -1) * (10 + rand() * 24);
          radius = Math.hypot(x, z);
        }
      } else {
        const angle = rand() * Math.PI * 2;
        radius = 16 + rand() * (playableRadius + 180);
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        const biome = getBiomeAt(x, z, reserveId);
        if (isThunderhead) {
          if (biome === 'hilly_treed' && rand() > 0.55) continue;
          if (biome === 'snowy_treed' && rand() > 0.45) continue;
          // Higher rock density in barren rocky biomes!
        } else {
          if (biome === 'plains' && rand() > 0.24) continue;
          if (biome === 'forest' && rand() > 0.48) continue;
          if (!isYukon && biome === 'mountains') {
            mtnPocket = mountainGreenPocketFactor(x, z);
            if (mtnPocket > 0.54 && rand() > 0.14) continue;
          }
        }
      }

      if (Math.hypot(x - camp.x, z - camp.z) < 36) continue;
      if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < 22)) continue;
      if (isThunderhead && THUNDERHEAD_WATCHTOWERS.some((w) => Math.hypot(x - w.x, z - w.z) < 16)) continue;
      if (isPointNearForestBridge(x, z, 5.5, reserveId)) continue;
      const y = renderedTerrainHeightAt(x, z, reserveId);
      if (y < CREEK_WATER_LEVEL - 0.15) continue;

      const s = rc.scaleMin + rand() * (rc.scaleMax - rc.scaleMin);
      dummy.position.set(x, y + s * 0.04, z);
      dummy.rotation.set((rand() - 0.5) * 0.28, rand() * Math.PI * 2, (rand() - 0.5) * 0.28);
      dummy.scale.set(s * (0.85 + rand() * 0.42), s * (0.75 + rand() * 0.38), s * (0.85 + rand() * 0.42));
      dummy.updateMatrix();
      const stoneTint = 0.78 + rand() * 0.34;
      const col = isYukon
        ? new THREE.Color(stoneTint * 0.94, stoneTint * 0.98, stoneTint * 1.06)
        : (() => {
            const warmShift = rand() > 0.62 ? 1.07 : 0.94;
            return new THREE.Color(stoneTint * warmShift, stoneTint, stoneTint * (2 - warmShift));
          })();
      rockRecs.push({ x, z, matrix: dummy.matrix.clone(), color: col });

      if (s > 0.9 && radius < playableRadius) {
        obstacles.push({ x, z, radius: s * 0.92, kind: 'rock' });
      }
    }
    addSpatialBatches(
      rc.geo,
      isYukon ? materials.yukonRockMat : materials.rock,
      rockRecs,
      {
        castShadow: !isSoftwareGl && !rc.riverOnly,
        receiveShadow: true,
        collidable: true,
        gridSpan: isThunderhead ? 1680 : 880,
        gridN: isThunderhead ? 8 : 6,
      }
    );
  }

  const _upVec = new THREE.Vector3(0, 1, 0);
  const _tiltNorm = new THREE.Vector3();
  const _tiltQuat = new THREE.Quaternion();
  const _yawQuat = new THREE.Quaternion();

  if (isYukon) {
    // =========================================================================
    // 4-YUKON: ZERO GREEN GRASS OR FERNS!
    //          Sculpted 3D Snowdrifts + Frosted Dormant Arctic Sedge Tufts (4x4 Frustum Culled!)
    // =========================================================================
    const snowDriftCount = 1480;
    const snowDriftGeo = buildYukonSnowDriftGeo(rand);
    disposables.push(snowDriftGeo);
    const driftRecs: InstanceRecord[] = [];
    let dAttempts = 0;
    while (driftRecs.length < 88 && dAttempts < 950) {
      dAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 10.2 + rand() * 17.5;
      const x = camp.x + Math.cos(angle) * radius;
      const z = camp.z + Math.sin(angle) * radius;
      if (!isStarterCampSpotClear(x, z, 5.1)) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.5) continue;
      const s = 0.72 + rand() * 0.65;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 1.1 * s, yc);
      if (maxY - minY > 0.65) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      dummy.position.set(x, minY - 0.14 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.8).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.75 + rand() * 0.45), s);
      dummy.updateMatrix();
      driftRecs.push({ x, z, matrix: dummy.matrix.clone() });
    }

    dAttempts = 0;
    while (driftRecs.length < snowDriftCount && dAttempts < 14000) {
      dAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 38 + Math.pow(rand(), 0.78) * (getPlayableRadius(reserveId) - 42);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (Math.hypot(x - camp.x, z - camp.z) < 38) continue;
      if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < 17)) continue;
      if (isPointNearForestBridge(x, z, 4.5, reserveId)) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.35 || yc > 42) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      if (tmpNorm.y < 0.74) continue;
      const s = 0.85 + rand() * 1.45;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 1.2 * s, yc);
      if (maxY - minY > 0.72) continue;
      dummy.position.set(x, minY - 0.16 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.82).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.7 + rand() * 0.5), s);
      dummy.updateMatrix();
      driftRecs.push({ x, z, matrix: dummy.matrix.clone() });
    }
    addSpatialBatches(snowDriftGeo, materials.yukonSnowMat, driftRecs, {
      castShadow: false,
      receiveShadow: true,
      gridSpan: 720,
      gridN: 8,
      tier: 'scatter',
    });

    // Dormant Frosted Arctic Sedge & Snow-Crusted Twigs (NO GREEN!)
    const brushCount = 1750;
    const brushGeo = buildYukonWinterBrushGeo(rand);
    disposables.push(brushGeo);
    const brushRecs: InstanceRecord[] = [];
    let bAttempts = 0;
    while (brushRecs.length < 95 && bAttempts < 1200) {
      bAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 10.0 + rand() * 18.0;
      const x = camp.x + Math.cos(angle) * radius;
      const z = camp.z + Math.sin(angle) * radius;
      if (!isStarterCampSpotClear(x, z, 4.8)) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.45) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      const s = 0.72 + rand() * 0.55;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 0.45 * s, yc);
      if (maxY - minY > 0.42) continue;
      dummy.position.set(x, minY - 0.1 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.72).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.8 + rand() * 0.35), s);
      dummy.updateMatrix();
      const fShade = 0.88 + rand() * 0.18;
      brushRecs.push({
        x,
        z,
        matrix: dummy.matrix.clone(),
        color: new THREE.Color(0.92 * fShade, 0.95 * fShade, 1.0 * fShade),
      });
    }
    bAttempts = 0;
    while (brushRecs.length < brushCount && bAttempts < 16000) {
      bAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 38 + Math.pow(rand(), 0.78) * (getPlayableRadius(reserveId) - 50);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (Math.hypot(x - camp.x, z - camp.z) < 38) continue;
      if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < 16)) continue;
      if (isPointNearForestBridge(x, z, 3.8, reserveId)) continue;
      const biome = getBiomeAt(x, z, reserveId);
      if (biome === 'mountains' && rand() > 0.18) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.32 || yc > 22) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      if (tmpNorm.y < 0.76) continue;
      const s = 0.78 + rand() * 0.65;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 0.45 * s, yc);
      if (maxY - minY > 0.45) continue;
      dummy.position.set(x, minY - 0.1 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.72).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.8 + rand() * 0.4), s);
      dummy.updateMatrix();
      const fShade = 0.85 + rand() * 0.22;
      brushRecs.push({
        x,
        z,
        matrix: dummy.matrix.clone(),
        color: new THREE.Color(0.9 * fShade, 0.94 * fShade, 1.0 * fShade),
      });
    }
    addSpatialBatches(brushGeo, materials.yukonWinterBrushMat, brushRecs, {
      castShadow: false,
      receiveShadow: true,
      gridSpan: 720,
      gridN: 8,
      tier: 'scatter',
    });
  } else {
    // 4-TIMBERLINE / TIAN SHAN / THUNDERHEAD HILLY_TREED: Grass Patches & Woodland Ferns
    const grassCount = isThunderhead ? 4400 : 5700;
    const grassGeo = buildLushGrassTuftGeo(rand);
    disposables.push(grassGeo);
    const grassRecs: InstanceRecord[] = [];
    let gAttempts = 0;
    while (grassRecs.length < (isThunderhead ? 0 : 240) && gAttempts < 2400) {
      gAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 9.5 + rand() * 19.5;
      const x = camp.x + Math.cos(angle) * radius;
      const z = camp.z + Math.sin(angle) * radius;
      if (!isStarterCampSpotClear(x, z, 4.7)) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.45) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      const s = 0.72 + rand() * 0.65;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 0.5 * s, yc);
      if (maxY - minY > 0.46) continue;
      dummy.position.set(x, minY - 0.12 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.72).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.82 + rand() * 0.48), s);
      dummy.updateMatrix();
      const gShade = 0.8 + rand() * 0.32;
      grassRecs.push({
        x,
        z,
        matrix: dummy.matrix.clone(),
        color: new THREE.Color(0.92 * gShade, 1.02 * gShade, 0.78 * gShade),
      });
    }

    gAttempts = 0;
    while (grassRecs.length < grassCount && gAttempts < 32000) {
      gAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 38 + Math.pow(rand(), 0.78) * (playableRadius - 50);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (isThunderhead && Math.hypot(x - camp.x, z - camp.z) < 85) continue;
      if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < 16)) continue;
      if (isThunderhead && THUNDERHEAD_WATCHTOWERS.some((w) => Math.hypot(x - w.x, z - w.z) < 15)) continue;
      if (isPointNearForestBridge(x, z, 3.6, reserveId)) continue;

      const biome = getBiomeAt(x, z, reserveId);
      if (isThunderhead && biome !== 'hilly_treed') continue;
      const mtnPocket = biome === 'mountains' ? mountainGreenPocketFactor(x, z) : 0;
      if (biome === 'mountains' && mtnPocket < 0.24) continue;

      const yc = renderedTerrainHeightAt(x, z, reserveId);
      const maxGrassAlt = isThunderhead ? 44 : biome === 'mountains' ? 44 : 20;
      if (yc < CREEK_WATER_LEVEL + 0.3 || yc > maxGrassAlt) continue;

      groundNormalAt(x, z, tmpNorm, reserveId);
      if (tmpNorm.y < 0.74) continue;

      const s = (biome === 'plains' ? 0.98 : 0.84) + rand() * 0.9;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 0.52 * s, yc);
      if (maxY - minY > 0.48) continue;
      dummy.position.set(x, minY - 0.12 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.72).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.82 + rand() * 0.56), s);
      dummy.updateMatrix();

      const gShade = 0.76 + rand() * 0.35;
      if (isTianShan) {
        if (biome === 'plains') {
          tmpColor.setRGB(1.22 * gShade, 1.02 * gShade, 0.48 * gShade);
        } else if (biome === 'mountains') {
          tmpColor.setRGB(0.84 * gShade, 1.02 * gShade, 0.76 * gShade);
        } else {
          tmpColor.setRGB(0.74 * gShade, 1.04 * gShade, 0.68 * gShade);
        }
      } else if (biome === 'plains') {
        tmpColor.setRGB(1.14 * gShade, 1.02 * gShade, 0.62 * gShade);
      } else if (biome === 'mountains') {
        tmpColor.setRGB(0.82 * gShade, 1.06 * gShade, 0.7 * gShade);
      } else {
        const warmDry = rand() > 0.74 ? 1.12 : 0.96;
        tmpColor.setRGB(0.9 * gShade * warmDry, 1.0 * gShade, 0.8 * gShade);
      }
      grassRecs.push({ x, z, matrix: dummy.matrix.clone(), color: tmpColor.clone() });
    }
    addSpatialBatches(grassGeo, materials.grass, grassRecs, {
      castShadow: false,
      receiveShadow: true,
      gridSpan: medGridSpan,
      gridN: 8,
      tier: 'scatter',
    });

    const fernCount = 780;
    const fernGeo = buildFernClumpGeo();
    disposables.push(fernGeo);
    const fernRecs: InstanceRecord[] = [];
    for (let i = 0; i < 420 && !isThunderhead && fernRecs.length < 42; i++) {
      const a = rand() * Math.PI * 2;
      const r = 13.5 + rand() * 14.5;
      const x = camp.x + Math.cos(a) * r;
      const z = camp.z + Math.sin(a) * r;
      if (!isStarterCampSpotClear(x, z, 4.9)) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.55) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      const s = 0.72 + rand() * 0.55;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 0.52 * s, yc);
      if (maxY - minY > 0.45) continue;
      dummy.position.set(x, minY - 0.12 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.72).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      fernRecs.push({ x, z, matrix: dummy.matrix.clone() });
    }
    for (let i = 0; i < 7200 && fernRecs.length < fernCount; i++) {
      const a = rand() * Math.PI * 2;
      const r = 38 + Math.pow(rand(), 0.75) * (playableRadius - 50);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (isThunderhead && Math.hypot(x - camp.x, z - camp.z) < 85) continue;
      if (padCoords.some((p) => Math.hypot(x - p.x, z - p.z) < 16)) continue;
      if (isThunderhead && THUNDERHEAD_WATCHTOWERS.some((w) => Math.hypot(x - w.x, z - w.z) < 15)) continue;
      if (isPointNearForestBridge(x, z, 3.8, reserveId)) continue;
      const biome = getBiomeAt(x, z, reserveId);
      const mtnPocket = biome === 'mountains' ? mountainGreenPocketFactor(x, z) : 0;
      if (isThunderhead) {
        if (biome !== 'hilly_treed') continue;
      } else if (biome !== 'forest' && !(mtnPocket > 0.34)) {
        continue;
      }
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      const maxFernAlt = mtnPocket > 0.34 || isThunderhead ? 38 : 16;
      if (yc < CREEK_WATER_LEVEL + 0.55 || yc > maxFernAlt) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      if (tmpNorm.y < 0.74) continue;

      const s = 0.72 + rand() * 0.75;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 0.52 * s, yc);
      if (maxY - minY > 0.46) continue;
      dummy.position.set(x, minY - 0.12 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.72).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      fernRecs.push({ x, z, matrix: dummy.matrix.clone() });
    }
    addSpatialBatches(fernGeo, materials.fernMat, fernRecs, {
      castShadow: false,
      receiveShadow: true,
      gridSpan: medGridSpan,
      gridN: 8,
      tier: 'scatter',
    });
  }

  // 4B. Thunderhead Peaks Base Camp Alpine Snow Basin (Drifts + Frosted Sedge)
  if (isThunderhead) {
    const thDriftGeo = buildYukonSnowDriftGeo(rand);
    const thBrushGeo = buildYukonWinterBrushGeo(rand);
    disposables.push(thDriftGeo, thBrushGeo);
    const thDriftRecs: InstanceRecord[] = [];
    const thBrushRecs: InstanceRecord[] = [];

    let dAttempts = 0;
    while (thDriftRecs.length < 115 && dAttempts < 1800) {
      dAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 9.8 + rand() * 64.0;
      const x = camp.x + Math.cos(angle) * radius;
      const z = camp.z + Math.sin(angle) * radius;
      if (!isStarterCampSpotClear(x, z, 4.8)) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.45) continue;
      const s = 0.85 + rand() * 1.25;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 1.1 * s, yc);
      if (maxY - minY > 0.65) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      dummy.position.set(x, minY - 0.12 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.8).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.75 + rand() * 0.45), s);
      dummy.updateMatrix();
      thDriftRecs.push({ x, z, matrix: dummy.matrix.clone() });
    }

    let bAttempts = 0;
    while (thBrushRecs.length < 130 && bAttempts < 1900) {
      bAttempts++;
      const angle = rand() * Math.PI * 2;
      const radius = 9.5 + rand() * 68.0;
      const x = camp.x + Math.cos(angle) * radius;
      const z = camp.z + Math.sin(angle) * radius;
      if (!isStarterCampSpotClear(x, z, 4.5)) continue;
      const yc = renderedTerrainHeightAt(x, z, reserveId);
      if (yc < CREEK_WATER_LEVEL + 0.45) continue;
      groundNormalAt(x, z, tmpNorm, reserveId);
      const s = 0.72 + rand() * 0.55;
      const { minY, maxY } = sampleFootprintMinMax(x, z, 0.45 * s, yc);
      if (maxY - minY > 0.45) continue;
      dummy.position.set(x, minY - 0.1 * s, z);
      _tiltNorm.copy(_upVec).lerp(tmpNorm, 0.72).normalize();
      _tiltQuat.setFromUnitVectors(_upVec, _tiltNorm);
      _yawQuat.setFromAxisAngle(_upVec, rand() * Math.PI * 2);
      dummy.quaternion.copy(_tiltQuat).multiply(_yawQuat);
      dummy.scale.set(s, s * (0.8 + rand() * 0.35), s);
      dummy.updateMatrix();
      const fShade = 0.88 + rand() * 0.18;
      thBrushRecs.push({
        x,
        z,
        matrix: dummy.matrix.clone(),
        color: new THREE.Color(0.92 * fShade, 0.95 * fShade, 1.0 * fShade),
      });
    }

    addSpatialBatches(thDriftGeo, materials.yukonSnowMat, thDriftRecs, {
      castShadow: false,
      receiveShadow: true,
      gridSpan: medGridSpan,
      gridN: 8,
      tier: 'scatter',
    });
    addSpatialBatches(thBrushGeo, materials.yukonWinterBrushMat, thBrushRecs, {
      castShadow: false,
      receiveShadow: true,
      gridSpan: medGridSpan,
      gridN: 8,
      tier: 'scatter',
    });
  }

  // 5. Yukon Frozen Tundra Lake Ice Shelves & Floating Glacial Ice Floes
  if (isYukon) {
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xc5e4f5,
      roughness: 0.16,
      metalness: 0.18,
      transparent: true,
      opacity: 0.85,
    });
    const floeGeo = new THREE.CylinderGeometry(3.2, 3.6, 0.24, 7);
    floeGeo.scale(1.25, 1, 0.85);
    disposables.push(iceMat, floeGeo);

    const floeInst = new THREE.InstancedMesh(floeGeo, iceMat, 110);
    floeInst.receiveShadow = true;
    let floeCount = 0;
    const lakeRegions = [
      { minX: 222, maxX: 342, minZ: 175, maxZ: 342, count: 48 }, // Great Tundra Tarn east of Base Camp
      { minX: 310, maxX: 450, minZ: 32, maxZ: 145, count: 32 },  // North-East Mirror Tarn
      { minX: 42, maxX: 165, minZ: 362, maxZ: 458, count: 22 },  // South-West Marsh Tarn
    ];
    for (const lr of lakeRegions) {
      for (let i = 0; i < lr.count * 5 && floeCount < 110; i++) {
        const fx = lr.minX + rand() * (lr.maxX - lr.minX);
        const fz = lr.minZ + rand() * (lr.maxZ - lr.minZ);
        if (Math.hypot(fx - (camp.x + 38), fz - camp.z) < 17) continue; // Keep Base Camp boat launch open!
        const fy = groundHeightAt(fx, fz, reserveId);
        if (fy >= CREEK_WATER_LEVEL - 0.18) continue;
        dummy.position.set(fx, CREEK_WATER_LEVEL - 0.04, fz);
        dummy.rotation.set(0, rand() * Math.PI * 2, 0);
        const fs = 0.7 + rand() * 1.15;
        dummy.scale.set(fs, 1, fs);
        dummy.updateMatrix();
        floeInst.setMatrixAt(floeCount++, dummy.matrix);
      }
    }
    floeInst.count = floeCount;
    floeInst.instanceMatrix.needsUpdate = true;
    floeInst.computeBoundingSphere();
    group.add(floeInst);
  }

  scene.add(group);

  const sunOffset = new THREE.Vector3();

  const _cSky = new THREE.Color();
  const _cFog = new THREE.Color();
  const _cSun = new THREE.Color();
  const _cHemiSky = new THREE.Color();
  const _cHemiGround = new THREE.Color();
  const _cTarget = new THREE.Color();
  const sceneBgColor = new THREE.Color();
  const sceneFog = new THREE.FogExp2(lightingTable.golden.fogColor, lightingTable.golden.fogDensity);
  scene.background = sceneBgColor;
  scene.fog = sceneFog;

  let fogDensityMult = 1.0;
  let baseFogDensity = lightingTable.golden.fogDensity;
  let scatterSectorRange = 145;
  let treeSectorRange = 460;
  let lastSectorCullX = Number.NaN;
  let lastSectorCullZ = Number.NaN;
  let sectorRangesDirty = true;

  const updateSectorVisibility = (playerX: number, playerZ: number) => {
    const movedSq =
      (playerX - lastSectorCullX) * (playerX - lastSectorCullX) +
      (playerZ - lastSectorCullZ) * (playerZ - lastSectorCullZ);
    if (!sectorRangesDirty && movedSq < 36) return;
    sectorRangesDirty = false;
    lastSectorCullX = playerX;
    lastSectorCullZ = playerZ;
    const medRange = scatterSectorRange * 1.45;
    for (let i = 0; i < spatialSectors.length; i++) {
      const s = spatialSectors[i];
      const limit =
        s.tier === 'scatter'
          ? scatterSectorRange
          : s.tier === 'medium'
            ? medRange
            : treeSectorRange;
      const dx = playerX - s.cx;
      const dz = playerZ - s.cz;
      const maxD = limit + s.halfDiag;
      s.mesh.visible = dx * dx + dz * dz <= maxD * maxD;
    }
  };

  const applyInterpolatedLighting = (a: TimeLightingConfig, b: TimeLightingConfig, t: number) => {
    _cSky.setHex(a.skyColor).lerp(_cTarget.setHex(b.skyColor), t);
    sceneBgColor.copy(_cSky);
    _cFog.setHex(a.fogColor).lerp(_cTarget.setHex(b.fogColor), t);
    sceneFog.color.copy(_cFog);
    baseFogDensity = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, t);
    sceneFog.density = baseFogDensity * fogDensityMult;

    _cSun.setHex(a.sunColor).lerp(_cTarget.setHex(b.sunColor), t);
    sunLight.color.copy(_cSun);
    sunLight.intensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);

    _cHemiSky.setHex(a.hemiSky).lerp(_cTarget.setHex(b.hemiSky), t);
    _cHemiGround.setHex(a.hemiGround).lerp(_cTarget.setHex(b.hemiGround), t);
    hemiLight.color.copy(_cHemiSky);
    hemiLight.groundColor.copy(_cHemiGround);
    hemiLight.intensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);

    if (isYukon) {
      const dayBounce = THREE.MathUtils.clamp((hemiLight.intensity - 0.48) / 0.76, 0, 1);
      rimLight.color.setHex(0x6d98bf).lerp(_cTarget.setHex(0xdff2ff), dayBounce);
      rimLight.intensity = THREE.MathUtils.lerp(0.26, 0.82, dayBounce);
    }

    renderer.toneMappingExposure = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
    skyMat.uniforms.topColor.value.copy(_cSky).multiplyScalar(isYukon ? 0.86 : 0.75);
    skyMat.uniforms.horizonColor.value.copy(_cFog);
  };

  const setTimeOfDay = (tod: TimeOfDay) => {
    const cfg = lightingTable[tod];
    applyInterpolatedLighting(cfg, cfg, 0);
    sunOffset.set(cfg.sunPos[0], cfg.sunPos[1], cfg.sunPos[2]);
    sunLight.position.copy(sunOffset);
    starMat.opacity = tod === 'night' ? 0.92 : tod === 'dusk' ? 0.25 : 0;
    if (auroraMat) {
      auroraMat.uniforms.uIntensity.value = tod === 'night' ? 1.0 : tod === 'dusk' ? 0.45 : 0.08;
    }
  };

  const updateCycle = (phase01: number) => {
    const p = ((phase01 % 1) + 1) % 1;
    if (p < 0.14) {
      applyInterpolatedLighting(lightingTable.dawn, lightingTable.golden, p / 0.14);
    } else if (p < 0.38) {
      applyInterpolatedLighting(lightingTable.golden, lightingTable.golden, 0);
    } else if (p < 0.5) {
      applyInterpolatedLighting(lightingTable.golden, lightingTable.dusk, (p - 0.38) / 0.12);
    } else if (p < 0.6) {
      applyInterpolatedLighting(lightingTable.dusk, lightingTable.night, (p - 0.5) / 0.1);
    } else if (p < 0.9) {
      applyInterpolatedLighting(lightingTable.night, lightingTable.night, 0);
    } else {
      applyInterpolatedLighting(lightingTable.night, lightingTable.dawn, (p - 0.9) / 0.1);
    }

    const isDay = p < 0.5;
    const arcT = isDay ? p / 0.5 : (p - 0.5) / 0.5;
    const elev = Math.sin(arcT * Math.PI);
    const horiz = Math.cos(arcT * Math.PI);
    const baseElev = isYukon && isDay ? 30 : 22;
    sunOffset.set(horiz * 145, baseElev + elev * 105, isDay ? 68 : -68);
    sunLight.position.copy(sunOffset);

    if (p >= 0.48 && p <= 0.62) {
      starMat.opacity = ((p - 0.48) / 0.14) * 0.95;
    } else if (p > 0.62 && p < 0.88) {
      starMat.opacity = 0.95;
    } else if (p >= 0.88) {
      starMat.opacity = (1 - (p - 0.88) / 0.12) * 0.95;
    } else {
      starMat.opacity = 0;
    }

    if (auroraMat) {
      const aStrength =
        p >= 0.45 && p <= 0.6
          ? (p - 0.45) / 0.15
          : p > 0.6 && p < 0.9
            ? 1.0
            : p >= 0.9
              ? 1 - (p - 0.9) / 0.1
              : 0.05;
      auroraMat.uniforms.uIntensity.value = THREE.MathUtils.clamp(aStrength, 0, 1);
    }
  };

  setTimeOfDay(initialTod);

  const applyGraphicsSettings = (opts: EnvironmentGraphicsOpts) => {
    const effectiveShadows = !isSoftwareGl && opts.shadowsEnabled;
    sunLight.castShadow = effectiveShadows;
    if (
      sunLight.shadow.camera.right !== opts.shadowBound ||
      sunLight.shadow.mapSize.width !== opts.shadowMapSize
    ) {
      sunLight.shadow.camera.left = -opts.shadowBound;
      sunLight.shadow.camera.right = opts.shadowBound;
      sunLight.shadow.camera.top = opts.shadowBound;
      sunLight.shadow.camera.bottom = -opts.shadowBound;
      sunLight.shadow.camera.updateProjectionMatrix();
      if (sunLight.shadow.mapSize.width !== opts.shadowMapSize) {
        sunLight.shadow.mapSize.set(opts.shadowMapSize, opts.shadowMapSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
        sunLight.shadow.needsUpdate = true;
      }
    }
    fogDensityMult = opts.fogMult;
    sceneFog.density = baseFogDensity * fogDensityMult;
    scatterSectorRange = opts.scatterRange;
    treeSectorRange = opts.treeRange;
    sectorRangesDirty = true;

    if (snowPoints) {
      const targetDraw = Math.max(0, Math.round(snowPoints.geometry.attributes.position.count * opts.snowDensity));
      snowPoints.geometry.setDrawRange(0, targetDraw);
    }
  };

  return {
    group,
    obstacles,
    collidableMeshes,
    setTimeOfDay,
    updateCycle,
    applyGraphicsSettings,
    update: (elapsed: number, windX: number, windZ: number, playerX: number, playerZ: number) => {
      materials.updateShaders(elapsed, windX, windZ, playerX, playerZ);
      updateSectorVisibility(playerX, playerZ);
      // Texel-snap shadow frustum target to eliminate shadow shimmer when walking
      const snapX = Math.round(playerX * 0.5) * 2;
      const snapZ = Math.round(playerZ * 0.5) * 2;
      sunLight.target.position.set(snapX, 0, snapZ);
      sunLight.position.set(snapX + sunOffset.x, sunOffset.y, snapZ + sunOffset.z);
      skyDome.position.set(playerX, 0, playerZ);
      starField.position.set(playerX, 0, playerZ);
      if (auroraMesh && auroraMat) {
        auroraMesh.position.set(playerX, 0, playerZ);
        if (auroraMeshB) auroraMeshB.position.set(playerX, 0, playerZ);
        auroraMat.uniforms.uTime.value = elapsed;
      }
      if (snowPoints && snowShaderMat) {
        snowPoints.position.set(playerX, 0, playerZ);
        snowShaderMat.uniforms.uTime.value = elapsed;
        snowShaderMat.uniforms.uWindXZ.value.set(windX, windZ);
        snowShaderMat.uniforms.uPlayerXZ.value.set(playerX, playerZ);
      }
    },
    dispose: () => {
      scene.remove(group, hemiLight, sunLight, sunLight.target, rimLight);
      disposables.forEach((d) => d.dispose());
    },
  };
}
