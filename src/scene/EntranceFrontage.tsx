import { Batch, type Part, type V3 } from './geometry';
import type { Materials } from './materials';
import { WallSign } from './WallSign';
import { CafeTerrace } from './CafeTerrace';

const stores = [
  { x: -6.12, name: 'ASTER CAFÉ', trim: '#be9a72', stock: ['#e5ddc3', '#a67951', '#d0b79a'] },
  {
    x: 6.12,
    name: 'CORNER MARKET',
    trim: '#a9b3a8',
    stock: ['#70814e', '#c59e66', '#c98566', '#ddd1ad'],
  },
] as const;

export const entrancePlanters: V3[] = [
  [-6.8, 0.708, 19.45],
  [6.8, 0.708, 19.45],
];

const frontage = (() => {
  const metal: Part[] = [],
    timber: Part[] = [],
    stone: Part[] = [],
    glass: Part[] = [],
    stock: Part[] = [],
    lamp: Part[] = [],
    earth: Part[] = [];
  const add = (parts: Part[], position: V3, size: V3, color?: string) =>
    parts.push({ position, size, color });
  for (const shop of stores) {
    add(stone, [shop.x, 1.44, 15.12], [5.85, 2.63, 0.12], '#c3b9a4');
    add(timber, [shop.x, 2.66, 15.43], [5.85, 0.49, 0.13], shop.trim);
    add(metal, [shop.x, 0.22, 15.4], [5.85, 0.21, 0.26]);
    add(metal, [shop.x, 2.37, 15.42], [5.85, 0.09, 0.16]);
    for (const edge of [-2.88, -1.78, -0.62, 0.62, 1.78, 2.88])
      add(metal, [shop.x + edge, 1.34, 15.45], [0.055, 2.08, 0.11]);
    add(glass, [shop.x, 1.33, 15.48], [5.74, 2.02, 0.016]);
    add(metal, [shop.x + 0.44, 1.2, 15.55], [0.045, 0.39, 0.065]);
    for (const bay of [-1.72, 1.72]) {
      add(lamp, [shop.x + bay, 2.292, 15.31], [2.01, 0.042, 0.15]);
      for (let shelf = 0; shelf < 3; shelf++) {
        const y = 0.6 + shelf * 0.44;
        add(timber, [shop.x + bay, y, 15.26], [2.1, 0.055, 0.26], shop.trim);
        add(lamp, [shop.x + bay, y + 0.04, 15.386], [2.03, 0.014, 0.022]);
        for (let i = 0; i < 7; i++) {
          const height = 0.13 + ((i * 7 + shelf) % 4) * 0.035;
          add(
            stock,
            [shop.x + bay + (i - 3) * 0.255, y + 0.03 + height / 2, 15.29],
            [0.13 + (i % 3) * 0.025, height, 0.095],
            shop.stock[(i + shelf * 2) % shop.stock.length],
          );
        }
      }
    }
  }
  // The drinks cabinet stands at the end of the market frontage.
  add(metal, [10.1, 1.1, 16.35], [1.18, 2.03, 0.72], '#7fa8a6');
  add(stone, [9.94, 1.36, 16.72], [0.69, 1.2, 0.055], '#ded8bf');
  add(glass, [9.94, 1.36, 16.84], [0.69, 1.2, 0.018]);
  for (let row = 0; row < 4; row++) {
    const y = 0.84 + row * 0.243;
    add(metal, [9.94, y, 16.79], [0.66, 0.035, 0.09]);
    for (let col = 0; col < 5; col++)
      add(
        stock,
        [9.94 + (col - 2) * 0.112, y + 0.083, 16.8],
        [0.075, 0.125, 0.047],
        ['#c27949', '#8a9e56', '#ad654b', '#dab36b'][(row + col) % 4],
      );
  }
  add(metal, [10.43, 1.44, 16.73], [0.16, 0.21, 0.025], '#4f7a81');
  add(metal, [10.03, 0.42, 16.73], [0.55, 0.21, 0.035], '#272c2d');
  // Planters frame the lobby steps while leaving the two shop doors and central path clear.
  for (const [x, , z] of entrancePlanters) {
    add(stone, [x, 0.36, z], [2.25, 0.55, 1.06], '#b3aa99');
    add(stone, [x, 0.64, z], [2.31, 0.1, 1.12], '#e1d9c7');
    add(earth, [x, 0.697, z], [2.1, 0.022, 0.87]);
  }
  for (const x of [11.5, 12.25, 13]) {
    for (const z of [18.65, 19.35]) add(metal, [x, 0.47, z], [0.05, 0.73, 0.05]);
    add(metal, [x, 0.835, 19], [0.05, 0.05, 0.75]);
  }
  add(metal, [-10.3, 0.57, 16.85], [0.48, 0.95, 0.46]);
  add(metal, [-10.3, 0.98, 17.085], [0.29, 0.09, 0.025], '#1f2525');
  return { metal, timber, stone, glass, stock, earth, lamp };
})();

export function EntranceFrontage({ materials: m }: { materials: Materials }) {
  return (
    <>
      <CafeTerrace materials={m} />
      <Batch parts={frontage.lamp} material={m.lamp} shadow={false} />
      <Batch parts={frontage.metal} material={m.metal} />
      <Batch parts={frontage.timber} material={m.wood} />
      <Batch parts={frontage.stone} material={m.castStone} />
      <Batch parts={frontage.glass} material={m.shopGlass} shadow={false} />
      <Batch parts={frontage.stock} material={m.porcelain} shadow={false} />
      <Batch parts={frontage.earth} material={m.earth} shadow={false} />
      {stores.map((shop) => (
        <WallSign
          key={shop.name}
          text={shop.name}
          position={[shop.x, 2.66, 15.52]}
          width={shop.x < 0 ? 2.55 : 3.16}
          height={0.34}
          materials={m}
          serif={shop.x < 0}
        />
      ))}
      <WallSign
        text="DRINKS"
        position={[10.1, 1.989, 16.726]}
        width={0.86}
        height={0.17}
        materials={m}
      />
    </>
  );
}
