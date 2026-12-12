import { useEffect, useMemo, useLayoutEffect, useRef } from 'react';
import {
  CanvasTexture,
  SRGBColorSpace,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  type BufferGeometry,
} from 'three';
import { site, parkingLevel } from '../data/site';
import type { Materials } from './materials';
import { vehicleGeometry } from './vehicleGeometry';
import { setWindowFresnel } from './surfaceShaders';

const cars = site.cars.map(({ x, z, color, reverse, estate }) => ({
  estate,
  color: new Color(color),
  transform: new Matrix4()
    .makeRotationY(reverse ? -Math.PI / 2 : Math.PI / 2)
    .setPosition(x, parkingLevel, z),
}));
const fleets = [cars.filter((c) => !c.estate), cars.filter((c) => c.estate)];
function BodyBatch({
  geometry,
  material,
  instances,
  paint,
  shadow,
}: {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  instances: typeof cars;
  paint: boolean;
  shadow: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    instances.forEach((car, i) => {
      mesh.setMatrixAt(i, car.transform);
      if (paint) mesh.setColorAt(i, car.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [instances, paint, geometry, material]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, instances.length]}
      castShadow={shadow}
      receiveShadow
    />
  );
}

export function ParkedCars({ materials }: { materials: Materials }) {
  const shapes = useMemo(() => [vehicleGeometry(false), vehicleGeometry(true)], []);
  const finishes = useMemo(() => {
    const paint = new MeshPhysicalMaterial({
      metalness: 0.49,
      roughness: 0.29,
      clearcoat: 1,
      clearcoatRoughness: 0.105,
      envMapIntensity: 1.22,
    });
    const glass = new MeshPhysicalMaterial({
      color: '#111c25',
      roughness: 0.103,
      metalness: 0.22,
      ior: 1.62,
      envMapIntensity: 1.55,
    });
    const local = materials.localGlass.userData;
    for (const finish of [paint, glass]) {
      setWindowFresnel(finish, local.localProbe);
      finish.userData.courtyardMap = local.courtyardMap;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#e6e5e1';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#205266';
    ctx.fillRect(0, 0, 23, 64);
    ctx.fillStyle = '#122128';
    ctx.font = 'bold 43px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('A S T E R', 138, 48);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    const palette = {
      plate: new MeshStandardMaterial({ map, roughness: 0.44 }),
      paint,
      glass,
      rubber: new MeshStandardMaterial({ color: '#1c2122', roughness: 0.88 }),
      trim: new MeshStandardMaterial({ color: '#101418', metalness: 0.25, roughness: 0.42 }),
      silver: new MeshStandardMaterial({ color: '#d2d7dd', metalness: 0.74, roughness: 0.25 }),
      led: new MeshStandardMaterial({
        color: '#f6f8ff',
        emissive: '#bedaff',
        emissiveIntensity: 0.53,
        roughness: 0.17,
      }),
      red: new MeshStandardMaterial({
        color: '#b01612',
        emissive: '#ea1009',
        emissiveIntensity: 0.23,
        roughness: 0.22,
      }),
    };
    for (const finish of Object.values(palette)) finish.side = DoubleSide;
    return palette;
  }, [materials]);
  useEffect(
    () => () => shapes.forEach((shape) => Object.values(shape).forEach((g) => g.dispose())),
    [shapes],
  );
  useEffect(
    () => () => {
      finishes.plate.map?.dispose();
      Object.values(finishes).forEach((m) => m.dispose());
    },
    [finishes],
  );
  return (
    <group name="Parking court">
      {shapes.map((shape, index) =>
        (Object.keys(shape) as (keyof typeof shape)[]).map((key) => (
          <BodyBatch
            key={index + key}
            geometry={shape[key]}
            material={finishes[key]}
            instances={fleets[index]}
            paint={key === 'paint'}
            shadow={key === 'paint' || key === 'rubber'}
          />
        )),
      )}
    </group>
  );
}
