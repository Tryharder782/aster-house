import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { Batch, Solid, type Part, type V3 } from './geometry';
import type { Materials } from './materials';
import { PlantingBeds } from './PlantingBeds';
import { ImportedTrees, type TreePlacement } from './ImportedModels';
import {
  gardenCourt,
  groveLights,
  pergola,
  plantingBeds,
  plantingIslands,
} from '../data/courtyard';
import { CourtyardFurniture, CourtyardWalks } from './CourtyardPlan';
import { entrancePlanters } from './EntranceFrontage';
import { LandscapeGround } from './SkyBackdrop';
import { ReflectingPool } from './ReflectingPool';
import { FlowerBeds } from './FlowerBeds';
import { LawnIslands } from './LawnIslands';

import { perimeterTrees } from '../data/site';
import { shapePlants, twigMaterial, type Plant } from './treeCanopy';
const trees: Plant[] = [
  { p: [-45, 0, -16], h: 8.4, r: 3.2, red: true, lush: true },
  { p: [-19, 0, -11], h: 8, r: 3.1, lush: true },
  { p: [-20, 0, 16.8], h: 8.2, r: 3.1, lush: true },
  { p: [-15.9, 0, 22], h: 7.9, r: 2.7, lush: true },
  { p: [11.6, 0, 44], h: 7.5, r: 2.9, lush: true },
  { p: [-30, 0, 20], h: 6.3, r: 2.4, imported: true },
  { p: [-33.3, 0, 10.2], h: 7.2, r: 2.7, imported: true },
  { p: [-24, 0, -6.5], h: 6.8, r: 2.8 },
  { p: [gardenCourt.x, 0.44, gardenCourt.z], h: 7, r: 2.65, imported: true },
  { p: [-9.5, 0, 36.35], h: 6.4, r: 2.25, red: true },
  { p: [9, 0, 28.35], h: 6.7, r: 2.6 },
  { p: [17, 0, 20], h: 6.2, r: 2.1, imported: true },
  { p: [18, 0, 6], h: 7, r: 2.2 },
  { p: [18, 0, -9], h: 6.6, r: 2.5 },
  { p: [-77, 0, -38], h: 6.6, r: 2.3 },
  { p: [-77, 0, -6], h: 7.1, r: 2.6 },
  { p: [-77, 0, 24], h: 6.8, r: 2.4 },
  { p: [-46, 0, -42], h: 7.2, r: 2.5 },
  { p: [-25, 0, -42], h: 6.7, r: 2.4 },
  { p: [-69, 0, 41], h: 6.4, r: 2.3 },
  { p: [-43, 0, 39], h: 6.8, r: 2.4, red: true },
  { p: [-14, 0, 42.5], h: 6.5, r: 2.3 },
  { p: [-20, 0, -21], h: 7.1, r: 2.5, red: true },
  { p: [-5, 0, -21], h: 6.5, r: 2.5 },
  { p: [-8, 47, -8], h: 2.6, r: 1 },
  { p: [-8, 47, 9], h: 2.4, r: 1 },
  { p: [-10.5, 0.055, 41.15], h: 3.8, r: 1.7, red: true, lush: true },
  { p: [5.0, 0.055, 41.55], h: 4.05, r: 1.8, lush: true },
  { p: [-5.7, 0.055, 51.15], h: 5.25, r: 2.6, lush: true },
  { p: [3.1, 0.055, 51.75], h: 4.85, r: 2.15, red: true, lush: true },
  { p: [-22.25, 0.055, 46.45], h: 4.6, r: 2.05, lush: true },
  { p: [-35, 0.055, 47.1], h: 5.75, r: 2.65, lush: true },
  { p: [-70.7, 0.055, 47.9], h: 4.7, r: 2.2, red: true, lush: true },
  { p: [-29.8, 0.055, -30.3], h: 5.7, r: 2.65, lush: true },
  { p: [-4, 0.055, -32.7], h: 6.3, r: 2.8, lush: true },
];
const importedTrees: TreePlacement[] = trees
  .filter((t) => t.imported)
  .map((t, i) => ({ p: t.p, h: t.h, angle: i * 2.399 }));
export const treeContacts = [...trees, ...perimeterTrees]
  .filter((t) => t.p[1] < 0.1)
  .map(({ p: [x, , z], r }) => [x, z, r * 1.92, r * 1.86] as [number, number, number, number]);
// Low planting forms use individual leaves as well; the downloaded shrub adds botanical variation.
const understory: Plant[] = [
  ...Array.from({ length: 23 }, (_, i) => ({
    p: [-10.3 + i * 0.53, 47.51, 11.68] as V3,
    r: 0.47,
    h: 0.86 + 0.3 * Math.sin(i * 1.2),
    lush: true,
  })),
  ...Array.from({ length: 35 }, (_, i) => ({
    p: [8.9, 47.6, -10.15 + i * 0.59] as V3,
    r: 0.48,
    h: 1.07 + 0.27 * Math.cos(i * 0.72),
    lush: true,
  })),
  ...entrancePlanters.flatMap(([x, y, z]) =>
    Array.from({ length: 9 }, (_, i) => ({
      p: [x - 0.93 + i * 0.23, y, z + 0.19 * Math.cos(i * 2.4)] as V3,
      r: 0.25,
      h: 0.31 + 0.13 * Math.sin(i * 1.8),
      lush: true,
    })),
  ),
  ...Array.from({ length: 21 }, (_, i) => ({
    p: [-45.4 + Math.cos(i * 2.4), 0.035, -7 + i * 0.48] as V3,
    r: 0.76,
    h: 0.9 + 0.45 * Math.cos(i * 1.6),
    lush: true,
  })),
  ...Array.from({ length: 19 }, (_, i) => ({
    p: [-21.4 + Math.cos(i * 2.4), 0.035, 5 + i * 0.78] as V3,
    r: 0.86,
    h: 1 + 0.39 * Math.sin(i * 0.8),
    lush: true,
  })),
  ...Array.from({ length: 17 }, (_, i) => ({
    p: [-41 + i * 0.6, 0.035, -14.6] as V3,
    r: 0.75,
    h: 1.15 + 0.31 * Math.cos(i * 0.8),
    lush: true,
  })),
  ...plantingBeds.flatMap((bed, index) =>
    Array.from({ length: Math.ceil(bed.width / 1.7) }, (_, i) => ({
      p: [bed.x - bed.width / 2 + 0.45 + i * 1.65, 0.16, bed.z + (i % 2 ? 0.15 : -0.15)] as V3,
      h: 0.48 + ((i + index) % 4) * 0.11,
      r: 0.34 + (i % 3) * 0.06,
    })),
  ),
];
function Foliage({ lowQuality }: { lowQuality: boolean }) {
  const leaves = useRef<InstancedMesh>(null),
    branches = useRef<InstancedMesh>(null);
  const data = useMemo(
    () =>
      shapePlants(
        [...trees.filter((t) => !t.imported), ...perimeterTrees, ...understory],
        lowQuality,
      ),
    [lowQuality],
  );
  const material = useMemo(twigMaterial, []);
  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material],
  );
  useLayoutEffect(() => {
    if (!leaves.current || !branches.current) return;
    data.leaves.forEach((v, i) => {
      leaves.current!.setMatrixAt(i, v.matrix);
      leaves.current!.setColorAt(i, v.color);
    });
    data.branches.forEach((v, i) => branches.current!.setMatrixAt(i, v));
    leaves.current.instanceMatrix.needsUpdate = true;
    leaves.current.instanceColor!.needsUpdate = true;
    branches.current.instanceMatrix.needsUpdate = true;
    leaves.current.computeBoundingSphere();
    branches.current.computeBoundingSphere();
  }, [data]);
  return (
    <>
      <instancedMesh ref={branches} args={[undefined, undefined, data.branches.length]} castShadow>
        <cylinderGeometry args={[0.69, 1, 1, 7]} />
        <meshStandardMaterial color="#635345" roughness={0.94} />
      </instancedMesh>
      <instancedMesh
        ref={leaves}
        args={[undefined, material, data.leaves.length]}
        castShadow={!lowQuality}
        receiveShadow
      >
        <planeGeometry />
      </instancedMesh>
    </>
  );
}
type ShrubPlacement = { position: V3; scale?: number };

function Shrubs() {
  const { nodes } = useGLTF('/assets/architecture/shrub-full/shrub.gltf');
  const locations = useMemo(() => {
    const result: ShrubPlacement[] = [];
    for (const bed of plantingBeds)
      for (let dx = -bed.width / 2 + 0.65; dx < bed.width / 2 - 0.4; dx += 1.5)
        result.push({ position: [bed.x + dx, 0.16, bed.z] });
    for (let i = 0; i < 12; i++) {
      result.push({ position: [15.1, 0.035, -12 + i * 2.3] });
    }
    for (let i = 0; i < 6; i++) {
      result.push({ position: [-9 + i * 1.2, 47.55, -10] });
    }
    for (const [x, y, z] of entrancePlanters)
      for (const offset of [-0.64, 0, 0.64])
        result.push({ position: [x + offset, y, z], scale: offset === 0 ? 0.62 : 0.51 });
    for (const { x, z, radiusX, radiusZ, hedge } of plantingIslands) {
      if (hedge) {
        for (let offset = -radiusX + 1.4; offset < radiusX - 1; offset += 1.32) {
          result.push({
            position: [x + offset, 0.055, z + 0.22 * Math.sin(offset * 0.59)],
            scale: 0.98 + 0.22 * Math.cos(offset * 1.52),
          });
        }
        continue;
      }
      for (const [u, v, scale] of [
        [-0.66, -0.12, 0.84],
        [-0.47, 0.26, 1.08],
        [0.11, -0.26, 0.96],
        [0.52, 0.26, 1.17],
        [0.68, 0.05, 0.78],
      ])
        result.push({ position: [x + radiusX * u, 0.055, z + radiusZ * v], scale });
    }
    return result;
  }, []);
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <ShrubBatch
          key={i}
          mesh={nodes[`shrub_02_${'abcd'[i]}`] as Mesh}
          locations={locations.filter((_, j) => j % 4 === i)}
        />
      ))}
    </>
  );
}
function ShrubBatch({ mesh, locations }: { mesh: Mesh; locations: ShrubPlacement[] }) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => {
    const g = mesh.geometry.clone();
    g.applyQuaternion(mesh.quaternion);
    g.computeBoundingBox();
    const box = g.boundingBox!;
    g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    return g;
  }, [mesh]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    if (!ref.current) return;
    locations.forEach(({ position, scale: overrideScale }, i) => {
      const scale = overrideScale ?? 0.7 + (i % 4) * 0.09;
      ref.current!.setMatrixAt(
        i,
        new Matrix4().compose(
          new Vector3(...position),
          new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), i * 2.4),
          new Vector3(scale, scale, scale),
        ),
      );
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [locations]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, mesh.material, locations.length]}
      castShadow
      receiveShadow
      dispose={null}
    />
  );
}
export function PavedSurface({
  position,
  size,
  material,
}: {
  position: V3;
  size: [number, number];
  material: Materials['paving'];
}) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(...size);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size[0], uv.getY(i) * size[1]);
    return g;
  }, [size[0], size[1]]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      material={material}
      geometry={geometry}
      receiveShadow
    />
  );
}
export function Courtyard({
  materials: m,
  lowQuality,
  timeOfDay = 'day',
}: {
  materials: Materials;
  lowQuality: boolean;
  timeOfDay?: import('./lighting').TimeOfDay;
}) {
  const parts = useMemo(() => {
    const stone: Part[] = [],
      metal: Part[] = [],
      wood: Part[] = [];
    const add = (list: Part[], p: V3, s: V3) => list.push({ position: p, size: s });
    // An open aisle between two sheltered seats leads into the garden pavilion.
    for (const dx of [-4.7, 4.7])
      for (const dz of [-3.8, 3.8])
        add(metal, [pergola.x + dx, 1.7, pergola.z + dz], [0.14, 3.4, 0.14]);
    for (let i = 0; i < 18; i++)
      add(wood, [pergola.x - 4.7 + i * 0.55, 3.45, pergola.z], [0.12, 0.2, 8]);
    for (const dz of [-3.8, 3.8]) {
      add(metal, [pergola.x, 3.35, pergola.z + dz], [9.8, 0.16, 0.16]);
      const z = pergola.z + dz * 0.68;
      for (let i = 0; i < 6; i++)
        add(wood, [pergola.x, 0.59, z + (i - 2.5) * 0.123], [5.6, 0.12, 0.11]);
      for (const dx of [-2, 2])
        add(metal, [pergola.x + dx, 0.84, z + dz * 0.091], [0.089, 0.65, 0.066]);
      for (let i = 0; i < 3; i++)
        add(wood, [pergola.x, 0.787 + i * 0.132, z + dz * 0.099], [5.6, 0.116, 0.082]);
      for (const dx of [-2, 2]) add(metal, [pergola.x + dx, 0.32, z], [0.15, 0.48, 0.58]);
    }
    // Bollard lighting and an entrance step with tactile strips.
    for (const x of [-16, 15.6])
      for (const z of [-10, 4, 18, 28]) {
        add(metal, [x, 0.55, z], [0.14, 1.1, 0.14]);
        add(stone, [x, 1.02, z], [0.16, 0.09, 0.16]);
      }
    for (const { x, z } of groveLights) add(metal, [x, 0.468, z], [0.13, 0.84, 0.13]);
    for (let i = 0; i < 4; i++) add(stone, [0, 0.06 + i * 0.045, 18.3 - i * 0.45], [9, 0.1, 0.45]);
    return { stone, metal, wood };
  }, []);
  return (
    <group>
      <LandscapeGround timeOfDay={timeOfDay} />
      <CourtyardWalks materials={m} />
      <CourtyardFurniture materials={m} />
      <ReflectingPool materials={m} />
      <FlowerBeds materials={m} lowQuality={lowQuality} />
      <LawnIslands lowQuality={lowQuality} />
      {(Object.keys(parts) as (keyof typeof parts)[]).map((key) => (
        <Batch key={key} parts={parts[key]} material={key === 'stone' ? m.castStone : m[key]} />
      ))}
      <Foliage lowQuality={lowQuality} />
      <ImportedTrees placements={importedTrees} lowQuality={lowQuality} />
      <Shrubs />
      <PlantingBeds materials={m} lowQuality={lowQuality} />
    </group>
  );
}
