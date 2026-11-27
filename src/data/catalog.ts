export type Availability = 'available' | 'reserved' | 'sold';
export type Point2 = [number, number];
export type UnitType = {
  id: string;
  name: string;
  bedrooms: 1 | 2 | 3;
  areaM2: number;
  footprint: Point2[];
  rooms: { id: string; label: string; polygon: Point2[] }[];
};
export type Unit = {
  id: string;
  floorId: string;
  typeId: string;
  samplePriceUsd: number;
  availability: Availability;
  placement: { x: number; z: number; rotationY: number };
};
export type Floor = {
  id: string;
  number: number;
  layoutTypeId: string;
  elevation: number;
  unitIds: string[];
};
const rect = (x: number, z: number, w: number, d: number): Point2[] => [
  [x, z],
  [x + w, z],
  [x + w, z + d],
  [x, z + d],
];

// All coordinates are metres. Both SVG plans and 3D geometry consume these polygons.
export const unitTypes: UnitType[] = [
  {
    id: 'one',
    name: 'The Atelier',
    bedrooms: 1,
    areaM2: 56,
    footprint: rect(0, 0, 7, 8),
    rooms: [
      { id: 'living', label: 'Living / kitchen', polygon: rect(0, 0, 7, 4.5) },
      { id: 'bed', label: 'Bedroom', polygon: rect(0, 4.5, 4.5, 3.5) },
      { id: 'bath', label: 'Bath / entry', polygon: rect(4.5, 4.5, 2.5, 3.5) },
    ],
  },
  {
    id: 'two',
    name: 'The Residence',
    bedrooms: 2,
    areaM2: 84,
    footprint: [
      [0, 0],
      [10, 0],
      [10, 6],
      [8, 6],
      [8, 9],
      [0, 9],
    ],
    rooms: [
      { id: 'living', label: 'Living / kitchen', polygon: rect(0, 0, 10, 4) },
      { id: 'bed1', label: 'Bedroom 1', polygon: rect(0, 4, 4, 5) },
      { id: 'bed2', label: 'Bedroom 2', polygon: rect(4, 4, 4, 5) },
      { id: 'bath', label: 'Bath / entry', polygon: rect(8, 4, 2, 2) },
    ],
  },
  {
    id: 'three',
    name: 'The Panorama',
    bedrooms: 3,
    areaM2: 112,
    footprint: [
      [0, 0],
      [10, 0],
      [10, 10],
      [6, 10],
      [6, 12],
      [0, 12],
    ],
    rooms: [
      { id: 'living', label: 'Living / kitchen', polygon: rect(0, 0, 10, 5) },
      { id: 'bed1', label: 'Bedroom 1', polygon: rect(0, 5, 3, 5) },
      { id: 'bed2', label: 'Bedroom 2', polygon: rect(3, 5, 3, 5) },
      { id: 'bed3', label: 'Bedroom 3', polygon: rect(6, 5, 4, 5) },
      { id: 'bath', label: 'Bath / entry', polygon: rect(0, 10, 6, 2) },
    ],
  },
];
export const floorLayouts = [
  { id: 'garden', typeIds: ['two', 'one', 'three', 'two'] },
  { id: 'sky', typeIds: ['three', 'two', 'one', 'two'] },
];
export const building = {
  name: 'Aster House',
  subtitle: 'A quieter perspective.',
  floorCount: 12,
  floorHeight: 3.6,
  podiumHeight: 3.4,
  width: 22.8,
  depth: 26.8,
  commonArea: rect(-1, -13, 2, 26),
};
export const commonFacilities = {
  lobby: rect(-7.6, 0.1, 6.6, 3.8),
  stairs: rect(-7.3, 0.3, 2.8, 3.4),
  lifts: [rect(-3.6, 0.3, 2.2, 1.55), rect(-3.6, 2.15, 2.2, 1.55)],
};
const placements = [
  { x: -11, z: -13, rotationY: 0 },
  { x: 1, z: -13, rotationY: 0 },
  { x: 11, z: 13, rotationY: Math.PI },
  { x: -1, z: 13, rotationY: Math.PI },
];
const pad = (n: number) => String(n).padStart(2, '0');
export const floors: Floor[] = Array.from({ length: building.floorCount }, (_, i) => ({
  id: `F${pad(i + 1)}`,
  number: i + 1,
  layoutTypeId: floorLayouts[i % 2].id,
  elevation: building.podiumHeight + i * building.floorHeight,
  unitIds: placements.map((_, j) => `F${pad(i + 1)}-U${pad(j + 1)}`),
}));
export const units: Unit[] = floors.flatMap((floor, i) =>
  floor.unitIds.map((id, j) => {
    const typeId = floorLayouts[i % 2].typeIds[j];
    return {
      id,
      floorId: floor.id,
      typeId,
      samplePriceUsd:
        { one: 360000, two: 540000, three: 720000 }[typeId as 'one' | 'two' | 'three'] +
        i * 12500 +
        j * 7500,
      availability:
        (i * 4 + j) % 9 === 0 ? 'sold' : (i * 4 + j) % 5 === 0 ? 'reserved' : 'available',
      placement: placements[j],
    };
  }),
);
export const unitById = Object.fromEntries(units.map((u) => [u.id, u])) as Record<string, Unit>;
export const floorById = Object.fromEntries(floors.map((f) => [f.id, f])) as Record<string, Floor>;
export const typeById = Object.fromEntries(unitTypes.map((t) => [t.id, t])) as Record<
  string,
  UnitType
>;
export const amenities = [
  {
    id: 'terrace',
    name: 'The Sky Terrace',
    tag: 'Above it all',
    location: 'Roof · Level 13',
    position: [-5, 48, 2] as [number, number, number],
    description:
      'An open-air retreat framed by planting, with a shared table and long views. A little room to slow down.',
    kind: 'terrace',
  },
  {
    id: 'fitness',
    name: 'The Movement Studio',
    tag: 'Space to reset',
    location: 'Podium · Ground level',
    position: [7, 2.8, 12] as [number, number, number],
    description:
      'A light-filled studio overlooking the garden. A considered space for stretching, movement and everyday rituals.',
    kind: 'fitness',
  },
  {
    id: 'courtyard',
    name: 'The Garden Court',
    tag: 'Grounded in green',
    location: 'West courtyard',
    position: [-29, 1.2, 3] as [number, number, number],
    description:
      'A sheltered courtyard with native-inspired planting and shaded seating, connecting the entrance to a quieter outdoors.',
    kind: 'courtyard',
  },
];
