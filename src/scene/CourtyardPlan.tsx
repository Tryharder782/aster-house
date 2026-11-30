import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { gardenCourt, reflectingPool, walks } from '../data/courtyard';
import { Batch, type Part, type V3 } from './geometry';
import type { Materials } from './materials';

export function CourtyardWalks({ materials: m }: { materials: Materials }) {
  const { geometry, curbs } = useMemo(() => {
    const rects = Object.values(walks);
    const xs = [...new Set(rects.flatMap((r) => [r.minX, r.maxX]))].sort((a, b) => a - b);
    const zs = [...new Set(rects.flatMap((r) => [r.minZ, r.maxZ]))].sort((a, b) => a - b);
    const positions: number[] = [],
      uv: number[] = [],
      indices: number[] = [],
      curbs: Part[] = [];
    const covered = (i: number, j: number) =>
      i > 0 &&
      i < xs.length &&
      j > 0 &&
      j < zs.length &&
      rects.some(
        (r) => xs[i - 1] >= r.minX && xs[i] <= r.maxX && zs[j - 1] >= r.minZ && zs[j] <= r.maxZ,
      );
    const edges = new Map<string, { fixed: number; alongX: boolean; spans: [number, number][] }>();
    const edge = (fixed: number, from: number, to: number, alongX: boolean) => {
      const key = `${alongX}:${fixed}`;
      if (!edges.has(key)) edges.set(key, { fixed, alongX, spans: [] });
      edges.get(key)!.spans.push([from, to]);
    };
    // Tessellate the union once so intersections have a continuous pattern and no coplanar faces.
    for (let i = 1; i < xs.length; i++) {
      for (let j = 1; j < zs.length; j++) {
        const x0 = xs[i - 1],
          x1 = xs[i],
          z0 = zs[j - 1],
          z1 = zs[j];
        if (!covered(i, j)) continue;
        const offset = positions.length / 3;
        positions.push(x0, 0.095, z0, x0, 0.095, z1, x1, 0.095, z1, x1, 0.095, z0);
        uv.push(x0, -z0, x0, -z1, x1, -z1, x1, -z0);
        indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
        if (!covered(i - 1, j)) edge(x0, z0, z1, false);
        if (!covered(i + 1, j) && x1 !== walks.crossing.maxX) edge(x1, z0, z1, false);
        if (!covered(i, j - 1) && z0 !== walks.apron.minZ && z0 !== walks.playEntry.minZ)
          edge(z0, x0, x1, true);
        if (!covered(i, j + 1) && z1 !== walks.arrival.maxZ) edge(z1, x0, x1, true);
      }
    }
    for (const { fixed, alongX, spans } of edges.values()) {
      const runs: [number, number][] = [];
      for (const [from, to] of spans.sort(([a], [b]) => a - b)) {
        const last = runs[runs.length - 1];
        if (last?.[1] === from) last[1] = to;
        else runs.push([from, to]);
      }
      for (const [from, to] of runs) {
        const count = Math.ceil((to - from) / 1.24);
        const length = (to - from - 0.17) / count;
        if (length < 0.08) continue;
        for (let segment = 0; segment < count; segment++) {
          const center = from + 0.085 + (segment + 0.5) * length;
          curbs.push({
            position: alongX ? [center, 0.065, fixed] : [fixed, 0.065, center],
            size: alongX ? [length - 0.013, 0.18, 0.17] : [0.17, 0.18, length - 0.013],
            color: ['#ffffff', '#e8e7e3', '#f5f1e8'][curbs.length % 3],
          });
        }
      }
    }
    const result = new BufferGeometry();
    result.setAttribute('position', new Float32BufferAttribute(positions, 3));
    result.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    result.setIndex(indices);
    result.computeVertexNormals();
    return { geometry: result, curbs };
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <>
      <mesh geometry={geometry} material={m.paving} receiveShadow />
      <Batch parts={curbs} material={m.castStone} />
    </>
  );
}

export function CourtyardFurniture({ materials: m }: { materials: Materials }) {
  const parts = useMemo(() => {
    const metal: Part[] = [],
      wood: Part[] = [];
    const bench = (x: number, z: number, angle: number, width = 2.6) => {
      const add = (items: Part[], u: number, y: number, v: number, size: V3) => {
        items.push({
          position: [
            x + u * Math.cos(angle) + v * Math.sin(angle),
            y,
            z - u * Math.sin(angle) + v * Math.cos(angle),
          ],
          size,
          rotation: [0, angle, 0],
        });
      };
      for (const u of [-width * 0.34, width * 0.34]) {
        add(metal, u, 0.28, 0, [0.11, 0.46, 0.66]);
        add(metal, u, 0.64, -0.33, [0.1, 1.02, 0.08]);
      }
      for (let i = 0; i < 5; i++) add(wood, 0, 0.54, (i - 2) * 0.145, [width, 0.075, 0.13]);
      for (let i = 0; i < 4; i++) add(wood, 0, 0.76 + i * 0.106, -0.32, [width, 0.088, 0.075]);
    };
    bench(-32.3, 15, -Math.PI / 2);
    bench(-32.3, 18, -Math.PI / 2);
    bench(-24.6, 36.9, Math.PI / 2);
    bench(-17.4, 36.9, -Math.PI / 2);
    bench(-11.2, 22.35, 0);
    bench(11.2, 22.35, 0);
    bench(-59, 42.65, Math.PI);
    bench(-30.45, reflectingPool.z, -Math.PI / 2, 2.15);
    bench(-5.9, 46.92, Math.PI, 2.8);
    bench(2.75, 46.92, Math.PI, 2.8);
    // Low guides on either side of the car park's marked pedestrian crossing.
    for (const z of [40.9, 44.9])
      metal.push({ position: [19.05, 0.54, z], size: [0.12, 0.9, 0.12] });
    return { wood, metal };
  }, []);
  return (
    <>
      <group position={[gardenCourt.x, 0, gardenCourt.z]}>
        <mesh position={[0, 0.26, 0]} material={m.stone} castShadow receiveShadow>
          <cylinderGeometry
            args={[gardenCourt.planterRadius, gardenCourt.planterRadius + 0.08, 0.34, 44]}
          />
        </mesh>
        <mesh position={[0, 0.437, 0]} material={m.earth} receiveShadow>
          <cylinderGeometry
            args={[gardenCourt.planterRadius - 0.18, gardenCourt.planterRadius - 0.18, 0.025, 44]}
          />
        </mesh>
      </group>
      <Batch parts={parts.wood} material={m.wood} />
      <Batch parts={parts.metal} material={m.metal} />
    </>
  );
}
