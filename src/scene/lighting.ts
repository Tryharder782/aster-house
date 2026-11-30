import { groveLights } from '../data/courtyard';

export type TimeOfDay = 'day' | 'evening';

export const interiorLighting = {
  horizon: '#cfdfeb',
  ambient: 0.16,
  hemisphere: 0.6,
  environment: 0.65,
  skyLight: '#d9e8f3',
  groundLight: '#66744f',
  sun: '#fff5e5',
  sunIntensity: 3,
  sunX: -71.4,
  sunHeight: 110.5,
  sunZ: 81.6,
  exposure: 1.1,
} as const;

export const lighting = {
  day: {
    horizon: '#c4e5fa',
    zenith: '#378fd6',
    fog: '#d7e3e9',
    sun: '#fff2d8',
    sunIntensity: 3.65,
    sunX: 67,
    sunHeight: 115,
    sunZ: 84,
    ambient: 0.1,
    hemisphere: 0.94,
    environment: 1.15,
    skyLight: '#e3f1ff',
    groundLight: '#c0b69b',
    exposure: 1.16,
  },
  evening: {
    horizon: '#d3b0a1',
    zenith: '#46597d',
    fog: '#b6bdca',
    sun: '#ffc39a',
    sunIntensity: 1.22,
    sunX: -88,
    sunHeight: 24,
    sunZ: 68,
    ambient: 0.055,
    hemisphere: 0.45,
    environment: 0.34,
    skyLight: '#a9c4ee',
    groundLight: '#766957',
    exposure: 1.04,
  },
} as const;

// Shared coordinates for visible fixtures, inexpensive ground pools and local illumination.
export const fixtures = [
  ...groveLights.map(({ x, z }) => ({
    position: [x, 0.894, z] as [number, number, number],
    size: [0.16, 0.07, 0.16] as [number, number, number],
    power: 6,
    distance: 5,
    pool: 1.9,
  })),
  ...[-55, -25, 6, 37].flatMap((x) =>
    [-43, 35].map((z) => ({
      position: [x + 1, 5.11, z] as [number, number, number],
      size: [0.45, 0.08, 0.25] as [number, number, number],
      power: 100,
      distance: 18,
      pool: 5.5,
    })),
  ),
  ...[-16, 15.6].flatMap((x) =>
    [-10, 4, 18, 28].map((z) => ({
      position: [x, 1.02, z] as [number, number, number],
      size: [0.17, 0.1, 0.17] as [number, number, number],
      power: 6,
      distance: 6,
      pool: 2.2,
    })),
  ),
  ...[-7, -2.4, 2.4, 7].map((x) => ({
    position: [x, 3.065, 16.8] as [number, number, number],
    size: [0.23, 0.035, 0.23] as [number, number, number],
    power: 12,
    distance: 8,
    pool: 2.4,
  })),
  ...[-6.12, 6.12].map((x) => ({
    position: [x, 2.34, 15.78] as [number, number, number],
    size: [0.38, 0.045, 0.1] as [number, number, number],
    power: 4,
    distance: 3.6,
    pool: 1.1,
  })),
];
