import { useEffect, useMemo, useLayoutEffect, useRef } from 'react';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  SRGBColorSpace,
} from 'three';
import { perimeterTrees } from '../data/site';
import { PavedSurface } from './Courtyard';
import { Batch, type Part } from './geometry';
import type { Materials } from './materials';

// Distant scenery uses crossed, tilted foliage clusters. Everything is seeded so
// rotating, switching quality or changing the time of day preserves the planting.
function sequence(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
function crownMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d')!;
  const random = sequence(9231);
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 81; i++) {
      const theta = i * 2.39996;
      const r = Math.sqrt(random()) * 188;
      const x = 256 + Math.cos(theta) * r,
        y = 256 + Math.sin(theta) * r;
      const base = 22 + layer * 12 + (330 - y) * 0.051 + 17 * random();
      for (let j = 0; j < 34; j++) {
        const a = random() * Math.PI * 2,
          b = Math.sqrt(random()) * (24 + random() * 40);
        const dx = b * Math.cos(a),
          dy = b * Math.sin(a);
        const l = Math.max(17, Math.min(87, base + 26 * random() - dy * 0.42));
        c.fillStyle = 'hsl(' + (70 + random() * 32) + ', ' + (8 + random() * 20) + '%,' + l + '%)';
        c.beginPath();
        c.ellipse(
          x + dx,
          y + dy,
          2 + random() * 4,
          1.5 + random() * 2.3,
          a + random(),
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

const landscape = (() => {
  const random = sequence(1643);
  const trunks: Part[] = [],
    blocks: Part[] = [],
    marks: Part[] = [];
  const foliage: { x: number; y: number; z: number; size: number; angle: number; shade: Color }[] =
    [];
  const plant = (x: number, z: number, h: number, spread = 1, red = false) => {
    const scale = h * spread;
    const tint = red
      ? '#8a3842'
      : ['#86965e', '#9ca573', '#618561', '#93a762', '#7c995a'][Math.floor(random() * 5)];
    if (h > 2)
      trunks.push({ position: [x, h * 0.32 - 0.1, z], size: [h * 0.029, h * 0.69, h * 0.03] });
    const lobes = h < 2 ? 5 : 13;
    for (let i = 0; i < lobes; i++) {
      const a = i * 2.4 + x;
      const core = i === 0;
      const radius = core ? 0 : scale * (0.12 + 0.168 * random());
      const shade = new Color(tint).multiplyScalar((core ? 1.18 : 0.72) + 0.32 * random());
      foliage.push({
        x: x + radius * Math.cos(a),
        z: z + radius * Math.sin(a),
        y: h * (core ? 0.77 : 0.38 + 0.4 * random()),
        size: scale * (0.28 + 0.18 * random()),
        angle: a,
        shade,
      });
    }
  };
  // Layer the perimeter behind the ironwork and leave the approach to the gate open.
  for (let row = 0; row < 3; row++) {
    for (let x = -135; x < 130; x += 4 + random() * 5) {
      plant(x, -55 - row * 11 - random() * 6, 6 + random() * 9 + row * 2);
      if (x < -8 || x > 53) plant(x, 70 + row * 12 + random() * 5, 7 + random() * 8);
    }
    for (let z = -49; z < 52; z += 5 + random() * 4) {
      plant(-88 - row * 10 - random() * 6, z, 7 + random() * 10);
      plant(48 + row * 12 + random() * 5, z, 7 + random() * 9);
    }
  }
  for (let x = -80; x < 42; x += 1.25) {
    plant(x, -47.7, 0.9 + random() * 0.87, 1.64);
    if (x < 13) plant(x, 54, 0.86 + random() * 0.52, 1.7);
  }
  for (let z = -45; z < 54; z += 1.34) {
    plant(40.7, z, 0.95 + random() * 0.72, 1.6);
    plant(-80.6, z, 1 + random() * 0.9, 1.72);
  }
  // Larger garden specimens anchor the corners; shorter understory below.
  for (const {
    p: [x, , z],
  } of perimeterTrees) {
    for (let i = 0; i < 5; i++)
      plant(x + Math.cos(i * 2.4) * 0.8, z + Math.sin(i * 2.4) * 1.2, 1.15 + random() * 0.66, 1.5);
  }
  // Street continuations and low-rise silhouettes beyond the gardens.
  for (let x = -256; x < 276; x += 9)
    if (x < -82 || x > 42) marks.push({ position: [x, 0.016, 60], size: [3.5, 0.018, 0.12] });
  for (let i = -7; i <= 8; i++)
    for (let j = -7; j <= 7; j++) {
      const x = i * 33 + 10 * random(),
        z = j * 34 + 7 * random();
      if ((x > -128 && x < 125 && z > -115 && z < 165) || Math.abs(z - 60) < 21 || random() < 0.27)
        continue;
      const w = 14 + random() * 13,
        d = 14 + random() * 10;
      const h = 3.2 * (3 + Math.floor(random() * (Math.hypot(x, z) < 173 ? 5 : 9)));
      blocks.push({
        position: [x, h * 0.5 - 0.2, z],
        size: [w, h, d],
        color: ['#d2cbc0', '#a5b2ba', '#dcd8ca', '#939ea3', '#bfae99'][Math.floor(random() * 5)],
      });
    }
  return { trunks, blocks, marks, foliage };
})();

// Contact patches follow the same trunk transforms, including beyond the fence.
export const neighborhoodContacts = landscape.trunks.map(
  ({ position: [x, , z], size: [, height] }) =>
    [x, z, height * 1.6, height * 1.47, x < -82 || x > 42 || z < -49 || z > 55 ? -0.16 : 0.045] as [
      number,
      number,
      number,
      number,
      number,
    ],
);

function TreeCanopies() {
  const ref = useRef<InstancedMesh>(null);
  const map = useMemo(crownMap, []);
  useEffect(() => () => map.dispose(), [map]);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    const dummy = new Object3D();
    landscape.foliage.forEach(({ x, y, z, size, angle, shade }, i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(size * 1.14, size, 1);
      for (let k = 0; k < 3; k++) {
        dummy.rotation.set(k === 2 ? -1.2 : -0.23, angle + k * 1.57, Math.sin(angle) * 0.33, 'YXZ');
        dummy.updateMatrix();
        mesh.setMatrixAt(i * 3 + k, dummy.matrix);
        mesh.setColorAt(i * 3 + k, shade);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, landscape.foliage.length * 3]}
      castShadow
      receiveShadow
    >
      <planeGeometry />
      <meshLambertMaterial
        map={map}
        alphaTest={0.43}
        side={DoubleSide}
        onBeforeCompile={(shader) => {
          // Aim normals away from the centre of the cluster to soften intersections.
          shader.vertexShader = shader.vertexShader.replace(
            '#include <defaultnormal_vertex>',
            `
          #include <defaultnormal_vertex>
          vec3 radial=normalize(mat3(instanceMatrix)*vec3(position.xy,.001));
          transformedNormal=mat3(viewMatrix)*normalize(radial*.68+vec3(0.,1.,0.));
        `,
          );
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <normal_fragment_begin>',
            `
          #include <normal_fragment_begin>
          normal*=faceDirection;
          diffuseColor.rgb+=vec3(.013,.02,.01);
        `,
          );
        }}
      />
    </instancedMesh>
  );
}

export function Neighborhood({
  materials: m,
  timeOfDay,
}: {
  materials: Materials;
  timeOfDay: import('./lighting').TimeOfDay;
}) {
  const city = useMemo(() => {
    const mat = new MeshLambertMaterial();
    const dusk = { value: 0 };
    mat.userData.dusk = dusk;
    mat.userData.gold = { value: 0 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uDusk = dusk;
      shader.uniforms.uGold = mat.userData.gold;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vBlock;')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvBlock=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vBlock; uniform float uDusk, uGold;',
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (distance(cameraPosition,vBlock)<38.) discard;
          float wall=1.-smoothstep(.18,.76,abs(normalize(cross(dFdx(vBlock),dFdy(vBlock))).y));
          vec2 grid=vec2((vBlock.x+vBlock.z)/3.5,vBlock.y/3.2);
          float value=fract(sin(dot(floor(grid),vec2(19.73,41.33)))*1947.05);
          vec2 aa=max(fwidth(grid)*.55,vec2(.01));
          vec2 pane=1.-smoothstep(vec2(.29)-aa,vec2(.29)+aa,abs(fract(grid)-.5));
          float opening=pane.x*pane.y*wall;
          float sill=smoothstep(.36,.415,abs(fract(grid.y)-.5));
          diffuseColor.rgb*=mix(vec3(.54),mix(vec3(.7)-.14*sill,vec3(.23,.31,.38)*(.5+value),opening),wall);
          totalEmissiveRadiance+=uDusk*vec3(.65,.36,.126)*step(.77,value)*opening;
        `,
        )
        .replace(
          '#include <fog_fragment>',
          `
          vec3 mist=mix(vec3(.56,.69,.77),vec3(.47,.44,.54),uDusk);
          mist=mix(mist,vec3(.775,.661,.585),uGold);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,mist,.16+.84*smoothstep(86.,324.,length(vBlock-cameraPosition)));
        `,
        );
    };
    mat.customProgramCacheKey = () => 'aster-neighborhood';
    return mat;
  }, []);
  useLayoutEffect(() => {
    city.userData.dusk.value = timeOfDay === 'evening' ? 1 : 0;
    city.userData.gold.value = timeOfDay === 'golden' ? 1 : 0;
  }, [city, timeOfDay]);
  useEffect(() => () => city.dispose(), [city]);
  return (
    <group name="Garden perimeter and distant neighborhood">
      <Batch parts={landscape.trunks} material={m.earth} />
      <TreeCanopies />
      <PavedSurface position={[-20, -0.026, 66.7]} size={[264, 4.4]} material={m.paving} />
      <PavedSurface position={[-20, -0.024, 60]} size={[450, 9]} material={m.asphalt} />
      <Batch parts={landscape.blocks} material={city} shadow={false} />
      <Batch parts={landscape.marks} material={m.porcelain} shadow={false} />
    </group>
  );
}
