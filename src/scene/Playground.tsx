import { useEffect, useMemo } from 'react';
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
import { Batch, Solid, type Part, type V3 } from './geometry';
import type { Materials } from './materials';
import { site } from '../data/site';
import { playOpening } from '../data/courtyard';

function Slide({ materials: m }: { materials: Materials }) {
  const geometry = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(0, 1.65, 0),
      new Vector3(0, 1.55, 1),
      new Vector3(0, 0.4, 2.9),
      new Vector3(0, 0.22, 4),
    ]);
    const vertices: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 24; i++) {
      const p = curve.getPoint(i / 24);
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) / 3;
        vertices.push(p.x + x * 0.43, p.y + Math.pow(Math.abs(x), 4) * 0.24, p.z);
      }
    }
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 6; j++) {
        const a = i * 7 + j;
        indices.push(a, a + 1, a + 7, a + 1, a + 8, a + 7);
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={m.playground} castShadow receiveShadow />;
}
export function Playground({ materials: m }: { materials: Materials }) {
  const parts = useMemo(() => {
    const wood: Part[] = [],
      edging: Part[] = [],
      metal: Part[] = [];
    const add = (a: Part[], p: V3, s: V3, r?: V3) => a.push({ position: p, size: s, rotation: r });
    for (const x of [-1.1, 1.1])
      for (const z of [-1.1, 1.1]) add(wood, [x, 1.645, z], [0.14, 3.29, 0.14]);
    for (const side of [-1, 1]) {
      add(wood, [0, 3.3, side * 1.1], [2.37, 0.14, 0.14]);
      add(wood, [side * 1.1, 3.3, 0], [0.14, 0.14, 2.12]);
    }
    add(wood, [0, 1.55, 0], [2.35, 0.18, 2.35]);
    const ground = 0.02;
    const landing = 1.64;
    const rise = (landing - ground) / 9;
    const going = 0.28;
    const topZ = -1.175;
    const firstZ = topZ - 7.5 * going;
    for (let i = 0; i < 8; i++) {
      add(wood, [0, ground + (i + 1) * rise - 0.04, firstZ + i * going], [1.04, 0.08, going]);
    }
    for (const x of [-0.46, 0.46]) {
      const startZ = firstZ - going / 2;
      const endZ = topZ + 0.12;
      const run = endZ - startZ;
      const climb = (run * rise) / going;
      const angle: V3 = [-Math.atan2(climb, run), 0, 0];
      // Continuous side stringers run from the rubber surface into the deck beam.
      const midZ = (startZ + endZ) / 2;
      add(wood, [x, ground + climb / 2, midZ], [0.12, 0.21, Math.hypot(run, climb)], angle);
      for (const i of [0, 3, 7]) {
        add(metal, [x, ground + (i + 1) * rise + 0.39, firstZ + i * going], [0.052, 0.88, 0.052]);
      }
      add(
        wood,
        [x, ground + climb / 2 + 0.88, midZ],
        [0.083, 0.075, Math.hypot(run, climb)],
        angle,
      );
      add(metal, [x, 0.075, startZ + 0.08], [0.175, 0.15, 0.19]);
    }
    for (const x of [-1.05, 1.05])
      for (let i = 0; i < 8; i++) add(wood, [x, 2.1, -0.95 + i * 0.27], [0.07, 0.95, 0.07]);
    for (const end of [-1, 1]) {
      for (const side of [-1, 1]) {
        add(wood, [side * 0.82, 2.58, end * 1.1], [0.58, 0.1, 0.1]);
        for (const offset of [0.57, 0.8, 1.02])
          add(wood, [side * offset, 2.1, end * 1.1], [0.07, 0.95, 0.07]);
      }
    }
    // Swing frame and two suspended seats; static presentation, no physics loop.
    add(wood, [3.7, 2.7, -4.5], [4.8, 0.2, 0.2]);
    for (const x of [1.5, 5.9])
      for (const side of [-1, 1])
        add(wood, [x, 1.35, -4.5 + side * 0.65], [0.15, 2.95, 0.15], [-side * 0.44, 0, 0]);
    for (const x of [2.5, 4.8]) {
      for (const dx of [-0.26, 0.26]) add(metal, [x + dx, 1.7, -4.5], [0.023, 1.8, 0.023]);
      add(wood, [x, 0.78, -4.5], [0.73, 0.12, 0.38]);
    }
    // Low balance trail and a low curb with a flush opening towards the promenade.
    for (let i = 0; i < 6; i++) {
      const height = 0.35 + (i % 2) * 0.1;
      add(wood, [-4 + i * 0.95, ground + height / 2, 5.8], [0.63, height, 0.63]);
    }
    for (const x of [-7.5, 7.5]) add(edging, [x, 0.02, 0], [0.17, 0.22, 19]);
    add(edging, [0, 0.02, -9.5], [15, 0.22, 0.17]);
    const [left, right] = playOpening;
    add(edging, [(-7.5 + left) / 2, 0.02, 9.5], [left + 7.5, 0.22, 0.17]);
    add(edging, [(7.5 + right) / 2, 0.02, 9.5], [7.5 - right, 0.22, 0.17]);
    return { wood, metal, edging };
  }, []);
  return (
    <group position={[site.playground.x, 0.12, site.playground.z]}>
      <Solid
        position={[0, -0.04, 0]}
        size={[15, 0.12, 19]}
        material={m.rubber}
        castShadow={false}
      />
      <Solid
        position={[0, -0.058, 9.53]}
        size={[3.18, 0.105, 0.3]}
        material={m.rubber}
        castShadow={false}
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.028, 2.5]}
        material={m.rubberSage}
        receiveShadow
      >
        <circleGeometry args={[4.1, 48]} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[3.6, 0.03, -4.5]}
        material={m.rubberSand}
        receiveShadow
      >
        <circleGeometry args={[3.3, 40]} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[-4.75 + 0.63 * Math.sin(i * 0.67), 0.029, -5.5 + i * 1.02]}
          material={i % 3 === 0 ? m.rubberSage : m.rubberSand}
          receiveShadow
        >
          <circleGeometry args={[0.27 + (i % 3) * 0.055, 16]} />
        </mesh>
      ))}
      <Batch parts={parts.wood} material={m.wood} />
      <Batch parts={parts.metal} material={m.metal} />
      <Batch parts={parts.edging} material={m.castStone} />
      <group position={[0, 0, 1.1]}>
        <Slide materials={m} />
      </group>
      <mesh
        position={[0, 3.75, 0]}
        rotation={[0, Math.PI / 4, 0]}
        material={m.playground}
        castShadow
      >
        <coneGeometry args={[1.9, 0.9, 4]} />
      </mesh>
      {[-3, 0, 3].map((x, i) => (
        <group key={x} position={[x, 0.1, 7.8]}>
          <mesh position={[0, 0.31, 0]} material={m.metal}>
            <cylinderGeometry args={[0.045, 0.065, 0.8, 8]} />
          </mesh>
          <mesh
            position={[0, 0.75, 0]}
            scale={[0.75, 0.15, 0.35]}
            material={i % 2 ? m.playground : m.wood}
            castShadow
          >
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
          <Solid position={[0, 1.03, 0]} size={[0.06, 0.35, 0.06]} material={m.metal} />
          <Solid position={[0, 1.2, 0]} size={[0.42, 0.06, 0.06]} material={m.metal} />
        </group>
      ))}
    </group>
  );
}
