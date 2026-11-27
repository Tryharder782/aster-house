import { describe, it, expect } from 'vitest';
import { site } from '../src/data/site';
import { playOpening, walks } from '../src/data/courtyard';
import { isLawn } from '../src/data/lawn';
describe('complex site plan', () => {
  const blocks = [
    { x: 0, z: 0, w: 28, d: 32 },
    ...site.contextBlocks.map((b) => ({
      x: b.position[0],
      z: b.position[2],
      w: 28 * b.scale[0],
      d: 32 * b.scale[2],
    })),
  ];
  it('keeps all three building envelopes separated', () => {
    for (let i = 0; i < blocks.length; i++)
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i],
          b = blocks[j];
        expect(
          Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2,
        ).toBe(true);
      }
  });
  it('places the playground clear of buildings and traffic lanes', () => {
    const p = site.playground;
    for (const b of blocks)
      expect(
        Math.abs(p.x - b.x) >= (p.width + b.w) / 2 || Math.abs(p.z - b.z) >= (p.depth + b.d) / 2,
      ).toBe(true);
    expect(p.x + p.width / 2).toBeLessThan(site.road.x - site.road.width / 2);
  });
  it('places cars outside the roadway and inside the perimeter', () => {
    for (const car of site.cars) {
      expect(car.x + 2.3).toBeLessThan(site.road.x - site.road.width / 2);
      expect(car.z).toBeGreaterThan(site.bounds.minZ + 3);
      expect(car.z).toBeLessThan(site.bounds.maxZ - 8);
    }
  });

  it('continues turf around buildings and parking while keeping hard surfaces bare', () => {
    for (const [x, z] of [
      [17, -24],
      [17, 10],
      [-78, 4],
      [-10, -43],
      [40.5, 16],
      [-63, 49],
    ]) {
      expect(isLawn(x, z)).toBe(true);
    }
    for (const [x, z] of [
      [0, 0],
      [-62, 25],
      [22, 0],
      [38, 10],
      [-42, 14],
      [0, 15.5],
      [17, 54],
      [-37, 36.5],
      [43, 10],
    ]) {
      expect(isLawn(x, z)).toBe(false);
    }
  });

  it('connects the pedestrian gate to all entrances, the garden and the play opening', () => {
    const minimumPassage = 2.5;
    const names = Object.keys(walks) as (keyof typeof walks)[];
    const connected = new Set<keyof typeof walks>(['arrival']);
    for (const _ of names)
      for (const from of connected)
        for (const to of names) {
          const a = walks[from],
            b = walks[to];
          const x = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
          const z = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
          if ((x >= minimumPassage && z >= 0) || (z >= minimumPassage && x >= 0)) connected.add(to);
        }
    expect([...connected].sort()).toEqual(names.sort());
    expect(walks.arrival.maxZ).toBeGreaterThanOrEqual(site.gate.z);
    expect(walks.playEntry.minZ).toBe(site.playground.z + site.playground.depth / 2);
    expect([walks.playEntry.minX, walks.playEntry.maxX]).toEqual(
      playOpening.map((x) => site.playground.x + x),
    );
  });
});
