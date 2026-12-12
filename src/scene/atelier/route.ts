import { furniture, partitions, facade } from '../../data/atelier';
import { floorById, type Unit } from '../../data/catalog';
import type { Route } from '../Walk';

export const seats = [4.63, 6.29];
const solid = [
  ...Object.values(furniture),
  ...seats.map((z) => [5.02, z, 0.57, 0.52]),
  [0.275, 3.73, 0.38, 0.6],
  [6.51, 0.62, 0.55, 0.55],
  [6.59, 3.93, 0.39, 0.39],
  [2.94, 0.57, 0.325, 0.325],
];
export function clear(x: number, z: number) {
  const r = 0.195;
  return (
    x > 0.29 &&
    x < 6.71 &&
    z > 0.29 &&
    z < 7.71 &&
    !partitions.some(
      ([a, b, c, d]) =>
        x > a - r - 0.06 && x < c + r + 0.06 && z > b - r - 0.06 && z < d + r + 0.06,
    ) &&
    !solid.some(([cx, cz, w, h]) => Math.abs(cx - x) < w / 2 + r && Math.abs(cz - z) < h / 2 + r)
  );
}
export function step(x: number, z: number, dx: number, dz: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  for (let i = 0; i < n; i++) {
    if (clear(x + dx / n, z)) x += dx / n;
    if (clear(x, z + dz / n)) z += dz / n;
  }
  return { x, z };
}
export function routeFor(unit: Unit): Route {
  const { x, z, rotationY: rotation } = unit.placement;
  const y = floorById[unit.floorId].elevation + 0.24;
  const { left, right, south } = facade(unit);
  const win = south ? left : right;
  return {
    origin: { x, y, z, rotation },
    step,
    fov: 68,
    eye: 1.48,
    stops: [
      { x: 3.72, z: 4.96, yaw: 0.54, pitch: -0.165 },
      { x: 3.81, z: 3.77, yaw: 2.49, pitch: -0.17 },
      { x: 2.96, z: 1.04, yaw: -2.54, pitch: -0.24 },
      { x: 2.69, z: 6.49, yaw: -2.056, pitch: -0.22 },
      {
        x: win + (south ? -0.46 : 0.46),
        z: 0.315,
        yaw: south ? 0.084 : -0.065,
        pitch: -Math.max(0.36, Math.min(0.83, Math.atan((y + 1.48) / 29))),
      },
    ],
  };
}
