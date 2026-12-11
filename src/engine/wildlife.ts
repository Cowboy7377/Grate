import * as THREE from 'three';
import {
  AnimalBehavior,
  AnimalSex,
  BiomeId,
  CallType,
  DuckVariant,
  HitZone,
  ReserveId,
  SpeciesId,
  Stance,
} from '../types/game';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import { SPECIES_ECONOMY } from './shopCatalog';
import {
  CREEK_WATER_LEVEL,
  creekCenterXAt,
  getBiomeAt,
  getCampCoords,
  getOutpostPadCoords,
  groundHeightAt,
  PLAYABLE_RADIUS,
} from './terrain';

export interface AnimalInstance {
  id: string;
  species: SpeciesId;
  sex: AnimalSex;
  biome: BiomeId;
  duckVariant?: DuckVariant;
  speciesName: string;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  neckPivot: THREE.Group;
  headGroup: THREE.Group;
  tailPivot: THREE.Group;
  legs: THREE.Group[];
  wings: THREE.Group[];
  hitboxMeshes: THREE.Mesh[];
  behavior: AnimalBehavior;
  health: number;
  maxHealth: number;
  weightKg: number;
  antlerPoints?: number;
  heading: number;
  speed: number;
  targetPos: THREE.Vector3;
  stateTimer: number;
  alertLevel: number;
  gaitPhase: number;
  lastTrackPos: THREE.Vector3;
  bloodTimer: number;
  downedTimer: number;
  fieldDressed: boolean;
  harvested: boolean;
  isAquatic: boolean;
  isFlying: boolean;
  flightAlt: number;
  attackCooldown: number;
  jumpOffset: number;
  jumpVelY: number;
  nextLeapCooldown: number;
  lungeTimer: number;
  adrenalineTimer: number;
  coverPos: THREE.Vector3;
  hasCoverTarget: boolean;
  coverHoldTimer: number;
  coverCooldown: number;
  callLuredTimer: number;
  downedSideSign: number;
  downedGroundOffset: number;
}

export interface SpoorMarker {
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  isBlood: boolean;
  age: number;
}

export type TaxidermyModelFactory = (
  species: SpeciesId,
  sex: AnimalSex,
  duckVariant?: DuckVariant,
  antlerPoints?: number,
  targetDisposables?: Array<{ dispose: () => void }>
) => THREE.Group;

export interface WildlifePerfOpts {
  maxRenderDist?: number;
  smallGameMaxDist?: number;
  shadowRadius?: number;
  shadowsEnabled?: boolean;
}

export interface WildlifeSystem {
  group: THREE.Group;
  animals: AnimalInstance[];
  hitboxes: THREE.Object3D[];
  tracks: SpoorMarker[];
  createCarcassModel: (
    species: SpeciesId,
    sex: AnimalSex,
    duckVariant?: DuckVariant,
    antlerPoints?: number
  ) => THREE.Group;
  createTaxidermyPoseModel: TaxidermyModelFactory;
  update: (
    dt: number,
    playerPos: THREE.Vector3,
    playerNoise: number,
    playerStance: Stance,
    windDirRad: number,
    windSpeed: number,
    isScoped?: boolean,
    perfOpts?: WildlifePerfOpts
  ) => {
    downwindAlert: boolean;
    distantCallType: CallType | null;
    playerDamage: number;
    attackerSpecies: string | null;
  };
  attractWithCall: (playerPos: THREE.Vector3, callType: CallType) => number;
  spookAnimal: (animal: AnimalInstance, threatPos: THREE.Vector3) => void;
  applyHit: (
    animalId: string,
    zone: HitZone,
    damage: number,
    shooterPos?: THREE.Vector3
  ) => { killed: boolean; wounded: boolean };
  staggerAnimal: (animalId: string, awayDirX: number, awayDirZ: number, pushDist?: number) => void;
  fieldDressAnimal: (animalId: string) => AnimalInstance | null;
  harvestAnimal: (animalId: string) => AnimalInstance | null;
  respawnIfNeeded: () => void;
  dispose: () => void;
}

function createLoftedCurveGeometry(
  curve: THREE.CatmullRomCurve3,
  radiusFn: (t: number, theta: number) => { rx: number; ry: number },
  tubularSegs: number,
  radialSegs: number,
  capEnds = true
): THREE.BufferGeometry {
  // Twist-free Parallel Transport (Bishop) Frames — eliminates Frenet inflection flips
  // that caused inverted/see-through faces on animal necks, legs, horns, and tails.
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const rotQ = new THREE.Quaternion();

  for (let i = 0; i <= tubularSegs; i++) {
    tangents.push(curve.getTangentAt(i / tubularSegs).normalize());
  }

  const t0 = tangents[0];
  const ref = Math.abs(t0.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const b0 = new THREE.Vector3().crossVectors(t0, ref).normalize();
  const n0 = new THREE.Vector3().crossVectors(b0, t0).normalize();
  normals.push(n0);
  binormals.push(b0);

  for (let i = 1; i <= tubularSegs; i++) {
    rotQ.setFromUnitVectors(tangents[i - 1], tangents[i]);
    const prevN = normals[i - 1].clone().applyQuaternion(rotQ).normalize();
    const curB = new THREE.Vector3().crossVectors(tangents[i], prevN).normalize();
    const curN = new THREE.Vector3().crossVectors(curB, tangents[i]).normalize();
    normals.push(curN);
    binormals.push(curB);
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCenters: THREE.Vector3[] = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    ringCenters.push(p.clone());
    const N = normals[i];
    const B = binormals[i];

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const theta = u * Math.PI * 2;
      const { rx, ry } = radiusFn(t, theta);
      const safeRx = Math.max(0.0005, rx);
      const safeRy = Math.max(0.0005, ry);
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      v.copy(p).addScaledVector(N, cos * safeRy).addScaledVector(B, sin * safeRx);
      positions.push(v.x, v.y, v.z);
      uvs.push(u, t);
    }
  }

  // Verify outward triangle winding geometrically against radial vector from centerline
  const stride = radialSegs + 1;
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vd = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const triNorm = new THREE.Vector3();
  const radial = new THREE.Vector3();

  let flipWinding = false;
  const sampleI = Math.min(Math.floor(tubularSegs * 0.5), Math.max(0, tubularSegs - 1));
  const a0 = sampleI * stride;
  const b0Idx = (sampleI + 1) * stride;
  const d0Idx = sampleI * stride + 1;
  va.set(positions[a0 * 3], positions[a0 * 3 + 1], positions[a0 * 3 + 2]);
  vb.set(positions[b0Idx * 3], positions[b0Idx * 3 + 1], positions[b0Idx * 3 + 2]);
  vd.set(positions[d0Idx * 3], positions[d0Idx * 3 + 1], positions[d0Idx * 3 + 2]);
  e1.subVectors(vb, va);
  e2.subVectors(vd, va);
  triNorm.crossVectors(e1, e2);
  radial.subVectors(va, ringCenters[sampleI]);
  if (triNorm.dot(radial) < 0) {
    flipWinding = true;
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      if (flipWinding) {
        indices.push(a, d, b);
        indices.push(b, d, c);
      } else {
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }
  }

  // Watertight pole endcaps on t=0 and t=1 so angled views NEVER expose hollow mesh interiors!
  if (capEnds) {
    const startCenter = positions.length / 3;
    const c0 = ringCenters[0];
    positions.push(c0.x, c0.y, c0.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegs; j++) {
      const a = j;
      const b = j + 1;
      if (flipWinding) indices.push(startCenter, a, b);
      else indices.push(startCenter, b, a);
    }

    const endCenter = positions.length / 3;
    const c1 = ringCenters[tubularSegs];
    positions.push(c1.x, c1.y, c1.z);
    uvs.push(0.5, 1);
    const endBase = tubularSegs * stride;
    for (let j = 0; j < radialSegs; j++) {
      const a = endBase + j;
      const b = endBase + j + 1;
      if (flipWinding) indices.push(endCenter, b, a);
      else indices.push(endCenter, a, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function makeFurMaterial(
  baseHex: string,
  streak1: string,
  streak2: string,
  roughness = 0.85,
  disposables?: Array<{ dispose: () => void }>
): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? streak1 : streak2;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 6 + Math.random() * 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness, metalness: 0.02 });
  disposables?.push(tex, mat);
  return mat;
}

/**
 * Generates UV-mapped animal torso fur/feather coats tuned to createLoftedCurveGeometry:
 * u=0..1 wraps around body (u=0/1 is dorsal spine, u=0.5 is belly),
 * y_canvas=255 (v=0) is rump/tail, y_canvas=0 (v=1) is shoulders/chest.
 */
function makeMarkedTorsoMaterial(
  opts: {
    baseHex: string;
    bellyHex?: string;
    dorsalHex?: string;
    rumpHex?: string;
    shoulderHex?: string;
    streak1: string;
    streak2: string;
    roughness?: number;
    scallopedFeathers?: boolean;
  },
  disposables: Array<{ dispose: () => void }>
): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = opts.baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Dorsal spine saddle (left/right edges u≈0 and u≈1)
  if (opts.dorsalHex) {
    const dL = ctx.createLinearGradient(0, 0, 62, 0);
    dL.addColorStop(0, opts.dorsalHex);
    dL.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dL;
    ctx.fillRect(0, 0, 62, 256);

    const dR = ctx.createLinearGradient(256, 0, 194, 0);
    dR.addColorStop(0, opts.dorsalHex);
    dR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dR;
    ctx.fillRect(194, 0, 62, 256);
  }

  // Pale belly shading centered around u=0.5 (x=128)
  if (opts.bellyHex) {
    const bGrad = ctx.createLinearGradient(74, 0, 182, 0);
    bGrad.addColorStop(0, 'rgba(0,0,0,0)');
    bGrad.addColorStop(0.28, opts.bellyHex);
    bGrad.addColorStop(0.5, opts.bellyHex);
    bGrad.addColorStop(0.72, opts.bellyHex);
    bGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(74, 16, 108, 224);
  }

  // Shoulder / neck cape gradient near front (y=0..98)
  if (opts.shoulderHex) {
    const sGrad = ctx.createLinearGradient(0, 0, 0, 108);
    sGrad.addColorStop(0, opts.shoulderHex);
    sGrad.addColorStop(0.6, opts.shoulderHex);
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sGrad;
    ctx.fillRect(0, 0, 256, 108);
  }

  // Crisp rump patch near tail (y=198..256)
  if (opts.rumpHex) {
    const rGrad = ctx.createLinearGradient(0, 256, 0, 192);
    rGrad.addColorStop(0, opts.rumpHex);
    rGrad.addColorStop(0.65, opts.rumpHex);
    rGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rGrad;
    ctx.fillRect(0, 192, 256, 64);
  }

  if (opts.scallopedFeathers) {
    ctx.strokeStyle = opts.streak1;
    ctx.lineWidth = 2;
    for (let y = 10; y < 252; y += 14) {
      const off = ((y / 14) % 2) * 10;
      for (let x = -10 + off; x < 266; x += 20) {
        ctx.beginPath();
        ctx.arc(x, y, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else {
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? opts.streak1 : opts.streak2;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.4, 5 + Math.random() * 8);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: opts.roughness ?? 0.86,
    metalness: 0.02,
  });
  disposables.push(tex, mat);
  return mat;
}

function buildCurvedAntlers(
  mat: THREE.Material,
  species: 'elk' | 'red_deer' | 'deer' | 'caribou' | 'moose',
  sex: AnimalSex,
  scale: number,
  points: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const rack = new THREE.Group();

  if (species === 'moose') {
    [-1, 1].forEach((side) => {
      const palmGroup = new THREE.Group();
      const s = scale;
      // Short sturdy pedicel out into a massive cupped shovel paddle
      const shovelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.08 * s, 0, 0),
        new THREE.Vector3(side * 0.28 * s, 0.08 * s, 0.02 * s),
        new THREE.Vector3(side * 0.58 * s, 0.28 * s, -0.04 * s),
        new THREE.Vector3(side * 0.78 * s, 0.44 * s, 0.06 * s),
        new THREE.Vector3(side * 0.68 * s, 0.56 * s, 0.22 * s),
      ]);
      const shovelGeo = createLoftedCurveGeometry(
        shovelCurve,
        (t) => ({
          rx: THREE.MathUtils.lerp(0.036 * s, 0.022 * s, t),
          ry: t < 0.2 ? 0.04 * s : Math.sin(((t - 0.15) / 0.85) * Math.PI) * 0.26 * s + 0.04 * s,
        }),
        14,
        8
      );
      const shovelMesh = new THREE.Mesh(shovelGeo, mat);
      shovelMesh.castShadow = true;
      palmGroup.add(shovelMesh);
      disposables.push(shovelGeo);

      // Forward brow palm + rim palm tines around the outer edge
      const browCurve = new THREE.CatmullRomCurve3([
        shovelCurve.getPointAt(0.32),
        new THREE.Vector3(side * 0.36 * s, 0.2 * s, -0.26 * s),
        new THREE.Vector3(side * 0.42 * s, 0.32 * s, -0.38 * s),
      ]);
      const browGeo = createLoftedCurveGeometry(
        browCurve,
        (t) => ({ rx: 0.018 * s, ry: THREE.MathUtils.lerp(0.03 * s, 0.08 * s, Math.sin(t * Math.PI * 0.85)) }),
        7,
        6
      );
      palmGroup.add(new THREE.Mesh(browGeo, mat));
      disposables.push(browGeo);

      const tineCount = Math.max(5, Math.min(9, Math.floor(points / 2)));
      for (let i = 0; i < tineCount; i++) {
        const frac = 0.3 + (i / Math.max(1, tineCount - 1)) * 0.68;
        const origin = shovelCurve.getPointAt(frac);
        const tip = origin
          .clone()
          .add(new THREE.Vector3(side * (0.14 + (i % 2) * 0.05) * s, (0.18 + (1 - frac) * 0.08) * s, (-0.1 + frac * 0.26) * s));
        const tineCurve = new THREE.CatmullRomCurve3([
          origin,
          origin.clone().lerp(tip, 0.5).add(new THREE.Vector3(side * 0.04 * s, 0.03 * s, 0)),
          tip,
        ]);
        const tineGeo = createLoftedCurveGeometry(
          tineCurve,
          (t) => {
            const r = THREE.MathUtils.lerp(0.022 * s, 0.004 * s, t);
            return { rx: r, ry: r };
          },
          5,
          6
        );
        palmGroup.add(new THREE.Mesh(tineGeo, mat));
        disposables.push(tineGeo);
      }
      rack.add(palmGroup);
    });
    return rack;
  }

  [-1, 1].forEach((side) => {
    const beamGroup = new THREE.Group();
    const s = sex === 'female' ? 0.48 * scale : scale;

    const beamPts =
      species === 'elk'
        ? [
            new THREE.Vector3(side * 0.06 * s, 0, 0),
            new THREE.Vector3(side * 0.24 * s, 0.34 * s, 0.14 * s),
            new THREE.Vector3(side * 0.34 * s, 0.72 * s, 0.42 * s),
            new THREE.Vector3(side * 0.28 * s, 1.05 * s, 0.55 * s),
          ]
        : species === 'caribou'
          ? [
              new THREE.Vector3(side * 0.05 * s, 0, 0),
              new THREE.Vector3(side * 0.22 * s, 0.38 * s, 0.28 * s),
              new THREE.Vector3(side * 0.28 * s, 0.78 * s, 0.18 * s),
              new THREE.Vector3(side * 0.18 * s, 0.98 * s, -0.15 * s),
            ]
          : species === 'red_deer'
            ? [
                new THREE.Vector3(side * 0.06 * s, 0, 0),
                new THREE.Vector3(side * 0.22 * s, 0.32 * s, 0.1 * s),
                new THREE.Vector3(side * 0.3 * s, 0.68 * s, 0.28 * s),
                new THREE.Vector3(side * 0.22 * s, 0.95 * s, 0.22 * s),
              ]
            : [
                new THREE.Vector3(side * 0.05 * s, 0, 0),
                new THREE.Vector3(side * 0.22 * s, 0.24 * s, 0.04 * s),
                new THREE.Vector3(side * 0.25 * s, 0.42 * s, -0.18 * s),
                new THREE.Vector3(side * 0.14 * s, 0.48 * s, -0.32 * s),
              ];

    const beamCurve = new THREE.CatmullRomCurve3(beamPts);
    const beamGeo = createLoftedCurveGeometry(
      beamCurve,
      (t) => {
        const r = THREE.MathUtils.lerp(0.03 * s, 0.008 * s, t);
        return { rx: r, ry: r };
      },
      12,
      7
    );
    const beamMesh = new THREE.Mesh(beamGeo, mat);
    beamMesh.castShadow = true;
    beamGroup.add(beamMesh);
    disposables.push(beamGeo);

    const tineCount = Math.max(2, Math.floor(points / 2));
    for (let i = 0; i < tineCount; i++) {
      const frac = 0.2 + (i / Math.max(1, tineCount - 1)) * 0.72;
      const origin = beamCurve.getPointAt(frac);
      const tineTip = origin
        .clone()
        .add(
          new THREE.Vector3(
            side * (0.04 + (i % 2) * 0.06) * s,
            (0.24 + (1 - frac) * 0.12) * s,
            (species === 'elk' ? -0.12 : -0.16) * s
          )
        );
      const mid = origin.clone().lerp(tineTip, 0.5).add(new THREE.Vector3(0, 0.04 * s, -0.05 * s));
      const tineCurve = new THREE.CatmullRomCurve3([origin, mid, tineTip]);
      const tineGeo = createLoftedCurveGeometry(
        tineCurve,
        (t) => {
          const r = THREE.MathUtils.lerp(0.017 * s, 0.003 * s, t);
          return { rx: r, ry: r };
        },
        6,
        6
      );
      const tineMesh = new THREE.Mesh(tineGeo, mat);
      beamGroup.add(tineMesh);
      disposables.push(tineGeo);
    }

    if (species === 'caribou' && sex === 'male') {
      const browPts = [
        beamCurve.getPointAt(0.15),
        new THREE.Vector3(side * 0.07 * s, 0.13 * s, -0.27 * s),
        new THREE.Vector3(side * 0.03 * s, 0.19 * s, -0.49 * s),
      ];
      const browCurve = new THREE.CatmullRomCurve3(browPts);
      const browGeo = createLoftedCurveGeometry(
        browCurve,
        (t) => ({ rx: 0.011 * s, ry: THREE.MathUtils.lerp(0.016 * s, 0.072 * s, t) }),
        8,
        6
      );
      beamGroup.add(new THREE.Mesh(browGeo, mat));
      disposables.push(browGeo);

      // Broad palmate crown shovel near upper beam
      const crownOrigin = beamCurve.getPointAt(0.82);
      const palmPts = [
        crownOrigin,
        crownOrigin.clone().add(new THREE.Vector3(side * 0.02 * s, 0.16 * s, -0.14 * s)),
        crownOrigin.clone().add(new THREE.Vector3(-side * 0.03 * s, 0.25 * s, -0.28 * s)),
      ];
      const palmCurve = new THREE.CatmullRomCurve3(palmPts);
      const palmGeo = createLoftedCurveGeometry(
        palmCurve,
        (t) => ({ rx: 0.012 * s, ry: THREE.MathUtils.lerp(0.024 * s, 0.078 * s, Math.sin(t * Math.PI * 0.85)) }),
        7,
        6
      );
      beamGroup.add(new THREE.Mesh(palmGeo, mat));
      disposables.push(palmGeo);
    }

    if (species === 'red_deer' && sex === 'male') {
      // Royal Red Deer crown cup tines at beam apex
      const apex = beamCurve.getPointAt(0.95);
      for (const [dx, dz] of [
        [side * 0.11, -0.09],
        [-side * 0.06, 0.08],
      ]) {
        const cCurve = new THREE.CatmullRomCurve3([
          apex,
          apex.clone().add(new THREE.Vector3(dx * s, 0.17 * s, dz * s)),
        ]);
        const cGeo = createLoftedCurveGeometry(
          cCurve,
          (t) => {
            const r = THREE.MathUtils.lerp(0.015 * s, 0.003 * s, t);
            return { rx: r, ry: r };
          },
          5,
          5
        );
        beamGroup.add(new THREE.Mesh(cGeo, mat));
        disposables.push(cGeo);
      }
    }

    rack.add(beamGroup);
  });

  return rack;
}

/**
 * Builds realistic sculpted spiral/swept horns for Bighorn Sheep, Dall Sheep, Mountain Goats,
 * Buffalo (Bison), and Pronghorn.
 */
function buildSculptedHorns(
  mat: THREE.Material,
  species: 'buffalo' | 'pronghorn' | 'dall_sheep' | 'bighorn_sheep' | 'mountain_goat' | 'stone_sheep' | 'muskox',
  sex: AnimalSex,
  scale: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  const s = sex === 'female' ? (species === 'muskox' ? scale * 0.72 : scale * 0.52) : scale;
  const isSheep = species === 'dall_sheep' || species === 'bighorn_sheep' || species === 'stone_sheep';

  if (species === 'muskox') {
    // Broad keratin forehead boss helmet plate bridging left & right swept hooks
    const bossCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18 * s, 0.06 * s, 0.02 * s),
      new THREE.Vector3(0, 0.09 * s, -0.02 * s),
      new THREE.Vector3(0.18 * s, 0.06 * s, 0.02 * s),
    ]);
    const bossGeo = createLoftedCurveGeometry(
      bossCurve,
      (t) => ({ rx: 0.062 * s * (0.75 + Math.sin(t * Math.PI) * 0.45), ry: 0.078 * s }),
      8,
      8
    );
    g.add(new THREE.Mesh(bossGeo, mat));
    disposables.push(bossGeo);
  }

  [-1, 1].forEach((side) => {
    let pts: THREE.Vector3[];
    let r0 = 0.055 * s;
    let r1 = 0.01 * s;

    if (isSheep) {
      // Sweeping full-curl spiral ram horns!
      const flare = species === 'dall_sheep' || species === 'stone_sheep' ? 1.28 : 0.92;
      r0 = (species === 'bighorn_sheep' ? 0.09 : 0.068) * s;
      r1 = 0.014 * s;
      pts = [
        new THREE.Vector3(side * 0.06 * s, 0.02 * s, 0),
        new THREE.Vector3(side * 0.16 * s * flare, 0.18 * s, 0.1 * s),
        new THREE.Vector3(side * 0.25 * s * flare, 0.08 * s, 0.28 * s),
        new THREE.Vector3(side * 0.29 * s * flare, -0.15 * s, 0.16 * s),
        new THREE.Vector3(side * 0.28 * s * flare, -0.22 * s, -0.09 * s),
        new THREE.Vector3(side * 0.23 * s * flare, -0.05 * s, -0.22 * s),
      ];
    } else if (species === 'muskox') {
      r0 = 0.072 * s;
      r1 = 0.011 * s;
      pts = [
        new THREE.Vector3(side * 0.13 * s, 0.06 * s, 0),
        new THREE.Vector3(side * 0.25 * s, -0.08 * s, -0.04 * s),
        new THREE.Vector3(side * 0.29 * s, -0.2 * s, -0.09 * s),
        new THREE.Vector3(side * 0.34 * s, -0.04 * s, -0.16 * s),
        new THREE.Vector3(side * 0.32 * s, 0.14 * s, -0.19 * s),
      ];
    } else if (species === 'buffalo') {
      r0 = 0.068 * s;
      r1 = 0.009 * s;
      pts = [
        new THREE.Vector3(side * 0.14 * s, 0, 0),
        new THREE.Vector3(side * 0.32 * s, 0.04 * s, -0.04 * s),
        new THREE.Vector3(side * 0.36 * s, 0.2 * s, -0.08 * s),
        new THREE.Vector3(side * 0.25 * s, 0.34 * s, -0.05 * s),
      ];
    } else if (species === 'mountain_goat') {
      r0 = 0.032 * s;
      r1 = 0.005 * s;
      pts = [
        new THREE.Vector3(side * 0.045 * s, 0, 0),
        new THREE.Vector3(side * 0.075 * s, 0.16 * s, 0.06 * s),
        new THREE.Vector3(side * 0.095 * s, 0.28 * s, 0.18 * s),
      ];
    } else {
      // Pronghorn lyre-shaped hooked horns
      r0 = 0.036 * s;
      r1 = 0.006 * s;
      pts = [
        new THREE.Vector3(side * 0.055 * s, 0, 0),
        new THREE.Vector3(side * 0.095 * s, 0.22 * s, -0.02 * s),
        new THREE.Vector3(side * 0.072 * s, 0.38 * s, 0.08 * s),
      ];
    }

    const curve = new THREE.CatmullRomCurve3(pts);
    const hornGeo = createLoftedCurveGeometry(
      curve,
      (t) => {
        const baseR = THREE.MathUtils.lerp(r0, r1, Math.pow(t, 0.85));
        const ridge = isSheep ? 1 + Math.sin(t * Math.PI * 18) * 0.085 * (1 - t * 0.5) : 1;
        return { rx: baseR * ridge, ry: baseR * ridge };
      },
      isSheep ? 20 : 14,
      8
    );
    const mesh = new THREE.Mesh(hornGeo, mat);
    mesh.castShadow = true;
    g.add(mesh);
    disposables.push(hornGeo);

    // Signature forward-pointing Pronghorn prong tine
    if (species === 'pronghorn' && sex === 'male') {
      const origin = curve.getPointAt(0.54);
      const prongCurve = new THREE.CatmullRomCurve3([
        origin,
        origin.clone().add(new THREE.Vector3(side * 0.015 * s, 0.06 * s, -0.09 * s)),
      ]);
      const prongGeo = createLoftedCurveGeometry(
        prongCurve,
        (t) => {
          const r = THREE.MathUtils.lerp(0.018 * s, 0.004 * s, t);
          return { rx: r, ry: r };
        },
        5,
        6
      );
      g.add(new THREE.Mesh(prongGeo, mat));
      disposables.push(prongGeo);
    }
  });

  return g;
}

const SPECIES_INFO: Record<
  SpeciesId,
  {
    maleName: string;
    femaleName: string;
    minW: number;
    maxW: number;
    walkSpeed: number;
    fleeSpeed: number;
    predator: boolean;
    biomePref: BiomeId;
  }
> = {
  // Golden Plains
  buffalo: { maleName: 'Plains Buffalo Bull', femaleName: 'Plains Buffalo Cow', minW: 540, maxW: 880, walkSpeed: 2.1, fleeSpeed: 9.2, predator: false, biomePref: 'plains' },
  pronghorn: { maleName: 'Pronghorn Buck', femaleName: 'Pronghorn Doe', minW: 42, maxW: 68, walkSpeed: 2.7, fleeSpeed: 12.6, predator: false, biomePref: 'plains' },

  // Timberline Forest
  elk: { maleName: 'Bull Elk', femaleName: 'Cow Elk', minW: 260, maxW: 385, walkSpeed: 2.4, fleeSpeed: 10.2, predator: false, biomePref: 'forest' },
  red_deer: { maleName: 'Red Deer Stag', femaleName: 'Red Deer Hind', minW: 135, maxW: 240, walkSpeed: 2.3, fleeSpeed: 10.4, predator: false, biomePref: 'forest' },
  deer: { maleName: 'Whitetail Buck', femaleName: 'Whitetail Doe', minW: 68, maxW: 130, walkSpeed: 2.3, fleeSpeed: 10.8, predator: false, biomePref: 'plains' },
  bear: { maleName: 'Brown Bear Boar', femaleName: 'Brown Bear Sow', minW: 190, maxW: 360, walkSpeed: 2.2, fleeSpeed: 8.8, predator: true, biomePref: 'forest' },
  wolf: { maleName: 'Timber Wolf Alpha', femaleName: 'Timber Wolf Female', minW: 38, maxW: 62, walkSpeed: 3.1, fleeSpeed: 11.0, predator: true, biomePref: 'forest' },
  coyote: { maleName: 'Male Coyote', femaleName: 'Female Coyote', minW: 12, maxW: 21, walkSpeed: 2.9, fleeSpeed: 10.2, predator: true, biomePref: 'plains' },
  hare: { maleName: 'White Hare Buck', femaleName: 'White Hare Doe', minW: 2, maxW: 4, walkSpeed: 2.2, fleeSpeed: 7.2, predator: false, biomePref: 'forest' },
  turkey: { maleName: 'Wild Turkey Tom', femaleName: 'Wild Turkey Hen', minW: 5, maxW: 11, walkSpeed: 1.7, fleeSpeed: 6.4, predator: false, biomePref: 'forest' },
  duck: { maleName: 'Drake', femaleName: 'Hen', minW: 1, maxW: 2, walkSpeed: 1.5, fleeSpeed: 9.0, predator: false, biomePref: 'forest' },
  bird: { maleName: 'Ring-Necked Pheasant Rooster', femaleName: 'Pheasant Hen', minW: 1, maxW: 2, walkSpeed: 1.9, fleeSpeed: 9.4, predator: false, biomePref: 'plains' },

  // Rocky Mountains (Hardest, Highest Priced!)
  caribou: { maleName: 'Bull Caribou', femaleName: 'Cow Caribou', minW: 110, maxW: 215, walkSpeed: 2.5, fleeSpeed: 10.6, predator: false, biomePref: 'mountains' },
  dall_sheep: { maleName: 'Dall Sheep Ram', femaleName: 'Dall Sheep Ewe', minW: 68, maxW: 105, walkSpeed: 2.1, fleeSpeed: 9.6, predator: false, biomePref: 'mountains' },
  bighorn_sheep: { maleName: 'Bighorn Ram', femaleName: 'Bighorn Ewe', minW: 85, maxW: 138, walkSpeed: 2.1, fleeSpeed: 9.5, predator: false, biomePref: 'mountains' },
  mountain_goat: { maleName: 'Mountain Goat Billy', femaleName: 'Mountain Goat Nanny', minW: 62, maxW: 118, walkSpeed: 2.0, fleeSpeed: 9.2, predator: false, biomePref: 'mountains' },
  cougar: { maleName: 'Mountain Cougar Male', femaleName: 'Mountain Cougar Female', minW: 58, maxW: 94, walkSpeed: 2.9, fleeSpeed: 11.4, predator: true, biomePref: 'mountains' },

  // Yukon Divide Exclusive Wildlife (11 Original Subarctic & Arctic Species)
  moose: { maleName: 'Yukon Giant Bull Moose', femaleName: 'Yukon Cow Moose', minW: 460, maxW: 740, walkSpeed: 2.2, fleeSpeed: 9.6, predator: false, biomePref: 'forest' },
  muskox: { maleName: 'Tundra Muskox Bull', femaleName: 'Tundra Muskox Cow', minW: 240, maxW: 390, walkSpeed: 1.9, fleeSpeed: 8.6, predator: false, biomePref: 'plains' },
  polar_bear: { maleName: 'Arctic Polar Bear Boar', femaleName: 'Arctic Polar Bear Sow', minW: 340, maxW: 650, walkSpeed: 2.35, fleeSpeed: 9.8, predator: true, biomePref: 'mountains' },
  stone_sheep: { maleName: "Glacier Stone's Sheep Ram", femaleName: "Glacier Stone's Sheep Ewe", minW: 75, maxW: 125, walkSpeed: 2.1, fleeSpeed: 9.6, predator: false, biomePref: 'mountains' },
  wolverine: { maleName: 'Subarctic Wolverine Male', femaleName: 'Subarctic Wolverine Female', minW: 13, maxW: 24, walkSpeed: 2.6, fleeSpeed: 9.2, predator: true, biomePref: 'mountains' },
  lynx: { maleName: 'Canada Lynx Tom', femaleName: 'Canada Lynx Queen', minW: 10, maxW: 18, walkSpeed: 2.8, fleeSpeed: 10.6, predator: true, biomePref: 'forest' },
  arctic_fox: { maleName: 'Arctic Fox Dog', femaleName: 'Arctic Fox Vixen', minW: 3.5, maxW: 7.5, walkSpeed: 2.6, fleeSpeed: 9.8, predator: false, biomePref: 'plains' },
  ptarmigan: { maleName: 'Willow Ptarmigan Cock', femaleName: 'Willow Ptarmigan Hen', minW: 0.5, maxW: 0.9, walkSpeed: 1.5, fleeSpeed: 8.8, predator: false, biomePref: 'forest' },
  spruce_grouse: { maleName: 'Taiga Spruce Grouse Cock', femaleName: 'Taiga Spruce Grouse Hen', minW: 0.45, maxW: 0.8, walkSpeed: 1.6, fleeSpeed: 8.6, predator: false, biomePref: 'forest' },
  king_eider: { maleName: 'King Eider Drake', femaleName: 'King Eider Hen', minW: 1.4, maxW: 2.2, walkSpeed: 1.4, fleeSpeed: 9.2, predator: false, biomePref: 'plains' },
  snow_goose: { maleName: 'Greater Snow Goose Gander', femaleName: 'Greater Snow Goose', minW: 2.3, maxW: 3.6, walkSpeed: 1.6, fleeSpeed: 9.6, predator: false, biomePref: 'plains' },
};

const AVIAN_SPECIES = new Set<SpeciesId>([
  'turkey',
  'duck',
  'bird',
  'ptarmigan',
  'spruce_grouse',
  'king_eider',
  'snow_goose',
]);
type AvianSpeciesId = 'turkey' | 'duck' | 'bird' | 'ptarmigan' | 'spruce_grouse' | 'king_eider' | 'snow_goose';

const DUCK_VARIANTS: Array<{ variant: DuckVariant; label: string; headHex: number; bodyHex: number; accentHex: number }> = [
  { variant: 'mallard', label: 'Mallard', headHex: 0x165e3a, bodyHex: 0x7b6d62, accentHex: 0x5c3626 },
  { variant: 'wood_duck', label: 'Wood Duck', headHex: 0x1d4b3c, bodyHex: 0x3b2c25, accentHex: 0x8f3328 },
  { variant: 'pintail', label: 'Northern Pintail', headHex: 0x4b3224, bodyHex: 0xc9c6be, accentHex: 0xf0eee8 },
  { variant: 'canvasback', label: 'Canvasback', headHex: 0x7e291c, bodyHex: 0xe6e3dc, accentHex: 0x1e2022 },
  { variant: 'mandarin', label: 'Mandarin Duck', headHex: 0x2d4f38, bodyHex: 0xd97228, accentHex: 0x6b2848 },
  { variant: 'harlequin', label: 'Harlequin Duck', headHex: 0x2e4257, bodyHex: 0x354759, accentHex: 0x99482e },
];

export function createWildlifeSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  isSoftwareGl: boolean,
  obstacles: TreeObstacle[] = [],
  reserveId: ReserveId = 'timberline'
): WildlifeSystem {
  const outpostPads = getOutpostPadCoords(reserveId);
  const group = new THREE.Group();
  const animals: AnimalInstance[] = [];
  const hitboxes: THREE.Object3D[] = [];
  const tracks: SpoorMarker[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Fast 2D spatial hash grid of world trees & boulders for O(1) smart cover-seeking and collision avoidance
  const COVER_CELL = 36;
  const obstacleGrid = new Map<number, TreeObstacle[]>();
  const gridKey = (cx: number, cz: number) => ((cx + 512) << 10) | (cz + 512);
  for (const obs of obstacles) {
    if (obs.radius < 0.45) continue;
    const cx = Math.floor(obs.x / COVER_CELL);
    const cz = Math.floor(obs.z / COVER_CELL);
    const key = gridKey(cx, cz);
    let bucket = obstacleGrid.get(key);
    if (!bucket) {
      bucket = [];
      obstacleGrid.set(key, bucket);
    }
    bucket.push(obs);
  }
  const _coverScratch: TreeObstacle[] = [];
  const _losScratch: TreeObstacle[] = [];
  const _moveObsScratch: TreeObstacle[] = [];
  const queryObstaclesNear = (px: number, pz: number, range: number, out: TreeObstacle[]) => {
    out.length = 0;
    if (obstacleGrid.size === 0) return;
    const minCx = Math.floor((px - range) / COVER_CELL);
    const maxCx = Math.floor((px + range) / COVER_CELL);
    const minCz = Math.floor((pz - range) / COVER_CELL);
    const maxCz = Math.floor((pz + range) / COVER_CELL);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = obstacleGrid.get(gridKey(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          out.push(bucket[i]);
        }
      }
    }
  };

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x110e0b,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
  });
  const amberEyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xb87b22,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
  });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.45, metalness: 0.08 });
  const harePinkMat = new THREE.MeshStandardMaterial({ color: 0xd99297, roughness: 0.65, metalness: 0.0 });
  const duckFootMat = new THREE.MeshStandardMaterial({ color: 0xdf6e22, roughness: 0.48, metalness: 0.04 });
  const redDeerMat = makeFurMaterial('#854126', 'rgba(156,84,48,0.45)', 'rgba(68,32,18,0.4)', 0.84, disposables);
  const caribouMat = makeFurMaterial('#6b6156', 'rgba(130,118,104,0.45)', 'rgba(54,48,42,0.4)', 0.88, disposables);
  const whiteBibMat = makeFurMaterial('#eceae3', 'rgba(250,248,242,0.45)', 'rgba(198,192,182,0.35)', 0.88, disposables);
  const brownBearMat = makeFurMaterial('#543622', 'rgba(108,70,42,0.5)', 'rgba(34,20,11,0.45)', 0.92, disposables);
  const coyoteMat = makeFurMaterial('#9b8667', 'rgba(176,154,122,0.5)', 'rgba(66,54,40,0.45)', 0.88, disposables);
  const wolfMat = makeFurMaterial('#75787c', 'rgba(158,162,166,0.5)', 'rgba(42,44,48,0.45)', 0.88, disposables);
  const cougarMat = makeFurMaterial('#c1905a', 'rgba(214,172,118,0.45)', 'rgba(124,84,46,0.38)', 0.8, disposables);
  const buffaloBodyMat = makeFurMaterial('#4d3524', 'rgba(92,62,40,0.5)', 'rgba(28,18,12,0.5)', 0.94, disposables);
  const buffaloManeMat = makeFurMaterial('#261a12', 'rgba(48,34,24,0.55)', 'rgba(14,10,8,0.55)', 0.96, disposables);
  const pronghornMat = makeFurMaterial('#c4864f', 'rgba(224,172,118,0.45)', 'rgba(136,88,48,0.38)', 0.82, disposables);
  const dallSheepMat = makeFurMaterial('#f2f1ec', 'rgba(255,255,252,0.45)', 'rgba(212,208,200,0.38)', 0.9, disposables);
  const bighornMat = makeFurMaterial('#7d6b5b', 'rgba(148,132,114,0.45)', 'rgba(68,58,48,0.42)', 0.88, disposables);
  const goldenHornMat = new THREE.MeshStandardMaterial({ color: 0xc29e5e, roughness: 0.52, metalness: 0.05 });
  const hareMat = makeFurMaterial('#f2f4f2', 'rgba(255,255,255,0.45)', 'rgba(212,216,214,0.35)', 0.9, disposables);
  const turkeyBronzeMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#332319',
      shoulderHex: '#473021',
      streak1: 'rgba(155,104,54,0.55)',
      streak2: 'rgba(20,38,24,0.5)',
      roughness: 0.68,
      scallopedFeathers: true,
    },
    disposables
  );
  const turkeyNeckBlueMat = new THREE.MeshStandardMaterial({ color: 0x73849c, roughness: 0.55, metalness: 0.05 });
  const turkeyHenHeadMat = new THREE.MeshStandardMaterial({ color: 0x6b6a70, roughness: 0.68, metalness: 0.03 });
  const wattleMat = new THREE.MeshStandardMaterial({ color: 0xc22b24, roughness: 0.44, metalness: 0.05 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xd49b35, roughness: 0.42, metalness: 0.08 });
  const pheasantMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#9c4c22',
      bellyHex: '#633018',
      dorsalHex: '#c78c48',
      shoulderHex: '#a84f22',
      streak1: 'rgba(224,180,98,0.65)',
      streak2: 'rgba(34,20,12,0.5)',
      roughness: 0.72,
      scallopedFeathers: true,
    },
    disposables
  );
  const pheasantHenMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#9c7e5a',
      bellyHex: '#cab494',
      dorsalHex: '#735a3e',
      streak1: 'rgba(64,46,28,0.55)',
      streak2: 'rgba(222,202,168,0.45)',
      roughness: 0.82,
      scallopedFeathers: true,
    },
    disposables
  );

  // UV-accurate species torso markings matching the 3D Game Animals Reference Guide
  const elkTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#b48f60',
      rumpHex: '#e6dec8',
      shoulderHex: '#4f3320',
      streak1: 'rgba(218,186,138,0.42)',
      streak2: 'rgba(84,56,34,0.35)',
    },
    disposables
  );
  const deerTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#9c6c42',
      bellyHex: '#e8e2d3',
      dorsalHex: '#704b2c',
      streak1: 'rgba(182,134,88,0.42)',
      streak2: 'rgba(92,58,32,0.35)',
    },
    disposables
  );
  const pronghornTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#c4864f',
      bellyHex: '#f1eee6',
      rumpHex: '#f3f1ea',
      streak1: 'rgba(226,178,124,0.42)',
      streak2: 'rgba(140,86,44,0.32)',
    },
    disposables
  );
  const redDeerTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#874428',
      bellyHex: '#c9a684',
      rumpHex: '#e3d1b6',
      streak1: 'rgba(164,92,54,0.45)',
      streak2: 'rgba(68,32,18,0.38)',
    },
    disposables
  );
  const caribouTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#6c6257',
      bellyHex: '#dcd7cc',
      shoulderHex: '#e5e1d7',
      rumpHex: '#dfd9cc',
      streak1: 'rgba(142,130,116,0.42)',
      streak2: 'rgba(54,48,40,0.38)',
    },
    disposables
  );
  const bighornTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#7c6958',
      bellyHex: '#eae5da',
      rumpHex: '#efeae0',
      streak1: 'rgba(150,132,114,0.42)',
      streak2: 'rgba(66,56,46,0.38)',
    },
    disposables
  );
  const wolfTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#8d9094',
      bellyHex: '#e0ddd4',
      dorsalHex: '#3f4246',
      streak1: 'rgba(195,198,202,0.45)',
      streak2: 'rgba(46,48,52,0.45)',
    },
    disposables
  );
  const coyoteTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#a38d6b',
      bellyHex: '#e5dcc8',
      dorsalHex: '#63533d',
      streak1: 'rgba(186,164,132,0.45)',
      streak2: 'rgba(72,58,42,0.4)',
    },
    disposables
  );
  const cougarTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#c2905a',
      bellyHex: '#ecdcc3',
      streak1: 'rgba(218,178,128,0.4)',
      streak2: 'rgba(128,88,48,0.34)',
      roughness: 0.78,
    },
    disposables
  );
  const buffaloTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#523826',
      shoulderHex: '#261a12',
      streak1: 'rgba(96,64,42,0.48)',
      streak2: 'rgba(22,14,10,0.48)',
      roughness: 0.94,
    },
    disposables
  );

  // Yukon Divide Exclusive Fur & Plumage Materials
  const polarBearMat = makeFurMaterial('#f2efe6', 'rgba(255,254,250,0.5)', 'rgba(218,216,208,0.42)', 0.88, disposables);
  const arcticFoxMat = makeFurMaterial('#f6f8fa', 'rgba(255,255,255,0.52)', 'rgba(212,220,232,0.4)', 0.86, disposables);
  const mooseTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#2f2119',
      shoulderHex: '#1d140e',
      bellyHex: '#4b3b2f',
      streak1: 'rgba(78,56,42,0.45)',
      streak2: 'rgba(20,13,9,0.52)',
      roughness: 0.9,
    },
    disposables
  );
  const mooseLegMat = makeFurMaterial('#8d7d6e', 'rgba(174,158,140,0.45)', 'rgba(84,70,58,0.4)', 0.88, disposables);
  const muskoxTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#2d201a',
      dorsalHex: '#d9ceb6',
      shoulderHex: '#211712',
      streak1: 'rgba(68,48,38,0.52)',
      streak2: 'rgba(18,12,10,0.55)',
      roughness: 0.95,
    },
    disposables
  );
  const muskoxSkirtMat = makeFurMaterial('#241812', 'rgba(54,38,30,0.55)', 'rgba(14,10,8,0.58)', 0.96, disposables);
  const stoneSheepMat = makeFurMaterial('#4d5259', 'rgba(116,124,134,0.45)', 'rgba(38,42,48,0.48)', 0.88, disposables);
  const stoneSheepTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#4c5158',
      bellyHex: '#ecebe4',
      rumpHex: '#f1f0ea',
      shoulderHex: '#3b4046',
      streak1: 'rgba(128,134,142,0.42)',
      streak2: 'rgba(34,38,44,0.45)',
    },
    disposables
  );
  const wolverineTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#332219',
      dorsalHex: '#d5b98e',
      bellyHex: '#241811',
      rumpHex: '#c7aa7e',
      streak1: 'rgba(92,64,42,0.45)',
      streak2: 'rgba(20,12,8,0.5)',
      roughness: 0.92,
    },
    disposables
  );
  const wolverineCoatMat = makeFurMaterial('#34231a', 'rgba(86,58,40,0.48)', 'rgba(20,13,9,0.52)', 0.92, disposables);
  const lynxTorsoMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#aba39b',
      bellyHex: '#ebe7e1',
      dorsalHex: '#7e766e',
      streak1: 'rgba(68,62,56,0.42)',
      streak2: 'rgba(225,220,214,0.42)',
      roughness: 0.84,
    },
    disposables
  );
  const lynxCoatMat = makeFurMaterial('#a69e96', 'rgba(196,190,184,0.45)', 'rgba(72,66,60,0.38)', 0.85, disposables);
  const spruceGrouseMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#4b3b30',
      bellyHex: '#2f251e',
      dorsalHex: '#634f40',
      streak1: 'rgba(198,176,148,0.48)',
      streak2: 'rgba(24,18,14,0.52)',
      roughness: 0.8,
      scallopedFeathers: true,
    },
    disposables
  );
  const eiderCrownMat = new THREE.MeshStandardMaterial({ color: 0x8eaec7, roughness: 0.62, metalness: 0.05 });
  const eiderKnobMat = new THREE.MeshStandardMaterial({ color: 0xe86c1c, roughness: 0.36, metalness: 0.06 });
  const grouseHenMat = makeMarkedTorsoMaterial(
    {
      baseHex: '#8d6c4d',
      bellyHex: '#cbb294',
      dorsalHex: '#644a32',
      streak1: 'rgba(48,34,22,0.55)',
      streak2: 'rgba(226,204,174,0.45)',
      roughness: 0.84,
      scallopedFeathers: true,
    },
    disposables
  );

  disposables.push(
    eyeMat,
    amberEyeMat,
    hoofMat,
    harePinkMat,
    duckFootMat,
    turkeyNeckBlueMat,
    turkeyHenHeadMat,
    goldenHornMat,
    wattleMat,
    beakMat,
    eiderCrownMat,
    eiderKnobMat
  );

  const trackGeo = new THREE.CircleGeometry(0.14, 8);
  trackGeo.rotateX(-Math.PI / 2);
  const hoofTrackMat = new THREE.MeshBasicMaterial({
    color: 0x261d14,
    transparent: true,
    opacity: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bloodTrackMat = new THREE.MeshBasicMaterial({
    color: 0xa6261b,
    transparent: true,
    opacity: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposables.push(trackGeo, hoofTrackMat, bloodTrackMat);

  let nextId = 1;

  function buildQuadruped(
    id: string,
    species: Exclude<SpeciesId, AvianSpeciesId>,
    sex: AnimalSex,
    biome: BiomeId,
    skipHitboxes = false,
    fixedAntlerPoints?: number,
    targetDisposables: Array<{ dispose: () => void }> = disposables
  ): AnimalInstance {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    const sexScale = sex === 'male' ? 1.0 : 0.89;
    const baseScale =
      species === 'moose'
        ? 1.48
        : species === 'buffalo'
          ? 1.38
          : species === 'polar_bear'
            ? 1.34
            : species === 'muskox'
              ? 1.22
              : species === 'elk'
                ? 1.18
                : species === 'bear'
                  ? 1.12
                  : species === 'caribou'
                    ? 1.05
                    : species === 'red_deer'
                      ? 1.02
                      : species === 'bighorn_sheep' || species === 'dall_sheep' || species === 'mountain_goat' || species === 'stone_sheep'
                        ? 0.88
                        : species === 'deer' || species === 'pronghorn'
                          ? 0.85
                          : species === 'cougar'
                            ? 0.82
                            : species === 'wolf'
                              ? 0.72
                              : species === 'lynx'
                                ? 0.62
                                : species === 'wolverine'
                                  ? 0.58
                                  : species === 'coyote'
                                    ? 0.56
                                    : species === 'arctic_fox'
                                      ? 0.48
                                      : 0.36;
    const s = baseScale * sexScale;

    const coatMat =
      species === 'moose'
        ? mooseTorsoMat
        : species === 'muskox'
          ? muskoxSkirtMat
          : species === 'polar_bear'
            ? polarBearMat
            : species === 'stone_sheep'
              ? stoneSheepMat
              : species === 'wolverine'
                ? wolverineCoatMat
                : species === 'lynx'
                  ? lynxCoatMat
                  : species === 'arctic_fox'
                    ? arcticFoxMat
                    : species === 'buffalo'
                      ? buffaloBodyMat
                      : species === 'pronghorn'
                        ? pronghornMat
                        : species === 'elk'
                          ? materials.elkFur
                          : species === 'red_deer'
                            ? redDeerMat
                            : species === 'caribou'
                              ? caribouMat
                              : species === 'dall_sheep' || species === 'mountain_goat'
                                ? dallSheepMat
                                : species === 'bighorn_sheep'
                                  ? bighornMat
                                  : species === 'bear'
                                    ? brownBearMat
                                    : species === 'wolf'
                                      ? wolfMat
                                      : species === 'cougar'
                                        ? cougarMat
                                        : species === 'coyote'
                                          ? coyoteMat
                                          : species === 'hare'
                                            ? hareMat
                                            : materials.deerFur;

    const torsoCoatMat =
      species === 'moose'
        ? mooseTorsoMat
        : species === 'muskox'
          ? muskoxTorsoMat
          : species === 'stone_sheep'
            ? stoneSheepTorsoMat
            : species === 'wolverine'
              ? wolverineTorsoMat
              : species === 'lynx'
                ? lynxTorsoMat
                : species === 'elk'
                  ? elkTorsoMat
                  : species === 'deer'
                    ? deerTorsoMat
                    : species === 'pronghorn'
                      ? pronghornTorsoMat
                      : species === 'red_deer'
                        ? redDeerTorsoMat
                        : species === 'caribou'
                          ? caribouTorsoMat
                          : species === 'bighorn_sheep'
                            ? bighornTorsoMat
                            : species === 'wolf'
                              ? wolfTorsoMat
                              : species === 'coyote'
                                ? coyoteTorsoMat
                                : species === 'cougar'
                                  ? cougarTorsoMat
                                  : species === 'buffalo'
                                    ? buffaloTorsoMat
                                    : coatMat;

    const chestMat =
      species === 'buffalo' || species === 'moose' || species === 'muskox'
        ? buffaloManeMat
        : species === 'elk'
          ? materials.elkMane
          : species === 'red_deer' && sex === 'male'
            ? buffaloManeMat
            : species === 'caribou' || species === 'pronghorn' || species === 'wolf' || species === 'coyote' || species === 'stone_sheep'
              ? whiteBibMat
              : species === 'cougar'
                ? cougarMat
                : coatMat;

    const legHeight =
      species === 'moose'
        ? 1.18 * s
        : species === 'muskox'
          ? 0.62 * s
          : species === 'bear' || species === 'buffalo' || species === 'polar_bear'
            ? 0.72 * s
            : species === 'wolverine'
              ? 0.44 * s
              : species === 'hare'
                ? 0.24 * s
                : species === 'cougar' || species === 'lynx'
                  ? 0.76 * s
                  : 0.96 * s;
    const bodyY = legHeight + (species === 'hare' ? 0.24 : species === 'wolverine' ? 0.22 : 0.28) * s;

    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, bodyY - 0.04 * s, 0.68 * s),
      new THREE.Vector3(0, bodyY + 0.02 * s, 0.22 * s),
      new THREE.Vector3(
        0,
        bodyY +
          (species === 'buffalo' || species === 'moose'
            ? 0.34
            : species === 'bear' || species === 'polar_bear' || species === 'muskox'
              ? 0.22
              : 0.08) *
            s,
        -0.34 * s
      ),
      new THREE.Vector3(0, bodyY + 0.05 * s, -0.66 * s),
    ]);

    const torsoGeo = createLoftedCurveGeometry(
      spineCurve,
      (t, theta) => {
        const girth =
          species === 'buffalo' || species === 'muskox'
            ? 0.4 + Math.sin(t * Math.PI * 0.85) * 0.18 + (t > 0.55 ? 0.12 : 0)
            : species === 'bear' || species === 'polar_bear' || species === 'moose'
              ? 0.37 + Math.sin(t * Math.PI) * 0.14
              : species === 'wolverine'
                ? 0.31 + Math.sin(t * Math.PI * 0.92) * 0.11
                : species === 'cougar' || species === 'wolf' || species === 'lynx'
                  ? 0.23 + Math.sin(t * Math.PI * 0.9) * 0.09
                  : 0.25 + Math.sin(t * Math.PI * 0.9) * 0.11;
        const rx =
          girth *
          s *
          (species === 'bear' || species === 'polar_bear' || species === 'buffalo' || species === 'muskox' ? 0.92 : 0.76);
        const ry = girth * s * (1.06 - Math.sin(theta) * 0.06);
        return { rx, ry };
      },
      16,
      12
    );
    const torso = new THREE.Mesh(torsoGeo, torsoCoatMat);
    torso.castShadow = !isSoftwareGl;
    torso.receiveShadow = true;
    bodyPivot.add(torso);
    targetDisposables.push(torsoGeo);

    // Sculpted Shaggy Cape/Mane on Buffalo Bulls & Tundra Muskox Wool Skirt
    if (species === 'buffalo' || species === 'muskox') {
      const humpCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, bodyY + 0.15 * s, -0.15 * s),
        new THREE.Vector3(0, bodyY + 0.36 * s, -0.45 * s),
        new THREE.Vector3(0, bodyY + 0.12 * s, -0.74 * s),
      ]);
      const humpGeo = createLoftedCurveGeometry(
        humpCurve,
        (t) => ({
          rx: THREE.MathUtils.lerp(0.32 * s, 0.24 * s, t),
          ry: THREE.MathUtils.lerp(0.34 * s, 0.28 * s, t),
        }),
        8,
        10
      );
      bodyPivot.add(new THREE.Mesh(humpGeo, buffaloManeMat));
      targetDisposables.push(humpGeo);

      if (species === 'muskox') {
        const skirtCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, bodyY - 0.14 * s, 0.56 * s),
          new THREE.Vector3(0, bodyY - 0.2 * s, 0),
          new THREE.Vector3(0, bodyY - 0.18 * s, -0.58 * s),
        ]);
        const skirtGeo = createLoftedCurveGeometry(
          skirtCurve,
          () => ({ rx: 0.44 * s, ry: 0.34 * s }),
          10,
          10
        );
        bodyPivot.add(new THREE.Mesh(skirtGeo, muskoxSkirtMat));
        targetDisposables.push(skirtGeo);
      }
    }

    // Tail Pivot anchored at tail root (0, bodyY + 0.02*s, 0.68*s) for realistic wag/flick
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyY + 0.02 * s, 0.68 * s);
    bodyPivot.add(tailPivot);

    const isLongTail =
      species === 'cougar' ||
      species === 'wolf' ||
      species === 'coyote' ||
      species === 'buffalo' ||
      species === 'arctic_fox' ||
      species === 'wolverine';
    const tailCurve = isLongTail
      ? new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(
            0,
            species === 'arctic_fox' ? -0.1 * s : -0.26 * s,
            species === 'cougar' ? 0.47 * s : species === 'arctic_fox' ? 0.32 * s : 0.28 * s
          ),
          new THREE.Vector3(
            0,
            species === 'arctic_fox' ? -0.18 * s : -(species === 'cougar' ? 0.38 : 0.47) * s,
            species === 'cougar' ? 0.7 * s : species === 'arctic_fox' ? 0.58 * s : 0.37 * s
          ),
        ])
      : new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.02 * s, 0),
          new THREE.Vector3(0, -0.07 * s, species === 'lynx' ? 0.19 * s : 0.14 * s),
        ]);
    const tailGeo = createLoftedCurveGeometry(
      tailCurve,
      (t) => {
        const r =
          species === 'hare'
            ? 0.11 * s * Math.sin(t * Math.PI * 0.9 + 0.2)
            : species === 'arctic_fox'
              ? (0.08 + Math.sin(t * Math.PI) * 0.09) * s
              : species === 'wolf' || species === 'coyote' || species === 'wolverine'
                ? (0.06 + Math.sin(t * Math.PI) * 0.06) * s
                : species === 'cougar'
                  ? 0.048 * s
                  : species === 'lynx'
                    ? 0.056 * s * (1 - t * 0.3)
                    : 0.055 * (1 - t * 0.7) * s;
        return { rx: r, ry: r };
      },
      8,
      7
    );
    const tailMesh = new THREE.Mesh(
      tailGeo,
      species === 'hare'
        ? hareMat
        : species === 'arctic_fox'
          ? arcticFoxMat
          : species === 'deer' || species === 'pronghorn' || species === 'bighorn_sheep' || species === 'stone_sheep'
            ? materials.deerBelly
            : coatMat
    );
    tailPivot.add(tailMesh);
    targetDisposables.push(tailGeo);

    if (species === 'wolf' || species === 'coyote' || species === 'cougar' || species === 'lynx') {
      const tipCurve = new THREE.CatmullRomCurve3([
        tailCurve.getPoint(0.72),
        tailCurve.getPoint(0.88),
        tailCurve.getPoint(1.0),
      ]);
      const tipGeo = createLoftedCurveGeometry(
        tipCurve,
        (t) => {
          const baseR = species === 'cougar' ? 0.052 * s : 0.072 * s;
          const r = baseR * (1 - t * 0.65);
          return { rx: r, ry: r };
        },
        6,
        6
      );
      tailPivot.add(new THREE.Mesh(tipGeo, buffaloManeMat));
      targetDisposables.push(tipGeo);
    }

    // Neck & Head
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, bodyY + 0.06 * s, -0.58 * s);
    bodyPivot.add(neckPivot);

    const neckLen =
      species === 'bear' || species === 'polar_bear' || species === 'buffalo' || species === 'muskox' || species === 'wolverine'
        ? 0.34
        : species === 'hare' || species === 'arctic_fox'
          ? 0.28
          : 0.64;
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.05 * s, 0.06 * s),
      new THREE.Vector3(0, neckLen * (species === 'buffalo' || species === 'muskox' ? 0.18 : 0.48) * s, -0.18 * s),
      new THREE.Vector3(0, neckLen * (species === 'buffalo' || species === 'muskox' ? 0.28 : 0.88) * s, -0.34 * s),
    ]);
    const neckGeo = createLoftedCurveGeometry(
      neckCurve,
      (t) => ({
        rx: THREE.MathUtils.lerp((species === 'buffalo' || species === 'muskox' ? 0.3 : 0.22) * s, 0.13 * s, t),
        ry: THREE.MathUtils.lerp((species === 'buffalo' || species === 'muskox' ? 0.34 : 0.28) * s, 0.15 * s, t),
      }),
      8,
      9
    );
    const neckMesh = new THREE.Mesh(neckGeo, chestMat);
    neckPivot.add(neckMesh);
    targetDisposables.push(neckGeo);

    // Moose throat bell dewlap
    if (species === 'moose') {
      const bellCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, neckLen * 0.62 * s, -0.26 * s),
        new THREE.Vector3(0, neckLen * 0.35 * s, -0.29 * s),
        new THREE.Vector3(0, neckLen * 0.14 * s, -0.25 * s),
      ]);
      const bellGeo = createLoftedCurveGeometry(
        bellCurve,
        (t) => ({ rx: 0.032 * s * (1 - t * 0.55), ry: 0.055 * s * (1 - t * 0.5) }),
        6,
        6
      );
      neckPivot.add(new THREE.Mesh(bellGeo, buffaloManeMat));
      targetDisposables.push(bellGeo);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0, neckLen * (species === 'buffalo' || species === 'muskox' ? 0.28 : 0.88) * s, -0.34 * s);
    neckPivot.add(headGroup);

    const snoutLen =
      species === 'coyote' || species === 'wolf' || species === 'polar_bear' || species === 'moose'
        ? 0.44
        : species === 'cougar' || species === 'hare' || species === 'lynx'
          ? 0.26
          : species === 'arctic_fox'
            ? 0.34
            : 0.36;
    const headPts = [
      new THREE.Vector2(0, -0.12 * s),
      new THREE.Vector2(0.15 * s, -0.08 * s),
      new THREE.Vector2(0.16 * s, 0.02 * s),
      new THREE.Vector2(0.1 * s, 0.14 * s),
      new THREE.Vector2((species === 'moose' ? 0.088 : 0.068) * s, snoutLen * 0.72 * s),
      new THREE.Vector2((species === 'moose' ? 0.075 : 0.048) * s, snoutLen * s),
      new THREE.Vector2(0, snoutLen * s),
    ];
    const headGeo = new THREE.LatheGeometry(headPts, 10);
    headGeo.rotateX(-Math.PI / 2);
    headGeo.scale(0.9, 0.94, 1.0);
    const headMesh = new THREE.Mesh(headGeo, species === 'buffalo' ? buffaloManeMat : coatMat);
    headGroup.add(headMesh);
    targetDisposables.push(headGeo);

    // Mountain Goat chin beard
    if (species === 'mountain_goat') {
      const beardPts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.06 * s, -0.04 * s),
        new THREE.Vector2(0.02 * s, -0.22 * s),
        new THREE.Vector2(0, -0.25 * s),
      ];
      const bGeo = new THREE.LatheGeometry(beardPts, 7);
      const beard = new THREE.Mesh(bGeo, dallSheepMat);
      beard.position.set(0, -0.04 * s, -0.18 * s);
      headGroup.add(beard);
      targetDisposables.push(bGeo);
    }

    // Canada Lynx wide flaring cheek ruffs!
    if (species === 'lynx') {
      [-1, 1].forEach((side) => {
        const ruffGeo = new THREE.SphereGeometry(0.072 * s, 7, 7);
        ruffGeo.scale(0.65, 1.15, 0.65);
        const ruff = new THREE.Mesh(ruffGeo, whiteBibMat);
        ruff.position.set(side * 0.12 * s, -0.04 * s, -0.02 * s);
        ruff.rotation.z = side * -0.45;
        headGroup.add(ruff);
        targetDisposables.push(ruffGeo);
      });
    }

    // Anatomical Sculpted Nose Rhinarium + Brow Sockets + Glossy Eyes
    const eyeGeo = new THREE.SphereGeometry(0.024 * s, 8, 8);
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.098 * s, 0.068 * s, -0.02 * s),
      new THREE.Vector3(0, 0.085 * s, -0.08 * s),
      new THREE.Vector3(0.098 * s, 0.068 * s, -0.02 * s),
    ]);
    const browGeo = createLoftedCurveGeometry(
      browCurve,
      (t) => {
        const r = (0.016 + Math.sin(t * Math.PI) * 0.012) * s;
        return { rx: r, ry: r };
      },
      7,
      6
    );
    const noseShape = new THREE.Shape();
    noseShape.moveTo(0, -0.024 * s);
    noseShape.quadraticCurveTo(0.036 * s, -0.01 * s, 0.028 * s, 0.022 * s);
    noseShape.quadraticCurveTo(0, 0.03 * s, -0.028 * s, 0.022 * s);
    noseShape.quadraticCurveTo(-0.036 * s, -0.01 * s, 0, -0.024 * s);
    const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
      depth: 0.026 * s,
      bevelEnabled: true,
      bevelThickness: 0.01 * s,
      bevelSize: 0.008 * s,
      bevelSegments: 2,
    });
    targetDisposables.push(eyeGeo, browGeo, noseGeo);
    headGroup.add(new THREE.Mesh(browGeo, species === 'buffalo' ? buffaloManeMat : coatMat));
    const useAmberEyes =
      species === 'wolf' ||
      species === 'coyote' ||
      species === 'cougar' ||
      species === 'bear' ||
      species === 'polar_bear' ||
      species === 'lynx' ||
      species === 'wolverine';
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, useAmberEyes ? amberEyeMat : eyeMat);
      eye.position.set(side * 0.095 * s, 0.044 * s, -0.05 * s);
      headGroup.add(eye);
    });
    const nose = new THREE.Mesh(noseGeo, species === 'hare' ? harePinkMat : hoofMat);
    nose.position.set(0, -0.005 * s, -snoutLen * s - 0.012 * s);
    headGroup.add(nose);

    if (
      species === 'cougar' ||
      species === 'wolf' ||
      species === 'coyote' ||
      species === 'deer' ||
      species === 'bighorn_sheep' ||
      species === 'stone_sheep' ||
      species === 'pronghorn' ||
      species === 'lynx'
    ) {
      const chinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.056 * s, -0.05 * s),
        new THREE.Vector3(0, -0.044 * s, -snoutLen * 0.88 * s),
      ]);
      const chinGeo = createLoftedCurveGeometry(
        chinCurve,
        (t) => ({
          rx: THREE.MathUtils.lerp(0.068 * s, 0.042 * s, t),
          ry: THREE.MathUtils.lerp(0.036 * s, 0.024 * s, t),
        }),
        5,
        7
      );
      headGroup.add(new THREE.Mesh(chinGeo, whiteBibMat));
      targetDisposables.push(chinGeo);
    }

    if (species === 'pronghorn') {
      [-1, 1].forEach((side) => {
        const cheekGeo = new THREE.SphereGeometry(0.036 * s, 7, 6);
        cheekGeo.scale(0.45, 0.72, 1.35);
        const cheek = new THREE.Mesh(cheekGeo, hoofMat);
        cheek.position.set(side * 0.072 * s, -0.025 * s, -0.06 * s);
        headGroup.add(cheek);
        targetDisposables.push(cheekGeo);
      });
    }

    if (species === 'elk' || (species === 'red_deer' && sex === 'male') || species === 'caribou') {
      const maneCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, neckLen * 0.1 * s, -0.02 * s),
        new THREE.Vector3(0, neckLen * 0.42 * s, -0.18 * s),
        new THREE.Vector3(0, neckLen * 0.72 * s, -0.29 * s),
      ]);
      const maneGeo = createLoftedCurveGeometry(
        maneCurve,
        (t) => ({
          rx: THREE.MathUtils.lerp(0.27 * s, 0.16 * s, t),
          ry: THREE.MathUtils.lerp(0.32 * s, 0.17 * s, t),
        }),
        7,
        8
      );
      const maneMat =
        species === 'caribou' ? whiteBibMat : species === 'elk' ? materials.elkMane : buffaloManeMat;
      neckPivot.add(new THREE.Mesh(maneGeo, maneMat));
      targetDisposables.push(maneGeo);
    }

    if (species === 'bear' || species === 'polar_bear') {
      const muzzleGeo = new THREE.SphereGeometry(0.065 * s, 8, 7);
      muzzleGeo.scale(0.85, 0.72, 1.38);
      const muzzle = new THREE.Mesh(muzzleGeo, species === 'polar_bear' ? polarBearMat : coyoteMat);
      muzzle.position.set(0, -0.015 * s, -snoutLen * 0.65 * s);
      headGroup.add(muzzle);

      const bearHumpGeo = new THREE.SphereGeometry(0.28 * s, 10, 8);
      bearHumpGeo.scale(0.95, 0.75, 1.15);
      const bearHump = new THREE.Mesh(bearHumpGeo, coatMat);
      bearHump.position.set(0, bodyY + 0.24 * s, -0.34 * s);
      bodyPivot.add(bearHump);
      targetDisposables.push(muzzleGeo, bearHumpGeo);
    }

    const earShape = new THREE.Shape();
    const earH =
      species === 'hare'
        ? 0.36 * s
        : species === 'bear' || species === 'polar_bear' || species === 'cougar' || species === 'wolverine' || species === 'arctic_fox'
          ? 0.11 * s
          : species === 'lynx'
            ? 0.22 * s
            : 0.18 * s;
    const earW = species === 'hare' ? 0.065 * s : 0.055 * s;
    earShape.moveTo(0, 0);
    earShape.quadraticCurveTo(earW, earH * 0.45, 0, earH);
    earShape.quadraticCurveTo(-earW, earH * 0.45, 0, 0);
    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.016 * s,
      bevelEnabled: true,
      bevelThickness: 0.005 * s,
      bevelSize: 0.004 * s,
      bevelSegments: 2,
    });
    targetDisposables.push(earGeo);
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(earGeo, species === 'hare' ? coatMat : chestMat);
      ear.position.set(side * 0.09 * s, 0.09 * s, 0.05 * s);
      ear.rotation.set(species === 'hare' ? -0.25 : 0.15, side * 0.35, side * -0.45);
      headGroup.add(ear);
      if (species === 'hare') {
        const innerEar = new THREE.Mesh(earGeo, harePinkMat);
        innerEar.scale.set(0.56, 0.72, 0.65);
        innerEar.position.set(side * 0.09 * s, 0.105 * s, 0.042 * s);
        innerEar.rotation.copy(ear.rotation);
        headGroup.add(innerEar);
      } else if (species === 'lynx') {
        // Signature black ear tuft bristles!
        const tuftCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, earH * 0.85, 0.008 * s),
          new THREE.Vector3(0, earH * 1.45, 0.008 * s),
        ]);
        const tuftGeo = createLoftedCurveGeometry(
          tuftCurve,
          (t) => {
            const r = THREE.MathUtils.lerp(0.014 * s, 0.003 * s, t);
            return { rx: r, ry: r };
          },
          4,
          5
        );
        ear.add(new THREE.Mesh(tuftGeo, hoofMat));
        targetDisposables.push(tuftGeo);
      }
    });

    // Antlers or Sculpted Horns!
    let antlerPoints: number | undefined = fixedAntlerPoints;
    if (
      ((species === 'elk' || species === 'red_deer' || species === 'deer' || species === 'moose') && sex === 'male') ||
      species === 'caribou'
    ) {
      antlerPoints =
        fixedAntlerPoints ??
        (species === 'moose'
          ? 12 + Math.floor(Math.random() * 6)
          : species === 'elk' || species === 'caribou'
            ? 10 + Math.floor(Math.random() * 4)
            : species === 'red_deer'
              ? 8 + Math.floor(Math.random() * 6)
              : 6 + Math.floor(Math.random() * 4));
      const rack = buildCurvedAntlers(materials.antler, species, sex, s, antlerPoints, targetDisposables);
      rack.position.set(0, 0.11 * s, 0.02 * s);
      headGroup.add(rack);
    } else if (
      species === 'buffalo' ||
      species === 'pronghorn' ||
      species === 'dall_sheep' ||
      species === 'bighorn_sheep' ||
      species === 'mountain_goat' ||
      species === 'stone_sheep' ||
      species === 'muskox'
    ) {
      const hMat =
        species === 'dall_sheep' || species === 'bighorn_sheep' || species === 'stone_sheep'
          ? goldenHornMat
          : hoofMat;
      const horns = buildSculptedHorns(hMat, species, sex, s, targetDisposables);
      horns.position.set(0, 0.1 * s, 0.02 * s);
      headGroup.add(horns);
      if (species === 'dall_sheep' || species === 'bighorn_sheep' || species === 'stone_sheep') {
        antlerPoints = fixedAntlerPoints ?? (sex === 'male' ? 2 : 1);
      }
    }

    // Muscular Shoulder & Hip Haunch Plates (blending legs smoothly into torso)
    [-1, 1].forEach((side) => {
      const shoulderCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.14 * s, bodyY + 0.06 * s, -0.4 * s),
        new THREE.Vector3(side * 0.19 * s, bodyY - 0.12 * s, -0.42 * s),
      ]);
      const shoulderGeo = createLoftedCurveGeometry(
        shoulderCurve,
        (t) => ({ rx: THREE.MathUtils.lerp(0.14 * s, 0.1 * s, t), ry: THREE.MathUtils.lerp(0.17 * s, 0.11 * s, t) }),
        5,
        8
      );
      const haunchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.14 * s, bodyY + 0.05 * s, 0.44 * s),
        new THREE.Vector3(side * 0.19 * s, bodyY - 0.14 * s, 0.44 * s),
      ]);
      const haunchGeo = createLoftedCurveGeometry(
        haunchCurve,
        (t) => ({ rx: THREE.MathUtils.lerp(0.16 * s, 0.11 * s, t), ry: THREE.MathUtils.lerp(0.2 * s, 0.12 * s, t) }),
        5,
        8
      );
      bodyPivot.add(new THREE.Mesh(shoulderGeo, coatMat), new THREE.Mesh(haunchGeo, coatMat));
      targetDisposables.push(shoulderGeo, haunchGeo);
    });

    // Sculpted Anatomical Foot / Cloven Hoof / Padded Paw (Zero Cylinder Primitives!)
    const isCarnivoreOrHare =
      species === 'bear' ||
      species === 'polar_bear' ||
      species === 'wolf' ||
      species === 'cougar' ||
      species === 'coyote' ||
      species === 'hare' ||
      species === 'wolverine' ||
      species === 'lynx' ||
      species === 'arctic_fox';
    const footShape = new THREE.Shape();
    if (isCarnivoreOrHare) {
      const pawScale = species === 'lynx' || species === 'polar_bear' ? 1.24 : 1.0;
      footShape.moveTo(-0.048 * s * pawScale, 0.03 * s * pawScale);
      footShape.quadraticCurveTo(-0.062 * s * pawScale, -0.05 * s * pawScale, -0.025 * s * pawScale, -0.09 * s * pawScale);
      footShape.quadraticCurveTo(0, -0.098 * s * pawScale, 0.025 * s * pawScale, -0.09 * s * pawScale);
      footShape.quadraticCurveTo(0.062 * s * pawScale, -0.05 * s * pawScale, 0.048 * s * pawScale, 0.03 * s * pawScale);
      footShape.closePath();
    } else {
      // Split Cloven Hoof Silhouette
      footShape.moveTo(-0.042 * s, 0.02 * s);
      footShape.quadraticCurveTo(-0.048 * s, -0.04 * s, -0.024 * s, -0.072 * s);
      footShape.lineTo(-0.004 * s, -0.042 * s);
      footShape.lineTo(0.004 * s, -0.042 * s);
      footShape.lineTo(0.024 * s, -0.072 * s);
      footShape.quadraticCurveTo(0.048 * s, -0.04 * s, 0.042 * s, 0.02 * s);
      footShape.closePath();
    }
    const footGeo = new THREE.ExtrudeGeometry(footShape, {
      depth: 0.052 * s,
      bevelEnabled: true,
      bevelThickness: 0.012 * s,
      bevelSize: 0.009 * s,
      bevelSegments: 2,
    });
    footGeo.rotateX(Math.PI / 2);
    targetDisposables.push(footGeo);

    // 4 Articulated Multi-Joint Anatomical Legs (Upper thigh/arm -> knee/hock bend -> lower cannon -> pastern/hoof)
    const legOffsets: Array<[number, number, number, boolean]> = [
      [-0.2 * s, bodyY - 0.12 * s, -0.42 * s, true],
      [0.2 * s, bodyY - 0.12 * s, -0.42 * s, true],
      [-0.2 * s, bodyY - 0.12 * s, 0.44 * s, false],
      [0.2 * s, bodyY - 0.12 * s, 0.44 * s, false],
    ];
    const legMeshMat = species === 'moose' ? mooseLegMat : coatMat;
    const legs: THREE.Group[] = legOffsets.map(([lx, ly, lz, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, ly, lz);

      const legPts =
        species === 'hare' && !isFront
          ? [
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(0, -legHeight * 0.42, -0.1 * s),
              new THREE.Vector3(0, -legHeight * 0.88, 0.12 * s),
              new THREE.Vector3(0, -legHeight, -0.1 * s),
            ]
          : species === 'bear' || species === 'polar_bear' || species === 'wolverine'
            ? [
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(0, -legHeight * 0.45, isFront ? 0.03 * s : -0.02 * s),
                new THREE.Vector3(0, -legHeight * 0.84, isFront ? -0.02 * s : 0.04 * s),
                new THREE.Vector3(0, -legHeight, -0.02 * s),
              ]
            : isFront
              ? [
                  new THREE.Vector3(0, 0, 0),
                  new THREE.Vector3(0, -legHeight * 0.34, 0.06 * s),
                  new THREE.Vector3(0, -legHeight * 0.62, -0.03 * s),
                  new THREE.Vector3(0, -legHeight * 0.9, 0.01 * s),
                  new THREE.Vector3(0, -legHeight, -0.03 * s),
                ]
              : [
                  new THREE.Vector3(0, 0, 0),
                  new THREE.Vector3(0, -legHeight * 0.3, -0.08 * s),
                  new THREE.Vector3(0, -legHeight * 0.56, 0.16 * s),
                  new THREE.Vector3(0, -legHeight * 0.9, 0.02 * s),
                  new THREE.Vector3(0, -legHeight, -0.03 * s),
                ];

      const legCurve = new THREE.CatmullRomCurve3(legPts);
      const legGeo = createLoftedCurveGeometry(
        legCurve,
        (t) => {
          const baseR = species === 'bear' || species === 'polar_bear' || species === 'buffalo' || species === 'muskox' ? 0.145 : 0.098;
          const midJointBoost = Math.abs(t - 0.55) < 0.08 ? 0.012 : 0;
          const tipR = species === 'bear' || species === 'polar_bear' ? 0.082 : 0.038;
          const r = (THREE.MathUtils.lerp(baseR, tipR, Math.pow(t, 0.62)) + midJointBoost) * s;
          return { rx: r * 0.84, ry: r * 1.16 };
        },
        12,
        8
      );
      const legMesh = new THREE.Mesh(legGeo, legMeshMat);
      const foot = new THREE.Mesh(footGeo, isCarnivoreOrHare ? legMeshMat : hoofMat);
      foot.position.set(0, -legHeight + 0.04 * s, species === 'hare' && !isFront ? -0.09 * s : -0.02 * s);
      pivot.add(legMesh, foot);

      // Shaggy dark upper-leg "chaps" sleeve on Plains Buffalo & Muskox front legs
      if ((species === 'buffalo' || species === 'muskox') && isFront) {
        const chapCurve = new THREE.CatmullRomCurve3([legPts[0], legPts[1], legPts[2]]);
        const chapGeo = createLoftedCurveGeometry(
          chapCurve,
          (t) => ({ rx: THREE.MathUtils.lerp(0.18 * s, 0.12 * s, t), ry: THREE.MathUtils.lerp(0.2 * s, 0.13 * s, t) }),
          6,
          7
        );
        pivot.add(new THREE.Mesh(chapGeo, buffaloManeMat));
        targetDisposables.push(chapGeo);
      }

      targetDisposables.push(legGeo);
      bodyPivot.add(pivot);
      return pivot;
    });

    const hitboxMeshes: THREE.Mesh[] = [];
    if (!skipHitboxes) {
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const vitalGeo = new THREE.SphereGeometry(Math.max(0.14, 0.21 * s), 7, 7);
      const headHitGeo = new THREE.SphereGeometry(Math.max(0.15, 0.22 * s), 7, 7);
      const bodyHitGeo = new THREE.BoxGeometry(Math.max(0.45, 0.72 * s), Math.max(0.45, 0.72 * s), Math.max(0.75, 1.35 * s));
      targetDisposables.push(hitMat, vitalGeo, headHitGeo, bodyHitGeo);

      const vitalHit = new THREE.Mesh(vitalGeo, hitMat);
      vitalHit.position.set(0, bodyY, -0.28 * s);
      vitalHit.userData = { animalId: id, zone: 'vital' as HitZone };
      vitalHit.layers.set(1);

      const headHit = new THREE.Mesh(headHitGeo, hitMat);
      headHit.position.set(0, 0, -0.08 * s);
      headHit.userData = { animalId: id, zone: 'head' as HitZone };
      headHit.layers.set(1);
      headGroup.add(headHit);

      const bodyHit = new THREE.Mesh(bodyHitGeo, hitMat);
      bodyHit.position.set(0, bodyY, 0.05 * s);
      bodyHit.userData = { animalId: id, zone: 'body' as HitZone };
      bodyHit.layers.set(1);

      bodyPivot.add(vitalHit, bodyHit);
      hitboxMeshes.push(vitalHit, headHit, bodyHit);
    }

    const meta = SPECIES_INFO[species];
    const maxHp = SPECIES_ECONOMY[species].maxHp;
    const weightKg = Number(
      (meta.minW + Math.random() * (meta.maxW - meta.minW)) * (sex === 'male' ? 1.0 : 0.78)
    );

    return {
      id,
      species,
      sex,
      biome,
      speciesName: sex === 'male' ? meta.maleName : meta.femaleName,
      group: root,
      bodyPivot,
      neckPivot,
      headGroup,
      tailPivot,
      legs,
      wings: [],
      hitboxMeshes,
      behavior: Math.random() > 0.4 ? 'grazing' : 'walking',
      health: maxHp,
      maxHealth: maxHp,
      weightKg: Math.max(1, Math.round(weightKg)),
      antlerPoints,
      heading: Math.random() * Math.PI * 2,
      speed: 0,
      targetPos: new THREE.Vector3(),
      stateTimer: 4 + Math.random() * 7,
      alertLevel: 0,
      gaitPhase: Math.random() * Math.PI * 2,
      lastTrackPos: new THREE.Vector3(),
      bloodTimer: 0,
      downedTimer: 0,
      fieldDressed: false,
      harvested: false,
      isAquatic: false,
      isFlying: false,
      flightAlt: 0,
      attackCooldown: 0,
      jumpOffset: 0,
      jumpVelY: 0,
      nextLeapCooldown: 1 + Math.random() * 2.5,
      lungeTimer: 0,
      adrenalineTimer: 0,
      coverPos: new THREE.Vector3(),
      hasCoverTarget: false,
      coverHoldTimer: 0,
      coverCooldown: 0,
      callLuredTimer: 0,
      downedSideSign: Math.random() > 0.5 ? 1 : -1,
      downedGroundOffset: 0.24 * s,
    };
  }

  function buildAvian(
    id: string,
    species: AvianSpeciesId,
    sex: AnimalSex,
    biome: BiomeId,
    duckSpec?: (typeof DUCK_VARIANTS)[0],
    skipHitboxes = false,
    targetDisposables: Array<{ dispose: () => void }> = disposables
  ): AnimalInstance {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    const isWaterfowl = species === 'duck' || species === 'king_eider' || species === 'snow_goose';
    const s =
      species === 'turkey'
        ? sex === 'male'
          ? 1.15
          : 0.92
        : species === 'snow_goose'
          ? 0.9
          : species === 'king_eider'
            ? 0.72
            : species === 'duck'
              ? 0.62
              : species === 'ptarmigan' || species === 'spruce_grouse'
                ? 0.52
                : 0.56;

    const bodyColor =
      species === 'turkey'
        ? turkeyBronzeMat
        : species === 'ptarmigan' || species === 'snow_goose'
          ? hareMat
          : species === 'spruce_grouse'
            ? sex === 'male'
              ? spruceGrouseMat
              : grouseHenMat
            : species === 'king_eider'
              ? sex === 'male'
                ? buffaloManeMat
                : grouseHenMat
              : species === 'bird'
                ? sex === 'male'
                  ? pheasantMat
                  : pheasantHenMat
                : new THREE.MeshStandardMaterial({
                    color: sex === 'male' ? duckSpec?.bodyHex ?? 0x7b6d62 : 0x7a634b,
                    roughness: 0.78,
                  });
    const headColor =
      species === 'turkey'
        ? sex === 'male'
          ? wattleMat
          : turkeyHenHeadMat
        : species === 'ptarmigan' || species === 'snow_goose'
          ? hareMat
          : species === 'spruce_grouse'
            ? bodyColor
            : species === 'king_eider'
              ? sex === 'male'
                ? eiderCrownMat
                : grouseHenMat
              : species === 'bird'
                ? new THREE.MeshStandardMaterial({ color: sex === 'male' ? 0x1e5c40 : 0x876d4f, roughness: 0.72 })
                : new THREE.MeshStandardMaterial({
                    color: sex === 'male' ? duckSpec?.headHex ?? 0x165e3a : 0x6e563e,
                    roughness: 0.65,
                  });
    const accentColor =
      species === 'duck' && sex === 'male'
        ? new THREE.MeshStandardMaterial({ color: duckSpec?.accentHex ?? 0x5c3626, roughness: 0.72 })
        : species === 'snow_goose' || species === 'ptarmigan'
          ? buffaloManeMat
          : species === 'king_eider' && sex === 'male'
            ? whiteBibMat
            : bodyColor;

    if (species === 'duck') targetDisposables.push(bodyColor);
    if (species === 'duck' && sex === 'male') targetDisposables.push(accentColor);
    if (species === 'bird' || species === 'duck') targetDisposables.push(headColor);

    const legH = species === 'turkey' ? 0.42 * s : species === 'snow_goose' ? 0.24 * s : 0.16 * s;
    const bodyY = legH + 0.18 * s;

    const bodyPts = [
      new THREE.Vector2(0, -0.34 * s),
      new THREE.Vector2(0.14 * s, -0.22 * s),
      new THREE.Vector2(0.24 * s, -0.02 * s),
      new THREE.Vector2(0.21 * s, 0.2 * s),
      new THREE.Vector2(0.08 * s, 0.34 * s),
      new THREE.Vector2(0, 0.38 * s),
    ];
    const bodyGeo = new THREE.LatheGeometry(bodyPts, 12);
    bodyGeo.rotateX(-Math.PI / 2);
    bodyGeo.scale(0.88, 0.92, 1.0);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyColor);
    bodyMesh.position.set(0, bodyY, 0);
    bodyPivot.add(bodyMesh);
    targetDisposables.push(bodyGeo);

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, bodyY + 0.08 * s, -0.24 * s);
    bodyPivot.add(neckPivot);

    const neckH = species === 'snow_goose' ? 0.54 : 0.36;
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, neckH * 0.5 * s, -0.06 * s),
      new THREE.Vector3(0, neckH * s, -0.1 * s),
    ]);
    const neckGeo = createLoftedCurveGeometry(
      neckCurve,
      (t) => {
        const r = THREE.MathUtils.lerp(0.11 * s, 0.065 * s, t);
        return { rx: r, ry: r };
      },
      7,
      7
    );
    const neckMat =
      species === 'turkey'
        ? sex === 'male'
          ? turkeyNeckBlueMat
          : turkeyHenHeadMat
        : species === 'ptarmigan' || species === 'snow_goose'
          ? hareMat
          : species === 'king_eider' && sex === 'male'
            ? whiteBibMat
            : species === 'bird' && sex === 'male'
              ? headColor
              : accentColor;
    neckPivot.add(new THREE.Mesh(neckGeo, neckMat));
    targetDisposables.push(neckGeo);

    // Turkey Gobbler Chest Beard Tuft
    if (species === 'turkey' && sex === 'male') {
      const beardCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, bodyY + 0.02 * s, -0.25 * s),
        new THREE.Vector3(0, bodyY - 0.09 * s, -0.31 * s),
        new THREE.Vector3(0, bodyY - 0.22 * s, -0.32 * s),
      ]);
      const beardGeo = createLoftedCurveGeometry(
        beardCurve,
        (t) => ({ rx: 0.022 * s * (1 - t * 0.45), ry: 0.02 * s * (1 - t * 0.45) }),
        6,
        6
      );
      bodyPivot.add(new THREE.Mesh(beardGeo, buffaloManeMat));
      targetDisposables.push(beardGeo);
    }

    // Crisp White Neck Collar Ring (Male Mallard & Ring-Necked Pheasant Rooster)
    if (
      (species === 'bird' && sex === 'male') ||
      (species === 'duck' && sex === 'male' && duckSpec?.variant === 'mallard')
    ) {
      const collarGeo = new THREE.TorusGeometry(0.072 * s, 0.016 * s, 8, 16);
      collarGeo.rotateX(Math.PI / 2);
      const collar = new THREE.Mesh(collarGeo, hareMat);
      collar.position.set(0, species === 'bird' ? 0.24 * s : 0.29 * s, species === 'bird' ? -0.075 * s : -0.088 * s);
      neckPivot.add(collar);
      targetDisposables.push(collarGeo);
    }

    const headGroup = new THREE.Group();
    headGroup.position.set(0, (neckH + 0.02) * s, -0.11 * s);
    neckPivot.add(headGroup);

    const headPts = [
      new THREE.Vector2(0, -0.1 * s),
      new THREE.Vector2(0.088 * s, -0.06 * s),
      new THREE.Vector2(0.095 * s, 0.01 * s),
      new THREE.Vector2(0.078 * s, 0.075 * s),
      new THREE.Vector2(0.036 * s, 0.11 * s),
      new THREE.Vector2(0, 0.118 * s),
    ];
    const headGeo = new THREE.LatheGeometry(headPts, 10);
    headGeo.rotateX(-Math.PI / 2);
    headGeo.scale(0.88, 0.92, 1.0);
    const headMesh = new THREE.Mesh(headGeo, headColor);
    headGroup.add(headMesh);
    targetDisposables.push(headGeo);

    // Sculpted Avian Eyes + Pheasant/Grouse/Ptarmigan Crimson Eyebrow Comb
    const avianEyeGeo = new THREE.SphereGeometry(0.016 * s, 7, 7);
    targetDisposables.push(avianEyeGeo);
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(avianEyeGeo, eyeMat);
      eye.position.set(side * 0.068 * s, 0.022 * s, -0.03 * s);
      headGroup.add(eye);
      if (
        (species === 'bird' || species === 'ptarmigan' || species === 'spruce_grouse') &&
        sex === 'male'
      ) {
        const wattlePatchGeo = new THREE.SphereGeometry(0.026 * s, 7, 7);
        wattlePatchGeo.scale(0.55, 0.72, 1.25);
        const patch = new THREE.Mesh(wattlePatchGeo, wattleMat);
        patch.position.set(
          side * 0.062 * s,
          species === 'bird' ? 0.018 * s : 0.044 * s,
          -0.028 * s
        );
        headGroup.add(patch);
        targetDisposables.push(wattlePatchGeo);
      }
    });

    // King Eider Drake Iconic Orange Bulbous Frontal Knob Shield
    if (species === 'king_eider' && sex === 'male') {
      const knobGeo = new THREE.SphereGeometry(0.056 * s, 8, 8);
      knobGeo.scale(0.62, 1.12, 0.95);
      const knob = new THREE.Mesh(knobGeo, eiderKnobMat);
      knob.position.set(0, 0.035 * s, -0.095 * s);
      headGroup.add(knob);
      targetDisposables.push(knobGeo);
    }

    // Swept Plumed Crest (Mandarin & Wood Duck Drakes — zero ConeGeometry!)
    if (
      species === 'duck' &&
      sex === 'male' &&
      (duckSpec?.variant === 'mandarin' || duckSpec?.variant === 'wood_duck')
    ) {
      const crestCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.055 * s, 0.02 * s),
        new THREE.Vector3(0, 0.085 * s, 0.095 * s),
        new THREE.Vector3(0, 0.04 * s, 0.18 * s),
      ]);
      const crestGeo = createLoftedCurveGeometry(
        crestCurve,
        (t) => ({
          rx: THREE.MathUtils.lerp(0.05 * s, 0.012 * s, t),
          ry: THREE.MathUtils.lerp(0.025 * s, 0.008 * s, t),
        }),
        7,
        6
      );
      headGroup.add(new THREE.Mesh(crestGeo, accentColor));
      targetDisposables.push(crestGeo);
    }

    // Turkey Gobbler Snood/Wattle (drooping over bill)
    if (species === 'turkey' && sex === 'male') {
      const snoodCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02 * s, -0.095 * s),
        new THREE.Vector3(0, -0.025 * s, -0.145 * s),
        new THREE.Vector3(0, -0.09 * s, -0.155 * s),
      ]);
      const snoodGeo = createLoftedCurveGeometry(
        snoodCurve,
        (t) => ({ rx: 0.016 * s * (1 - t * 0.45), ry: 0.016 * s * (1 - t * 0.45) }),
        6,
        6
      );
      headGroup.add(new THREE.Mesh(snoodGeo, wattleMat));
      targetDisposables.push(snoodGeo);
    }

    // Sculpted Duck Spatula Bill or Hooked Avian Beak (Zero BoxGeometry / ConeGeometry!)
    let billGeo: THREE.BufferGeometry;
    if (isWaterfowl) {
      const billShape = new THREE.Shape();
      billShape.moveTo(-0.036 * s, 0);
      billShape.quadraticCurveTo(-0.044 * s, -0.085 * s, -0.034 * s, -0.145 * s);
      billShape.quadraticCurveTo(0, -0.168 * s, 0.034 * s, -0.145 * s);
      billShape.quadraticCurveTo(0.044 * s, -0.085 * s, 0.036 * s, 0);
      billShape.closePath();
      billGeo = new THREE.ExtrudeGeometry(billShape, {
        depth: 0.024 * s,
        bevelEnabled: true,
        bevelThickness: 0.008 * s,
        bevelSize: 0.006 * s,
        bevelSegments: 2,
      });
      billGeo.rotateX(Math.PI / 2);
      const bill = new THREE.Mesh(
        billGeo,
        species === 'king_eider' && sex === 'male' ? eiderKnobMat : beakMat
      );
      bill.position.set(0, -0.005 * s, -0.075 * s);
      headGroup.add(bill);
    } else {
      const beakCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.006 * s, -0.065 * s),
        new THREE.Vector3(0, -0.026 * s, -0.125 * s),
      ]);
      billGeo = createLoftedCurveGeometry(
        beakCurve,
        (t) => {
          const r = THREE.MathUtils.lerp(0.032 * s, 0.004 * s, t);
          return { rx: r * 0.85, ry: r };
        },
        7,
        6
      );
      const bill = new THREE.Mesh(billGeo, species === 'ptarmigan' ? hoofMat : beakMat);
      bill.position.set(0, -0.01 * s, -0.085 * s);
      headGroup.add(bill);
    }
    targetDisposables.push(billGeo);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyY + 0.04 * s, 0.32 * s);
    bodyPivot.add(tailPivot);

    const tailShape = new THREE.Shape();
    if (species === 'turkey' && sex === 'male') {
      tailShape.moveTo(0, 0);
      tailShape.arc(0, 0, 0.56 * s, Math.PI * 0.15, Math.PI * 0.85, false);
      tailShape.closePath();
    } else {
      const tw =
        species === 'bird'
          ? 0.085 * s
          : species === 'turkey' || species === 'spruce_grouse'
            ? 0.13 * s
            : 0.14 * s;
      const tl =
        species === 'bird'
          ? sex === 'male'
            ? 0.62 * s
            : 0.34 * s
          : species === 'turkey' || species === 'spruce_grouse'
            ? 0.28 * s
            : duckSpec?.variant === 'pintail'
              ? 0.42 * s
              : 0.22 * s;
      tailShape.moveTo(-tw * 0.4, 0);
      tailShape.lineTo(tw * 0.4, 0);
      tailShape.lineTo(tw, tl);
      tailShape.lineTo(-tw, tl);
      tailShape.closePath();
    }
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.022 * s,
      bevelEnabled: true,
      bevelThickness: 0.004 * s,
      bevelSize: 0.004 * s,
      bevelSegments: 1,
    });
    const tailMesh = new THREE.Mesh(tailGeo, species === 'snow_goose' ? bodyColor : accentColor);
    tailMesh.rotation.x =
      species === 'turkey' && sex === 'male' ? -0.28 : species === 'turkey' ? Math.PI * 0.48 : Math.PI * 0.44;
    tailPivot.add(tailMesh);
    targetDisposables.push(tailGeo);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.28 * s, 0.12 * s, 0.54 * s, -0.06 * s);
    wingShape.quadraticCurveTo(0.28 * s, -0.19 * s, 0, -0.14 * s);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.022 * s,
      bevelEnabled: true,
      bevelThickness: 0.006 * s,
      bevelSize: 0.005 * s,
      bevelSegments: 2,
    });
    wingGeo.rotateX(Math.PI / 2);
    targetDisposables.push(wingGeo);

    const wings: THREE.Group[] = [-1, 1].map((side) => {
      const wp = new THREE.Group();
      wp.position.set(side * 0.16 * s, bodyY + 0.06 * s, -0.04 * s);
      const wm = new THREE.Mesh(
        wingGeo,
        species === 'snow_goose' || species === 'ptarmigan' ? bodyColor : accentColor
      );
      if (side < 0) wm.scale.x = -1;
      wp.add(wm);

      // Wing speculum / black primary wingtips on waterfowl & pheasants
      if (isWaterfowl || species === 'bird' || species === 'ptarmigan') {
        const specGeo = new THREE.BoxGeometry(0.18 * s, 0.028 * s, 0.09 * s);
        const specMat =
          species === 'snow_goose' || species === 'ptarmigan'
            ? buffaloManeMat
            : isWaterfowl
              ? turkeyNeckBlueMat
              : pheasantMat;
        const spec = new THREE.Mesh(specGeo, specMat);
        spec.position.set(side * 0.26 * s, 0.005 * s, -0.06 * s);
        wp.add(spec);
        targetDisposables.push(specGeo);
      }

      bodyPivot.add(wp);
      return wp;
    });

    // Sculpted Feathered Thigh + Scaled Tarsus + Webbed Duck Feet / 3-Toed Gamebird Claws (Zero CylinderGeometry!)
    const avianLegCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -legH * 0.42, 0.025 * s),
      new THREE.Vector3(0, -legH, -0.01 * s),
    ]);
    const avianLegGeo = createLoftedCurveGeometry(
      avianLegCurve,
      (t) => {
        const r = THREE.MathUtils.lerp(0.036 * s, 0.016 * s, Math.pow(t, 0.55));
        return { rx: r, ry: r };
      },
      7,
      6
    );
    const avianFootShape = new THREE.Shape();
    if (isWaterfowl) {
      avianFootShape.moveTo(0, 0.015 * s);
      avianFootShape.lineTo(-0.055 * s, -0.065 * s);
      avianFootShape.quadraticCurveTo(0, -0.08 * s, 0.055 * s, -0.065 * s);
      avianFootShape.closePath();
    } else {
      avianFootShape.moveTo(-0.042 * s, -0.065 * s);
      avianFootShape.lineTo(-0.014 * s, 0.01 * s);
      avianFootShape.lineTo(0, -0.085 * s);
      avianFootShape.lineTo(0.014 * s, 0.01 * s);
      avianFootShape.lineTo(0.042 * s, -0.065 * s);
      avianFootShape.lineTo(0, 0.025 * s);
      avianFootShape.closePath();
    }
    const avianFootGeo = new THREE.ExtrudeGeometry(avianFootShape, {
      depth: 0.012 * s,
      bevelEnabled: true,
      bevelThickness: 0.003 * s,
      bevelSize: 0.003 * s,
      bevelSegments: 1,
    });
    avianFootGeo.rotateX(Math.PI / 2);
    targetDisposables.push(avianLegGeo, avianFootGeo);

    const avianLegMat =
      species === 'ptarmigan'
        ? hareMat
        : isWaterfowl
          ? duckFootMat
          : beakMat;
    const legs: THREE.Group[] = [-1, 1].map((side) => {
      const lp = new THREE.Group();
      lp.position.set(side * 0.09 * s, bodyY - 0.12 * s, 0.02 * s);
      const foot = new THREE.Mesh(avianFootGeo, avianLegMat);
      foot.position.set(0, -legH + 0.012 * s, -0.01 * s);
      lp.add(new THREE.Mesh(avianLegGeo, avianLegMat), foot);
      bodyPivot.add(lp);
      return lp;
    });

    const hitboxMeshes: THREE.Mesh[] = [];
    if (!skipHitboxes) {
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const vitalGeo = new THREE.SphereGeometry(Math.max(0.11, 0.18 * s), 7, 7);
      const headHitGeo = new THREE.SphereGeometry(0.18 * s, 7, 7);
      const bodyHitGeo = new THREE.BoxGeometry(0.55 * s, 0.5 * s, 0.72 * s);
      targetDisposables.push(hitMat, vitalGeo, headHitGeo, bodyHitGeo);

      const vitalHit = new THREE.Mesh(vitalGeo, hitMat);
      vitalHit.position.set(0, bodyY, -0.04 * s);
      vitalHit.userData = { animalId: id, zone: 'vital' as HitZone };
      vitalHit.layers.set(1);

      const headHit = new THREE.Mesh(headHitGeo, hitMat);
      headHit.position.set(0, 0, 0);
      headHit.userData = { animalId: id, zone: 'head' as HitZone };
      headHit.layers.set(1);
      headGroup.add(headHit);

      const bodyHit = new THREE.Mesh(bodyHitGeo, hitMat);
      bodyHit.position.set(0, bodyY, 0.04 * s);
      bodyHit.userData = { animalId: id, zone: 'body' as HitZone };
      bodyHit.layers.set(1);

      bodyPivot.add(vitalHit, bodyHit);
      hitboxMeshes.push(vitalHit, headHit, bodyHit);
    }

    const meta = SPECIES_INFO[species];
    const maxHp = SPECIES_ECONOMY[species].maxHp;
    const duckLabel =
      species === 'duck' && duckSpec
        ? `${duckSpec.label} ${sex === 'male' ? 'Drake' : 'Hen'}`
        : sex === 'male'
          ? meta.maleName
          : meta.femaleName;

    return {
      id,
      species,
      sex,
      biome,
      duckVariant: duckSpec?.variant,
      speciesName: duckLabel,
      group: root,
      bodyPivot,
      neckPivot,
      headGroup,
      tailPivot,
      legs,
      wings,
      hitboxMeshes,
      behavior: 'walking',
      health: maxHp,
      maxHealth: maxHp,
      weightKg: Number((meta.minW + Math.random() * (meta.maxW - meta.minW)).toFixed(1)),
      heading: Math.random() * Math.PI * 2,
      speed: 0,
      targetPos: new THREE.Vector3(),
      stateTimer: 4 + Math.random() * 6,
      alertLevel: 0,
      gaitPhase: Math.random() * Math.PI * 2,
      lastTrackPos: new THREE.Vector3(),
      bloodTimer: 0,
      downedTimer: 0,
      fieldDressed: false,
      harvested: false,
      isAquatic: isWaterfowl,
      isFlying: species === 'bird',
      flightAlt: species === 'bird' ? 5 + Math.random() * 6 : 0,
      attackCooldown: 0,
      jumpOffset: 0,
      jumpVelY: 0,
      nextLeapCooldown: 1 + Math.random() * 2,
      lungeTimer: 0,
      adrenalineTimer: 0,
      coverPos: new THREE.Vector3(),
      hasCoverTarget: false,
      coverHoldTimer: 0,
      coverCooldown: 0,
      callLuredTimer: 0,
      downedSideSign: Math.random() > 0.5 ? 1 : -1,
      downedGroundOffset: 0.14 * s,
    };
  }

  const camp = getCampCoords(reserveId);

  const pickBiomeSpawn = (preferredBiome: BiomeId): THREE.Vector3 => {
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 98 + Math.pow(Math.random(), 0.78) * (PLAYABLE_RADIUS - 115);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.hypot(x - camp.x, z - camp.z) < 96) continue;
      if (outpostPads.some((op) => Math.hypot(x - op.x, z - op.z) < 25)) continue;
      if (getBiomeAt(x, z, reserveId) !== preferredBiome && i < 45) continue;
      const y = groundHeightAt(x, z, reserveId);
      const maxAlt = preferredBiome === 'mountains' ? 56 : 24;
      if (y > CREEK_WATER_LEVEL + 0.45 && y < maxAlt) return new THREE.Vector3(x, y, z);
    }
    return new THREE.Vector3(
      preferredBiome === 'plains' ? 180 : preferredBiome === 'mountains' ? -60 : -180,
      4,
      preferredBiome === 'plains' ? 210 : preferredBiome === 'mountains' ? -240 : -75
    );
  };

  const pickCreekSpawn = (): THREE.Vector3 => {
    if (reserveId === 'glacier_basin') {
      // Sample organic Tundra Kettle Lakes OR Glacial River channel
      const lakeBoxes: Array<[number, number, number, number]> = [
        [225, 345, 165, 345], // Great Tundra Tarn adjacent to Base Camp East shore
        [315, 445, 35, 140],  // North-East Mirror Tarn
        [45, 160, 360, 455],  // South-West Marsh Tarn
      ];
      for (let i = 0; i < 32; i++) {
        if (i < 20) {
          const box = lakeBoxes[i % lakeBoxes.length];
          const x = box[0] + Math.random() * (box[1] - box[0]);
          const z = box[2] + Math.random() * (box[3] - box[2]);
          if (Math.hypot(x - camp.x, z - camp.z) > 45 && groundHeightAt(x, z, reserveId) < CREEK_WATER_LEVEL - 0.12) {
            return new THREE.Vector3(x, CREEK_WATER_LEVEL, z);
          }
        } else {
          const z = (Math.random() - 0.5) * (PLAYABLE_RADIUS * 1.45);
          const x = creekCenterXAt(z, reserveId) + (Math.random() - 0.5) * 14;
          if (Math.hypot(x - camp.x, z - camp.z) > 38) {
            return new THREE.Vector3(x, CREEK_WATER_LEVEL, z);
          }
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const z = (Math.random() - 0.5) * (PLAYABLE_RADIUS * 1.55);
      const x = creekCenterXAt(z, reserveId) + (Math.random() - 0.5) * 14;
      if (Math.hypot(x - camp.x, z - camp.z) > 36) {
        return new THREE.Vector3(x, CREEK_WATER_LEVEL, z);
      }
    }
    return new THREE.Vector3(creekCenterXAt(140, reserveId), CREEK_WATER_LEVEL, 140);
  };

  const animalPerfCache = new Map<
    string,
    { shadowMeshes: THREE.Mesh[]; wasShadow: boolean; isBig: boolean }
  >();

  const spawnOne = (species: SpeciesId, sex: AnimalSex, duckSpec?: (typeof DUCK_VARIANTS)[0]) => {
    const id = `animal_${nextId++}`;
    const pref = SPECIES_INFO[species].biomePref;
    const isWaterSpawn = species === 'duck' || species === 'king_eider' || species === 'snow_goose';
    const pos = isWaterSpawn ? pickCreekSpawn() : pickBiomeSpawn(pref);
    const actualBiome = getBiomeAt(pos.x, pos.z, reserveId);

    const inst = AVIAN_SPECIES.has(species)
      ? buildAvian(id, species as AvianSpeciesId, sex, actualBiome, duckSpec)
      : buildQuadruped(id, species as Exclude<SpeciesId, AvianSpeciesId>, sex, actualBiome);

    if (inst.isFlying) pos.y += inst.flightAlt;
    inst.group.position.copy(pos);
    inst.group.rotation.y = inst.heading;
    inst.lastTrackPos.copy(pos);
    inst.targetPos.copy(isWaterSpawn ? pickCreekSpawn() : pickBiomeSpawn(actualBiome));

    const shadowMeshes: THREE.Mesh[] = [];
    inst.group.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && m.castShadow) {
        shadowMeshes.push(m);
      }
    });
    animalPerfCache.set(inst.id, {
      shadowMeshes,
      wasShadow: true,
      isBig: SPECIES_ECONOMY[species].sizeClass === 'big',
    });

    group.add(inst.group);
    animals.push(inst);
    hitboxes.push(...inst.hitboxMeshes);
  };

  // =========================================================================
  // RESERVE-ISOLATED WILDLIFE POPULATIONS (ZERO OVERLAP BETWEEN RESERVES)
  // =========================================================================
  if (reserveId === 'glacier_basin') {
    const yukonQuota: Array<[SpeciesId, number]> = [
      // Black Spruce Taiga
      ['moose', 12],
      ['lynx', 10],
      ['ptarmigan', 14],
      ['spruce_grouse', 12],
      // Tundra Kettle Lakes & Wetlands
      ['muskox', 12],
      ['arctic_fox', 14],
      ['snow_goose', 14],
      ['king_eider', 14],
      // Glacier Peaks
      ['stone_sheep', 12],
      ['polar_bear', 10],
      ['wolverine', 10],
    ];
    yukonQuota.forEach(([sp, count]) => {
      for (let i = 0; i < count; i++) {
        spawnOne(sp, i % 2 === 0 ? 'male' : 'female');
      }
    });
  } else {
    const timberlineQuota: Array<[SpeciesId, number]> = [
      // Plains
      ['buffalo', 12],
      ['pronghorn', 14],
      ['deer', 14],
      ['coyote', 10],
      ['bird', 12],
      // Forest
      ['elk', 12],
      ['red_deer', 10],
      ['bear', 8],
      ['wolf', 10],
      ['hare', 12],
      ['turkey', 10],
      // Rocky Mountains
      ['dall_sheep', 10],
      ['bighorn_sheep', 10],
      ['mountain_goat', 8],
      ['caribou', 8],
      ['cougar', 6],
    ];

    timberlineQuota.forEach(([sp, count]) => {
      for (let i = 0; i < count; i++) {
        spawnOne(sp, i % 2 === 0 ? 'male' : 'female');
      }
    });

    // Waterfowl: 24 ducks across all 6 variants
    DUCK_VARIANTS.forEach((dv) => {
      for (let i = 0; i < 4; i++) {
        spawnOne('duck', i % 2 === 0 ? 'male' : 'female', dv);
      }
    });
  }

  scene.add(group);

  const hoofTrackPool: THREE.Mesh[] = [];
  const bloodTrackPool: THREE.Mesh[] = [];

  const recycleTrack = (tr: { mesh: THREE.Mesh; isBlood: boolean }) => {
    group.remove(tr.mesh);
    const pool = tr.isBlood ? bloodTrackPool : hoofTrackPool;
    if (pool.length < 96) pool.push(tr.mesh);
  };

  const dropTrack = (pos: THREE.Vector3, isBlood: boolean) => {
    if (tracks.length > 90) {
      const oldest = tracks.shift();
      if (oldest) recycleTrack(oldest);
    }
    const pool = isBlood ? bloodTrackPool : hoofTrackPool;
    const mesh = pool.pop() ?? new THREE.Mesh(trackGeo, isBlood ? bloodTrackMat : hoofTrackMat);
    mesh.position.set(pos.x, groundHeightAt(pos.x, pos.z, reserveId) + 0.03, pos.z);
    group.add(mesh);
    tracks.push({ mesh, position: mesh.position, isBlood, age: 0 });
  };

  const _toPlayer = new THREE.Vector3();
  const _dirToPlayer = new THREE.Vector3();
  const _toTarget = new THREE.Vector3();
  const _windVec = new THREE.Vector3();
  const _attractDir = new THREE.Vector3();
  const _attractLat = new THREE.Vector3();
  let frameTick = 0;

  const isSightBlockedByCover = (viewerPos: THREE.Vector3, tx: number, tz: number): boolean => {
    if (obstacleGrid.size === 0) return false;
    const dx = tx - viewerPos.x;
    const dz = tz - viewerPos.z;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 9) return false;
    queryObstaclesNear(tx, tz, 46, _losScratch);
    for (let i = 0; i < _losScratch.length; i++) {
      const obs = _losScratch[i];
      const t = THREE.MathUtils.clamp(
        ((obs.x - viewerPos.x) * dx + (obs.z - viewerPos.z) * dz) / lenSq,
        0,
        1
      );
      if (t <= 0.06 || t >= 0.99) continue;
      const cx = viewerPos.x + t * dx;
      const cz = viewerPos.z + t * dz;
      const dToRay = Math.hypot(cx - obs.x, cz - obs.z);
      if (dToRay < obs.radius * 0.96) return true;
    }
    return false;
  };

  const assignSmartCoverEscape = (a: AnimalInstance, threatPos: THREE.Vector3) => {
    const pos = a.group.position;
    let awayX = pos.x - threatPos.x;
    let awayZ = pos.z - threatPos.z;
    const threatDist = Math.hypot(awayX, awayZ);
    if (threatDist > 0.01) {
      awayX /= threatDist;
      awayZ /= threatDist;
    } else {
      const randA = Math.random() * Math.PI * 2;
      awayX = Math.cos(randA);
      awayZ = Math.sin(randA);
    }

    const jink = (Math.random() - 0.5) * 0.48;
    const cosJ = Math.cos(jink);
    const sinJ = Math.sin(jink);
    const rx = awayX * cosJ - awayZ * sinJ;
    const rz = awayX * sinJ + awayZ * cosJ;

    const fallbackX = THREE.MathUtils.clamp(pos.x + rx * 145, -PLAYABLE_RADIUS + 20, PLAYABLE_RADIUS - 20);
    const fallbackZ = THREE.MathUtils.clamp(pos.z + rz * 145, -PLAYABLE_RADIUS + 20, PLAYABLE_RADIUS - 20);

    if (a.isAquatic || a.isFlying || obstacleGrid.size === 0) {
      a.hasCoverTarget = false;
      a.targetPos.set(fallbackX, 0, fallbackZ);
      return;
    }

    queryObstaclesNear(pos.x, pos.z, 62, _coverScratch);
    let bestScore = -Infinity;
    let bestCx = fallbackX;
    let bestCz = fallbackZ;
    let bestUx = rx;
    let bestUz = rz;

    for (let i = 0; i < _coverScratch.length; i++) {
      const obs = _coverScratch[i];
      if (obs.radius < 0.52) continue;
      const dx = obs.x - pos.x;
      const dz = obs.z - pos.z;
      const dObs = Math.hypot(dx, dz);
      if (dObs < 3.5 || dObs > 60) continue;

      const dotAway = (dx * awayX + dz * awayZ) / dObs;
      if (dotAway < -0.06) continue;

      const tToObsX = obs.x - threatPos.x;
      const tToObsZ = obs.z - threatPos.z;
      const threatToObsDist = Math.hypot(tToObsX, tToObsZ);
      if (threatToObsDist < threatDist - 6.5) continue;

      const ux = tToObsX / Math.max(0.01, threatToObsDist);
      const uz = tToObsZ / Math.max(0.01, threatToObsDist);
      const behindDist = obs.radius + 1.85;
      const cx = obs.x + ux * behindDist;
      const cz = obs.z + uz * behindDist;

      if (Math.abs(cx) > PLAYABLE_RADIUS - 18 || Math.abs(cz) > PLAYABLE_RADIUS - 18) continue;
      if (Math.hypot(cx - camp.x, cz - camp.z) < 34) continue;
      if (outpostPads.some((op) => Math.hypot(cx - op.x, cz - op.z) < 20)) continue;

      const gy = groundHeightAt(cx, cz, reserveId);
      if (gy < CREEK_WATER_LEVEL - 0.14) continue;

      const alreadyTherePenalty = Math.hypot(pos.x - cx, pos.z - cz) < 5.5 ? -26 : 0;
      const rockBonus = obs.kind === 'rock' ? 12 : 0;
      const sizeScore = Math.min(obs.radius, 3.6) * 7.5;
      const distScore = 24 - Math.abs(dObs - 18) * 0.55;
      const alignScore = dotAway * 26 + (threatToObsDist - threatDist) * 0.3;
      const score = alignScore + distScore + sizeScore + rockBonus + alreadyTherePenalty + (Math.random() - 0.5) * 4;

      if (score > bestScore) {
        bestScore = score;
        bestCx = cx;
        bestCz = cz;
        bestUx = ux;
        bestUz = uz;
      }
    }

    if (bestScore > 8) {
      a.coverPos.set(bestCx, 0, bestCz);
      a.hasCoverTarget = true;
      a.targetPos.set(
        THREE.MathUtils.clamp(bestCx + bestUx * 115, -PLAYABLE_RADIUS + 20, PLAYABLE_RADIUS - 20),
        0,
        THREE.MathUtils.clamp(bestCz + bestUz * 115, -PLAYABLE_RADIUS + 20, PLAYABLE_RADIUS - 20)
      );
    } else {
      a.hasCoverTarget = false;
      a.targetPos.set(fallbackX, 0, fallbackZ);
    }
  };

  const triggerSpook = (a: AnimalInstance, threatPos: THREE.Vector3, keepWounded = false) => {
    a.alertLevel = 1;
    a.callLuredTimer = 0;
    if (!keepWounded || a.behavior !== 'wounded') {
      a.behavior = 'fleeing';
    }
    a.coverHoldTimer = 0;
    a.coverCooldown = 1.6;
    a.stateTimer = 11 + Math.random() * 4;
    if (AVIAN_SPECIES.has(a.species) && a.species !== 'turkey') {
      a.isFlying = true;
      a.flightAlt = 9 + Math.random() * 6;
    } else if (a.jumpOffset <= 0.02 && !a.isAquatic) {
      a.jumpVelY =
        a.species === 'deer' ||
        a.species === 'pronghorn' ||
        a.species === 'cougar' ||
        a.species === 'lynx' ||
        a.species === 'arctic_fox'
          ? 4.9
          : 3.4;
    }
    assignSmartCoverEscape(a, threatPos);
  };

  const createCarcassModel = (
    species: SpeciesId,
    sex: AnimalSex,
    duckVariant?: DuckVariant,
    antlerPoints?: number
  ): THREE.Group => {
    const holder = new THREE.Group();
    const duckSpec = duckVariant
      ? DUCK_VARIANTS.find((d) => d.variant === duckVariant) ?? DUCK_VARIANTS[0]
      : species === 'duck'
        ? DUCK_VARIANTS[0]
        : undefined;

    const inst = AVIAN_SPECIES.has(species)
      ? buildAvian(`carcass_${nextId++}`, species as AvianSpeciesId, sex, 'forest', duckSpec, true)
      : buildQuadruped(
          `carcass_${nextId++}`,
          species as Exclude<SpeciesId, AvianSpeciesId>,
          sex,
          'forest',
          true,
          antlerPoints
        );

    // Relax posture onto its side just like a field-downed game animal (not a tiny roll bundle!)
    inst.bodyPivot.rotation.z = Math.PI * 0.48;
    inst.neckPivot.rotation.x = 0.24;
    if (inst.legs.length === 4) {
      inst.legs[0].rotation.x = 0.28;
      inst.legs[1].rotation.x = -0.18;
      inst.legs[2].rotation.x = 0.34;
      inst.legs[3].rotation.x = -0.22;
    } else if (inst.legs.length === 2) {
      inst.legs[0].rotation.x = 0.42;
      inst.legs[1].rotation.x = -0.25;
    }
    if (inst.wings.length === 2) {
      inst.wings[0].rotation.z = 0.35;
      inst.wings[1].rotation.z = -0.35;
    }

    inst.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inst.group);
    const center = box.getCenter(new THREE.Vector3());
    inst.group.position.set(-center.x, -box.min.y, -center.z);
    holder.add(inst.group);
    return holder;
  };

  const createTaxidermyPoseModel: TaxidermyModelFactory = (
    species,
    sex,
    duckVariant,
    antlerPoints,
    targetDisposables = disposables
  ): THREE.Group => {
    const holder = new THREE.Group();
    const duckSpec = duckVariant
      ? DUCK_VARIANTS.find((d) => d.variant === duckVariant) ?? DUCK_VARIANTS[0]
      : species === 'duck'
        ? DUCK_VARIANTS[0]
        : undefined;

    const inst = AVIAN_SPECIES.has(species)
      ? buildAvian(`taxi_${nextId++}`, species as AvianSpeciesId, sex, 'forest', duckSpec, true, targetDisposables)
      : buildQuadruped(
          `taxi_${nextId++}`,
          species as Exclude<SpeciesId, AvianSpeciesId>,
          sex,
          'forest',
          true,
          antlerPoints,
          targetDisposables
        );

    // Proud, upright, immovable museum stance reusing the exact living 3D animal geometry & coat
    if (inst.legs.length === 4) {
      inst.neckPivot.rotation.x = -0.05;
      inst.headGroup.rotation.x = -0.04;
      inst.headGroup.rotation.y =
        species === 'deer' ||
        species === 'elk' ||
        species === 'red_deer' ||
        species === 'caribou' ||
        species === 'pronghorn' ||
        species === 'moose' ||
        species === 'stone_sheep'
          ? 0.16
          : 0.08;
      inst.legs[0].rotation.x = 0.08;
      inst.legs[1].rotation.x = -0.06;
      inst.legs[2].rotation.x = -0.07;
      inst.legs[3].rotation.x = 0.08;
    } else {
      inst.neckPivot.rotation.x = -0.04;
      inst.headGroup.rotation.y = 0.12;
      if (inst.legs.length === 2) {
        inst.legs[0].rotation.x = 0.05;
        inst.legs[1].rotation.x = -0.05;
      }
      if (inst.wings.length === 2) {
        const wingSpread = species === 'turkey' ? 0.16 : species === 'bird' ? 0.28 : 0.2;
        inst.wings[0].rotation.z = wingSpread;
        inst.wings[1].rotation.z = -wingSpread;
      }
    }

    // Living animals face -Z internally; orient +Z forward so mounts face straight out toward the viewer
    inst.group.rotation.y = Math.PI;
    inst.group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = !isSoftwareGl;
        child.receiveShadow = true;
      }
    });

    inst.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inst.group);
    const center = box.getCenter(new THREE.Vector3());
    inst.group.position.set(-center.x, -box.min.y, -center.z);
    holder.add(inst.group);
    return holder;
  };

  return {
    group,
    animals,
    hitboxes,
    tracks,
    createCarcassModel,
    createTaxidermyPoseModel,
    update: (dt, playerPos, playerNoise, playerStance, windDirRad, windSpeed, isScoped = false, perfOpts) => {
      frameTick++;
      let downwindAlert = false;
      let distantCallType: CallType | null = null;
      let playerDamage = 0;
      let attackerSpecies: string | null = null;
      const baseMaxDist = perfOpts?.maxRenderDist ?? 380;
      const maxRenderDist = isScoped ? Math.max(baseMaxDist + 160, 540) : baseMaxDist;
      const smallGameMaxDist = isScoped ? maxRenderDist : (perfOpts?.smallGameMaxDist ?? 190);
      const shadowDist = perfOpts?.shadowsEnabled === false ? -1 : (perfOpts?.shadowRadius ?? 50);
      const elapsedSec = frameTick * 0.016;

      _windVec.set(Math.sin(windDirRad), 0, -Math.cos(windDirRad)).normalize();

      for (let i = tracks.length - 1; i >= 0; i--) {
        tracks[i].age += dt;
        if (tracks[i].age > 75) {
          recycleTrack(tracks[i]);
          tracks.splice(i, 1);
        }
      }

      const playerInCampSafeZone =
        Math.hypot(playerPos.x - camp.x, playerPos.z - camp.z) < 30 ||
        outpostPads.some((op) => Math.hypot(playerPos.x - op.x, playerPos.z - op.z) < 22);

      for (let idx = 0; idx < animals.length; idx++) {
        const a = animals[idx];
        if (a.harvested) continue;
        if (a.attackCooldown > 0) a.attackCooldown -= dt;
        if (a.lungeTimer > 0) a.lungeTimer = Math.max(0, a.lungeTimer - dt);
        if (a.coverCooldown > 0) a.coverCooldown = Math.max(0, a.coverCooldown - dt);
        if (a.callLuredTimer > 0) a.callLuredTimer = Math.max(0, a.callLuredTimer - dt);

        const pos = a.group.position;
        _toPlayer.subVectors(playerPos, pos);
        const dist = _toPlayer.length();
        const perf = animalPerfCache.get(a.id);
        const visDist = perf && !perf.isBig ? smallGameMaxDist : maxRenderDist;
        const isVis = dist < visDist;
        a.group.visible = isVis;
        if (perf) {
          const wantShadow = isVis && dist < shadowDist;
          if (wantShadow !== perf.wasShadow) {
            perf.wasShadow = wantShadow;
            for (let si = 0; si < perf.shadowMeshes.length; si++) {
              perf.shadowMeshes[si].castShadow = wantShadow;
            }
          }
        }

        if (a.behavior === 'downed') {
          if (dist < maxRenderDist) {
            a.downedTimer += dt;
            a.bodyPivot.rotation.z = THREE.MathUtils.damp(
              a.bodyPivot.rotation.z,
              a.downedSideSign * Math.PI * 0.48,
              6,
              dt
            );
            a.bodyPivot.rotation.x = THREE.MathUtils.damp(a.bodyPivot.rotation.x, 0, 6, dt);
            a.neckPivot.rotation.x = THREE.MathUtils.damp(a.neckPivot.rotation.x, 0.28, 5, dt);
            a.headGroup.rotation.y = THREE.MathUtils.damp(a.headGroup.rotation.y, 0.14 * a.downedSideSign, 5, dt);
            if (a.legs.length === 4) {
              a.legs[0].rotation.x = THREE.MathUtils.damp(a.legs[0].rotation.x, 0.26, 5, dt);
              a.legs[1].rotation.x = THREE.MathUtils.damp(a.legs[1].rotation.x, -0.2, 5, dt);
              a.legs[2].rotation.x = THREE.MathUtils.damp(a.legs[2].rotation.x, 0.3, 5, dt);
              a.legs[3].rotation.x = THREE.MathUtils.damp(a.legs[3].rotation.x, -0.18, 5, dt);
            }
            const gy = groundHeightAt(pos.x, pos.z, reserveId);
            pos.y = Math.max(CREEK_WATER_LEVEL - 0.1, gy) + a.downedGroundOffset;
          }
          continue;
        }

        // Far animals beyond 170m update AI/gait every 4th frame with 4x dt to keep 4x population silky smooth
        const isFar = dist > 170;
        if (isFar && (idx + frameTick) % 4 !== 0) {
          continue;
        }
        const stepDt = isFar ? Math.min(0.2, dt * 4) : dt;

        if (dist > 0.001) {
          _dirToPlayer.copy(_toPlayer).divideScalar(dist);
        } else {
          _dirToPlayer.set(0, 0, 1);
        }
        const meta = SPECIES_INFO[a.species];

        const isBigGame = SPECIES_ECONOMY[a.species].sizeClass === 'big';

        const pToAx = (pos.x - playerPos.x) / Math.max(0.01, dist);
        const pToAz = (pos.z - playerPos.z) / Math.max(0.01, dist);
        const downwindDot = pToAx * _windVec.x + pToAz * _windVec.z;
        const scentRange = 34 + windSpeed * 8.5;
        const smelled = downwindDot > 0.56 && dist < scentRange;
        if (smelled) downwindAlert = true;

        const hearRange = 14 + playerNoise * 56 + (playerStance === 'standing' ? 14 : 0);
        const heard = dist < hearRange && (playerNoise > 0.14 || (playerStance === 'standing' && dist < 34));

        const forwardX = -Math.sin(a.heading);
        const forwardZ = -Math.cos(a.heading);
        const facingPlayer = -(pToAx * forwardX + pToAz * forwardZ);
        const sightRange = playerStance === 'prone' ? 22 : playerStance === 'crouch' ? 42 : 76;
        const standingNear = playerStance === 'standing' && dist < (isBigGame ? 46 : 26);
        const seen = (facingPlayer > 0.22 && dist < sightRange) || standingNear;

        if (a.behavior === 'wounded') {
          a.adrenalineTimer = Math.max(0, a.adrenalineTimer - stepDt);
          a.health -= stepDt * (isBigGame ? 3.2 : 6.5);
          a.bloodTimer += stepDt;
          if (a.bloodTimer > 1.2 && !a.isAquatic && dist < 240) {
            a.bloodTimer = 0;
            dropTrack(pos, true);
          }
          if (a.health <= 0) {
            a.behavior = 'downed';
            a.speed = 0;
            a.isFlying = false;
            a.jumpOffset = 0;
            a.jumpVelY = 0;
            continue;
          }
        }

        // ALL PREDATORS FIGHT BACK IF THEY SEE THE PLAYER (unless inside Base Camp fire sanctuary)
        if (meta.predator && !playerInCampSafeZone) {
          if (seen || (dist < 32 && (heard || smelled)) || (a.behavior === 'wounded' && dist < 65)) {
            a.behavior = 'chasing';
            a.alertLevel = 1;
            a.stateTimer = 9;
          }
          if (a.behavior === 'chasing') {
            a.targetPos.copy(playerPos);
            if (dist < 4.2 && a.attackCooldown <= 0) {
              playerDamage +=
                a.species === 'polar_bear'
                  ? 11
                  : a.species === 'bear'
                    ? 9
                    : a.species === 'cougar'
                      ? 8
                      : a.species === 'wolf' || a.species === 'wolverine' || a.species === 'lynx'
                        ? 6
                        : 4;
              attackerSpecies = a.speciesName;
              a.attackCooldown = 1.9;
              // Fierce pounce / lunge animation on bite!
              a.lungeTimer = 0.34;
              if (a.jumpOffset <= 0.02) {
                a.jumpVelY = a.species === 'cougar' || a.species === 'lynx' ? 4.4 : 2.9;
              }
            }
            if (dist > 95) {
              a.behavior = 'walking';
              a.alertLevel = 0.2;
            }
          }
        } else if (meta.predator && playerInCampSafeZone && a.behavior === 'chasing') {
          triggerSpook(a, playerPos);
          a.stateTimer = 7;
        }

        if (a.behavior !== 'chasing') {
          if (smelled || heard || seen) {
            const alertGain =
              standingNear
                ? 3.4
                : smelled
                  ? 2.4
                  : heard
                    ? 1.85
                    : playerStance === 'standing'
                      ? 1.25
                      : 0.55;
            a.alertLevel = Math.min(1, a.alertLevel + stepDt * alertGain);
            if (standingNear || (smelled && dist < scentRange * 0.8)) {
              a.alertLevel = Math.max(a.alertLevel, 0.72);
            }
            if (a.alertLevel >= 0.65 && a.behavior !== 'fleeing' && a.behavior !== 'wounded') {
              triggerSpook(a, playerPos);
            } else if (a.alertLevel > 0.3 && (a.behavior === 'grazing' || a.behavior === 'walking')) {
              a.behavior = 'alert';
              a.stateTimer = 2.6;
              a.heading = Math.atan2(-_dirToPlayer.x, -_dirToPlayer.z);
            }
          } else {
            a.alertLevel = Math.max(0, a.alertLevel - stepDt * 0.2);
          }
        }

        a.stateTimer -= stepDt;

        const curGroundY = groundHeightAt(pos.x, pos.z, reserveId);
        const inDeepWater = !a.isAquatic && !a.isFlying && curGroundY < CREEK_WATER_LEVEL - 0.52;
        const inShallowWater = !a.isAquatic && !a.isFlying && curGroundY < CREEK_WATER_LEVEL - 0.16;
        const chaseWaterMult = inDeepWater ? 0.34 : inShallowWater ? 0.56 : 1.0;
        const landWaterMult = inDeepWater ? 0.42 : inShallowWater ? 0.68 : 1.0;

        if (a.behavior === 'grazing') {
          a.speed = THREE.MathUtils.damp(a.speed, 0, 5, stepDt);
          const chew = Math.sin(elapsedSec * 4.5 + a.id.length) * 0.06;
          a.neckPivot.rotation.x = THREE.MathUtils.damp(a.neckPivot.rotation.x, 0.68 + chew, 4, stepDt);
          a.headGroup.rotation.x = THREE.MathUtils.damp(a.headGroup.rotation.x, chew * 1.4, 7, stepDt);
          a.headGroup.rotation.y = THREE.MathUtils.damp(a.headGroup.rotation.y, Math.sin(elapsedSec * 0.8 + idx) * 0.14, 3, stepDt);
          if (a.stateTimer <= 0) {
            a.behavior = 'walking';
            a.stateTimer = 8 + Math.random() * 9;
            a.targetPos.copy(a.isAquatic ? pickCreekSpawn() : pickBiomeSpawn(a.biome));
          }
        } else if (a.behavior === 'alert') {
          a.speed = THREE.MathUtils.damp(a.speed, 0, 7, stepDt);
          const scan = Math.sin(elapsedSec * 2.1 + idx) * 0.34;
          a.neckPivot.rotation.x = THREE.MathUtils.damp(a.neckPivot.rotation.x, -0.18, 8, stepDt);
          a.headGroup.rotation.y = THREE.MathUtils.damp(a.headGroup.rotation.y, scan, 6, stepDt);
          a.headGroup.rotation.x = THREE.MathUtils.damp(a.headGroup.rotation.x, 0, 6, stepDt);
          if (a.stateTimer <= 0) {
            a.behavior = 'walking';
            a.stateTimer = 8 + Math.random() * 6;
          }
        } else if (a.behavior === 'chasing') {
          a.speed = THREE.MathUtils.damp(a.speed, meta.fleeSpeed * 1.32 * chaseWaterMult, 7, stepDt);
          const snap = a.lungeTimer > 0 ? Math.sin((a.lungeTimer / 0.34) * Math.PI) * 0.45 : 0;
          a.neckPivot.rotation.x = THREE.MathUtils.damp(a.neckPivot.rotation.x, -0.12 + snap, 9, stepDt);
          a.headGroup.rotation.y = THREE.MathUtils.damp(a.headGroup.rotation.y, 0, 8, stepDt);
          a.headGroup.rotation.x = THREE.MathUtils.damp(a.headGroup.rotation.x, -snap * 0.6, 9, stepDt);
        } else if (a.behavior === 'walking') {
          const isLured = a.callLuredTimer > 0;
          const luredGroundSpeed = Math.min(meta.fleeSpeed * 0.54, meta.walkSpeed * 2.15);
          const walkBase = a.isFlying
            ? Math.max(isLured ? 10.2 : 8.5, meta.fleeSpeed * (isLured ? 1.08 : 0.95))
            : (isLured ? luredGroundSpeed : meta.walkSpeed) * landWaterMult;
          a.speed = THREE.MathUtils.damp(a.speed, walkBase, isLured ? 5.5 : 4, stepDt);
          const walkNod = Math.sin(a.gaitPhase * 2) * 0.065;
          a.neckPivot.rotation.x = THREE.MathUtils.damp(
            a.neckPivot.rotation.x,
            (isLured ? -0.04 : 0.05) + walkNod,
            5,
            stepDt
          );
          a.headGroup.rotation.y = THREE.MathUtils.damp(
            a.headGroup.rotation.y,
            Math.sin(elapsedSec * 1.1 + idx) * (isLured ? 0.08 : 0.16),
            4,
            stepDt
          );
          a.headGroup.rotation.x = THREE.MathUtils.damp(a.headGroup.rotation.x, -walkNod * 0.5, 5, stepDt);
          if (a.stateTimer <= 0 || Math.hypot(pos.x - a.targetPos.x, pos.z - a.targetPos.z) < 4) {
            a.callLuredTimer = 0;
            if (a.isFlying) {
              a.targetPos.copy(pickBiomeSpawn(a.biome));
              a.stateTimer = 9;
            } else {
              a.behavior = 'grazing';
              a.stateTimer = 5 + Math.random() * 7;
              if (Math.random() < 0.22 && dist < 130) distantCallType = a.species;
            }
          }
        } else if (a.behavior === 'fleeing' || a.behavior === 'wounded') {
          if (a.coverHoldTimer > 0) {
            a.coverHoldTimer -= stepDt;
            a.speed = THREE.MathUtils.damp(a.speed, 0, 10, stepDt);
            a.neckPivot.rotation.x = THREE.MathUtils.damp(a.neckPivot.rotation.x, -0.06, 7, stepDt);
            a.headGroup.rotation.y = THREE.MathUtils.damp(
              a.headGroup.rotation.y,
              Math.sin(elapsedSec * 2.6 + idx) * 0.38,
              6,
              stepDt
            );
            // Re-bolt immediately if flanked out of cover, player closes in, wounded, or peek ends
            if (
              a.coverHoldTimer <= 0 ||
              a.behavior === 'wounded' ||
              dist < 38 ||
              !isSightBlockedByCover(playerPos, pos.x, pos.z)
            ) {
              a.coverHoldTimer = 0;
              a.coverCooldown = 1.7;
              assignSmartCoverEscape(a, playerPos);
            }
          } else {
            if (a.hasCoverTarget && Math.hypot(pos.x - a.coverPos.x, pos.z - a.coverPos.z) < 2.5) {
              a.hasCoverTarget = false;
              a.coverCooldown = 1.8;
              if (
                a.behavior === 'fleeing' &&
                dist > 44 &&
                Math.random() < 0.5 &&
                isSightBlockedByCover(playerPos, pos.x, pos.z)
              ) {
                a.coverHoldTimer = 0.75 + Math.random() * 1.05;
              } else {
                assignSmartCoverEscape(a, playerPos);
              }
            } else if (!a.hasCoverTarget && a.coverCooldown <= 0) {
              a.coverCooldown = 2.4;
              assignSmartCoverEscape(a, playerPos);
            }

            const woundedMult = a.adrenalineTimer > 0 ? 1.0 : 0.72;
            const mult = (a.behavior === 'wounded' ? woundedMult : 1.0) * (a.isFlying ? 1.0 : landWaterMult);
            a.speed = THREE.MathUtils.damp(a.speed, meta.fleeSpeed * mult, 6, stepDt);
            a.neckPivot.rotation.x = THREE.MathUtils.damp(a.neckPivot.rotation.x, -0.12 + Math.cos(a.gaitPhase) * 0.08, 7, stepDt);
            a.headGroup.rotation.y = THREE.MathUtils.damp(a.headGroup.rotation.y, 0, 7, stepDt);
          }

          if (a.stateTimer <= 0 || (!a.hasCoverTarget && Math.hypot(pos.x - a.targetPos.x, pos.z - a.targetPos.z) < 6)) {
            if (a.behavior === 'fleeing') {
              a.behavior = 'walking';
              a.hasCoverTarget = false;
              a.coverHoldTimer = 0;
              a.stateTimer = 7;
              if (a.isAquatic) a.isFlying = false;
              a.targetPos.copy(a.isAquatic ? pickCreekSpawn() : pickBiomeSpawn(a.biome));
            } else {
              assignSmartCoverEscape(a, playerPos);
              a.stateTimer = 8;
            }
          }
        }

        let headingDelta = 0;
        if (a.speed > 0.1) {
          const activeGoal =
            a.hasCoverTarget && (a.behavior === 'fleeing' || a.behavior === 'wounded') ? a.coverPos : a.targetPos;
          _toTarget.subVectors(activeGoal, pos);
          _toTarget.y = 0;

          // Smoothly steer around nearby boulders and tree trunks
          let steerX = _toTarget.x;
          let steerZ = _toTarget.z;
          const steerLen = Math.hypot(steerX, steerZ);
          if (steerLen > 0.25 && !a.isFlying && !a.isAquatic && dist < 210 && obstacleGrid.size > 0) {
            steerX /= steerLen;
            steerZ /= steerLen;
            queryObstaclesNear(pos.x + steerX * 3.5, pos.z + steerZ * 3.5, 7.5, _moveObsScratch);
            for (let oi = 0; oi < _moveObsScratch.length; oi++) {
              const obs = _moveObsScratch[oi];
              const ox = obs.x - pos.x;
              const oz = obs.z - pos.z;
              const od = Math.hypot(ox, oz);
              const safeR = obs.radius + 1.05;
              if (od > 0.05 && od < safeR + 4.2) {
                const fwd = (ox * steerX + oz * steerZ) / od;
                if (fwd > 0.15) {
                  const sideCross = steerX * oz - steerZ * ox;
                  const sideSign = sideCross >= 0 ? -1 : 1;
                  const strength = (1 - (od - safeR) / 4.2) * 1.45;
                  steerX += -steerZ * sideSign * strength;
                  steerZ += steerX * sideSign * strength;
                }
              }
            }
          }

          if (steerX * steerX + steerZ * steerZ > 0.04) {
            const desiredHeading = Math.atan2(-steerX, -steerZ);
            let diff = desiredHeading - a.heading;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const turnStep = diff * Math.min(1, stepDt * (a.behavior === 'chasing' ? 6.5 : a.hasCoverTarget ? 4.8 : 3.6));
            headingDelta = turnStep / Math.max(0.001, stepDt);
            a.heading += turnStep;
          }
          let nx = THREE.MathUtils.clamp(pos.x - Math.sin(a.heading) * a.speed * stepDt, -PLAYABLE_RADIUS + 10, PLAYABLE_RADIUS - 10);
          let nz = THREE.MathUtils.clamp(pos.z - Math.cos(a.heading) * a.speed * stepDt, -PLAYABLE_RADIUS + 10, PLAYABLE_RADIUS - 10);

          // Physical collision resolution against trees & boulders so animals stay behind cover cleanly
          if (!a.isFlying && !a.isAquatic && dist < 210 && obstacleGrid.size > 0) {
            queryObstaclesNear(nx, nz, 5.5, _moveObsScratch);
            for (let oi = 0; oi < _moveObsScratch.length; oi++) {
              const obs = _moveObsScratch[oi];
              const dx = nx - obs.x;
              const dz = nz - obs.z;
              const d = Math.hypot(dx, dz);
              const minR = obs.radius + 0.65;
              if (d < minR) {
                if (d > 0.001) {
                  nx = obs.x + (dx / d) * minR;
                  nz = obs.z + (dz / d) * minR;
                } else {
                  nx = obs.x + minR;
                }
              }
            }
          }

          const nearOutpost = outpostPads.some((op) => Math.hypot(nx - op.x, nz - op.z) < 19);
          if (Math.hypot(nx - camp.x, nz - camp.z) > 32 && !nearOutpost) {
            pos.x = nx;
            pos.z = nz;
          }

          if (!a.isAquatic && !a.isFlying && dist < 180 && pos.distanceTo(a.lastTrackPos) > 5.0) {
            a.lastTrackPos.copy(pos);
            dropTrack(pos, false);
          }
        }

        // Dynamic Parabolic Bounding Leaps while Fleeing or Chasing (land only, not while wading/swimming)
        const gy = groundHeightAt(pos.x, pos.z, reserveId);
        const isSwimmingHere = !a.isAquatic && !a.isFlying && gy < CREEK_WATER_LEVEL - 0.22;
        if (
          !a.isFlying &&
          !a.isAquatic &&
          !isSwimmingHere &&
          (a.behavior === 'fleeing' || a.behavior === 'chasing')
        ) {
          a.nextLeapCooldown -= stepDt;
          if (a.nextLeapCooldown <= 0 && a.jumpOffset <= 0.01 && a.speed > 5.0) {
            const highLeaper =
              a.species === 'deer' ||
              a.species === 'pronghorn' ||
              a.species === 'cougar' ||
              a.species === 'lynx' ||
              a.species === 'bighorn_sheep' ||
              a.species === 'dall_sheep' ||
              a.species === 'stone_sheep' ||
              a.species === 'mountain_goat';
            a.jumpVelY = highLeaper ? 4.3 + Math.random() * 1.1 : 2.9 + Math.random() * 0.8;
            a.nextLeapCooldown = 1.1 + Math.random() * 1.8;
          }
        }

        if (a.jumpVelY !== 0 || a.jumpOffset > 0) {
          a.jumpOffset += a.jumpVelY * stepDt;
          a.jumpVelY -= 14.5 * stepDt;
          if (a.jumpOffset <= 0) {
            a.jumpOffset = 0;
            a.jumpVelY = 0;
          }
        }

        if (a.isFlying) {
          pos.y = THREE.MathUtils.damp(pos.y, Math.max(gy, CREEK_WATER_LEVEL) + a.flightAlt, 3, stepDt);
        } else if (a.isAquatic) {
          pos.y = Math.max(gy, CREEK_WATER_LEVEL - 0.08) + Math.sin(elapsedSec * 2.5 + idx) * 0.025;
        } else if (isSwimmingHere) {
          // Buoyant wading/swimming depth so predators tread water visibly while slowed down
          const approxScale = Math.max(0.45, a.downedGroundOffset / 0.14);
          const swimFloatY = CREEK_WATER_LEVEL - 0.42 * approxScale + Math.sin(elapsedSec * 3.1 + idx) * 0.03;
          pos.y = Math.max(gy, swimFloatY) + a.jumpOffset;
        } else {
          pos.y = gy + a.jumpOffset;
        }
        a.group.rotation.y = a.heading;

        if (dist < maxRenderDist) {
          // Subtle idle breathing & tail flick
          if (a.speed <= 0.25 && !a.isFlying) {
            const breathe = Math.sin(elapsedSec * 2.2 + idx * 0.7);
            a.bodyPivot.scale.y = 1 + breathe * 0.014;
            a.tailPivot.rotation.y = Math.sin(elapsedSec * 6.5 + idx) * (breathe > 0.7 ? 0.22 : 0.04);
          } else {
            a.bodyPivot.scale.y = THREE.MathUtils.damp(a.bodyPivot.scale.y, 1, 8, stepDt);
          }

          if (a.isFlying && a.wings.length === 2) {
            a.gaitPhase += stepDt * 13.5;
            const flap = Math.sin(a.gaitPhase) * 0.78;
            a.wings[0].rotation.z = flap;
            a.wings[1].rotation.z = -flap;
            a.bodyPivot.rotation.z = THREE.MathUtils.damp(
              a.bodyPivot.rotation.z,
              THREE.MathUtils.clamp(-headingDelta * 0.35, -0.55, 0.55),
              7,
              stepDt
            );
            a.bodyPivot.rotation.x = THREE.MathUtils.damp(a.bodyPivot.rotation.x, 0.08, 6, stepDt);
          } else if (a.wings.length === 2) {
            a.wings[0].rotation.z = THREE.MathUtils.damp(a.wings[0].rotation.z, 0.28, 6, stepDt);
            a.wings[1].rotation.z = THREE.MathUtils.damp(a.wings[1].rotation.z, -0.28, 6, stepDt);
            a.bodyPivot.rotation.z = THREE.MathUtils.damp(a.bodyPivot.rotation.z, 0, 8, stepDt);
          }

          if (!a.isFlying && a.speed > 0.2) {
            const isGalloping = !isSwimmingHere && (a.behavior === 'fleeing' || a.behavior === 'chasing' || a.speed > 4.5);
            const swimCadence = isSwimmingHere ? 0.75 : 1.0;
            a.gaitPhase += stepDt * a.speed * swimCadence * (a.species === 'hare' ? 3.5 : isGalloping ? 1.85 : 2.35);
            const swing = Math.min(isGalloping ? 0.88 : 0.52, a.speed * (isGalloping ? 0.11 : 0.16));

            if (a.legs.length === 4) {
              if (a.jumpOffset > 0.08) {
                // Mid-air leaping stretch! Front legs tucked/forward, hind legs extended backward
                const airT = THREE.MathUtils.clamp(a.jumpVelY * 0.14, -0.45, 0.55);
                a.legs[0].rotation.x = THREE.MathUtils.damp(a.legs[0].rotation.x, 0.72 + airT * 0.3, 14, stepDt);
                a.legs[1].rotation.x = THREE.MathUtils.damp(a.legs[1].rotation.x, 0.64 + airT * 0.3, 14, stepDt);
                a.legs[2].rotation.x = THREE.MathUtils.damp(a.legs[2].rotation.x, -0.78 + airT * 0.25, 14, stepDt);
                a.legs[3].rotation.x = THREE.MathUtils.damp(a.legs[3].rotation.x, -0.7 + airT * 0.25, 14, stepDt);
                a.bodyPivot.rotation.x = THREE.MathUtils.damp(a.bodyPivot.rotation.x, airT * 0.42, 12, stepDt);
                a.tailPivot.rotation.x = THREE.MathUtils.damp(a.tailPivot.rotation.x, 0.25, 10, stepDt);
              } else if (a.species === 'hare' || isGalloping) {
                // True 2-beat bounding gallop (front pair vs rear pair + spinal pitch!)
                const frontSwing = Math.sin(a.gaitPhase) * swing;
                const frontOffset = Math.sin(a.gaitPhase - 0.35) * swing;
                const rearSwing = -Math.sin(a.gaitPhase + 0.45) * swing * 1.08;
                const rearOffset = -Math.sin(a.gaitPhase + 0.1) * swing * 1.08;
                a.legs[0].rotation.x = frontSwing;
                a.legs[1].rotation.x = frontOffset;
                a.legs[2].rotation.x = rearSwing;
                a.legs[3].rotation.x = rearOffset;
                a.bodyPivot.rotation.x = Math.cos(a.gaitPhase) * 0.12;
                a.tailPivot.rotation.x = 0.18 + Math.sin(a.gaitPhase) * 0.15;
                if (a.species === 'hare') {
                  pos.y += Math.max(0, Math.sin(a.gaitPhase)) * 0.22;
                }
              } else {
                // Smooth 4-beat diagonal quadruped walk: FL (0) -> RR (0.5π) -> FR (π) -> RL (1.5π)
                a.legs[0].rotation.x = Math.sin(a.gaitPhase) * swing;
                a.legs[1].rotation.x = Math.sin(a.gaitPhase + Math.PI) * swing;
                a.legs[2].rotation.x = Math.sin(a.gaitPhase + Math.PI * 1.5) * swing;
                a.legs[3].rotation.x = Math.sin(a.gaitPhase + Math.PI * 0.5) * swing;
                a.bodyPivot.rotation.x = THREE.MathUtils.damp(a.bodyPivot.rotation.x, 0, 8, stepDt);
                a.bodyPivot.rotation.z = THREE.MathUtils.damp(a.bodyPivot.rotation.z, Math.sin(a.gaitPhase) * 0.025, 6, stepDt);
                a.tailPivot.rotation.y = Math.sin(a.gaitPhase) * 0.1;
              }
            } else if (a.legs.length === 2) {
              a.legs[0].rotation.x = Math.sin(a.gaitPhase) * swing;
              a.legs[1].rotation.x = Math.sin(a.gaitPhase + Math.PI) * swing;
              a.bodyPivot.rotation.z = Math.sin(a.gaitPhase) * 0.055;
            }
          } else if (!a.isFlying) {
            a.bodyPivot.rotation.x = THREE.MathUtils.damp(a.bodyPivot.rotation.x, 0, 8, stepDt);
            a.bodyPivot.rotation.z = THREE.MathUtils.damp(a.bodyPivot.rotation.z, 0, 8, stepDt);
            a.tailPivot.rotation.x = THREE.MathUtils.damp(a.tailPivot.rotation.x, 0, 8, stepDt);
            a.legs.forEach((leg) => {
              leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, 0, 8, stepDt);
            });
          }
        }
      }

      return { downwindAlert, distantCallType, playerDamage, attackerSpecies };
    },
    attractWithCall: (playerPos, callType) => {
      let attracted = 0;
      for (const a of animals) {
        if (
          a.harvested ||
          a.behavior === 'downed' ||
          a.behavior === 'fleeing' ||
          a.behavior === 'wounded' ||
          a.behavior === 'chasing'
        )
          continue;
        const d = a.group.position.distanceTo(playerPos);
        const exactMatch = a.species === callType;
        if ((exactMatch && d < 420) || d < 85) {
          a.behavior = 'walking';
          a.alertLevel = 0;
          _attractDir.subVectors(playerPos, a.group.position);
          _attractDir.y = 0;
          if (_attractDir.lengthSq() > 0.001) _attractDir.normalize();
          else _attractDir.set(0, 0, 1);

          if (exactMatch) {
            const stopDist = 14 + Math.random() * 10;
            const approachDist = Math.max(4, d - stopDist);
            const sideX = -_attractDir.z;
            const sideZ = _attractDir.x;
            const lateral = (Math.random() - 0.5) * 9;
            _attractLat.set(sideX * lateral, 0, sideZ * lateral);
            a.targetPos
              .copy(a.group.position)
              .addScaledVector(_attractDir, approachDist)
              .add(_attractLat);
            a.callLuredTimer = 28;
            a.stateTimer = 28;
          } else {
            const approachDist = Math.max(6, d - (16 + Math.random() * 8));
            a.targetPos.copy(a.group.position).addScaledVector(_attractDir, approachDist);
            a.callLuredTimer = 0;
            a.stateTimer = 14;
          }

          if (a.isFlying && d < 220) {
            a.flightAlt = 3.5;
          }
          attracted++;
        }
      }
      return attracted;
    },
    spookAnimal: (animal, threatPos) => {
      triggerSpook(animal, threatPos, animal.behavior === 'wounded');
    },
    applyHit: (animalId, zone, damage, shooterPos) => {
      const a = animals.find((item) => item.id === animalId);
      if (!a || a.behavior === 'downed') return { killed: false, wounded: false };
      a.health -= damage;
      if (a.health <= 0) {
        a.health = 0;
        a.behavior = 'downed';
        a.speed = 0;
        a.isFlying = false;
        return { killed: true, wounded: false };
      }
      const isBig = SPECIES_ECONOMY[a.species].sizeClass === 'big';
      if (!isBig && zone === 'vital' && a.health < a.maxHealth * 0.22) {
        a.health = 0;
        a.behavior = 'downed';
        a.speed = 0;
        a.isFlying = false;
        return { killed: true, wounded: false };
      }
      // If predator was shot and survived, it aggressively charges!
      if (SPECIES_INFO[a.species].predator) {
        a.behavior = 'chasing';
        a.hasCoverTarget = false;
        a.coverHoldTimer = 0;
        a.stateTimer = 11;
      } else {
        // Non-predator prey bursts into a full adrenaline sprint behind rocks/trees!
        a.behavior = 'wounded';
        a.adrenalineTimer = 5.5;
        triggerSpook(a, shooterPos ?? a.group.position, true);
        a.stateTimer = 13;
      }
      return { killed: false, wounded: true };
    },
    staggerAnimal: (animalId, awayDirX, awayDirZ, pushDist = 0.75) => {
      const a = animals.find((item) => item.id === animalId);
      if (!a || a.harvested || a.behavior === 'downed') return;
      a.attackCooldown = Math.max(a.attackCooldown, 1.15);
      a.speed *= 0.25;
      const len = Math.hypot(awayDirX, awayDirZ) || 1;
      const nx = THREE.MathUtils.clamp(
        a.group.position.x + (awayDirX / len) * pushDist,
        -PLAYABLE_RADIUS + 10,
        PLAYABLE_RADIUS - 10
      );
      const nz = THREE.MathUtils.clamp(
        a.group.position.z + (awayDirZ / len) * pushDist,
        -PLAYABLE_RADIUS + 10,
        PLAYABLE_RADIUS - 10
      );
      const nearOutpost = outpostPads.some((op) => Math.hypot(nx - op.x, nz - op.z) < 19);
      if (Math.hypot(nx - camp.x, nz - camp.z) > 32 && !nearOutpost) {
        a.group.position.x = nx;
        a.group.position.z = nz;
      }
    },
    fieldDressAnimal: (animalId) => {
      const a = animals.find((item) => item.id === animalId && item.behavior === 'downed' && !item.harvested);
      if (!a) return null;
      a.fieldDressed = true;
      return a;
    },
    harvestAnimal: (animalId) => {
      const a = animals.find((item) => item.id === animalId && item.behavior === 'downed' && !item.harvested);
      if (!a) return null;
      a.harvested = true;
      a.group.visible = false;
      return a;
    },
    respawnIfNeeded: () => {
      const active = animals.filter((a) => !a.harvested && a.behavior !== 'downed').length;
      const targetPop = reserveId === 'glacier_basin' ? 124 : 145;
      if (active < targetPop) {
        const pool: SpeciesId[] =
          reserveId === 'glacier_basin'
            ? [
                'moose',
                'muskox',
                'polar_bear',
                'stone_sheep',
                'wolverine',
                'lynx',
                'arctic_fox',
                'ptarmigan',
                'spruce_grouse',
                'king_eider',
                'snow_goose',
              ]
            : [
                'buffalo',
                'pronghorn',
                'deer',
                'coyote',
                'elk',
                'red_deer',
                'wolf',
                'bear',
                'hare',
                'turkey',
                'bird',
                'duck',
                'dall_sheep',
                'bighorn_sheep',
                'mountain_goat',
                'caribou',
                'cougar',
              ];
        const sp = pool[Math.floor(Math.random() * pool.length)];
        const sx: AnimalSex = Math.random() > 0.5 ? 'male' : 'female';
        const dv = sp === 'duck' ? DUCK_VARIANTS[Math.floor(Math.random() * DUCK_VARIANTS.length)] : undefined;
        spawnOne(sp, sx, dv);
      }
    },
    dispose: () => {
      scene.remove(group);
      disposables.forEach((d) => d.dispose());
    },
  };
}
