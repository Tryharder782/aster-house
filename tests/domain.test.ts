import { describe, expect, it } from 'vitest';
import { interiorWalls } from '../src/domain/interiors';
import { floors, units, unitTypes, unitById, typeById } from '../src/data/catalog';
import { polygonArea, validateCatalog, worldPolygon } from '../src/data/validate';
import {
  defaultFilters,
  matches,
  parseUrl,
  readFavorites,
  serializeUrl,
} from '../src/domain/navigation';

describe('catalog', () => {
  it('gives each residence bedroom a living-area doorway at room junctions', () => {
    const walls = interiorWalls(typeById.two);
    expect(
      walls.filter((w) => w.axis === 'x' && w.fixed === 4).map((w) => [w.start, w.end, w.door]),
    ).toEqual([
      [0, 4, true],
      [4, 8, true],
      [8, 10, true],
    ]);
    expect(walls.find((w) => w.axis === 'z' && w.fixed === 4)?.door).toBe(false);
  });
  it('has 12 valid floors, 48 unique units, 3 shapes and 2 layouts', () => {
    expect(validateCatalog()).toEqual([]);
    expect(new Set(floors.map((f) => f.layoutTypeId)).size).toBe(2);
    expect(new Set(units.map((u) => u.id)).size).toBe(48);
  });
  it('agrees on IDs, floor references, prices and geometric areas for every unit', () => {
    for (const u of units) {
      expect(floors.find((f) => f.id === u.floorId)?.unitIds).toContain(u.id);
      expect(u.samplePriceUsd).toBeGreaterThan(0);
      expect(polygonArea(worldPolygon(u, typeById[u.typeId].footprint))).toBeCloseTo(
        typeById[u.typeId].areaM2,
      );
    }
  });
  it('rejects duplicates, broken references, negative prices and overlaps', () => {
    expect(validateCatalog(floors, [...units.slice(0, -1), units[0]])).not.toEqual([]);
    expect(
      validateCatalog(
        floors,
        units.map((u, i) => (i === 0 ? { ...u, typeId: 'missing' } : u)),
      ),
    ).not.toEqual([]);
    expect(
      validateCatalog(
        floors,
        units.map((u, i) => (i === 0 ? { ...u, samplePriceUsd: -1 } : u)),
      ),
    ).not.toEqual([]);
    expect(
      validateCatalog(
        floors,
        units.map((u, i) => (i === 1 ? { ...u, placement: units[0].placement } : u)),
      ).some((e) => e.startsWith('Overlap')),
    ).toBe(true);
  });
  it('rejects inconsistent declared area', () =>
    expect(
      validateCatalog(
        floors,
        units,
        unitTypes.map((t, i) => (i === 0 ? { ...t, areaM2: 57 } : t)),
      ),
    ).not.toEqual([]));
});
describe('filters', () => {
  it('combines bedrooms, prices and availability', () => {
    const f = {
      bedrooms: 2,
      minPrice: 550000,
      maxPrice: 650000,
      availability: 'available' as const,
    };
    const result = units.filter((u) => matches(u, f));
    expect(result.length).toBeGreaterThan(0);
    for (const u of result) {
      expect(typeById[u.typeId].bedrooms).toBe(2);
      expect(u.samplePriceUsd).toBeGreaterThanOrEqual(f.minPrice);
      expect(u.samplePriceUsd).toBeLessThanOrEqual(f.maxPrice);
      expect(u.availability).toBe('available');
    }
  });
  it('includes exact prices and produces empty results', () => {
    const u = unitById['F03-U02'];
    expect(
      matches(u, { ...defaultFilters, minPrice: u.samplePriceUsd, maxPrice: u.samplePriceUsd }),
    ).toBe(true);
    expect(units.filter((u) => matches(u, { ...defaultFilters, maxPrice: 1 }))).toHaveLength(0);
  });
});
describe('URL', () => {
  it('round trips every unit with its floor', () => {
    for (const u of units) {
      const view = { floorId: u.floorId, unitId: u.id, filters: { ...defaultFilters } };
      expect(parseUrl(serializeUrl(view)).view).toEqual(view);
    }
  });
  it('gives an explicit unit priority over conflicting filters and floor', () => {
    const result = parseUrl('?floor=F01&unit=F03-U02&beds=3&status=sold');
    expect(result.view.unitId).toBe('F03-U02');
    expect(result.view.floorId).toBe('F03');
    expect(result.view.filters).toEqual(defaultFilters);
    expect(result.notice).toContain('reset');
  });
  it.each([
    '?unit=unknown',
    '?unit=__proto__',
    '?floor=F99',
    '?beds=20',
    '?min=-3',
    '?min=100&max=10',
    '?max=NaN',
    '?status=live',
    '?unit=',
    '?floor=constructor',
  ])('handles malformed input %s', (query) => {
    const result = parseUrl(query);
    expect(result.view.unitId).toBeNull();
    expect(result.view.floorId).toBeNull();
    expect(result.notice).toBeTruthy();
  });
  it('keeps compatible filters in a share URL', () => {
    const result = parseUrl('?unit=F03-U02&beds=1&min=300000&max=500000');
    expect(result.view.filters.bedrooms).toBe(1);
    expect(result.notice).toBe('');
  });
});
describe('favorites', () => {
  it.each([null, 'bad', '{}', '{"version":2,"ids":["F03-U02"]}', '{"version":1,"ids":"broken"}'])(
    'recovers from unavailable/malformed data %s',
    (raw) => expect(readFavorites(raw)).toEqual([]),
  );
  it('deduplicates and drops stale and malicious IDs', () =>
    expect(
      readFavorites(
        JSON.stringify({
          version: 1,
          ids: ['F03-U02', 'F03-U02', 'F99-U01', '__proto__', null, 23],
        }),
      ),
    ).toEqual(['F03-U02']));
});
