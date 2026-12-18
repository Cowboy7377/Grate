import * as THREE from 'three';

export type InteriorStyleId = 'timberline' | 'yukon' | 'tian_shan' | 'thunderhead';

type Disposable = { dispose: () => void };

function makePaintingTexture(style: InteriorStyleId, variant: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  if (style === 'yukon') {
    if (variant % 2 === 0) {
      sky.addColorStop(0, '#0d1b2a');
      sky.addColorStop(0.55, '#1d3c56');
      sky.addColorStop(1, '#4ea8a0');
    } else {
      sky.addColorStop(0, '#3a5a7a');
      sky.addColorStop(0.6, '#9cbcd6');
      sky.addColorStop(1, '#e8eff5');
    }
  } else if (style === 'tian_shan') {
    if (variant % 2 === 0) {
      sky.addColorStop(0, '#6a2e22');
      sky.addColorStop(0.48, '#c86d3b');
      sky.addColorStop(1, '#f4ca78');
    } else {
      sky.addColorStop(0, '#4f829c');
      sky.addColorStop(0.6, '#a9cbd9');
      sky.addColorStop(1, '#f0dec0');
    }
  } else if (style === 'thunderhead') {
    if (variant % 2 === 0) {
      sky.addColorStop(0, '#182430');
      sky.addColorStop(0.55, '#3d586e');
      sky.addColorStop(1, '#8ea4b5');
    } else {
      sky.addColorStop(0, '#2c3d4a');
      sky.addColorStop(0.5, '#7c6448');
      sky.addColorStop(1, '#e0a858');
    }
  } else {
    if (variant % 2 === 0) {
      sky.addColorStop(0, '#2a4a5e');
      sky.addColorStop(0.52, '#7b99a8');
      sky.addColorStop(1, '#e8c28a');
    } else {
      sky.addColorStop(0, '#3c5448');
      sky.addColorStop(0.6, '#87a38e');
      sky.addColorStop(1, '#efe1be');
    }
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 176);

  // Subtle aurora ribbon for Yukon even variant
  if (style === 'yukon' && variant % 2 === 0) {
    const aur = ctx.createLinearGradient(0, 20, 256, 75);
    aur.addColorStop(0, 'rgba(60, 225, 175, 0)');
    aur.addColorStop(0.35, 'rgba(80, 235, 185, 0.52)');
    aur.addColorStop(0.65, 'rgba(130, 185, 255, 0.45)');
    aur.addColorStop(1, 'rgba(60, 225, 175, 0)');
    ctx.fillStyle = aur;
    ctx.beginPath();
    ctx.moveTo(0, 58);
    ctx.bezierCurveTo(64, 14, 140, 82, 256, 28);
    ctx.lineTo(256, 56);
    ctx.bezierCurveTo(148, 108, 72, 42, 0, 82);
    ctx.closePath();
    ctx.fill();
  }

  // Sun or moon disc
  const sunX = variant % 2 === 0 ? 190 : 72;
  const sunY = style === 'tian_shan' ? 88 : 52;
  ctx.fillStyle = style === 'yukon' && variant % 2 === 0 ? '#e5f4ff' : '#fff0c8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, style === 'tian_shan' ? 18 : 13, 0, Math.PI * 2);
  ctx.fill();

  // Mountain / ridge silhouettes
  ctx.fillStyle =
    style === 'yukon'
      ? '#26384a'
      : style === 'tian_shan'
        ? '#5b3928'
        : style === 'thunderhead'
          ? '#1e2c38'
          : '#2f453e';
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(42, 74);
  ctx.lineTo(86, 104);
  ctx.lineTo(138, 56);
  ctx.lineTo(192, 98);
  ctx.lineTo(232, 72);
  ctx.lineTo(256, 96);
  ctx.lineTo(256, 176);
  ctx.lineTo(0, 176);
  ctx.closePath();
  ctx.fill();

  // Snow caps for alpine / Yukon / Thunderhead
  if (style !== 'tian_shan') {
    ctx.fillStyle = style === 'yukon' ? '#dbe9f5' : '#cdd8df';
    ctx.beginPath();
    ctx.moveTo(138, 56);
    ctx.lineTo(120, 74);
    ctx.lineTo(133, 72);
    ctx.lineTo(138, 79);
    ctx.lineTo(148, 72);
    ctx.lineTo(156, 75);
    ctx.closePath();
    ctx.fill();
  }

  // Water reflection / foreground meadow
  ctx.fillStyle =
    style === 'yukon'
      ? '#1b2c3b'
      : style === 'tian_shan'
        ? '#6e4c28'
        : style === 'thunderhead'
          ? '#1c3b4c'
          : '#243c32';
  ctx.fillRect(0, 120, 256, 56);

  // Foreground trees (acacia silhouette for Safari, conifers for alpine reserves)
  if (style === 'tian_shan') {
    ctx.fillStyle = '#24170f';
    ctx.fillRect(58, 100, 6, 42);
    ctx.beginPath();
    ctx.ellipse(61, 98, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(202, 110, 5, 34);
    ctx.beginPath();
    ctx.ellipse(204, 108, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#121c18';
    for (const [tx, th] of [
      [24, 48],
      [42, 38],
      [212, 42],
      [230, 54],
      [244, 34],
    ]) {
      ctx.beginPath();
      ctx.moveTo(tx, 148 - th);
      ctx.lineTo(tx - 12, 148);
      ctx.lineTo(tx + 12, 148);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Canvas brush texture grain
  for (let y = 0; y < 176; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTapestryTexture(style: InteriorStyleId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (style === 'yukon') {
    ctx.fillStyle = '#1d3144';
    ctx.fillRect(0, 0, 160, 256);
    ctx.strokeStyle = '#cfe2f2';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 140, 236);
    ctx.fillStyle = '#71a6c9';
    ctx.fillRect(10, 42, 140, 14);
    ctx.fillRect(10, 200, 140, 14);
    ctx.strokeStyle = '#e8f1f8';
    ctx.lineWidth = 4;
    for (const cy of [100, 156]) {
      ctx.beginPath();
      ctx.moveTo(80, cy - 22);
      ctx.lineTo(116, cy);
      ctx.lineTo(80, cy + 22);
      ctx.lineTo(44, cy);
      ctx.closePath();
      ctx.stroke();
    }
  } else if (style === 'tian_shan') {
    ctx.fillStyle = '#8b3a1d';
    ctx.fillRect(0, 0, 160, 256);
    ctx.strokeStyle = '#e4bc68';
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, 140, 236);
    ctx.fillStyle = '#29180f';
    for (let y = 34; y < 224; y += 32) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(52, y - 14);
      ctx.lineTo(80, y);
      ctx.lineTo(108, y - 14);
      ctx.lineTo(138, y);
      ctx.lineTo(138, y + 8);
      ctx.lineTo(108, y - 6);
      ctx.lineTo(80, y + 8);
      ctx.lineTo(52, y - 6);
      ctx.lineTo(22, y + 8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (style === 'thunderhead') {
    ctx.fillStyle = '#182b27';
    ctx.fillRect(0, 0, 160, 256);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 7;
    ctx.strokeRect(10, 10, 140, 236);
    ctx.fillStyle = '#5c1d20';
    ctx.beginPath();
    ctx.moveTo(80, 62);
    ctx.lineTo(126, 128);
    ctx.lineTo(80, 194);
    ctx.lineTo(34, 128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e6c26e';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#5c261f';
    ctx.fillRect(0, 0, 160, 256);
    ctx.fillStyle = '#d49b35';
    ctx.fillRect(0, 28, 160, 14);
    ctx.fillRect(0, 214, 160, 14);
    ctx.fillStyle = '#254233';
    ctx.fillRect(0, 52, 160, 22);
    ctx.fillRect(0, 182, 160, 22);
    ctx.fillStyle = '#efe0c2';
    ctx.beginPath();
    ctx.moveTo(80, 92);
    ctx.lineTo(120, 128);
    ctx.lineTo(80, 164);
    ctx.lineTo(40, 128);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeFramedPainting(
  style: InteriorStyleId,
  variant: number,
  w: number,
  h: number,
  frameMat: THREE.Material,
  brassMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const tex = makePaintingTexture(style, variant);
  const artMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.0 });
  const matBoardMat = new THREE.MeshStandardMaterial({ color: 0xeae1cf, roughness: 0.92, metalness: 0.0 });

  const backGeo = new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.05);
  const back = new THREE.Mesh(backGeo, frameMat);
  back.position.z = 0.025;

  const boardGeo = new THREE.PlaneGeometry(w + 0.04, h + 0.04);
  const board = new THREE.Mesh(boardGeo, matBoardMat);
  board.position.z = 0.052;

  const artGeo = new THREE.PlaneGeometry(w - 0.08, h - 0.08);
  const art = new THREE.Mesh(artGeo, artMat);
  art.position.z = 0.056;

  // Frame rails for realistic beveled shadow depth
  const railHGeo = new THREE.BoxGeometry(w + 0.18, 0.075, 0.085);
  const railVGeo = new THREE.BoxGeometry(0.075, h + 0.06, 0.085);
  const topRail = new THREE.Mesh(railHGeo, frameMat);
  topRail.position.set(0, h * 0.5 + 0.04, 0.042);
  const botRail = new THREE.Mesh(railHGeo, frameMat);
  botRail.position.set(0, -h * 0.5 - 0.04, 0.042);
  const leftRail = new THREE.Mesh(railVGeo, frameMat);
  leftRail.position.set(-w * 0.5 - 0.05, 0, 0.042);
  const rightRail = new THREE.Mesh(railVGeo, frameMat);
  rightRail.position.set(w * 0.5 + 0.05, 0, 0.042);

  // Brass gallery nameplate at bottom rail
  const plateGeo = new THREE.BoxGeometry(0.26, 0.04, 0.02);
  const plate = new THREE.Mesh(plateGeo, brassMat);
  plate.position.set(0, -h * 0.5 - 0.04, 0.088);

  g.add(back, board, art, topRail, botRail, leftRail, rightRail, plate);
  disposables.push(tex, artMat, matBoardMat, backGeo, boardGeo, artGeo, railHGeo, railVGeo, plateGeo);
  return g;
}

export function makeWovenWallTapestry(
  style: InteriorStyleId,
  w: number,
  h: number,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const tex = makeTapestryTexture(style);
  const clothMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const rodGeo = new THREE.CylinderGeometry(0.024, 0.024, w + 0.22, 8);
  rodGeo.rotateZ(Math.PI / 2);
  const rod = new THREE.Mesh(rodGeo, woodMat);
  rod.position.set(0, h * 0.5 + 0.04, 0.045);

  const finGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const fL = new THREE.Mesh(finGeo, brassMat);
  fL.position.set(-(w * 0.5 + 0.12), h * 0.5 + 0.04, 0.045);
  const fR = new THREE.Mesh(finGeo, brassMat);
  fR.position.set(w * 0.5 + 0.12, h * 0.5 + 0.04, 0.045);

  const clothGeo = new THREE.PlaneGeometry(w, h);
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.set(0, 0, 0.036);

  const fringeGeo = new THREE.BoxGeometry(w, 0.07, 0.015);
  const fringeMat = new THREE.MeshStandardMaterial({ color: 0xe2d4b7, roughness: 0.95 });
  const fringe = new THREE.Mesh(fringeGeo, fringeMat);
  fringe.position.set(0, -h * 0.5 - 0.035, 0.036);

  g.add(rod, fL, fR, cloth, fringe);
  disposables.push(tex, clothMat, fringeMat, rodGeo, finGeo, clothGeo, fringeGeo);
  return g;
}

export function makeStockedBookcase(
  w: number,
  h: number,
  d: number,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
  style: InteriorStyleId,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();

  const bookColors =
    style === 'yukon'
      ? [0x22384f, 0x3b5870, 0x6f2d27, 0x4b5c69, 0xd4cfc0, 0x2a4548]
      : style === 'tian_shan'
        ? [0x7e341c, 0x9b6b33, 0x3d4d32, 0x5c2b1e, 0xd9c7a3, 0x2f3b44]
        : style === 'thunderhead'
          ? [0x1c352f, 0x521d20, 0x203142, 0x6d542d, 0xd9ceb8, 0x2b2d30]
          : [0x5c231c, 0x254233, 0x273a4f, 0x805a2e, 0xd9ccb2, 0x452c22];

  const bookMats = bookColors.map((col) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.82, metalness: 0.04 });
    disposables.push(m);
    return m;
  });

  const backGeo = new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.04);
  const back = new THREE.Mesh(backGeo, woodMat);
  back.position.set(0, h * 0.5, -d * 0.5 + 0.02);

  const sideGeo = new THREE.BoxGeometry(0.06, h, d);
  const left = new THREE.Mesh(sideGeo, woodMat);
  left.position.set(-w * 0.5 + 0.03, h * 0.5, 0);
  const right = new THREE.Mesh(sideGeo, woodMat);
  right.position.set(w * 0.5 - 0.03, h * 0.5, 0);

  const crownGeo = new THREE.BoxGeometry(w + 0.1, 0.1, d + 0.08);
  const crown = new THREE.Mesh(crownGeo, woodMat);
  crown.position.set(0, h - 0.04, 0.02);

  const baseGeo = new THREE.BoxGeometry(w + 0.06, 0.14, d + 0.04);
  const base = new THREE.Mesh(baseGeo, woodMat);
  base.position.set(0, 0.07, 0.01);

  const shelfGeo = new THREE.BoxGeometry(w - 0.1, 0.04, d - 0.04);
  const numShelves = h >= 1.9 ? 4 : 3;
  g.add(back, left, right, crown, base);
  disposables.push(backGeo, sideGeo, crownGeo, baseGeo, shelfGeo);

  const bookGeo = new THREE.BoxGeometry(0.055, 0.22, 0.19);
  const glassBottleGeo = new THREE.CylinderGeometry(0.038, 0.046, 0.18, 8);
  const globeBaseGeo = new THREE.CylinderGeometry(0.055, 0.075, 0.06, 8);
  const globeGeo = new THREE.SphereGeometry(0.095, 10, 10);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x5c8b78,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.85,
  });
  const globeMat = new THREE.MeshStandardMaterial({ color: 0xbda478, roughness: 0.55, metalness: 0.2 });
  disposables.push(bookGeo, glassBottleGeo, globeBaseGeo, globeGeo, glassMat, globeMat);

  for (let s = 0; s < numShelves; s++) {
    const sy = 0.28 + ((h - 0.56) * s) / numShelves;
    const shelf = new THREE.Mesh(shelfGeo, woodMat);
    shelf.position.set(0, sy, 0);
    g.add(shelf);

    // Populate with varied clusters of books + brass curio / bottle
    let bx = -w * 0.5 + 0.14;
    const maxBx = w * 0.5 - 0.16;
    let idx = s * 7;
    while (bx < maxBx - 0.08) {
      if ((idx + s) % 9 === 4 && bx + 0.24 < maxBx) {
        const bStand = new THREE.Mesh(globeBaseGeo, brassMat);
        bStand.position.set(bx + 0.1, sy + 0.05, 0.02);
        const globe = new THREE.Mesh(globeGeo, globeMat);
        globe.position.set(bx + 0.1, sy + 0.175, 0.02);
        g.add(bStand, globe);
        bx += 0.28;
      } else if ((idx + s) % 11 === 2 && bx + 0.16 < maxBx) {
        const bottle = new THREE.Mesh(glassBottleGeo, glassMat);
        bottle.position.set(bx + 0.05, sy + 0.11, 0.02);
        g.add(bottle);
        bx += 0.18;
      } else {
        const bhScale = 0.82 + ((idx * 17) % 10) * 0.04;
        const bk = new THREE.Mesh(bookGeo, bookMats[idx % bookMats.length]);
        bk.scale.set(0.85 + (idx % 3) * 0.22, bhScale, 0.92 + (idx % 2) * 0.12);
        bk.position.set(bx, sy + 0.02 + 0.11 * bhScale, 0.02);
        if ((idx + s) % 8 === 0 && bx + 0.09 < maxBx) {
          bk.rotation.z = -0.14;
          bx += 0.02;
        }
        g.add(bk);
        bx += 0.068 + (idx % 3) * 0.014;
      }
      idx++;
      if ((idx + s) % 13 === 0) bx += 0.1;
    }
  }
  return g;
}

export function makeArmchair(
  style: InteriorStyleId,
  woodMat: THREE.Material,
  seatMat: THREE.Material,
  pillowMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const legGeo = new THREE.CylinderGeometry(0.032, 0.022, 0.24, 8);
  for (const [lx, lz] of [
    [-0.31, -0.28],
    [0.31, -0.28],
    [-0.31, 0.28],
    [0.31, 0.28],
  ]) {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.12, lz);
    g.add(leg);
  }

  const baseGeo = new THREE.BoxGeometry(0.76, 0.16, 0.72);
  const base = new THREE.Mesh(baseGeo, style === 'tian_shan' ? woodMat : seatMat);
  base.position.set(0, 0.3, 0);

  const cushionGeo = new THREE.BoxGeometry(0.62, 0.14, 0.58);
  const cushion = new THREE.Mesh(cushionGeo, seatMat);
  cushion.position.set(0, 0.43, 0.04);

  const backGeo = new THREE.BoxGeometry(0.76, 0.62, 0.16);
  const back = new THREE.Mesh(backGeo, seatMat);
  back.position.set(0, 0.68, -0.28);
  back.rotation.x = -0.14;

  const armGeo = new THREE.BoxGeometry(0.12, 0.28, 0.68);
  const armL = new THREE.Mesh(armGeo, style === 'tian_shan' ? woodMat : seatMat);
  armL.position.set(-0.34, 0.52, 0.0);
  const armR = new THREE.Mesh(armGeo, style === 'tian_shan' ? woodMat : seatMat);
  armR.position.set(0.34, 0.52, 0.0);

  const pillowGeo = new THREE.BoxGeometry(0.32, 0.26, 0.09);
  const pillow = new THREE.Mesh(pillowGeo, pillowMat);
  pillow.position.set(0.06, 0.6, -0.16);
  pillow.rotation.set(-0.28, 0.12, 0.08);

  g.add(base, cushion, back, armL, armR, pillow);
  disposables.push(legGeo, baseGeo, cushionGeo, backGeo, armGeo, pillowGeo);
  return g;
}

export function makeSofa(
  w: number,
  woodMat: THREE.Material,
  seatMat: THREE.Material,
  pillowMatA: THREE.Material,
  pillowMatB: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const legGeo = new THREE.CylinderGeometry(0.036, 0.025, 0.2, 8);
  for (const lx of [-w * 0.44, w * 0.44]) {
    for (const lz of [-0.32, 0.32]) {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 0.1, lz);
      g.add(leg);
    }
  }
  const deckGeo = new THREE.BoxGeometry(w, 0.22, 0.82);
  const deck = new THREE.Mesh(deckGeo, seatMat);
  deck.position.y = 0.29;

  const backGeo = new THREE.BoxGeometry(w, 0.62, 0.18);
  const back = new THREE.Mesh(backGeo, seatMat);
  back.position.set(0, 0.66, -0.34);
  back.rotation.x = -0.1;

  const armGeo = new THREE.BoxGeometry(0.16, 0.34, 0.82);
  const aL = new THREE.Mesh(armGeo, seatMat);
  aL.position.set(-w * 0.5 + 0.08, 0.48, 0);
  const aR = new THREE.Mesh(armGeo, seatMat);
  aR.position.set(w * 0.5 - 0.08, 0.48, 0);

  const cushW = (w - 0.36) * 0.5 - 0.02;
  const cushGeo = new THREE.BoxGeometry(cushW, 0.14, 0.62);
  const cL = new THREE.Mesh(cushGeo, seatMat);
  cL.position.set(-cushW * 0.5 - 0.015, 0.45, 0.06);
  const cR = new THREE.Mesh(cushGeo, seatMat);
  cR.position.set(cushW * 0.5 + 0.015, 0.45, 0.06);

  const pillowGeo = new THREE.BoxGeometry(0.32, 0.3, 0.1);
  const pL = new THREE.Mesh(pillowGeo, pillowMatA);
  pL.position.set(-w * 0.32, 0.63, -0.17);
  pL.rotation.set(-0.22, 0.25, -0.12);
  const pR = new THREE.Mesh(pillowGeo, pillowMatB);
  pR.position.set(w * 0.32, 0.63, -0.17);
  pR.rotation.set(-0.22, -0.25, 0.12);

  g.add(deck, back, aL, aR, cL, cR, pL, pR);
  disposables.push(legGeo, deckGeo, backGeo, armGeo, cushGeo, pillowGeo);
  return g;
}

export function makeCoffeeTable(
  w: number,
  d: number,
  topMat: THREE.Material,
  legMat: THREE.Material,
  brassMat: THREE.Material,
  ceramicMat: THREE.Material,
  glowMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const topGeo = new THREE.BoxGeometry(w, 0.07, d);
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = 0.44;
  top.receiveShadow = true;

  const legGeo = new THREE.BoxGeometry(0.065, 0.42, 0.065);
  for (const [lx, lz] of [
    [-w * 0.42, -d * 0.38],
    [w * 0.42, -d * 0.38],
    [-w * 0.42, d * 0.38],
    [w * 0.42, d * 0.38],
  ]) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 0.21, lz);
    g.add(leg);
  }

  // Lower shelf slat
  const shelfGeo = new THREE.BoxGeometry(w - 0.16, 0.035, d - 0.14);
  const shelf = new THREE.Mesh(shelfGeo, legMat);
  shelf.position.y = 0.15;

  // Brass serving tray + two mugs + glowing glass votive candle
  const trayGeo = new THREE.CylinderGeometry(0.22, 0.2, 0.025, 14);
  const tray = new THREE.Mesh(trayGeo, brassMat);
  tray.position.set(-0.14, 0.488, 0.02);

  const mugGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.095, 8);
  const mug1 = new THREE.Mesh(mugGeo, ceramicMat);
  mug1.position.set(-0.22, 0.545, 0.06);
  const mug2 = new THREE.Mesh(mugGeo, ceramicMat);
  mug2.position.set(-0.07, 0.545, -0.04);

  const bookGeo = new THREE.BoxGeometry(0.26, 0.04, 0.2);
  const bookMat = new THREE.MeshStandardMaterial({ color: 0x4b241b, roughness: 0.78 });
  const book = new THREE.Mesh(bookGeo, bookMat);
  book.position.set(0.26, 0.495, 0.04);
  book.rotation.y = 0.24;

  const candleGeo = new THREE.CylinderGeometry(0.032, 0.034, 0.09, 8);
  const candle = new THREE.Mesh(candleGeo, glowMat);
  candle.position.set(0.22, 0.555, -0.09);

  g.add(top, shelf, tray, mug1, mug2, book, candle);
  disposables.push(topGeo, legGeo, shelfGeo, trayGeo, mugGeo, bookGeo, bookMat, candleGeo);
  return g;
}

export function makeFirewoodAndToolsRack(
  barkMat: THREE.Material,
  splitWoodMat: THREE.Material,
  ironMat: THREE.Material,
  brassMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  // Iron rack frame
  const baseGeo = new THREE.BoxGeometry(0.84, 0.04, 0.36);
  const base = new THREE.Mesh(baseGeo, ironMat);
  base.position.set(-0.1, 0.08, 0);
  const sideGeo = new THREE.BoxGeometry(0.035, 0.58, 0.36);
  const sL = new THREE.Mesh(sideGeo, ironMat);
  sL.position.set(-0.5, 0.32, 0);
  const sR = new THREE.Mesh(sideGeo, ironMat);
  sR.position.set(0.3, 0.32, 0);

  // Stacked firewood logs
  const logGeo = new THREE.CylinderGeometry(0.068, 0.072, 0.38, 7);
  logGeo.rotateX(Math.PI / 2);
  const logEndGeo = new THREE.CircleGeometry(0.062, 7);
  for (let row = 0; row < 3; row++) {
    const count = row === 2 ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const lx = -0.36 + i * 0.165 + (row === 2 ? 0.08 : (row % 2) * 0.05);
      const ly = 0.165 + row * 0.125;
      const log = new THREE.Mesh(logGeo, barkMat);
      log.position.set(lx, ly, ((i + row) % 2 - 0.5) * 0.03);
      log.rotation.z = ((i * 7 + row) % 5) * 0.4;
      const endF = new THREE.Mesh(logEndGeo, splitWoodMat);
      endF.position.set(lx, ly, 0.193 + ((i + row) % 2 - 0.5) * 0.03);
      g.add(log, endF);
    }
  }

  // Companion wrought-iron fire tools stand
  const toolStandGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.04, 10);
  const toolStand = new THREE.Mesh(toolStandGeo, ironMat);
  toolStand.position.set(0.54, 0.02, 0);
  const poleGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.68, 6);
  const pole = new THREE.Mesh(poleGeo, ironMat);
  pole.position.set(0.54, 0.36, 0);
  const handleGeo = new THREE.SphereGeometry(0.026, 8, 8);
  for (const ox of [-0.05, 0, 0.05]) {
    const shaft = new THREE.Mesh(poleGeo, ironMat);
    shaft.scale.set(0.75, 0.86, 0.75);
    shaft.position.set(0.54 + ox, 0.34, 0.035);
    const knob = new THREE.Mesh(handleGeo, brassMat);
    knob.position.set(0.54 + ox, 0.64, 0.035);
    g.add(shaft, knob);
  }

  g.add(base, sL, sR, toolStand, pole);
  disposables.push(baseGeo, sideGeo, logGeo, logEndGeo, toolStandGeo, poleGeo, handleGeo);
  return g;
}

export function makePottedPlant(
  variant: 'pine' | 'palm' | 'olive',
  potMat: THREE.Material,
  soilMat: THREE.Material,
  leafMat: THREE.Material,
  trunkMat: THREE.Material,
  scale: number,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const potGeo = new THREE.CylinderGeometry(0.24, 0.17, 0.38, 12);
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.position.y = 0.19;
  const rimGeo = new THREE.TorusGeometry(0.24, 0.026, 6, 14);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, potMat);
  rim.position.y = 0.38;
  const soilGeo = new THREE.CircleGeometry(0.22, 10);
  soilGeo.rotateX(-Math.PI / 2);
  const soil = new THREE.Mesh(soilGeo, soilMat);
  soil.position.y = 0.365;
  g.add(pot, rim, soil);
  disposables.push(potGeo, rimGeo, soilGeo);

  if (variant === 'pine') {
    const trGeo = new THREE.CylinderGeometry(0.032, 0.045, 0.62, 6);
    const tr = new THREE.Mesh(trGeo, trunkMat);
    tr.position.y = 0.62;
    g.add(tr);
    disposables.push(trGeo);
    for (let i = 0; i < 4; i++) {
      const coneGeo = new THREE.ConeGeometry(0.32 - i * 0.06, 0.36 - i * 0.04, 7);
      const cone = new THREE.Mesh(coneGeo, leafMat);
      cone.position.y = 0.66 + i * 0.22;
      cone.rotation.y = i * 0.5;
      g.add(cone);
      disposables.push(coneGeo);
    }
  } else if (variant === 'palm') {
    const frondGeo = new THREE.ConeGeometry(0.11, 0.68, 4);
    frondGeo.scale(1.2, 1, 0.16);
    frondGeo.translate(0, 0.34, 0);
    disposables.push(frondGeo);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const frond = new THREE.Mesh(frondGeo, leafMat);
      frond.position.set(0, 0.36, 0);
      frond.rotation.y = ang;
      frond.rotation.x = 0.42 + (i % 3) * 0.18;
      g.add(frond);
    }
  } else {
    const stemGeo = new THREE.CylinderGeometry(0.026, 0.04, 0.85, 6);
    const stem = new THREE.Mesh(stemGeo, trunkMat);
    stem.position.y = 0.72;
    g.add(stem);
    const blobGeo = new THREE.IcosahedronGeometry(0.24, 0);
    disposables.push(stemGeo, blobGeo);
    for (const [bx, by, bz, bs] of [
      [0, 1.18, 0, 1.05],
      [0.18, 1.02, 0.1, 0.78],
      [-0.17, 1.06, -0.08, 0.74],
      [0.05, 0.96, -0.18, 0.72],
    ]) {
      const b = new THREE.Mesh(blobGeo, leafMat);
      b.position.set(bx, by, bz);
      b.scale.setScalar(bs);
      g.add(b);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

export function makeFloorLamp(
  metalMat: THREE.Material,
  shadeMat: THREE.Material,
  glowMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(0.16, 0.19, 0.06, 12);
  const base = new THREE.Mesh(baseGeo, metalMat);
  base.position.y = 0.03;

  const poleGeo = new THREE.CylinderGeometry(0.02, 0.028, 1.52, 8);
  const pole = new THREE.Mesh(poleGeo, metalMat);
  pole.position.y = 0.82;

  const shadeGeo = new THREE.CylinderGeometry(0.16, 0.25, 0.3, 14, 1, true);
  const shade = new THREE.Mesh(shadeGeo, shadeMat);
  shade.position.y = 1.56;

  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const bulb = new THREE.Mesh(bulbGeo, glowMat);
  bulb.position.y = 1.52;

  g.add(base, pole, shade, bulb);
  disposables.push(baseGeo, poleGeo, shadeGeo, bulbGeo);
  return g;
}

export function makeWallSconce(
  metalMat: THREE.Material,
  glowMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const plateGeo = new THREE.BoxGeometry(0.12, 0.28, 0.03);
  const plate = new THREE.Mesh(plateGeo, metalMat);
  plate.position.z = 0.015;

  const armGeo = new THREE.BoxGeometry(0.03, 0.03, 0.18);
  const arm = new THREE.Mesh(armGeo, metalMat);
  arm.position.set(0, -0.02, 0.1);

  const cupGeo = new THREE.CylinderGeometry(0.06, 0.04, 0.06, 8);
  const cup = new THREE.Mesh(cupGeo, metalMat);
  cup.position.set(0, 0.02, 0.17);

  const flameGeo = new THREE.SphereGeometry(0.048, 8, 8);
  flameGeo.scale(0.85, 1.4, 0.85);
  const flame = new THREE.Mesh(flameGeo, glowMat);
  flame.position.set(0, 0.1, 0.17);

  g.add(plate, arm, cup, flame);
  disposables.push(plateGeo, armGeo, cupGeo, flameGeo);
  return g;
}

export function makeWindowAssembly(
  w: number,
  h: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  drapeMat: THREE.Material,
  style: InteriorStyleId,
  disposables: Disposable[]
): { group: THREE.Group; glassMesh: THREE.Mesh } {
  const g = new THREE.Group();
  const glassGeo = new THREE.PlaneGeometry(w, h);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.position.z = 0.01;
  g.add(glassMesh);

  // Outer perimeter casing & thick projecting sill
  const hTrimGeo = new THREE.BoxGeometry(w + 0.2, 0.1, 0.1);
  const vTrimGeo = new THREE.BoxGeometry(0.1, h + 0.16, 0.09);
  const sillGeo = new THREE.BoxGeometry(w + 0.28, 0.075, 0.16);
  const topTrim = new THREE.Mesh(hTrimGeo, frameMat);
  topTrim.position.set(0, h * 0.5 + 0.04, 0.03);
  const sill = new THREE.Mesh(sillGeo, frameMat);
  sill.position.set(0, -h * 0.5 - 0.04, 0.05);
  const lTrim = new THREE.Mesh(vTrimGeo, frameMat);
  lTrim.position.set(-w * 0.5 - 0.05, 0, 0.025);
  const rTrim = new THREE.Mesh(vTrimGeo, frameMat);
  rTrim.position.set(w * 0.5 + 0.05, 0, 0.025);

  // Interior mullion grid
  const mVGeo = new THREE.BoxGeometry(0.035, h, 0.045);
  const mHGeo = new THREE.BoxGeometry(w, 0.035, 0.045);
  const mV = new THREE.Mesh(mVGeo, frameMat);
  mV.position.z = 0.025;
  const mH = new THREE.Mesh(mHGeo, frameMat);
  mH.position.set(0, style === 'thunderhead' ? h * 0.18 : 0, 0.025);
  g.add(topTrim, sill, lTrim, rTrim, mV, mH);

  // Pleated side drapes (or louvered teak shutters for Safari)
  const drapeGeo = new THREE.BoxGeometry(style === 'tian_shan' ? 0.28 : 0.24, h + 0.28, 0.06);
  for (const side of [-1, 1]) {
    const dr = new THREE.Mesh(drapeGeo, style === 'tian_shan' ? frameMat : drapeMat);
    dr.position.set(side * (w * 0.5 + 0.18), style === 'tian_shan' ? 0 : -0.04, 0.05);
    g.add(dr);
  }
  disposables.push(glassGeo, hTrimGeo, vTrimGeo, sillGeo, mVGeo, mHGeo, drapeGeo);
  return { group: g, glassMesh };
}

export function makeCoatAndGearRack(
  woodMat: THREE.Material,
  leatherMat: THREE.Material,
  canvasMat: THREE.Material,
  brassMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const baseGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.06, 8);
  const base = new THREE.Mesh(baseGeo, woodMat);
  base.position.y = 0.03;
  const poleGeo = new THREE.CylinderGeometry(0.03, 0.042, 1.72, 8);
  const pole = new THREE.Mesh(poleGeo, woodMat);
  pole.position.y = 0.9;

  // Brass pegs
  const pegGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6);
  pegGeo.rotateZ(Math.PI / 3);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const peg = new THREE.Mesh(pegGeo, brassMat);
    peg.position.set(Math.cos(a) * 0.07, 1.62, Math.sin(a) * 0.07);
    peg.rotation.y = -a;
    g.add(peg);
  }

  // Draped canvas field jacket & wide-brim hat on top
  const coatGeo = new THREE.CylinderGeometry(0.11, 0.17, 0.68, 8);
  const coat = new THREE.Mesh(coatGeo, canvasMat);
  coat.position.set(0.08, 1.24, 0.06);
  coat.rotation.z = -0.08;

  const hatBrimGeo = new THREE.CylinderGeometry(0.21, 0.22, 0.025, 14);
  const hatCrownGeo = new THREE.CylinderGeometry(0.1, 0.115, 0.12, 12);
  const brim = new THREE.Mesh(hatBrimGeo, leatherMat);
  brim.position.set(0, 1.78, 0);
  brim.rotation.z = 0.12;
  const crown = new THREE.Mesh(hatCrownGeo, leatherMat);
  crown.position.set(-0.01, 1.84, 0);
  crown.rotation.z = 0.12;

  g.add(base, pole, coat, brim, crown);
  disposables.push(baseGeo, poleGeo, pegGeo, coatGeo, hatBrimGeo, hatCrownGeo);
  return g;
}

export function makeCrateBarrelCluster(
  woodMat: THREE.Material,
  ironMat: THREE.Material,
  canvasMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const barrelGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.72, 12);
  const barrel = new THREE.Mesh(barrelGeo, woodMat);
  barrel.position.set(-0.24, 0.36, 0);

  const hoopGeo = new THREE.TorusGeometry(0.238, 0.014, 6, 14);
  hoopGeo.rotateX(Math.PI / 2);
  for (const hy of [0.16, 0.56]) {
    const hoop = new THREE.Mesh(hoopGeo, ironMat);
    hoop.position.set(-0.24, hy, 0);
    g.add(hoop);
  }

  const crateGeo = new THREE.BoxGeometry(0.48, 0.42, 0.44);
  const crate = new THREE.Mesh(crateGeo, woodMat);
  crate.position.set(0.24, 0.21, 0.1);
  crate.rotation.y = 0.18;

  const rollGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.5, 10);
  rollGeo.rotateZ(Math.PI / 2);
  const roll = new THREE.Mesh(rollGeo, canvasMat);
  roll.position.set(0.24, 0.52, 0.08);
  roll.rotation.y = 0.22;

  g.add(barrel, crate, roll);
  disposables.push(barrelGeo, hoopGeo, crateGeo, rollGeo);
  return g;
}

export function makeWallSkiDisplay(
  woodMat: THREE.Material,
  leatherMat: THREE.Material,
  disposables: Disposable[]
): THREE.Group {
  const g = new THREE.Group();
  const skiGeo = new THREE.BoxGeometry(0.09, 1.72, 0.035);
  const bindGeo = new THREE.BoxGeometry(0.11, 0.16, 0.05);
  for (const ang of [-0.46, 0.46]) {
    const ski = new THREE.Mesh(skiGeo, woodMat);
    ski.position.z = 0.02 + (ang > 0 ? 0.03 : 0);
    ski.rotation.z = ang;
    const bind = new THREE.Mesh(bindGeo, leatherMat);
    bind.position.set(0, -0.04, 0.04 + (ang > 0 ? 0.03 : 0));
    bind.rotation.z = ang;
    g.add(ski, bind);
  }
  disposables.push(skiGeo, bindGeo);
  return g;
}
