import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import {
  Box3,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Object3D,
} from 'three';
import type { V3 } from './geometry';

type ModelPart = { geometry: Mesh['geometry']; material: MeshStandardMaterial };
function modelParts(root: Object3D, tree: boolean) {
  root.updateWorldMatrix(true, true);
  const bounds = new Box3().setFromObject(root),
    center = bounds.getCenter(new Vector3());
  const height = bounds.max.y - bounds.min.y;
  const parts: ModelPart[] = [];
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    if (Array.isArray(node.material)) throw Error('Prepared model primitive must use one material');
    const geometry = node.geometry.clone();
    geometry.applyMatrix4(node.matrixWorld);
    geometry.translate(tree ? 0 : -center.x, -bounds.min.y, tree ? 0 : -center.z);
    geometry.scale(1 / height, 1 / height, 1 / height);
    const material = node.material.clone() as MeshStandardMaterial;
    material.roughness = Math.max(material.roughness, 0.65);
    if (tree && material.name.includes('leaves')) material.normalScale?.set(0.4, 0.4);
    parts.push({ geometry, material });
  });
  return parts;
}
function useParts(root: Object3D, tree: boolean) {
  const parts = useMemo(() => modelParts(root, tree), [root, tree]);
  // Geometry/material clones belong here; downloaded maps belong to useGLTF's shared cache.
  useEffect(
    () => () =>
      parts.forEach((p) => {
        p.geometry.dispose();
        p.material.dispose();
      }),
    [parts],
  );
  return parts;
}
export type TreePlacement = { p: V3; h: number; angle: number };
export function ImportedTrees({
  placements,
  lowQuality,
}: {
  placements: TreePlacement[];
  lowQuality: boolean;
}) {
  const gltf = useGLTF('/assets/environment/tree.glb', false);
  const root = gltf.nodes[lowQuality ? 'light' : 'standard'];
  const parts = useParts(root, true);
  return (
    <group name="Licensed Poly Haven trees">
      {parts.map((part, i) => (
        <TreeBatch
          key={`${lowQuality}-${i}`}
          part={part}
          placements={placements}
          lowQuality={lowQuality}
        />
      ))}
    </group>
  );
}
function TreeBatch({
  part,
  placements,
  lowQuality,
}: {
  part: ModelPart;
  placements: TreePlacement[];
  lowQuality: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    placements.forEach((p, i) =>
      ref.current!.setMatrixAt(
        i,
        new Matrix4().compose(
          new Vector3(...p.p),
          new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), p.angle),
          new Vector3(p.h, p.h, p.h),
        ),
      ),
    );
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [placements]);
  return (
    <instancedMesh
      ref={ref}
      args={[part.geometry, part.material, placements.length]}
      castShadow={!lowQuality}
      receiveShadow
      dispose={null}
    />
  );
}

export type ResidentModel = 'daniel' | 'sage' | 'leo';
const heights = { daniel: 1.79, sage: 1.76, leo: 1.18 };
export function ImportedResident({
  model,
  position,
  angle,
}: {
  model: ResidentModel;
  position: V3;
  angle: number;
}) {
  const gltf = useGLTF(`/assets/environment/${model}.glb`, false);
  const parts = useParts(gltf.scene, false);
  return (
    <group
      name={`Licensed resident ${model}`}
      position={position}
      rotation={[0, angle, 0]}
      scale={heights[model]}
    >
      {parts.map((part, i) => (
        <mesh
          key={i}
          geometry={part.geometry}
          material={part.material}
          castShadow
          receiveShadow
          dispose={null}
        />
      ))}
    </group>
  );
}
