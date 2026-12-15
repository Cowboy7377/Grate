import * as THREE from 'three';
import { ReserveId } from '../types/game';
import { WildernessAudio } from './audio';
import { groundHeightAt } from './terrain';

export interface LightningStormCallbacks {
  onDirectLightningHit: () => void;
  onSpookNearbyPredators: (strikeX: number, strikeZ: number, radius: number) => void;
  onNotice: (msg: string, sec: number) => void;
}

export interface LightningStormSystem {
  group: THREE.Group;
  isStormActive: () => boolean;
  handleCycleBoundary: (isDay: boolean) => void;
  update: (dt: number, playerX: number, playerY: number, playerZ: number) => void;
  dispose: () => void;
}

/**
 * Procedural mountain thunderstorm system for Thunderhead Peaks:
 * - 10% chance to roll a storm at any 5-min cycle start (day or night)
 * - 50% chance to continue into the next 5-min cycle (up to max 10 minutes)
 * - Auto-stops after max 10 mins (2 cycles) with guaranteed 5-min dry cooldown
 * - Dynamic procedural 3D jagged branching lightning bolts & thunder
 * - 0.5% chance direct strike on player causing lethal hit & dropping carried dead game
 * - Lightning strikes within 95m spook all nearby predators and game
 */
export function createLightningStormSystem(
  scene: THREE.Scene,
  reserveId: ReserveId,
  audio: WildernessAudio,
  callbacks: LightningStormCallbacks
): LightningStormSystem {
  const group = new THREE.Group();
  scene.add(group);

  const isThunderhead = reserveId === 'thunderhead_peaks';

  let stormActive = false;
  let stormCycleCount = 0; // 0, 1, or 2 (max 10 mins)
  let stormCooldown = false; // guaranteed 5 mins no lightning after storm ends

  // Lightning bolt visual objects
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
  });

  const branchMat = new THREE.MeshBasicMaterial({
    color: 0x99ddff,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const flashLight = new THREE.PointLight(0xaaddff, 0, 350, 1.2);
  flashLight.position.set(0, 50, 0);
  group.add(flashLight);

  let activeBoltMesh: THREE.Group | null = null;
  let boltDuration = 0;
  let strikeTimer = 3.5 + Math.random() * 4.0;

  // Rain particle system for active storm
  const RAIN_COUNT = 450;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(RAIN_COUNT * 3);
  const rainSpeeds = new Float32Array(RAIN_COUNT);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 70;
    rainPositions[i * 3 + 1] = Math.random() * 45;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    rainSpeeds[i] = 28 + Math.random() * 16;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));

  const rainMat = new THREE.PointsMaterial({
    color: 0x8cb8d0,
    size: 0.18,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  group.add(rainPoints);

  function generateJaggedPath(
    startX: number,
    startY: number,
    startZ: number,
    endX: number,
    endY: number,
    endZ: number,
    segments: number,
    roughness: number
  ): THREE.Vector3[] {
    const points: THREE.Vector3[] = [new THREE.Vector3(startX, startY, startZ)];
    for (let i = 1; i < segments; i++) {
      const frac = i / segments;
      const bx = THREE.MathUtils.lerp(startX, endX, frac);
      const by = THREE.MathUtils.lerp(startY, endY, frac);
      const bz = THREE.MathUtils.lerp(startZ, endZ, frac);
      const jitter = (1 - Math.abs(frac - 0.5) * 1.5) * roughness;
      points.push(
        new THREE.Vector3(
          bx + (Math.random() - 0.5) * jitter,
          by + (Math.random() - 0.5) * (jitter * 0.4),
          bz + (Math.random() - 0.5) * jitter
        )
      );
    }
    points.push(new THREE.Vector3(endX, endY, endZ));
    return points;
  }

  function spawnVisualLightningBolt(strikeX: number, strikeY: number, strikeZ: number, isDirect: boolean): void {
    if (activeBoltMesh) {
      group.remove(activeBoltMesh);
      activeBoltMesh.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry.dispose();
        }
      });
      activeBoltMesh = null;
    }

    const boltGroup = new THREE.Group();
    const cloudHeight = strikeY + 120 + Math.random() * 30;
    const startX = strikeX + (Math.random() - 0.5) * 25;
    const startZ = strikeZ + (Math.random() - 0.5) * 25;

    // Main Trunk Bolt
    const trunkPoints = generateJaggedPath(startX, cloudHeight, startZ, strikeX, strikeY, strikeZ, 16, 14);
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPoints);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 28, isDirect ? 0.35 : 0.22, 5, false);
    const trunkMesh = new THREE.Mesh(trunkGeo, boltMat);
    boltGroup.add(trunkMesh);

    // 2-3 Branching Forks
    const forkCount = 2 + Math.floor(Math.random() * 2);
    for (let f = 0; f < forkCount; f++) {
      const splitIdx = 4 + Math.floor(Math.random() * 8);
      const splitPoint = trunkPoints[splitIdx] || trunkPoints[5];
      const forkEndX = splitPoint.x + (Math.random() - 0.5) * 35;
      const forkEndY = splitPoint.y - (25 + Math.random() * 35);
      const forkEndZ = splitPoint.z + (Math.random() - 0.5) * 35;
      const forkPoints = generateJaggedPath(
        splitPoint.x,
        splitPoint.y,
        splitPoint.z,
        forkEndX,
        forkEndY,
        forkEndZ,
        8,
        9
      );
      const forkCurve = new THREE.CatmullRomCurve3(forkPoints);
      const forkGeo = new THREE.TubeGeometry(forkCurve, 14, 0.12, 4, false);
      const forkMesh = new THREE.Mesh(forkGeo, branchMat);
      boltGroup.add(forkMesh);
    }

    flashLight.position.set(strikeX, strikeY + 14, strikeZ);
    flashLight.intensity = isDirect ? 45 : 28;

    group.add(boltGroup);
    activeBoltMesh = boltGroup;
    boltDuration = 0.22;
  }

  function triggerLightningStrike(playerX: number, playerY: number, playerZ: number): void {
    if (!isThunderhead || !stormActive) return;

    // 0.5% (1 in 200) chance direct hit on player!
    const isDirectHit = Math.random() < 0.005;

    let strikeX = playerX;
    let strikeY = playerY;
    let strikeZ = playerZ;

    if (isDirectHit) {
      // Lethal strike on player
      spawnVisualLightningBolt(strikeX, strikeY, strikeZ, true);
      audio.playThunderCrack(true, 0);
      callbacks.onNotice('⚡ DIRECT LIGHTNING STRIKE! Lethal discharge collapsed your hunter!', 4.8);
      callbacks.onDirectLightningHit();
    } else {
      // Near or far ground strike across mountain crags
      const angle = Math.random() * Math.PI * 2;
      const radius = 28 + Math.pow(Math.random(), 0.72) * 160;
      strikeX = playerX + Math.cos(angle) * radius;
      strikeZ = playerZ + Math.sin(angle) * radius;
      strikeY = groundHeightAt(strikeX, strikeZ, reserveId);

      const dist = Math.hypot(strikeX - playerX, strikeZ - playerZ);
      spawnVisualLightningBolt(strikeX, strikeY, strikeZ, false);
      audio.playThunderCrack(false, dist);

      // Spook all nearby predators if lightning strikes within 95m
      if (dist < 95) {
        callbacks.onSpookNearbyPredators(strikeX, strikeZ, 95);
        callbacks.onNotice('⚡ Lightning struck nearby! Alpine predators panicked into frantic flight!', 3.2);
      }
    }
  }

  return {
    group,
    isStormActive: () => stormActive,
    handleCycleBoundary: (isDay: boolean) => {
      if (!isThunderhead) return;

      if (stormActive) {
        if (stormCycleCount === 1) {
          // 50% chance to continue into the next 5-min cycle
          if (Math.random() < 0.5) {
            stormCycleCount = 2;
            callbacks.onNotice(
              `⛈️ Heavy Thunderstorm surges into ${isDay ? 'the morning peaks' : 'the night crags'}! Lightning active!`,
              4.5
            );
          } else {
            // Storm ceases
            stormActive = false;
            stormCycleCount = 0;
            stormCooldown = true;
            callbacks.onNotice('🌤️ Thunderstorm cell has passed — winds subside across Thunderhead Peaks.', 3.8);
          }
        } else if (stormCycleCount >= 2) {
          // Auto-stops after max 10 minutes (2 cycles)
          stormActive = false;
          stormCycleCount = 0;
          stormCooldown = true;
          callbacks.onNotice(
            '🌤️ Thunderstorm front has cleared after 10 minutes. 5-minute calm guaranteed.',
            3.8
          );
        }
      } else {
        if (stormCooldown) {
          // 5-minute guaranteed dry period completed; eligible to roll on the NEXT cycle
          stormCooldown = false;
        } else {
          // 10% chance to roll a storm every 5-min cycle
          if (Math.random() < 0.1) {
            stormActive = true;
            stormCycleCount = 1;
            strikeTimer = 3.0 + Math.random() * 3.0;
            callbacks.onNotice(
              '⛈️ A severe mountain thunderstorm has hit Thunderhead Peaks! High lightning danger!',
              5.0
            );
          }
        }
      }
    },
    update: (dt: number, playerX: number, playerY: number, playerZ: number) => {
      if (!isThunderhead) {
        rainMat.opacity = 0;
        return;
      }

      // Smoothly ramp rain and mist in/out
      const targetRainOpacity = stormActive ? 0.65 : 0;
      rainMat.opacity = THREE.MathUtils.lerp(rainMat.opacity, targetRainOpacity, dt * 2.5);

      if (rainMat.opacity > 0.02) {
        rainPoints.position.set(playerX, playerY, playerZ);
        const posAttr = rainGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < RAIN_COUNT; i++) {
          arr[i * 3 + 1] -= rainSpeeds[i] * dt;
          arr[i * 3] += Math.sin(arr[i * 3 + 1] * 0.1) * dt * 3.0; // wind drift
          if (arr[i * 3 + 1] < -2.0) {
            arr[i * 3 + 1] = 42.0;
            arr[i * 3] = (Math.random() - 0.5) * 70;
            arr[i * 3 + 2] = (Math.random() - 0.5) * 70;
          }
        }
        posAttr.needsUpdate = true;
      }

      // Bolt lifetime & flicker
      if (boltDuration > 0) {
        boltDuration -= dt;
        // Multi-stroke flicker simulation
        const flicker = Math.sin(boltDuration * 60) > 0 ? 1.0 : 0.45;
        boltMat.opacity = flicker;
        branchMat.opacity = flicker * 0.85;
        flashLight.intensity = Math.max(0, flashLight.intensity - dt * 110);
        if (boltDuration <= 0 && activeBoltMesh) {
          group.remove(activeBoltMesh);
          activeBoltMesh.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              (child as THREE.Mesh).geometry.dispose();
            }
          });
          activeBoltMesh = null;
          flashLight.intensity = 0;
        }
      }

      // Strike countdown during active storm
      if (stormActive) {
        strikeTimer -= dt;
        if (strikeTimer <= 0) {
          triggerLightningStrike(playerX, playerY, playerZ);
          strikeTimer = 4.2 + Math.random() * 4.8;
        }
      }
    },
    dispose: () => {
      scene.remove(group);
      rainGeo.dispose();
      rainMat.dispose();
      boltMat.dispose();
      branchMat.dispose();
      if (activeBoltMesh) {
        activeBoltMesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            (child as THREE.Mesh).geometry.dispose();
          }
        });
      }
    },
  };
}
