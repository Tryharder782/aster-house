import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type Material,
} from 'three';
export type V3 = [number, number, number];
export type Part = { position: V3; size: V3; rotation?: V3; color?: string };
export function Solid({
  position,
  size,
  material,
  rotation,
  castShadow = true,
}: {
  position: V3;
  size: V3;
  material: Material;
  rotation?: V3;
  castShadow?: boolean;
}) {
  return (
    <mesh
      position={position}
      scale={size}
      rotation={rotation}
      material={material}
      castShadow={castShadow}
      receiveShadow
    >
      <boxGeometry />
    </mesh>
  );
}
export function Batch({
  parts,
  material,
  shadow = true,
}: {
  parts: Part[];
  material: Material;
  shadow?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => new BoxGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const m = new Matrix4(),
      q = new Quaternion(),
      e = new Euler(),
      c = new Color();
    parts.forEach((p, i) => {
      q.setFromEuler(e.set(...(p.rotation ?? [0, 0, 0])));
      m.compose(new Vector3(...p.position), q, new Vector3(...p.size));
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, c.set(p.color ?? '#ffffff'));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [parts]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, parts.length]}
      castShadow={shadow}
      receiveShadow
    />
  );
}
