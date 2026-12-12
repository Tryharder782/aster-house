// Site dimensions are metres; context blocks have no selectable apartment data.
export const parkingLevel = 0.065;
export const site = {
  bounds: { minX: -82, maxX: 42, minZ: -49, maxZ: 55 },
  road: { x: 30, z: 2, width: 7, depth: 101 },
  playground: { x: -42, z: 14, width: 15, depth: 19 },
  gate: { x: 30, z: 55, width: 7.6 },
  guardhouse: { x: 22.1, z: 51.6, width: 4.2, depth: 4.6 },
  contextBlocks: [
    {
      id: 'B',
      position: [-62, 0, -26] as [number, number, number],
      scale: [0.84, 1, 0.84] as [number, number, number],
    },
    {
      id: 'C',
      position: [-62, 0, 25] as [number, number, number],
      scale: [0.84, 1, 0.84] as [number, number, number],
    },
  ],
  cars: [
    { x: 22.1, z: -16.75, color: '#f8f6ee', estate: true, reverse: false },
    { x: 22.1, z: -6.75, color: '#345465', estate: false, reverse: true },
    { x: 22.1, z: 8.25, color: '#912e2b', estate: false, reverse: false },
    { x: 22.1, z: 10.75, color: '#c3c5c2', estate: true, reverse: true },
    { x: 22.1, z: 18.25, color: '#303b40', estate: true, reverse: false },
    { x: 22.1, z: 33.25, color: '#f3f4ef', estate: false, reverse: false },
    { x: 22.1, z: 35.75, color: '#264c50', estate: true, reverse: true },
    { x: 22.1, z: 38.25, color: '#b3a08a', estate: true, reverse: false },
  ],
  residents: [
    { x: -43.05, z: 25.85, angle: 1.0, model: 'daniel' },
    { x: -41.85, z: 25.5, angle: 0.75, model: 'leo' },
    { x: -44.2, z: -9.4, angle: 1.7, model: 'daniel' },
    { x: 1.4, z: 27.8, angle: -0.3, model: 'sage' },
    { x: 16.15, z: 45.9, angle: -2.02, model: 'daniel' },
  ] as const,
};

// Full branch geometry at the garden boundary, with cheaper tree groups beyond the fence.
export const perimeterTrees = [
  [-73, -45, 10],
  [-61, -44, 9],
  [-36, -39, 12],
  [-15, -38, 9],
  [8, -33, 10],
  [16, -26, 7],
  [-61, 4, 8],
  [-54, 1, 9],
  [-53, 46, 8.1],
  [-27, 48, 8.4],
  [40.6, -25, 8.5],
  [40.6, -5, 8],
  [40.6, 14, 9],
  [40.6, 32, 8.7],
  [40.6, 46, 6],
].map(([x, z, h]) => ({
  p: [x, 0.035, z] as [number, number, number],
  h,
  r: h * 0.335,
  red: x === -27 || z === 14,
}));

// Hard surfaces of the site outside the garden paths. Used for both paving and lawn cutouts.
export const sitePaving = [
  { x: 28.25, z: 3.25, width: 17.5, depth: 105, y: parkingLevel, finish: 'asphalt' },
  { x: -20, z: 60, width: 151, depth: 9, y: 0.06, finish: 'asphalt' },
  { x: 38, z: 2, width: 2.2, depth: 102, y: 0.085, finish: 'paving' },
  ...site.contextBlocks.map(({ position: [x, , z] }) => ({
    x,
    z,
    width: 26,
    depth: 31,
    y: 0.075,
    finish: 'paving' as const,
  })),
] as const;
