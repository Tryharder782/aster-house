import {
  benches,
  groveLights,
  walks,
  reflectingPool,
  gardenCourt,
  pergola,
} from '../data/courtyard';
import { site } from '../data/site';

// Eye positions lie on the continuous walk network. Yaw 0 faces north (-Z).
export const walkStops = [
  { name: 'Lobby', x: -1.15, z: 26.9, yaw: 0.1, pitch: 0.115 },
  { name: 'Garden', x: -27.81, z: 5.2, yaw: -1.035, pitch: 0.025 },
  { name: 'Playground', x: -42, z: 31.55, yaw: 0.045, pitch: 0.01 },
  { name: 'Promenade', x: 10.6, z: 32.5, yaw: -1.56, pitch: 0.025 },
  { name: 'Arrival', x: 16.91, z: 53.9, yaw: 0, pitch: 0.045 },
] as const;

const paths = Object.values(walks);
const circle = (x: number, z: number, r: number) => (a: number, b: number) =>
  (a - x) ** 2 + (b - z) ** 2 < r * r;
function rect(x: number, z: number, w: number, d: number) {
  return (a: number, b: number) => Math.abs(x - a) < w / 2 + 0.29 && Math.abs(z - b) < d / 2 + 0.29;
}
const obstacles = [
  rect(0, 15, 28, 6.95),
  rect(reflectingPool.x, reflectingPool.z, reflectingPool.width, reflectingPool.depth),
  circle(gardenCourt.x, gardenCourt.z, gardenCourt.planterRadius + 0.36),
  ...benches.map(([x, z, angle, width]) =>
    Math.abs(Math.cos(angle)) > 0.5 ? rect(x, z, width, 0.82) : rect(x, z, 0.82, width),
  ),
  ...[-1, 1].flatMap((s) => [
    rect(pergola.x, pergola.z + 2.58 * s, 5.6, 0.91),
    rect(s * 6.8, 19.45, 2.31, 1.12),
    ...[-1, 1].map((l) => circle(pergola.x + s * 4.7, pergola.z + l * 3.8, 0.43)),
  ]),
  ...site.residents.map(({ x, z }) => circle(x, z, 0.65)),
  ...groveLights.map(({ x, z }) => circle(x, z, 0.38)),
  circle(-11.3, 19.3, 1.65),
  circle(-7.6, 21.9, 1.65),
  circle(-25, 35, 0.38),
  circle(6, 35, 0.38),
  circle(-19, -11, 0.48),
  circle(15.6, 28, 0.38),
];
const onPath = (x: number, z: number) =>
  paths.some((p) => x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ);
export function walkable(x: number, z: number) {
  return (
    onPath(x - 0.26, z) &&
    onPath(x + 0.26, z) &&
    onPath(x, z - 0.26) &&
    onPath(x, z + 0.26) &&
    !obstacles.some((test) => test(x, z))
  );
}
// Resolve along the two axes separately, so a diagonal step slides along the kerb.
export function walkStep(x: number, z: number, dx: number, dz: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
  for (let i = 0; i < n; i++) {
    if (walkable(x + dx / n, z)) x += dx / n;
    if (walkable(x, z + dz / n)) z += dz / n;
  }
  return { x, z };
}
