import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import { site } from '../data/site';
import { isLawn } from '../data/lawn';

const shades = ['#64873b', '#749543', '#729141', '#486a2d', '#91a657'].map((hex) => new Color(hex));

const shadeBlades: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  // Narrow blades catch sky and sunlight from both sides. Keep the ground shadows.
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
    vec3 lawnUp = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0);
    normal = normalize(mix(lawnUp, normal * faceDirection, 0.21));`,
    )
    .replace(
      '#include <opaque_fragment>',
      `
    outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
    #include <opaque_fragment>`,
    );
};

function tuftGeometry() {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let blade = 0; blade < 5; blade++) {
    const angle = blade * 2.399;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const height = 0.063 + 0.016 * (blade % 3);
    const width = 0.006 + 0.0012 * blade;
    const offset = positions.length / 3;
    positions.push(
      x * 0.013 + z * width,
      0,
      z * 0.013 - x * width,
      x * 0.013 - z * width,
      0,
      z * 0.013 + x * width,
      x * 0.048 + z * width * 0.6,
      height * 0.58,
      z * 0.048 - x * width * 0.6,
      x * 0.048 - z * width * 0.6,
      height * 0.58,
      z * 0.048 + x * width * 0.6,
      x * 0.102,
      height,
      z * 0.102,
    );
    for (const shade of [0.33, 0.33, 0.67, 0.67, 0.91]) {
      normals.push(x * 0.5, 0.866, z * 0.5);
      colors.push(shade, shade, shade);
    }
    indices.push(
      offset,
      offset + 1,
      offset + 2,
      offset + 1,
      offset + 3,
      offset + 2,
      offset + 2,
      offset + 3,
      offset + 4,
    );
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}

const tileSize = 22;
const tiles: { x: number; z: number }[] = [];
for (let x = site.bounds.minX; x < site.bounds.maxX; x += tileSize)
  for (let z = site.bounds.minZ; z < site.bounds.maxZ; z += tileSize) tiles.push({ x, z });

function GrassTile({
  x,
  z,
  lowQuality,
  geometry,
  material,
}: {
  x: number;
  z: number;
  lowQuality: boolean;
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
}) {
  const ref = useRef<InstancedMesh>(null);
  const tufts = useMemo(() => {
    const result: { x: number; z: number; angle: number; height: number; shade: number }[] = [];
    const cell = lowQuality ? 0.46 : 0.243;
    let seed = 4847 + (x - site.bounds.minX) * 367 + (z - site.bounds.minZ) * 853;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let dx = 0; dx < tileSize; dx += cell)
      for (let dz = 0; dz < tileSize; dz += cell) {
        const px = dx + random() * Math.min(cell, tileSize - dx);
        const pz = dz + random() * Math.min(cell, tileSize - dz);
        if (!isLawn(x + px, z + pz)) continue;
        result.push({
          x: px,
          z: pz,
          angle: random() * 2 * Math.PI,
          height:
            0.64 + random() * 0.36 + 0.19 * Math.sin((x + px) * 2.95) * Math.cos((z + pz) * 1.87),
          shade: Math.floor(random() * shades.length),
        });
      }
    return result;
  }, [x, z, lowQuality]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const transform = new Object3D();
    tufts.forEach((tuft, index) => {
      transform.position.set(tuft.x, 0.033, tuft.z);
      transform.rotation.y = tuft.angle;
      transform.scale.set(1, tuft.height, 1);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
      mesh.setColorAt(index, shades[tuft.shade]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [tufts]);
  if (!tufts.length) return null;
  return (
    <instancedMesh
      ref={ref}
      position={[x, 0, z]}
      args={[geometry, material, tufts.length]}
      receiveShadow
    />
  );
}

export function LawnBlades({ lowQuality }: { lowQuality: boolean }) {
  const geometry = useMemo(tuftGeometry, []);
  const material = useMemo(() => {
    const surface = new MeshStandardMaterial({
      vertexColors: true,
      side: DoubleSide,
      roughness: 1,
      envMapIntensity: 0.52,
    });
    surface.onBeforeCompile = shadeBlades;
    return surface;
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <>
      {tiles.map(({ x, z }) => (
        <GrassTile
          key={`${x},${z}`}
          x={x}
          z={z}
          geometry={geometry}
          material={material}
          lowQuality={lowQuality}
        />
      ))}
    </>
  );
}
