// Metres in the scene's X/Z plane. Rectangles meet to form a continuous walking surface.
export const walks = {
  arrival: { minX: 15.6, maxX: 18.3, minZ: 30, maxZ: 55.8 },
  crossing: { minX: 18.3, maxX: 19.5, minZ: 41.6, maxZ: 44.4 },
  promenade: { minX: -51.5, maxX: 15.6, minZ: 30, maxZ: 35 },
  groveWalk: { minX: -3.4, maxX: 0, minZ: 35, maxZ: 46.5 },
  groveCourt: { minX: -8.1, maxX: 5.1, minZ: 43.5, maxZ: 47.8 },
  entrance: { minX: -4, maxX: 4, minZ: 20.5, maxZ: 30 },
  apron: { minX: -14, maxX: 14, minZ: 14.9, maxZ: 24 },
  court: { minX: -29.5, maxX: -12.5, minZ: 26.5, maxZ: 38.5 },
  gardenWalk: { minX: -29.5, maxX: -26, minZ: -11, maxZ: 26.5 },
  pavilion: { minX: -42, maxX: -29.5, minZ: -8, maxZ: 1 },
  poolTerrace: { minX: -42, maxX: -29.5, minZ: 1, maxZ: 4.28 },
  northEntry: { minX: -65, maxX: -29.5, minZ: -11, maxZ: -8 },
  westEntry: { minX: -66, maxX: -48, minZ: 39.5, maxZ: 44 },
  westWalk: { minX: -51.5, maxX: -48, minZ: 35, maxZ: 39.5 },
  playEntry: { minX: -43.6, maxX: -40.4, minZ: 23.5, maxZ: 30 },
  playSeats: { minX: -34.5, maxX: -29.5, minZ: 13.8, maxZ: 19.2 },
} as const;

export const playOpening = [-1.6, 1.6] as const;
export const gardenCourt = { x: -21, z: 35.9, planterRadius: 1.85 } as const;
export const pergola = { x: -36, z: -3.5 } as const;
export const reflectingPool = { x: -36.6, z: 2.55, width: 6.9, depth: 1.55 } as const;

export type PlantingIsland = {
  x: number;
  z: number;
  radiusX: number;
  radiusZ: number;
  hedge?: boolean;
};
export const plantingIslands: readonly PlantingIsland[] = [
  { x: -8.7, z: 40.9, radiusX: 4.1, radiusZ: 1.75 },
  { x: 5.15, z: 41.25, radiusX: 3.55, radiusZ: 1.7 },
  { x: -1.5, z: 51.25, radiusX: 8.8, radiusZ: 2.65 },
  { x: -21, z: 46.45, radiusX: 5.9, radiusZ: 3.4 },
  { x: -38, z: 46.9, radiusX: 8.35, radiusZ: 3.55 },
  { x: -31.5, z: 52.75, radiusX: 16, radiusZ: 1.19, hedge: true },
  { x: -69.5, z: 47.9, radiusX: 5.5, radiusZ: 2.65 },
  { x: -28.2, z: -30, radiusX: 6.0, radiusZ: 3.15 },
  { x: -4, z: -33, radiusX: 7.8, radiusZ: 3.2 },
] as const;

export function islandRadius(island: PlantingIsland, angle: number) {
  return 1 + 0.079 * Math.sin(angle * 3 + island.x) + 0.055 * Math.cos(angle * 5 + island.z);
}

export function isInPlantingIsland(island: PlantingIsland, x: number, z: number) {
  const dx = (x - island.x) / island.radiusX;
  const dz = (z - island.z) / island.radiusZ;
  return Math.hypot(dx, dz) <= islandRadius(island, Math.atan2(dz, dx));
}

export const groveLights = [
  ...[-4.54, 4.54].flatMap((x) => [
    { x, z: 24.55 },
    { x, z: 29.48 },
  ]),
  { x: -3.64, z: 38.8 },
  { x: 0.24, z: 42.1 },
] as const;

export const benches: readonly [x: number, z: number, angle: number, width: number][] = [
  [-32.3, 15, -Math.PI / 2, 2.6],
  [-32.3, 18, -Math.PI / 2, 2.6],
  [-24.6, 36.9, Math.PI / 2, 2.6],
  [-17.4, 36.9, -Math.PI / 2, 2.6],
  [-11.2, 22.35, 0, 2.6],
  [11.2, 22.35, 0, 2.6],
  [-59, 42.65, Math.PI, 2.6],
  [-30.45, reflectingPool.z, -Math.PI / 2, 2.15],
  [-5.9, 46.92, Math.PI, 2.8],
  [2.75, 46.92, Math.PI, 2.8],
];

export const flowerBeds = [
  { x: -5.02, z: 27, width: 1.43, depth: 3.84 },
  { x: 5.02, z: 27, width: 1.43, depth: 3.84 },
  { x: -32.6, z: 6.18, width: 3.05, depth: 1.86 },
  { x: 18.07, z: 6, width: 1.78, depth: 7.6 },
  { x: 18.07, z: -9, width: 1.78, depth: 7.6 },
  { x: 13.15, z: 48.4, width: 4.25, depth: 1.52 },
  { x: 12.2, z: 39.25, width: 5.9, depth: 1.65 },
  { x: -22.2, z: 2.6, width: 6.5, depth: 1.8 },
] as const;

// Plant beds outline the public route and leave crossings and door axes open.
export const plantingBeds = [
  { x: -37, z: 36.5, width: 11, depth: 1.55 },
  { x: -39.5, z: 28.65, width: 1.95, depth: 1.35 },
  { x: -34.7, z: 27.5, width: 6.3, depth: 1.8 },
  { x: -15.1, z: 27.5, width: 4.25, depth: 1.65 },
  { x: -8, z: 36.35, width: 7.8, depth: 1.6 },
  { x: 8.3, z: 28.35, width: 6.2, depth: 1.6 },
  { x: -35, z: -13.1, width: 10.6, depth: 1.8 },
  { x: -33.9, z: 21.2, width: 1.0, depth: 2.45 },
] as const;
