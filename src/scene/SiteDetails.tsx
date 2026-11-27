import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial, type Material } from 'three';
import { Batch, Solid, type Part, type V3 } from './geometry';
import type { Materials } from './materials';

const carTrim = (() => {
  const metal: Part[] = [],
    dark: Part[] = [];
  for (const side of [-1, 1]) {
    // Door shut lines, lower sill and window belt.
    dark.push({ position: [side * 0.923, 0.71, 0.045], size: [0.012, 0.46, 0.015] });
    dark.push({ position: [side * 0.918, 0.71, -1.07], size: [0.012, 0.46, 0.015] });
    metal.push({ position: [side * 0.925, 0.98, 0.03], size: [0.025, 0.023, 2.08] });
    dark.push({ position: [side * 0.919, 0.47, 0], size: [0.035, 0.055, 2.42] });
    for (const z of [-1.34, 1.33]) {
      for (let i = 0; i < 5; i++)
        metal.push({
          position: [side * 1.003, 0.37, z],
          size: [0.024, 0.035, 0.37],
          rotation: [(i * Math.PI) / 5, 0, 0],
        });
    }
  }
  for (let i = 0; i < 7; i++)
    metal.push({ position: [-0.32 + i * 0.106, 0.59, 2.13], size: [0.025, 0.12, 0.02] });
  metal.push({ position: [0, 0.7, 2.12], size: [0.91, 0.023, 0.026] });
  dark.push({ position: [0, 0.58, 2.12], size: [0.85, 0.17, 0.025] });
  dark.push({ position: [0, 1.5, -0.3], size: [0.025, 0.14, 0.04], rotation: [-0.3, 0, 0] });
  return { metal, dark };
})();

function Surface({ points, material }: { points: V3[]; material: Material }) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  }, [points.map((p) => p.join(',')).join(';')]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={material} />;
}
export function Car({
  position,
  rotation = 0,
  color,
  materials: m,
}: {
  position: V3;
  rotation?: number;
  color: string;
  materials: Materials;
}) {
  const paint = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color,
        roughness: 0.25,
        metalness: 0.42,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        envMapIntensity: 1.1,
      }),
    [color],
  );
  const geometry = useMemo(() => {
    const rings = [
      [-2.16, 0.68, 0.77],
      [-1.83, 0.91, 0.88],
      [-1.13, 0.98, 0.91],
      [-0.62, 1.48, 0.73],
      [0.72, 1.48, 0.73],
      [1.28, 0.99, 0.9],
      [2.07, 0.79, 0.82],
    ];
    const vertices: number[] = [],
      indices: number[] = [];
    rings.forEach(([z, y, width]) => {
      vertices.push(
        -0.86,
        0.38,
        z,
        0.86,
        0.38,
        z,
        width,
        Math.min(0.88, y - 0.1),
        z,
        width,
        y,
        z,
        -width,
        y,
        z,
        -width,
        Math.min(0.88, y - 0.1),
        z,
      );
    });
    for (let i = 0; i < rings.length - 1; i++)
      for (let j = 0; j < 6; j++) {
        const a = i * 6 + j,
          b = i * 6 + ((j + 1) % 6),
          c = (i + 1) * 6 + ((j + 1) % 6),
          d = (i + 1) * 6 + j;
        indices.push(a, b, d, b, c, d);
      }
    indices.push(0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4);
    const k = (rings.length - 1) * 6;
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 3, k + 4, k, k + 4, k + 5);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(
    () => () => {
      paint.dispose();
      geometry.dispose();
    },
    [paint, geometry],
  );
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={geometry} material={paint} castShadow receiveShadow />
      <Batch parts={carTrim.metal} material={m.metal} shadow={false} />
      <Batch parts={carTrim.dark} material={m.tyre} shadow={false} />
      <Surface
        points={[
          [-0.72, 1.46, 0.75],
          [0.72, 1.46, 0.75],
          [0.86, 1.01, 1.21],
          [-0.86, 1.01, 1.21],
        ]}
        material={m.glassDark}
      />
      <Surface
        points={[
          [0.72, 1.46, -0.62],
          [-0.72, 1.46, -0.62],
          [-0.86, 1.01, -1.1],
          [0.86, 1.01, -1.1],
        ]}
        material={m.glassDark}
      />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Surface
            points={[
              [side * 0.915, 1.0, -1.07],
              [side * 0.744, 1.43, -0.58],
              [side * 0.744, 1.43, 0.03],
              [side * 0.915, 1.0, 0.03],
            ]}
            material={m.glassDark}
          />
          <Surface
            points={[
              [side * 0.915, 1.0, 0.1],
              [side * 0.744, 1.43, 0.1],
              [side * 0.744, 1.43, 0.68],
              [side * 0.915, 1.0, 1.17],
            ]}
            material={m.glassDark}
          />
          <Solid
            position={[side * 0.924, 0.91, -0.23]}
            size={[0.04, 0.045, 0.2]}
            material={m.metal}
          />
          <Solid
            position={[side * 0.924, 0.91, 0.77]}
            size={[0.04, 0.045, 0.2]}
            material={m.metal}
          />
          <Solid position={[side * 0.98, 1.04, 0.9]} size={[0.22, 0.12, 0.19]} material={paint} />
          {[-1.34, 1.33].map((z) => (
            <group key={z} position={[side * 0.87, 0.37, z]} rotation={[0, 0, Math.PI / 2]}>
              <mesh material={m.tyre} castShadow rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.265, 0.075, 8, 24]} />
              </mesh>
              <mesh position={[0, side > 0 ? -0.115 : 0.115, 0]} material={m.metal}>
                <cylinderGeometry args={[0.225, 0.225, 0.025, 16]} />
              </mesh>
              <mesh position={[0, side > 0 ? -0.135 : 0.135, 0]} material={m.porcelain}>
                <cylinderGeometry args={[0.09, 0.09, 0.03, 10]} />
              </mesh>
            </group>
          ))}
          <Solid
            position={[side * 0.55, 0.78, 2.085]}
            size={[0.43, 0.14, 0.06]}
            material={m.headlight}
          />
          <Solid
            position={[side * 0.57, 0.74, -2.14]}
            size={[0.39, 0.12, 0.04]}
            material={m.taillight}
          />
        </group>
      ))}
      <Solid position={[0, 0.49, 2.11]} size={[1.5, 0.13, 0.08]} material={m.tyre} />
      <Solid position={[0, 0.65, 2.14]} size={[0.45, 0.12, 0.03]} material={m.porcelain} />
      <Solid position={[0, 0.46, -2.18]} size={[1.5, 0.13, 0.08]} material={m.tyre} />
      <Solid position={[0, 0.66, -2.18]} size={[0.45, 0.12, 0.03]} material={m.porcelain} />
    </group>
  );
}
function Limb({ a, b, r, material }: { a: V3; b: V3; r: number; material: Material }) {
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    length = Math.hypot(dx, dy, dz);
  return (
    <group position={mid} rotation={[Math.atan2(dz, dy), 0, -Math.atan2(dx, Math.hypot(dy, dz))]}>
      <mesh material={material} castShadow>
        <capsuleGeometry args={[r, Math.max(0.01, length - r * 2), 3, 7]} />
      </mesh>
    </group>
  );
}
export function Resident({
  position,
  angle,
  coat,
  scale = 1,
  variant = 0,
  materials: m,
}: {
  position: V3;
  angle: number;
  coat: string;
  scale?: number;
  variant?: number;
  materials: Materials;
}) {
  const clothes = useMemo(() => m.fabric.clone(), [m]);
  useEffect(() => {
    clothes.color.set(coat);
  }, [clothes, coat]);
  useEffect(() => () => clothes.dispose(), [clothes]);
  const torso = useMemo(() => {
    const positions: number[] = [],
      indices: number[] = [];
    const rings = [
      [1.0, 0.16, 0.1],
      [1.17, 0.18, 0.12],
      [1.39, 0.22, 0.11],
      [1.46, 0.095, 0.075],
    ];
    rings.forEach(([y, w, d], row) => {
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        positions.push(Math.cos(angle) * w, y, Math.sin(angle) * d);
        if (row < rings.length - 1) {
          const a = row * 12 + i,
            b = row * 12 + ((i + 1) % 12);
          indices.push(a, b + 12, b, a, a + 12, b + 12);
        }
      }
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => torso.dispose(), [torso]);
  return (
    <group position={position} rotation={[0, angle, 0]} scale={scale}>
      <mesh position={[0, 1.64, 0]} material={m.skin} castShadow>
        <sphereGeometry args={[0.115, 12, 10]} />
      </mesh>
      <mesh position={[0, 1.72, -0.015]} material={m.hair}>
        <sphereGeometry args={[0.108, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.63]} />
      </mesh>
      <mesh geometry={torso} material={clothes} castShadow />
      <mesh position={[0, 1.505, 0]} material={m.skin}>
        <cylinderGeometry args={[0.047, 0.052, 0.13, 10]} />
      </mesh>
      <mesh position={[0, 1.64, 0.106]} material={m.skin} scale={[0.6, 0.8, 1]}>
        <sphereGeometry args={[0.035, 8, 6]} />
      </mesh>
      {variant % 2 === 1 && (
        <mesh position={[0, 1.66, -0.125]} material={m.hair} scale={[0.7, 1.3, 1]}>
          <sphereGeometry args={[0.075, 10, 8]} />
        </mesh>
      )}
      <Solid
        position={[0, 1.24, 0.123]}
        size={[0.014, 0.33, 0.009]}
        material={m.porcelain}
        castShadow={false}
      />
      {variant % 3 !== 1 && (
        <>
          <mesh position={[0, 1.24, -0.17]} material={m.hair} scale={[1, 1.2, 0.45]} castShadow>
            <capsuleGeometry args={[0.12, 0.11, 4, 10]} />
          </mesh>
          {[-1, 1].map((side) => (
            <Limb
              key={side}
              a={[side * 0.13, 1.43, -0.07]}
              b={[side * 0.15, 1.12, 0.11]}
              r={0.016}
              material={m.hair}
            />
          ))}
        </>
      )}
      <Limb a={[-0.1, 1.02, 0]} b={[-0.13, 0.53, 0.09]} r={0.085} material={m.trousers} />
      <Limb a={[-0.13, 0.53, 0.09]} b={[-0.14, 0.1, 0.26]} r={0.065} material={m.trousers} />
      <Limb a={[0.1, 1.02, 0]} b={[0.13, 0.56, -0.1]} r={0.085} material={m.trousers} />
      <Limb a={[0.13, 0.56, -0.1]} b={[0.14, 0.1, -0.2]} r={0.065} material={m.trousers} />
      <Limb a={[-0.19, 1.42, 0]} b={[-0.27, 1.1, -0.1]} r={0.065} material={clothes} />
      <Limb a={[-0.27, 1.1, -0.1]} b={[-0.24, 0.89, -0.14]} r={0.047} material={m.skin} />
      <Limb a={[0.19, 1.42, 0]} b={[0.27, 1.12, 0.14]} r={0.065} material={clothes} />
      <Limb a={[0.27, 1.12, 0.14]} b={[0.24, 0.92, 0.22]} r={0.047} material={m.skin} />
      {[
        [-0.24, 0.87, -0.14],
        [0.24, 0.9, 0.22],
      ].map((p, i) => (
        <mesh key={i} position={p as V3} material={m.skin} scale={[0.8, 1.1, 0.7]}>
          <sphereGeometry args={[0.055, 8, 6]} />
        </mesh>
      ))}
      {[
        [-0.14, 0.065, 0.3],
        [0.14, 0.065, -0.15],
      ].map((p, i) => (
        <group key={i} position={p as V3}>
          <mesh material={m.tyre} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.7]}>
            <capsuleGeometry args={[0.075, 0.14, 3, 8]} />
          </mesh>
          <Solid position={[0, -0.043, 0.015]} size={[0.14, 0.019, 0.25]} material={m.porcelain} />
        </group>
      ))}
    </group>
  );
}
