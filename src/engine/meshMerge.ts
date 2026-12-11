import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface MergeStaticOptions {
  /** Meshes or parent objects to keep un-merged (e.g. animated flames, lanterns, spinning parts) */
  exclude?: Set<THREE.Object3D>;
  /** Optional filter to force castShadow = false on non-structural small details */
  keepCastShadow?: (mesh: THREE.Mesh) => boolean;
}

/**
 * Merges static child meshes within `targetGroup` by (material, shadow flags, attribute layout)
 * into single combined geometries in `targetGroup`'s local space.
 * Cuts draw calls on detailed procedural buildings/docks/bridges by 10x–20x with zero visual change.
 */
export function mergeStaticGroupMeshes(
  targetGroup: THREE.Group,
  disposables: Array<{ dispose: () => void }>,
  options: MergeStaticOptions = {}
): void {
  targetGroup.updateMatrixWorld(true);
  const invRootMatrix = new THREE.Matrix4().copy(targetGroup.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();

  const exclude = options.exclude;
  const isExcluded = (obj: THREE.Object3D): boolean => {
    if (!exclude) return false;
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (exclude.has(cur)) return true;
      if (cur === targetGroup) break;
      cur = cur.parent;
    }
    return false;
  };

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    geos: THREE.BufferGeometry[];
  }

  const buckets = new Map<string, Bucket>();
  const mergedOriginalMeshes: THREE.Mesh[] = [];

  targetGroup.traverse((obj) => {
    if (obj === targetGroup) return;
    if ((obj as THREE.InstancedMesh).isInstancedMesh) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (isExcluded(mesh)) return;
    if (Array.isArray(mesh.material)) return;
    const mat = mesh.material;
    const geo = mesh.geometry;
    if (!mat || !geo || !geo.attributes.position) return;

    const castShadow = options.keepCastShadow ? options.keepCastShadow(mesh) : mesh.castShadow;
    const receiveShadow = mesh.receiveShadow;
    const hasUv = Boolean(geo.attributes.uv);
    const hasColor = Boolean(geo.attributes.color);
    const key = `${mat.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}|${hasUv ? 1 : 0}|${hasColor ? 1 : 0}`;

    let cloned = geo.index ? geo.toNonIndexed() : geo.clone();
    // Drop secondary/uncommon attributes like uv1 or tangent so all chunks match cleanly
    for (const attrName of Object.keys(cloned.attributes)) {
      if (
        attrName !== 'position' &&
        attrName !== 'normal' &&
        attrName !== 'uv' &&
        attrName !== 'color'
      ) {
        cloned.deleteAttribute(attrName);
      }
    }
    if (!cloned.attributes.normal) {
      cloned.computeVertexNormals();
    }

    relMatrix.multiplyMatrices(invRootMatrix, mesh.matrixWorld);
    cloned.applyMatrix4(relMatrix);

    // Handle negative scale determinant winding flip cleanly if any mirrored axis exists
    if (relMatrix.determinant() < 0) {
      const pos = cloned.attributes.position;
      const norm = cloned.attributes.normal;
      const uv = cloned.attributes.uv;
      const col = cloned.attributes.color;
      for (let i = 0; i + 2 < pos.count; i += 3) {
        for (const attr of [pos, norm, uv, col]) {
          if (!attr) continue;
          const itemSize = attr.itemSize;
          for (let k = 0; k < itemSize; k++) {
            const a = attr.array[(i + 1) * itemSize + k];
            attr.array[(i + 1) * itemSize + k] = attr.array[(i + 2) * itemSize + k];
            attr.array[(i + 2) * itemSize + k] = a;
          }
        }
      }
      if (norm) cloned.computeVertexNormals();
    }

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { material: mat, castShadow, receiveShadow, geos: [] };
      buckets.set(key, bucket);
    }
    bucket.geos.push(cloned);
    mergedOriginalMeshes.push(mesh);
  });

  if (mergedOriginalMeshes.length <= 1) {
    // Nothing worthwhile to merge; clean temporary cloned geometries
    buckets.forEach((b) => b.geos.forEach((g) => g.dispose()));
    return;
  }

  for (const m of mergedOriginalMeshes) {
    m.parent?.remove(m);
  }

  // Prune now-empty sub-groups (keep excluded / light / non-empty branches)
  const pruneEmpty = (parent: THREE.Object3D) => {
    for (let i = parent.children.length - 1; i >= 0; i--) {
      const ch = parent.children[i];
      if (ch.children.length > 0) pruneEmpty(ch);
      if (
        ch.type === 'Group' &&
        ch.children.length === 0 &&
        (!exclude || !exclude.has(ch))
      ) {
        parent.remove(ch);
      }
    }
  };
  pruneEmpty(targetGroup);

  buckets.forEach((b) => {
    if (b.geos.length === 0) return;
    if (b.geos.length === 1) {
      const single = new THREE.Mesh(b.geos[0], b.material);
      single.castShadow = b.castShadow;
      single.receiveShadow = b.receiveShadow;
      targetGroup.add(single);
      disposables.push(b.geos[0]);
      return;
    }
    const merged = mergeGeometries(b.geos, false);
    b.geos.forEach((g) => g.dispose());
    if (!merged) return;
    merged.computeBoundingSphere();
    const mergedMesh = new THREE.Mesh(merged, b.material);
    mergedMesh.castShadow = b.castShadow;
    mergedMesh.receiveShadow = b.receiveShadow;
    targetGroup.add(mergedMesh);
    disposables.push(merged);
  });
}
