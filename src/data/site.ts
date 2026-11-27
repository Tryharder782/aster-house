// Site dimensions are metres; context blocks have no selectable apartment data.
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
      scale: [0.84, 0.76, 0.84] as [number, number, number],
    },
    {
      id: 'C',
      position: [-62, 0, 25] as [number, number, number],
      scale: [0.84, 0.64, 0.84] as [number, number, number],
    },
  ],
  cars: [
    { x: 22, z: -16, color: '#e6e4dc' },
    { x: 22, z: -6, color: '#405c67' },
    { x: 22, z: 9, color: '#8d514b' },
    { x: 22, z: 19, color: '#3a4245' },
    { x: 22, z: 34, color: '#d1d4d1' },
    { x: 22, z: 39, color: '#b9ad8d' },
  ],
  residents: [
    { x: -43.05, z: 25.85, angle: 1.0, coat: '#728a7a', scale: 1 },
    { x: -41.85, z: 25.5, angle: 0.75, coat: '#ae7f61', scale: 0.72 },
    { x: -44.2, z: -9.4, angle: 1.7, coat: '#b3aa91', scale: 1.03 },
    { x: 1.4, z: 27.8, angle: -0.3, coat: '#496578', scale: 0.98 },
    { x: 17.25, z: 49.5, angle: -1.1, coat: '#434b4d', scale: 1 },
  ],
};

// Hard surfaces of the site outside the garden paths. Used for both paving and lawn cutouts.
export const sitePaving = [
  { x: 28.25, z: 3.25, width: 17.5, depth: 105, y: 0.065, finish: 'asphalt' },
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
