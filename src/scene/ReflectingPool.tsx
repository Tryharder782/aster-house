import { useEffect, useMemo } from 'react';
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { reflectingPool } from '../data/courtyard';
import { Batch, Solid, type Part } from './geometry';
import type { Materials } from './materials';

const { x, z, width, depth } = reflectingPool;
const edge = 0.18;
const sides: Part[] = [
  ...[-1, 1].map(
    (side): Part => ({
      position: [0, 0.35, (side * (depth - edge)) / 2],
      size: [width, 0.24, edge],
    }),
  ),
  ...[-1, 1].map(
    (side): Part => ({
      position: [(side * (width - edge)) / 2, 0.35, 0],
      size: [edge, 0.24, depth - edge * 2],
    }),
  ),
];

function ripples() {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  for (let row = 0; row < size; row++)
    for (let column = 0; column < size; column++) {
      const x = (column / size) * Math.PI * 2;
      const y = (row / size) * Math.PI * 2;
      const a = Math.cos(x + 2 * y);
      const b = Math.cos(3 * x - y + 1.9);
      const c = Math.cos(2 * x + 3 * y + 0.4);
      const nx = 0.17 * a + 0.11 * b + 0.07 * c;
      const ny = 0.24 * a - 0.06 * b + 0.12 * c;
      const length = Math.hypot(nx, ny, 1);
      bytes.set(
        [128 + (127 * nx) / length, 128 + (127 * ny) / length, 128 + 127 / length, 255],
        (row * size + column) * 4,
      );
    }
  const map = new DataTexture(bytes, size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(4, 1);
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export function ReflectingPool({ materials }: { materials: Materials }) {
  const normals = useMemo(ripples, []);
  useEffect(() => () => normals.dispose(), [normals]);
  return (
    <group position={[x, 0, z]}>
      <Solid position={[0, 0.19, 0]} size={[width, 0.2, depth]} material={materials.graphite} />
      <Batch parts={sides} material={materials.castStone} />
      <mesh position={[0, 0.374, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width - edge * 1.68, depth - edge * 1.68]} />
        <meshPhysicalMaterial
          color="#205354"
          metalness={0.29}
          roughness={0.155}
          clearcoat={0.8}
          clearcoatRoughness={0.13}
          envMapIntensity={1.4}
          normalMap={normals}
          normalScale={[0.34, 0.34]}
        />
      </mesh>
    </group>
  );
}
