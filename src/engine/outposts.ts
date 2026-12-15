import * as THREE from 'three';
import { CampStationId, ReserveId } from '../types/game';
import { buildForestRopeBridge } from './bridges';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import { mergeStaticGroupMeshes } from './meshMerge';
import { getOutpostsForReserve } from './reserves';
import {
  buildDetailedTireWheel,
  buildEnclosedGableRoof,
  buildHangingSignboard,
  buildOakBarrel,
  buildSculptedNpc,
  buildWoodCrate,
  makeBeveledSlab,
  makeCorrugatedMetalTexture,
  makeStoneMasonryTexture,
} from './shopArchitecture';
import {
  CAMP_ELEVATION,
  DOCK_SURFACE_Y,
  getActiveBridgeSpecs,
  getCampCoords,
  groundHeightAt,
} from './terrain';

export interface OutpostStationHit {
  station: 'dock' | 'vehicle' | 'trader';
  outpostId: string;
}

export interface OutpostSystem {
  group: THREE.Group;
  obstacles: TreeObstacle[];
  checkNearbyStation: (playerX: number, playerZ: number) => OutpostStationHit | null;
  checkDiscovery: (playerX: number, playerZ: number, discovered: string[]) => string | null;
  update: (elapsed: number) => void;
  dispose: () => void;
}



interface OutpostTheme {
  traderTitle: string;
  traderSub: string;
  traderStyle:
    | 'tipi'
    | 'bark_longhouse'
    | 'stone_dome'
    | 'yukon_dome'
    | 'yukon_stilted_cache'
    | 'yukon_igloo_bunker'
    | 'safari_rondavel'
    | 'jade_pagoda'
    | 'nomad_ger'
    | 'th_cedar_lodge'
    | 'th_snow_aframe'
    | 'th_stone_hive'
    | 'th_copper_oct';
  traderBg: string;
  traderBorder: string;
  traderText: string;
  vehTitle: string;
  vehSub: string;
  vehStyle:
    | 'ranch_barn'
    | 'forest_shed'
    | 'mountain_bunker'
    | 'yukon_tundra'
    | 'yukon_taiga'
    | 'yukon_serac'
    | 'safari_canopy'
    | 'jade_pavilion'
    | 'skyline_depot'
    | 'th_bouncer_cedar'
    | 'th_bouncer_snow'
    | 'th_bouncer_crag'
    | 'th_bouncer_apex';
  vehRoofHex: string;
  vehAccentHex: number;
  vehStoneHex: string;
  vehBg: string;
  vehBorder: string;
  vehText: string;
  isSnowy: boolean;
  isBarren: boolean;
}

function getOutpostTheme(reserveId: ReserveId, outpostId: string): OutpostTheme {
  if (reserveId === 'thunderhead_peaks') {
    if (outpostId === 'th_snowy_treed') {
      return {
        traderTitle: 'FROSTWOOD LODGE',
        traderSub: 'SUBALPINE FURS & CALLS',
        traderStyle: 'th_snow_aframe',
        traderBg: '#1b2b36',
        traderBorder: '#9ecfe8',
        traderText: '#eef6fc',
        vehTitle: 'BOREAL BOUNCER BAY',
        vehSub: 'ROCKBOUNCERS · ALPINE 4X4',
        vehStyle: 'th_bouncer_snow',
        vehRoofHex: '#506475',
        vehAccentHex: 0x3b769e,
        vehStoneHex: '#4f5a63',
        vehBg: '#1d2730',
        vehBorder: '#89c2e0',
        vehText: '#eef5fa',
        isSnowy: true,
        isBarren: false,
      };
    }
    if (outpostId === 'th_hilly_barren') {
      return {
        traderTitle: 'CRAG STONE REFUGE',
        traderSub: 'ALPINE BARTER & OPTICS',
        traderStyle: 'th_stone_hive',
        traderBg: '#332d27',
        traderBorder: '#d99a3b',
        traderText: '#f5efe6',
        vehTitle: 'GRANITE CRAWLER FORGE',
        vehSub: 'TUBE BOUNCERS · HEAVY TRUCKS',
        vehStyle: 'th_bouncer_crag',
        vehRoofHex: '#73533d',
        vehAccentHex: 0xb55326,
        vehStoneHex: '#6b655c',
        vehBg: '#2e2722',
        vehBorder: '#df9442',
        vehText: '#f5ede2',
        isSnowy: false,
        isBarren: true,
      };
    }
    if (outpostId === 'th_snowy_barren') {
      return {
        traderTitle: 'GLACIER COPPER DOME',
        traderSub: 'SUMMIT GUIDES & TROPHY CALLS',
        traderStyle: 'th_copper_oct',
        traderBg: '#1f262e',
        traderBorder: '#d9a441',
        traderText: '#f4f6f9',
        vehTitle: 'APEX SOVEREIGN DEPOT',
        vehSub: 'APEX BOUNCERS · EXPEDITION 4X4',
        vehStyle: 'th_bouncer_apex',
        vehRoofHex: '#333b44',
        vehAccentHex: 0xd19b38,
        vehStoneHex: '#48525c',
        vehBg: '#1a2026',
        vehBorder: '#e2ab46',
        vehText: '#f5f2ea',
        isSnowy: true,
        isBarren: true,
      };
    }
    return {
      traderTitle: 'SWITCHBACK LONGHOUSE',
      traderSub: 'THUNDERHEAD CALLS & BARTER',
      traderStyle: 'th_cedar_lodge',
      traderBg: '#36261a',
      traderBorder: '#d49a3c',
      traderText: '#f4ede2',
      vehTitle: 'TIMBERLANDS RIG BAY',
      vehSub: 'CRAWLERS · QUAD · TRUCK',
      vehStyle: 'th_bouncer_cedar',
      vehRoofHex: '#596356',
      vehAccentHex: 0x5c8c2a,
      vehStoneHex: '#5f5b52',
      vehBg: '#272c26',
      vehBorder: '#c99b42',
      vehText: '#f2efe9',
      isSnowy: false,
      isBarren: false,
    };
  }

  if (reserveId === 'glacier_basin') {
    if (outpostId === 'forest_camp') {
      return {
        traderTitle: 'TAIGA STILT CACHE',
        traderSub: 'YUKON FURS & CALLS',
        traderStyle: 'yukon_stilted_cache',
        traderBg: '#242d35',
        traderBorder: '#d49b44',
        traderText: '#edf4fa',
        vehTitle: 'TAIGA SNOWCAT BAY',
        vehSub: 'SNOWCATS · QUADS · HAULER',
        vehStyle: 'yukon_taiga',
        vehRoofHex: '#596670',
        vehAccentHex: 0xd65f24,
        vehStoneHex: '#4e5861',
        vehBg: '#212a30',
        vehBorder: '#d97a38',
        vehText: '#edf4fa',
        isSnowy: true,
        isBarren: false,
      };
    }
    if (outpostId === 'mountain_camp') {
      return {
        traderTitle: 'SERAC IGLOO POD',
        traderSub: 'GLACIER EXPEDITION BARTER',
        traderStyle: 'yukon_igloo_bunker',
        traderBg: '#17232e',
        traderBorder: '#8fd0f2',
        traderText: '#edf6fc',
        vehTitle: 'SERAC STEEL GANTRY',
        vehSub: 'POLAR FLEET · 8X8 HAULER',
        vehStyle: 'yukon_serac',
        vehRoofHex: '#7d8c99',
        vehAccentHex: 0x265b86,
        vehStoneHex: '#49545e',
        vehBg: '#17222b',
        vehBorder: '#8fd0f2',
        vehText: '#edf6fc',
        isSnowy: true,
        isBarren: true,
      };
    }
    return {
      traderTitle: 'TUNDRA WINTER CACHE',
      traderSub: 'YUKON CALLS & BARTER',
      traderStyle: 'yukon_dome',
      traderBg: '#1c2b3a',
      traderBorder: '#7fb3d5',
      traderText: '#edf4fa',
      vehTitle: 'PERMAFROST FLEET DEPOT',
      vehSub: 'TRACKED QUADS · SNOWCATS',
      vehStyle: 'yukon_tundra',
      vehRoofHex: '#6f7e8a',
      vehAccentHex: 0x386a8f,
      vehStoneHex: '#525b63',
      vehBg: '#1b2b3a',
      vehBorder: '#7fb3d5',
      vehText: '#edf4fa',
      isSnowy: true,
      isBarren: false,
    };
  }

  if (reserveId === 'tian_shan') {
    if (outpostId === 'forest_camp') {
      return {
        traderTitle: 'JADE PAGODA SHRINE',
        traderSub: 'GROVE CALLS & BARTER',
        traderStyle: 'jade_pagoda',
        traderBg: '#1c3b2f',
        traderBorder: '#e2b348',
        traderText: '#f7f2e3',
        vehTitle: 'BAMBOO ROVER PAVILION',
        vehSub: 'BUGGIES · JADE ROVERS',
        vehStyle: 'jade_pavilion',
        vehRoofHex: '#2e5947',
        vehAccentHex: 0x992e22,
        vehStoneHex: '#6e6a61',
        vehBg: '#1d382c',
        vehBorder: '#d9a441',
        vehText: '#f7f2e3',
        isSnowy: false,
        isBarren: false,
      };
    }
    if (outpostId === 'mountain_camp') {
      return {
        traderTitle: 'NOMAD EAGLE YURT',
        traderSub: 'HIGHLAND CALLS & BARTER',
        traderStyle: 'nomad_ger',
        traderBg: '#4c1e18',
        traderBorder: '#eab308',
        traderText: '#fef3c7',
        vehTitle: 'SKYLINE 6X6 GARAGE',
        vehSub: 'HIMALAYAN 6X6 · SNOWCATS',
        vehStyle: 'skyline_depot',
        vehRoofHex: '#784231',
        vehAccentHex: 0x2a4540,
        vehStoneHex: '#635c54',
        vehBg: '#362721',
        vehBorder: '#eab308',
        vehText: '#f7efe2',
        isSnowy: false,
        isBarren: true,
      };
    }
    return {
      traderTitle: 'SAVANNA RONDAVEL',
      traderSub: 'STEPPE CALLS & BARTER',
      traderStyle: 'safari_rondavel',
      traderBg: '#5a2414',
      traderBorder: '#d9a14a',
      traderText: '#fef3c7',
      vehTitle: 'CARAVAN OVERLAND BAY',
      vehSub: 'STEPPE BUGGIES · CRUISERS',
      vehStyle: 'safari_canopy',
      vehRoofHex: '#8c724c',
      vehAccentHex: 0xc2934b,
      vehStoneHex: '#8a7254',
      vehBg: '#3c2a19',
      vehBorder: '#d9a14a',
      vehText: '#f7efe2',
      isSnowy: false,
      isBarren: false,
    };
  }

  // Timberline Reserve (3 completely unique biome outposts)
  if (outpostId === 'forest_camp') {
    return {
      traderTitle: 'CEDAR BARK LONGHOUSE',
      traderSub: 'BACKCOUNTRY CALLS & PELTS',
      traderStyle: 'bark_longhouse',
      traderBg: '#2e3824',
      traderBorder: '#c9933b',
      traderText: '#f2efe9',
      vehTitle: 'TIMBER TRAIL SHED',
      vehSub: 'ATVS · 6X6 UTV · SERVICE',
      vehStyle: 'forest_shed',
      vehRoofHex: '#35523b',
      vehAccentHex: 0x3b5944,
      vehStoneHex: '#595851',
      vehBg: '#233025',
      vehBorder: '#c9933b',
      vehText: '#f2efe9',
      isSnowy: false,
      isBarren: false,
    };
  }
  if (outpostId === 'mountain_camp') {
    return {
      traderTitle: 'ALPINE STONE LODGE',
      traderSub: 'HIGH-RIDGE GUIDES & CALLS',
      traderStyle: 'stone_dome',
      traderBg: '#33363a',
      traderBorder: '#d9a441',
      traderText: '#f2f4f6',
      vehTitle: 'SUMMIT RIG GARAGE',
      vehSub: 'MOUNTAIN ATVS · 6X6',
      vehStyle: 'mountain_bunker',
      vehRoofHex: '#636d73',
      vehAccentHex: 0x7c3626,
      vehStoneHex: '#646666',
      vehBg: '#2b2e31',
      vehBorder: '#d9a441',
      vehText: '#f2f4f6',
      isSnowy: false,
      isBarren: true,
    };
  }
  return {
    traderTitle: 'PRAIRIE TRAPPER TIPI',
    traderSub: 'PLAINS CALLS & BARTER',
    traderStyle: 'tipi',
    traderBg: '#4f2719',
    traderBorder: '#d49b35',
    traderText: '#f2efe9',
    vehTitle: 'RANCH TRAIL & TIRE BAY',
    vehSub: 'ATVS · UTVS · FLEET SERVICE',
    vehStyle: 'ranch_barn',
    vehRoofHex: '#7d3a2c',
    vehAccentHex: 0x9b2820,
    vehStoneHex: '#736857',
    vehBg: '#38251d',
    vehBorder: '#d49b35',
    vehText: '#f2efe9',
    isSnowy: false,
    isBarren: false,
  };
}

function buildTipiTexture(style: OutpostTheme['traderStyle']): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (style === 'safari_rondavel') {
    ctx.fillStyle = '#cf9e68';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#6f3b22';
    ctx.fillRect(0, 194, 256, 62);
    ctx.fillStyle = '#2d231a';
    ctx.fillRect(0, 140, 256, 10);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = '#f2e6d0';
      ctx.beginPath();
      ctx.moveTo(x + 16, 154);
      ctx.lineTo(x + 28, 170);
      ctx.lineTo(x + 16, 186);
      ctx.lineTo(x + 4, 170);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a44a27';
      ctx.fillRect(x + 12, 166, 8, 8);
    }
  } else if (style === 'nomad_ger') {
    ctx.fillStyle = '#ebe2d0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#8b241c';
    ctx.fillRect(0, 48, 256, 22);
    ctx.fillStyle = '#d49a2a';
    ctx.fillRect(0, 74, 256, 10);
    ctx.fillStyle = '#214563';
    ctx.fillRect(0, 200, 256, 56);
  } else if (style === 'jade_pagoda') {
    ctx.fillStyle = '#99261d';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#204a38';
    ctx.fillRect(0, 178, 256, 78);
    ctx.fillStyle = '#d9a73e';
    for (let x = 0; x < 256; x += 32) {
      ctx.strokeStyle = '#d9a73e';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 4, 20, 24, 130);
    }
  } else if (style.startsWith('yukon') || style === 'th_snow_aframe') {
    ctx.fillStyle = '#ddd7cb';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#2d4559';
    ctx.fillRect(0, 198, 256, 58);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = '#6da7c9';
      ctx.beginPath();
      ctx.moveTo(x + 16, 148);
      ctx.lineTo(x + 30, 168);
      ctx.lineTo(x + 16, 188);
      ctx.lineTo(x + 2, 168);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#d7c39c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#8b4125';
    ctx.fillRect(0, 196, 256, 60);
    ctx.fillStyle = '#2d7671';
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, 146);
      ctx.lineTo(x + 30, 166);
      ctx.lineTo(x + 16, 186);
      ctx.lineTo(x + 2, 166);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c88d32';
      ctx.fillRect(x + 12, 162, 8, 8);
      ctx.fillStyle = '#2d7671';
    }
  }

  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(65, 42, 24, 0.08)' : 'rgba(255, 245, 224, 0.06)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildSculptedTipi(
  theme: OutpostTheme,
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  lanterns: THREE.Mesh[],
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const tex = buildTipiTexture(theme.traderStyle);
  const skinMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xa66337, roughness: 0.38, metalness: 0.65 });
  const jadeMat = new THREE.MeshStandardMaterial({ color: 0x20543f, roughness: 0.48, metalness: 0.2 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x8b6a3b, roughness: 0.94, metalness: 0.02 });
  disposables.push(tex, skinMat, copperMat, jadeMat, thatchMat);

  // Base Perimeter Stones / Snow Blocks
  const ringStoneGeo = new THREE.DodecahedronGeometry(0.22, 1);
  ringStoneGeo.scale(1.2, 0.55, 0.9);
  disposables.push(ringStoneGeo);
  const blockMat = theme.isSnowy ? materials.snowWhiteFur : materials.stoneHearth;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const st = new THREE.Mesh(ringStoneGeo, blockMat);
    st.position.set(Math.cos(a) * 2.55, 0.08, Math.sin(a) * 2.55);
    st.rotation.y = a;
    g.add(st);
  }
  const matGeo = new THREE.CylinderGeometry(2.42, 2.48, 0.12, 20);
  const matMesh = new THREE.Mesh(matGeo, theme.isSnowy ? materials.frostTimber : materials.oakBark);
  matMesh.position.y = 0.06;
  matMesh.receiveShadow = true;
  g.add(matMesh);
  disposables.push(matGeo);

  const style = theme.traderStyle;
  if (style === 'safari_rondavel' || style === 'nomad_ger') {
    const isGer = style === 'nomad_ger';
    const wallGeo = new THREE.CylinderGeometry(2.38, 2.44, isGer ? 1.55 : 1.9, 18);
    const wall = new THREE.Mesh(wallGeo, skinMat);
    wall.position.y = isGer ? 0.85 : 1.02;
    wall.castShadow = castShadow;
    const roofGeo = new THREE.ConeGeometry(2.65, isGer ? 1.05 : 1.65, 18);
    const roof = new THREE.Mesh(roofGeo, isGer ? materials.canvasTent : thatchMat);
    roof.position.y = isGer ? 2.12 : 2.75;
    roof.castShadow = castShadow;
    const doorFrameGeo = makeBeveledSlab(1.18, 1.55, 0.18, 0.015);
    const doorFrame = new THREE.Mesh(doorFrameGeo, materials.oakBark);
    doorFrame.position.set(0, 0.84, 2.38);
    const doorGeo = makeBeveledSlab(0.88, 1.38, 0.08, 0.01);
    const door = new THREE.Mesh(doorGeo, isGer ? materials.clothButcher : materials.cedarWood);
    door.position.set(0, 0.76, 2.45);
    g.add(wall, roof, doorFrame, door);
    disposables.push(wallGeo, roofGeo, doorFrameGeo, doorGeo);
    if (isGer) {
      const crownGeo = new THREE.TorusGeometry(0.45, 0.05, 6, 14);
      crownGeo.rotateX(Math.PI / 2);
      const crown = new THREE.Mesh(crownGeo, materials.brassAccent);
      crown.position.y = 2.66;
      g.add(crown);
      disposables.push(crownGeo);
    }
  } else if (style === 'jade_pagoda') {
    const floorGeo = makeBeveledSlab(4.4, 0.25, 4.2, 0.02);
    const floor = new THREE.Mesh(floorGeo, materials.stoneHearth);
    floor.position.y = 0.18;
    const colGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.3, 10);
    for (const cx of [-1.75, 1.75]) {
      for (const cz of [-1.65, 1.65]) {
        const col = new THREE.Mesh(colGeo, skinMat);
        col.position.set(cx, 1.4, cz);
        col.castShadow = castShadow;
        g.add(col);
      }
    }
    const coreGeo = makeBeveledSlab(2.8, 2.1, 2.6, 0.02);
    const core = new THREE.Mesh(coreGeo, skinMat);
    core.position.set(0, 1.32, -0.2);
    const tier1Geo = new THREE.ConeGeometry(3.2, 0.95, 4);
    tier1Geo.rotateY(Math.PI * 0.25);
    const tier1 = new THREE.Mesh(tier1Geo, jadeMat);
    tier1.position.y = 2.85;
    const tier2Geo = new THREE.ConeGeometry(2.0, 0.85, 4);
    tier2Geo.rotateY(Math.PI * 0.25);
    const tier2 = new THREE.Mesh(tier2Geo, jadeMat);
    tier2.position.y = 3.65;
    g.add(floor, core, tier1, tier2);
    disposables.push(floorGeo, colGeo, coreGeo, tier1Geo, tier2Geo);
  } else if (style === 'yukon_stilted_cache') {
    const legGeo = new THREE.CylinderGeometry(0.12, 0.14, 1.5, 8);
    for (const sx of [-1.35, 1.35]) {
      for (const sz of [-1.25, 1.25]) {
        const leg = new THREE.Mesh(legGeo, materials.frostTimber);
        leg.position.set(sx, 0.75, sz);
        g.add(leg);
      }
    }
    const cabinGeo = makeBeveledSlab(3.2, 1.65, 2.9, 0.03);
    const cabin = new THREE.Mesh(cabinGeo, materials.cedarWood);
    cabin.position.set(0, 2.28, 0);
    cabin.castShadow = castShadow;
    g.add(cabin);
    g.add(buildEnclosedGableRoof(3.2, 2.9, 3.1, 4.15, materials.yukonSnowMat, materials.frostTimber, materials.rifleSteel, disposables, castShadow));
    const ladGeo = makeBeveledSlab(0.56, 1.65, 0.08, 0.01);
    const lad = new THREE.Mesh(ladGeo, materials.oakBark);
    lad.position.set(0, 0.82, 1.78);
    lad.rotation.x = -0.35;
    g.add(lad);
    disposables.push(legGeo, cabinGeo, ladGeo);
  } else if (style === 'yukon_igloo_bunker' || style === 'stone_dome' || style === 'th_stone_hive' || style === 'th_copper_oct') {
    const isCopper = style === 'th_copper_oct';
    const isIgloo = style === 'yukon_igloo_bunker';
    const wallMat = isCopper ? copperMat : isIgloo ? materials.yukonSnowMat : materials.stoneHearth;
    const capMat = isCopper ? copperMat : isIgloo ? materials.arcticSlateFur : materials.oakBark;
    const baseGeo = new THREE.CylinderGeometry(2.35, 2.52, 1.45, isCopper ? 8 : 12);
    const base = new THREE.Mesh(baseGeo, wallMat);
    base.position.y = 0.78;
    base.castShadow = castShadow;
    const domeGeo = new THREE.ConeGeometry(2.48, 1.75, isCopper ? 8 : 12);
    const dome = new THREE.Mesh(domeGeo, capMat);
    dome.position.y = 2.35;
    dome.castShadow = castShadow;
    const tunnelGeo = new THREE.CylinderGeometry(0.75, 0.82, 1.1, 10, 1, false, 0, Math.PI);
    tunnelGeo.rotateZ(Math.PI * 0.5);
    tunnelGeo.rotateY(Math.PI * 0.5);
    const tunnel = new THREE.Mesh(tunnelGeo, wallMat);
    tunnel.position.set(0, 1.0, 2.25);
    const doorGeo = makeBeveledSlab(1.05, 1.45, 0.08, 0.015);
    const door = new THREE.Mesh(doorGeo, materials.cedarWood);
    door.position.set(0, 0.78, 2.75);
    g.add(base, dome, tunnel, door);
    disposables.push(baseGeo, domeGeo, tunnelGeo, doorGeo);
  } else if (style === 'bark_longhouse' || style === 'th_cedar_lodge' || style === 'th_snow_aframe') {
    const isAframe = style === 'th_snow_aframe';
    const w = 3.8;
    const d = 4.4;
    if (isAframe) {
      g.add(
        buildEnclosedGableRoof(
          w + 0.6,
          d,
          0.22,
          4.15,
          materials.yukonSnowMat,
          materials.frostTimber,
          copperMat,
          disposables,
          castShadow
        )
      );
      const frontGeo = makeBeveledSlab(w * 0.68, 2.1, 0.14, 0.02);
      const front = new THREE.Mesh(frontGeo, materials.cedarWood);
      front.position.set(0, 1.12, d * 0.45);
      const doorGeo = makeBeveledSlab(1.06, 1.75, 0.1, 0.01);
      const door = new THREE.Mesh(doorGeo, materials.leatherMat);
      door.position.set(0, 0.95, d * 0.48);
      g.add(front, door);
      disposables.push(frontGeo, doorGeo);
    } else {
      const wallGeo = makeBeveledSlab(w, 2.1, d, 0.03);
      const wall = new THREE.Mesh(wallGeo, style === 'th_cedar_lodge' ? materials.cedarWood : materials.oakBark);
      wall.position.y = 1.12;
      wall.castShadow = castShadow;
      g.add(wall);
      g.add(buildEnclosedGableRoof(w, d, 2.16, 3.65, materials.pineBark, materials.cedarWood, copperMat, disposables, castShadow));
      const doorGeo = makeBeveledSlab(1.1, 1.85, 0.12, 0.015);
      const door = new THREE.Mesh(doorGeo, materials.leatherMat);
      door.position.set(0, 0.96, d * 0.5 + 0.04);
      g.add(door);
      disposables.push(wallGeo, doorGeo);
    }
  } else if (style === 'yukon_dome') {
    const domePts = [
      new THREE.Vector2(2.48, 0.06),
      new THREE.Vector2(2.44, 0.95),
      new THREE.Vector2(2.12, 1.85),
      new THREE.Vector2(1.42, 2.68),
      new THREE.Vector2(0.54, 3.16),
      new THREE.Vector2(0.0, 3.28),
    ];
    const domeGeo = new THREE.LatheGeometry(domePts, 20);
    const dome = new THREE.Mesh(domeGeo, skinMat);
    dome.castShadow = castShadow;
    const snowCapGeo = new THREE.ConeGeometry(1.38, 0.56, 14);
    const snowCap = new THREE.Mesh(snowCapGeo, materials.yukonSnowMat);
    snowCap.position.y = 3.12;
    const doorGeo = makeBeveledSlab(1.12, 1.56, 0.1, 0.015);
    const door = new THREE.Mesh(doorGeo, materials.snowWhiteFur);
    door.position.set(0, 0.84, 2.42);
    g.add(dome, snowCap, door);
    disposables.push(domeGeo, snowCapGeo, doorGeo);
  } else {
    // Classic Painted Prairie Tipi (timberline plains_camp)
    const coneGeo = new THREE.ConeGeometry(2.48, 4.55, 22, 1, false);
    const cone = new THREE.Mesh(coneGeo, skinMat);
    cone.position.y = 2.32;
    cone.castShadow = castShadow;
    const collarGeo = new THREE.ConeGeometry(0.62, 0.85, 14, 1, false);
    const collar = new THREE.Mesh(collarGeo, materials.leatherMat);
    collar.position.y = 4.35;
    const doorGeo = makeBeveledSlab(1.06, 1.72, 0.1, 0.015);
    const door = new THREE.Mesh(doorGeo, materials.leatherMat);
    door.position.set(0, 0.92, 2.08);
    door.rotation.x = -0.45;
    g.add(cone, collar, door);
    disposables.push(coneGeo, collarGeo, doorGeo);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      const poleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5),
        new THREE.Vector3(0, 4.48, 0),
        new THREE.Vector3(-Math.cos(a) * 0.45, 5.28, -Math.sin(a) * 0.45),
      ]);
      const poleGeo = new THREE.TubeGeometry(poleCurve, 6, 0.045, 6, false);
      g.add(new THREE.Mesh(poleGeo, materials.pineBark));
      disposables.push(poleGeo);
    }
  }

  // Supply Hide Bundles + Lantern + Distinct Signboard
  const bundleGeo = new THREE.CapsuleGeometry(0.18, 0.42, 5, 8);
  bundleGeo.rotateZ(Math.PI / 2);
  const b1 = new THREE.Mesh(bundleGeo, theme.isSnowy ? materials.snowWhiteFur : materials.leatherMat);
  b1.position.set(1.92, 0.22, 1.65);
  b1.rotation.y = 0.42;
  g.add(b1);
  disposables.push(bundleGeo);

  const postCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.22, 0, 2.2),
    new THREE.Vector3(1.22, 2.18, 2.2),
    new THREE.Vector3(0.88, 2.24, 2.38),
  ]);
  const postGeo = new THREE.TubeGeometry(postCurve, 6, 0.042, 7, false);
  const lampGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const lamp = new THREE.Mesh(lampGeo, materials.fireGlow);
  lamp.position.set(0.88, 2.08, 2.38);
  g.add(new THREE.Mesh(postGeo, theme.isSnowy ? materials.frostTimber : materials.cedarWood), lamp);
  lanterns.push(lamp);
  disposables.push(postGeo, lampGeo);

  const sign = buildHangingSignboard(
    theme.traderTitle,
    theme.traderSub,
    theme.traderBg,
    theme.traderBorder,
    theme.traderText,
    materials,
    disposables
  );
  sign.position.set(-1.35, 1.75, 2.18);
  sign.scale.setScalar(0.75);
  const signLegGeo = new THREE.CylinderGeometry(0.036, 0.045, 2.05, 7);
  const signLeg = new THREE.Mesh(signLegGeo, theme.isSnowy ? materials.frostTimber : materials.cedarWood);
  signLeg.position.set(-1.35, 1.02, 2.18);
  g.add(sign, signLeg);
  disposables.push(signLegGeo);

  return g;
}

function buildVehicleShopTent(
  theme: OutpostTheme,
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  lanterns: THREE.Mesh[],
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const isThunderhead = theme.vehStyle.startsWith('th_bouncer');
  const isMountain =
    theme.vehStyle === 'mountain_bunker' ||
    theme.vehStyle === 'yukon_serac' ||
    theme.vehStyle === 'skyline_depot' ||
    theme.vehStyle === 'th_bouncer_crag' ||
    theme.vehStyle === 'th_bouncer_apex';

  const tinTex = makeCorrugatedMetalTexture(theme.vehRoofHex);
  const tinMat = new THREE.MeshStandardMaterial({
    map: tinTex,
    roughness: isThunderhead || theme.isSnowy ? 0.38 : 0.56,
    metalness: isThunderhead || theme.isSnowy ? 0.72 : 0.45,
  });
  const stoneTex = makeStoneMasonryTexture(theme.vehStoneHex, '#2c2b28');
  const padStoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9, metalness: 0.06 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xbec7cc, roughness: 0.28, metalness: 0.84 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.92, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: theme.vehAccentHex,
    roughness: 0.44,
    metalness: 0.34,
  });
  const postTimberMat = isMountain
    ? materials.rifleSteel
    : theme.isSnowy
      ? materials.frostTimber
      : materials.oakBark;
  const trimTimberMat = theme.isSnowy ? materials.frostTimber : materials.cedarWood;
  disposables.push(tinTex, tinMat, stoneTex, padStoneMat, alloyMat, rubberMat, accentMat);

  const w = isThunderhead ? 5.8 : 5.4;
  const d = isThunderhead ? 4.9 : 4.6;
  const hw = w * 0.5;
  const hd = d * 0.5;

  // Stone Pad + Decking
  const padGeo = makeBeveledSlab(w + 0.3, 0.22, d + 0.3, 0.025);
  const pad = new THREE.Mesh(padGeo, padStoneMat);
  pad.position.y = 0.11;
  pad.receiveShadow = true;
  g.add(pad);
  disposables.push(padGeo);

  const deckPlankGeo = makeBeveledSlab(w - 0.16, 0.05, 0.36, 0.008);
  disposables.push(deckPlankGeo);
  for (let i = -4; i <= 4; i++) {
    const dp = new THREE.Mesh(
      deckPlankGeo,
      isMountain ? padStoneMat : theme.isSnowy ? materials.frostTimber : i % 2 === 0 ? materials.oakBark : materials.cedarWood
    );
    dp.position.set(0, 0.24, i * 0.42);
    dp.receiveShadow = true;
    g.add(dp);
  }

  // Posts + Structural Framing (Tubular Cage Arch for Thunderhead Rockbouncer Bays!)
  const postGeo = makeBeveledSlab(0.18, 2.42, 0.18, 0.015);
  disposables.push(postGeo);
  for (const px of [-hw + 0.22, 0, hw - 0.22]) {
    for (const pz of [-hd + 0.22, hd - 0.22]) {
      const post = new THREE.Mesh(postGeo, postTimberMat);
      post.position.set(px, 1.4, pz);
      post.castShadow = castShadow;
      g.add(post);
    }
  }

  // Back Wall + Distinct Tool Pegboard / Roll-Cage Rack
  const rearWallGeo = makeBeveledSlab(w - 0.44, 1.98, 0.14, 0.012);
  const rearWall = new THREE.Mesh(rearWallGeo, isMountain ? padStoneMat : trimTimberMat);
  rearWall.position.set(0, 1.2, -hd + 0.22);
  const pegBoardGeo = makeBeveledSlab(2.4, 0.96, 0.04, 0.006);
  const pegBoard = new THREE.Mesh(pegBoardGeo, accentMat);
  pegBoard.position.set(0, 1.68, -hd + 0.32);
  g.add(rearWall, pegBoard);
  disposables.push(rearWallGeo, pegBoardGeo);

  // Distinct Roof Silhouette per Vehicle Depot Style
  if (isMountain && !theme.isSnowy) {
    // Cantilevered Steel/Metal Mono-Slope Gantry Roof
    const monoGeo = makeBeveledSlab(w + 0.55, 0.18, d + 0.65, 0.02);
    const mono = new THREE.Mesh(monoGeo, tinMat);
    mono.position.set(0, 2.88, 0);
    mono.rotation.x = 0.18;
    mono.castShadow = castShadow;
    g.add(mono);
    disposables.push(monoGeo);
  } else {
    g.add(
      buildEnclosedGableRoof(
        w,
        d,
        2.58,
        isThunderhead ? 3.72 : 3.48,
        tinMat,
        postTimberMat,
        accentMat,
        disposables,
        castShadow
      )
    );
  }

  if (theme.isSnowy) {
    const ridgeGeo = makeBeveledSlab(w * 0.9, 0.18, d + 0.42, 0.04);
    const ridgeSnow = new THREE.Mesh(ridgeGeo, materials.yukonSnowMat);
    ridgeSnow.position.set(0, 3.28, 0);
    g.add(ridgeSnow);
    disposables.push(ridgeGeo);
  }

  if (isThunderhead) {
    // Tubular Rockbouncer Roll-Bar Arch spanning the front entrance
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-hw + 0.22, 0.3, hd - 0.15),
      new THREE.Vector3(-hw + 0.45, 2.55, hd + 0.18),
      new THREE.Vector3(hw - 0.45, 2.55, hd + 0.18),
      new THREE.Vector3(hw - 0.22, 0.3, hd - 0.15),
    ]);
    const archGeo = new THREE.TubeGeometry(archCurve, 16, 0.06, 7, false);
    g.add(new THREE.Mesh(archGeo, accentMat));
    disposables.push(archGeo);
  }

  // Mechanic Workbench + Oversized Tires (44" Monster Beadlocks for Thunderhead!)
  const benchTopGeo = makeBeveledSlab(2.45, 0.1, 0.85, 0.014);
  const benchTop = new THREE.Mesh(benchTopGeo, materials.rifleSteel);
  benchTop.position.set(0, 1.04, -hd + 0.76);
  const drumGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.92, 14);
  const drum = new THREE.Mesh(drumGeo, accentMat);
  drum.position.set(1.78, 0.68, -0.95);
  drum.castShadow = castShadow;
  g.add(benchTop, drum);
  disposables.push(benchTopGeo, drumGeo);

  const tireScale = isThunderhead ? 1.32 : 1.0;
  for (let i = 0; i < 3; i++) {
    const wheel = buildDetailedTireWheel(0.38 * tireScale, 0.145 * tireScale, rubberMat, alloyMat, accentMat, disposables);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-1.66, 0.36 + i * 0.32 * tireScale, 0.85);
    g.add(wheel);
  }
  const uprightWheel = buildDetailedTireWheel(0.42 * tireScale, 0.16 * tireScale, rubberMat, alloyMat, accentMat, disposables);
  uprightWheel.position.set(-1.72, 0.72, -0.35);
  uprightWheel.rotation.y = 0.48;
  g.add(uprightWheel);

  const crate = buildWoodCrate(0.75, 0.48, 0.55, trimTimberMat, postTimberMat, disposables);
  crate.position.set(0.25, 0.22, -0.15);
  g.add(crate);

  const sign = buildHangingSignboard(
    theme.vehTitle,
    theme.vehSub,
    theme.vehBg,
    theme.vehBorder,
    theme.vehText,
    materials,
    disposables
  );
  sign.position.set(0, 2.98, hd + 0.34);
  g.add(sign);

  const lampGeo = new THREE.SphereGeometry(0.12, 8, 8);
  const lamp = new THREE.Mesh(lampGeo, materials.fireGlow);
  lamp.position.set(-1.35, 2.38, hd + 0.08);
  g.add(lamp);
  lanterns.push(lamp);
  disposables.push(lampGeo);

  const npc = buildSculptedNpc(
    materials.clothVehicle,
    theme.isSnowy ? materials.snowWhiteFur : materials.leatherMat,
    materials,
    true,
    disposables,
    { beardMat: materials.charredLog }
  );
  npc.position.set(1.38, 0.22, 1.38);
  npc.rotation.y = -0.45;
  g.add(npc);

  return g;
}

// (Removed duplicate legacy buildVehicleShopTent body — handled above)

export function createOutpostSystem(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  isSoftwareGl = false,
  reserveId: ReserveId = 'timberline'
): OutpostSystem {
  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';
  const isThunderhead = reserveId === 'thunderhead_peaks';
  const reserveOutposts = getOutpostsForReserve(reserveId);
  const root = new THREE.Group();
  const obstacles: TreeObstacle[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const stationAnchors: Array<{ station: 'dock' | 'vehicle' | 'trader'; outpostId: string; x: number; z: number; r: number }> = [];
  const lanterns: THREE.Mesh[] = [];

  const camp = getCampCoords(reserveId);

  // =========================================================================
  // 1. BASE CAMP EAST HARBOR DOCK (Rebuilt Sculpted Cedar Timber + Ramp Buried Into Ground)
  // =========================================================================
  const dockGroup = new THREE.Group();
  dockGroup.position.set(camp.x, 0, camp.z);
  root.add(dockGroup);

  const deckTopY = DOCK_SURFACE_Y; // -0.54 walkable surface
  const rampStartX = 23.75;
  const rampEndX = 30.6;
  const rampDx = rampEndX - rampStartX;
  const rampDy = CAMP_ELEVATION - deckTopY;
  const rampSlopeAngle = Math.atan2(rampDy, rampDx); // downward angle going +X
  const rampLen = Math.hypot(rampDx, rampDy);

  // Reusable sculpted beveled plank builder (ExtrudeGeometry — zero bare BoxGeometry slabs)
  const makeBeveledPlank = (lenX: number, thickY: number, widthZ: number): THREE.BufferGeometry => {
    const hw = lenX * 0.5;
    const hh = thickY * 0.5;
    const s = new THREE.Shape();
    s.moveTo(-hw, -hh);
    s.lineTo(hw, -hh);
    s.lineTo(hw, hh);
    s.lineTo(-hw, hh);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: widthZ,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    g.translate(0, 0, -widthZ * 0.5);
    return g;
  };

  // A. Sculpted Stone Bank Retaining Abutment & Ground-Embedded Apron (x = 21.5 .. 24.0)
  const apronDx = 23.82 - 21.45;
  const apronDrop = 0.58;
  const apronLen = Math.hypot(apronDx, apronDrop);
  const apronAngle = -Math.atan2(apronDrop, apronDx);
  const apronStringerGeo = makeBeveledPlank(apronLen + 0.35, 0.24, 0.24);
  disposables.push(apronStringerGeo);
  for (const sz of [-1.42, -0.48, 0.48, 1.42]) {
    const str = new THREE.Mesh(apronStringerGeo, materials.pineBark);
    str.position.set(22.64, CAMP_ELEVATION - apronDrop * 0.5 - 0.1, sz);
    str.rotation.z = -apronAngle;
    str.castShadow = !isSoftwareGl;
    str.receiveShadow = true;
    dockGroup.add(str);
  }

  // Embedded ground transition planks emerging from earth (x = 21.9 .. 23.75)
  const apronPlankGeo = makeBeveledPlank(0.28, 0.075, 3.36);
  disposables.push(apronPlankGeo);
  for (let i = 0; i < 6; i++) {
    const frac = i / 5;
    const px = THREE.MathUtils.lerp(22.05, 23.68, frac);
    const py = THREE.MathUtils.lerp(CAMP_ELEVATION - 0.26, CAMP_ELEVATION - 0.035, frac);
    const pm = new THREE.Mesh(apronPlankGeo, i % 2 === 0 ? materials.cedarWood : materials.oakBark);
    pm.position.set(px, py, 0);
    pm.rotation.z = 0.14;
    pm.castShadow = !isSoftwareGl;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  // Curb Stone Headwall Cheeks flanking the buried ramp mouth
  const cheekShape = new THREE.Shape();
  cheekShape.moveTo(21.4, CAMP_ELEVATION - 0.9);
  cheekShape.lineTo(24.8, CAMP_ELEVATION - 1.9);
  cheekShape.lineTo(24.6, CAMP_ELEVATION - 0.15);
  cheekShape.quadraticCurveTo(23.1, CAMP_ELEVATION + 0.26, 21.5, CAMP_ELEVATION - 0.06);
  cheekShape.closePath();
  const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  cheekGeo.translate(0, 0, -0.18);
  disposables.push(cheekGeo);
  for (const cz of [-1.86, 1.86]) {
    const ck = new THREE.Mesh(cheekGeo, materials.stoneHearth);
    ck.position.z = cz;
    ck.castShadow = !isSoftwareGl;
    ck.receiveShadow = true;
    dockGroup.add(ck);
  }

  // B. Main Sloped Access Ramp (x = 23.75 .. 30.6)
  const rampStringerGeo = makeBeveledPlank(rampLen + 0.65, 0.24, 0.22);
  disposables.push(rampStringerGeo);
  for (const sz of [-1.42, 0, 1.42]) {
    const str = new THREE.Mesh(rampStringerGeo, materials.pineBark);
    str.position.set(
      (rampStartX + rampEndX) * 0.5 - Math.sin(rampSlopeAngle) * 0.12,
      (CAMP_ELEVATION + deckTopY) * 0.5 - Math.cos(rampSlopeAngle) * 0.14,
      sz
    );
    str.rotation.z = -rampSlopeAngle;
    str.castShadow = !isSoftwareGl;
    str.receiveShadow = true;
    dockGroup.add(str);
  }

  const rampPlankGeo = makeBeveledPlank(0.32, 0.08, 3.46);
  disposables.push(rampPlankGeo);
  const rampPlankCount = 20;
  for (let i = 0; i < rampPlankCount; i++) {
    const t = (i + 0.5) / rampPlankCount;
    const px = THREE.MathUtils.lerp(rampStartX, rampEndX, t);
    const py = THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, t) - 0.042;
    const pm = new THREE.Mesh(rampPlankGeo, i % 3 === 0 ? materials.oakBark : materials.cedarWood);
    pm.position.set(px, py, 0);
    pm.rotation.z = -rampSlopeAngle;
    pm.castShadow = false;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  // C. Main Harbor Pier (x = 30.3 .. 40.8, |z| <= 2.0)
  const pierBeamGeo = makeBeveledPlank(10.5, 0.24, 0.22);
  disposables.push(pierBeamGeo);
  for (const bz of [-1.62, 0, 1.62]) {
    const bm = new THREE.Mesh(pierBeamGeo, materials.pineBark);
    bm.position.set(35.55, deckTopY - 0.19, bz);
    bm.castShadow = false;
    dockGroup.add(bm);
  }

  const pierPlankGeo = makeBeveledPlank(0.32, 0.085, 3.92);
  disposables.push(pierPlankGeo);
  for (let i = 0; i < 29; i++) {
    const px = 30.48 + i * 0.36;
    const pm = new THREE.Mesh(pierPlankGeo, i % 4 === 0 ? materials.oakBark : materials.cedarWood);
    pm.position.set(px, deckTopY - 0.042, 0);
    pm.castShadow = false;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  // D. T-Head Mooring Platform (x = 38.2 .. 41.0, |z| <= 5.0)
  const tBeamGeo = makeBeveledPlank(0.22, 0.24, 9.8);
  disposables.push(tBeamGeo);
  for (const bx of [38.55, 40.65]) {
    const tb = new THREE.Mesh(tBeamGeo, materials.pineBark);
    tb.position.set(bx, deckTopY - 0.19, 0);
    dockGroup.add(tb);
  }
  const tWingPlankGeo = makeBeveledPlank(2.74, 0.085, 0.34);
  disposables.push(tWingPlankGeo);
  for (let zi = -12; zi <= 12; zi++) {
    const pz = zi * 0.39;
    if (Math.abs(pz) < 1.92) continue;
    const pm = new THREE.Mesh(tWingPlankGeo, zi % 3 === 0 ? materials.oakBark : materials.cedarWood);
    pm.position.set(39.6, deckTopY - 0.042, pz);
    pm.castShadow = false;
    pm.receiveShadow = true;
    dockGroup.add(pm);
  }

  const rubRailGeo = makeBeveledPlank(0.14, 0.14, 9.9);
  disposables.push(rubRailGeo);
  const rubRail = new THREE.Mesh(rubRailGeo, materials.charredLog);
  rubRail.position.set(40.98, deckTopY - 0.14, 0);
  dockGroup.add(rubRail);

  // E. Turned Timber Mooring Pilings + Coiled Hemp Ropes
  const buildTurnedPiling = (topAboveDeck: number) => {
    const pts = [
      new THREE.Vector2(0, -3.7),
      new THREE.Vector2(0.19, -3.7),
      new THREE.Vector2(0.165, 0),
      new THREE.Vector2(0.145, topAboveDeck * 0.72),
      new THREE.Vector2(0.118, topAboveDeck * 0.77),
      new THREE.Vector2(0.142, topAboveDeck * 0.83),
      new THREE.Vector2(0.135, topAboveDeck - 0.06),
      new THREE.Vector2(0.0, topAboveDeck + 0.04),
    ];
    return new THREE.LatheGeometry(pts, 12);
  };

  const ropeCoilGeo = new THREE.TorusGeometry(0.165, 0.032, 7, 14);
  ropeCoilGeo.rotateX(Math.PI / 2);
  const cleatGeo = makeBeveledPlank(0.11, 0.055, 0.38);
  disposables.push(ropeCoilGeo, cleatGeo);

  const pilingCoords: Array<[number, number, number, boolean]> = [
    [23.9, -1.85, 1.05, false],
    [23.9, 1.85, 1.05, false],
    [27.2, -1.85, 1.05, false],
    [27.2, 1.85, 1.05, false],
    [30.6, -2.02, 1.15, true],
    [30.6, 2.02, 1.15, true],
    [34.6, -2.02, 1.15, true],
    [34.6, 2.02, 1.15, true],
    [38.4, -4.92, 1.45, true],
    [38.4, 4.92, 1.45, true],
    [40.9, -4.92, 1.55, true],
    [40.9, 4.92, 1.55, true],
    [40.9, -2.02, 1.4, true],
    [40.9, 2.02, 1.4, true],
  ];

  for (const [px, pz, topH, hasRope] of pilingCoords) {
    const baseDeck = px < 30.6 ? THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, THREE.MathUtils.clamp((px - rampStartX) / rampDx, 0, 1)) : deckTopY;
    const pGeo = buildTurnedPiling(topH);
    const pm = new THREE.Mesh(pGeo, materials.pineBark);
    pm.position.set(px, baseDeck, pz);
    pm.castShadow = !isSoftwareGl;
    dockGroup.add(pm);
    disposables.push(pGeo);

    if (hasRope) {
      const coil = new THREE.Mesh(ropeCoilGeo, materials.antler);
      coil.position.set(px, baseDeck + topH * 0.78, pz);
      dockGroup.add(coil);
    }
  }

  for (const [cx, cz, ry] of [
    [34.2, -1.84, 0],
    [34.2, 1.84, 0],
    [40.75, -3.4, Math.PI * 0.5],
    [40.75, 3.4, Math.PI * 0.5],
    [40.75, -0.8, Math.PI * 0.5],
    [40.75, 0.8, Math.PI * 0.5],
  ] as Array<[number, number, number]>) {
    const cleat = new THREE.Mesh(cleatGeo, materials.brassAccent);
    cleat.position.set(cx, deckTopY + 0.03, cz);
    cleat.rotation.y = ry;
    dockGroup.add(cleat);
  }

  // F. Catenary Hemp Rope Guardrails
  for (const sideZ of [-1.85, 1.85]) {
    const railX = sideZ < 0 ? -1 : 1;
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(23.9, CAMP_ELEVATION + 0.84, sideZ),
      new THREE.Vector3(25.55, THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, 0.25) + 0.74, sideZ),
      new THREE.Vector3(27.2, THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, 0.5) + 0.84, sideZ),
      new THREE.Vector3(28.9, THREE.MathUtils.lerp(CAMP_ELEVATION, deckTopY, 0.75) + 0.74, sideZ),
      new THREE.Vector3(30.6, deckTopY + 0.92, railX * 2.02),
      new THREE.Vector3(32.6, deckTopY + 0.8, railX * 2.02),
      new THREE.Vector3(34.6, deckTopY + 0.92, railX * 2.02),
      new THREE.Vector3(36.5, deckTopY + 0.8, railX * 2.02),
      new THREE.Vector3(38.4, deckTopY + 0.94, railX * 2.02),
    ]);
    const rGeo = new THREE.TubeGeometry(rCurve, 26, 0.028, 6, false);
    const rMesh = new THREE.Mesh(rGeo, materials.antler);
    rMesh.castShadow = !isSoftwareGl;
    dockGroup.add(rMesh);
    disposables.push(rGeo);
  }

  // G. Sculpted Wrought-Iron Gooseneck Harbor Lantern at Dock Head
  const lanternArmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(40.9, deckTopY + 1.5, -4.92),
    new THREE.Vector3(40.9, deckTopY + 2.25, -4.92),
    new THREE.Vector3(40.6, deckTopY + 2.55, -4.65),
    new THREE.Vector3(40.35, deckTopY + 2.38, -4.45),
  ]);
  const armGeo = new THREE.TubeGeometry(lanternArmCurve, 12, 0.032, 7, false);
  const cowlLanternGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.11, 0.03),
      new THREE.Vector2(0.08, 0.1),
      new THREE.Vector2(0.14, 0.28),
      new THREE.Vector2(0.04, 0.36),
      new THREE.Vector2(0, 0.38),
    ],
    10
  );
  const mantleGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0, 0.08),
      new THREE.Vector2(0.075, 0.14),
      new THREE.Vector2(0.075, 0.24),
      new THREE.Vector2(0, 0.27),
    ],
    10
  );
  const lanternCap = new THREE.Mesh(cowlLanternGeo, materials.brassAccent);
  lanternCap.position.set(40.35, deckTopY + 2.0, -4.45);
  const dockLantern = new THREE.Mesh(mantleGeo, materials.fireGlow);
  dockLantern.position.set(40.35, deckTopY + 2.0, -4.45);
  dockGroup.add(new THREE.Mesh(armGeo, materials.rifleSteel), lanternCap, dockLantern);
  lanterns.push(dockLantern);
  disposables.push(armGeo, cowlLanternGeo, mantleGeo);

  stationAnchors.push({ station: 'dock', outpostId: 'base_camp', x: camp.x + 35.5, z: camp.z, r: 7.5 });

  // =========================================================================
  // 2. BIOME OUTPOSTS (Every Single Vehicle Bay & Cultural Trading Post Unique!)
  // =========================================================================
  if (isThunderhead) {
    const harborSign = buildHangingSignboard(
      'SOVEREIGN HARBOR',
      'DRIFT BOATS · JET CRUISER',
      '#1e252d',
      '#d9a441',
      '#f4efe4',
      materials,
      disposables
    );
    harborSign.position.set(24.8, CAMP_ELEVATION + 1.45, -2.25);
    harborSign.rotation.y = -Math.PI * 0.42;
    harborSign.scale.setScalar(0.75);
    dockGroup.add(harborSign);

    const brassCapGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.09, 8);
    const lanternGlassGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8);
    disposables.push(brassCapGeo, lanternGlassGeo);
    for (const [px, pz, topH] of pilingCoords) {
      if (px < 38) continue;
      const cap = new THREE.Mesh(brassCapGeo, materials.brassAccent);
      cap.position.set(px, deckTopY + topH + 0.24, pz);
      const glow = new THREE.Mesh(lanternGlassGeo, materials.fireGlow);
      glow.position.set(px, deckTopY + topH + 0.11, pz);
      dockGroup.add(cap, glow);
    }
  } else if (isTianShan) {
    const harborSign = buildHangingSignboard(
      'RIVER LANDING PIER',
      'SAFARI CANOES · RIVER BOATS',
      '#3c2a19',
      '#d9a14a',
      '#f7efe2',
      materials,
      disposables
    );
    harborSign.position.set(24.8, CAMP_ELEVATION + 1.45, -2.25);
    harborSign.rotation.y = -Math.PI * 0.42;
    harborSign.scale.setScalar(0.75);
    dockGroup.add(harborSign);

    const lanternCapGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 8);
    const lanternGlassGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.18, 8);
    disposables.push(lanternCapGeo, lanternGlassGeo);
    for (const [px, pz, topH] of pilingCoords) {
      if (px < 38) continue;
      const cap = new THREE.Mesh(lanternCapGeo, materials.brassAccent);
      cap.position.set(px, deckTopY + topH + 0.22, pz);
      const glow = new THREE.Mesh(lanternGlassGeo, materials.fireGlow);
      glow.position.set(px, deckTopY + topH + 0.1, pz);
      dockGroup.add(cap, glow);
    }
  } else if (isYukon) {
    const harborSign = buildHangingSignboard(
      'ICEBREAKER HARBOR',
      'ARCTIC KAYAKS · JET SKIFF',
      '#1b2d3c',
      '#7fb3d5',
      '#edf4fa',
      materials,
      disposables
    );
    harborSign.position.set(24.8, CAMP_ELEVATION + 1.45, -2.25);
    harborSign.rotation.y = -Math.PI * 0.42;
    harborSign.scale.setScalar(0.75);
    dockGroup.add(harborSign);

    const pilingSnowGeo = new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    pilingSnowGeo.scale(1.05, 0.65, 1.05);
    disposables.push(pilingSnowGeo);
    for (const [px, pz, topH] of pilingCoords) {
      const baseDeck =
        px < 30.6
          ? THREE.MathUtils.lerp(
              CAMP_ELEVATION,
              deckTopY,
              THREE.MathUtils.clamp((px - rampStartX) / rampDx, 0, 1)
            )
          : deckTopY;
      const cap = new THREE.Mesh(pilingSnowGeo, materials.yukonSnowMat);
      cap.position.set(px, baseDeck + topH + 0.02, pz);
      dockGroup.add(cap);
    }
  }

  mergeStaticGroupMeshes(dockGroup, disposables, { exclude: new Set<THREE.Object3D>(lanterns) });

  for (const op of reserveOutposts) {
    if (op.id === 'base_camp') continue;
    const theme = getOutpostTheme(reserveId, op.id);
    const baseY = groundHeightAt(op.x, op.z, reserveId);
    const site = new THREE.Group();
    site.position.set(op.x, baseY, op.z);
    root.add(site);

    // Outpost Campfire & Glowing Beacon Post
    const stoneRingGeo = new THREE.TorusGeometry(0.85, 0.18, 6, 12);
    stoneRingGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(stoneRingGeo, materials.stoneHearth);
    ring.position.y = 0.08;
    const fireConeGeo = new THREE.ConeGeometry(0.36, 0.85, 7);
    const fireCone = new THREE.Mesh(fireConeGeo, materials.fireGlow);
    fireCone.position.y = 0.42;
    site.add(ring, fireCone);
    lanterns.push(fireCone);
    disposables.push(stoneRingGeo, fireConeGeo);

    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.1, 7);
    const post = new THREE.Mesh(
      postGeo,
      theme.isSnowy ? materials.frostTimber : materials.cedarWood
    );
    post.position.set(0, 1.55, -2.5);
    const lampGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const lamp = new THREE.Mesh(lampGeo, materials.fireGlow);
    lamp.position.set(0, 3.15, -2.5);
    site.add(post, lamp);
    lanterns.push(lamp);
    disposables.push(postGeo, lampGeo);

    // Station 1: Unique Vehicle Outfitter Bay (West side of outpost)
    const vehHolder = buildVehicleShopTent(theme, materials, disposables, lanterns, !isSoftwareGl);
    vehHolder.position.set(-5.8, 0, 1.5);
    vehHolder.rotation.y = Math.PI * 0.35;
    site.add(vehHolder);
    stationAnchors.push({ station: 'vehicle', outpostId: op.id, x: op.x - 5.8, z: op.z + 1.5, r: 5.8 });
    obstacles.push({ x: op.x - 5.8, z: op.z + 1.5, radius: 2.5 });

    // Station 2: Unique Native / Cultural Call Trader Building (East side of outpost)
    const tipiHolder = buildSculptedTipi(theme, materials, disposables, lanterns, !isSoftwareGl);
    tipiHolder.position.set(5.8, 0, 1.5);
    tipiHolder.rotation.y = -Math.PI * 0.35;
    site.add(tipiHolder);
    stationAnchors.push({ station: 'trader', outpostId: op.id, x: op.x + 5.8, z: op.z + 1.5, r: 5.8 });
    obstacles.push({ x: op.x + 5.8, z: op.z + 1.5, radius: 2.5 });

    mergeStaticGroupMeshes(site, disposables, { exclude: new Set<THREE.Object3D>(lanterns) });
  }

  // =========================================================================
  // 3. ISLAND SUSPENSION ROPE BRIDGES (Links Island Vehicle Depots to Mainland)
  // =========================================================================
  for (const bridgeSpec of getActiveBridgeSpecs(reserveId)) {
    const bridgeGroup = buildForestRopeBridge(
      materials,
      disposables,
      obstacles,
      lanterns,
      !isSoftwareGl,
      reserveId,
      bridgeSpec
    );
    root.add(bridgeGroup);
  }

  scene.add(root);

  return {
    group: root,
    obstacles,
    checkNearbyStation: (px, pz) => {
      let best: { hit: OutpostStationHit; d: number } | null = null;
      for (const a of stationAnchors) {
        const d = Math.hypot(px - a.x, pz - a.z);
        if (d <= a.r && (!best || d < best.d)) {
          best = { hit: { station: a.station, outpostId: a.outpostId }, d };
        }
      }
      return best ? best.hit : null;
    },
    checkDiscovery: (px, pz, discovered) => {
      for (const op of reserveOutposts) {
        if (op.alwaysUnlocked || discovered.includes(op.id)) continue;
        if (Math.hypot(px - op.x, pz - op.z) < 26) {
          return op.id;
        }
      }
      return null;
    },
    update: (elapsed) => {
      for (let i = 0; i < lanterns.length; i++) {
        const sc = 0.92 + Math.sin(elapsed * 8 + i * 1.9) * 0.12;
        lanterns[i].scale.setScalar(sc);
      }
    },
    dispose: () => {
      scene.remove(root);
      disposables.forEach((d) => d.dispose());
    },
  };
}

export type OutpostRelatedStation = Extract<CampStationId, 'dock' | 'vehicle' | 'trader'>;
