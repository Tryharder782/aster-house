import { describe, it, expect } from 'vitest';
import { floors, unitById, typeById, units } from '../src/data/catalog';
import { worldPolygon, polygonArea } from '../src/data/validate';
import { facade, hallLink, doors, envelope, atelierRooms } from '../src/data/atelier';
import { routeFor, clear, step } from '../src/scene/atelier/route';
import { parseUrl, serializeUrl } from '../src/domain/navigation';
const homes = units.filter((u) => u.typeId === 'one');
describe('The Atelier', () => {
  it('has a continuous 56 square metre plan with separate wet room and entrance', () => {
    expect(atelierRooms.map((r) => r.id)).toEqual(['living', 'bed', 'hall', 'bath']);
    expect(atelierRooms.reduce((s, r) => s + polygonArea(r.polygon), 0)).toBeCloseTo(
      typeById.one.areaM2,
      8,
    );
    for (let i = 0; i < 70; i++)
      for (let j = 0; j < 80; j++) {
        const x = (i + 0.35) / 10,
          z = (j + 0.35) / 10;
        const count = atelierRooms.filter(
          ({ polygon }) =>
            polygon.filter(([a, b], k) => {
              const [c, d] = polygon[(k + 1) % polygon.length];
              return a === c && x < a && b > z !== d > z;
            }).length %
              2 ===
            1,
        ).length;
        if (count !== 1) throw Error('Overlap or missing floor at ' + x + ',' + z);
      }
  });
  it('connects each front door to the hall and registers openings against matching facade bays', () => {
    expect(homes).toHaveLength(12);
    for (const u of homes) {
      const floor = floors.find((f) => f.id === u.floorId)!;
      const { left, right, side, sideZ, balcony } = facade(u);
      const [a, b, c, d] = worldPolygon(u, [
        [left, 0],
        [right, 0],
        [side, sideZ],
        [balcony, 0],
      ]);
      expect([a[0], b[0]].sort((a, b) => a - b)[0]).toBeCloseTo(5.7);
      expect(Math.max(a[0], b[0])).toBeCloseTo(9.5);
      expect(Math.abs(a[1])).toBeCloseTo(13);
      expect(c[0]).toBeCloseTo(11);
      expect(Math.abs(c[1])).toBeCloseTo((3 * 26.8) / 7);
      expect(d[0]).toBeCloseTo(5.7);
      const [door] = worldPolygon(u, [[doors.entry.x, doors.entry.z]]);
      const [start, end] = hallLink(u);
      expect(start[0]).toBe(1);
      expect(start[1]).toBeCloseTo(door[1]);
      expect(end[0]).toBeGreaterThan(door[0] + 0.5);
      expect(
        envelope(u).windows.every(
          ([x, z, x1, z1]) => Math.abs(Math.hypot(x - x1, z - z1) - 2.38) < 0.001,
        ),
      ).toBeTruthy();
      expect(routeFor(u).origin!.y).toBeCloseTo(floor.elevation + 0.24);
    }
  });
  it('reaches all eye positions from the entrance, without crossing walls or furniture', () => {
    const queue = [[35, 75]],
      seen = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
      const [x, z] = queue[i],
        key = x + ',' + z;
      if (seen.has(key) || !clear(x / 10, z / 10)) continue;
      seen.add(key);
      queue.push([x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]);
    }
    for (const unit of homes)
      for (const { x, z } of routeFor(unit).stops) {
        expect(clear(x, z)).toBe(true);
        expect(seen.has(Math.round(x * 10) + ',' + Math.round(z * 10))).toBe(true);
      }
    expect(step(2.73, 3, 6, 0).x).toBeLessThan(3.32);
    expect(step(3.45, 7.2, 0, 10).z).toBeLessThan(8);
    expect(step(4, 2, 10, 0).x).toBeLessThan(4.7);
  });
  it('keeps interior deep links on the matching type and discards unsupported requests', () => {
    for (const u of units) {
      const { view } = parseUrl('?unit=' + u.id + '&interior=1');
      expect(!!view.interior).toBe(u.typeId === 'one');
      expect(parseUrl(serializeUrl(view)).view).toEqual(view);
    }
    expect(parseUrl('?interior=1').view.interior).toBeUndefined();
    expect(unitById['F04-U03'].availability).toBe('available');
  });
});
