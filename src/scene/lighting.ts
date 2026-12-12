import { groveLights } from '../data/courtyard';

export type TimeOfDay = 'day' | 'golden' | 'evening';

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
    horizon: '#e1eef6',
    zenith: '#2286de',
    fog: '#cfdfeb',
    sun: '#ffebce',
    sunIntensity: 4.25,
    sunX: -48,
    sunHeight: 104,
    sunZ: 96,
    ambient: 0.045,
    hemisphere: 0.76,
    environment: 0.76,
    skyLight: '#ccdeff',
    groundLight: '#bda488',
    exposure: 1.035,
  },
  golden: {
    horizon: '#ffdcac',
    zenith: '#5884b1',
    fog: '#f6d7b0',
    sun: '#ffc17b',
    sunIntensity: 5.1,
    sunX: -89,
    sunHeight: 39,
    sunZ: 81,
    ambient: 0.038,
    hemisphere: 0.66,
    environment: 0.62,
    skyLight: '#c1d5f8',
    groundLight: '#d7a47a',
    exposure: 1.09,
  },
  evening: {
    horizon: '#edbb9b',
    zenith: '#344775',
    fog: '#a69fae',
    sun: '#ffad70',
    sunIntensity: 1.13,
    sunX: -115,
    sunHeight: 16,
    sunZ: 43,
    ambient: 0.02,
    hemisphere: 0.58,
    environment: 0.38,
    skyLight: '#8faef3',
    groundLight: '#947662',
    exposure: 1.08,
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
  ...[-40.7, -31.3].flatMap((x) =>
    [-7.3, 0.3].map((z) => ({
      position: [x, 3.21, z] as [number, number, number],
      size: [0.24, 0.08, 0.24] as [number, number, number],
      power: 13,
      distance: 7,
      pool: 3.1,
    })),
  ),
  ...[20.6, 23.5, 26, 34].map((x) => ({
    position: [x, 2.92, x < 25 ? 54.05 : 55.14] as [number, number, number],
    size: [0.32, 0.08, 0.17] as [number, number, number],
    power: 14,
    distance: 7,
    pool: 2.9,
  })),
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
