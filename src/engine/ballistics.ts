import * as THREE from 'three';
import { HitZone, ReserveId, ShotEvaluation, WeaponSpec } from '../types/game';
import { SPECIES_ECONOMY } from './shopCatalog';
import { groundHeightAt } from './terrain';
import { AVIAN_SPECIES, WildlifeSystem } from './wildlife';

export interface BallisticsSystem {
  fireShot: (
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    windVecX: number,
    windVecZ: number,
    windSpeedMs: number,
    weapon: WeaponSpec,
    wildlife: WildlifeSystem,
    environmentColliders: THREE.Object3D[],
    options?: { disableVitals?: boolean; reserveId?: ReserveId; vitalDamageMult?: number }
  ) => ShotEvaluation | null;
  performMeleeStrike: (
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    windSpeedMs: number,
    weapon: WeaponSpec,
    wildlife: WildlifeSystem
  ) => ShotEvaluation | null;
  update: (dt: number) => void;
  dispose: () => void;
}

interface ImpactParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

const GRAVITY = 9.81;

export function createBallisticsSystem(scene: THREE.Scene): BallisticsSystem {
  const particles: ImpactParticle[] = [];
  const tracerGroup = new THREE.Group();
  scene.add(tracerGroup);

  const flashLight = new THREE.PointLight(0xffb454, 0, 12, 2);
  scene.add(flashLight);

  const sparkGeo = new THREE.SphereGeometry(0.055, 6, 6);
  const dustMat = new THREE.MeshBasicMaterial({ color: 0x8f7e68, transparent: true, opacity: 0.85 });
  const hitMat = new THREE.MeshBasicMaterial({ color: 0xd49b35, transparent: true, opacity: 0.9 });

  const raycaster = new THREE.Raycaster();
  const simPos = new THREE.Vector3();
  const prevPos = new THREE.Vector3();
  const simVel = new THREE.Vector3();
  const stepDir = new THREE.Vector3();
  const pelletDir = new THREE.Vector3();

  let flashTimer = 0;

  const spawnBurst = (point: THREE.Vector3, isHit: boolean) => {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(sparkGeo, isHit ? hitMat : dustMat);
      m.position.copy(point);
      tracerGroup.add(m);
      particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          1.2 + Math.random() * 3.5,
          (Math.random() - 0.5) * 4.5
        ),
        life: 0.5 + Math.random() * 0.35,
      });
    }
  };

  return {
    fireShot: (origin, direction, windVecX, windVecZ, windSpeedMs, weapon, wildlife, environmentColliders, options) => {
      flashLight.position.copy(origin).addScaledVector(direction, 0.9);
      flashLight.intensity = 6;
      flashTimer = 0.06;

      const muzzleVel = weapon.category === 'rifle' ? 860 : weapon.category === 'pistol' ? 480 : 410;
      const dtStep = 0.012;
      const maxSteps = Math.max(10, Math.ceil(weapon.maxRange / (muzzleVel * dtStep)));

      let bestEval: ShotEvaluation | null = null;
      const zonePriority: Record<HitZone, number> = { vital: 4, head: 3, body: 2, miss: 0 };
      const pelletHitCounts = new Map<string, number>();

      const rightAxis = new THREE.Vector3(1, 0, 0);
      const upAxis = new THREE.Vector3(0, 1, 0);
      const baseDir = new THREE.Vector3().copy(direction).normalize();
      if (Math.abs(baseDir.y) > 0.96) {
        rightAxis.set(1, 0, 0).crossVectors(new THREE.Vector3(0, 0, 1), baseDir).normalize();
      } else {
        rightAxis.crossVectors(baseDir, new THREE.Vector3(0, 1, 0)).normalize();
      }
      upAxis.crossVectors(rightAxis, baseDir).normalize();

      for (let p = 0; p < weapon.pellets; p++) {
        pelletDir.copy(baseDir);
        if (weapon.spreadRad > 0) {
          if (weapon.pellets > 1) {
            // Concentric choke pattern rings (center pellet + inner ring + outer ring) so waterfowl spread drops ducks reliably
            let radial = 0;
            let theta = 0;
            if (p === 0) {
              radial = weapon.spreadRad * 0.12 * Math.random();
              theta = Math.random() * Math.PI * 2;
            } else if (p <= Math.floor(weapon.pellets * 0.45)) {
              const innerIdx = p - 1;
              const innerTotal = Math.max(1, Math.floor(weapon.pellets * 0.45));
              radial = weapon.spreadRad * (0.42 + (Math.random() - 0.5) * 0.16);
              theta = (innerIdx / innerTotal) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            } else {
              const outerStart = Math.floor(weapon.pellets * 0.45) + 1;
              const outerIdx = p - outerStart;
              const outerTotal = Math.max(1, weapon.pellets - outerStart);
              radial = weapon.spreadRad * (0.85 + (Math.random() - 0.5) * 0.24);
              theta = (outerIdx / outerTotal) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
            }
            pelletDir.addScaledVector(rightAxis, Math.cos(theta) * radial);
            pelletDir.addScaledVector(upAxis, Math.sin(theta) * radial);
            pelletDir.normalize();
          } else {
            pelletDir.x += (Math.random() - 0.5) * weapon.spreadRad * 2;
            pelletDir.y += (Math.random() - 0.5) * weapon.spreadRad * 2;
            pelletDir.z += (Math.random() - 0.5) * weapon.spreadRad * 2;
            pelletDir.normalize();
          }
        }

        simPos.copy(origin);
        simVel.copy(pelletDir).multiplyScalar(muzzleVel);
        let totalDist = 0;

        for (let s = 0; s < maxSteps; s++) {
          prevPos.copy(simPos);
          simVel.y -= GRAVITY * dtStep;
          simVel.x += windVecX * windSpeedMs * (weapon.category === 'rifle' ? 0.28 : 0.45) * dtStep;
          simVel.z += windVecZ * windSpeedMs * (weapon.category === 'rifle' ? 0.28 : 0.45) * dtStep;

          simPos.addScaledVector(simVel, dtStep);
          stepDir.subVectors(simPos, prevPos);
          const segLen = stepDir.length();
          stepDir.divideScalar(Math.max(0.0001, segLen));

          raycaster.set(prevPos, stepDir);
          raycaster.far = segLen;

          // 1. Check trees / boulders (Layer 0) FIRST so rocks and trunks shield animals behind them!
          raycaster.layers.set(0);
          const envHits = raycaster.intersectObjects(environmentColliders, false);
          const envDist = envHits.length > 0 ? envHits[0].distance : Infinity;

          // 2. Check wildlife hitboxes (Layer 1) strictly in front of any solid tree/rock cover
          raycaster.layers.set(1);
          const animalHits = raycaster.intersectObjects(wildlife.hitboxes, false);
          if (animalHits.length > 0) {
            const validHits = animalHits.filter((h) => {
              if (h.distance >= envDist) return false;
              const a = wildlife.animals.find((item) => item.id === h.object.userData.animalId);
              return Boolean(a && !a.harvested && a.behavior !== 'downed');
            });

            if (validHits.length > 0) {
              const frontAnimalId = validHits[0].object.userData.animalId as string;
              let bestHit = validHits[0];
              for (const h of validHits) {
                if (h.object.userData.animalId !== frontAnimalId) continue;
                const hz = h.object.userData.zone as HitZone;
                const bz = bestHit.object.userData.zone as HitZone;
                if (zonePriority[hz] > zonePriority[bz]) {
                  bestHit = h;
                }
              }

              const { animalId, zone } = bestHit.object.userData as { animalId: string; zone: HitZone };
              const animal = wildlife.animals.find((a) => a.id === animalId);
              if (animal && !animal.harvested) {
                const distMeters = Math.round(origin.distanceTo(bestHit.point));
                const isBig = SPECIES_ECONOMY[animal.species].sizeClass === 'big';
                const isAvian = AVIAN_SPECIES.has(animal.species as never);
                const vitalBlocked = Boolean(
                  options?.disableVitals && (zone === 'vital' || zone === 'head')
                );
                const effectiveZone: HitZone = vitalBlocked ? 'body' : zone;
                const mult = isBig
                  ? effectiveZone === 'vital'
                    ? 1.55
                    : effectiveZone === 'head'
                      ? 1.7
                      : 0.62
                  : effectiveZone === 'vital'
                    ? 1.95
                    : effectiveZone === 'head'
                      ? 2.15
                      : weapon.category === 'shotgun' && isAvian
                        ? 1.35
                        : 0.9;
                const vitalBoost =
                  !options?.disableVitals && (zone === 'vital' || zone === 'head')
                    ? (options?.vitalDamageMult ?? 1)
                    : 1;
                const baseDmg = Math.max(1, Math.round(weapon.damage * mult * vitalBoost));
                const dmg = vitalBlocked
                  ? Math.min(baseDmg, Math.max(1, Math.round(animal.maxHealth * 0.35)))
                  : effectiveZone === 'vital'
                    ? Math.max(baseDmg, Math.ceil(animal.health) + 1)
                    : baseDmg;
                const res = wildlife.applyHit(animalId, effectiveZone, dmg, origin);
                pelletHitCounts.set(animalId, (pelletHitCounts.get(animalId) ?? 0) + 1);
                spawnBurst(bestHit.point, true);

                const integrityBonus = vitalBlocked
                  ? 30
                  : effectiveZone === 'vital'
                    ? 100
                    : effectiveZone === 'head'
                      ? 92
                      : 55;
                const distBonus = Math.min(180, Math.round(distMeters * 0.75));
                const windBonus = Math.round(windSpeedMs * 8);
                const score = integrityBonus * 4 + distBonus + windBonus;

                const candidate: ShotEvaluation = {
                  id: `shot_${Date.now()}_${p}`,
                  timestamp: Date.now(),
                  species: animal.species,
                  sex: animal.sex,
                  speciesName: animal.speciesName,
                  hitZone: effectiveZone,
                  distanceMeters: distMeters,
                  windSpeedMs: Number(windSpeedMs.toFixed(1)),
                  score,
                  harvested: res.killed,
                  weightKg: animal.weightKg,
                  antlerPoints: animal.antlerPoints,
                  vitalBlocked,
                };

                if (
                  !bestEval ||
                  res.killed ||
                  zonePriority[effectiveZone] > zonePriority[bestEval.hitZone]
                ) {
                  bestEval = candidate;
                }
                break;
              }
            }
          }

          if (envHits.length > 0) {
            if (p === 0) spawnBurst(envHits[0].point, false);
            break;
          }

          // 3. Check terrain ground intersection
          const gy = groundHeightAt(simPos.x, simPos.z, options?.reserveId);
          if (simPos.y <= gy) {
            simPos.y = gy + 0.05;
            if (p === 0) spawnBurst(simPos, false);
            break;
          }

          totalDist += segLen;
          if (totalDist > weapon.maxRange) break;
        }
      }

      return bestEval;
    },
    performMeleeStrike: (origin, direction, windSpeedMs, weapon, wildlife) => {
      const dir = pelletDir.copy(direction).normalize();
      const maxReach = weapon.maxRange + 0.35;

      raycaster.set(origin, dir);
      raycaster.far = maxReach;
      raycaster.layers.set(1);

      let matchedAnimal = null as (typeof wildlife.animals)[number] | null;
      let matchedZone: HitZone = 'body';
      let hitPoint = origin.clone().addScaledVector(dir, weapon.maxRange * 0.75);

      const hits = raycaster.intersectObjects(wildlife.hitboxes, false);
      if (hits.length > 0) {
        let bestHit = hits[0];
        for (const h of hits) {
          if (h.object.userData.zone === 'vital' || h.object.userData.zone === 'head') {
            bestHit = h;
            break;
          }
        }
        const { animalId, zone } = bestHit.object.userData as { animalId: string; zone: HitZone };
        const candidate = wildlife.animals.find((a) => a.id === animalId);
        if (candidate && !candidate.harvested && candidate.behavior !== 'downed') {
          matchedAnimal = candidate;
          matchedZone = zone;
          hitPoint.copy(bestHit.point);
        }
      }

      // Close-range slash arc fallback so fast-lunging wolves, coyotes, cougars, and bears are reliably hit
      if (!matchedAnimal) {
        let bestDist = Infinity;
        for (const a of wildlife.animals) {
          if (a.harvested || a.behavior === 'downed') continue;
          const center = simPos.set(a.group.position.x, a.group.position.y + 0.68, a.group.position.z);
          const toAnimal = stepDir.subVectors(center, origin);
          const dist = toAnimal.length();
          if (dist > weapon.maxRange + 0.9) continue;
          const dot = dist > 0.001 ? toAnimal.divideScalar(dist).dot(dir) : 1;
          if (dot >= 0.42 && dist < bestDist) {
            bestDist = dist;
            matchedAnimal = a;
            matchedZone = dot >= 0.88 ? 'vital' : 'body';
            hitPoint.copy(center);
          }
        }
      }

      if (!matchedAnimal) return null;

      const distMeters = Math.max(1, Math.round(origin.distanceTo(hitPoint)));
      const zoneMult = matchedZone === 'vital' || matchedZone === 'head' ? 1.15 : 1.0;
      const dmg = Math.max(1, Math.round(weapon.damage * zoneMult));
      const res = wildlife.applyHit(matchedAnimal.id, matchedZone, dmg, origin);

      const awayX = matchedAnimal.group.position.x - origin.x;
      const awayZ = matchedAnimal.group.position.z - origin.z;
      wildlife.staggerAnimal(
        matchedAnimal.id,
        awayX,
        awayZ,
        weapon.category === 'saber' ? 1.15 : weapon.category === 'dagger' ? 0.85 : 0.6
      );

      spawnBurst(hitPoint, true);

      const integrityBonus = matchedZone === 'vital' ? 95 : matchedZone === 'head' ? 90 : 72;
      const score = integrityBonus * 4 + Math.round(windSpeedMs * 4);

      return {
        id: `melee_${Date.now()}`,
        timestamp: Date.now(),
        species: matchedAnimal.species,
        sex: matchedAnimal.sex,
        speciesName: matchedAnimal.speciesName,
        hitZone: matchedZone,
        distanceMeters: distMeters,
        windSpeedMs: Number(windSpeedMs.toFixed(1)),
        score,
        harvested: res.killed,
        weightKg: matchedAnimal.weightKg,
        antlerPoints: matchedAnimal.antlerPoints,
      };
    },
    update: (dt) => {
      if (flashTimer > 0) {
        flashTimer -= dt;
        if (flashTimer <= 0) flashLight.intensity = 0;
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.vel.y -= 9.8 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.scale.setScalar(Math.max(0.05, p.life));
        if (p.life <= 0) {
          tracerGroup.remove(p.mesh);
          particles.splice(i, 1);
        }
      }
    },
    dispose: () => {
      scene.remove(tracerGroup, flashLight);
      sparkGeo.dispose();
      dustMat.dispose();
      hitMat.dispose();
    },
  };
}
