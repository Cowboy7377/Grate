import * as THREE from 'three';
import {
  AnimalSex,
  CarriedCarcass,
  DuckVariant,
  ReserveId,
  SpeciesId,
  VehicleSpec,
  VehicleSpecId,
} from '../types/game';
import { MaterialLibrary } from './materials';
import { MOTOR_BOAT_RENTAL_PRICE, VEHICLE_CATALOG } from './shopCatalog';
import { makeBeveledSlab } from './shopArchitecture';
import {
  AmphibiousRigParts,
  applyAmphibiousMorphPose,
  buildAmphibiousVehicleModel,
} from './amphibiousVehicle';
import {
  CREEK_WATER_LEVEL,
  getCampCoords,
  getPlayableRadius,
  walkableHeightAt,
  walkableNormalAt,
} from './terrain';

export type CarcassModelFactory = (
  species: SpeciesId,
  sex: AnimalSex,
  duckVariant?: DuckVariant,
  antlerPoints?: number
) => THREE.Group;

export interface VehicleInstance {
  id: string;
  specId: VehicleSpecId;
  spec: VehicleSpec;
  group: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  animParts: THREE.Object3D[]; // oars or jet props
  canoeRackGroup: THREE.Group | null;
  cargoVisualGroup: THREE.Group;
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
  steerAngle: number;
  cargo: CarriedCarcass[];
  hasCanoeOnBack: boolean;
  isMotorRental: boolean;
  motorRented: boolean;
  motorHadCargo: boolean;
  dockHome: { x: number; z: number; heading: number } | null;
  lastCargoSig: string;
  amphibiousMode?: 'land' | 'water';
  transformProgress?: number; // 0 = Land, 1 = Boat
  amphibiousParts?: AmphibiousRigParts | null;
}

export interface DroppedWorldItem {
  id: string;
  kind: 'carcass' | 'canoe';
  x: number;
  y: number;
  z: number;
  carcass?: CarriedCarcass;
  mesh: THREE.Group;
}

export interface VehicleSystem {
  group: THREE.Group;
  vehicles: VehicleInstance[];
  droppedItems: DroppedWorldItem[];
  spawnOrSelectLandVehicle: (specId: VehicleSpecId, x: number, z: number, heading: number) => VehicleInstance;
  activateCanoeInWater: (x: number, z: number, heading: number) => VehicleInstance;
  removeVehicle: (id: string) => VehicleInstance | null;
  dropCarcassAt: (carcass: CarriedCarcass, x: number, z: number) => void;
  dropCanoeOnGroundAt: (x: number, z: number, heading: number) => void;
  removeDroppedItem: (id: string) => void;
  syncCargoVisuals: (v: VehicleInstance) => void;
  getCargoUnits: (v: VehicleInstance) => number;
  canLoadCarcass: (v: VehicleInstance, carcass: CarriedCarcass) => boolean;
  returnMotorBoatToDock: (v: VehicleInstance) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

/** Sculpted knobby off-road tire carcass + deep-dish alloy rim (LatheGeometry + chevron tread lugs) */
function buildOffroadWheelGeometries(disposables: Array<{ dispose: () => void }>): {
  tireGeo: THREE.BufferGeometry;
  rimGeo: THREE.BufferGeometry;
  treadLugGeo: THREE.BufferGeometry;
} {
  const tirePts = [
    new THREE.Vector2(0.16, -0.145),
    new THREE.Vector2(0.24, -0.155),
    new THREE.Vector2(0.34, -0.135),
    new THREE.Vector2(0.385, -0.07),
    new THREE.Vector2(0.395, 0.0),
    new THREE.Vector2(0.385, 0.07),
    new THREE.Vector2(0.34, 0.135),
    new THREE.Vector2(0.24, 0.155),
    new THREE.Vector2(0.16, 0.145),
    new THREE.Vector2(0.16, -0.145),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 18);
  tireGeo.rotateZ(Math.PI / 2);

  // Stepped deep-dish alloy wheel hub & axle boss
  const rimPts = [
    new THREE.Vector2(0.0, -0.09),
    new THREE.Vector2(0.165, -0.12),
    new THREE.Vector2(0.17, -0.04),
    new THREE.Vector2(0.09, 0.01),
    new THREE.Vector2(0.155, 0.09),
    new THREE.Vector2(0.165, 0.12),
    new THREE.Vector2(0.045, 0.135),
    new THREE.Vector2(0.0, 0.135),
  ];
  const rimGeo = new THREE.LatheGeometry(rimPts, 14);
  rimGeo.rotateZ(Math.PI / 2);

  // Beveled chevron mud-terrain tread lug
  const lugShape = new THREE.Shape();
  lugShape.moveTo(-0.04, -0.11);
  lugShape.lineTo(0.03, -0.09);
  lugShape.lineTo(0.04, 0.0);
  lugShape.lineTo(0.03, 0.09);
  lugShape.lineTo(-0.04, 0.11);
  lugShape.lineTo(-0.02, 0.0);
  lugShape.closePath();
  const treadLugGeo = new THREE.ExtrudeGeometry(lugShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  treadLugGeo.rotateX(-Math.PI / 2);
  treadLugGeo.rotateY(Math.PI / 2);

  disposables.push(tireGeo, rimGeo, treadLugGeo);
  return { tireGeo, rimGeo, treadLugGeo };
}

/** Sculpted helical coil-over shock absorber (LatheGeometry ribbed spring + damper body) */
function makeCoilShockGeo(height: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(0.024, 0)];
  const coils = 5;
  for (let i = 0; i <= coils * 2; i++) {
    const t = i / (coils * 2);
    const y = 0.06 + t * (height - 0.12);
    const r = i % 2 === 0 ? 0.046 : 0.028;
    pts.push(new THREE.Vector2(r, y));
  }
  pts.push(new THREE.Vector2(0.024, height), new THREE.Vector2(0, height));
  return new THREE.LatheGeometry(pts, 10);
}

interface BoatTexturePack {
  cedarHullMat: THREE.MeshPhysicalMaterial;
  caneSeatMat: THREE.MeshStandardMaterial;
  jetHullMat: THREE.MeshPhysicalMaterial;
  jetTrimMat: THREE.MeshPhysicalMaterial;
  teakDeckMat: THREE.MeshStandardMaterial;
  dashPanelMat: THREE.MeshStandardMaterial;
  upholsteryAccentMat: THREE.MeshStandardMaterial;
  navRedMat: THREE.MeshBasicMaterial;
  navGreenMat: THREE.MeshBasicMaterial;
}

function createBoatTexturePack(disposables: Array<{ dispose: () => void }>): BoatTexturePack {
  const makeCanvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d')!];
  };

  // 1. Cedar Strip Canoe Planking Texture (alternating Western Red Cedar, Honey Cedar & Walnut Accent Strips)
  const [cCanvas, cCtx] = makeCanvas(512, 512);
  const stripColors = [
    '#9c572b',
    '#b56c38',
    '#874822',
    '#c67c44',
    '#a35c2e',
    '#4f2814', // dark walnut pin-stripe
    '#bd743d',
    '#935027',
  ];
  const stripH = 16;
  for (let y = 0; y < 512; y += stripH) {
    const idx = Math.floor(y / stripH);
    const col = stripColors[idx % stripColors.length];
    cCtx.fillStyle = col;
    cCtx.fillRect(0, y, 512, stripH);
    // Fine longitudinal wood grain lines
    for (let g = 0; g < 18; g++) {
      const gy = y + Math.random() * stripH;
      cCtx.fillStyle = g % 3 === 0 ? 'rgba(32, 14, 6, 0.2)' : 'rgba(245, 198, 138, 0.14)';
      cCtx.fillRect(0, gy, 512, 1.2);
    }
    // Strip caulk seam
    cCtx.fillStyle = 'rgba(36, 17, 7, 0.45)';
    cCtx.fillRect(0, y, 512, 1.4);
  }
  const cedarTex = new THREE.CanvasTexture(cCanvas);
  cedarTex.colorSpace = THREE.SRGBColorSpace;
  cedarTex.wrapS = THREE.RepeatWrapping;
  cedarTex.wrapT = THREE.RepeatWrapping;
  cedarTex.repeat.set(2, 2);

  // 2. Woven Rattan Cane Seat Webbing Texture
  const [cnCanvas, cnCtx] = makeCanvas(256, 256);
  cnCtx.fillStyle = '#24180d';
  cnCtx.fillRect(0, 0, 256, 256);
  cnCtx.strokeStyle = '#d4aa6a';
  cnCtx.lineWidth = 4;
  for (let i = -256; i < 512; i += 20) {
    cnCtx.beginPath();
    cnCtx.moveTo(i, 0);
    cnCtx.lineTo(i + 256, 256);
    cnCtx.moveTo(i + 256, 0);
    cnCtx.lineTo(i, 256);
    cnCtx.stroke();
  }
  cnCtx.strokeStyle = '#e5c285';
  cnCtx.lineWidth = 2.5;
  for (let y = 0; y < 256; y += 20) {
    cnCtx.beginPath();
    cnCtx.moveTo(0, y);
    cnCtx.lineTo(256, y);
    cnCtx.stroke();
  }
  const caneTex = new THREE.CanvasTexture(cnCanvas);
  caneTex.colorSpace = THREE.SRGBColorSpace;
  caneTex.wrapS = THREE.RepeatWrapping;
  caneTex.wrapT = THREE.RepeatWrapping;
  caneTex.repeat.set(2, 1.4);

  // 3. Jet-Boat Two-Tone Metallic Gelcoat Hull Texture (Navy/Teal Lower Chines + Crisp White Topsides + Amber Racing Stripe)
  const [jCanvas, jCtx] = makeCanvas(512, 512);
  // U spans 0..0.5 outer ring (0=port sheer -> 0.25=keel -> 0.5=stbd sheer), 0.5..1 inner lining
  const gradTop = jCtx.createLinearGradient(0, 0, 512, 0);
  gradTop.addColorStop(0.0, '#eef2f6');
  gradTop.addColorStop(0.08, '#eef2f6');
  gradTop.addColorStop(0.09, '#d68f2c'); // gold racing stripe
  gradTop.addColorStop(0.11, '#183d54'); // deep marine teal-navy
  gradTop.addColorStop(0.25, '#0f2838'); // keel dark
  gradTop.addColorStop(0.39, '#183d54');
  gradTop.addColorStop(0.41, '#d68f2c');
  gradTop.addColorStop(0.42, '#eef2f6');
  gradTop.addColorStop(0.5, '#eef2f6');
  gradTop.addColorStop(0.51, '#d7dde3'); // cockpit inner gelcoat grey-white
  gradTop.addColorStop(1.0, '#d7dde3');
  jCtx.fillStyle = gradTop;
  jCtx.fillRect(0, 0, 512, 512);
  // Subtle brushed sheen bands along bow/stern waterline
  jCtx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 512; y += 32) {
    jCtx.fillRect(44, y, 16, 22);
    jCtx.fillRect(452, y, 16, 22);
  }
  const jetHullTex = new THREE.CanvasTexture(jCanvas);
  jetHullTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Marine Teak & Black Caulking Non-Skid Deck Texture
  const [tCanvas, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#996a3f';
  tCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 24) {
    tCtx.fillStyle = (x / 24) % 2 === 0 ? '#a67446' : '#8c5f37';
    tCtx.fillRect(x, 0, 21, 256);
    tCtx.fillStyle = '#1b1815';
    tCtx.fillRect(x + 21, 0, 3, 256);
  }
  const teakTex = new THREE.CanvasTexture(tCanvas);
  teakTex.colorSpace = THREE.SRGBColorSpace;
  teakTex.wrapS = THREE.RepeatWrapping;
  teakTex.wrapT = THREE.RepeatWrapping;
  teakTex.repeat.set(3, 5);

  // 5. Helm Instrument Gauge Cluster Texture
  const [dCanvas, dCtx] = makeCanvas(256, 128);
  dCtx.fillStyle = '#1a2026';
  dCtx.fillRect(0, 0, 256, 128);
  const drawGauge = (cx: number, cy: number, r: number, needleAng: number) => {
    dCtx.strokeStyle = '#c5cdd4';
    dCtx.lineWidth = 4;
    dCtx.beginPath();
    dCtx.arc(cx, cy, r, 0, Math.PI * 2);
    dCtx.stroke();
    dCtx.fillStyle = '#0d1419';
    dCtx.beginPath();
    dCtx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    dCtx.fill();
    dCtx.strokeStyle = '#53c2d8';
    dCtx.lineWidth = 2;
    dCtx.beginPath();
    dCtx.arc(cx, cy, r - 6, Math.PI * 0.75, Math.PI * 2.1);
    dCtx.stroke();
    dCtx.strokeStyle = '#f26430';
    dCtx.lineWidth = 2.5;
    dCtx.beginPath();
    dCtx.moveTo(cx, cy);
    dCtx.lineTo(cx + Math.cos(needleAng) * (r - 8), cy + Math.sin(needleAng) * (r - 8));
    dCtx.stroke();
  };
  drawGauge(62, 64, 34, -2.1);
  drawGauge(138, 64, 34, -1.3);
  drawGauge(208, 44, 18, -0.7);
  drawGauge(208, 90, 16, -2.4);
  const dashTex = new THREE.CanvasTexture(dCanvas);
  dashTex.colorSpace = THREE.SRGBColorSpace;

  const cedarHullMat = new THREE.MeshPhysicalMaterial({
    map: cedarTex,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.62,
    clearcoatRoughness: 0.24,
  });
  const caneSeatMat = new THREE.MeshStandardMaterial({
    map: caneTex,
    roughness: 0.82,
    metalness: 0.02,
  });
  const jetHullMat = new THREE.MeshPhysicalMaterial({
    map: jetHullTex,
    roughness: 0.2,
    metalness: 0.26,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });
  const jetTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f4f7,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.8,
    clearcoatRoughness: 0.14,
  });
  const teakDeckMat = new THREE.MeshStandardMaterial({
    map: teakTex,
    roughness: 0.7,
    metalness: 0.03,
  });
  const dashPanelMat = new THREE.MeshStandardMaterial({
    map: dashTex,
    roughness: 0.35,
    metalness: 0.55,
    emissive: 0x102833,
    emissiveMap: dashTex,
    emissiveIntensity: 0.45,
  });
  const upholsteryAccentMat = new THREE.MeshStandardMaterial({
    color: 0xd4c7ad,
    roughness: 0.65,
    metalness: 0.04,
  });
  const navRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f });
  const navGreenMat = new THREE.MeshBasicMaterial({ color: 0x2de068 });

  disposables.push(
    cedarTex,
    caneTex,
    jetHullTex,
    teakTex,
    dashTex,
    cedarHullMat,
    caneSeatMat,
    jetHullMat,
    jetTrimMat,
    teakDeckMat,
    dashPanelMat,
    upholsteryAccentMat,
    navRedMat,
    navGreenMat
  );

  return {
    cedarHullMat,
    caneSeatMat,
    jetHullMat,
    jetTrimMat,
    teakDeckMat,
    dashPanelMat,
    upholsteryAccentMat,
    navRedMat,
    navGreenMat,
  };
}

/**
 * Builds a watertight double-walled parametric hull shell (outer skin + gunwale lip + inner hull cavity)
 * across N longitudinal stations with guaranteed outward normals & true annular U-wall end-caps
 * (never cutting polygons across the open cockpit/canoe interior!).
 */
function buildWatertightHullShellGeometry(
  stations: Array<{ z: number; ring: Array<[number, number]> }>
): THREE.BufferGeometry {
  const numStations = stations.length;
  const ptsPerRing = stations[0].ring.length;
  const halfPts = ptsPerRing / 2; // first half = outer skin port->starboard, second half = inner lining starboard->port
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < numStations; i++) {
    const st = stations[i];
    const vCoord = i / (numStations - 1);
    for (let j = 0; j < ptsPerRing; j++) {
      const [px, py] = st.ring[j];
      positions.push(px, py, st.z);
      uvs.push(j / ptsPerRing, vCoord);
    }
  }

  for (let i = 0; i < numStations - 1; i++) {
    const row0 = i * ptsPerRing;
    const row1 = (i + 1) * ptsPerRing;
    for (let j = 0; j < ptsPerRing; j++) {
      const jNext = (j + 1) % ptsPerRing;
      const a = row0 + j;
      const b = row1 + j;
      const c = row1 + jNext;
      const d = row0 + jNext;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Watertight annular U-wall endcaps connecting outer skin directly to inner lining at bow (-Z) & stern (+Z)
  const capAnnularU = (stationIdx: number, reverseForBow: boolean) => {
    const base = stationIdx * ptsPerRing;
    for (let k = 0; k < halfPts - 1; k++) {
      const o0 = base + k;
      const o1 = base + k + 1;
      const n0 = base + (ptsPerRing - 1 - k);
      const n1 = base + (ptsPerRing - 1 - (k + 1));
      if (reverseForBow) {
        indices.push(o0, n1, o1);
        indices.push(o0, n0, n1);
      } else {
        indices.push(o0, o1, n1);
        indices.push(o0, n1, n0);
      }
    }
  };
  capAnnularU(0, true);
  capAnnularU(numStations - 1, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Rebuilt Realistic Hand-Crafted Cedar-Strip Canoe:
 * 25-Station Smooth Rounded-Bilge Hull, Cedar Planking Texture, Curved Ash Gunwales,
 * Sculpted Bow/Stern Breasthook Decks, 9 Bentwood Ribs, Woven Cane Seats, Portage Yoke & Collinear Beavertail Paddles.
 */
function buildSculptedCanoeModel(
  materials: MaterialLibrary,
  hullMat: THREE.Material,
  caneMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  scale = 1
): { group: THREE.Group; oars: THREE.Object3D[] } {
  const g = new THREE.Group();
  const halfLen = 2.24 * scale;
  const numStations = 25;
  const halfSamples = 9; // 9 outer curve pts -> 9 inner curve pts = 18-pt silky cross-section
  const stations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  const portSheerPts: THREE.Vector3[] = [];
  const stbdSheerPts: THREE.Vector3[] = [];
  const keelPts: THREE.Vector3[] = [];

  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1); // 0 bow -> 1 stern
    const sPos = u * 2 - 1; // -1 .. +1
    const absS = Math.abs(sPos);
    const z = sPos * halfLen;

    // Fine Prospector stem entry tapering to a razor-clean bow/stern cutwater
    const fullness = Math.pow(Math.max(0, 1 - Math.pow(absS, 2.35)), 0.64);
    const halfBeam = Math.max(0.014 * scale, 0.52 * scale * fullness);
    const rockerLift = Math.pow(absS, 2.8) * 0.16 * scale;
    const sheerLift = Math.pow(absS, 2.1) * 0.28 * scale;
    const keelY = rockerLift;
    const sheerY = 0.43 * scale + sheerLift;
    const wallT = Math.min(halfBeam * 0.38, 0.038 * scale);

    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      // alpha -1 (port sheer) -> 0 (keel) -> +1 (starboard sheer)
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      // Smooth curved bilge with subtle upper tumblehome flare
      const xFrac = Math.sign(alpha) * Math.pow(absA, 0.76);
      const yFrac = Math.pow(absA, 2.15);
      const ox = xFrac * halfBeam;
      const oy = THREE.MathUtils.lerp(keelY, sheerY, yFrac);
      outerPts.push([ox, oy]);

      const ix = xFrac * Math.max(0.004 * scale, halfBeam - wallT);
      const iy = THREE.MathUtils.lerp(keelY + wallT * 0.9, sheerY, yFrac);
      innerPts.push([ix, iy]);
    }
    innerPts.reverse();

    stations.push({
      z,
      ring: [...outerPts, ...innerPts],
    });

    portSheerPts.push(new THREE.Vector3(-halfBeam, sheerY + 0.01 * scale, z));
    stbdSheerPts.push(new THREE.Vector3(halfBeam, sheerY + 0.01 * scale, z));
    keelPts.push(new THREE.Vector3(0, keelY - 0.008 * scale, z));
  }

  const hullGeo = buildWatertightHullShellGeometry(stations);
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Sculpted External Ash Gunwale Rails + Keel Brass Bang-Plate
  for (const pts of [portSheerPts, stbdSheerPts]) {
    const gCurve = new THREE.CatmullRomCurve3(pts);
    const gGeo = new THREE.TubeGeometry(gCurve, 24, 0.022 * scale, 7, false);
    const rail = new THREE.Mesh(gGeo, materials.oakBark);
    rail.castShadow = true;
    g.add(rail);
    disposables.push(gGeo);
  }
  const keelShoeCurve = new THREE.CatmullRomCurve3(keelPts);
  const keelShoeGeo = new THREE.TubeGeometry(keelShoeCurve, 20, 0.016 * scale, 6, false);
  g.add(new THREE.Mesh(keelShoeGeo, materials.brassAccent));
  disposables.push(keelShoeGeo);

  // Brass Bow & Stern Stem Bands wrapping cleanly over the sheer tips down to the forefoot
  for (const dir of [-1, 1]) {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.72 * scale, dir * halfLen * 1.006),
      new THREE.Vector3(0, 0.44 * scale, dir * halfLen * 0.996),
      new THREE.Vector3(0, 0.16 * scale, dir * halfLen * 0.91),
    ]);
    const stGeo = new THREE.TubeGeometry(stemCurve, 8, 0.021 * scale, 6, false);
    g.add(new THREE.Mesh(stGeo, materials.brassAccent));
    disposables.push(stGeo);

    // Sculpted Cedar Bow & Stern Breasthook Deck Caps (pointing cleanly inward along sheer!)
    const deckShape = new THREE.Shape();
    deckShape.moveTo(0, 0);
    deckShape.lineTo(-0.22 * scale, -0.48 * scale);
    deckShape.quadraticCurveTo(0, -0.43 * scale, 0.22 * scale, -0.48 * scale);
    deckShape.closePath();
    const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
      depth: 0.022 * scale,
      bevelEnabled: true,
      bevelThickness: 0.007 * scale,
      bevelSize: 0.006 * scale,
      bevelSegments: 2,
    });
    deckGeo.rotateX(-Math.PI / 2);
    const deckMesh = new THREE.Mesh(deckGeo, materials.cedarWood);
    deckMesh.position.set(0, 0.66 * scale, dir * halfLen * 0.97);
    deckMesh.rotation.x = 0.22;
    if (dir > 0) deckMesh.rotation.y = Math.PI;
    g.add(deckMesh);
    disposables.push(deckGeo);
  }

  // 9 Interior Steam-Bent Cedar Hull Ribs hugging the curved inner planking
  for (const zFrac of [-0.64, -0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48, 0.64]) {
    const stIdx = Math.round(((zFrac + 1) * 0.5) * (numStations - 1));
    const st = stations[stIdx];
    const ribPts: THREE.Vector3[] = [];
    for (let k = halfSamples; k < st.ring.length; k++) {
      const [rx, ry] = st.ring[k];
      ribPts.push(new THREE.Vector3(rx * 0.97, ry + 0.006 * scale, st.z));
    }
    const ribCurve = new THREE.CatmullRomCurve3(ribPts);
    const ribGeo = new THREE.TubeGeometry(ribCurve, 12, 0.013 * scale, 5, false);
    g.add(new THREE.Mesh(ribGeo, materials.cedarWood));
    disposables.push(ribGeo);
  }

  // Contoured Beveled Ash Seat Frames + Woven Cane Webbing Panels
  const seatFrameShape = new THREE.Shape();
  seatFrameShape.moveTo(-0.37 * scale, -0.12 * scale);
  seatFrameShape.quadraticCurveTo(0, -0.145 * scale, 0.37 * scale, -0.12 * scale);
  seatFrameShape.lineTo(0.35 * scale, 0.12 * scale);
  seatFrameShape.quadraticCurveTo(0, 0.145 * scale, -0.35 * scale, 0.12 * scale);
  seatFrameShape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-0.27 * scale, -0.075 * scale);
  hole.lineTo(0.27 * scale, -0.075 * scale);
  hole.lineTo(0.25 * scale, 0.075 * scale);
  hole.lineTo(-0.25 * scale, 0.075 * scale);
  hole.closePath();
  seatFrameShape.holes.push(hole);

  const seatFrameGeo = new THREE.ExtrudeGeometry(seatFrameShape, {
    depth: 0.032 * scale,
    bevelEnabled: true,
    bevelThickness: 0.008 * scale,
    bevelSize: 0.008 * scale,
    bevelSegments: 2,
  });
  seatFrameGeo.rotateX(-Math.PI / 2);

  const caneShape = new THREE.Shape();
  caneShape.moveTo(-0.28 * scale, -0.08 * scale);
  caneShape.lineTo(0.28 * scale, -0.08 * scale);
  caneShape.lineTo(0.26 * scale, 0.08 * scale);
  caneShape.lineTo(-0.26 * scale, 0.08 * scale);
  caneShape.closePath();
  const caneGeo = new THREE.ExtrudeGeometry(caneShape, { depth: 0.014 * scale, bevelEnabled: false });
  caneGeo.rotateX(-Math.PI / 2);
  disposables.push(seatFrameGeo, caneGeo);

  for (const bz of [-0.92 * scale, 0.92 * scale]) {
    const seatFrame = new THREE.Mesh(seatFrameGeo, materials.oakBark);
    seatFrame.position.set(0, 0.36 * scale, bz);
    const caneWeb = new THREE.Mesh(caneGeo, caneMat);
    caneWeb.position.set(0, 0.368 * scale, bz);
    g.add(seatFrame, caneWeb);
  }

  // Carved Midship Carrying Portage Yoke + Forward/Aft Thwarts
  const yokeShape = new THREE.Shape();
  yokeShape.moveTo(-0.46 * scale, -0.045 * scale);
  yokeShape.quadraticCurveTo(-0.18 * scale, -0.055 * scale, -0.08 * scale, -0.095 * scale);
  yokeShape.quadraticCurveTo(0, -0.03 * scale, 0.08 * scale, -0.095 * scale);
  yokeShape.quadraticCurveTo(0.18 * scale, -0.055 * scale, 0.46 * scale, -0.045 * scale);
  yokeShape.lineTo(0.46 * scale, 0.045 * scale);
  yokeShape.quadraticCurveTo(0, 0.07 * scale, -0.46 * scale, 0.045 * scale);
  yokeShape.closePath();
  const yokeGeo = new THREE.ExtrudeGeometry(yokeShape, {
    depth: 0.032 * scale,
    bevelEnabled: true,
    bevelThickness: 0.008 * scale,
    bevelSize: 0.008 * scale,
    bevelSegments: 2,
  });
  yokeGeo.rotateX(-Math.PI / 2);
  const yoke = new THREE.Mesh(yokeGeo, materials.oakBark);
  yoke.position.set(0, 0.4 * scale, 0);
  g.add(yoke);
  disposables.push(yokeGeo);

  // Collinear Sculpted Cedar Voyageur Beavertail Paddles (Blade cleanly inline with shaft!)
  const oars: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    const oarPivot = new THREE.Group();
    oarPivot.position.set(side * 0.49 * scale, 0.45 * scale, -0.06 * scale);

    // Build paddle strictly along local -Y axis inside `paddleAxis`, then tilt `paddleAxis` smoothly outward & down
    const paddleAxis = new THREE.Group();
    paddleAxis.rotation.z = side * 0.72; // angles upper grip inward & lower blade down into water
    paddleAxis.rotation.x = 0.24;

    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.48 * scale, 0),
      new THREE.Vector3(0, -0.52 * scale, 0),
    ]);
    const shaftGeo = new THREE.TubeGeometry(shaftCurve, 8, 0.019 * scale, 7, false);
    const gripCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.48 * scale, -0.055 * scale),
      new THREE.Vector3(0, 0.48 * scale, 0.055 * scale),
    ]);
    const gripGeo = new THREE.TubeGeometry(gripCurve, 3, 0.021 * scale, 6, false);

    // Beavertail blade extending smoothly down from y = -0.48 to y = -1.04 along Y
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(0.085 * scale, -0.22 * scale, 0.068 * scale, -0.48 * scale);
    bladeShape.quadraticCurveTo(0, -0.58 * scale, -0.068 * scale, -0.48 * scale);
    bladeShape.quadraticCurveTo(-0.085 * scale, -0.22 * scale, 0, 0);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.015 * scale,
      bevelEnabled: true,
      bevelThickness: 0.004 * scale,
      bevelSize: 0.004 * scale,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.0075 * scale);
    const blade = new THREE.Mesh(bladeGeo, materials.cedarWood);
    blade.position.set(0, -0.48 * scale, 0);
    blade.rotation.y = Math.PI * 0.5; // broad face pushes against Z water!

    // Brass Oarlock Collar at pivot
    const collarGeo = new THREE.TorusGeometry(0.032 * scale, 0.009 * scale, 6, 12);
    const collar = new THREE.Mesh(collarGeo, materials.brassAccent);
    collar.rotation.x = Math.PI * 0.5;

    paddleAxis.add(new THREE.Mesh(shaftGeo, materials.antler), new THREE.Mesh(gripGeo, materials.cedarWood), blade, collar);
    oarPivot.add(paddleAxis);
    g.add(oarPivot);
    oars.push(oarPivot);
    disposables.push(shaftGeo, gripGeo, bladeGeo, collarGeo);
  });

  return { group: g, oars };
}

/**
 * Rebuilt Realistic River Sport Jet-Boat:
 * 21-Station Smooth Deep-V Hydrodynamic Hull w/ Lifting Strakes & Gelcoat Striping,
 * Solid Contoured Transom + Stern Teak Swim Platform, Seamless Teak Cockpit Sole,
 * Upholstered Bow Foredeck & Anchor Locker, Illuminated Gauge Helm + 3-Pane Panoramic Windshield,
 * Two-Tone Bolster Seats, Swept Aluminum Spot Arch, & Twin Articulated Jet-Pump Drive Units!
 */
function buildMotorBoatModel(
  materials: MaterialLibrary,
  pack: BoatTexturePack,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; props: THREE.Object3D[] } {
  const g = new THREE.Group();

  // 1. Sculpted 21-Station Deep-V Double-Walled Chine Hull (z = -2.92 sharp flared bow -> +2.32 transom)
  const hullStations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  const halfSamples = 9;
  const numStations = 21;
  const portSheerPts: THREE.Vector3[] = [];
  const stbdSheerPts: THREE.Vector3[] = [];

  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1); // 0 bow .. 1 transom
    const z = THREE.MathUtils.lerp(-2.92, 2.32, u);
    // Modern Carolina bow flare tapering smoothly back to wide 2.36m sport beam
    const beamProfile = Math.pow(Math.sin(Math.min(1, u * 1.42) * Math.PI * 0.5), 0.72);
    const halfBeam = Math.max(0.025, 1.18 * beamProfile);
    const keelY = u < 0.28 ? THREE.MathUtils.lerp(0.36, -0.05, u / 0.28) : THREE.MathUtils.lerp(-0.05, -0.03, (u - 0.28) / 0.72);
    const sheerY = THREE.MathUtils.lerp(0.98, 0.77, Math.pow(u, 0.75));
    const wallT = Math.min(halfBeam * 0.36, 0.11);

    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      // Deep-V deadrise with distinct horizontal chine step & flared topsides
      let yFrac: number;
      let xFrac: number;
      if (absA <= 0.65) {
        const c = absA / 0.65;
        xFrac = Math.sign(alpha) * c * 0.86;
        yFrac = c * 0.34; // crisp 19-deg V-bottom deadrise
      } else {
        const s = (absA - 0.65) / 0.35;
        xFrac = Math.sign(alpha) * (0.86 + s * 0.14);
        yFrac = 0.34 + Math.pow(s, 0.82) * 0.66; // flared freeboard topside
      }
      outerPts.push([xFrac * halfBeam, THREE.MathUtils.lerp(keelY, sheerY, yFrac)]);

      const innerHb = Math.max(0.008, halfBeam - wallT);
      innerPts.push([
        xFrac * innerHb,
        THREE.MathUtils.lerp(keelY + 0.16, sheerY, yFrac),
      ]);
    }
    innerPts.reverse();
    hullStations.push({ z, ring: [...outerPts, ...innerPts] });
    portSheerPts.push(new THREE.Vector3(-halfBeam, sheerY + 0.018, z));
    stbdSheerPts.push(new THREE.Vector3(halfBeam, sheerY + 0.018, z));
  }

  const hullGeo = buildWatertightHullShellGeometry(hullStations);
  const hullMesh = new THREE.Mesh(hullGeo, pack.jetHullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Heavy Extruded Marine Rub-Rail Fender Strip along both gunwales & bow stem
  for (const pts of [portSheerPts, stbdSheerPts]) {
    const rCurve = new THREE.CatmullRomCurve3(pts);
    const rGeo = new THREE.TubeGeometry(rCurve, 22, 0.036, 8, false);
    g.add(new THREE.Mesh(rGeo, materials.rifleSteel));
    disposables.push(rGeo);
  }

  // Solid Watertight Stern Transom Bulkhead + Splashwell + Integrated Teak Swim Platform
  const transomShape = new THREE.Shape();
  transomShape.moveTo(-1.02, 0.22);
  transomShape.lineTo(0, -0.02);
  transomShape.lineTo(1.02, 0.22);
  transomShape.lineTo(1.16, 0.77);
  transomShape.lineTo(0.66, 0.77);
  transomShape.lineTo(0.58, 0.58);
  transomShape.lineTo(-0.58, 0.58);
  transomShape.lineTo(-0.66, 0.77);
  transomShape.lineTo(-1.16, 0.77);
  transomShape.closePath();
  const transomGeo = new THREE.ExtrudeGeometry(transomShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  const transom = new THREE.Mesh(transomGeo, pack.jetTrimMat);
  transom.position.set(0, 0, 2.18);
  transom.castShadow = true;
  g.add(transom);
  disposables.push(transomGeo);

  // Integrated Stern Teak Swim Platform + Stainless Boarding Rail
  const swimShape = new THREE.Shape();
  swimShape.moveTo(-1.05, 0);
  swimShape.lineTo(1.05, 0);
  swimShape.quadraticCurveTo(0.95, 0.42, 0.65, 0.44);
  swimShape.lineTo(-0.65, 0.44);
  swimShape.quadraticCurveTo(-0.95, 0.42, -1.05, 0);
  swimShape.closePath();
  const swimGeo = new THREE.ExtrudeGeometry(swimShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  swimGeo.rotateX(Math.PI / 2);
  const swimPlat = new THREE.Mesh(swimGeo, pack.teakDeckMat);
  swimPlat.position.set(0, 0.36, 2.28);
  swimPlat.receiveShadow = true;
  g.add(swimPlat);
  disposables.push(swimGeo);

  // Self-Bailing Teak & Holly Cockpit Floor Sole (rotateX(-PI/2) maps +Y -> -Z bow, -Y -> +Z stern!)
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-1.01, -2.2);
  soleShape.lineTo(1.01, -2.2);
  soleShape.lineTo(1.04, 0.0);
  soleShape.quadraticCurveTo(0.88, 1.35, 0, 2.18);
  soleShape.quadraticCurveTo(-0.88, 1.35, -1.04, 0.0);
  soleShape.closePath();
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  soleGeo.rotateX(-Math.PI / 2);
  const sole = new THREE.Mesh(soleGeo, pack.teakDeckMat);
  sole.position.y = 0.22;
  sole.receiveShadow = true;
  g.add(sole);
  disposables.push(soleGeo);

  // Molded Crowned Foredeck + Bow Anchor Hatch + Stainless Bow Pulpit Rail + Port/Stbd Nav Lights
  const foredeckShape = new THREE.Shape();
  foredeckShape.moveTo(-1.02, 0.95);
  foredeckShape.lineTo(1.02, 0.95);
  foredeckShape.quadraticCurveTo(0.84, 2.12, 0, 2.84);
  foredeckShape.quadraticCurveTo(-0.84, 2.12, -1.02, 0.95);
  const foredeckGeo = new THREE.ExtrudeGeometry(foredeckShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  foredeckGeo.rotateX(-Math.PI / 2);
  const foredeck = new THREE.Mesh(foredeckGeo, pack.jetTrimMat);
  foredeck.position.y = 0.81;
  foredeck.castShadow = true;
  g.add(foredeck);
  disposables.push(foredeckGeo);

  // Recessed Teak Foredeck Step + Chrome Bow Mooring Cleats + Red/Green Nav Lights
  const bowPadShape = new THREE.Shape();
  bowPadShape.moveTo(-0.56, 1.08);
  bowPadShape.lineTo(0.56, 1.08);
  bowPadShape.quadraticCurveTo(0.42, 1.86, 0, 2.35);
  bowPadShape.quadraticCurveTo(-0.42, 1.86, -0.56, 1.08);
  const bowPadGeo = new THREE.ExtrudeGeometry(bowPadShape, { depth: 0.025, bevelEnabled: false });
  bowPadGeo.rotateX(-Math.PI / 2);
  const bowPad = new THREE.Mesh(bowPadGeo, pack.teakDeckMat);
  bowPad.position.y = 0.91;
  g.add(bowPad);
  disposables.push(bowPadGeo);

  const bowRailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.96, 0.89, -1.02),
    new THREE.Vector3(-0.8, 1.15, -1.58),
    new THREE.Vector3(0, 1.2, -2.66),
    new THREE.Vector3(0.8, 1.15, -1.58),
    new THREE.Vector3(0.96, 0.89, -1.02),
  ]);
  const bowRailGeo = new THREE.TubeGeometry(bowRailCurve, 18, 0.023, 7, false);
  g.add(new THREE.Mesh(bowRailGeo, materials.rifleSteel));
  disposables.push(bowRailGeo);

  const navLensGeo = new THREE.SphereGeometry(0.035, 8, 8);
  const portNav = new THREE.Mesh(navLensGeo, pack.navRedMat);
  portNav.position.set(-0.46, 0.95, -2.18);
  const stbdNav = new THREE.Mesh(navLensGeo, pack.navGreenMat);
  stbdNav.position.set(0.46, 0.95, -2.18);
  g.add(portNav, stbdNav);
  disposables.push(navLensGeo);

  // Sculpted Dual Helm Console + Illuminated Gauge Cluster + Spoked Marine Wheel + Dual Jet Throttles
  const consoleSide = new THREE.Shape();
  consoleSide.moveTo(-0.34, 0);
  consoleSide.lineTo(0.32, 0);
  consoleSide.lineTo(0.28, 0.7);
  consoleSide.lineTo(-0.08, 0.86);
  consoleSide.lineTo(-0.38, 0.56);
  consoleSide.closePath();
  const consoleGeo = new THREE.ExtrudeGeometry(consoleSide, {
    depth: 1.38,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.032,
    bevelSegments: 2,
  });
  consoleGeo.rotateY(-Math.PI / 2);
  consoleGeo.translate(0.69, 0.3, -0.44);
  const cons = new THREE.Mesh(consoleGeo, pack.jetTrimMat);
  cons.castShadow = true;

  const dashGeo = new THREE.PlaneGeometry(0.62, 0.22);
  const dash = new THREE.Mesh(dashGeo, pack.dashPanelMat);
  dash.position.set(-0.34, 0.94, -0.1);
  dash.rotation.x = -0.32;

  // 3-Pane Panoramic Wraparound Tinted Windshield (Center Pane + Angled Side Wings + Aluminum Frame)
  const wsCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.9, 0.96, -0.14),
    new THREE.Vector3(-0.7, 1.14, -0.58),
    new THREE.Vector3(-0.55, 1.48, -0.36),
    new THREE.Vector3(0.55, 1.48, -0.36),
    new THREE.Vector3(0.7, 1.14, -0.58),
    new THREE.Vector3(0.9, 0.96, -0.14),
  ]);
  const wsFrameGeo = new THREE.TubeGeometry(wsCurve, 20, 0.025, 7, false);
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-0.68, 0);
  glassShape.lineTo(0.68, 0);
  glassShape.lineTo(0.54, 0.4);
  glassShape.lineTo(-0.54, 0.4);
  glassShape.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, { depth: 0.022, bevelEnabled: false });
  const glassCenter = new THREE.Mesh(glassGeo, materials.scopeGlass);
  glassCenter.position.set(0, 1.14, -0.58);
  glassCenter.rotation.x = 0.56;

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.46, -0.12);
  wingShape.lineTo(0.32, 0.22);
  wingShape.lineTo(0, 0.34);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.02, bevelEnabled: false });
  const portWing = new THREE.Mesh(wingGeo, materials.scopeGlass);
  portWing.position.set(-0.69, 1.14, -0.56);
  portWing.rotation.y = -Math.PI * 0.65;
  const stbdWing = new THREE.Mesh(wingGeo, materials.scopeGlass);
  stbdWing.position.set(0.69, 1.14, -0.56);
  stbdWing.rotation.y = -Math.PI * 0.35;

  const wheelGeo = new THREE.TorusGeometry(0.17, 0.021, 8, 18);
  const wheel = new THREE.Mesh(wheelGeo, materials.rifleSteel);
  wheel.position.set(-0.34, 0.94, -0.01);
  wheel.rotation.x = -0.35;

  // Dual Chrome Jet-Throttle Levers + Lathe Knobs
  const throttleGroup = new THREE.Group();
  for (const tx of [0.46, 0.54]) {
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tx, 0.92, -0.14),
      new THREE.Vector3(tx, 1.12, -0.22),
    ]);
    const tGeo = new THREE.TubeGeometry(tCurve, 4, 0.013, 6, false);
    const knobGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, -0.024),
        new THREE.Vector2(0.022, -0.02),
        new THREE.Vector2(0.022, 0.02),
        new THREE.Vector2(0, 0.024),
      ],
      8
    );
    knobGeo.rotateZ(Math.PI / 2);
    const knob = new THREE.Mesh(knobGeo, materials.brassAccent);
    knob.position.set(tx, 1.12, -0.22);
    throttleGroup.add(new THREE.Mesh(tGeo, materials.rifleSteel), knob);
    disposables.push(tGeo, knobGeo);
  }

  g.add(cons, dash, new THREE.Mesh(wsFrameGeo, materials.rifleSteel), glassCenter, portWing, stbdWing, wheel, throttleGroup);
  disposables.push(consoleGeo, dashGeo, wsFrameGeo, glassGeo, wingGeo, wheelGeo);

  // Twin Two-Tone Bolstered Marine Bucket Seats (Captain & Co-Pilot) + Stern Engine Hatch Sunpad
  const bucketSide = new THREE.Shape();
  bucketSide.moveTo(-0.24, 0);
  bucketSide.lineTo(0.24, 0);
  bucketSide.lineTo(0.32, 0.58);
  bucketSide.quadraticCurveTo(0.3, 0.72, 0.18, 0.7);
  bucketSide.lineTo(0.14, 0.22);
  bucketSide.lineTo(-0.24, 0.22);
  bucketSide.quadraticCurveTo(-0.32, 0.12, -0.24, 0);
  const bucketGeo = new THREE.ExtrudeGeometry(bucketSide, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 2,
  });
  bucketGeo.rotateY(-Math.PI / 2);
  bucketGeo.translate(0.24, 0, 0);

  const cushionGeo = new THREE.ExtrudeGeometry(
    (() => {
      const s = new THREE.Shape();
      s.moveTo(-0.18, 0.08);
      s.lineTo(0.12, 0.08);
      s.lineTo(0.18, 0.54);
      s.lineTo(0.1, 0.54);
      s.lineTo(0.06, 0.2);
      s.lineTo(-0.18, 0.2);
      s.closePath();
      return s;
    })(),
    { depth: 0.3, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }
  );
  cushionGeo.rotateY(-Math.PI / 2);
  cushionGeo.translate(0.15, 0, 0);

  const pedPostGeo = new THREE.CylinderGeometry(0.055, 0.085, 0.22, 10);
  disposables.push(bucketGeo, cushionGeo, pedPostGeo);

  for (const sx of [-0.42, 0.42]) {
    const pedPost = new THREE.Mesh(pedPostGeo, materials.rifleSteel);
    pedPost.position.set(sx, 0.36, 0.44);
    const seat = new THREE.Mesh(bucketGeo, materials.leatherMat);
    seat.position.set(sx, 0.44, 0.44);
    seat.castShadow = true;
    const cushion = new THREE.Mesh(cushionGeo, pack.upholsteryAccentMat);
    cushion.position.set(sx, 0.45, 0.43);
    g.add(pedPost, seat, cushion);
  }

  // Stern Padded Engine Hatch Sunpad (leaves spacious teak cargo deck cleanly open at z=0.8..1.65)
  const sunpadShape = new THREE.Shape();
  sunpadShape.moveTo(-0.92, -0.26);
  sunpadShape.lineTo(0.92, -0.26);
  sunpadShape.lineTo(0.88, 0.24);
  sunpadShape.lineTo(-0.88, 0.24);
  sunpadShape.closePath();
  const sunpadGeo = new THREE.ExtrudeGeometry(sunpadShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  sunpadGeo.rotateX(-Math.PI / 2);
  const sunpad = new THREE.Mesh(sunpadGeo, pack.upholsteryAccentMat);
  sunpad.position.set(0, 0.56, 1.94);
  sunpad.castShadow = true;
  g.add(sunpad);
  disposables.push(sunpadGeo);

  // Swept Aluminum Wake / River Spot Arch over Cockpit + Twin Floodlights + GPS Dome
  const archMainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.05, 0.82, 0.72),
    new THREE.Vector3(-0.94, 1.92, 0.96),
    new THREE.Vector3(-0.62, 2.08, 1.02),
    new THREE.Vector3(0.62, 2.08, 1.02),
    new THREE.Vector3(0.94, 1.92, 0.96),
    new THREE.Vector3(1.05, 0.82, 0.72),
  ]);
  const archMainGeo = new THREE.TubeGeometry(archMainCurve, 22, 0.034, 8, false);
  const archBraceCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.02, 0.82, 1.38),
    new THREE.Vector3(-0.92, 1.9, 0.98),
  ]);
  const archBraceCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.02, 0.82, 1.38),
    new THREE.Vector3(0.92, 1.9, 0.98),
  ]);
  const braceGeoL = new THREE.TubeGeometry(archBraceCurveL, 8, 0.026, 7, false);
  const braceGeoR = new THREE.TubeGeometry(archBraceCurveR, 8, 0.026, 7, false);
  const gpsDomeGeo = new THREE.LatheGeometry(
    [new THREE.Vector2(0, 0), new THREE.Vector2(0.08, 0.01), new THREE.Vector2(0.075, 0.05), new THREE.Vector2(0, 0.07)],
    12
  );
  const gpsDome = new THREE.Mesh(gpsDomeGeo, pack.jetTrimMat);
  gpsDome.position.set(0, 2.1, 1.02);
  g.add(
    new THREE.Mesh(archMainGeo, materials.rifleSteel),
    new THREE.Mesh(braceGeoL, materials.rifleSteel),
    new THREE.Mesh(braceGeoR, materials.rifleSteel),
    gpsDome
  );
  disposables.push(archMainGeo, braceGeoL, braceGeoR, gpsDomeGeo);

  // Twin Sculpted Bow & Arch Halogen Spotlights
  const lampGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.075, 0.035),
      new THREE.Vector2(0.1, 0.17),
      new THREE.Vector2(0, 0.17),
    ],
    12
  );
  lampGeo.rotateX(Math.PI / 2);
  const lensGeo = new THREE.CircleGeometry(0.082, 12);
  lensGeo.rotateY(Math.PI);
  disposables.push(lampGeo, lensGeo);

  for (const [lx, ly, lz] of [
    [0, 0.98, -2.54],
    [-0.42, 2.12, 0.98],
    [0.42, 2.12, 0.98],
  ]) {
    const lamp = new THREE.Mesh(lampGeo, materials.brassAccent);
    lamp.position.set(lx, ly, lz);
    const lens = new THREE.Mesh(lensGeo, materials.fireGlow);
    lens.position.set(lx, ly, lz - 0.1);
    g.add(lamp, lens);
  }

  // Twin Articulated Hydrodynamic River Jet-Pump Drive Units (Steerable Venturi Nozzles + Reverse Buckets + Brass Impellers)
  const intakeHousingGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.09, 0),
      new THREE.Vector2(0.145, 0.04),
      new THREE.Vector2(0.14, 0.24),
      new THREE.Vector2(0.095, 0.44),
      new THREE.Vector2(0.082, 0.48),
    ],
    14
  );
  intakeHousingGeo.rotateX(-Math.PI / 2);

  const reverseBucketShape = new THREE.Shape();
  reverseBucketShape.moveTo(-0.11, 0.04);
  reverseBucketShape.quadraticCurveTo(0, 0.16, 0.11, 0.04);
  reverseBucketShape.lineTo(0.11, -0.02);
  reverseBucketShape.quadraticCurveTo(0, 0.08, -0.11, -0.02);
  reverseBucketShape.closePath();
  const bucketHoodGeo = new THREE.ExtrudeGeometry(reverseBucketShape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.052, 0.055, 0.018, 0.12);
  bladeShape.quadraticCurveTo(-0.035, 0.085, 0, 0);
  const propBladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.014, bevelEnabled: false });
  disposables.push(intakeHousingGeo, bucketHoodGeo, propBladeGeo);

  const props: THREE.Object3D[] = [];
  [-0.38, 0.38].forEach((mx) => {
    const housing = new THREE.Mesh(intakeHousingGeo, materials.rifleSteel);
    housing.position.set(mx, 0.16, 2.34);
    const reverseHood = new THREE.Mesh(bucketHoodGeo, pack.jetTrimMat);
    reverseHood.position.set(mx, 0.21, 2.66);

    const impellerHub = new THREE.Group();
    impellerHub.position.set(mx, 0.16, 2.8);
    for (let b = 0; b < 4; b++) {
      const bm = new THREE.Mesh(propBladeGeo, materials.brassAccent);
      bm.rotation.z = (b / 4) * Math.PI * 2;
      bm.rotation.y = 0.28;
      impellerHub.add(bm);
    }
    g.add(housing, reverseHood, impellerHub);
    props.push(impellerHub);
  });

  return { group: g, props };
}

/**
 * Yukon Exclusive Free Watercraft: Arctic Expedition Spray-Deck Kayak
 * Enclosed frost-slate hull, expedition orange safety stripe, raised cockpit rim, & double-blade paddle.
 */
function buildArcticKayakModel(
  materials: MaterialLibrary,
  pack: BoatTexturePack,
  disposables: Array<{ dispose: () => void }>,
  scale = 1
): { group: THREE.Group; oars: THREE.Object3D[] } {
  const g = new THREE.Group();
  const kayakHullMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4d5e,
    roughness: 0.28,
    metalness: 0.16,
    clearcoat: 0.72,
  });
  const kayakAccentMat = new THREE.MeshStandardMaterial({
    color: 0xd96b27,
    roughness: 0.36,
    metalness: 0.12,
  });
  disposables.push(kayakHullMat, kayakAccentMat);

  const halfLen = 2.32 * scale;
  const numStations = 25;
  const halfSamples = 9;
  const stations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1);
    const sPos = u * 2 - 1;
    const absS = Math.abs(sPos);
    const z = sPos * halfLen;
    const fullness = Math.pow(Math.max(0, 1 - Math.pow(absS, 2.2)), 0.68);
    const halfBeam = Math.max(0.014 * scale, 0.44 * scale * fullness);
    const rockerLift = Math.pow(absS, 2.6) * 0.12 * scale;
    const sheerLift = Math.pow(absS, 2.2) * 0.18 * scale;
    const keelY = rockerLift;
    const sheerY = 0.36 * scale + sheerLift;
    const wallT = Math.min(halfBeam * 0.35, 0.034 * scale);

    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      const xFrac = Math.sign(alpha) * Math.pow(absA, 0.78);
      const yFrac = Math.pow(absA, 2.05);
      outerPts.push([xFrac * halfBeam, THREE.MathUtils.lerp(keelY, sheerY, yFrac)]);
      innerPts.push([
        xFrac * Math.max(0.004 * scale, halfBeam - wallT),
        THREE.MathUtils.lerp(keelY + wallT * 0.9, sheerY, yFrac),
      ]);
    }
    innerPts.reverse();
    stations.push({ z, ring: [...outerPts, ...innerPts] });
  }
  const hullGeo = buildWatertightHullShellGeometry(stations);
  const hullMesh = new THREE.Mesh(hullGeo, kayakHullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Expedition Orange Bow & Stern Spray-Deck Cowls + Coaming Ring
  for (const dir of [-1, 1]) {
    const capGeo = new THREE.ConeGeometry(0.36 * scale, 1.38 * scale, 10);
    capGeo.scale(1.0, 1.0, 0.48);
    capGeo.rotateX(dir * Math.PI * 0.5);
    const cap = new THREE.Mesh(capGeo, kayakAccentMat);
    cap.position.set(0, 0.34 * scale, dir * 1.48 * scale);
    g.add(cap);
    disposables.push(capGeo);
  }

  const coamingGeo = new THREE.TorusGeometry(0.34 * scale, 0.028 * scale, 8, 18);
  coamingGeo.scale(0.95, 1.35, 1.0);
  coamingGeo.rotateX(Math.PI * 0.5);
  const coaming = new THREE.Mesh(coamingGeo, pack.upholsteryAccentMat);
  coaming.position.set(0, 0.39 * scale, 0.08 * scale);
  g.add(coaming);
  disposables.push(coamingGeo);

  // Double-Bladed Expedition Paddle (2 animating oar halves)
  const paddleShaftGeo = new THREE.CylinderGeometry(0.016 * scale, 0.016 * scale, 1.05 * scale, 8);
  paddleShaftGeo.rotateZ(Math.PI * 0.5);
  const bladeGeo = new THREE.BoxGeometry(0.36 * scale, 0.014 * scale, 0.14 * scale);
  disposables.push(paddleShaftGeo, bladeGeo);

  const oars: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    const oarPivot = new THREE.Group();
    oarPivot.position.set(side * 0.44 * scale, 0.44 * scale, 0.02 * scale);
    const shaft = new THREE.Mesh(paddleShaftGeo, materials.rifleSteel);
    shaft.position.set(side * 0.38 * scale, -0.05 * scale, 0);
    shaft.rotation.z = side * -0.35;
    const blade = new THREE.Mesh(bladeGeo, kayakAccentMat);
    blade.position.set(side * 0.88 * scale, -0.22 * scale, 0);
    blade.rotation.z = side * -0.35;
    oarPivot.add(shaft, blade);
    g.add(oarPivot);
    oars.push(oarPivot);
  });

  return { group: g, oars };
}

/**
 * Yukon Exclusive Heavy Vessel: Glacier Airboat Skiff
 * Welded aluminum hull, steel ice-guard bow bar, enclosed tinted helm console,
 * and twin ducted stern air-propeller fan shrouds.
 */
function buildGlacierSkiffModel(
  materials: MaterialLibrary,
  pack: BoatTexturePack,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; props: THREE.Object3D[] } {
  const g = new THREE.Group();
  const glacierAlumMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8c6d1,
    roughness: 0.32,
    metalness: 0.78,
    clearcoat: 0.4,
  });
  const rescueOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xd96124,
    roughness: 0.38,
    metalness: 0.18,
  });
  disposables.push(glacierAlumMat, rescueOrangeMat);

  const numStations = 20;
  const halfSamples = 9;
  const stations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1);
    const z = THREE.MathUtils.lerp(-2.75, 2.75, u);
    const bowT = THREE.MathUtils.clamp((u - 0.0) / 0.34, 0, 1);
    const halfBeam = 0.22 + 0.94 * Math.pow(bowT, 0.52);
    const keelY = THREE.MathUtils.lerp(0.18, -0.1, Math.min(1, u * 3));
    const sheerY = 0.62 + Math.pow(Math.max(0, 1 - u * 2.2), 1.8) * 0.24;
    const wallT = 0.065;
    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      const xFrac = Math.sign(alpha) * Math.pow(absA, 0.72);
      const yFrac = Math.pow(absA, 2.4);
      outerPts.push([xFrac * halfBeam, THREE.MathUtils.lerp(keelY, sheerY, yFrac)]);
      innerPts.push([
        xFrac * Math.max(0.05, halfBeam - wallT),
        THREE.MathUtils.lerp(keelY + 0.06, sheerY, yFrac),
      ]);
    }
    innerPts.reverse();
    stations.push({ z, ring: [...outerPts, ...innerPts] });
  }
  const hullGeo = buildWatertightHullShellGeometry(stations);
  const hullMesh = new THREE.Mesh(hullGeo, glacierAlumMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Heavy Non-Skid Diamond Deck Floor & Orange Safety Side Trim
  const deckGeo = new THREE.BoxGeometry(1.88, 0.08, 4.4);
  const deck = new THREE.Mesh(deckGeo, materials.rifleSteel);
  deck.position.set(0, 0.14, 0.35);
  g.add(deck);
  disposables.push(deckGeo);

  // Tubular Steel Bow Ice-Ram Guard Rail
  const iceBarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 0.68, -1.65),
    new THREE.Vector3(-0.42, 0.78, -2.55),
    new THREE.Vector3(0, 0.82, -2.85),
    new THREE.Vector3(0.42, 0.78, -2.55),
    new THREE.Vector3(0.78, 0.68, -1.65),
  ]);
  const iceBarGeo = new THREE.TubeGeometry(iceBarCurve, 16, 0.036, 7, false);
  g.add(new THREE.Mesh(iceBarGeo, rescueOrangeMat));
  disposables.push(iceBarGeo);

  // Enclosed Helm Console & Tinted Windshield
  const consoleGeo = new THREE.BoxGeometry(1.15, 0.72, 0.62);
  const consoleMesh = new THREE.Mesh(consoleGeo, rescueOrangeMat);
  consoleMesh.position.set(0, 0.56, -0.35);
  const dashGeo = new THREE.PlaneGeometry(0.92, 0.28);
  const dash = new THREE.Mesh(dashGeo, pack.dashPanelMat);
  dash.position.set(0, 0.72, -0.03);
  dash.rotation.x = -0.32;
  const glassGeo = new THREE.BoxGeometry(1.12, 0.52, 0.04);
  const glass = new THREE.Mesh(glassGeo, materials.scopeGlass);
  glass.position.set(0, 1.12, -0.52);
  glass.rotation.x = 0.26;
  const roofGeo = new THREE.BoxGeometry(1.22, 0.06, 0.95);
  const roof = new THREE.Mesh(roofGeo, glacierAlumMat);
  roof.position.set(0, 1.38, -0.15);
  g.add(consoleMesh, dash, glass, roof);
  disposables.push(consoleGeo, dashGeo, glassGeo, roofGeo);

  // Navigation Lights
  const navGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const portLight = new THREE.Mesh(navGeo, pack.navRedMat);
  portLight.position.set(-0.62, 1.42, -0.58);
  const stbdLight = new THREE.Mesh(navGeo, pack.navGreenMat);
  stbdLight.position.set(0.62, 1.42, -0.58);
  g.add(portLight, stbdLight);
  disposables.push(navGeo);

  // Twin Stern Ducted Airboat Fan Shrouds + Rotating Ice Propellers
  const shroudGeo = new THREE.TorusGeometry(0.46, 0.042, 8, 22);
  const pylonGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.72, 8);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.08, 0.16, 0.02, 0.36);
  bladeShape.quadraticCurveTo(-0.06, 0.22, 0, 0);
  const propBladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.015, bevelEnabled: false });
  disposables.push(shroudGeo, pylonGeo, propBladeGeo);

  const props: THREE.Object3D[] = [];
  [-0.5, 0.5].forEach((fx) => {
    const pylon = new THREE.Mesh(pylonGeo, materials.rifleSteel);
    pylon.position.set(fx, 0.58, 2.35);
    const shroud = new THREE.Mesh(shroudGeo, rescueOrangeMat);
    shroud.position.set(fx, 1.04, 2.38);
    const hub = new THREE.Group();
    hub.position.set(fx, 1.04, 2.4);
    for (let b = 0; b < 3; b++) {
      const bm = new THREE.Mesh(propBladeGeo, materials.brassAccent);
      bm.rotation.z = (b / 3) * Math.PI * 2;
      bm.rotation.y = 0.25;
      hub.add(bm);
    }
    g.add(pylon, shroud, hub);
    props.push(hub);
  });

  return { group: g, props };
}

/**
 * Tian Shan Exclusive Free Watercraft: Bamboo River Sampan
 * Swept dark teak hull, arched woven bamboo rain canopy, and twin bamboo rowing sweeps.
 */
function buildAsianSampanModel(
  materials: MaterialLibrary,
  pack: BoatTexturePack,
  disposables: Array<{ dispose: () => void }>,
  scale = 1
): { group: THREE.Group; oars: THREE.Object3D[] } {
  const g = new THREE.Group();
  const teakHullMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c361d,
    roughness: 0.42,
    metalness: 0.06,
    clearcoat: 0.45,
  });
  const bambooCanopyMat = new THREE.MeshStandardMaterial({
    color: 0xc2a36b,
    roughness: 0.86,
    metalness: 0.02,
  });
  const lacquerRedMat = new THREE.MeshStandardMaterial({
    color: 0x99241b,
    roughness: 0.34,
    metalness: 0.14,
  });
  disposables.push(teakHullMat, bambooCanopyMat, lacquerRedMat);

  const halfLen = 2.38 * scale;
  const numStations = 22;
  const halfSamples = 9;
  const stations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1);
    const sPos = u * 2 - 1;
    const absS = Math.abs(sPos);
    const z = sPos * halfLen;
    const fullness = Math.pow(Math.max(0.08, 1 - Math.pow(absS, 2.4)), 0.56);
    const halfBeam = Math.max(0.12 * scale, 0.58 * scale * fullness);
    const rockerLift = Math.pow(absS, 2.2) * 0.22 * scale;
    const sheerLift = Math.pow(absS, 2.0) * 0.34 * scale;
    const keelY = rockerLift;
    const sheerY = 0.38 * scale + sheerLift;
    const wallT = 0.042 * scale;

    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      const xFrac = Math.sign(alpha) * Math.pow(absA, 0.72);
      const yFrac = Math.pow(absA, 2.6);
      outerPts.push([xFrac * halfBeam, THREE.MathUtils.lerp(keelY, sheerY, yFrac)]);
      innerPts.push([
        xFrac * Math.max(0.04 * scale, halfBeam - wallT),
        THREE.MathUtils.lerp(keelY + wallT * 0.9, sheerY, yFrac),
      ]);
    }
    innerPts.reverse();
    stations.push({ z, ring: [...outerPts, ...innerPts] });
  }
  const hullGeo = buildWatertightHullShellGeometry(stations);
  const hullMesh = new THREE.Mesh(hullGeo, teakHullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Lacquered Crimson Gunwale Trim + Bamboo Floor Slats
  const deckGeo = new THREE.BoxGeometry(0.76 * scale, 0.04 * scale, 2.8 * scale);
  const deck = new THREE.Mesh(deckGeo, pack.teakDeckMat);
  deck.position.set(0, 0.12 * scale, 0);
  g.add(deck);
  disposables.push(deckGeo);

  // Arched Woven Bamboo Canopy over Midship (only full size so roof-rack sampan stays sleek)
  if (scale >= 0.85) {
    const canopyGeo = new THREE.CylinderGeometry(
      0.56 * scale,
      0.56 * scale,
      1.35 * scale,
      14,
      1,
      true,
      -Math.PI * 0.42,
      Math.PI * 0.84
    );
    canopyGeo.rotateZ(Math.PI * 0.5);
    canopyGeo.rotateY(Math.PI * 0.5);
    const canopyMat2 = bambooCanopyMat.clone();
    canopyMat2.side = THREE.DoubleSide;
    const canopy = new THREE.Mesh(canopyGeo, canopyMat2);
    canopy.position.set(0, 0.44 * scale, 0.35 * scale);
    canopy.castShadow = true;
    g.add(canopy);
    disposables.push(canopyGeo, canopyMat2);

    const trimRingGeo = new THREE.TorusGeometry(0.56 * scale, 0.025 * scale, 6, 14, Math.PI * 0.84);
    for (const tz of [-0.32 * scale, 1.02 * scale]) {
      const arch = new THREE.Mesh(trimRingGeo, lacquerRedMat);
      arch.position.set(0, 0.44 * scale, tz);
      arch.rotation.z = Math.PI * 0.08;
      g.add(arch);
    }
    disposables.push(trimRingGeo);
  }

  // Twin Long Bamboo Rowing Sweeps
  const shaftGeo = new THREE.CylinderGeometry(0.018 * scale, 0.018 * scale, 1.45 * scale, 7);
  shaftGeo.rotateZ(Math.PI * 0.5);
  const bladeGeo = new THREE.BoxGeometry(0.46 * scale, 0.014 * scale, 0.13 * scale);
  disposables.push(shaftGeo, bladeGeo);

  const oars: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    const oarPivot = new THREE.Group();
    oarPivot.position.set(side * 0.54 * scale, 0.44 * scale, -0.35 * scale);
    const shaft = new THREE.Mesh(shaftGeo, bambooCanopyMat);
    shaft.position.set(side * 0.48 * scale, -0.04 * scale, 0);
    shaft.rotation.z = side * -0.28;
    const blade = new THREE.Mesh(bladeGeo, lacquerRedMat);
    blade.position.set(side * 1.12 * scale, -0.22 * scale, 0);
    blade.rotation.z = side * -0.28;
    oarPivot.add(shaft, blade);
    g.add(oarPivot);
    oars.push(oarPivot);
  });

  return { group: g, oars };
}

/**
 * Tian Shan Exclusive Heavy Vessel: Jade Dragon Jet Boat
 * Lacquered emerald-jade hull, gold pinstripe, crimson sunshade arch, and twin hydro-jet drives.
 */
function buildJadeJetBoatModel(
  materials: MaterialLibrary,
  pack: BoatTexturePack,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; props: THREE.Object3D[] } {
  const g = new THREE.Group();
  const jadeHullMat = new THREE.MeshPhysicalMaterial({
    color: 0x165e4b,
    roughness: 0.22,
    metalness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const crimsonTrimMat = new THREE.MeshStandardMaterial({
    color: 0xa6261b,
    roughness: 0.34,
    metalness: 0.16,
  });
  disposables.push(jadeHullMat, crimsonTrimMat);

  const numStations = 20;
  const halfSamples = 9;
  const stations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1);
    const z = THREE.MathUtils.lerp(-2.78, 2.45, u);
    const bowT = THREE.MathUtils.clamp(u / 0.36, 0, 1);
    const halfBeam = 0.08 + 1.02 * Math.pow(bowT, 0.56);
    const keelY = THREE.MathUtils.lerp(0.24, -0.1, Math.min(1, u * 3));
    const sheerY = 0.72 + Math.pow(Math.max(0, 1 - u * 2.2), 1.8) * 0.26;
    const wallT = 0.065;
    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      const xFrac = Math.sign(alpha) * Math.pow(absA, 0.74);
      const yFrac = Math.pow(absA, 2.2);
      outerPts.push([xFrac * halfBeam, THREE.MathUtils.lerp(keelY, sheerY, yFrac)]);
      innerPts.push([
        xFrac * Math.max(0.03, halfBeam - wallT),
        THREE.MathUtils.lerp(keelY + 0.06, sheerY, yFrac),
      ]);
    }
    innerPts.reverse();
    stations.push({ z, ring: [...outerPts, ...innerPts] });
  }
  const hullGeo = buildWatertightHullShellGeometry(stations);
  const hullMesh = new THREE.Mesh(hullGeo, jadeHullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Teak Deck Sole + Crimson/Gold Foredeck Canopy
  const deckGeo = new THREE.BoxGeometry(1.78, 0.08, 3.85);
  const deck = new THREE.Mesh(deckGeo, pack.teakDeckMat);
  deck.position.set(0, 0.2, 0.35);
  const foreGeo = new THREE.BoxGeometry(1.65, 0.08, 1.45);
  const fore = new THREE.Mesh(foreGeo, jadeHullMat);
  fore.position.set(0, 0.78, -1.55);
  const consGeo = new THREE.BoxGeometry(1.22, 0.68, 0.56);
  const cons = new THREE.Mesh(consGeo, crimsonTrimMat);
  cons.position.set(0, 0.62, -0.35);
  const dashGeo = new THREE.PlaneGeometry(0.9, 0.24);
  const dash = new THREE.Mesh(dashGeo, pack.dashPanelMat);
  dash.position.set(0, 0.78, -0.06);
  dash.rotation.x = -0.32;
  const glassGeo = new THREE.BoxGeometry(1.16, 0.44, 0.03);
  const glass = new THREE.Mesh(glassGeo, materials.scopeGlass);
  glass.position.set(0, 1.12, -0.48);
  glass.rotation.x = 0.34;
  const archGeo = new THREE.BoxGeometry(1.52, 0.07, 1.25);
  const arch = new THREE.Mesh(archGeo, crimsonTrimMat);
  arch.position.set(0, 1.88, 0.62);
  g.add(deck, fore, cons, dash, glass, arch);
  disposables.push(deckGeo, foreGeo, consGeo, dashGeo, glassGeo, archGeo);

  const postGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.18, 8);
  disposables.push(postGeo);
  for (const px of [-0.68, 0.68]) {
    for (const pz of [0.12, 1.12]) {
      const post = new THREE.Mesh(postGeo, materials.brassAccent);
      post.position.set(px, 1.28, pz);
      g.add(post);
    }
  }

  // Nav lights
  const navGeo = new THREE.SphereGeometry(0.04, 8, 8);
  const pLight = new THREE.Mesh(navGeo, pack.navRedMat);
  pLight.position.set(-0.52, 0.88, -2.1);
  const sLight = new THREE.Mesh(navGeo, pack.navGreenMat);
  sLight.position.set(0.52, 0.88, -2.1);
  g.add(pLight, sLight);
  disposables.push(navGeo);

  // Twin Gold Waterjet Nozzles & Rotating Impellers
  const nozzleGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.42, 12);
  nozzleGeo.rotateX(Math.PI * 0.5);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.05, 0.06, 0.015, 0.13);
  bladeShape.quadraticCurveTo(-0.035, 0.085, 0, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.012, bevelEnabled: false });
  disposables.push(nozzleGeo, bladeGeo);

  const props: THREE.Object3D[] = [];
  [-0.36, 0.36].forEach((mx) => {
    const noz = new THREE.Mesh(nozzleGeo, materials.rifleSteel);
    noz.position.set(mx, 0.18, 2.55);
    const hub = new THREE.Group();
    hub.position.set(mx, 0.18, 2.78);
    for (let b = 0; b < 4; b++) {
      const bm = new THREE.Mesh(bladeGeo, materials.brassAccent);
      bm.rotation.z = (b / 4) * Math.PI * 2;
      hub.add(bm);
    }
    g.add(noz, hub);
    props.push(hub);
  });

  return { group: g, props };
}

/**
 * Thunderhead Exclusive Free Watercraft: High-Prow Alpine River Drift Boat
 * Welded brushed-aluminum/cedar deep-rocker dory with flared sides, oarlock stanchions, and twin alpine sweeps.
 */
function buildAlpineDriftBoatModel(
  materials: MaterialLibrary,
  pack: BoatTexturePack,
  disposables: Array<{ dispose: () => void }>,
  scale = 1
): { group: THREE.Group; oars: THREE.Object3D[] } {
  const g = new THREE.Group();
  const hullAlumMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4956,
    roughness: 0.34,
    metalness: 0.62,
    clearcoat: 0.45,
  });
  const copperTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc27b35,
    roughness: 0.36,
    metalness: 0.64,
  });
  disposables.push(hullAlumMat, copperTrimMat);

  const halfLen = 2.42 * scale;
  const numStations = 21;
  const halfSamples = 9;
  const stations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1); // 0 bow -> 1 transom
    const sPos = u * 2 - 1;
    const z = sPos * halfLen;
    // Wide midship flare tapering into pointed bow & square drift transom
    const bowFactor = u < 0.48 ? Math.pow(u / 0.48, 0.62) : 1.0 - Math.pow((u - 0.48) / 0.52, 2.0) * 0.36;
    const halfBeam = Math.max(0.05 * scale, 0.78 * scale * bowFactor);
    const rocker = Math.pow(Math.abs(sPos), 2.1) * 0.24 * scale;
    const sheerY = 0.52 * scale + (1 - u) * 0.28 * scale + Math.pow(Math.max(0, u - 0.5), 2) * 0.18 * scale;
    const wallT = 0.05 * scale;

    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      // Flat drift-boat sole with hard flared chine sidewalls
      const xFrac = Math.sign(alpha) * (absA < 0.45 ? (absA / 0.45) * 0.62 : 0.62 + ((absA - 0.45) / 0.55) * 0.38);
      const yFrac = absA < 0.45 ? 0.04 * (absA / 0.45) : 0.04 + Math.pow((absA - 0.45) / 0.55, 0.85) * 0.96;
      outerPts.push([xFrac * halfBeam, THREE.MathUtils.lerp(rocker, sheerY, yFrac)]);
      innerPts.push([
        xFrac * Math.max(0.02 * scale, halfBeam - wallT),
        THREE.MathUtils.lerp(rocker + wallT * 1.1, sheerY, yFrac),
      ]);
    }
    innerPts.reverse();
    stations.push({ z, ring: [...outerPts, ...innerPts] });
  }
  const hullGeo = buildWatertightHullShellGeometry(stations);
  const hullMesh = new THREE.Mesh(hullGeo, hullAlumMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Teak floorboards + rower's bench + bow knee braces
  const soleGeo = new THREE.BoxGeometry(0.86 * scale, 0.05 * scale, 2.85 * scale);
  const sole = new THREE.Mesh(soleGeo, pack.teakDeckMat);
  sole.position.set(0, 0.14 * scale, 0.1 * scale);
  const benchGeo = new THREE.BoxGeometry(1.18 * scale, 0.06 * scale, 0.34 * scale);
  const bench = new THREE.Mesh(benchGeo, materials.cedarWood);
  bench.position.set(0, 0.4 * scale, -0.1 * scale);
  const bowDeckGeo = new THREE.ConeGeometry(0.45 * scale, 0.88 * scale, 6);
  bowDeckGeo.scale(1.2, 1.0, 0.32);
  bowDeckGeo.rotateX(Math.PI * 0.5);
  const bowDeck = new THREE.Mesh(bowDeckGeo, copperTrimMat);
  bowDeck.position.set(0, 0.62 * scale, -1.78 * scale);
  g.add(sole, bench, bowDeck);
  disposables.push(soleGeo, benchGeo, bowDeckGeo);

  // Twin Long Alpine Rowing Sweeps in Bronze Oarlocks
  const shaftGeo = new THREE.CylinderGeometry(0.019 * scale, 0.019 * scale, 1.55 * scale, 7);
  shaftGeo.rotateZ(Math.PI * 0.5);
  const bladeGeo = new THREE.BoxGeometry(0.5 * scale, 0.016 * scale, 0.14 * scale);
  const collarGeo = new THREE.TorusGeometry(0.036 * scale, 0.01 * scale, 6, 10);
  disposables.push(shaftGeo, bladeGeo, collarGeo);

  const oars: THREE.Object3D[] = [];
  [-1, 1].forEach((side) => {
    const oarPivot = new THREE.Group();
    oarPivot.position.set(side * 0.72 * scale, 0.56 * scale, -0.1 * scale);
    const collar = new THREE.Mesh(collarGeo, copperTrimMat);
    collar.rotation.x = Math.PI * 0.5;
    const shaft = new THREE.Mesh(shaftGeo, materials.cedarWood);
    shaft.position.set(side * 0.48 * scale, -0.04 * scale, 0);
    shaft.rotation.z = side * -0.26;
    const blade = new THREE.Mesh(bladeGeo, copperTrimMat);
    blade.position.set(side * 1.18 * scale, -0.22 * scale, 0);
    blade.rotation.z = side * -0.26;
    oarPivot.add(collar, shaft, blade);
    g.add(oarPivot);
    oars.push(oarPivot);
  });

  return { group: g, oars };
}

/**
 * Thunderhead Exclusive Heavy Vessel: Sovereign Alpine Jet Cruiser
 * Deep-V welded dark-graphite hull, enclosed armored pilothouse, gold trim, open teak aft deck, & twin jet turbines.
 */
function buildAlpineJetCruiserModel(
  materials: MaterialLibrary,
  pack: BoatTexturePack,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; props: THREE.Object3D[] } {
  const g = new THREE.Group();
  const obsidianHullMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d252e,
    roughness: 0.24,
    metalness: 0.48,
    clearcoat: 0.85,
  });
  const sovereignGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd19b38,
    roughness: 0.28,
    metalness: 0.76,
  });
  disposables.push(obsidianHullMat, sovereignGoldMat);

  const numStations = 22;
  const halfSamples = 9;
  const stations: Array<{ z: number; ring: Array<[number, number]> }> = [];
  for (let i = 0; i < numStations; i++) {
    const u = i / (numStations - 1);
    const z = THREE.MathUtils.lerp(-3.25, 2.75, u);
    const beamProfile = Math.pow(Math.sin(Math.min(1, u * 1.38) * Math.PI * 0.5), 0.72);
    const halfBeam = Math.max(0.03, 1.34 * beamProfile);
    const keelY = u < 0.3 ? THREE.MathUtils.lerp(0.42, -0.06, u / 0.3) : -0.05;
    const sheerY = THREE.MathUtils.lerp(1.12, 0.86, Math.pow(u, 0.75));
    const wallT = Math.min(halfBeam * 0.34, 0.12);

    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let k = 0; k < halfSamples; k++) {
      const alpha = (k / (halfSamples - 1)) * 2 - 1;
      const absA = Math.abs(alpha);
      const xFrac = Math.sign(alpha) * (absA < 0.65 ? (absA / 0.65) * 0.86 : 0.86 + ((absA - 0.65) / 0.35) * 0.14);
      const yFrac = absA < 0.65 ? (absA / 0.65) * 0.35 : 0.35 + Math.pow((absA - 0.65) / 0.35, 0.82) * 0.65;
      outerPts.push([xFrac * halfBeam, THREE.MathUtils.lerp(keelY, sheerY, yFrac)]);
      innerPts.push([
        xFrac * Math.max(0.01, halfBeam - wallT),
        THREE.MathUtils.lerp(keelY + 0.16, sheerY, yFrac),
      ]);
    }
    innerPts.reverse();
    stations.push({ z, ring: [...outerPts, ...innerPts] });
  }
  const hullGeo = buildWatertightHullShellGeometry(stations);
  const hullMesh = new THREE.Mesh(hullGeo, obsidianHullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  g.add(hullMesh);
  disposables.push(hullGeo);

  // Teak aft cargo deck + Armored Pilothouse Cabin + Illuminated Dash
  const soleGeo = new THREE.BoxGeometry(2.12, 0.09, 4.4);
  const sole = new THREE.Mesh(soleGeo, pack.teakDeckMat);
  sole.position.set(0, 0.24, 0.35);
  const foreGeo = new THREE.BoxGeometry(1.96, 0.1, 1.85);
  const fore = new THREE.Mesh(foreGeo, obsidianHullMat);
  fore.position.set(0, 0.92, -1.88);
  const cabinWallGeo = new THREE.BoxGeometry(1.66, 0.96, 1.48);
  const cabinBase = new THREE.Mesh(cabinWallGeo, obsidianHullMat);
  cabinBase.position.set(0, 0.78, -0.58);
  const glassGeo = new THREE.BoxGeometry(1.56, 0.56, 1.32);
  const cabinGlass = new THREE.Mesh(glassGeo, materials.scopeGlass);
  cabinGlass.position.set(0, 1.44, -0.56);
  const roofGeo = new THREE.BoxGeometry(1.78, 0.09, 1.72);
  const cabinRoof = new THREE.Mesh(roofGeo, sovereignGoldMat);
  cabinRoof.position.set(0, 1.76, -0.52);
  const dashGeo = new THREE.PlaneGeometry(1.18, 0.3);
  const dash = new THREE.Mesh(dashGeo, pack.dashPanelMat);
  dash.position.set(0, 1.24, -0.92);
  dash.rotation.x = -0.35;
  const roofLightGeo = new THREE.BoxGeometry(1.12, 0.08, 0.14);
  const roofLight = new THREE.Mesh(roofLightGeo, materials.fireGlow);
  roofLight.position.set(0, 1.84, -1.25);
  g.add(sole, fore, cabinBase, cabinGlass, cabinRoof, dash, roofLight);
  disposables.push(soleGeo, foreGeo, cabinWallGeo, glassGeo, roofGeo, dashGeo, roofLightGeo);

  // Gold Pinstripe & Bow Spotlight
  const navGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const portLight = new THREE.Mesh(navGeo, pack.navRedMat);
  portLight.position.set(-0.84, 1.82, -1.22);
  const stbdLight = new THREE.Mesh(navGeo, pack.navGreenMat);
  stbdLight.position.set(0.84, 1.82, -1.22);
  g.add(portLight, stbdLight);
  disposables.push(navGeo);

  // Twin Stern Sovereign Jet-Pump Drives
  const nozzleGeo = new THREE.CylinderGeometry(0.13, 0.17, 0.52, 12);
  nozzleGeo.rotateX(Math.PI * 0.5);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.06, 0.07, 0.018, 0.14);
  bladeShape.quadraticCurveTo(-0.04, 0.095, 0, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.014, bevelEnabled: false });
  disposables.push(nozzleGeo, bladeGeo);

  const props: THREE.Object3D[] = [];
  [-0.44, 0.44].forEach((mx) => {
    const noz = new THREE.Mesh(nozzleGeo, materials.rifleSteel);
    noz.position.set(mx, 0.18, 2.82);
    const hub = new THREE.Group();
    hub.position.set(mx, 0.18, 3.08);
    for (let b = 0; b < 4; b++) {
      const bm = new THREE.Mesh(bladeGeo, sovereignGoldMat);
      bm.rotation.z = (b / 4) * Math.PI * 2;
      hub.add(bm);
    }
    g.add(noz, hub);
    props.push(hub);
  });

  return { group: g, props };
}

/**
 * Builds the 3 Thunderhead Exclusive Rockbouncers (Crawler, Titan, Apex)
 * featuring full tubular roll-cages, exposed V8 blocks + headers, long-travel coilovers & oversized beadlocks.
 */
function buildRockbouncerModel(
  specId: VehicleSpecId,
  materials: MaterialLibrary,
  boatPack: BoatTexturePack,
  tireMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  canoeRackGroup: THREE.Group;
} {
  const g = new THREE.Group();
  const isTitan = specId === 'bouncer_titan';
  const isApex = specId === 'bouncer_apex';
  const cageColor = isApex ? 0xd99b26 : isTitan ? 0xb52b21 : 0x5c8c2a;
  const panelColor = isApex ? 0x1b1e24 : isTitan ? 0x2c2f34 : 0x736348;

  const cageMat = new THREE.MeshStandardMaterial({ color: cageColor, roughness: 0.34, metalness: 0.62 });
  const panelMat = new THREE.MeshStandardMaterial({ color: panelColor, roughness: 0.42, metalness: 0.48 });
  const coilMat = new THREE.MeshStandardMaterial({
    color: isApex ? 0xf2b729 : isTitan ? 0xd94b28 : 0x62b835,
    roughness: 0.35,
    metalness: 0.55,
  });
  disposables.push(cageMat, panelMat, coilMat);

  const { tireGeo, rimGeo, treadLugGeo } = buildOffroadWheelGeometries(disposables);
  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];

  const halfTrack = isApex ? 1.04 : isTitan ? 0.96 : 0.88;
  const frontZ = isApex ? -1.42 : isTitan ? -1.32 : -1.24;
  const rearZ = isApex ? 1.42 : isTitan ? 1.32 : 1.24;
  const tireScale = isApex ? 1.48 : isTitan ? 1.38 : 1.28;
  const wheelY = 0.39 * tireScale;

  for (const row of [
    { z: frontZ, isFront: true },
    { z: rearZ, isFront: false },
  ]) {
    for (const side of [-1, 1]) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(side * halfTrack, wheelY, row.z);

      const spinPivot = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      const rim = new THREE.Mesh(rimGeo, isApex ? cageMat : materials.brassAccent);
      spinPivot.scale.set(1.22, tireScale, tireScale);
      tire.castShadow = true;
      spinPivot.add(tire, rim);

      for (let l = 0; l < 12; l++) {
        const ang = (l / 12) * Math.PI * 2;
        const lug = new THREE.Mesh(treadLugGeo, tireMat);
        lug.position.set(0, Math.cos(ang) * 0.395, Math.sin(ang) * 0.395);
        lug.rotation.x = ang;
        spinPivot.add(lug);
      }

      steerPivot.add(spinPivot);
      g.add(steerPivot);
      wheels.push(spinPivot);
      if (row.isFront) frontSteerPivots.push(steerPivot);

      // Heavy 4-link trailing arms & long-travel bypass coilover shock towers
      const linkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.28, 0.56, row.z * 0.35),
        new THREE.Vector3(side * (halfTrack - 0.18), wheelY, row.z),
      ]);
      const linkGeo = new THREE.TubeGeometry(linkCurve, 4, 0.036, 6, false);
      const shockGeo = makeCoilShockGeo(0.76);
      const shock = new THREE.Mesh(shockGeo, coilMat);
      shock.position.set(side * (halfTrack - 0.24), wheelY + 0.04, row.z);
      shock.rotation.z = side * 0.36;
      g.add(new THREE.Mesh(linkGeo, materials.rifleSteel), shock);
      disposables.push(linkGeo, shockGeo);
    }
  }

  // Belly Skid Pan + Exposed Front/Mid V8 Engine Block & Twin Headers
  const skidGeo = makeBeveledSlab(0.92, 0.14, 2.38, 0.03);
  const skid = new THREE.Mesh(skidGeo, materials.rifleSteel);
  skid.position.set(0, 0.56, 0);
  const engineGeo = makeBeveledSlab(0.54, 0.42, 0.68, 0.03);
  const engine = new THREE.Mesh(engineGeo, materials.rifleSteel);
  engine.position.set(0, 0.88, frontZ * 0.52);
  const blowerGeo = makeBeveledSlab(0.32, 0.22, 0.42, 0.02);
  const blower = new THREE.Mesh(blowerGeo, materials.brassAccent);
  blower.position.set(0, 1.15, frontZ * 0.52);
  g.add(skid, engine, blower);
  disposables.push(skidGeo, engineGeo, blowerGeo);

  // Twin side-exit exhaust headers
  for (const side of [-1, 1]) {
    const hdrCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.28, 0.92, frontZ * 0.55),
      new THREE.Vector3(side * 0.52, 0.86, frontZ * 0.25),
      new THREE.Vector3(side * 0.54, 1.02, 0.25),
    ]);
    const hdrGeo = new THREE.TubeGeometry(hdrCurve, 8, 0.036, 7, false);
    g.add(new THREE.Mesh(hdrGeo, materials.brassAccent));
    disposables.push(hdrGeo);
  }

  // Full Tubular Steel Rockbouncer Roll-Cage Spaceframe
  const cagePaths: THREE.Vector3[][] = [
    // Port & Starboard main roof arches
    [
      new THREE.Vector3(-0.52, 0.62, frontZ - 0.18),
      new THREE.Vector3(-0.56, 1.18, frontZ * 0.58),
      new THREE.Vector3(-0.48, 1.88, -0.25),
      new THREE.Vector3(-0.46, 1.86, 0.58),
      new THREE.Vector3(-0.52, 0.78, rearZ + 0.15),
    ],
    [
      new THREE.Vector3(0.52, 0.62, frontZ - 0.18),
      new THREE.Vector3(0.56, 1.18, frontZ * 0.58),
      new THREE.Vector3(0.48, 1.88, -0.25),
      new THREE.Vector3(0.46, 1.86, 0.58),
      new THREE.Vector3(0.52, 0.78, rearZ + 0.15),
    ],
    // Front Stinger Winch Bullbar
    [
      new THREE.Vector3(-0.5, 0.62, frontZ - 0.18),
      new THREE.Vector3(-0.24, 1.06, frontZ - 0.52),
      new THREE.Vector3(0.24, 1.06, frontZ - 0.52),
      new THREE.Vector3(0.5, 0.62, frontZ - 0.18),
    ],
    // Roof Crossbars & Hood Frame
    [new THREE.Vector3(-0.48, 1.88, -0.25), new THREE.Vector3(0.48, 1.88, -0.25)],
    [new THREE.Vector3(-0.46, 1.86, 0.58), new THREE.Vector3(0.46, 1.86, 0.58)],
    [new THREE.Vector3(-0.56, 1.18, frontZ * 0.58), new THREE.Vector3(0.56, 1.18, frontZ * 0.58)],
    [new THREE.Vector3(-0.52, 0.78, rearZ + 0.15), new THREE.Vector3(0.52, 0.78, rearZ + 0.15)],
  ];
  for (const pts of cagePaths) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(4, pts.length * 4), 0.044, 7, false);
    const mesh = new THREE.Mesh(tubeGeo, cageMat);
    mesh.castShadow = true;
    g.add(mesh);
    disposables.push(tubeGeo);
  }

  // Side Aluminum Rock-Panels, Bucket Seats, & Rear Cargo Tray
  for (const side of [-1, 1]) {
    const panGeo = makeBeveledSlab(0.05, 0.44, 1.38, 0.01);
    const pan = new THREE.Mesh(panGeo, panelMat);
    pan.position.set(side * 0.52, 0.86, 0.05);
    g.add(pan);
    disposables.push(panGeo);
  }
  const seatGeo = makeBeveledSlab(0.92, 0.58, 0.52, 0.04);
  const seat = new THREE.Mesh(seatGeo, materials.leatherMat);
  seat.position.set(0, 0.92, 0.06);
  const wheelGeo = new THREE.TorusGeometry(0.15, 0.022, 8, 14);
  const wheel = new THREE.Mesh(wheelGeo, materials.rifleSteel);
  wheel.position.set(-0.24, 1.24, -0.35);
  wheel.rotation.x = -0.35;
  const trayGeo = makeBeveledSlab(0.96, 0.08, 1.12, 0.015);
  const tray = new THREE.Mesh(trayGeo, panelMat);
  tray.position.set(0, 1.02, rearZ * 0.68);
  const lightBarGeo = makeBeveledSlab(0.94, 0.09, 0.11, 0.015);
  const lightBar = new THREE.Mesh(lightBarGeo, materials.fireGlow);
  lightBar.position.set(0, 1.94, -0.25);
  g.add(seat, wheel, tray, lightBar);
  disposables.push(seatGeo, wheelGeo, trayGeo, lightBarGeo);

  // Apex Twin Rear Radiator Cooling Fans
  if (isApex) {
    const radGeo = makeBeveledSlab(0.84, 0.46, 0.14, 0.02);
    const rad = new THREE.Mesh(radGeo, materials.rifleSteel);
    rad.position.set(0, 1.48, 0.85);
    rad.rotation.x = -0.45;
    g.add(rad);
    disposables.push(radGeo);
  }

  const canoeRackGroup = new THREE.Group();
  const boatRes = buildAlpineDriftBoatModel(materials, boatPack, disposables, 0.55);
  boatRes.group.rotation.y = Math.PI * 0.5;
  canoeRackGroup.add(boatRes.group);
  canoeRackGroup.position.set(0, 1.94, 0.25);
  g.add(canoeRackGroup);

  return { group: g, wheels, frontSteerPivots, canoeRackGroup };
}

/** Realistic 3D Man-Made Land Vehicles: Timberline ATVs/UTV, Yukon Snowcat/Hauler, Tian Shan Rovers, & Alpine ATV/Truck */
function buildLandVehicleModel(
  specId: VehicleSpecId,
  materials: MaterialLibrary,
  boatPack: BoatTexturePack,
  bodyMat: THREE.Material,
  tireMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  canoeRackGroup: THREE.Group;
} {
  const g = new THREE.Group();
  const isUtv = specId === 'utv_6x6';
  const isPro = specId === 'atv_pro';
  const isYukonQuad = specId === 'yukon_quad';
  const isYukonSnowcat = specId === 'yukon_snowcat';
  const isYukonHauler = specId === 'yukon_hauler';
  const isSteppeBuggy = specId === 'steppe_buggy';
  const isSilkCruiser = specId === 'silk_road_cruiser';
  const isTianShanSnowcat = specId === 'tian_shan_snowcat';
  const isHimalayan6x6 = specId === 'himalayan_6x6';
  const isSnowcat = isYukonSnowcat || isTianShanSnowcat;
  const isHauler = isYukonHauler;
  const isAlpineAtv = specId === 'alpine_atv';
  const isAlpineTruck = specId === 'alpine_truck';
  const isLargeCab =
    isUtv ||
    isSnowcat ||
    isHauler ||
    isSteppeBuggy ||
    isSilkCruiser ||
    isHimalayan6x6 ||
    isAlpineTruck;
  const isYukonVeh = isYukonQuad || isYukonSnowcat || isYukonHauler;
  const isTianShanVeh =
    isSteppeBuggy || isSilkCruiser || isTianShanSnowcat || isHimalayan6x6;
  const isThunderheadVeh = isAlpineAtv || isAlpineTruck;
  const { tireGeo, rimGeo, treadLugGeo } = buildOffroadWheelGeometries(disposables);

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];

  // Triangular Track Pod & Snow-Ski Geometries for Yukon Vehicles
  const trackShape = new THREE.Shape();
  trackShape.moveTo(-0.48, -0.22);
  trackShape.lineTo(0.48, -0.22);
  trackShape.lineTo(0.32, 0.24);
  trackShape.lineTo(-0.32, 0.24);
  trackShape.closePath();
  const trackPodGeo = new THREE.ExtrudeGeometry(trackShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  trackPodGeo.translate(0, 0, -0.12);
  trackPodGeo.rotateY(Math.PI / 2);

  const skiGeo = new THREE.BoxGeometry(0.28, 0.05, 1.15);
  const skiTipGeo = new THREE.BoxGeometry(0.28, 0.05, 0.34);
  disposables.push(trackPodGeo, skiGeo, skiTipGeo);

  const wheelRows = isHauler
    ? [
        { z: -1.32, isFront: true, track: false, ski: false },
        { z: -0.44, isFront: true, track: false, ski: false },
        { z: 0.44, isFront: false, track: false, ski: false },
        { z: 1.32, isFront: false, track: false, ski: false },
      ]
    : isTianShanSnowcat
      ? [
          { z: -1.16, isFront: true, track: true, ski: false },
          { z: 0.88, isFront: false, track: true, ski: false },
        ]
      : isYukonSnowcat
        ? [
            { z: -1.24, isFront: true, track: false, ski: true },
            { z: 0.85, isFront: false, track: true, ski: false },
          ]
        : isUtv || isHimalayan6x6
          ? [
              { z: -1.16, isFront: true, track: false, ski: false },
              { z: 0.36, isFront: false, track: false, ski: false },
              { z: 1.24, isFront: false, track: false, ski: false },
            ]
          : isSteppeBuggy || isSilkCruiser || isAlpineTruck
            ? [
                { z: -1.14, isFront: true, track: false, ski: false },
                { z: 1.04, isFront: false, track: false, ski: false },
              ]
            : [
                { z: -0.82, isFront: true, track: isYukonQuad, ski: false },
                { z: 0.82, isFront: false, track: isYukonQuad, ski: false },
              ];
  const halfTrack = isLargeCab ? 0.8 : isPro || isYukonQuad || isAlpineAtv ? 0.68 : 0.58;
  const wheelY = isHauler || isHimalayan6x6 || isAlpineTruck ? 0.46 : isLargeCab ? 0.41 : 0.38;

  for (const row of wheelRows) {
    for (const side of [-1, 1]) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(side * halfTrack, wheelY, row.z);

      if (row.ski) {
        const runner = new THREE.Mesh(skiGeo, materials.rifleSteel);
        runner.position.y = -0.22;
        const tip = new THREE.Mesh(skiTipGeo, bodyMat);
        tip.position.set(0, -0.14, -0.68);
        tip.rotation.x = 0.55;
        const strut = new THREE.Mesh(makeCoilShockGeo(0.32), materials.brassAccent);
        strut.position.set(0, -0.18, 0);
        steerPivot.add(runner, tip, strut);
        g.add(steerPivot);
        frontSteerPivots.push(steerPivot);
        disposables.push(strut.geometry);
        continue;
      }

      if (row.track) {
        const pod = new THREE.Mesh(trackPodGeo, tireMat);
        if (isSnowcat) pod.scale.set(1.35, 1.35, 1.75);
        pod.castShadow = true;
        const bogieHub = new THREE.Mesh(rimGeo, materials.brassAccent);
        bogieHub.scale.setScalar(0.75);
        steerPivot.add(pod, bogieHub);
        g.add(steerPivot);
        if (row.isFront) frontSteerPivots.push(steerPivot);
        continue;
      }

      const spinPivot = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      const rim = new THREE.Mesh(
        rimGeo,
        isPro || isLargeCab ? materials.brassAccent : materials.rifleSteel
      );
      if (isHauler) spinPivot.scale.setScalar(1.16);
      else if (isUtv) spinPivot.scale.setScalar(1.09);
      else if (isPro) spinPivot.scale.setScalar(1.05);
      tire.castShadow = true;
      spinPivot.add(tire, rim);

      // Radial sculpted mud-terrain tread lugs around outer circumference
      for (let l = 0; l < 10; l++) {
        const ang = (l / 10) * Math.PI * 2;
        const lug = new THREE.Mesh(treadLugGeo, tireMat);
        lug.position.set(0, Math.cos(ang) * 0.39, Math.sin(ang) * 0.39);
        lug.rotation.x = ang;
        spinPivot.add(lug);
      }

      steerPivot.add(spinPivot);
      g.add(steerPivot);
      wheels.push(spinPivot);
      if (row.isFront) frontSteerPivots.push(steerPivot);

      // Tubular Steel Suspension A-Arm & Helical Coil-Over Shock Strut connecting hub to frame
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, wheelY + 0.04, row.z),
        new THREE.Vector3(side * (halfTrack - 0.14), wheelY - 0.02, row.z),
      ]);
      const armGeo = new THREE.TubeGeometry(armCurve, 4, 0.026, 6, false);
      g.add(new THREE.Mesh(armGeo, materials.rifleSteel));
      disposables.push(armGeo);

      const shockGeo = makeCoilShockGeo(0.36);
      const shock = new THREE.Mesh(shockGeo, isPro || isLargeCab ? materials.brassAccent : materials.clothButcher);
      shock.position.set(side * (halfTrack - 0.2), wheelY, row.z);
      shock.rotation.z = side * 0.38;
      g.add(shock);
      disposables.push(shockGeo);
    }
  }

  // Tubular Steel Ladder Frame Rails (Left & Right longitudinal rails + crossmembers)
  const frameLenHalf = isLargeCab ? 1.56 : 1.02;
  for (const side of [-1, 1]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.26, 0.46, -frameLenHalf),
      new THREE.Vector3(side * 0.26, 0.42, 0),
      new THREE.Vector3(side * 0.26, 0.48, frameLenHalf),
    ]);
    const railGeo = new THREE.TubeGeometry(railCurve, 8, 0.042, 7, false);
    const rail = new THREE.Mesh(railGeo, materials.rifleSteel);
    rail.castShadow = true;
    g.add(rail);
    disposables.push(railGeo);
  }

  // Exhaust Pipe & Lathe Muffler Canister
  const exhaustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.56, -0.1),
    new THREE.Vector3(0.28, 0.58, 0.45),
    new THREE.Vector3(0.3, 0.64, frameLenHalf - 0.12),
  ]);
  const exhaustGeo = new THREE.TubeGeometry(exhaustCurve, 8, 0.028, 6, false);
  const mufflerGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.065, 0.04),
      new THREE.Vector2(0.068, 0.34),
      new THREE.Vector2(0.032, 0.38),
      new THREE.Vector2(0.032, 0.44),
    ],
    10
  );
  mufflerGeo.rotateX(Math.PI / 2);
  const muffler = new THREE.Mesh(mufflerGeo, materials.rifleSteel);
  muffler.position.set(0.3, 0.64, frameLenHalf - 0.34);
  g.add(new THREE.Mesh(exhaustGeo, materials.rifleSteel), muffler);
  disposables.push(exhaustGeo, mufflerGeo);

  // Sculpted Round Brass-Bezel Headlamps
  const lampBezelGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, -0.05),
      new THREE.Vector2(0.078, -0.02),
      new THREE.Vector2(0.088, 0.06),
      new THREE.Vector2(0.068, 0.06),
      new THREE.Vector2(0, 0.05),
    ],
    12
  );
  lampBezelGeo.rotateX(-Math.PI / 2);
  const lampLensGeo = new THREE.CircleGeometry(0.066, 12);
  lampLensGeo.rotateY(Math.PI);
  disposables.push(lampBezelGeo, lampLensGeo);

  if (isLargeCab) {
    // =====================================================================
    // 6x6 UTV / POLAR SNOWCAT / 8x8 ARCTIC HAULER: Sculpted Cab, Hood & Bed
    // =====================================================================
    // Side-Profile Extruded Front Hood, Cowl & Flared Front Wheel Arches
    const cabBodySide = new THREE.Shape();
    cabBodySide.moveTo(-1.54, 0.52);
    cabBodySide.lineTo(-1.46, 0.94); // Sloped hood nose
    cabBodySide.quadraticCurveTo(-1.12, 1.06, -0.78, 1.08); // Hood crown & cowl
    cabBodySide.lineTo(-0.62, 0.62); // Cabin step-in footwell
    cabBodySide.lineTo(0.18, 0.62); // Cabin floor sill
    cabBodySide.lineTo(0.24, 1.04); // Rear cab bulkhead
    cabBodySide.lineTo(0.24, 0.48);
    cabBodySide.lineTo(-0.56, 0.48);
    // Front wheel well arch cutout
    cabBodySide.quadraticCurveTo(-1.16, 0.94, -1.54, 0.52);
    const cabBodyGeo = new THREE.ExtrudeGeometry(cabBodySide, {
      depth: 1.38,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    cabBodyGeo.rotateY(-Math.PI / 2);
    cabBodyGeo.translate(0.69, 0, 0);
    const cabBody = new THREE.Mesh(cabBodyGeo, bodyMat);
    cabBody.castShadow = true;
    cabBody.receiveShadow = true;
    g.add(cabBody);
    disposables.push(cabBodyGeo);

    // Flared Wheel Fender Arches (Front & Tandem Rear)
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.14, -0.44),
      new THREE.Vector3(0, 0.24, -0.32),
      new THREE.Vector3(0, 0.34, 0),
      new THREE.Vector3(0, 0.24, 0.32),
      new THREE.Vector3(0, -0.14, 0.44),
    ]);
    const flareGeo = new THREE.TubeGeometry(archCurve, 10, 0.085, 7, false);
    flareGeo.scale(1.6, 1.0, 1.0);
    disposables.push(flareGeo);
    for (const wz of [-1.16, 0.36, 1.24]) {
      for (const side of [-1, 1]) {
        const flare = new THREE.Mesh(flareGeo, materials.rifleSteel);
        flare.position.set(side * 0.74, 0.66, wz);
        g.add(flare);
      }
    }

    // Slatted Truck Radiator Grille & Steel Bull-Bar + Skid Plate
    const grilleFrameCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.48, 0.62, -1.56),
      new THREE.Vector3(-0.48, 0.92, -1.52),
      new THREE.Vector3(0.48, 0.92, -1.52),
      new THREE.Vector3(0.48, 0.62, -1.56),
      new THREE.Vector3(-0.48, 0.62, -1.56),
    ]);
    const grilleGeo = new THREE.TubeGeometry(grilleFrameCurve, 12, 0.025, 6, false);
    g.add(new THREE.Mesh(grilleGeo, materials.rifleSteel));
    disposables.push(grilleGeo);

    const bullCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.74, 0.56, -1.6),
      new THREE.Vector3(-0.46, 0.94, -1.66),
      new THREE.Vector3(0.46, 0.94, -1.66),
      new THREE.Vector3(0.74, 0.56, -1.6),
    ]);
    const bullGeo = new THREE.TubeGeometry(bullCurve, 10, 0.038, 7, false);
    g.add(new THREE.Mesh(bullGeo, materials.rifleSteel));
    disposables.push(bullGeo);

    for (const lx of [-0.52, 0.52]) {
      const bezel = new THREE.Mesh(lampBezelGeo, materials.brassAccent);
      bezel.position.set(lx, 0.84, -1.52);
      const lens = new THREE.Mesh(lampLensGeo, materials.fireGlow);
      lens.position.set(lx, 0.84, -1.58);
      g.add(bezel, lens);
    }

    // Contoured Dual-Bolstered Bench Seat + Steering Wheel
    const seatSide = new THREE.Shape();
    seatSide.moveTo(-0.26, 0);
    seatSide.lineTo(0.24, 0);
    seatSide.lineTo(0.32, 0.54);
    seatSide.quadraticCurveTo(0.32, 0.68, 0.22, 0.7);
    seatSide.lineTo(0.14, 0.22);
    seatSide.lineTo(-0.24, 0.22);
    seatSide.quadraticCurveTo(-0.32, 0.12, -0.26, 0);
    const seatGeo = new THREE.ExtrudeGeometry(seatSide, {
      depth: 1.18,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    seatGeo.rotateY(-Math.PI / 2);
    seatGeo.translate(0.59, 0.64, -0.14);
    const steerWheelGeo = new THREE.TorusGeometry(0.16, 0.022, 8, 16);
    const steerWheel = new THREE.Mesh(steerWheelGeo, materials.rifleSteel);
    steerWheel.position.set(-0.34, 1.16, -0.52);
    steerWheel.rotation.x = -0.45;
    g.add(new THREE.Mesh(seatGeo, materials.leatherMat), steerWheel);
    disposables.push(seatGeo, steerWheelGeo);

    // Panoramic Tinted Windshield + Tubular ROPS Roll Cage + Canvas Canopy Roof
    const wsShape = new THREE.Shape();
    wsShape.moveTo(-0.6, 0);
    wsShape.lineTo(0.6, 0);
    wsShape.lineTo(0.54, 0.52);
    wsShape.lineTo(-0.54, 0.52);
    wsShape.closePath();
    const wsGeo = new THREE.ExtrudeGeometry(wsShape, { depth: 0.025, bevelEnabled: false });
    const ws = new THREE.Mesh(wsGeo, materials.scopeGlass);
    ws.position.set(0, 1.08, -0.68);
    ws.rotation.x = 0.34;
    g.add(ws);
    disposables.push(wsGeo);

    for (const sx of [-0.64, 0.64]) {
      const cageCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.96, -0.74),
        new THREE.Vector3(sx, 1.72, -0.36),
        new THREE.Vector3(sx, 1.72, 0.32),
        new THREE.Vector3(sx, 1.0, 0.34),
      ]);
      const cageGeo = new THREE.TubeGeometry(cageCurve, 12, 0.038, 7, false);
      const cage = new THREE.Mesh(cageGeo, materials.rifleSteel);
      cage.castShadow = true;
      g.add(cage);
      disposables.push(cageGeo);
    }

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.68, -0.44);
    roofShape.lineTo(0.68, -0.44);
    roofShape.lineTo(0.68, 0.38);
    roofShape.lineTo(-0.68, 0.38);
    roofShape.closePath();
    const canopyGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    canopyGeo.rotateX(-Math.PI / 2);
    const canopy = new THREE.Mesh(canopyGeo, materials.canvasTent);
    canopy.position.set(0, 1.73, -0.02);
    g.add(canopy);
    disposables.push(canopyGeo);

    // Open Stake-Side Cedar Truck Cargo Bed (Hollow Bed Floor + Side Walls + Stake Rails + Tailgate)
    const bedDeckShape = new THREE.Shape();
    bedDeckShape.moveTo(-0.68, -0.64);
    bedDeckShape.lineTo(0.68, -0.64);
    bedDeckShape.lineTo(0.68, 0.68);
    bedDeckShape.lineTo(-0.68, 0.68);
    bedDeckShape.closePath();
    const bedFloorGeo = new THREE.ExtrudeGeometry(bedDeckShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 1,
    });
    bedFloorGeo.rotateX(-Math.PI / 2);
    const bedFloor = new THREE.Mesh(bedFloorGeo, materials.cedarWood);
    bedFloor.position.set(0, 0.86, 0.94);
    g.add(bedFloor);
    disposables.push(bedFloorGeo);

    // Side & Rear Tubular Stake Rails around Truck Bed
    const bedRailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.66, 1.18, 0.32),
      new THREE.Vector3(-0.66, 1.18, 1.6),
      new THREE.Vector3(0.66, 1.18, 1.6),
      new THREE.Vector3(0.66, 1.18, 0.32),
    ]);
    const bedRailGeo = new THREE.TubeGeometry(bedRailCurve, 14, 0.028, 6, false);
    const bedLowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.66, 1.0, 0.32),
      new THREE.Vector3(-0.66, 1.0, 1.6),
      new THREE.Vector3(0.66, 1.0, 1.6),
      new THREE.Vector3(0.66, 1.0, 0.32),
    ]);
    const bedLowerGeo = new THREE.TubeGeometry(bedLowerCurve, 14, 0.024, 6, false);
    g.add(new THREE.Mesh(bedRailGeo, materials.cedarWood), new THREE.Mesh(bedLowerGeo, materials.cedarWood));
    disposables.push(bedRailGeo, bedLowerGeo);

    // Snowcat Front V-Plow Blade & Amber Roof Expedition Beacon + Silk Road Spare Wheel / Steppe Buggy Lightbar
    if (isSnowcat) {
      const plowLeft = new THREE.BoxGeometry(0.95, 0.42, 0.08);
      const plL = new THREE.Mesh(plowLeft, materials.brassAccent);
      plL.position.set(-0.42, 0.44, -1.86);
      plL.rotation.y = 0.28;
      const plR = new THREE.Mesh(plowLeft, materials.brassAccent);
      plR.position.set(0.42, 0.44, -1.86);
      plR.rotation.y = -0.28;
      g.add(plL, plR);
      disposables.push(plowLeft);
    }
    if (isSilkCruiser || isHimalayan6x6 || isAlpineTruck) {
      // Overland safari/alpine spare wheel mounted on tailgate + roof amber beacon
      const spareTire = new THREE.Mesh(tireGeo, tireMat);
      spareTire.rotation.y = Math.PI / 2;
      spareTire.scale.setScalar(0.85);
      spareTire.position.set(0, 1.15, 1.66);
      const spareRim = new THREE.Mesh(rimGeo, materials.brassAccent);
      spareRim.rotation.y = Math.PI / 2;
      spareRim.scale.setScalar(0.85);
      spareRim.position.set(0, 1.15, 1.66);
      g.add(spareTire, spareRim);
    }
    if (isSnowcat || isHauler || isSteppeBuggy || isSilkCruiser || isHimalayan6x6 || isAlpineTruck) {
      const beaconGeo = new THREE.BoxGeometry(0.84, 0.07, 0.12);
      const beacon = new THREE.Mesh(beaconGeo, materials.fireGlow);
      beacon.position.set(0, 1.81, -0.34);
      g.add(beacon);
      disposables.push(beaconGeo);
    }
  } else {
    // =====================================================================
    // TRAILBLAZER 400 & TIMBERLINE 700 PRO ATV: Sculpted Fenders, Tank & Rack
    // =====================================================================
    // Continuous Contoured ATV Side Bodywork (Front Fender -> Fuel Tank -> Recessed Footwell -> Rear Fender)
    const atvSide = new THREE.Shape();
    atvSide.moveTo(-1.12, 0.68);
    atvSide.quadraticCurveTo(-1.05, 0.96, -0.58, 1.0); // Front nose & flared fender
    atvSide.quadraticCurveTo(-0.34, 1.08, -0.18, 1.08); // Raised fuel tank shroud
    atvSide.lineTo(-0.1, 0.88); // Saddle recess
    atvSide.lineTo(0.45, 0.92); // Under-seat cowl
    atvSide.quadraticCurveTo(0.86, 0.98, 1.08, 0.84); // Rear fender flare
    atvSide.lineTo(1.06, 0.72);
    atvSide.quadraticCurveTo(0.75, 0.84, 0.5, 0.56); // Rear wheel arch
    atvSide.lineTo(-0.48, 0.56); // Deep footwell floor
    atvSide.quadraticCurveTo(-0.74, 0.86, -1.12, 0.68); // Front wheel arch
    const atvBodyGeo = new THREE.ExtrudeGeometry(atvSide, {
      depth: 0.96,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    atvBodyGeo.rotateY(-Math.PI / 2);
    atvBodyGeo.translate(0.48, 0, 0);
    const atvBody = new THREE.Mesh(atvBodyGeo, bodyMat);
    atvBody.castShadow = true;
    atvBody.receiveShadow = true;
    g.add(atvBody);
    disposables.push(atvBodyGeo);

    // Ergonomically Contoured Stitched Leather Straddle Saddle
    const saddleSide = new THREE.Shape();
    saddleSide.moveTo(-0.24, 0);
    saddleSide.quadraticCurveTo(-0.18, 0.14, 0.05, 0.12);
    saddleSide.quadraticCurveTo(0.32, 0.13, 0.44, 0.2);
    saddleSide.lineTo(0.42, 0.02);
    saddleSide.lineTo(-0.22, -0.04);
    saddleSide.closePath();
    const saddleGeo = new THREE.ExtrudeGeometry(saddleSide, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    saddleGeo.rotateY(-Math.PI / 2);
    saddleGeo.translate(0.17, 0.92, 0.08);
    g.add(new THREE.Mesh(saddleGeo, materials.leatherMat));
    disposables.push(saddleGeo);

    // Front Steel Bull-Bar + Tubular Handlebars + Grips + Headlamps
    const bullCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.54, 0.58, -1.16),
      new THREE.Vector3(-0.38, 0.88, -1.2),
      new THREE.Vector3(0.38, 0.88, -1.2),
      new THREE.Vector3(0.54, 0.58, -1.16),
    ]);
    const bullGeo = new THREE.TubeGeometry(bullCurve, 10, 0.032, 7, false);
    const hbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 1.24, -0.32),
      new THREE.Vector3(-0.18, 1.18, -0.4),
      new THREE.Vector3(0, 1.06, -0.44),
      new THREE.Vector3(0.18, 1.18, -0.4),
      new THREE.Vector3(0.44, 1.24, -0.32),
    ]);
    const hbGeo = new THREE.TubeGeometry(hbCurve, 10, 0.024, 6, false);
    g.add(new THREE.Mesh(bullGeo, materials.rifleSteel), new THREE.Mesh(hbGeo, materials.rifleSteel));
    disposables.push(bullGeo, hbGeo);

    // Rubber Handgrips
    const gripGeo = new THREE.LatheGeometry(
      [new THREE.Vector2(0.025, 0), new THREE.Vector2(0.036, 0.015), new THREE.Vector2(0.034, 0.12), new THREE.Vector2(0.024, 0.13)],
      8
    );
    gripGeo.rotateZ(Math.PI / 2);
    disposables.push(gripGeo);
    for (const side of [-1, 1]) {
      const grip = new THREE.Mesh(gripGeo, tireMat);
      grip.position.set(side * 0.34, 1.24, -0.32);
      g.add(grip);
    }

    for (const lx of [-0.3, 0.3]) {
      const bezel = new THREE.Mesh(lampBezelGeo, materials.brassAccent);
      bezel.position.set(lx, 0.9, -1.04);
      const lens = new THREE.Mesh(lampLensGeo, materials.fireGlow);
      lens.position.set(lx, 0.9, -1.1);
      g.add(bezel, lens);
    }

    // Tubular Steel Rear Cargo Rack (Perimeter Frame + Cross Bars, not a Box!)
    const rackPerim = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 1.02, 0.48),
      new THREE.Vector3(0.44, 1.02, 0.48),
      new THREE.Vector3(0.44, 1.02, 1.06),
      new THREE.Vector3(-0.44, 1.02, 1.06),
      new THREE.Vector3(-0.44, 1.02, 0.48),
    ]);
    const rackTubeGeo = new THREE.TubeGeometry(rackPerim, 14, 0.024, 6, false);
    g.add(new THREE.Mesh(rackTubeGeo, materials.rifleSteel));
    disposables.push(rackTubeGeo);
    for (const rz of [0.64, 0.88]) {
      const crossCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.44, 1.02, rz),
        new THREE.Vector3(0.44, 1.02, rz),
      ]);
      const cGeo = new THREE.TubeGeometry(crossCurve, 3, 0.018, 6, false);
      g.add(new THREE.Mesh(cGeo, materials.rifleSteel));
      disposables.push(cGeo);
    }

    // Timberline 700 Pro, Yukon Tracked Quad, & Alpine ATV Front Utility Rack
    if (isPro || isYukonQuad || isAlpineAtv) {
      const fRackPerim = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.42, 1.03, -1.04),
        new THREE.Vector3(0.42, 1.03, -1.04),
        new THREE.Vector3(0.42, 1.03, -0.58),
        new THREE.Vector3(-0.42, 1.03, -0.58),
        new THREE.Vector3(-0.42, 1.03, -1.04),
      ]);
      const fRackGeo = new THREE.TubeGeometry(fRackPerim, 14, 0.022, 6, false);
      g.add(new THREE.Mesh(fRackGeo, materials.rifleSteel));
      disposables.push(fRackGeo);
    }
  }

  // Free Cedar Canoe (Timberline), Arctic Kayak (Yukon Divide), Bamboo Sampan (Tian Shan), or Drift Boat (Thunderhead)
  const canoeRackGroup = new THREE.Group();
  const canoeRes = isThunderheadVeh
    ? buildAlpineDriftBoatModel(materials, boatPack, disposables, isLargeCab ? 0.6 : 0.52)
    : isYukonVeh
      ? buildArcticKayakModel(materials, boatPack, disposables, isLargeCab ? 0.62 : 0.54)
      : isTianShanVeh
        ? buildAsianSampanModel(materials, boatPack, disposables, isLargeCab ? 0.6 : 0.52)
        : buildSculptedCanoeModel(
            materials,
            boatPack.cedarHullMat,
            boatPack.caneSeatMat,
            disposables,
            isLargeCab ? 0.64 : 0.56
          );
  canoeRes.group.rotation.y = Math.PI * 0.5;
  canoeRackGroup.add(canoeRes.group);
  canoeRackGroup.position.set(0, isLargeCab ? 1.78 : 1.08, isLargeCab ? 0.14 : 0.78);
  g.add(canoeRackGroup);

  return { group: g, wheels, frontSteerPivots, canoeRackGroup };
}

export function createVehicleSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  createCarcassModel: CarcassModelFactory,
  reserveId: ReserveId = 'timberline'
): VehicleSystem {
  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';
  const isThunderhead = reserveId === 'thunderhead_peaks';
  const activePlayableRadius = getPlayableRadius(reserveId);
  const camp = getCampCoords(reserveId);
  const root = new THREE.Group();
  const vehicles: VehicleInstance[] = [];
  const droppedItems: DroppedWorldItem[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const boatPack = createBoatTexturePack(disposables);
  const atvGreenMat = new THREE.MeshStandardMaterial({ color: 0x364d32, roughness: 0.44, metalness: 0.28 });
  const atvTanMat = new THREE.MeshStandardMaterial({ color: 0x7a6544, roughness: 0.4, metalness: 0.32 });
  const utvCamoMat = new THREE.MeshStandardMaterial({ color: 0x454f34, roughness: 0.46, metalness: 0.28 });
  const yukonFrostMat = new THREE.MeshStandardMaterial({ color: 0xdbe5ec, roughness: 0.36, metalness: 0.22 });
  const yukonOrangeMat = new THREE.MeshStandardMaterial({ color: 0xd65f24, roughness: 0.38, metalness: 0.25 });
  const yukonSlateMat = new THREE.MeshStandardMaterial({ color: 0x384958, roughness: 0.42, metalness: 0.34 });
  const tianGoldSandMat = new THREE.MeshStandardMaterial({ color: 0xc2934b, roughness: 0.38, metalness: 0.3 });
  const tianSilkOliveMat = new THREE.MeshStandardMaterial({ color: 0x3b5241, roughness: 0.4, metalness: 0.28 });
  const tianCrimsonMat = new THREE.MeshStandardMaterial({ color: 0x992e22, roughness: 0.36, metalness: 0.26 });
  const tianJadeSlateMat = new THREE.MeshStandardMaterial({ color: 0x2a4540, roughness: 0.42, metalness: 0.34 });
  const alpineCopperMat = new THREE.MeshStandardMaterial({ color: 0x94522e, roughness: 0.4, metalness: 0.38 });
  const alpineObsidianMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.36, metalness: 0.44 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1b, roughness: 0.94, metalness: 0.04 });
  disposables.push(
    atvGreenMat,
    atvTanMat,
    utvCamoMat,
    yukonFrostMat,
    yukonOrangeMat,
    yukonSlateMat,
    tianGoldSandMat,
    tianSilkOliveMat,
    tianCrimsonMat,
    tianJadeSlateMat,
    alpineCopperMat,
    alpineObsidianMat,
    tireMat
  );

  let nextVehId = 1;

  const createVehicleInstance = (
    specId: VehicleSpecId,
    x: number,
    z: number,
    heading: number,
    dockHome: { x: number; z: number; heading: number } | null = null
  ): VehicleInstance => {
    const spec = VEHICLE_CATALOG[specId];
    const group = new THREE.Group();
    const cargoVisualGroup = new THREE.Group();
    let wheels: THREE.Object3D[] = [];
    let frontSteerPivots: THREE.Object3D[] = [];
    let animParts: THREE.Object3D[] = [];
    let canoeRackGroup: THREE.Group | null = null;
    let amphibiousParts: AmphibiousRigParts | null = null;

    if (specId === 'paddle_boat') {
      const built = buildSculptedCanoeModel(materials, boatPack.cedarHullMat, boatPack.caneSeatMat, disposables, 1.0);
      group.add(built.group);
      animParts = built.oars;
      cargoVisualGroup.position.set(0, 0.22, 0);
    } else if (specId === 'arctic_kayak') {
      const built = buildArcticKayakModel(materials, boatPack, disposables, 1.0);
      group.add(built.group);
      animParts = built.oars;
      cargoVisualGroup.position.set(0, 0.22, 0);
    } else if (specId === 'asian_sampan') {
      const built = buildAsianSampanModel(materials, boatPack, disposables, 1.0);
      group.add(built.group);
      animParts = built.oars;
      cargoVisualGroup.position.set(0, 0.2, -0.35);
    } else if (specId === 'alpine_drift_boat') {
      const built = buildAlpineDriftBoatModel(materials, boatPack, disposables, 1.0);
      group.add(built.group);
      animParts = built.oars;
      cargoVisualGroup.position.set(0, 0.22, 0.35);
    } else if (specId === 'motor_boat') {
      const built = buildMotorBoatModel(materials, boatPack, disposables);
      group.add(built.group);
      animParts = built.props;
      cargoVisualGroup.position.set(0, 0.38, 1.15);
    } else if (specId === 'glacier_skiff') {
      const built = buildGlacierSkiffModel(materials, boatPack, disposables);
      group.add(built.group);
      animParts = built.props;
      cargoVisualGroup.position.set(0, 0.36, 1.05);
    } else if (specId === 'jade_jet_boat') {
      const built = buildJadeJetBoatModel(materials, boatPack, disposables);
      group.add(built.group);
      animParts = built.props;
      cargoVisualGroup.position.set(0, 0.36, 1.05);
    } else if (specId === 'alpine_jet_cruiser') {
      const built = buildAlpineJetCruiserModel(materials, boatPack, disposables);
      group.add(built.group);
      animParts = built.props;
      cargoVisualGroup.position.set(0, 0.36, 1.25);
    } else if (spec.kind === 'amphibious') {
      const built = buildAmphibiousVehicleModel(specId, materials, tireMat, disposables);
      group.add(built.group);
      amphibiousParts = built.rig;
      wheels = built.rig.wheels;
      frontSteerPivots = built.rig.frontSteerPivots;
      animParts = built.rig.propellers;
      cargoVisualGroup.position.set(0, 0.92, 1.18);
      applyAmphibiousMorphPose(built.rig, 0, 0, 0, 0);
    } else if (specId === 'bouncer_crawler' || specId === 'bouncer_titan' || specId === 'bouncer_apex') {
      const built = buildRockbouncerModel(specId, materials, boatPack, tireMat, disposables);
      group.add(built.group);
      wheels = built.wheels;
      frontSteerPivots = built.frontSteerPivots;
      canoeRackGroup = built.canoeRackGroup;
      cargoVisualGroup.position.set(0, 1.1, specId === 'bouncer_apex' ? 0.96 : 0.85);
    } else {
      const bodyMat =
        specId === 'atv_basic'
          ? atvTanMat
          : specId === 'atv_pro'
            ? atvGreenMat
            : specId === 'yukon_quad'
              ? yukonFrostMat
              : specId === 'yukon_snowcat'
                ? yukonOrangeMat
                : specId === 'yukon_hauler'
                  ? yukonSlateMat
                  : specId === 'steppe_buggy'
                    ? tianGoldSandMat
                    : specId === 'silk_road_cruiser'
                      ? tianSilkOliveMat
                      : specId === 'tian_shan_snowcat'
                        ? tianCrimsonMat
                        : specId === 'himalayan_6x6'
                          ? tianJadeSlateMat
                          : specId === 'alpine_atv'
                            ? alpineCopperMat
                            : specId === 'alpine_truck'
                              ? alpineObsidianMat
                              : utvCamoMat;
      const built = buildLandVehicleModel(specId, materials, boatPack, bodyMat, tireMat, disposables);
      group.add(built.group);
      wheels = built.wheels;
      frontSteerPivots = built.frontSteerPivots;
      canoeRackGroup = built.canoeRackGroup;
      const isLarge =
        specId === 'utv_6x6' ||
        specId === 'yukon_snowcat' ||
        specId === 'yukon_hauler' ||
        specId === 'steppe_buggy' ||
        specId === 'silk_road_cruiser' ||
        specId === 'tian_shan_snowcat' ||
        specId === 'himalayan_6x6' ||
        specId === 'alpine_truck';
      cargoVisualGroup.position.set(0, isLarge ? 0.96 : 1.06, isLarge ? 0.94 : 0.78);
    }

    group.add(cargoVisualGroup);
    const y = spec.kind === 'water' ? CREEK_WATER_LEVEL - 0.1 : walkableHeightAt(x, z, reserveId).y;
    group.position.set(x, y, z);
    group.rotation.y = heading;
    root.add(group);

    const inst: VehicleInstance = {
      id: `veh_${specId}_${nextVehId++}`,
      specId,
      spec,
      group,
      wheels,
      frontSteerPivots,
      animParts,
      canoeRackGroup,
      cargoVisualGroup,
      x,
      y,
      z,
      heading,
      speed: 0,
      steerAngle: 0,
      cargo: [],
      hasCanoeOnBack: spec.carriesCanoe,
      isMotorRental: Boolean(spec.isRental),
      motorRented: false,
      motorHadCargo: false,
      dockHome,
      lastCargoSig: '',
      amphibiousMode: spec.kind === 'amphibious' ? 'land' : undefined,
      transformProgress: spec.kind === 'amphibious' ? 0 : undefined,
      amphibiousParts,
    };
    vehicles.push(inst);
    return inst;
  };

  // Pre-moored Vessels at Base Camp East Harbor Dock (strictly isolated per reserve!)
  const dockKayakN = { x: camp.x + 35.6, z: camp.z - 4.4, heading: -Math.PI * 0.42 };
  const dockKayakS = { x: camp.x + 35.6, z: camp.z + 4.4, heading: -Math.PI * 0.58 };
  const dockMotor = { x: camp.x + 43.4, z: camp.z, heading: -Math.PI * 0.5 };
  if (isThunderhead) {
    createVehicleInstance('alpine_drift_boat', dockKayakN.x, dockKayakN.z, dockKayakN.heading, dockKayakN);
    createVehicleInstance('alpine_drift_boat', dockKayakS.x, dockKayakS.z, dockKayakS.heading, dockKayakS);
    createVehicleInstance('alpine_jet_cruiser', dockMotor.x, dockMotor.z, dockMotor.heading, dockMotor);
  } else if (isYukon) {
    createVehicleInstance('arctic_kayak', dockKayakN.x, dockKayakN.z, dockKayakN.heading, dockKayakN);
    createVehicleInstance('arctic_kayak', dockKayakS.x, dockKayakS.z, dockKayakS.heading, dockKayakS);
    createVehicleInstance('glacier_skiff', dockMotor.x, dockMotor.z, dockMotor.heading, dockMotor);
  } else if (isTianShan) {
    createVehicleInstance('asian_sampan', dockKayakN.x, dockKayakN.z, dockKayakN.heading, dockKayakN);
    createVehicleInstance('asian_sampan', dockKayakS.x, dockKayakS.z, dockKayakS.heading, dockKayakS);
    createVehicleInstance('jade_jet_boat', dockMotor.x, dockMotor.z, dockMotor.heading, dockMotor);
  } else {
    createVehicleInstance('paddle_boat', dockKayakN.x, dockKayakN.z, dockKayakN.heading, dockKayakN);
    createVehicleInstance('paddle_boat', dockKayakS.x, dockKayakS.z, dockKayakS.heading, dockKayakS);
    createVehicleInstance('motor_boat', dockMotor.x, dockMotor.z, dockMotor.heading, dockMotor);
  }

  scene.add(root);

  const getCargoUnits = (v: VehicleInstance) =>
    v.cargo.reduce((sum, c) => sum + (c.sizeClass === 'big' ? 3 : 1), 0);

  const canLoadCarcass = (v: VehicleInstance, carcass: CarriedCarcass) =>
    getCargoUnits(v) + (carcass.sizeClass === 'big' ? 3 : 1) <= v.spec.maxCargoUnits;

  const syncCargoVisuals = (v: VehicleInstance) => {
    const sig = v.cargo.map((c) => c.id).join(',');
    if (sig === v.lastCargoSig) return;
    v.lastCargoSig = sig;
    while (v.cargoVisualGroup.children.length > 0) {
      v.cargoVisualGroup.remove(v.cargoVisualGroup.children[0]);
    }
    const isLargeBed =
      v.specId === 'utv_6x6' ||
      v.specId === 'motor_boat' ||
      v.specId === 'yukon_snowcat' ||
      v.specId === 'yukon_hauler' ||
      v.specId === 'glacier_skiff' ||
      v.specId === 'jade_jet_boat' ||
      v.specId === 'alpine_jet_cruiser' ||
      v.specId === 'steppe_buggy' ||
      v.specId === 'silk_road_cruiser' ||
      v.specId === 'tian_shan_snowcat' ||
      v.specId === 'himalayan_6x6' ||
      v.specId === 'alpine_truck' ||
      v.specId === 'bouncer_titan' ||
      v.specId === 'bouncer_apex' ||
      v.spec.kind === 'amphibious';
    v.cargo.forEach((c, idx) => {
      const animalModel = createCarcassModel(c.species, c.sex, c.duckVariant, c.antlerPoints);
      const isHeavyBigGame =
        c.species === 'buffalo' ||
        c.species === 'elk' ||
        c.species === 'bear' ||
        c.species === 'moose' ||
        c.species === 'muskox' ||
        c.species === 'polar_bear' ||
        c.species === 'cape_buffalo' ||
        c.species === 'moon_bear' ||
        c.species === 'gemsbok' ||
        c.species === 'roosevelt_elk' ||
        c.species === 'grizzly_bear' ||
        c.species === 'cinnamon_bear' ||
        c.species === 'arctic_caribou';
      const scaleFit =
        c.sizeClass === 'small'
          ? isLargeBed
            ? 0.92
            : 0.82
          : isHeavyBigGame
            ? isLargeBed
              ? 0.56
              : 0.42
            : isLargeBed
              ? 0.68
              : 0.52;
      animalModel.scale.setScalar(scaleFit);
      const cols = isLargeBed ? 3 : 2;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const spreadX = isLargeBed ? (col - 1) * 0.44 : (col - 0.5) * 0.42;
      const stackY = Math.floor(idx / 6) * 0.28 + 0.02;
      const spreadZ = ((row % 3) - 1) * 0.26;
      animalModel.position.set(spreadX, stackY, spreadZ);
      animalModel.rotation.y = (idx % 2 === 0 ? 1 : -1) * Math.PI * 0.42 + idx * 0.35;
      v.cargoVisualGroup.add(animalModel);
    });
  };

  const _norm = new THREE.Vector3();

  return {
    group: root,
    vehicles,
    droppedItems,
    spawnOrSelectLandVehicle: (specId, x, z, heading) => {
      const existing = vehicles.find((v) => v.specId === specId);
      if (existing) {
        existing.x = x;
        existing.z = z;
        existing.heading = heading;
        existing.speed = 0;
        existing.hasCanoeOnBack = existing.spec.carriesCanoe;
        if (existing.canoeRackGroup) existing.canoeRackGroup.visible = existing.hasCanoeOnBack;
        if (existing.spec.kind === 'amphibious') {
          existing.amphibiousMode = 'land';
          existing.transformProgress = 0;
          if (existing.amphibiousParts) {
            applyAmphibiousMorphPose(existing.amphibiousParts, 0, 0, 0, 0);
          }
        }
        existing.y = walkableHeightAt(x, z, reserveId).y;
        existing.group.position.set(x, existing.y, z);
        existing.group.rotation.y = heading;
        return existing;
      }
      return createVehicleInstance(specId, x, z, heading, null);
    },
    activateCanoeInWater: (x, z, heading) => {
      return createVehicleInstance(
        isThunderhead ? 'alpine_drift_boat' : isYukon ? 'arctic_kayak' : isTianShan ? 'asian_sampan' : 'paddle_boat',
        x,
        z,
        heading,
        null
      );
    },
    removeVehicle: (id) => {
      const idx = vehicles.findIndex((v) => v.id === id);
      if (idx === -1) return null;
      const [removed] = vehicles.splice(idx, 1);
      root.remove(removed.group);
      return removed;
    },
    dropCarcassAt: (carcass, x, z) => {
      const id = `drop_carc_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      const gy = Math.max(CREEK_WATER_LEVEL - 0.12, walkableHeightAt(x, z, reserveId).y);
      const fullCarcass = createCarcassModel(
        carcass.species,
        carcass.sex,
        carcass.duckVariant,
        carcass.antlerPoints
      );
      fullCarcass.position.set(x, gy + 0.02, z);
      fullCarcass.rotation.y = Math.random() * Math.PI * 2;
      root.add(fullCarcass);
      droppedItems.push({ id, kind: 'carcass', x, y: gy, z, carcass, mesh: fullCarcass });
    },
    dropCanoeOnGroundAt: (x, z, heading) => {
      const id = `drop_canoe_${Date.now()}_${Math.floor(Math.random() * 999)}`;
      const gy = walkableHeightAt(x, z, reserveId).y;
      const built = isThunderhead
        ? buildAlpineDriftBoatModel(materials, boatPack, disposables, 0.92)
        : isYukon
          ? buildArcticKayakModel(materials, boatPack, disposables, 0.92)
          : isTianShan
            ? buildAsianSampanModel(materials, boatPack, disposables, 0.92)
            : buildSculptedCanoeModel(materials, boatPack.cedarHullMat, boatPack.caneSeatMat, disposables, 0.92);
      built.group.position.set(x, gy + 0.04, z);
      built.group.rotation.y = heading;
      root.add(built.group);
      droppedItems.push({ id, kind: 'canoe', x, y: gy, z, mesh: built.group });
    },
    removeDroppedItem: (id) => {
      const idx = droppedItems.findIndex((d) => d.id === id);
      if (idx === -1) return;
      root.remove(droppedItems[idx].mesh);
      droppedItems.splice(idx, 1);
    },
    syncCargoVisuals,
    getCargoUnits,
    canLoadCarcass,
    returnMotorBoatToDock: (v) => {
      if (!v.isMotorRental || !v.dockHome) return;
      v.motorRented = false;
      v.motorHadCargo = false;
      v.speed = 0;
      v.x = v.dockHome.x;
      v.z = v.dockHome.z;
      v.heading = v.dockHome.heading;
      v.y = CREEK_WATER_LEVEL - 0.1;
      v.group.position.set(v.x, v.y, v.z);
      v.group.rotation.set(0, v.heading, 0);
    },
    update: (dt, elapsed) => {
      for (const v of vehicles) {
        if (v.canoeRackGroup) {
          v.canoeRackGroup.visible = v.hasCanoeOnBack;
        }
        syncCargoVisuals(v);

        if (v.spec.kind === 'amphibious' && v.amphibiousParts) {
          const targetT = v.amphibiousMode === 'water' ? 1 : 0;
          const prevT = v.transformProgress ?? 0;
          const step = dt / 1.08;
          const nextT =
            prevT < targetT
              ? Math.min(targetT, prevT + step)
              : Math.max(targetT, prevT - step);
          v.transformProgress = nextT;
          applyAmphibiousMorphPose(v.amphibiousParts, nextT, elapsed, v.speed, dt);

          const landY = walkableHeightAt(v.x, v.z, reserveId).y;
          const waterSurface = CREEK_WATER_LEVEL - 0.14;
          const onWaterSurface = landY < CREEK_WATER_LEVEL - 0.12;
          const bob = Math.sin(elapsed * 2.0 + v.x * 0.2) * 0.045;
          const waterRoll =
            Math.cos(elapsed * 1.6 + v.z * 0.2) * 0.022 +
            v.steerAngle * Math.min(1, Math.abs(v.speed) / 12) * 0.1;

          // Keep buoyant whenever in water, and sit slightly low when on dry land in boat mode
          const targetY = onWaterSurface
            ? waterSurface + bob
            : landY - nextT * 0.06;
          v.y = THREE.MathUtils.damp(v.y, targetY, 9, dt);
          v.group.position.set(v.x, v.y, v.z);
          v.group.rotation.y = v.heading;

          walkableNormalAt(v.x, v.z, _norm, reserveId);
          const forwardX = -Math.sin(v.heading);
          const forwardZ = -Math.cos(v.heading);
          const rightX = Math.cos(v.heading);
          const rightZ = -Math.sin(v.heading);
          const landPitch = -(_norm.x * forwardX + _norm.z * forwardZ) * 0.45;
          const landRoll = (_norm.x * rightX + _norm.z * rightZ) * 0.45;
          const waterPitch = -Math.min(0.08, Math.abs(v.speed) * 0.004);

          const surfBlend = onWaterSurface ? 1 : nextT * 0.25;
          const pitchGoal = THREE.MathUtils.lerp(landPitch, waterPitch, surfBlend);
          const rollGoal = THREE.MathUtils.lerp(landRoll, waterRoll, surfBlend);
          v.group.rotation.x = THREE.MathUtils.damp(v.group.rotation.x, pitchGoal, 7, dt);
          v.group.rotation.z = THREE.MathUtils.damp(v.group.rotation.z, rollGoal, 7, dt);

          const wheelFactor = Math.max(0, 1 - nextT * 1.4);
          const wheelSpin = v.speed * dt * 2.2 * wheelFactor;
          for (const w of v.wheels) {
            w.rotation.x -= wheelSpin;
          }
          for (const fp of v.frontSteerPivots) {
            fp.rotation.y = THREE.MathUtils.damp(
              fp.rotation.y,
              v.steerAngle * 0.42 * wheelFactor,
              10,
              dt
            );
          }
        } else if (v.spec.kind === 'water') {
          const bob = Math.sin(elapsed * 2.1 + v.x * 0.2) * 0.04;
          const roll =
            Math.cos(elapsed * 1.7 + v.z * 0.2) * 0.025 +
            v.steerAngle * Math.min(1, Math.abs(v.speed) / 14) * 0.14;
          v.y = CREEK_WATER_LEVEL - 0.08 + bob;
          v.group.position.set(v.x, v.y, v.z);
          v.group.rotation.set(-Math.min(0.12, Math.abs(v.speed) * 0.004), v.heading, roll);

          if (
            v.specId === 'paddle_boat' ||
            v.specId === 'arctic_kayak' ||
            v.specId === 'asian_sampan' ||
            v.specId === 'alpine_drift_boat'
          ) {
            const rowSwing = Math.abs(v.speed) > 0.6 ? Math.sin(elapsed * 6.5) * 0.55 : 0;
            v.animParts.forEach((oar, i) => {
              oar.rotation.y = (i === 0 ? 1 : -1) * rowSwing;
            });
          } else {
            const spinRate = Math.abs(v.speed) > 0.5 ? 24 : 3;
            v.animParts.forEach((prop) => {
              prop.rotation.z += dt * spinRate;
            });
          }
        } else {
          v.y = walkableHeightAt(v.x, v.z, reserveId).y;
          walkableNormalAt(v.x, v.z, _norm, reserveId);
          v.group.position.set(v.x, v.y, v.z);
          v.group.rotation.y = v.heading;
          const forwardX = -Math.sin(v.heading);
          const forwardZ = -Math.cos(v.heading);
          const rightX = Math.cos(v.heading);
          const rightZ = -Math.sin(v.heading);
          const tiltScale = v.spec.isRockbouncer ? 0.72 : 0.55;
          const pitchSlope = -(_norm.x * forwardX + _norm.z * forwardZ) * tiltScale;
          const rollSlope = (_norm.x * rightX + _norm.z * rightZ) * tiltScale;
          v.group.rotation.x = THREE.MathUtils.damp(v.group.rotation.x, pitchSlope, 8, dt);
          v.group.rotation.z = THREE.MathUtils.damp(v.group.rotation.z, rollSlope, 8, dt);

          const wheelSpin = v.speed * dt * (v.spec.isRockbouncer ? 1.8 : 2.4);
          for (const w of v.wheels) {
            w.rotation.x -= wheelSpin;
          }
          for (const fp of v.frontSteerPivots) {
            fp.rotation.y = THREE.MathUtils.damp(fp.rotation.y, v.steerAngle * 0.45, 10, dt);
          }
        }

        const r = Math.hypot(v.x, v.z);
        if (r > activePlayableRadius - 14) {
          const s = (activePlayableRadius - 14) / r;
          v.x *= s;
          v.z *= s;
        }
      }
    },
    dispose: () => {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}

export { MOTOR_BOAT_RENTAL_PRICE };
