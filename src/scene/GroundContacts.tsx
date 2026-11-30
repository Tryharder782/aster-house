import { useLayoutEffect, useRef } from 'react';
import { InstancedMesh, Object3D } from 'three';
import { site } from '../data/site';
import { gardenCourt, pergola } from '../data/courtyard';
import { entrancePlanters } from './EntranceFrontage';

type Contact = [x: number, z: number, width: number, depth: number];
const footprints: Contact[] = [
  [0, 0, 33, 36],
  ...site.contextBlocks.map(
    ({ position: [x, , z], scale }) => [x, z, 33 * scale[0], 36 * scale[2]] satisfies Contact,
  ),
  [site.guardhouse.x, site.guardhouse.z, 5.4, 6],
];
const smallContacts: Contact[] = [
  [-30, 20, 3, 2.7],
  [-33.3, 10.2, 3.2, 2.9],
  [-24, -6.5, 3.1, 2.7],
  [-9.5, 36.35, 2.8, 2.6],
  [9, 28.35, 3, 2.7],
  [17, 20, 2.7, 2.4],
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
    locations.forEach(([x, z, width, depth], index) => {
      object.position.set(x, rectangular ? 0.104 : 0.105, z);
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
            float alpha = ${rectangular ? '.33' : '.26'} * (1.0 - smoothstep(${rectangular ? '.78' : '.12'}, 1.0, d));
            gl_FragColor = vec4(.037, .038, .033, alpha);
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
