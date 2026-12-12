import { useMemo, useState } from 'react';
import { building, floors } from '../data/catalog';
import { EntranceFrontage } from './EntranceFrontage';
import { Batch, Solid, type Part } from './geometry';
import type { Materials } from './materials';
import { WallSign } from './WallSign';

export function BuildingModel({
  materials: m,
  eligible,
  onFloor,
  onHover,
  interactive = true,
  pickable = true,
  blockId = 'A',
}: {
  materials: Materials;
  eligible: Set<string>;
  onFloor: (id: string) => void;
  onHover: (id: string | null) => void;
  interactive?: boolean;
  pickable?: boolean;
  blockId?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const batches = useMemo(() => {
    const storeys = floors.slice(0, blockId === 'B' ? 9 : blockId === 'C' ? 8 : floors.length);
    const roofDrop = (floors.length - storeys.length) * building.floorHeight;
    const stone: Part[] = [],
      bronze: Part[] = [],
      fabric: Part[] = [],
      room: Part[] = [],
      lamp: Part[] = [],
      coping: Part[] = [],
      metal: Part[] = [],
      dark: Part[] = [],
      glass: Part[] = [],
      localGlass: Part[] = [],
      wood: Part[] = [];

    const add = (
      list: Part[],
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color?: string,
    ) => list.push({ position: [x, y > 46 ? y - roofDrop : y, z], size: [w, h, d], color });
    for (let side = 0; side < 4; side++) {
      const angle = (side * Math.PI) / 2,
        half = side % 2 ? 11.4 : 13.4,
        count = side % 2 ? 7 : 6,
        step = side % 2 ? 26.8 / 7 : 3.8;
      const put = (
        list: Part[],
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        color?: string,
      ) => {
        list.push({
          position: [
            x * Math.cos(angle) + z * Math.sin(angle),
            y,
            -x * Math.sin(angle) + z * Math.cos(angle),
          ],
          size: [w, h, d],
          rotation: [0, angle, 0],
          color,
        });
      };
      storeys.forEach((f, fi) => {
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * step,
            y = f.elevation,
            balcony = i === 1 || i === count - 2;
          const unit =
            f.unitIds[
              side === 0
                ? i < count / 2
                  ? 3
                  : 2
                : side === 2
                  ? i < count / 2
                    ? 1
                    : 0
                  : side === 1
                    ? i < count / 2
                      ? 2
                      : 1
                    : i < count / 2
                      ? 0
                      : 3
            ];
          const match = eligible.has(unit);
          put(balcony ? dark : stone, x, y + 1.8, half - 0.12, step - 0.035, 3.56, 0.32);
          // The window sits in a deep reveal; jambs and projecting balcony wings cast real shadows.
          put(room, x, y + 1.76, half + 0.06, 2.42, 2.25, 0.12, match ? '#ffffff' : '#2b3436');
          put(
            interactive && side === 0 ? localGlass : glass,
            x,
            y + 1.76,
            half + 0.22,
            2.38,
            2.21,
            0.065,
            match ? ((fi + side + i) % 5 === 0 ? '#cdd7d7' : '#ffffff') : '#4c5750',
          );
          for (const dx of [-1.27, 0, 1.27])
            put(metal, x + dx, y + 1.76, half + 0.28, 0.065, 2.38, 0.16);
          for (const dy of [0.57, 2.95]) put(metal, x, y + dy, half + 0.27, 2.6, 0.065, 0.17);
          put(balcony ? dark : stone, x - 1.48, y + 1.78, half + 0.32, 0.28, 2.7, 0.64);
          put(balcony ? dark : stone, x + 1.48, y + 1.78, half + 0.32, 0.28, 2.7, 0.64);
          put(balcony ? dark : stone, x, y + 3.18, half + 0.26, step - 0.035, 0.4, 0.6);
          put(balcony ? dark : stone, x, y + 0.3, half + 0.26, step - 0.035, 0.4, 0.6);
          if (!balcony) {
            put(metal, x, y + 0.505, half + 0.39, 2.66, 0.042, 0.44);
            if (i === 0 || i === count - 1) {
              const sign = i === 0 ? -1 : 1;
              put(stone, x + sign * 1.71, y + 1.8, half + 0.42, 0.35, 3.6, 0.79);
              put(bronze, x + sign * 1.49, y + 1.8, half + 0.68, 0.064, 3.6, 0.094);
            }
          }
          if (balcony) {
            put(dark, x, y + 0.06, half + 0.89, 3.35, 0.19, 1.9);
            put(dark, x - 1.63, y + 1.6, half + 0.88, 0.16, 3.1, 1.9);
            put(dark, x + 1.63, y + 1.6, half + 0.88, 0.16, 3.1, 1.9);
            for (const sign of [-1, 1]) {
              put(bronze, x + sign * 1.63, y + 1.8, half + 1.845, 0.08, 3.58, 0.052);
              put(dark, x + sign * 1.63, y + 3.36, half + 0.88, 0.16, 0.49, 1.9);
            }
            put(bronze, x, y + 1.13, half + 1.83, 3.24, 0.075, 0.075);
            put(metal, x, y + 0.22, half + 1.83, 3.24, 0.06, 0.06);
            for (let bar = 0; bar < 10; bar++)
              put(metal, x - 1.54 + bar * 0.34, y + 0.68, half + 1.83, 0.028, 0.92, 0.028);
            if ((fi + i) % 4 === 0) {
              put(dark, x + 0.7, y + 0.43, half + 1.12, 0.65, 0.65, 0.4);
              put(wood, x + 0.7, y + 0.79, half + 1.12, 0.56, 0.12, 0.34, '#6c8055');
            }
          }
        }
        put(dark, 0, f.elevation + 3.52, half + 0.18, count * step, 0.045, 0.06);
      });
    }
    // Stone podium with glazing, vertical joints, double entrance and timber soffit.
    add(stone, 0, 1.55, 0, 27.8, 3.1, 29.8);
    const slabBottom = 3.08;
    const slabTop = building.podiumHeight + 0.07;
    add(coping, 0, (slabBottom + slabTop) / 2, 0, 28.06, slabTop - slabBottom, 30.06);
    // An opaque backing also closes the thin joints between the facade modules at grazing angles.
    const towerHeight = storeys.length * building.floorHeight + 0.04;
    add(stone, 0, building.podiumHeight + towerHeight / 2, 0, 22.48, towerHeight, 26.48);
    add(dark, 0, 1.4, 15.02, 18, 2.8, 0.16);
    for (const dx of [-2.96, 2.96]) {
      add(bronze, dx, 1.56, 15.31, 0.072, 2.96, 0.18);
      add(lamp, dx, 1.86, 15.413, 0.042, 1.24, 0.032);
    }
    for (let x = -8; x <= 8; x += 2) {
      if (interactive && Math.abs(x) > 2) continue;
      add(interactive ? localGlass : glass, x, 1.45, 15.16, 1.87, 2.55, 0.08);
      add(room, x, 1.45, 15.113, 1.91, 2.55, 0.012);
      add(bronze, x, 2.37, 15.235, 1.97, 0.045, 0.075);
      add(metal, x - 1, 1.45, 15.23, 0.065, 2.75, 0.15);
    }
    for (const side of [-1, 1]) {
      add(coping, side * 13.91, 0.25, 0, 0.11, 0.34, 29.8);
      for (const z of [-10.8, -5.4, 0, 5.4, 10.8]) {
        add(dark, side * 13.94, 1.65, z, 0.16, 1.91, 3.46);
        add(glass, side * 14.032, 1.65, z, 0.04, 1.76, 3.27);
        add(metal, side * 14.066, 1.65, z, 0.1, 1.84, 0.065);
        add(coping, side * 14.08, 0.72, z, 0.31, 0.095, 3.54);
      }
      for (const x of [4.4, 9.9]) {
        add(dark, x * side, 1.65, -14.95, 3.72, 1.85, 0.14);
        add(glass, x * side, 1.65, -15.037, 3.52, 1.71, 0.04);
        add(metal, x * side, 1.65, -15.07, 0.065, 1.79, 0.1);
        add(coping, x * side, 0.73, -15.07, 3.8, 0.095, 0.31);
      }
    }
    add(coping, 0, 3.31, 16.25, 18.3, 0.28, 3.6);
    for (let i = 0; i < 14; i++) add(coping, (i - 6.5) * 1.303, 3.465, 16.25, 1.281, 0.031, 3.55);
    add(bronze, 0, 3.405, 18.049, 18.3, 0.064, 0.1);
    add(metal, 0, 3.19, 18.049, 18.3, 0.046, 0.1);
    add(metal, 0, 3.311, 18.056, 5.7, 0.51, 0.085);
    for (let i = 0; i < 76; i++) add(wood, (i - 37.5) * 0.233, 3.135, 16.54, 0.212, 0.07, 2.98);
    for (const x of [-8.5, 8.5]) add(metal, x, 1.55, 17.4, 0.12, 3.1, 0.12);
    add(metal, 0, 1.4, 15.34, 0.08, 2.8, 0.12);
    for (const x of [-0.8, 0.8]) add(metal, x, 1.35, 15.4, 0.035, 0.55, 0.06);
    for (let y = 0.12; y < 3; y += 0.8) add(dark, 0, y, 15.0, 27.6, 0.018, 0.025);
    // Recessed bronze trims and integrated soffit strips at the two arrival levels.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++)
        add(wood, side * (9.42 + i * 0.421), 1.58, 14.978, 0.105, 2.96, 0.2);
      add(bronze, side * 6.02, 3.24, 18.11, 6.19, 0.049, 0.06);
      add(lamp, side * 5.46, 3.082, 17.46, 6.0, 0.038, 0.052);
      add(metal, side * 13.99, 3.09, 0, 0.144, 0.15, 29.9);
      add(metal, 0, 3.082, side * 14.98, 28, 0.135, 0.12);
      add(metal, 0, 47.83, side * 13.7, 24.3, 0.125, 0.47);
      add(metal, side * 11.88, 47.83, 0, 0.5, 0.125, 27.4);
      add(bronze, 0, 46.59, side * 13.97, 24, 0.095, 0.15);
    }
    add(stone, 0, 46.8, 0, 24, 0.35, 28.1);
    add(stone, 0, 47.35, 13.7, 24, 0.85, 0.25);
    add(stone, 0, 47.35, -13.7, 24, 0.85, 0.25);
    add(stone, 11.85, 47.35, 0, 0.25, 0.85, 27.5);
    add(stone, -11.85, 47.35, 0, 0.25, 0.85, 27.5);
    add(dark, 4, 48.1, -3, 7, 2.3, 10);
    add(stone, 4, 49.3, -3, 7.6, 0.2, 10.6);
    // Separate pavers and deck boards keep material scale readable above the canopy.
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 19; j++) {
        const x = (i - 7.5) * 1.46,
          z = (j - 9) * 1.42;
        add(
          coping,
          x,
          46.993,
          z,
          1.448,
          0.032,
          1.408,
          (i * 13 + j * 7) % 5 ? '#edece7' : '#e1dfd8',
        );
      }
    for (let i = 0; i < 52; i++) add(wood, -5, 47.05, -4.38 + i * 0.25, 10, 0.09, 0.241);
    for (let i = 0; i < 15; i++) add(wood, 0.75 + i * 0.46, 48.09, 2.08, 0.137, 2.12, 0.16);
    add(metal, 4, 48.1, 2.17, 2.25, 2.2, 0.11);
    for (const side of [-1, 1]) {
      add(glass, 4 + side * 0.536, 48.06, 2.25, 1.01, 2.03, 0.05);
      add(bronze, 4 + side * 0.11, 48.05, 2.31, 0.034, 0.48, 0.07);
      add(lamp, 4 + side * 1.41, 48.46, 2.24, 0.084, 0.48, 0.08);
    }
    add(bronze, 4, 49.19, 2.46, 7.35, 0.105, 1.24);
    for (let i = 0; i < 7; i++) {
      add(coping, 8.9, 47.28, -9 + i * 3, 1.36, 0.56, 2.96);
      add(dark, 8.9, 47.57, -9 + i * 3, 1.18, 0.052, 2.79);
    }
    add(coping, -4.52, 47.23, 11.68, 12.5, 0.52, 1.34);
    add(dark, -4.52, 47.49, 11.68, 12.21, 0.048, 1.12);
    for (const z of [-2.95, 7.02]) add(lamp, -5, 49.21, z, 8.84, 0.032, 0.072);
    for (let i = 0; i < 9; i++) add(metal, -9.4 + i * 1.1, 49.4, 2, 0.1, 0.18, 10.5);
    for (const z of [-3, 7]) add(metal, -5, 49.34, z, 9.2, 0.2, 0.18);
    add(stone, -6, 47.25, -10, 9, 0.5, 1.1);
    add(wood, -6, 47.52, -10, 8.7, 0.035, 0.85, '#4d4b31');
    for (const x of [-9.4, -0.6]) for (const z of [-3, 7]) add(metal, x, 48.15, z, 0.12, 2.6, 0.12);
    for (const z of [-1, 3, 6]) {
      add(wood, -5, 47.9, z, 4, 0.16, 1.2);
      for (const dx of [-1.55, 1.55]) {
        add(bronze, -5 + dx, 48.1, z, 0.225, 0.245, 0.225);
        add(lamp, -5 + dx, 48.3, z, 0.192, 0.196, 0.192);
      }
      for (const x of [-6.4, -3.6]) add(metal, x, 47.45, z, 0.08, 0.85, 0.7);
    }
    // Terrace seating, planted containers and timber screen to the lift pavilion.
    for (let i = 0; i < 29; i++) add(wood, 0.39, 48.08, -7.85 + i * 0.34, 0.14, 2.19, 0.15);
    for (const z of [-1, 3, 6])
      for (const side of [-1, 1]) {
        add(wood, -5, 47.54, z + side * 0.99, 3.72, 0.105, 0.43);
        add(fabric, -5, 47.63, z + side * 0.99, 3.64, 0.09, 0.4);
        for (const x of [-6.55, -3.45]) add(metal, x, 47.275, z + side * 0.99, 0.083, 0.44, 0.39);
      }
    for (const z of [-8, 9]) add(coping, -8, 47.23, z, 1.85, 0.52, 1.85);
    return { stone, coping, metal, dark, glass, localGlass, room, wood, bronze, lamp, fabric };
  }, [eligible, interactive, blockId]);
  return (
    <group>
      {(Object.keys(batches) as (keyof typeof batches)[])
        .filter((key) => batches[key].length)
        .map((key) => (
          <Batch
            key={key}
            parts={batches[key]}
            material={
              key === 'stone'
                ? m.cladding
                : key === 'dark'
                  ? m.graphite
                  : key === 'coping'
                    ? m.castStone
                    : key === 'glass'
                      ? m.facadeGlass
                      : m[key]
            }
            shadow={key !== 'glass' && key !== 'localGlass' && key !== 'room' && key !== 'lamp'}
          />
        ))}
      {interactive &&
        pickable &&
        floors.map((f) => (
          <mesh
            key={f.id}
            position={[0, f.elevation + 1.8, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHover(f.id);
              onHover(f.id);
            }}
            onPointerOut={() => {
              setHover(null);
              onHover(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta <= 4) onFloor(f.id);
            }}
          >
            <boxGeometry args={[27.2, 3.52, 31.2]} />
            <meshBasicMaterial
              color="#bdd4b1"
              transparent
              opacity={hover === f.id ? 0.16 : 0.001}
              depthWrite={false}
            />
          </mesh>
        ))}
      <WallSign
        text={`ASTER HOUSE   /   ${blockId}`}
        position={[0, 3.311, 18.115]}
        width={5.5}
        height={0.44}
        materials={m}
        serif
      />
      {interactive && <EntranceFrontage materials={m} />}
      <Solid position={[0, 0.125, 15.94]} size={[9, 0.25, 1.9]} material={m.castStone} />
    </group>
  );
}
