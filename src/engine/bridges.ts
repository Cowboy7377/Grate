import * as THREE from 'three';
import { ReserveId } from '../types/game';
import { TreeObstacle } from './environment';
import { MaterialLibrary } from './materials';
import { mergeStaticGroupMeshes } from './meshMerge';
import { buildHangingSignboard, makeBeveledSlab } from './shopArchitecture';
import {
  CREEK_WATER_LEVEL,
  getActiveBridgeSpec,
  renderedTerrainHeightAt,
  ropeBridgeSpecCenterYAtT,
  RopeBridgeSpec,
} from './terrain';

function makeTwistedHempTexture(isYukon = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = isYukon ? '#8b8f94' : '#9b7b4c';
  ctx.fillRect(0, 0, 256, 256);

  // Diagonal braided hemp strands
  for (let i = -256; i < 512; i += 14) {
    ctx.strokeStyle = isYukon
      ? i % 28 === 0
        ? '#5b6169'
        : '#adb4bc'
      : i % 28 === 0
        ? '#6e522c'
        : '#b7945e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.strokeStyle = isYukon ? 'rgba(220, 232, 245, 0.25)' : 'rgba(42, 28, 12, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i + 4, 0);
    ctx.lineTo(i + 260, 256);
    ctx.stroke();
  }

  // Fine fibrous grain speckles
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(245, 224, 178, 0.12)' : 'rgba(48, 32, 14, 0.14)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the ultra-detailed rustic timber suspension rope bridge connecting
 * each reserve's Vehicle Station Island across deep water to the continuous mainland shore.
 */
export function buildForestRopeBridge(
  materials: MaterialLibrary,
  disposables: Array<{ dispose: () => void }>,
  obstacles: TreeObstacle[],
  lanterns: THREE.Mesh[],
  castShadow: boolean,
  reserveId: ReserveId = 'timberline',
  bridgeSpec?: RopeBridgeSpec
): THREE.Group {
  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';
  const isThunderhead = reserveId === 'thunderhead_peaks';
  const spec = bridgeSpec ?? getActiveBridgeSpec(reserveId);
  const {
    startX,
    startZ,
    startY,
    endY,
    length: L,
    halfWidth,
    ux,
    uz,
  } = spec;

  const root = new THREE.Group();
  root.position.set(startX, 0, startZ);
  // Rotate so local +Z aligns with (ux, uz) and local +X aligns with (uz, -ux)
  root.rotation.y = Math.atan2(ux, uz);

  const localToWorldXZ = (lx: number, ls: number): [number, number] => [
    startX + ls * ux + lx * uz,
    startZ + ls * uz - lx * ux,
  ];

  // Hemp rope material (steel-core frosted cable in Yukon/Thunderhead, natural manila in Timberline/Tian Shan)
  const hempTex = makeTwistedHempTexture(isYukon || isThunderhead);
  const ropeMat = new THREE.MeshStandardMaterial({
    map: hempTex,
    roughness: isThunderhead ? 0.62 : isYukon ? 0.88 : 0.92,
    metalness: isThunderhead ? 0.42 : 0.02,
  });
  const plankWoodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: isYukon || isThunderhead ? 0.82 : 0.86,
    metalness: 0.04,
  });
  const ironBracketMat = new THREE.MeshStandardMaterial({
    color: isYukon ? 0x7b8892 : isThunderhead ? 0x454d55 : isTianShan ? 0x2a241d : 0x26292c,
    roughness: isYukon ? 0.36 : isThunderhead ? 0.4 : isTianShan ? 0.52 : 0.45,
    metalness: isYukon ? 0.8 : isThunderhead ? 0.84 : isTianShan ? 0.72 : 0.78,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xeaf1f7,
    roughness: 0.74,
    metalness: 0.02,
  });
  const primaryTimberMat = isYukon
    ? materials.frostTimber
    : isThunderhead
      ? materials.oakBark
      : isTianShan
        ? materials.oakBark
        : materials.pineBark;
  const secondaryTimberMat = isYukon
    ? materials.birchBark
    : isThunderhead
      ? materials.pineBark
      : isTianShan
        ? materials.cedarWood
        : materials.oakBark;
  const trimTimberMat = isYukon
    ? materials.frostTimber
    : isThunderhead
      ? materials.cedarWood
      : isTianShan
        ? materials.pineBark
        : materials.cedarWood;
  disposables.push(hempTex, ropeMat, plankWoodMat, ironBracketMat, snowCapMat);

  const slopeAtT = (t: number): number => {
    const eps = 0.006;
    const t0 = Math.max(0, t - eps);
    const t1 = Math.min(1, t + eps);
    const dy = ropeBridgeSpecCenterYAtT(spec, t1) - ropeBridgeSpecCenterYAtT(spec, t0);
    const ds = (t1 - t0) * L;
    return Math.atan2(dy, ds);
  };

  // =========================================================================
  // 1. DRY-LAID STONE ABUTMENT WINGWALLS, RIPRAP BOULDERS & EARTH RAMPS
  // =========================================================================
  const buildShoreAbutment = (sPos: number, dirSign: number, deckY: number) => {
    const ab = new THREE.Group();
    ab.position.set(0, 0, sPos);

    // Beveled stone cheek wingwalls seated deep into shore soil (-3.2m below deck)
    const wallLen = 4.6;
    const wallGeo = makeBeveledSlab(0.55, 3.6, wallLen, 0.05);
    disposables.push(wallGeo);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, materials.stoneHearth);
      wall.position.set(side * (halfWidth + 0.34), deckY - 1.45, dirSign * 0.4);
      wall.castShadow = false;
      wall.receiveShadow = true;
      ab.add(wall);

      // Sloped stone coping cap on wingwall (with multi-layer snow drift blanket in Yukon)
      const capGeo = makeBeveledSlab(0.68, 0.16, wallLen + 0.25, 0.03);
      const cap = new THREE.Mesh(capGeo, isYukon ? snowCapMat : materials.rock);
      cap.position.set(side * (halfWidth + 0.34), deckY + 0.36, dirSign * 0.4);
      cap.castShadow = false;
      ab.add(cap);
      disposables.push(capGeo);

      if (isYukon) {
        const driftPillowGeo = new THREE.SphereGeometry(0.42, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
        driftPillowGeo.scale(0.92, 0.45, 2.2);
        const pillow = new THREE.Mesh(driftPillowGeo, snowCapMat);
        pillow.position.set(side * (halfWidth + 0.34), deckY + 0.44, dirSign * 0.38);
        ab.add(pillow);
        disposables.push(driftPillowGeo);
      }
    }

    // Embedded entry sill log & timber approach threshold planks
    const sillGeo = makeBeveledSlab(halfWidth * 2 + 0.6, 0.24, 0.36, 0.025);
    const sill = new THREE.Mesh(sillGeo, primaryTimberMat);
    sill.position.set(0, deckY - 0.14, 0);
    sill.castShadow = castShadow;
    sill.receiveShadow = true;
    ab.add(sill);
    disposables.push(sillGeo);

    // 4 sloped embedded entry planks blending smoothly into terrain
    const apronPlankGeo = makeBeveledSlab(halfWidth * 2 - 0.12, 0.08, 0.42, 0.012);
    disposables.push(apronPlankGeo);
    for (let i = 1; i <= 4; i++) {
      const sOff = -dirSign * (i * 0.44);
      const [wx, wz] = localToWorldXZ(0, sPos + sOff);
      const gy = renderedTerrainHeightAt(wx, wz, reserveId);
      const frac = i / 4.2;
      const py = THREE.MathUtils.lerp(deckY - 0.04, gy - 0.02, frac);
      const ap = new THREE.Mesh(apronPlankGeo, i % 2 === 0 ? secondaryTimberMat : trimTimberMat);
      ap.position.set(0, py, sOff);
      ap.rotation.x = dirSign * 0.08;
      ap.receiveShadow = true;
      ab.add(ap);
    }

    // River-cobble riprap boulders flanking both abutment toes
    const ripGeo = new THREE.DodecahedronGeometry(0.45, 1);
    disposables.push(ripGeo);
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const b = new THREE.Mesh(ripGeo, materials.stoneHearth);
      const bx = side * (halfWidth + 0.72 + (i % 3) * 0.32);
      const bs = (i - 4) * 0.55;
      const [wx, wz] = localToWorldXZ(bx, sPos + bs);
      const gy = renderedTerrainHeightAt(wx, wz, reserveId);
      b.position.set(bx, gy + 0.12, bs);
      b.scale.set(1.1 + (i % 2) * 0.35, 0.75, 1.0 + (i % 3) * 0.2);
      b.rotation.set(i * 0.4, i * 1.1, 0.2);
      b.receiveShadow = true;
      ab.add(b);
    }

    // Deadman timber & iron cable anchor blocks buried behind the tower
    const anchorS = -dirSign * 3.8;
    const [axW, azW] = localToWorldXZ(0, sPos + anchorS);
    const anchorBaseY = renderedTerrainHeightAt(axW, azW, reserveId);
    const anchorLogGeo = new THREE.CylinderGeometry(0.2, 0.24, 1.2, 10);
    anchorLogGeo.rotateZ(Math.PI / 2);
    const ironRingGeo = new THREE.TorusGeometry(0.14, 0.032, 6, 12);
    disposables.push(anchorLogGeo, ironRingGeo);
    for (const side of [-1, 1]) {
      const al = new THREE.Mesh(anchorLogGeo, materials.charredLog);
      al.position.set(side * (halfWidth + 0.55), anchorBaseY + 0.08, anchorS);
      ab.add(al);
      const ir = new THREE.Mesh(ironRingGeo, ironBracketMat);
      ir.position.set(side * (halfWidth + 0.35), anchorBaseY + 0.22, anchorS);
      ir.rotation.y = Math.PI / 2;
      ab.add(ir);
    }

    root.add(ab);
  };

  buildShoreAbutment(0, 1, startY);
  buildShoreAbutment(L, -1, endY);

  // =========================================================================
  // 2. TWIN HEAVY TIMBER SUSPENSION PORTAL TOWERS + STORM LANTERNS
  // =========================================================================
  const towerHeightAboveDeck = 4.1;
  const cableSaddleHeight = 3.85;
  const towerOffsetX = halfWidth + 0.32;

  const towerPostPts = [
    new THREE.Vector2(0, -1.8),
    new THREE.Vector2(0.24, -1.8),
    new THREE.Vector2(0.21, 0),
    new THREE.Vector2(0.18, towerHeightAboveDeck * 0.5),
    new THREE.Vector2(0.16, towerHeightAboveDeck - 0.1),
    new THREE.Vector2(0.19, towerHeightAboveDeck),
    new THREE.Vector2(0, towerHeightAboveDeck + 0.14),
  ];
  const towerPostGeo = new THREE.LatheGeometry(towerPostPts, 10);
  const crossHeaderGeo = makeBeveledSlab(towerOffsetX * 2 + 0.9, 0.32, 0.34, 0.025);
  const kneeBraceGeo = makeBeveledSlab(0.16, 1.35, 0.16, 0.015);
  const ironSaddleGeo = makeBeveledSlab(0.32, 0.24, 0.44, 0.02);
  const boltGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.42, 6);
  boltGeo.rotateX(Math.PI / 2);
  const lanternBulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const lanternCageGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.28, 6);
  disposables.push(
    towerPostGeo,
    crossHeaderGeo,
    kneeBraceGeo,
    ironSaddleGeo,
    boltGeo,
    lanternBulbGeo,
    lanternCageGeo
  );

  const buildPortalTower = (sTower: number, deckY: number, isEntranceSide: boolean) => {
    const tg = new THREE.Group();
    tg.position.set(0, deckY, sTower);

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(towerPostGeo, primaryTimberMat);
      post.position.set(side * towerOffsetX, 0, 0);
      post.castShadow = castShadow;
      post.receiveShadow = true;
      tg.add(post);

      // Sloped exterior timber back-stay strut bracing tower down into abutment stone
      const stayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * (towerOffsetX + 0.05), 3.3, 0),
        new THREE.Vector3(side * (towerOffsetX + 0.18), 0.15, isEntranceSide ? -2.2 : 2.2),
      ]);
      const stayGeo = new THREE.TubeGeometry(stayCurve, 5, 0.11, 7, false);
      const stay = new THREE.Mesh(stayGeo, secondaryTimberMat);
      stay.castShadow = castShadow;
      tg.add(stay);
      disposables.push(stayGeo);

      // Iron / galvanized cable saddle bracket & twin hex bolts at top of tower
      const saddle = new THREE.Mesh(ironSaddleGeo, ironBracketMat);
      saddle.position.set(side * towerOffsetX, cableSaddleHeight, 0);
      tg.add(saddle);

      const bolt = new THREE.Mesh(boltGeo, isYukon ? ironBracketMat : materials.brassAccent);
      bolt.position.set(side * towerOffsetX, 3.62, 0);
      tg.add(bolt);

      // Angled timber knee brace supporting upper cross-header
      const brace = new THREE.Mesh(kneeBraceGeo, secondaryTimberMat);
      brace.position.set(side * (towerOffsetX - 0.52), 3.18, 0);
      brace.rotation.z = side * -0.78;
      tg.add(brace);
    }

    // Double mortised overhead cross-headers (clear height 3.7m above deck)
    const headerTop = new THREE.Mesh(crossHeaderGeo, trimTimberMat);
    headerTop.position.set(0, 3.82, 0);
    headerTop.castShadow = castShadow;
    tg.add(headerTop);

    const headerLower = new THREE.Mesh(crossHeaderGeo, secondaryTimberMat);
    headerLower.position.set(0, 3.38, 0);
    headerLower.scale.set(0.96, 0.65, 0.72);
    tg.add(headerLower);

    if (isYukon) {
      // Multi-layered snow cornice & pillow drift along upper bridge portal cross-header + icicles
      const snowCapGeo = makeBeveledSlab(towerOffsetX * 2 + 1.05, 0.14, 0.42, 0.03);
      const snowCap = new THREE.Mesh(snowCapGeo, snowCapMat);
      snowCap.position.set(0, 4.02, 0);
      const upperPillowGeo = new THREE.SphereGeometry(0.45, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
      upperPillowGeo.scale(towerOffsetX * 2.0, 0.38, 0.42);
      const upperPillow = new THREE.Mesh(upperPillowGeo, snowCapMat);
      upperPillow.position.set(0, 4.09, 0);
      const icicleGeo = new THREE.ConeGeometry(0.032, 0.28, 5);
      tg.add(snowCap, upperPillow);
      disposables.push(snowCapGeo, upperPillowGeo, icicleGeo);
      for (let ix = -2.2; ix <= 2.2; ix += 0.44) {
        const ic = new THREE.Mesh(icicleGeo, ironBracketMat);
        ic.position.set(ix, 3.22 - (Math.abs(ix) % 0.6) * 0.08, 0.14);
        ic.scale.y = 0.72 + ((Math.round(ix * 10) + 10) % 4) * 0.18;
        ic.rotation.x = Math.PI;
        tg.add(ic);
      }
    }

    // Glowing portal lantern hanging on inward bracket
    const lanternArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-towerOffsetX + 0.15, 2.7, 0),
      new THREE.Vector3(-towerOffsetX + 0.56, 2.86, 0),
      new THREE.Vector3(-towerOffsetX + 0.62, 2.66, 0),
    ]);
    const armGeo = new THREE.TubeGeometry(lanternArmCurve, 8, 0.025, 6, false);
    const cage = new THREE.Mesh(lanternCageGeo, ironBracketMat);
    cage.position.set(-towerOffsetX + 0.62, 2.52, 0);
    const bulb = new THREE.Mesh(lanternBulbGeo, materials.fireGlow);
    bulb.position.set(-towerOffsetX + 0.62, 2.52, 0);
    tg.add(new THREE.Mesh(armGeo, ironBracketMat), cage, bulb);
    lanterns.push(bulb);
    disposables.push(armGeo);

    // Carved trail signboard on the Outpost entrance portal
    if (isEntranceSide) {
      const sign = buildHangingSignboard(
        spec.signTitle,
        spec.signSubtitle,
        isYukon ? '#1c2b3a' : isThunderhead ? '#24292e' : isTianShan ? '#3e2d1b' : '#3a2617',
        isYukon ? '#7fb3d5' : isThunderhead ? '#d9a441' : isTianShan ? '#d2a24c' : '#d49b35',
        isYukon ? '#edf4fa' : isThunderhead ? '#f4f1e8' : isTianShan ? '#f6ebd7' : '#f2efe9',
        materials,
        disposables
      );
      sign.position.set(towerOffsetX - 0.18, 2.55, -0.32);
      sign.rotation.y = Math.PI;
      sign.scale.setScalar(0.68);
      tg.add(sign);
    }

    root.add(tg);
  };

  buildPortalTower(1.6, ropeBridgeSpecCenterYAtT(spec, 1.6 / L), true);
  buildPortalTower(L - 1.6, ropeBridgeSpecCenterYAtT(spec, (L - 1.6) / L), false);

  // =========================================================================
  // 3. TWO INTERMEDIATE LAKEBED TIMBER PILE BENTS (Structural Mid-Span Piers)
  // =========================================================================
  const bentPilePts = [
    new THREE.Vector2(0, -6.5),
    new THREE.Vector2(0.21, -6.5),
    new THREE.Vector2(0.18, -0.35),
    new THREE.Vector2(0.17, 0),
    new THREE.Vector2(0, 0.04),
  ];
  const bentPileGeo = new THREE.LatheGeometry(bentPilePts, 9);
  const bentCapGeo = makeBeveledSlab(halfWidth * 2 + 1.25, 0.28, 0.34, 0.02);
  const bentCollarGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.14, 10);
  disposables.push(bentPileGeo, bentCapGeo, bentCollarGeo);

  for (const tBent of [0.3, 0.7]) {
    const sBent = tBent * L;
    const deckY = ropeBridgeSpecCenterYAtT(spec, tBent);
    const bg = new THREE.Group();
    bg.position.set(0, deckY - 0.24, sBent);

    const cap = new THREE.Mesh(bentCapGeo, primaryTimberMat);
    cap.position.set(0, -0.14, 0);
    cap.castShadow = castShadow;
    bg.add(cap);

    for (const side of [-1, 1]) {
      const pile = new THREE.Mesh(bentPileGeo, materials.charredLog);
      pile.position.set(side * (halfWidth - 0.1), -0.2, 0);
      pile.rotation.z = side * -0.055;
      pile.castShadow = castShadow;
      bg.add(pile);

      const collar = new THREE.Mesh(bentCollarGeo, ironBracketMat);
      collar.position.set(side * (halfWidth - 0.09), -0.45, 0);
      bg.add(collar);
    }

    const braceHeight = Math.max(1.2, deckY - CREEK_WATER_LEVEL - 0.1);
    const xBraceCurveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-halfWidth + 0.12, -0.35, 0),
      new THREE.Vector3(halfWidth - 0.12, -0.35 - braceHeight, 0),
    ]);
    const xBraceCurveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(halfWidth - 0.12, -0.35, 0),
      new THREE.Vector3(-halfWidth + 0.12, -0.35 - braceHeight, 0),
    ]);
    const xbGeoA = new THREE.TubeGeometry(xBraceCurveA, 3, 0.075, 6, false);
    const xbGeoB = new THREE.TubeGeometry(xBraceCurveB, 3, 0.075, 6, false);
    bg.add(new THREE.Mesh(xbGeoA, secondaryTimberMat), new THREE.Mesh(xbGeoB, secondaryTimberMat));
    disposables.push(xbGeoA, xbGeoB);

    root.add(bg);
  }

  // =========================================================================
  // 4. LONGITUDINAL TIMBER STRINGERS, WHEEL RUNNER BOARDS & CURB LOGS
  // =========================================================================
  const splineSegs = 44;
  const makeDeckSpline = (xOff: number, yOff: number): THREE.CatmullRomCurve3 => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= splineSegs; i++) {
      const t = i / splineSegs;
      pts.push(new THREE.Vector3(xOff, ropeBridgeSpecCenterYAtT(spec, t) + yOff, t * L));
    }
    return new THREE.CatmullRomCurve3(pts);
  };

  for (const sx of [-2.02, 0, 2.02]) {
    const strGeo = new THREE.TubeGeometry(makeDeckSpline(sx, -0.17), 56, 0.13, 8, false);
    const str = new THREE.Mesh(strGeo, primaryTimberMat);
    str.castShadow = castShadow;
    str.receiveShadow = true;
    root.add(str);
    disposables.push(strGeo);
  }

  const runnerCountPerTrack = 44;
  const runnerGeo = makeBeveledSlab(0.42, 0.026, (L / runnerCountPerTrack) * 0.97, 0.006);
  disposables.push(runnerGeo);
  const runnerInst = new THREE.InstancedMesh(runnerGeo, secondaryTimberMat, runnerCountPerTrack * 2);
  runnerInst.receiveShadow = true;
  const rDummy = new THREE.Object3D();
  let rIdx = 0;
  for (let i = 0; i < runnerCountPerTrack; i++) {
    const t = (i + 0.5) / runnerCountPerTrack;
    const py = ropeBridgeSpecCenterYAtT(spec, t) + 0.012;
    const slope = slopeAtT(t);
    for (const rx of [-1.05, 1.05]) {
      rDummy.position.set(rx, py, t * L);
      rDummy.rotation.set(-slope, 0, 0);
      rDummy.updateMatrix();
      runnerInst.setMatrixAt(rIdx++, rDummy.matrix);
    }
  }
  runnerInst.instanceMatrix.needsUpdate = true;
  runnerInst.computeBoundingSphere();
  root.add(runnerInst);

  for (const cx of [-halfWidth + 0.12, halfWidth - 0.12]) {
    const curbGeo = new THREE.TubeGeometry(makeDeckSpline(cx, 0.09), 56, 0.085, 7, false);
    const curb = new THREE.Mesh(curbGeo, trimTimberMat);
    curb.castShadow = castShadow;
    curb.receiveShadow = true;
    root.add(curb);
    disposables.push(curbGeo);

    if (isYukon) {
      // Snow ridge lining bridge deck curbs
      const curbSnowGeo = new THREE.TubeGeometry(makeDeckSpline(cx, 0.17), 44, 0.068, 6, false);
      const curbSnow = new THREE.Mesh(curbSnowGeo, snowCapMat);
      curbSnow.receiveShadow = true;
      root.add(curbSnow);
      disposables.push(curbSnowGeo);
    }
  }

  // =========================================================================
  // 5. INSTANCED WEATHERED DECK PLANKS & CANTILEVERED FLOOR CROSS-BEARERS
  // =========================================================================
  const plankCount = 148;
  const plankGeo = makeBeveledSlab(halfWidth * 2 - 0.08, 0.085, 0.58, 0.014);
  disposables.push(plankGeo);
  const plankInst = new THREE.InstancedMesh(plankGeo, plankWoodMat, plankCount);
  plankInst.castShadow = false;
  plankInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const cedarTints = isYukon
    ? [0x6f757a, 0x83898e, 0x62686e, 0xb8c4cc, 0x788086]
    : isThunderhead
      ? [0x675b50, 0x7c6d5f, 0x564c42, 0x8a7969, 0x706358]
      : isTianShan
        ? [0x6e4c2e, 0x825a37, 0x5c3e24, 0x91673f, 0x755233]
        : [0x8e623d, 0x7b5231, 0x996d46, 0x6f4b2f, 0x855c39];

  for (let i = 0; i < plankCount; i++) {
    const t = (i + 0.5) / plankCount;
    const py = ropeBridgeSpecCenterYAtT(spec, t) - 0.042;
    const slope = slopeAtT(t);
    const jitterYaw = Math.sin(i * 17.3) * 0.012;
    const jitterW = 1 + Math.cos(i * 11.7) * 0.018;

    dummy.position.set(0, py, t * L);
    dummy.rotation.set(-slope, jitterYaw, 0);
    dummy.scale.set(jitterW, 1, 0.94 + ((i * 7) % 5) * 0.025);
    dummy.updateMatrix();
    plankInst.setMatrixAt(i, dummy.matrix);

    tmpColor.setHex(cedarTints[i % cedarTints.length]);
    plankInst.setColorAt(i, tmpColor);
  }
  plankInst.instanceMatrix.needsUpdate = true;
  if (plankInst.instanceColor) plankInst.instanceColor.needsUpdate = true;
  plankInst.computeBoundingSphere();
  root.add(plankInst);

  // 42 Cantilevered Cross-Bearer Joists + 84 Turned Handrail Stanchion Posts
  const bayCount = 41;
  const bearerGeo = makeBeveledSlab(halfWidth * 2 + 1.15, 0.16, 0.18, 0.016);
  const stanchionPts = [
    new THREE.Vector2(0, -0.18),
    new THREE.Vector2(0.082, -0.18),
    new THREE.Vector2(0.072, 0.56),
    new THREE.Vector2(0.056, 0.62),
    new THREE.Vector2(0.07, 0.68),
    new THREE.Vector2(0.068, 1.08),
    new THREE.Vector2(0, 1.16),
  ];
  const stanchionGeo = new THREE.LatheGeometry(stanchionPts, 8);
  disposables.push(bearerGeo, stanchionGeo);

  const bearerInst = new THREE.InstancedMesh(bearerGeo, primaryTimberMat, bayCount + 1);
  bearerInst.castShadow = false;
  const stanchionInst = new THREE.InstancedMesh(stanchionGeo, secondaryTimberMat, (bayCount + 1) * 2);
  stanchionInst.castShadow = false;

  const postX = halfWidth + 0.18;
  let stIdx = 0;
  for (let i = 0; i <= bayCount; i++) {
    const t = THREE.MathUtils.lerp(0.02, 0.98, i / bayCount);
    const s = t * L;
    const py = ropeBridgeSpecCenterYAtT(spec, t);
    const slope = slopeAtT(t);

    dummy.position.set(0, py - 0.28, s);
    dummy.rotation.set(-slope, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bearerInst.setMatrixAt(i, dummy.matrix);

    for (const side of [-1, 1]) {
      dummy.position.set(side * postX, py, s);
      dummy.rotation.set(0, 0, side * -0.04);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stanchionInst.setMatrixAt(stIdx++, dummy.matrix);
    }
  }
  bearerInst.instanceMatrix.needsUpdate = true;
  stanchionInst.instanceMatrix.needsUpdate = true;
  bearerInst.computeBoundingSphere();
  stanchionInst.computeBoundingSphere();
  root.add(bearerInst, stanchionInst);

  // =========================================================================
  // 6. MAIN CATENARY HEMP SUSPENSION CABLES, DROPPER HANGERS & RAIL ROPES
  // =========================================================================
  const mainCableYAtT = (t: number): number => {
    const s = t * L;
    const towerSStart = 1.6;
    const towerSEnd = L - 1.6;
    const tSpan = THREE.MathUtils.clamp((s - towerSStart) / (towerSEnd - towerSStart), 0, 1);
    const yStartTop = ropeBridgeSpecCenterYAtT(spec, towerSStart / L) + cableSaddleHeight;
    const yEndTop = ropeBridgeSpecCenterYAtT(spec, towerSEnd / L) + cableSaddleHeight;
    const chordY = THREE.MathUtils.lerp(yStartTop, yEndTop, tSpan);
    const midDeckY = ropeBridgeSpecCenterYAtT(spec, 0.5);
    const chordMidY = (yStartTop + yEndTop) * 0.5;
    const midTargetY = midDeckY + 1.24;
    const sagDrop = Math.max(1.2, chordMidY - midTargetY);
    const parabola = 4 * tSpan * (1 - tSpan);
    return chordY - sagDrop * parabola;
  };

  for (const side of [-1, 1]) {
    const cableX = side * towerOffsetX;
    const [ax0, az0] = localToWorldXZ(side * (halfWidth + 0.35), -3.8);
    const anchorY0 = renderedTerrainHeightAt(ax0, az0, reserveId) + 0.22;
    const [ax1, az1] = localToWorldXZ(side * (halfWidth + 0.35), L + 3.8);
    const anchorY1 = renderedTerrainHeightAt(ax1, az1, reserveId) + 0.22;

    const cablePts: THREE.Vector3[] = [
      new THREE.Vector3(side * (halfWidth + 0.35), anchorY0, -3.8),
    ];
    for (let i = 0; i <= 40; i++) {
      const s = THREE.MathUtils.lerp(1.6, L - 1.6, i / 40);
      cablePts.push(new THREE.Vector3(cableX, mainCableYAtT(s / L), s));
    }
    cablePts.push(new THREE.Vector3(side * (halfWidth + 0.35), anchorY1, L + 3.8));

    const cableCurve = new THREE.CatmullRomCurve3(cablePts);
    const cableGeo = new THREE.TubeGeometry(cableCurve, 72, 0.068, 8, false);
    const cableMesh = new THREE.Mesh(cableGeo, ropeMat);
    cableMesh.castShadow = castShadow;
    root.add(cableMesh);
    disposables.push(cableGeo);

    for (const railH of [1.08, 0.56]) {
      const rPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = THREE.MathUtils.lerp(0.015, 0.985, i / 40);
        const bayPhase = ((i % 2 === 1 ? 0.035 : 0));
        rPts.push(
          new THREE.Vector3(side * (postX + 0.04), ropeBridgeSpecCenterYAtT(spec, t) + railH - bayPhase, t * L)
        );
      }
      const rCurve = new THREE.CatmullRomCurve3(rPts);
      const rGeo = new THREE.TubeGeometry(rCurve, 64, railH > 0.9 ? 0.042 : 0.03, 6, false);
      const rMesh = new THREE.Mesh(rGeo, ropeMat);
      rMesh.castShadow = false;
      root.add(rMesh);
      disposables.push(rGeo);
    }
  }

  // Vertical Hemp Dropper Suspender Ropes (Main Cable -> Cross-Bearers) + Diagonal Criss-Cross Side Rope Mesh
  const dropperGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 6);
  const netRopeGeo = new THREE.CylinderGeometry(0.015, 0.015, 1, 5);
  disposables.push(dropperGeo, netRopeGeo);

  const dropBayCount = 34;
  const dropperInst = new THREE.InstancedMesh(dropperGeo, ropeMat, dropBayCount * 2);
  dropperInst.castShadow = false;
  const netInst = new THREE.InstancedMesh(netRopeGeo, ropeMat, bayCount * 4);

  const upVec = new THREE.Vector3(0, 1, 0);
  const pStart = new THREE.Vector3();
  const pEnd = new THREE.Vector3();
  const diffVec = new THREE.Vector3();
  const midPt = new THREE.Vector3();
  const qRot = new THREE.Quaternion();

  let dIdx = 0;
  for (let i = 0; i < dropBayCount; i++) {
    const s = THREE.MathUtils.lerp(4.2, L - 4.2, i / (dropBayCount - 1));
    const t = s / L;
    const topY = mainCableYAtT(t);
    const botY = ropeBridgeSpecCenterYAtT(spec, t) - 0.16;
    const h = Math.max(0.2, topY - botY);

    for (const side of [-1, 1]) {
      pStart.set(side * towerOffsetX, topY, s);
      pEnd.set(side * (halfWidth + 0.34), botY, s);
      diffVec.subVectors(pStart, pEnd);
      const len = diffVec.length();
      midPt.addVectors(pStart, pEnd).multiplyScalar(0.5);
      qRot.setFromUnitVectors(upVec, diffVec.normalize());
      dummy.position.copy(midPt);
      dummy.quaternion.copy(qRot);
      dummy.scale.set(1, Math.max(0.2, len, h * 0.9), 1);
      dummy.updateMatrix();
      dropperInst.setMatrixAt(dIdx++, dummy.matrix);
    }
  }
  dropperInst.instanceMatrix.needsUpdate = true;
  dropperInst.computeBoundingSphere();
  root.add(dropperInst);

  let nIdx = 0;
  for (let i = 0; i < bayCount; i++) {
    const t0 = THREE.MathUtils.lerp(0.02, 0.98, i / bayCount);
    const t1 = THREE.MathUtils.lerp(0.02, 0.98, (i + 1) / bayCount);
    const s0 = t0 * L;
    const s1 = t1 * L;
    const y0 = ropeBridgeSpecCenterYAtT(spec, t0);
    const y1 = ropeBridgeSpecCenterYAtT(spec, t1);

    for (const side of [-1, 1]) {
      const rx = side * (postX + 0.02);
      // Diagonal X webbing between lower curb (y+0.12) and upper handrail (y+1.04)
      for (const [ya, yb] of [
        [y0 + 0.12, y1 + 1.02],
        [y0 + 1.02, y1 + 0.12],
      ]) {
        pStart.set(rx, ya, s0);
        pEnd.set(rx, yb, s1);
        diffVec.subVectors(pEnd, pStart);
        const len = diffVec.length();
        midPt.addVectors(pStart, pEnd).multiplyScalar(0.5);
        qRot.setFromUnitVectors(upVec, diffVec.normalize());
        dummy.position.copy(midPt);
        dummy.quaternion.copy(qRot);
        dummy.scale.set(1, len, 1);
        dummy.updateMatrix();
        netInst.setMatrixAt(nIdx++, dummy.matrix);
      }
    }
  }
  netInst.instanceMatrix.needsUpdate = true;
  netInst.computeBoundingSphere();
  root.add(netInst);

  // =========================================================================
  // 7. PHYSICAL GUARDRAIL & TOWER OBSTACLE COLLIDERS
  //    Keeps players (r=0.55) and ATVs/UTVs (r=1.05) centered safely on plank deck!
  // =========================================================================
  // Collider center at |lx| = halfWidth + 0.50 = 2.95m with radius 0.45m:
  //   - ATV (r=1.05): clamped at |lx| <= 2.95 - 1.50 = 1.45m (comfortably inside ±2.45m plank deck!)
  //   - Player (r=0.55): clamped at |lx| <= 2.95 - 1.00 = 1.95m (right up to rope handrails!)
  const railObsCount = Math.ceil(L / 2.6);
  for (let i = 0; i <= railObsCount; i++) {
    const s = (i / railObsCount) * L;
    for (const side of [-1, 1]) {
      const [ox, oz] = localToWorldXZ(side * (halfWidth + 0.5), s);
      obstacles.push({ x: ox, z: oz, radius: 0.45 });
    }
  }

  // Merge static bridge abutment/tower/cable sub-meshes by material to slash draw calls
  mergeStaticGroupMeshes(root, disposables, { exclude: new Set<THREE.Object3D>(lanterns) });

  return root;
}
