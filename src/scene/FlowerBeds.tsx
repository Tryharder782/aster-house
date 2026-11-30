import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, CylinderGeometry, InstancedMesh, Object3D, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flowerBeds } from '../data/courtyard';
import { Batch, type Part } from './geometry';
import type { Materials } from './materials';

const beds: Part[] = flowerBeds.map(({ x, z, width, depth }) => ({
  position: [x, 0.086, z],
  size: [width, 0.12, depth],
}));
const edging: Part[] = flowerBeds.flatMap(({ x, z, width, depth }) =>
  [-1, 1].flatMap((side): Part[] => [
    { position: [x, 0.095, z + (side * (depth + 0.09)) / 2], size: [width + 0.18, 0.15, 0.09] },
    { position: [x + (side * (width + 0.09)) / 2, 0.095, z], size: [0.09, 0.15, depth] },
  ]),
);
const palette = ['#7f6eb8', '#a989cf', '#dcac67', '#f4e0ba'].map((hex) => new Color(hex));

function flowerGeometry() {
  const stem = new CylinderGeometry(0.008, 0.014, 0.39, 5).translate(0, 0.195, 0);
  const leaf = new SphereGeometry(1, 5, 3).scale(0.094, 0.012, 0.034).rotateZ(0.4);
  const leaves = [
    leaf.clone().translate(0.075, 0.12, 0.01),
    leaf.rotateY(Math.PI * 0.85).translate(-0.068, 0.235, 0.032),
  ];
  const foliage = mergeGeometries([stem, ...leaves]);
  stem.dispose();
  leaves.forEach((part) => part.dispose());

  const petals = Array.from({ length: 5 }, (_, index) =>
    new SphereGeometry(1, 6, 4)
      .scale(0.055, 0.018, 0.033)
      .translate(0.054, 0.395, 0)
      .rotateY((index * 2 * Math.PI) / 5),
  );
  const blossom = mergeGeometries(petals);
  petals.forEach((part) => part.dispose());
  const centre = new SphereGeometry(1, 6, 4).scale(0.032, 0.022, 0.032).translate(0, 0.409, 0);
  return { foliage, blossom, centre };
}

export function FlowerBeds({
  materials: m,
  lowQuality,
}: {
  materials: Materials;
  lowQuality: boolean;
}) {
  const foliage = useRef<InstancedMesh>(null);
  const blossoms = useRef<InstancedMesh>(null);
  const centres = useRef<InstancedMesh>(null);
  const geometry = useMemo(flowerGeometry, []);
  useEffect(() => () => Object.values(geometry).forEach((part) => part.dispose()), [geometry]);
  const flowers = useMemo(() => {
    let seed = 193;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    return flowerBeds.flatMap(({ x, z, width, depth }, bed) =>
      Array.from({ length: Math.round(width * (lowQuality ? 8 : 16)) }, (_, index) => {
        const band = Math.sin(index * 0.23 + bed * 1.8) * 0.15;
        return {
          x: x + (random() - 0.5) * (width - 0.27),
          z: z + band + (random() - 0.5) * (depth - 0.61),
          turn: random() * 2 * Math.PI,
          scale: 0.65 + random() * 0.7,
          color: palette[(bed + Math.floor(random() * 4)) % palette.length],
        };
      }),
    );
  }, [lowQuality]);
  useLayoutEffect(() => {
    if (!foliage.current || !blossoms.current || !centres.current) return;
    const meshes = [foliage.current, blossoms.current, centres.current];
    const shape = new Object3D();
    flowers.forEach(({ x, z, turn, scale, color }, index) => {
      shape.position.set(x, 0.143, z);
      shape.rotation.y = turn;
      shape.scale.setScalar(scale);
      shape.updateMatrix();
      meshes.forEach((mesh) => mesh.setMatrixAt(index, shape.matrix));
      blossoms.current!.setColorAt(index, color);
    });
    meshes.forEach((mesh) => {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
    if (blossoms.current.instanceColor) blossoms.current.instanceColor.needsUpdate = true;
  }, [flowers]);
  return (
    <>
      <Batch parts={beds} material={m.earth} shadow={false} />
      <Batch parts={edging} material={m.castStone} />
      <instancedMesh
        ref={foliage}
        args={[geometry.foliage, undefined, flowers.length]}
        receiveShadow
      >
        <meshStandardMaterial color="#517942" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={blossoms}
        args={[geometry.blossom, undefined, flowers.length]}
        receiveShadow
      >
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh
        ref={centres}
        args={[geometry.centre, undefined, flowers.length]}
        receiveShadow
      >
        <meshStandardMaterial color="#dba342" roughness={0.94} />
      </instancedMesh>
    </>
  );
}
