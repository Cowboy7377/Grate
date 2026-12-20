import * as THREE from 'three';

/**
 * High-fidelity anatomical procedural 3D sculpting module for ALL 54 wildlife species
 * (42 quadrupeds across 8 anatomical archetypes + 12 multi-feather avians).
 *
 * Key realism features:
 * - Cached procedural micro-detail bump maps (fur strands, feather barbs, striated horn)
 * - Recessed orbital eye sockets with sculpted eyelids + radial-iris corneal domes
 *   and species-accurate pupil shapes (horizontal ungulate slot, vertical felid/fox slit, round)
 * - High-resolution muscular lofted torsos (vertebral ridge, withers, ribcage, brisket keel,
 *   flank tuck, scapulae, pelvic croup, seamless shoulders/hips — zero protruding ball seams!)
 * - Continuous anatomical skulls (forehead stop, zygomatic cheekbones, brow arches, masseter jaws,
 *   molded lip seam, wet rhinarium with recessed dual nostrils & philtrum, fine curved whiskers,
 *   and genuinely concave 3D parabolic cupped ears!)
 * - Multi-part sculpted 3D cloven hooves + dewclaws & 4-toed padded carnivore paws + curved claws
 * - Keeled avian bodies, airfoil curved 3D layered wings, individual beveled tail feather fans,
 *   two-part beaks with nostril cere, and webbed/3-toed clawed bird feet.
 */

export type QuadrupedArchetype =
  | 'bovid'
  | 'cervid'
  | 'caprid'
  | 'ursid'
  | 'canid'
  | 'felid'
  | 'hare'
  | 'small_mammal';

export type PupilShape = 'round' | 'horizontal_bar' | 'vertical_slit';

export type LoftFn = (
  curve: THREE.CatmullRomCurve3,
  radiusFn: (t: number, theta: number) => { rx: number; ry: number },
  tubularSegs: number,
  radialSegs: number
) => THREE.BufferGeometry;

export function getQuadrupedArchetype(species: string): QuadrupedArchetype {
  if (species === 'buffalo' || species === 'cape_buffalo' || species === 'muskox') return 'bovid';
  if (
    species === 'bear' ||
    species === 'grizzly_bear' ||
    species === 'cinnamon_bear' ||
    species === 'polar_bear' ||
    species === 'moon_bear'
  ) {
    return 'ursid';
  }
  if (
    species === 'wolf' ||
    species === 'alpine_wolf' ||
    species === 'coyote' ||
    species === 'arctic_fox' ||
    species === 'silver_fox'
  ) {
    return 'canid';
  }
  if (
    species === 'cougar' ||
    species === 'mountain_lion' ||
    species === 'lynx' ||
    species === 'snow_leopard'
  ) {
    return 'felid';
  }
  if (species === 'hare') return 'hare';
  if (species === 'hoary_marmot' || species === 'red_panda' || species === 'wolverine') {
    return 'small_mammal';
  }
  if (
    species === 'dall_sheep' ||
    species === 'bighorn_sheep' ||
    species === 'stone_sheep' ||
    species === 'marco_polo_sheep' ||
    species === 'rocky_ram' ||
    species === 'mountain_goat' ||
    species === 'glacier_goat' ||
    species === 'siberian_ibex' ||
    species === 'alpine_ibex' ||
    species === 'chamois'
  ) {
    return 'caprid';
  }
  return 'cervid';
}

export function getPupilShapeForArchetype(arch: QuadrupedArchetype, species?: string): PupilShape {
  if (arch === 'caprid' || arch === 'cervid' || arch === 'bovid') return 'horizontal_bar';
  if (arch === 'felid' || species === 'arctic_fox' || species === 'silver_fox') {
    return 'vertical_slit';
  }
  return 'round';
}

// ---------------------------------------------------------------------------
// Cached Procedural Micro-Detail Bump & Iris Textures
// ---------------------------------------------------------------------------

const _cachedTex = new Map<string, THREE.CanvasTexture>();

export function getFurBumpMap(): THREE.CanvasTexture {
  const key = 'fur_bump_v2';
  const hit = _cachedTex.get(key);
  if (hit) return hit;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, size, size);

  // Soft undercoat clumping
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 10 + Math.random() * 24;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const v = 95 + Math.floor(Math.random() * 75);
    g.addColorStop(0, `rgba(${v},${v},${v},0.28)`);
    g.addColorStop(1, 'rgba(120,120,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Directional tapered hair strands with tile wrapping
  ctx.lineCap = 'round';
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 8 + Math.random() * 16;
    const drift = (Math.random() - 0.5) * 4.5;
    const bright = Math.random() > 0.45 ? 165 + Math.floor(Math.random() * 80) : 45 + Math.floor(Math.random() * 55);
    ctx.strokeStyle = `rgba(${bright},${bright},${bright},${0.25 + Math.random() * 0.45})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + drift * 0.5, y + len * 0.5, x + drift, y + len);
    ctx.stroke();
    if (y + len > size) {
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.quadraticCurveTo(x + drift * 0.5, y - size + len * 0.5, x + drift, y - size + len);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  _cachedTex.set(key, tex);
  return tex;
}

export function getFeatherBumpMap(): THREE.CanvasTexture {
  const key = 'feather_bump_v2';
  const hit = _cachedTex.get(key);
  if (hit) return hit;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  const rows = 14;
  const rowH = size / rows;
  const colW = size / 10;
  for (let r = -1; r <= rows + 1; r++) {
    const cy = r * rowH;
    const off = (r % 2 === 0 ? 0 : colW * 0.5);
    for (let col = -1; col <= 11; col++) {
      const cx = col * colW + off;
      const g = ctx.createRadialGradient(cx, cy - rowH * 0.25, 1, cx, cy, colW * 0.72);
      g.addColorStop(0, '#c8c8c8');
      g.addColorStop(0.68, '#969696');
      g.addColorStop(1, '#323232');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, colW * 0.62, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.lineTo(cx, cy - rowH * 0.45);
      ctx.closePath();
      ctx.fill();

      // Subtle central rachis shaft ridge
      ctx.strokeStyle = 'rgba(235,235,235,0.5)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx, cy - rowH * 0.35);
      ctx.lineTo(cx, cy + colW * 0.55);
      ctx.stroke();

      // Fine lateral barb lines
      ctx.strokeStyle = 'rgba(55,55,55,0.28)';
      ctx.lineWidth = 0.6;
      for (let b = -0.15; b <= 0.45; b += 0.16) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + b * colW);
        ctx.lineTo(cx - colW * 0.42, cy + (b + 0.14) * colW);
        ctx.moveTo(cx, cy + b * colW);
        ctx.lineTo(cx + colW * 0.42, cy + (b + 0.14) * colW);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  _cachedTex.set(key, tex);
  return tex;
}

export function getHornBumpMap(): THREE.CanvasTexture {
  const key = 'horn_bump_v2';
  const hit = _cachedTex.get(key);
  if (hit) return hit;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Horizontal growth annulation rings
  for (let y = 0; y < size; y += 6) {
    const shade = 80 + Math.floor(Math.sin(y * 0.45) * 48 + Math.random() * 24);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 4);
  }
  // Fine longitudinal keratin striations
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const l = 18 + Math.random() * 55;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(210,210,210,0.22)' : 'rgba(30,30,30,0.25)';
    ctx.fillRect(x, y, 1.2, l);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  _cachedTex.set(key, tex);
  return tex;
}

function getIrisTexture(irisHex: string, pupilShape: PupilShape): THREE.CanvasTexture {
  const key = `iris_${irisHex}_${pupilShape}`;
  const hit = _cachedTex.get(key);
  if (hit) return hit;

  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Dark sclera rim & limbal border
  ctx.fillStyle = '#0d0b09';
  ctx.fillRect(0, 0, size, size);

  // Outer iris gradient
  const baseCol = new THREE.Color(irisHex);
  const brightCol = baseCol.clone().multiplyScalar(1.45);
  const darkCol = baseCol.clone().multiplyScalar(0.32);

  const g = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.46);
  g.addColorStop(0, `#${brightCol.getHexString()}`);
  g.addColorStop(0.62, `#${baseCol.getHexString()}`);
  g.addColorStop(0.92, `#${darkCol.getHexString()}`);
  g.addColorStop(1, '#080706');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fibers
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,235,190,0.16)' : 'rgba(10,8,6,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * size * 0.18, cy + Math.sin(a) * size * 0.18);
    ctx.lineTo(cx + Math.cos(a) * size * 0.43, cy + Math.sin(a) * size * 0.43);
    ctx.stroke();
  }

  // Species-accurate dark pupil
  ctx.fillStyle = '#050506';
  ctx.beginPath();
  if (pupilShape === 'horizontal_bar') {
    ctx.ellipse(cx, cy, size * 0.25, size * 0.105, 0, 0, Math.PI * 2);
  } else if (pupilShape === 'vertical_slit') {
    ctx.ellipse(cx, cy, size * 0.085, size * 0.27, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(cx, cy, size * 0.2, 0, Math.PI * 2);
  }
  ctx.fill();

  // Crisp subtle upper-right corneal glint baked cleanly
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(cx + size * 0.13, cy - size * 0.14, size * 0.065, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(cx - size * 0.14, cy + size * 0.14, size * 0.032, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _cachedTex.set(key, tex);
  return tex;
}

const _sharedIrisMats = new Map<string, THREE.MeshPhysicalMaterial>();
const _sharedEyelidMat = new THREE.MeshStandardMaterial({
  color: 0x16120f,
  roughness: 0.72,
  metalness: 0.02,
});
const _sharedNoseInnerMat = new THREE.MeshStandardMaterial({
  color: 0x090706,
  roughness: 0.65,
  metalness: 0.02,
});
const _sharedWhiskerMat = new THREE.MeshStandardMaterial({
  color: 0xe6e0d4,
  roughness: 0.42,
  metalness: 0.04,
});
const _sharedClawMat = new THREE.MeshStandardMaterial({
  color: 0x26201a,
  roughness: 0.36,
  metalness: 0.08,
});

function getEyeCorneaMat(irisHex: string, pupilShape: PupilShape): THREE.MeshPhysicalMaterial {
  const key = `${irisHex}_${pupilShape}`;
  const hit = _sharedIrisMats.get(key);
  if (hit) return hit;

  const tex = getIrisTexture(irisHex, pupilShape);
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
  });
  _sharedIrisMats.set(key, mat);
  return mat;
}

// ---------------------------------------------------------------------------
// 1. Recessed Living Catchlight Eye Assembly
// ---------------------------------------------------------------------------

export function buildExpressiveEye(
  radius: number,
  irisMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
  pupilShape: PupilShape = 'round'
): THREE.Group {
  const g = new THREE.Group();

  // Derive realistic iris hex from passed irisMat color (brighten slightly so dark brown still shows iris ring!)
  let irisHex = '#3d2817';
  if (irisMat instanceof THREE.MeshStandardMaterial || irisMat instanceof THREE.MeshPhysicalMaterial) {
    const col = irisMat.color;
    const lum = col.r * 0.299 + col.g * 0.587 + col.b * 0.114;
    if (lum > 0.25) {
      irisHex = `#${col.getHexString()}`;
    } else {
      irisHex = '#4a311e';
    }
  }
  const corneaMat = getEyeCorneaMat(irisHex, pupilShape);

  // Corneal eyeball rotated so UV center (0.5, 0.5) faces straight along -Z
  const ballGeo = new THREE.SphereGeometry(radius, 14, 12);
  ballGeo.rotateY(Math.PI / 2);
  const ball = new THREE.Mesh(ballGeo, corneaMat);
  g.add(ball);

  // Sculpted upper & lower almond eyelid folds framing the recessed eye
  const lidR = radius * 1.12;
  const upperLidGeo = new THREE.TorusGeometry(lidR, radius * 0.24, 6, 12, Math.PI * 1.08);
  const upperLid = new THREE.Mesh(upperLidGeo, _sharedEyelidMat);
  upperLid.position.set(0, radius * 0.08, -radius * 0.14);
  upperLid.rotation.set(0.28, Math.PI, -0.04);
  g.add(upperLid);

  const lowerLidGeo = new THREE.TorusGeometry(lidR * 0.98, radius * 0.19, 5, 12, Math.PI * 0.96);
  const lowerLid = new THREE.Mesh(lowerLidGeo, _sharedEyelidMat);
  lowerLid.position.set(0, -radius * 0.06, -radius * 0.16);
  lowerLid.rotation.set(-0.22, Math.PI, Math.PI + 0.02);
  g.add(lowerLid);

  // Recessed orbital socket shadow collar behind the eye
  const socketGeo = new THREE.SphereGeometry(radius * 1.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  socketGeo.rotateX(Math.PI / 2);
  const socket = new THREE.Mesh(socketGeo, _sharedEyelidMat);
  socket.position.set(0, 0, radius * 0.28);
  g.add(socket);

  disposables.push(ballGeo, upperLidGeo, lowerLidGeo, socketGeo);
  return g;
}

// ---------------------------------------------------------------------------
// 2. Sculpted Muscular Quadruped Torso (36×22 Lofted Anatomy — Zero Ball Seams)
// ---------------------------------------------------------------------------

export function buildSculptedQuadrupedTorso(
  species: string,
  arch: QuadrupedArchetype,
  s: number,
  bodyY: number,
  torsoMat: THREE.Material,
  coatMat: THREE.Material,
  maneMat: THREE.Material,
  whiteBibMat: THREE.Material,
  loftFn: LoftFn,
  disposables: Array<{ dispose: () => void }>,
  isSoftwareGl: boolean
): {
  group: THREE.Group;
  neckZ: number;
  tailZ: number;
  frontLegZ: number;
  rearLegZ: number;
  lenZ: number;
} {
  const g = new THREE.Group();
  const lenZ =
    arch === 'hare'
      ? 0.54
      : arch === 'small_mammal'
        ? 0.65
        : arch === 'bovid'
          ? 0.79
          : arch === 'felid'
            ? 0.78
            : arch === 'canid'
              ? 0.73
              : 0.72;

  const isBuffalo = species === 'buffalo' || species === 'cape_buffalo';
  const humpRise =
    isBuffalo
      ? 0.48
      : species === 'moose'
        ? 0.4
        : arch === 'ursid'
          ? species === 'grizzly_bear'
            ? 0.36
            : 0.26
          : species === 'muskox'
            ? 0.32
            : arch === 'hare'
              ? -0.05
              : arch === 'felid'
                ? 0.06
                : 0.12;

  // Anatomical S-curved vertebral spine: t=0 is tail/rump (+Z), t=1 is brisket front (-Z)
  const spinePts = [
    new THREE.Vector3(0, bodyY - (arch === 'bovid' ? 0.13 : arch === 'hare' ? 0.04 : 0.03) * s, lenZ * 1.02 * s),
    new THREE.Vector3(0, bodyY + (arch === 'hare' ? 0.11 : arch === 'felid' ? 0.05 : 0.04) * s, lenZ * 0.62 * s),
    new THREE.Vector3(0, bodyY + (arch === 'hare' ? 0.13 : 0.02) * s, lenZ * 0.22 * s),
    new THREE.Vector3(0, bodyY + humpRise * 0.62 * s, -lenZ * 0.2 * s),
    new THREE.Vector3(0, bodyY + humpRise * s, -lenZ * 0.56 * s),
    new THREE.Vector3(0, bodyY + (arch === 'bovid' ? 0.06 : 0.01) * s, -lenZ * 1.0 * s),
  ];
  const spineCurve = new THREE.CatmullRomCurve3(spinePts);

  const torsoGeo = loftFn(
    spineCurve,
    (t, theta) => {
      // Smooth rounded head/rump tapering (no sausage endcaps!)
      const endFade = Math.pow(
        Math.max(0.001, Math.sin(Math.pow(THREE.MathUtils.clamp(t, 0.001, 0.999), 0.86) * Math.PI)),
        0.78
      );

      // Athletic waist tuck between ribcage and pelvis
      const waistTuck =
        arch === 'canid' || arch === 'felid'
          ? -0.22 * Math.exp(-Math.pow((t - 0.34) / 0.17, 2))
          : arch === 'cervid' || arch === 'caprid'
            ? -0.15 * Math.exp(-Math.pow((t - 0.33) / 0.18, 2))
            : arch === 'hare'
              ? -0.12 * Math.exp(-Math.pow((t - 0.55) / 0.18, 2))
              : 0;

      // Deep barrel ribcage & chest brisket
      const chestBoost =
        arch === 'bovid'
          ? 0.38 * Math.exp(-Math.pow((t - 0.72) / 0.25, 2))
          : arch === 'ursid'
            ? 0.22 * Math.exp(-Math.pow((t - 0.68) / 0.26, 2))
            : arch === 'cervid' || arch === 'caprid'
              ? 0.18 * Math.exp(-Math.pow((t - 0.72) / 0.22, 2))
              : 0.14 * Math.exp(-Math.pow((t - 0.7) / 0.22, 2));

      // Rounded gluteal/pelvic haunch fullness
      const hipBoost =
        arch === 'hare'
          ? 0.27 * Math.exp(-Math.pow((t - 0.24) / 0.22, 2))
          : arch === 'felid'
            ? 0.13 * Math.exp(-Math.pow((t - 0.22) / 0.2, 2))
            : 0.11 * Math.exp(-Math.pow((t - 0.21) / 0.19, 2));

      const base =
        arch === 'bovid'
          ? 0.365
          : arch === 'ursid'
            ? 0.345
            : arch === 'small_mammal'
              ? 0.265
              : arch === 'hare'
                ? 0.245
                : arch === 'caprid'
                  ? 0.248
                  : arch === 'felid' || arch === 'canid'
                    ? 0.222
                    : 0.248;

      const girth = Math.max(0.055, base * (0.28 + endFade * 0.85) + waistTuck + chestBoost + hipBoost);

      // Cross-section anatomical relief:
      // theta=0 is dorsal spine, PI is ventral belly/keel, ±PI/2 are left/right flanks
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const absSin = Math.abs(sinT);

      // Slight dorsal spine peak + sculpted ventral chest keel (brisket hangs deeper at front!)
      const dorsalRidge = cosT > 0.4 ? 0.08 * Math.pow((cosT - 0.4) / 0.6, 1.8) : 0;
      const brisketKeel =
        cosT < -0.25
          ? (arch === 'bovid' ? 0.22 : arch === 'cervid' ? 0.13 : 0.08) *
            Math.pow((-cosT - 0.25) / 0.75, 1.6) *
            Math.exp(-Math.pow((t - 0.75) / 0.26, 2))
          : 0;

      // Belly slope rises cleanly at waist tuck so flank shows athletic silhouette!
      const bellyLift =
        cosT < 0 && waistTuck < 0
          ? -waistTuck * 1.45 * Math.pow(-cosT, 1.35)
          : 0;

      // Lateral scapula shoulder-blade flare & rounded gluteal thigh swell baked right into torso!
      const scapulaFlare =
        0.13 * Math.exp(-Math.pow((t - 0.7) / 0.13, 2)) * Math.pow(absSin, 1.5);
      const haunchFlare =
        (arch === 'hare' ? 0.2 : 0.12) *
        Math.exp(-Math.pow((t - 0.22) / 0.14, 2)) *
        Math.pow(absSin, 1.5);

      // Subtle ribcage muscular contour ripple
      const ribRelief =
        0.015 *
        Math.exp(-Math.pow((t - 0.56) / 0.14, 2)) *
        Math.sin((t - 0.45) * 48) *
        absSin;

      const widthScale =
        arch === 'bovid' || arch === 'ursid'
          ? 0.85
          : arch === 'small_mammal'
            ? 0.92
            : arch === 'cervid' || arch === 'canid'
              ? 0.64
              : 0.7;

      const rx = girth * s * widthScale * (1.0 + scapulaFlare + haunchFlare + ribRelief);
      const ry = Math.max(
        0.045 * s,
        girth * s * (1.1 + dorsalRidge + brisketKeel) - bellyLift * s * 0.48
      );
      return { rx, ry };
    },
    34,
    22
  );
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.castShadow = !isSoftwareGl;
  torso.receiveShadow = true;
  g.add(torso);
  disposables.push(torsoGeo);

  // Flush sculpted brisket dewlap/sternum fur keel blending chest into neck
  const brisketCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, bodyY - 0.16 * s, -lenZ * 0.36 * s),
    new THREE.Vector3(0, bodyY - (arch === 'bovid' ? 0.28 : 0.17) * s, -lenZ * 0.72 * s),
    new THREE.Vector3(0, bodyY + 0.02 * s, -lenZ * 0.99 * s),
  ]);
  const brisketGeo = loftFn(
    brisketCurve,
    (t) => ({
      rx: THREE.MathUtils.lerp(0.11, arch === 'bovid' ? 0.16 : 0.1, Math.sin(t * Math.PI)) * s,
      ry: THREE.MathUtils.lerp(0.08, arch === 'bovid' ? 0.18 : 0.11, Math.sin(t * Math.PI)) * s,
    }),
    10,
    10
  );
  const brisket = new THREE.Mesh(
    brisketGeo,
    arch === 'bovid' && species !== 'cape_buffalo'
      ? maneMat
      : species === 'pronghorn' || species === 'wolf' || species === 'alpine_wolf' || species === 'marco_polo_sheep'
        ? whiteBibMat
        : coatMat
  );
  brisket.castShadow = !isSoftwareGl;
  g.add(brisket);
  disposables.push(brisketGeo);

  // Subtle dorsal shaggy spine fur crest on wolves, bison, grizzly, muskox, wolverine
  if (
    species === 'wolf' ||
    species === 'alpine_wolf' ||
    species === 'coyote' ||
    species === 'wolverine' ||
    species === 'grizzly_bear' ||
    species === 'buffalo'
  ) {
    const crestCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, bodyY + (humpRise * 0.95 + 0.24) * s, -lenZ * 0.72 * s),
      new THREE.Vector3(0, bodyY + (humpRise * 0.8 + 0.26) * s, -lenZ * 0.34 * s),
      new THREE.Vector3(0, bodyY + (humpRise * 0.3 + 0.2) * s, lenZ * 0.16 * s),
      new THREE.Vector3(0, bodyY + 0.14 * s, lenZ * 0.56 * s),
    ]);
    const crestGeo = loftFn(
      crestCurve,
      (t) => ({
        rx: (arch === 'bovid' ? 0.14 : 0.068) * s * Math.sin(Math.pow(t, 0.7) * Math.PI),
        ry: (arch === 'bovid' ? 0.14 : 0.072) * s * Math.sin(Math.pow(t, 0.7) * Math.PI),
      }),
      12,
      8
    );
    g.add(new THREE.Mesh(crestGeo, species === 'buffalo' ? maneMat : coatMat));
    disposables.push(crestGeo);
  }

  // Smooth anatomical pale rump mirror patch (deer, elk, pronghorn, sheep, gazelle)
  if (
    species === 'elk' ||
    species === 'roosevelt_elk' ||
    species === 'deer' ||
    species === 'mule_deer' ||
    species === 'pronghorn' ||
    species === 'bighorn_sheep' ||
    species === 'stone_sheep' ||
    species === 'rocky_ram' ||
    species === 'tibetan_gazelle' ||
    species === 'marco_polo_sheep'
  ) {
    const rumpCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, bodyY - 0.16 * s, lenZ * 0.9 * s),
      new THREE.Vector3(0, bodyY - 0.01 * s, lenZ * 1.0 * s),
      new THREE.Vector3(0, bodyY + 0.14 * s, lenZ * 0.92 * s),
    ]);
    const rumpGeo = loftFn(
      rumpCurve,
      (t) => ({
        rx: 0.165 * s * (0.45 + Math.sin(t * Math.PI) * 0.58),
        ry: 0.055 * s,
      }),
      8,
      10
    );
    g.add(new THREE.Mesh(rumpGeo, whiteBibMat));
    disposables.push(rumpGeo);
  }

  return {
    group: g,
    neckZ: -lenZ * 0.85 * s,
    tailZ: lenZ * 0.96 * s,
    frontLegZ: -lenZ * 0.56 * s,
    rearLegZ: lenZ * 0.58 * s,
    lenZ,
  };
}

// ---------------------------------------------------------------------------
// 3. Concave Parabolic 3D Cupped Animal Ear Geometry
// ---------------------------------------------------------------------------

function buildCuppedEarGeometry(
  earLen: number,
  earW: number,
  earRound: boolean,
  s: number
): THREE.BufferGeometry {
  const segU = 10;
  const segV = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base, 1 = tip
    const widthProfile = earRound
      ? Math.sin(Math.pow(v, 0.72) * Math.PI)
      : Math.sin(Math.pow(v, 0.58) * Math.PI) * (1 - 0.16 * v);
    const halfW = earW * Math.max(0.06, widthProfile);
    const y = v * earLen;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0..1 across width
      const xNorm = u * 2 - 1; // -1..1
      const x = xNorm * halfW;
      // Parabolic cupped bowl facing -Z forward (concave front, rounded back!)
      const cupDepth = (1 - xNorm * xNorm) * Math.sin(v * Math.PI) * 0.048 * s;
      // Subtle swept-back pinna arch near tip
      const archZ = Math.pow(v, 1.8) * 0.025 * s;
      positions.push(x, y, cupDepth + archZ);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Build thin closed thickness shell by duplicating back wall slightly offset +Z
  const backOffset = positions.length / 3;
  const thick = 0.012 * s;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const edgeFade = Math.sin(v * Math.PI);
    for (let iu = 0; iu <= segU; iu++) {
      const idx = (iv * stride + iu) * 3;
      const xNorm = (iu / segU) * 2 - 1;
      const localT = thick * (0.35 + 0.65 * (1 - xNorm * xNorm) * edgeFade);
      positions.push(positions[idx], positions[idx + 1], positions[idx + 2] + localT);
      uvs.push(iu / segU, v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = backOffset + iv * stride + iu;
      const b = backOffset + (iv + 1) * stride + iu;
      const c = backOffset + (iv + 1) * stride + (iu + 1);
      const d = backOffset + iv * stride + (iu + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }
  // Stitch outer left/right ear rims cleanly so no gap is visible from side view
  for (let iv = 0; iv < segV; iv++) {
    const fl = iv * stride;
    const fl2 = (iv + 1) * stride;
    const bl = backOffset + fl;
    const bl2 = backOffset + fl2;
    indices.push(fl, bl, fl2, bl, bl2, fl2);

    const fr = iv * stride + segU;
    const fr2 = (iv + 1) * stride + segU;
    const br = backOffset + fr;
    const br2 = backOffset + fr2;
    indices.push(fr, fr2, br, br, fr2, br2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// 4. Museum-Grade Sculpted Quadruped Head
// ---------------------------------------------------------------------------

export function buildSculptedQuadrupedHead(opts: {
  species: string;
  arch: QuadrupedArchetype;
  s: number;
  headMat: THREE.Material;
  muzzleMat: THREE.Material;
  whiteBibMat: THREE.Material;
  darkMarkMat: THREE.Material;
  maneMat: THREE.Material;
  noseMat: THREE.Material;
  eyeMat: THREE.Material;
  earOuterMat: THREE.Material;
  earInnerMat: THREE.Material;
  loftFn: LoftFn;
  disposables: Array<{ dispose: () => void }>;
}): { group: THREE.Group; snoutLen: number; hornAnchorY: number; headHitZ: number } {
  const { species, arch, s, disposables } = opts;
  const g = new THREE.Group();

  const craniumR =
    arch === 'bovid'
      ? 0.22 * s
      : arch === 'ursid'
        ? 0.2 * s
        : arch === 'felid'
          ? 0.168 * s
          : arch === 'small_mammal'
            ? 0.148 * s
            : arch === 'hare'
              ? 0.132 * s
              : 0.156 * s;

  const snoutLen =
    species === 'moose'
      ? 0.54 * s
      : species === 'polar_bear' || species === 'grizzly_bear' || arch === 'canid'
        ? 0.44 * s
        : arch === 'cervid'
          ? 0.41 * s
          : arch === 'caprid'
            ? 0.34 * s
            : arch === 'ursid'
              ? 0.36 * s
              : arch === 'bovid'
                ? 0.38 * s
                : 0.24 * s;

  // 1. Continuous Lofted Skull + Cranium + Forehead Stop + Muzzle Bridge!
  // t=0 is back of skull (occiput +Z), t=1 is nasal tip (-Z)
  const isRomanNose = species === 'moose' || species === 'bighorn_sheep' || species === 'rocky_ram' || species === 'marco_polo_sheep';
  const hasSharpStop = arch === 'canid' || arch === 'felid' || arch === 'ursid';

  const skullCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01 * s, craniumR * 0.85), // occiput / nape
    new THREE.Vector3(0, 0.032 * s, 0.02 * s), // parietal crown
    new THREE.Vector3(0, (hasSharpStop ? 0.008 : isRomanNose ? 0.038 : 0.018) * s, -snoutLen * 0.28), // stop / brow
    new THREE.Vector3(0, (species === 'moose' ? 0.024 : -0.012) * s, -snoutLen * 0.65), // nasal bridge
    new THREE.Vector3(0, (species === 'moose' ? -0.068 : -0.028) * s, -snoutLen), // nose tip
  ]);

  const skullGeo = opts.loftFn(
    skullCurve,
    (t, theta) => {
      const cosT = Math.cos(theta);
      const absSin = Math.abs(Math.sin(theta));
      // Cranial dome at t=0..0.38 tapering into refined species muzzle
      const craniumBlend = Math.exp(-Math.pow((t - 0.26) / 0.25, 2));
      const noseTaper = THREE.MathUtils.lerp(
        1.0,
        arch === 'canid' ? 0.32 : arch === 'cervid' && species !== 'moose' ? 0.36 : arch === 'felid' ? 0.44 : 0.48,
        Math.pow(THREE.MathUtils.clamp((t - 0.32) / 0.68, 0, 1), 0.78)
      );

      const baseW =
        arch === 'bovid'
          ? 0.22
          : arch === 'ursid'
            ? 0.2
            : arch === 'felid'
              ? 0.175
              : 0.15;

      // Zygomatic cheekbones flare slightly behind the eyes
      const cheekFlare =
        0.16 *
        Math.exp(-Math.pow((t - 0.36) / 0.14, 2)) *
        Math.pow(absSin, 1.4);

      // Slight dorsal crest flattening between ears and arched bridge along muzzle
      const bridgeShape =
        t > 0.45 && cosT > 0.2 ? (isRomanNose ? 0.16 : 0.06) * Math.pow(cosT, 1.4) : 0;

      // Moose overhanging bulbous nose drop at tip
      const mooseBell =
        species === 'moose' && t > 0.72
          ? 0.26 * Math.sin(((t - 0.72) / 0.28) * Math.PI * 0.85)
          : 0;

      const rx =
        Math.max(0.032, baseW * noseTaper * (0.72 + craniumBlend * 0.44) + cheekFlare * 0.28) * s;
      const ry =
        Math.max(0.03, baseW * noseTaper * (0.68 + craniumBlend * 0.38) * (1 + bridgeShape + mooseBell)) * s;
      return { rx, ry };
    },
    22,
    18
  );
  const skullMesh = new THREE.Mesh(skullGeo, opts.headMat);
  skullMesh.castShadow = true;
  g.add(skullMesh);
  disposables.push(skullGeo);

  // Shaggy Armored Forehead Wool Boss on Bison & Muskox
  if (arch === 'bovid') {
    const bossCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.1 * s, 0.12 * s),
      new THREE.Vector3(0, 0.125 * s, -0.02 * s),
      new THREE.Vector3(0, 0.065 * s, -0.17 * s),
    ]);
    const bossGeo = opts.loftFn(
      bossCurve,
      (t) => ({
        rx: 0.23 * s * (0.68 + Math.sin(t * Math.PI) * 0.38),
        ry: 0.115 * s * (0.62 + Math.sin(t * Math.PI) * 0.4),
      }),
      10,
      12
    );
    g.add(new THREE.Mesh(bossGeo, opts.maneMat));
    disposables.push(bossGeo);
  }

  // Distinct Muzzle Sleeve tint where muzzle differs from crown (bears, wolves, elk, deer)
  if (opts.muzzleMat !== opts.headMat) {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.008 * s, -snoutLen * 0.38),
      new THREE.Vector3(0, species === 'moose' ? -0.03 * s : -0.02 * s, -snoutLen * 0.72),
      new THREE.Vector3(0, species === 'moose' ? -0.065 * s : -0.028 * s, -snoutLen * 0.99),
    ]);
    const mGeo = opts.loftFn(
      mCurve,
      (t) => {
        const base =
          arch === 'ursid' ? 0.1 : arch === 'bovid' ? 0.125 : arch === 'canid' ? 0.072 : 0.078;
        const r = THREE.MathUtils.lerp(base, base * 0.68, t) * s;
        return { rx: r * 1.06, ry: r * 0.9 };
      },
      10,
      12
    );
    g.add(new THREE.Mesh(mGeo, opts.muzzleMat));
    disposables.push(mGeo);
  }

  // 2. Masseter Cheek Muscles + Articulated Lower Jaw / Mandible + Dark Lip Seam
  const jawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.072 * s, 0.05 * s),
    new THREE.Vector3(0, -0.068 * s, -snoutLen * 0.48),
    new THREE.Vector3(0, species === 'moose' ? -0.095 * s : -0.056 * s, -snoutLen * 0.9),
  ]);
  const jawGeo = opts.loftFn(
    jawCurve,
    (t) => ({
      rx: THREE.MathUtils.lerp(0.095, 0.038, Math.pow(t, 0.8)) * s,
      ry: THREE.MathUtils.lerp(0.052, 0.022, t) * s,
    }),
    10,
    10
  );
  const jawMat =
    arch === 'canid' ||
    arch === 'felid' ||
    species === 'deer' ||
    species === 'mule_deer' ||
    species === 'pronghorn' ||
    species === 'chamois'
      ? opts.whiteBibMat
      : opts.muzzleMat;
  g.add(new THREE.Mesh(jawGeo, jawMat));
  disposables.push(jawGeo);

  // Subtle dark lip seam curve separating upper muzzle & lower chin
  const lipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.06 * s, -0.044 * s, -snoutLen * 0.48),
    new THREE.Vector3(0, species === 'moose' ? -0.088 * s : -0.045 * s, -snoutLen * 0.93),
    new THREE.Vector3(0.06 * s, -0.044 * s, -snoutLen * 0.48),
  ]);
  const lipGeo = new THREE.TubeGeometry(lipCurve, 12, 0.0055 * s, 5, false);
  g.add(new THREE.Mesh(lipGeo, _sharedNoseInnerMat));
  disposables.push(lipGeo);

  // Felid Plump Whisker Pads & Curved Facial Whiskers
  if (arch === 'felid') {
    [-1, 1].forEach((side) => {
      const wpGeo = new THREE.SphereGeometry(0.046 * s, 10, 8);
      wpGeo.scale(0.95, 0.78, 1.05);
      const wp = new THREE.Mesh(wpGeo, opts.whiteBibMat);
      wp.position.set(side * 0.044 * s, -0.028 * s, -snoutLen * 0.8);
      g.add(wp);
      disposables.push(wpGeo);
    });
  }
  if (arch === 'felid' || arch === 'canid' || arch === 'hare' || species === 'red_panda') {
    [-1, 1].forEach((side) => {
      for (let wi = 0; wi < 3; wi++) {
        const wy = (-0.018 - wi * 0.01) * s;
        const wLen = (0.14 + (1 - Math.abs(wi - 1)) * 0.04) * s;
        const wCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.042 * s, wy, -snoutLen * 0.82),
          new THREE.Vector3(side * (0.042 * s + wLen * 0.55), wy - 0.005 * s, -snoutLen * 0.79),
          new THREE.Vector3(side * (0.042 * s + wLen), wy - 0.02 * s, -snoutLen * 0.72),
        ]);
        const wGeo = new THREE.TubeGeometry(wCurve, 5, 0.0022 * s, 4, false);
        g.add(new THREE.Mesh(wGeo, _sharedWhiskerMat));
        disposables.push(wGeo);
      }
    });
  }

  // 3. Detailed Wet Rhinarium Nose Pad + Dual Recessed Nostrils + Philtrum Cleft
  const noseR =
    (species === 'moose' || arch === 'bovid' ? 0.06 : arch === 'ursid' ? 0.05 : 0.036) * s;
  const noseY = species === 'moose' ? -0.052 * s : -0.02 * s;
  const noseZ = -snoutLen - 0.004 * s;
  const noseGeo = new THREE.SphereGeometry(noseR, 12, 10);
  noseGeo.scale(1.26, 0.84, 0.72);
  const wetNoseMat =
    opts.noseMat instanceof THREE.MeshStandardMaterial
      ? new THREE.MeshPhysicalMaterial({
          color: opts.noseMat.color,
          roughness: 0.22,
          metalness: 0.05,
          clearcoat: 0.85,
          clearcoatRoughness: 0.14,
        })
      : opts.noseMat;
  if (wetNoseMat !== opts.noseMat) disposables.push(wetNoseMat);
  const nose = new THREE.Mesh(noseGeo, wetNoseMat);
  nose.position.set(0, noseY, noseZ);
  g.add(nose);
  disposables.push(noseGeo);

  // Two distinct recessed nostril ovals + central philtrum groove
  const nostrilGeo = new THREE.SphereGeometry(noseR * 0.3, 8, 6);
  nostrilGeo.scale(0.85, 0.56, 0.6);
  [-1, 1].forEach((side) => {
    const nost = new THREE.Mesh(nostrilGeo, _sharedNoseInnerMat);
    nost.position.set(side * noseR * 0.52, noseY - noseR * 0.05, noseZ - noseR * 0.56);
    nost.rotation.set(0.18, -side * 0.32, side * 0.35);
    g.add(nost);
  });
  const philGeo = new THREE.BoxGeometry(noseR * 0.12, noseR * 0.72, noseR * 0.25);
  const phil = new THREE.Mesh(philGeo, _sharedNoseInnerMat);
  phil.position.set(0, noseY - noseR * 0.36, noseZ - noseR * 0.58);
  g.add(phil);
  disposables.push(nostrilGeo, philGeo);

  // 4. Sculpted Supraorbital Brow Arches + Recessed Living Catchlight Eyes
  const pupilShape = getPupilShapeForArchetype(arch, species);
  const eyeX =
    (arch === 'bovid' ? 0.15 : arch === 'ursid' ? 0.128 : arch === 'felid' ? 0.098 : 0.102) * s;
  const eyeY = (arch === 'bovid' ? 0.054 : 0.052) * s;
  const eyeZ = (arch === 'felid' || arch === 'ursid' ? -0.108 : -0.075) * s;
  const eyeR =
    (arch === 'hare' ? 0.031 : arch === 'felid' || arch === 'canid' ? 0.026 : 0.025) * s;

  [-1, 1].forEach((side) => {
    const eye = buildExpressiveEye(eyeR, opts.eyeMat, disposables, pupilShape);
    eye.position.set(side * eyeX, eyeY, eyeZ);
    eye.rotation.y = -side * (arch === 'felid' || arch === 'canid' || arch === 'ursid' ? 0.3 : 0.76);
    g.add(eye);

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * (eyeX * 0.55), eyeY + 0.044 * s, eyeZ - 0.02 * s),
      new THREE.Vector3(side * (eyeX * 1.02), eyeY + 0.034 * s, eyeZ + 0.004 * s),
      new THREE.Vector3(side * (eyeX * 1.12), eyeY + 0.008 * s, eyeZ + 0.036 * s),
    ]);
    const browGeo = new THREE.TubeGeometry(browCurve, 8, 0.02 * s, 6, false);
    const brow = new THREE.Mesh(browGeo, arch === 'bovid' ? opts.maneMat : opts.headMat);
    g.add(brow);
    disposables.push(browGeo);
  });

  // 5. Smooth Contoured Facial Markings (Gemsbok, Chamois, Pronghorn, Red Panda)
  if (species === 'gemsbok' || species === 'chamois') {
    const blazeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.098 * s, 0.015 * s),
      new THREE.Vector3(0, 0.056 * s, -snoutLen * 0.45),
      new THREE.Vector3(0, 0.016 * s, -snoutLen * 0.92),
    ]);
    const blazeGeo = opts.loftFn(
      blazeCurve,
      (t) => ({ rx: THREE.MathUtils.lerp(0.054, 0.042, t) * s, ry: 0.019 * s }),
      8,
      8
    );
    g.add(new THREE.Mesh(blazeGeo, opts.darkMarkMat));
    disposables.push(blazeGeo);
    [-1, 1].forEach((side) => {
      const sCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.094 * s, 0.05 * s, 0.004 * s),
        new THREE.Vector3(side * 0.075 * s, 0.01 * s, -snoutLen * 0.56),
      ]);
      const sGeo = opts.loftFn(sCurve, () => ({ rx: 0.019 * s, ry: 0.024 * s }), 7, 7);
      g.add(new THREE.Mesh(sGeo, opts.darkMarkMat));
      disposables.push(sGeo);
    });
  } else if (species === 'pronghorn') {
    [-1, 1].forEach((side) => {
      const patchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.096 * s, -0.016 * s, -0.02 * s),
        new THREE.Vector3(side * 0.088 * s, -0.036 * s, -0.1 * s),
      ]);
      const patchGeo = opts.loftFn(patchCurve, () => ({ rx: 0.022 * s, ry: 0.032 * s }), 6, 7);
      g.add(new THREE.Mesh(patchGeo, opts.darkMarkMat));
      disposables.push(patchGeo);
    });
  } else if (species === 'red_panda') {
    [-1, 1].forEach((side) => {
      const tearCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.094 * s, 0.015 * s, -0.08 * s),
        new THREE.Vector3(side * 0.084 * s, -0.048 * s, -0.115 * s),
      ]);
      const tearGeo = opts.loftFn(tearCurve, (t) => ({ rx: 0.024 * s * (1 - t * 0.35), ry: 0.022 * s }), 6, 7);
      g.add(new THREE.Mesh(tearGeo, opts.maneMat));
      disposables.push(tearGeo);
    });
  }

  // 6. Concave Parabolic 3D Cupped Ears + Inner Lining + Basal Ear Tufts
  const earLen =
    species === 'hare'
      ? 0.4 * s
      : species === 'mule_deer'
        ? 0.285 * s
        : arch === 'ursid' ||
            species === 'red_panda' ||
            species === 'hoary_marmot' ||
            species === 'wolverine'
          ? 0.11 * s
          : species === 'lynx'
            ? 0.205 * s
            : 0.19 * s;
  const earW =
    species === 'hare' ? 0.075 * s : species === 'mule_deer' ? 0.088 * s : 0.068 * s;
  const earRound =
    arch === 'ursid' ||
    species === 'red_panda' ||
    species === 'hoary_marmot' ||
    species === 'wolverine';

  const outerEarGeo = buildCuppedEarGeometry(earLen, earW, earRound, s);
  const innerEarGeo = buildCuppedEarGeometry(earLen * 0.78, earW * 0.68, earRound, s * 0.85);
  disposables.push(outerEarGeo, innerEarGeo);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(
      side * (arch === 'bovid' ? 0.168 : arch === 'ursid' ? 0.135 : 0.106) * s,
      (earRound ? 0.125 : 0.112) * s,
      0.048 * s
    );
    ear.rotation.set(
      species === 'hare' ? -0.2 : 0.15,
      -side * (arch === 'canid' || arch === 'felid' ? 0.2 : 0.44),
      side * (species === 'mule_deer' ? -0.78 : arch === 'bovid' ? -1.12 : -0.44)
    );
    const outer = new THREE.Mesh(outerEarGeo, opts.earOuterMat);
    outer.castShadow = true;
    ear.add(outer);

    const inner = new THREE.Mesh(innerEarGeo, opts.earInnerMat);
    inner.position.set(0, earLen * 0.08, -0.008 * s);
    ear.add(inner);

    if (species === 'lynx') {
      const tuftCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, earLen * 0.96, 0.018 * s),
        new THREE.Vector3(side * 0.012 * s, earLen + 0.065 * s, 0.024 * s),
        new THREE.Vector3(side * 0.022 * s, earLen + 0.115 * s, 0.014 * s),
      ]);
      const tuftGeo = opts.loftFn(
        tuftCurve,
        (t) => ({ rx: THREE.MathUtils.lerp(0.014, 0.002, t) * s, ry: THREE.MathUtils.lerp(0.014, 0.002, t) * s }),
        6,
        5
      );
      ear.add(new THREE.Mesh(tuftGeo, opts.darkMarkMat));
      disposables.push(tuftGeo);
    }
    g.add(ear);
  });

  // 7. Cheek Ruffs (Lynx, Cougar, Wolf) & Chin Beards (Goats / Ibex / Bison)
  if (species === 'lynx' || species === 'wolf' || species === 'alpine_wolf') {
    [-1, 1].forEach((side) => {
      const ruffCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.105 * s, 0.06 * s, 0.025 * s),
        new THREE.Vector3(side * 0.155 * s, -0.03 * s, 0.005 * s),
        new THREE.Vector3(side * 0.1 * s, -0.105 * s, -0.02 * s),
      ]);
      const ruffGeo = opts.loftFn(
        ruffCurve,
        (t) => ({
          rx: 0.048 * s * (0.45 + Math.sin(t * Math.PI) * 0.6),
          ry: 0.062 * s * (0.45 + Math.sin(t * Math.PI) * 0.6),
        }),
        7,
        8
      );
      g.add(new THREE.Mesh(ruffGeo, opts.whiteBibMat));
      disposables.push(ruffGeo);
    });
  }
  if (
    species === 'mountain_goat' ||
    species === 'glacier_goat' ||
    species === 'siberian_ibex' ||
    species === 'alpine_ibex' ||
    species === 'buffalo'
  ) {
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.06 * s, -snoutLen * 0.48),
      new THREE.Vector3(0, -0.19 * s, -snoutLen * 0.56),
      new THREE.Vector3(0, (species === 'buffalo' ? -0.34 : -0.3) * s, -snoutLen * 0.44),
    ]);
    const bGeo = opts.loftFn(
      bCurve,
      (t) => ({
        rx: THREE.MathUtils.lerp(species === 'buffalo' ? 0.095 : 0.062, 0.012, t) * s,
        ry: THREE.MathUtils.lerp(species === 'buffalo' ? 0.095 : 0.056, 0.01, t) * s,
      }),
      8,
      8
    );
    g.add(
      new THREE.Mesh(
        bGeo,
        species.includes('ibex') || species === 'buffalo' ? opts.maneMat : opts.headMat
      )
    );
    disposables.push(bGeo);
  }

  const hornAnchorY =
    arch === 'bovid' ? 0.24 * s : species === 'moose' ? 0.14 * s : 0.138 * s;
  return {
    group: g,
    snoutLen: snoutLen / s,
    hornAnchorY,
    headHitZ: -snoutLen * 0.36,
  };
}

// ---------------------------------------------------------------------------
// 5. Sculpted Multi-Part 3D Cloven Hooves (+Dewclaws) & Padded Clawed Paws
// ---------------------------------------------------------------------------

export function buildSculptedQuadrupedFoot(opts: {
  species: string;
  isCarnivoreOrHare: boolean;
  isBearOrWolverine: boolean;
  s: number;
  hoofMat: THREE.Material;
  legMat: THREE.Material;
  loftFn: LoftFn;
  disposables: Array<{ dispose: () => void }>;
}): THREE.Group {
  const { species, isCarnivoreOrHare, isBearOrWolverine, s, disposables } = opts;
  const g = new THREE.Group();

  if (isCarnivoreOrHare) {
    const pawScale =
      species === 'lynx' || species === 'polar_bear' || species === 'snow_leopard'
        ? 1.25
        : isBearOrWolverine
          ? 1.16
          : 1.0;

    // Sculpted palm / metacarpal cushion pad
    const palmGeo = new THREE.SphereGeometry(0.054 * s * pawScale, 10, 8);
    palmGeo.scale(1.06, 0.52, 1.12);
    const palm = new THREE.Mesh(palmGeo, opts.legMat);
    palm.position.set(0, 0.015 * s, 0.008 * s);
    g.add(palm);

    // 4 distinct splayed rounded toes + curved keratin claws
    const toeGeo = new THREE.SphereGeometry(0.022 * s * pawScale, 8, 7);
    toeGeo.scale(0.88, 0.72, 1.38);
    const clawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.006 * s, -0.028 * s * pawScale * (isBearOrWolverine ? 1.85 : 1.0)),
      new THREE.Vector3(0, -0.018 * s, -0.048 * s * pawScale * (isBearOrWolverine ? 1.95 : 1.0)),
    ]);
    const clawGeo = opts.loftFn(
      clawCurve,
      (t) => ({
        rx: THREE.MathUtils.lerp(0.008, 0.0018, t) * s * pawScale,
        ry: THREE.MathUtils.lerp(0.011, 0.0022, t) * s * pawScale,
      }),
      6,
      5
    );
    const toeX = [-0.042, -0.015, 0.015, 0.042];
    const toeZ = [-0.04, -0.058, -0.058, -0.04];
    for (let i = 0; i < 4; i++) {
      const toe = new THREE.Mesh(toeGeo, opts.legMat);
      toe.position.set(toeX[i] * s * pawScale, 0.012 * s, toeZ[i] * s * pawScale);
      toe.rotation.y = (1.5 - i) * 0.16;
      g.add(toe);

      if (species !== 'hare') {
        const claw = new THREE.Mesh(clawGeo, _sharedClawMat);
        claw.position.set(
          toeX[i] * s * pawScale,
          0.012 * s,
          (toeZ[i] - 0.022) * s * pawScale
        );
        claw.rotation.y = (1.5 - i) * 0.14;
        g.add(claw);
      }
    }

    disposables.push(palmGeo, toeGeo, clawGeo);
    return g;
  }

  // Ungulate: Twin 3D sculpted angled cloven keratin hoof toes + rear fetlock dewclaws!
  const toeScale = species === 'buffalo' || species === 'cape_buffalo' || species === 'moose' || species === 'muskox' ? 1.28 : 1.0;
  const hoofToeShape = new THREE.Shape();
  hoofToeShape.moveTo(0, 0.022 * s * toeScale);
  hoofToeShape.quadraticCurveTo(0.032 * s * toeScale, 0.012 * s * toeScale, 0.026 * s * toeScale, -0.046 * s * toeScale);
  hoofToeShape.quadraticCurveTo(0.012 * s * toeScale, -0.072 * s * toeScale, 0.002 * s * toeScale, -0.072 * s * toeScale);
  hoofToeShape.lineTo(0.002 * s * toeScale, 0.022 * s * toeScale);
  hoofToeShape.closePath();

  const hoofToeGeo = new THREE.ExtrudeGeometry(hoofToeShape, {
    depth: 0.048 * s * toeScale,
    bevelEnabled: true,
    bevelThickness: 0.008 * s * toeScale,
    bevelSize: 0.005 * s * toeScale,
    bevelSegments: 2,
  });
  hoofToeGeo.rotateX(Math.PI / 2);

  [-1, 1].forEach((side) => {
    const toe = new THREE.Mesh(hoofToeGeo, opts.hoofMat);
    toe.scale.x = side;
    toe.position.set(side * 0.005 * s * toeScale, 0.038 * s * toeScale, 0);
    g.add(toe);
  });

  // Pair of small rear fetlock dewclaws
  const dewGeo = new THREE.ConeGeometry(0.011 * s * toeScale, 0.032 * s * toeScale, 6);
  dewGeo.rotateX(Math.PI * 0.85);
  [-1, 1].forEach((side) => {
    const dew = new THREE.Mesh(dewGeo, opts.hoofMat);
    dew.position.set(side * 0.022 * s * toeScale, 0.075 * s * toeScale, 0.038 * s * toeScale);
    g.add(dew);
  });

  disposables.push(hoofToeGeo, dewGeo);
  return g;
}

// ---------------------------------------------------------------------------
// 6. Sculpted Keeled Avian Body & Two-Part Head/Beak
// ---------------------------------------------------------------------------

export function buildSculptedAvianBody(
  species: string,
  isWaterfowl: boolean,
  s: number,
  bodyMat: THREE.Material,
  loftFn: LoftFn,
  disposables: Array<{ dispose: () => void }>
): THREE.Mesh {
  const isTurkey = species === 'turkey';
  const isGoose = species === 'snow_goose' || species === 'bar_headed_goose';

  const bodyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04 * s, 0.37 * s), // tapered tail uropygial base
    new THREE.Vector3(0, 0.01 * s, 0.14 * s), // mid-rear flank
    new THREE.Vector3(0, -0.02 * s, -0.1 * s), // deep breast keel peak
    new THREE.Vector3(0, 0.05 * s, -0.31 * s), // upper chest / neck root
  ]);

  const bodyGeo = loftFn(
    bodyCurve,
    (t, theta) => {
      const env = Math.pow(
        Math.max(0.001, Math.sin(Math.pow(THREE.MathUtils.clamp(t, 0.001, 0.999), 0.78) * Math.PI)),
        0.72
      );
      const base = isTurkey ? 0.27 : isGoose ? 0.25 : isWaterfowl ? 0.235 : 0.21;
      const cosT = Math.cos(theta);
      // Flat streamlined boat keel underneath waterfowl, full rounded pectoral chest on turkey/grouse
      const keelShape = isWaterfowl && cosT < -0.25 ? 0.72 : 1.0 + (cosT < 0 ? 0.14 : -0.04);
      const widthScale = isWaterfowl ? 1.06 : isTurkey ? 0.98 : 0.88;
      return {
        rx: base * env * s * widthScale,
        ry: base * env * s * (isWaterfowl ? 0.86 : 0.98) * keelShape,
      };
    },
    22,
    18
  );
  const mesh = new THREE.Mesh(bodyGeo, bodyMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  disposables.push(bodyGeo);
  return mesh;
}

export function buildSculptedAvianHeadAndBeak(opts: {
  species: string;
  sex: 'male' | 'female';
  isWaterfowl: boolean;
  s: number;
  headMat: THREE.Material;
  beakMat: THREE.Material;
  eyeMat: THREE.Material;
  loftFn: LoftFn;
  disposables: Array<{ dispose: () => void }>;
}): THREE.Group {
  const { species, isWaterfowl, s, disposables } = opts;
  const g = new THREE.Group();

  // Contoured avian cranium (forehead slope -> rounded crown -> tapered nape)
  const hCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.008 * s, 0.1 * s),
    new THREE.Vector3(0, 0.018 * s, 0.02 * s),
    new THREE.Vector3(0, 0.004 * s, -0.065 * s),
    new THREE.Vector3(0, -0.01 * s, -0.105 * s),
  ]);
  const headGeo = opts.loftFn(
    hCurve,
    (t) => {
      const env = Math.pow(
        Math.max(0.01, Math.sin(Math.pow(THREE.MathUtils.clamp(t, 0.005, 0.995), 0.78) * Math.PI)),
        0.65
      );
      return {
        rx: (species === 'turkey' ? 0.072 : 0.088) * env * s,
        ry: (species === 'turkey' ? 0.082 : 0.092) * env * s,
      };
    },
    14,
    12
  );
  const headMesh = new THREE.Mesh(headGeo, opts.headMat);
  headMesh.castShadow = true;
  g.add(headMesh);
  disposables.push(headGeo);

  // Embedded living avian eyes
  [-1, 1].forEach((side) => {
    const eye = buildExpressiveEye(0.018 * s, opts.eyeMat, disposables, 'round');
    eye.position.set(side * 0.064 * s, 0.022 * s, -0.032 * s);
    eye.rotation.y = -side * 0.88;
    g.add(eye);
  });

  // Two-part sculpted upper & lower beak / waterfowl spatula bill with nostril cere & nail hook
  if (isWaterfowl) {
    const billShape = new THREE.Shape();
    billShape.moveTo(-0.036 * s, 0);
    billShape.quadraticCurveTo(-0.044 * s, -0.08 * s, -0.036 * s, -0.145 * s);
    billShape.quadraticCurveTo(0, -0.172 * s, 0.036 * s, -0.145 * s);
    billShape.quadraticCurveTo(0.044 * s, -0.08 * s, 0.036 * s, 0);
    billShape.closePath();

    const upperBillGeo = new THREE.ExtrudeGeometry(billShape, {
      depth: 0.019 * s,
      bevelEnabled: true,
      bevelThickness: 0.007 * s,
      bevelSize: 0.005 * s,
      bevelSegments: 2,
    });
    upperBillGeo.rotateX(Math.PI / 2);
    const upperBill = new THREE.Mesh(upperBillGeo, opts.beakMat);
    upperBill.position.set(0, 0.002 * s, -0.075 * s);
    g.add(upperBill);

    const lowerBillGeo = upperBillGeo.clone();
    lowerBillGeo.scale(0.86, 0.55, 0.94);
    const lowerBill = new THREE.Mesh(lowerBillGeo, opts.beakMat);
    lowerBill.position.set(0, -0.015 * s, -0.074 * s);
    g.add(lowerBill);

    // Subtle dark nail hook tip + paired nostril slits
    const nailGeo = new THREE.SphereGeometry(0.014 * s, 7, 6);
    nailGeo.scale(1.0, 0.55, 1.25);
    const nail = new THREE.Mesh(nailGeo, _sharedNoseInnerMat);
    nail.position.set(0, -0.008 * s, -0.24 * s);
    g.add(nail);

    const nostGeo = new THREE.SphereGeometry(0.005 * s, 5, 4);
    nostGeo.scale(0.6, 0.5, 1.8);
    [-1, 1].forEach((side) => {
      const n = new THREE.Mesh(nostGeo, _sharedNoseInnerMat);
      n.position.set(side * 0.014 * s, 0.007 * s, -0.118 * s);
      g.add(n);
    });

    disposables.push(upperBillGeo, lowerBillGeo, nailGeo, nostGeo);
  } else {
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.004 * s, 0),
      new THREE.Vector3(0, -0.003 * s, -0.068 * s),
      new THREE.Vector3(0, -0.026 * s, -0.128 * s),
    ]);
    const upperGeo = opts.loftFn(
      upperCurve,
      (t) => {
        const r = THREE.MathUtils.lerp(0.03 * s, 0.004 * s, t);
        return { rx: r * 0.85, ry: r };
      },
      9,
      8
    );
    const upper = new THREE.Mesh(upperGeo, opts.beakMat);
    upper.position.set(0, -0.004 * s, -0.082 * s);
    g.add(upper);

    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.008 * s, 0),
      new THREE.Vector3(0, -0.014 * s, -0.056 * s),
      new THREE.Vector3(0, -0.022 * s, -0.1 * s),
    ]);
    const lowerGeo = opts.loftFn(
      lowerCurve,
      (t) => {
        const r = THREE.MathUtils.lerp(0.021 * s, 0.003 * s, t);
        return { rx: r * 0.8, ry: r * 0.68 };
      },
      7,
      6
    );
    const lower = new THREE.Mesh(lowerGeo, opts.beakMat);
    lower.position.set(0, -0.008 * s, -0.08 * s);
    g.add(lower);

    disposables.push(upperGeo, lowerGeo);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 7. Airfoil Curved 3D Layered Avian Wings & Individual Beveled Tail Fans
// ---------------------------------------------------------------------------

function buildCurvedFeatherBlade(
  length: number,
  width: number,
  archDrop: number,
  thickness: number
): THREE.BufferGeometry {
  const segL = 7;
  const segW = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let il = 0; il <= segL; il++) {
    const v = il / segL; // 0 = base, 1 = tip
    const z = v * length;
    const widthEnv = Math.sin(Math.pow(v, 0.55) * Math.PI * 0.96);
    const halfW = width * Math.max(0.04, widthEnv);
    const camberY = -archDrop * v * v;

    for (let iw = 0; iw <= segW; iw++) {
      const u = iw / segW; // 0..1 across vane
      const xNorm = u * 2 - 1;
      const x = xNorm * halfW;
      // Subtle raised central rachis quill spine + cupped vane edges
      const quillLift = (1 - Math.abs(xNorm)) * thickness * (1 - v * 0.6);
      positions.push(x, camberY + quillLift, z);
      uvs.push(u, v);
    }
  }

  const stride = segW + 1;
  for (let il = 0; il < segL; il++) {
    for (let iw = 0; iw < segW; iw++) {
      const a = il * stride + iw;
      const b = (il + 1) * stride + iw;
      const c = (il + 1) * stride + (iw + 1);
      const d = il * stride + (iw + 1);
      // Both top and bottom faces so thin feathers never vanish from underneath in flight!
      indices.push(a, b, d, b, c, d);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildLayeredAvianWingsAndTail(opts: {
  species: string;
  sex: 'male' | 'female';
  isWaterfowl: boolean;
  duckVariant?: string;
  s: number;
  bodyY: number;
  bodyMat: THREE.Material;
  accentMat: THREE.Material;
  darkTipMat: THREE.Material;
  speculumMat: THREE.Material;
  disposables: Array<{ dispose: () => void }>;
}): { wings: THREE.Group[]; tailPivot: THREE.Group } {
  const { species, sex, isWaterfowl, duckVariant, s, bodyY, disposables } = opts;

  // Airfoil-curved shoulder covert fairing
  const covertGeo = buildCurvedFeatherBlade(0.32 * s, 0.2 * s, 0.03 * s, 0.034 * s);
  covertGeo.rotateY(Math.PI / 2);

  // Tapered curved secondary & primary flight feather blades
  const secBladeGeo = buildCurvedFeatherBlade(0.36 * s, 0.078 * s, 0.042 * s, 0.016 * s);
  secBladeGeo.rotateY(Math.PI / 2);
  const primBladeGeo = buildCurvedFeatherBlade(0.46 * s, 0.048 * s, 0.055 * s, 0.012 * s);
  primBladeGeo.rotateY(Math.PI / 2);
  disposables.push(covertGeo, secBladeGeo, primBladeGeo);

  const wings: THREE.Group[] = [-1, 1].map((side) => {
    const wp = new THREE.Group();
    wp.position.set(side * 0.165 * s, bodyY + 0.055 * s, -0.06 * s);

    // Shoulder covert fairing
    const covert = new THREE.Mesh(covertGeo, opts.bodyMat);
    covert.scale.x = side;
    covert.position.set(side * 0.02 * s, 0.025 * s, -0.02 * s);
    covert.rotation.set(0.08, side * -0.14, side * -0.08);
    wp.add(covert);

    // 5 overlapping secondary covert / speculum feathers
    const secMat =
      isWaterfowl || species === 'bird' || species === 'himalayan_monal'
        ? opts.speculumMat
        : opts.accentMat;
    for (let i = 0; i < 5; i++) {
      const sf = new THREE.Mesh(secBladeGeo, i >= 2 ? secMat : opts.bodyMat);
      sf.scale.set(side * (0.86 + i * 0.05), 1, 0.96 - i * 0.04);
      sf.position.set(side * (0.07 + i * 0.018) * s, 0.01 * s - i * 0.004 * s, (0.0 + i * 0.052) * s);
      sf.rotation.set(0.05, side * (-0.18 - i * 0.11), side * -0.06);
      wp.add(sf);
    }

    // 6 splayed tapered primary flight feathers
    for (let i = 0; i < 6; i++) {
      const pf = new THREE.Mesh(primBladeGeo, opts.darkTipMat);
      const scaleLen = 1.0 - Math.abs(i - 1.5) * 0.08;
      pf.scale.set(side * scaleLen, 1, 1);
      pf.position.set(side * (0.14 + i * 0.018) * s, -0.008 * s - i * 0.003 * s, (0.03 + i * 0.048) * s);
      pf.rotation.set(0.02, side * (-0.1 - i * 0.16), side * -0.05);
      wp.add(pf);
    }

    return wp;
  });

  // Sculpted Individual Curved-Blade Tail Fan!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, bodyY + 0.04 * s, 0.34 * s);

  const isTurkeyTom = species === 'turkey' && sex === 'male';
  const isPheasant = species === 'bird';
  const isPintail = duckVariant === 'pintail';
  const featherCount = isTurkeyTom ? 13 : isPheasant ? 7 : isPintail ? 7 : 9;
  const featherLen = isTurkeyTom
    ? 0.62 * s
    : isPheasant
      ? (sex === 'male' ? 0.72 : 0.38) * s
      : isPintail
        ? 0.48 * s
        : 0.28 * s;
  const featherW = isTurkeyTom ? 0.068 * s : isPheasant ? 0.036 * s : 0.044 * s;
  const spread = isTurkeyTom ? Math.PI * 0.96 : isPheasant ? 0.38 : 0.78;

  const bladeGeo = buildCurvedFeatherBlade(
    featherLen,
    featherW,
    isTurkeyTom ? 0.04 * s : isPheasant ? -0.05 * s : 0.025 * s,
    0.014 * s
  );
  disposables.push(bladeGeo);

  for (let i = 0; i < featherCount; i++) {
    const t = i / (featherCount - 1);
    const angle = (t - 0.5) * spread;
    const isCenter = Math.abs(t - 0.5) < 0.14;
    const mat =
      isTurkeyTom && i % 2 === 0
        ? opts.accentMat
        : isPintail && isCenter
          ? opts.darkTipMat
          : opts.bodyMat;
    const fMesh = new THREE.Mesh(bladeGeo, mat);
    fMesh.rotation.order = 'YXZ';
    fMesh.rotation.y = angle;
    if (isTurkeyTom) {
      fMesh.rotation.x = -Math.PI * 0.39;
    } else if (isPheasant) {
      const lenMult = isCenter ? 1.38 : 1.0 - Math.abs(t - 0.5) * 0.85;
      fMesh.scale.z = lenMult;
      fMesh.rotation.x = -0.06;
    } else if (isPintail && isCenter) {
      fMesh.scale.set(0.42, 1.0, 1.65);
    } else {
      fMesh.scale.z = 1.0 - Math.abs(t - 0.5) * 0.25;
    }
    fMesh.position.y = Math.abs(t - 0.5) * -0.014 * s;
    tailPivot.add(fMesh);
  }

  return { wings, tailPivot };
}

// ---------------------------------------------------------------------------
// 8. Sculpted Webbed Waterfowl Foot / 3-Toed Clawed Gamebird Foot
// ---------------------------------------------------------------------------

export function buildSculptedAvianFoot(opts: {
  isWaterfowl: boolean;
  s: number;
  legMat: THREE.Material;
  loftFn: LoftFn;
  disposables: Array<{ dispose: () => void }>;
}): THREE.Group {
  const { isWaterfowl, s, disposables } = opts;
  const g = new THREE.Group();

  const toeAngles = isWaterfowl ? [-0.52, 0, 0.52] : [-0.62, 0, 0.62];
  const toeLens = isWaterfowl ? [0.068, 0.082, 0.068] : [0.064, 0.088, 0.064];

  toeAngles.forEach((ang, idx) => {
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.008 * s, 0),
      new THREE.Vector3(Math.sin(ang) * toeLens[idx] * s, 0.004 * s, -Math.cos(ang) * toeLens[idx] * s),
    ]);
    const tGeo = opts.loftFn(
      tCurve,
      (t) => ({
        rx: THREE.MathUtils.lerp(0.011, 0.005, t) * s,
        ry: THREE.MathUtils.lerp(0.009, 0.004, t) * s,
      }),
      5,
      6
    );
    g.add(new THREE.Mesh(tGeo, opts.legMat));
    disposables.push(tGeo);

    if (!isWaterfowl) {
      const cGeo = new THREE.ConeGeometry(0.004 * s, 0.02 * s, 5);
      cGeo.rotateX(-Math.PI * 0.55);
      const claw = new THREE.Mesh(cGeo, _sharedClawMat);
      claw.position.set(
        Math.sin(ang) * (toeLens[idx] + 0.008) * s,
        0.003 * s,
        -Math.cos(ang) * (toeLens[idx] + 0.008) * s
      );
      claw.rotation.y = ang;
      g.add(claw);
      disposables.push(cGeo);
    }
  });

  if (isWaterfowl) {
    // Webbing membrane stretching cleanly between the 3 splayed toes
    const webShape = new THREE.Shape();
    webShape.moveTo(0, 0);
    webShape.lineTo(-Math.sin(0.52) * 0.065 * s, -Math.cos(0.52) * 0.065 * s);
    webShape.quadraticCurveTo(-0.018 * s, -0.062 * s, 0, -0.078 * s);
    webShape.quadraticCurveTo(0.018 * s, -0.062 * s, Math.sin(0.52) * 0.065 * s, -Math.cos(0.52) * 0.065 * s);
    webShape.closePath();
    const webGeo = new THREE.ExtrudeGeometry(webShape, { depth: 0.004 * s, bevelEnabled: false });
    webGeo.rotateX(Math.PI / 2);
    const web = new THREE.Mesh(webGeo, opts.legMat);
    web.position.y = 0.006 * s;
    g.add(web);
    disposables.push(webGeo);
  } else {
    // Rear hallux balancing toe
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01 * s, 0.005 * s),
      new THREE.Vector3(0, 0.004 * s, 0.044 * s),
    ]);
    const hGeo = opts.loftFn(
      hCurve,
      (t) => ({ rx: THREE.MathUtils.lerp(0.009, 0.004, t) * s, ry: THREE.MathUtils.lerp(0.008, 0.004, t) * s }),
      4,
      5
    );
    g.add(new THREE.Mesh(hGeo, opts.legMat));
    disposables.push(hGeo);
  }

  return g;
}
