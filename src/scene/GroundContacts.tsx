import { useLayoutEffect, useRef } from 'react';
import { InstancedMesh, Object3D } from 'three';
import { neighborhoodContacts } from './Neighborhood';
import { treeContacts } from './Courtyard';
import { site, parkingLevel } from '../data/site';
import { benches, gardenCourt, groveLights, pergola, reflectingPool } from '../data/courtyard';
import { entrancePlanters } from './EntranceFrontage';

type Contact = [x: number, z: number, width: number, depth: number, y?: number];
const footprints: Contact[] = [
  [0, 0, 33, 36],
  ...site.contextBlocks.map(
    ({ position: [x, , z], scale }) => [x, z, 33 * scale[0], 36 * scale[2]] satisfies Contact,
  ),
  [site.guardhouse.x, site.guardhouse.z, 5.4, 6],
];
const smallContacts: Contact[] = [
  ...benches.flatMap(([x, z, angle, width]): Contact[] => {
    const dx = Math.cos(angle),
      dz = -Math.sin(angle);
    return [
      [x, z, Math.abs(dx) * width + 1.44, Math.abs(dz) * width + 1.44],
      ...[-0.34, 0.34].map(
        (offset) =>
          [
            x + dx * width * offset,
            z + dz * width * offset,
            0.47 + 0.68 * Math.abs(dz),
            0.47 + 0.68 * Math.abs(dx),
          ] satisfies Contact,
      ),
    ];
  }),
  ...groveLights.map(({ x, z }) => [x, z, 0.87, 0.87, 0.046] satisfies Contact),
  ...[-1, 1].flatMap((side): Contact[] => [
    [pergola.x, pergola.z + side * 3.8 * 0.68, 7.3, 1.65],
    ...[-2, 2].map(
      (dx) => [pergola.x + dx, pergola.z + side * 3.8 * 0.68, 0.66, 1.17] satisfies Contact,
    ),
  ]),
  [reflectingPool.x, reflectingPool.z, 10.25, 2.86],
  ...site.cars.flatMap(({ x, z }): Contact[] => [
    [x, z, 6.35, 3.42, parkingLevel + 0.007],
    [x, z, 5.4, 2.34, parkingLevel + 0.008],
    ...[-1.34, 1.34].flatMap((dx) =>
      [-0.82, 0.82].map(
        (dz) => [x + dx, z + dz, 1.05, 0.7, parkingLevel + 0.007] satisfies Contact,
      ),
    ),
  ]),
  ...site.residents.map(({ x, z }) => [x, z, 1.12, 0.79] satisfies Contact),
  ...treeContacts,
  ...neighborhoodContacts,
  [gardenCourt.x, gardenCourt.z, 4.4, 4.4],
  ...entrancePlanters.map(([x, , z]): Contact => [x, z, 3.85, 1.9]),
  ...[-4.7, 4.7].flatMap((dx) =>
    [-3.8, 3.8].map((dz) => [pergola.x + dx, pergola.z + dz, 0.75, 0.75] satisfies Contact),
  ),
];

function ContactBatch({ locations, rectangular }: { locations: Contact[]; rectangular: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const object = new Object3D();
    object.rotation.x = -Math.PI / 2;
    locations.forEach(([x, z, width, depth, y], index) => {
      object.position.set(x, y ?? (rectangular ? 0.104 : 0.105), z);
      object.scale.set(width, depth, 1);
      object.updateMatrix();
      mesh.setMatrixAt(index, object.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [locations, rectangular]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, locations.length]} renderOrder={1}>
      <planeGeometry />
      <shaderMaterial
        transparent
        depthWrite={false}
        toneMapped={false}
        vertexShader={`
          varying vec2 vMask;
          void main() {
            vMask = uv * 2.0 - 1.0;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }`}
        fragmentShader={`
          varying vec2 vMask;
          void main() {
            float d = ${rectangular ? 'max(abs(vMask.x), abs(vMask.y))' : 'length(vMask)'};
            float alpha = ${rectangular ? '.45' : '.46'} * (1.0 - smoothstep(${rectangular ? '.78' : '.12'}, 1.0, d));
            gl_FragColor = vec4(.009, .012, .016, alpha);
            #include <colorspace_fragment>
          }`}
      />
    </instancedMesh>
  );
}

export function GroundContacts() {
  return (
    <>
      <ContactBatch locations={footprints} rectangular />
      <ContactBatch locations={smallContacts} rectangular={false} />
    </>
  );
}
