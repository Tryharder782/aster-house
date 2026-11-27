// Metres in the scene's X/Z plane. Rectangles meet to form a continuous walking surface.
export const walks = {
  arrival: { minX: 15.6, maxX: 18.3, minZ: 30, maxZ: 55.8 },
  crossing: { minX: 18.3, maxX: 19.5, minZ: 41.6, maxZ: 44.4 },
  promenade: { minX: -51.5, maxX: 15.6, minZ: 30, maxZ: 35 },
  entrance: { minX: -4, maxX: 4, minZ: 20.5, maxZ: 30 },
  apron: { minX: -14, maxX: 14, minZ: 14.9, maxZ: 24 },
  court: { minX: -29.5, maxX: -12.5, minZ: 26.5, maxZ: 38.5 },
  gardenWalk: { minX: -29.5, maxX: -26, minZ: -11, maxZ: 26.5 },
  pavilion: { minX: -42, maxX: -29.5, minZ: -8, maxZ: 1 },
  northEntry: { minX: -65, maxX: -29.5, minZ: -11, maxZ: -8 },
  westEntry: { minX: -66, maxX: -48, minZ: 39.5, maxZ: 44 },
  westWalk: { minX: -51.5, maxX: -48, minZ: 35, maxZ: 39.5 },
  playEntry: { minX: -43.6, maxX: -40.4, minZ: 23.5, maxZ: 30 },
  playSeats: { minX: -34.5, maxX: -29.5, minZ: 13.8, maxZ: 19.2 },
} as const;

export const playOpening = [-1.6, 1.6] as const;
export const gardenCourt = { x: -21, z: 35.9, planterRadius: 1.85 } as const;
export const pergola = { x: -36, z: -3.5 } as const;

// Plant beds outline the public route and leave crossings and door axes open.
export const plantingBeds = [
  { x: -37, z: 36.5, width: 11, depth: 1.55 },
  { x: -39.5, z: 28.65, width: 1.95, depth: 1.35 },
  { x: -34.7, z: 27.5, width: 6.3, depth: 1.8 },
  { x: -15.1, z: 27.5, width: 4.25, depth: 1.65 },
  { x: -8, z: 36.35, width: 7.8, depth: 1.6 },
  { x: 8.3, z: 28.35, width: 6.2, depth: 1.6 },
  { x: -37, z: 2.45, width: 8.9, depth: 1.65 },
  { x: -35, z: -13.1, width: 10.6, depth: 1.8 },
  { x: -33.9, z: 21.2, width: 1.0, depth: 2.45 },
] as const;
