import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Object3D,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flowerBeds, islandRadius, plantingIslands, type PlantingIsland } from '../data/courtyard';

const hues = ['#76964a', '#a79961', '#55834a', '#78628c', '#b1b784'].map((hex) => new Color(hex));

function soilGeometry(island: PlantingIsland) {
  const segments = 48;
  const soil = new Color('#4e4333');
  const edge = new Color('#766950');
  const positions = [island.x, 0.062, island.z];
  const colors = [soil.r, soil.g, soil.b];
  const indices: number[] = [];
  for (const ring of [0.94, 1]) {
    const color = ring === 1 ? edge : soil;
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * 2 * Math.PI;
      const radius = islandRadius(island, angle) * ring;
      positions.push(
        island.x + Math.cos(angle) * island.radiusX * radius,
        ring === 1 ? 0.038 : 0.057,
        island.z + Math.sin(angle) * island.radiusZ * radius,
      );
      const shade = 1 + 0.17 * Math.sin(i * 0.47 + island.x);
      colors.push(color.r * shade, color.g * shade, color.b * shade);
    }
  }
  for (let i = 0; i < segments; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % segments);
    indices.push(0, b, a, a, b, a + segments, b, b + segments, a + segments);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function perennialGeometry() {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let leaf = 0; leaf < 9; leaf++) {
    const angle = leaf * 2.39996;
    const outwardX = Math.cos(angle);
    const outwardZ = Math.sin(angle);
    const reach = 0.26 + (leaf % 4) * 0.07;
    const height = 0.29 + (leaf % 5) * 0.092;
    const first = positions.length / 3;
    for (let row = 0; row <= 4; row++) {
      const t = row / 4;
      const offset = reach * t * t;
      const y = height * (t - 0.3 * t * t * t);
      const width = 0.006 + Math.sin(t * Math.PI) * 0.058;
      for (const side of [-1, 1]) {
        positions.push(
          outwardX * offset - outwardZ * width * side,
          y,
          outwardZ * offset + outwardX * width * side,
        );
        const shade = 0.54 + 0.46 * t + side * 0.06;
        colors.push(shade, shade, shade);
      }
      if (row < 4) {
        const corner = first + row * 2;
        indices.push(corner, corner + 1, corner + 2, corner + 1, corner + 3, corner + 2);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function LawnIslands({ lowQuality }: { lowQuality: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => {
    const beds = plantingIslands.map(soilGeometry);
    const soil = mergeGeometries(beds);
    beds.forEach((bed) => bed.dispose());
    return { soil, perennial: perennialGeometry() };
  }, []);
  useEffect(
    () => () => {
      geometry.soil.dispose();
      geometry.perennial.dispose();
    },
    [geometry],
  );

  const plants = useMemo(() => {
    const spacing = lowQuality ? 0.91 : 0.59;
    let seed = 1173;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const islands = plantingIslands.flatMap((island, bed) => {
      const centers: {
        x: number;
        z: number;
        y: number;
        scale: number;
        height: number;
        angle: number;
        tint: Color;
      }[] = [];
      for (let x = -island.radiusX; x < island.radiusX; x += spacing)
        for (let z = -island.radiusZ; z < island.radiusZ; z += spacing) {
          const px = x + random() * spacing;
          const pz = z + random() * spacing;
          const angle = Math.atan2(pz / island.radiusZ, px / island.radiusX);
          const r = Math.hypot(px / island.radiusX, pz / island.radiusZ);
          const rim = islandRadius(island, angle);
          if (r > rim - 0.15) continue;
          const bank = Math.sin(px * 0.6 + pz * 0.76 + bed * 2);
          const tint = hues[Math.floor((bank + 1) * 1.8 + bed) % hues.length];
          centers.push({
            x: island.x + px,
            z: island.z + pz,
            y: 0.055,
            scale: 0.8 + random() * 0.54,
            height: 0.59 + 0.84 * (1 - r / rim) + random() * 0.5,
            angle: random() * 2 * Math.PI,
            tint,
          });
        }
      return centers;
    });
    // Keep a dense low layer below the flower heads, with a reveal at the curb.
    const groundCover = flowerBeds.flatMap(({ x, z, width, depth }) =>
      Array.from({ length: Math.round(width * depth * (lowQuality ? 8 : 18)) }, () => ({
        x: x + (random() - 0.5) * (width - 0.3),
        z: z + (random() - 0.5) * (depth - 0.3),
        y: 0.142,
        scale: 0.38 + 0.24 * random(),
        height: 0.29 + 0.36 * random(),
        angle: random() * Math.PI * 2,
        tint: hues[random() < 0.57 ? 0 : 2],
      })),
    );
    return islands.concat(groundCover);
  }, [lowQuality]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const shape = new Object3D();
    plants.forEach(({ x, y, z, scale, height, angle, tint }, i) => {
      shape.position.set(x, y, z);
      shape.rotation.y = angle;
      shape.scale.set(scale, height, scale);
      shape.updateMatrix();
      mesh.setMatrixAt(i, shape.matrix);
      mesh.setColorAt(i, tint);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [plants]);
  return (
    <>
      <mesh geometry={geometry.soil} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <instancedMesh ref={ref} args={[geometry.perennial, undefined, plants.length]} receiveShadow>
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.93} />
      </instancedMesh>
    </>
  );
}
