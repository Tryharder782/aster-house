import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { Solid } from './geometry';
import type { Materials } from './materials';
import { plantingBeds as beds } from '../data/courtyard';

export function PlantingBeds({
  materials: m,
  lowQuality,
}: {
  materials: Materials;
  lowQuality: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => {
    const positions: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6,
        bend = t * t * 0.38,
        width = 0.024 * (1 - t) + 0.001;
      positions.push(bend - width, t * 0.82, 0, bend + width, t * 0.82, 0);
      if (i < 6) {
        const k = i * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const blades = useMemo(() => {
    let seed = 6219;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const result: { matrix: Matrix4; color: Color }[] = [];
    for (const bed of beds) {
      const clumps = Math.floor(bed.width / 0.85);
      for (let j = 0; j < clumps; j++) {
        const x = bed.x - bed.width / 2 + 0.55 + j * 0.85;
        const z = bed.z + (random() - 0.5) * 0.6;
        for (let i = 0; i < (lowQuality ? 20 : 42); i++) {
          const angle = random() * Math.PI * 2,
            r = random() * 0.18;
          const height = 0.65 + random() * 0.6;
          result.push({
            matrix: new Matrix4().compose(
              new Vector3(x + Math.cos(angle) * r, 0.18, z + Math.sin(angle) * r),
              new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle),
              new Vector3(1, height, 1),
            ),
            color: new Color().setHSL(
              0.18 + random() * 0.065,
              0.26 + random() * 0.2,
              0.2 + random() * 0.16,
            ),
          });
        }
      }
    }
    return result;
  }, [lowQuality]);
  useLayoutEffect(() => {
    if (!ref.current) return;
    blades.forEach((b, i) => {
      ref.current!.setMatrixAt(i, b.matrix);
      ref.current!.setColorAt(i, b.color);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor!.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [blades]);
  return (
    <group>
      {beds.map((bed) => (
        <group key={`${bed.x},${bed.z}`}>
          <Solid
            position={[bed.x, 0.09, bed.z]}
            size={[bed.width, 0.17, bed.depth]}
            material={m.earth}
            castShadow={false}
          />
          {[-1, 1].map((side) => (
            <Solid
              key={side}
              position={[bed.x, 0.13, bed.z + (side * bed.depth) / 2]}
              size={[bed.width + 0.08, 0.22, 0.08]}
              material={m.metal}
            />
          ))}
          {[-1, 1].map((side) => (
            <Solid
              key={side + 2}
              position={[bed.x + (side * bed.width) / 2, 0.13, bed.z]}
              size={[0.08, 0.22, bed.depth]}
              material={m.metal}
            />
          ))}
        </group>
      ))}
      <instancedMesh
        ref={ref}
        args={[geometry, undefined, blades.length]}
        receiveShadow
        castShadow={!lowQuality}
      >
        <meshStandardMaterial color="#ced1a3" roughness={0.94} side={DoubleSide} />
      </instancedMesh>
    </group>
  );
}
