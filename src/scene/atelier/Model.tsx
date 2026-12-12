import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Unit } from '../../data/catalog';
import { workshop, type Form, type SetOfParts } from './design';
import { shell } from './shell';
import { lounge, privateRooms, dining } from './rooms';
import { finishes } from './finishes';

function geometry(shape: Form, low: boolean) {
  const n = low ? 14 : 28;
  switch (shape) {
    case 'drum':
      return new CylinderGeometry(0.5, 0.5, 1, n);
    case 'pot':
      return new CylinderGeometry(0.5, 0.368, 1, n);
    case 'shade':
      return new CylinderGeometry(0.277, 0.5, 1, n);
    case 'ball':
      return new SphereGeometry(0.5, low ? 8 : 14, low ? 6 : 10);
    case 'pillow': {
      // Soft crown, compressed edges and shallow folds over a shared cushion mesh.
      const g = new RoundedBoxGeometry(1, 1, 1, low ? 3 : 6, 0.29),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        const bulge = (a: number, b: number) =>
          1 +
          0.104 * (1 - 4 * a * a) * (1 - 4 * b * b) +
          0.012 * Math.sin(a * 29 + b * 18) * Math.abs(b * 2);
        p.setXYZ(i, x * bulge(y, z), y * bulge(x, z), z * bulge(y, x));
      }
      g.computeVertexNormals();
      return g;
    }
    case 'rounded':
      return new RoundedBoxGeometry(1, 1, 1, 2, 0.117);
    case 'patch':
      return new PlaneGeometry();
    case 'ring':
      return new TorusGeometry(0.46, 0.024, 5, n);
    case 'drape': {
      const g = new PlaneGeometry(1, 1, 60, 10),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i);
        p.setXYZ(
          i,
          x * (1 - y * 0.14),
          y,
          0.45 * Math.sin(34 * x + y * 0.35) + 0.08 * Math.sin(5 * y + 2 * x),
        );
      }
      g.computeVertexNormals();
      return g;
    }
    default:
      return new BoxGeometry();
  }
}
function Pieces({ batch, material, low }: { batch: SetOfParts; material: Material; low: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  const { parts, form, finish } = batch;
  const geo = useMemo(() => geometry(form, low), [form, low]);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const obj = new Object3D(),
      mesh = ref.current!,
      color = new Color();
    parts.forEach((p, i) => {
      obj.position.set(...p.position);
      obj.scale.set(...p.size);
      obj.rotation.set(...p.rotation);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, color.set(p.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parts, geo, material]);
  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, parts.length]}
      castShadow={!['contact', 'glass', 'glow'].includes(finish)}
      receiveShadow
    />
  );
}
export function Model({
  unit,
  cut,
  low,
  evening,
}: {
  unit: Unit;
  cut: boolean;
  low: boolean;
  evening: boolean;
}) {
  const materials = useMemo(() => {
    const m = finishes(low);
    m.palette.cloth.side = DoubleSide;
    return m;
  }, [low]);
  useLayoutEffect(() => {
    materials.interior.value = cut ? 0 : 1;
    materials.dusk.value = evening ? 1 : 0;
  }, [materials, cut, evening]);
  useEffect(() => () => materials.dispose(), [materials]);
  const batches = useMemo(() => {
    const kit = workshop();
    shell(kit, unit, cut);
    lounge(kit, cut);
    dining(kit, cut);
    privateRooms(kit, cut);
    return Array.from(kit.sets.values());
  }, [unit, cut]);
  return batches.map((b) => (
    <Pieces key={b.form + b.finish} batch={b} material={materials.palette[b.finish]} low={low} />
  ));
}
