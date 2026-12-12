import type { Point2, Unit, UnitType } from './catalog';

// Metres from the window corner. Entrance and dining share an open floor.
export const atelierRooms: UnitType['rooms'] = [
  {
    id: 'living',
    label: 'Living / kitchen',
    polygon: [
      [3.32, 0],
      [7, 0],
      [7, 8],
      [4.3, 8],
      [4.3, 4.35],
      [3.32, 4.35],
    ],
  },
  {
    id: 'bed',
    label: 'Bedroom',
    polygon: [
      [0, 0],
      [3.32, 0],
      [3.32, 4.35],
      [0, 4.35],
    ],
  },
  {
    id: 'hall',
    label: 'Entry',
    polygon: [
      [0, 4.35],
      [4.3, 4.35],
      [4.3, 8],
      [2.45, 8],
      [2.45, 5.6],
      [0, 5.6],
    ],
  },
  {
    id: 'bath',
    label: 'Bath',
    polygon: [
      [0, 5.6],
      [2.45, 5.6],
      [2.45, 8],
      [0, 8],
    ],
  },
];
export const doors = {
  bedroom: { x: 2.74, z: 4.35, width: 0.94 },
  bath: { x: 2.45, z: 6.59, width: 0.94 },
  entry: { x: 3.48, z: 8, width: 1.04 },
};
export type Line = [number, number, number, number];
export const partitions: Line[] = [
  [3.32, 0, 3.32, 4.35],
  [0, 4.35, doors.bedroom.x - doors.bedroom.width / 2, 4.35],
  [doors.bedroom.x + doors.bedroom.width / 2, 4.35, 3.32, 4.35],
  [0, 5.6, 2.45, 5.6],
  [2.45, 5.6, 2.45, doors.bath.z - doors.bath.width / 2],
  [2.45, doors.bath.z + doors.bath.width / 2, 2.45, 8],
  [0, 8, doors.entry.x - doors.entry.width / 2, 8],
  [doors.entry.x + doors.entry.width / 2, 8, 7, 8],
];
export function facade(unit: Unit) {
  const south = unit.placement.rotationY !== 0;
  // Facade centres at ±1.9, ±5.7, ±9.5 on the 3.8 m grid.
  const left = south ? unit.placement.x - 9.5 : 5.7 - unit.placement.x;
  return {
    south,
    left,
    right: left + 3.8,
    balcony: south ? left + 3.8 : left,
    side: south ? 0 : 7,
    sideZ: 13 - (3 * 26.8) / 7,
  };
}
export function envelope(unit: Unit) {
  const { left, right, side, sideZ } = facade(unit);
  const walls: Line[] = [
    ...partitions,
    [0, 0, left - 1.19, 0],
    [left + 1.19, 0, right - 1.19, 0],
    [right + 1.19, 0, 7, 0],
    [side, 0, side, sideZ - 1.19],
    [side, sideZ + 1.19, side, 8],
    [7 - side, 0, 7 - side, 8],
  ];
  const windows: Line[] = [
    [left - 1.19, 0, left + 1.19, 0],
    [right - 1.19, 0, right + 1.19, 0],
    [side, sideZ - 1.19, side, sideZ + 1.19],
  ];
  return { walls, windows };
}
export function hallLink(unit: Unit): Point2[] {
  const end = unit.placement.x + Math.cos(unit.placement.rotationY) * doors.entry.x + 1;
  const z = unit.placement.z + Math.cos(unit.placement.rotationY) * 8;
  const inside = z - Math.sign(z) * 1.6;
  return [
    [1, z],
    [end, z],
    [end, inside],
    [1, inside],
  ];
}
// Furniture bounds shared by the cutaway, SVG and collision tests.
export const furniture = {
  bed: [1.34, 3.05, 1.72, 2.14],
  sofa: [6.38, 2.32, 1, 2.78],
  console: [3.62, 2.05, 0.42, 2.24],
  coffee: [5.04, 2.17, 0.85, 1.24],
  table: [5.02, 5.46, 1.15, 1.15],
  kitchen: [6.63, 6.02, 0.68, 3.78],
  pantry: [5.31, 7.66, 1.96, 0.56],
  wardrobe: [1.12, 5.27, 2.04, 0.54],
  shower: [0.57, 6.8, 0.92, 2.18],
  basin: [1.77, 7.66, 1.12, 0.5],
  wc: [1.65, 6.03, 0.4, 0.62],
} satisfies Record<string, [number, number, number, number]>;
export const views = ['Overview', 'Living', 'Kitchen', 'Bedroom', 'Bath', 'Window'] as const;
export type RoomView = (typeof views)[number];
