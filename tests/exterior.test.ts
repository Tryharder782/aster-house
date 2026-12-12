import { describe, it, expect } from 'vitest';
import { Box3 } from 'three';
import { site, parkingLevel, sitePaving } from '../src/data/site';
import { shapePlants } from '../src/scene/treeCanopy';
import { vehicleGeometry } from '../src/scene/vehicleGeometry';

describe('landscape and parked vehicles', () => {
  it.each([true, false])(
    'keeps the tyres on the road and both mirrors inside a parking bay (estate %s)',
    (estate) => {
      const parts = vehicleGeometry(estate);
      const bounds = new Box3();
      for (const g of Object.values(parts)) {
        const positions = g.getAttribute('position');
        expect(positions.array.every(Number.isFinite)).toBe(true);
        expect(g.getAttribute('normal').array.every(Number.isFinite)).toBe(true);
        expect(g.getIndex()!.array.every((index) => index < positions.count)).toBe(true);
        g.computeBoundingBox();
        bounds.union(g.boundingBox!);
      }
      expect(parkingLevel + parts.rubber.boundingBox!.min.y).toBeCloseTo(sitePaving[0].y, 5);
      expect(bounds.min.y).toBeGreaterThanOrEqual(-0.0001);
      expect(Math.max(-bounds.min.x, bounds.max.x)).toBeLessThan(1.21);
      // Cars face across the site's X axis in a 5 m bay.
      const reach = Math.max(-bounds.min.z, bounds.max.z);
      for (const car of site.cars.filter((c) => c.estate === estate)) {
        expect(car.x - reach).toBeGreaterThan(19.59);
        expect(car.x + reach).toBeLessThan(24.62);
        expect((car.z + 23) % 2.5).toBeCloseTo(1.25);
      }
      Object.values(parts).forEach((g) => g.dispose());
    },
  );
  it('parks one car per occupied bay clear of the crossing', () => {
    const bays = site.cars.map(({ z }) => z);
    expect(new Set(bays).size).toBe(bays.length);
    expect(Math.max(...bays) + 1.25).toBeLessThan(41.6);
  });
  it('preserves primary tree limbs while thinning outer foliage in Light', () => {
    const tree = { p: [11, 0, 15] as [number, number, number], h: 7, r: 2.6 };
    const standard = shapePlants([tree], false),
      light = shapePlants([tree], true);
    expect(light.leaves.length).toBeLessThan(standard.leaves.length);
    expect(light.branches.length).toBeLessThan(standard.branches.length);
    const skeleton = new Set(standard.branches.map((m) => m.elements.join(',')));
    expect(light.branches.every((m) => skeleton.has(m.elements.join(',')))).toBe(true);
    expect(standard.leaves.every(({ matrix }) => matrix.elements.every(Number.isFinite))).toBe(
      true,
    );
  });
});
