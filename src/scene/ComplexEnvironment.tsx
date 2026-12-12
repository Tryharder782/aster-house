import { useEffect, useMemo } from 'react';
import { site, sitePaving, parkingLevel } from '../data/site';
import { units } from '../data/catalog';
import { BuildingModel } from './BuildingModel';
import { PavedSurface } from './Courtyard';
import { Batch, Solid, type Part, type V3 } from './geometry';
import { ParkedCars } from './ParkedCars';
import { Residents } from './SiteDetails';
import { Neighborhood } from './Neighborhood';
import { Playground } from './Playground';
import { LawnBlades } from './LawnBlades';
import { WallSign } from './WallSign';
import type { Materials } from './materials';

const allUnits = new Set(units.map((u) => u.id));
const ignore = () => {};
function Ground({ materials: m }: { materials: Materials }) {
  const grass = useMemo(() => {
    const mat = m.grass.clone();
    mat.map = m.grass.map!.clone();
    mat.normalMap = m.grass.normalMap!.clone();
    mat.map.repeat.set(30.5, 26);
    mat.normalMap.repeat.set(30.5, 26);
    mat.onBeforeCompile = m.grass.onBeforeCompile;
    mat.customProgramCacheKey = m.grass.customProgramCacheKey;
    return mat;
  }, [m]);
  useEffect(
    () => () => {
      grass.map?.dispose();
      grass.normalMap?.dispose();
      grass.dispose();
    },
    [grass],
  );
  return (
    <>
      <Solid
        position={[-20, -0.19, 3]}
        size={[124, 0.4, 104]}
        material={m.stone}
        castShadow={false}
      />
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-20, 0.035, 3]}
        material={grass}
        receiveShadow
      >
        <planeGeometry args={[123.6, 103.6]} />
      </mesh>
      {sitePaving.map(({ x, z, y, width, depth, finish }) => (
        <PavedSurface
          key={`${x},${z}`}
          position={[x, y, z]}
          size={[width, depth]}
          material={m[finish]}
        />
      ))}
    </>
  );
}
export function ComplexEnvironment({
  materials: m,
  timeOfDay = 'day',
  lowQuality,
}: {
  materials: Materials;
  timeOfDay?: import('./lighting').TimeOfDay;
  lowQuality: boolean;
}) {
  const parts = useMemo(() => {
    const metal: Part[] = [],
      stone: Part[] = [],
      curbs: Part[] = [],
      paint: Part[] = [],
      lamps: Part[] = [],
      grates: Part[] = [];
    const add = (a: Part[], p: V3, s: V3, r?: V3) => a.push({ position: p, size: s, rotation: r });
    const fence = (a: [number, number], b: [number, number]) => {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz),
        angle = -Math.atan2(dz, dx);
      for (let i = 0; i <= Math.ceil(length / 2.8); i++) {
        const t = i / Math.ceil(length / 2.8);
        add(metal, [a[0] + dx * t, 1.15, a[1] + dz * t], [0.09, 2.1, 0.09]);
      }
      add(stone, [(a[0] + b[0]) / 2, 0.16, (a[1] + b[1]) / 2], [length, 0.32, 0.22], [0, angle, 0]);
      for (const y of [0.45, 1.95])
        add(
          metal,
          [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2],
          [length, 0.055, 0.055],
          [0, angle, 0],
        );
      for (let d = 0.18; d < length; d += 0.25)
        add(metal, [a[0] + (dx * d) / length, 1.18, a[1] + (dz * d) / length], [0.025, 1.5, 0.025]);
    };
    fence([-82, -49], [42, -49]);
    fence([-82, -49], [-82, 55]);
    fence([42, -49], [42, 55]);
    fence([-82, 55], [15.5, 55]);
    fence([18.4, 55], [26.2, 55]);
    fence([33.8, 55], [42, 55]);
    // Marked parking bays and traffic guides.
    for (let z = -23; z <= 42; z += 2.5) {
      add(paint, [22.12, parkingLevel + 0.004, Math.min(z, 41.56)], [4.98, 0.006, 0.078]);
    }
    for (const [x, from, to] of [
      [19.5, -49, 41.6],
      [19.5, 44.4, 55],
      [37, -49, 55],
    ]) {
      const count = Math.ceil((to - from) / 1.4);
      const length = (to - from) / count;
      for (let i = 0; i < count; i++)
        add(curbs, [x, 0.088, from + (i + 0.5) * length], [0.18, 0.21, length - 0.015]);
    }
    // Drain grates sit flush in the parking and sidewalk gutters.
    for (const x of [19.81, 36.68])
      for (const z of [-23, -8, 7, 22, 37]) {
        add(grates, [x, parkingLevel + 0.004, z], [0.4, 0.009, 0.83]);
        for (let i = -6; i <= 6; i++)
          add(metal, [x, parkingLevel + 0.012, z + i * 0.06], [0.38, 0.012, 0.029]);
        for (const side of [-1, 1])
          add(metal, [x + side * 0.18, parkingLevel + 0.012, z], [0.029, 0.012, 0.83]);
      }
    for (let z = -42; z < 40; z += 9) add(paint, [30, parkingLevel + 0.004, z], [0.12, 0.006, 3.8]);
    for (let i = 0; i < 22; i++)
      add(paint, [19.88 + i * 0.78, parkingLevel + 0.004, 43], [0.43, 0.006, 2.55]);
    for (let x = -75; x < 40; x += 9) add(paint, [x, 0.064, 60], [3.5, 0.006, 0.12]);
    for (const x of [-55, -25, 6, 37])
      for (const z of [-43, 35]) {
        add(metal, [x, 2.6, z], [0.12, 5.2, 0.12]);
        add(metal, [x + 0.55, 5.18, z], [1.2, 0.09, 0.12]);
        add(lamps, [x + 1, 5.11, z], [0.45, 0.08, 0.25]);
      }
    // Checkpoint stone piers, open metal gate leaves and pedestrian turnstile.
    for (const x of [26.1, 33.9]) {
      add(stone, [x, 1.5, 55], [0.65, 3, 0.65]);
      add(metal, [x, 0.25, 55], [0.73, 0.42, 0.73]);
      add(metal, [x, 2.58, 55.34], [0.22, 0.46, 0.084]);
      add(metal, [x, 2.93, 55], [0.76, 0.09, 0.75]);
    }
    for (const side of [-1, 1]) {
      const hinge = 30 + side * 3.7,
        theta = -side * 0.8;
      add(metal, [hinge - side * 1.27, 1.25, 55 - 1.28], [3.55, 0.1, 0.09], [0, theta, 0]);
      add(metal, [hinge - side * 1.27, 0.35, 55 - 1.28], [3.55, 0.08, 0.09], [0, theta, 0]);
      for (let i = 0; i < 13; i++) {
        const t = ((i + 0.3) / 13) * 3.55;
        add(
          metal,
          [hinge - side * t * Math.cos(0.8), 0.81, 55 - t * Math.sin(0.8)],
          [0.03, 0.88, 0.03],
        );
      }
    }
    for (const x of [15.6, 18.3]) add(metal, [x, 1.2, 55], [0.13, 2.4, 0.13]);
    add(metal, [16.95, 2.35, 55], [2.8, 0.12, 0.12]);
    return { metal, stone, curbs, paint, lamps, grates };
  }, []);
  return (
    <group>
      <Ground materials={m} />
      <Neighborhood materials={m} timeOfDay={timeOfDay} />
      <LawnBlades lowQuality={lowQuality} />
      {site.contextBlocks.map((block) => (
        <group key={block.id} position={block.position} scale={block.scale}>
          <BuildingModel
            materials={m}
            eligible={allUnits}
            onFloor={ignore}
            onHover={ignore}
            interactive={false}
            blockId={block.id}
          />
        </group>
      ))}
      {(Object.keys(parts) as (keyof typeof parts)[]).map((key) => (
        <Batch
          key={key}
          parts={parts[key]}
          material={
            key === 'grates'
              ? m.tyre
              : key === 'paint'
                ? m.roadPaint
                : key === 'lamps'
                  ? m.lamp
                  : key === 'curbs' || key === 'stone'
                    ? m.castStone
                    : m[key]
          }
          shadow={key !== 'paint'}
        />
      ))}
      <Playground materials={m} />
      <group position={[site.guardhouse.x, 0, site.guardhouse.z]}>
        <Solid position={[0, 1.45, 0]} size={[4.2, 2.9, 4.6]} material={m.cladding} />
        <Solid position={[0, 3, 0]} size={[4.8, 0.22, 5.2]} material={m.metal} />
        <Solid position={[0, 1.65, 2.34]} size={[3.4, 1.4, 0.06]} material={m.glassDark} />
        <Solid position={[2.14, 1.65, 0]} size={[0.06, 1.4, 3.3]} material={m.glassDark} />
        <Solid position={[0, 1.65, 2.4]} size={[0.06, 1.4, 0.09]} material={m.metal} />
        <WallSign
          text="CONCIERGE"
          position={[0, 2.62, 2.323]}
          width={3.4}
          height={0.38}
          materials={m}
        />
        <Solid position={[-2.5, 0.6, 1.5]} size={[0.13, 1.2, 0.22]} material={m.metal} />
      </group>
      <Solid position={[22.1, 1.66, 54.07]} size={[3.4, 1.37, 0.032]} material={m.facadeGlass} />
      <Solid position={[22.1, 0.91, 54.03]} size={[3.7, 0.105, 0.41]} material={m.castStone} />
      <Solid position={[22.1, 2.91, 54.17]} size={[4.82, 0.074, 0.084]} material={m.bronze} />
      <Solid position={[30, 3.1, 54.99]} size={[8.35, 0.43, 0.19]} material={m.metal} />
      <WallSign
        text="ASTER RESIDENCES"
        position={[30, 3.1, 55.11]}
        width={7.6}
        height={0.38}
        materials={m}
        serif
      />
      <Solid position={[13.1, 0.86, 35.5]} size={[0.13, 1.52, 0.13]} material={m.metal} />
      <Solid position={[13.1, 1.7, 35.5]} size={[3.8, 0.43, 0.09]} material={m.metal} />
      <WallSign
        text="‹   GARDEN  /  PLAYGROUND"
        position={[13.1, 1.7, 35.567]}
        width={3.74}
        height={0.39}
        materials={m}
      />
      <ParkedCars materials={m} />
      <Residents />
    </group>
  );
}
