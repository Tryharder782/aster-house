import { floorById, unitById, typeById, type Unit, type Availability } from '../data/catalog';
export type Filters = {
  bedrooms: number | null;
  minPrice: number;
  maxPrice: number;
  availability: Availability | 'all';
};
export type View = {
  floorId: string | null;
  unitId: string | null;
  interior?: true;
  filters: Filters;
};
export const defaultFilters: Filters = {
  bedrooms: null,
  minPrice: 0,
  maxPrice: 1000000,
  availability: 'all',
};
export const matches = (u: Unit, f: Filters) =>
  (f.bedrooms === null || typeById[u.typeId].bedrooms === f.bedrooms) &&
  u.samplePriceUsd >= f.minPrice &&
  u.samplePriceUsd <= f.maxPrice &&
  (f.availability === 'all' || u.availability === f.availability);
export function parseUrl(search: string): { view: View; notice: string } {
  const p = new URLSearchParams(search),
    filters = { ...defaultFilters };
  let invalid = false;
  const bed = p.get('beds'),
    status = p.get('status');
  if (bed !== null) {
    if (['1', '2', '3'].includes(bed)) filters.bedrooms = Number(bed);
    else invalid = true;
  }
  if (status !== null) {
    if (['available', 'reserved', 'sold'].includes(status))
      filters.availability = status as Availability;
    else invalid = true;
  }
  for (const [param, key] of [
    ['min', 'minPrice'],
    ['max', 'maxPrice'],
  ] as const) {
    const value = p.get(param);
    if (value !== null) {
      if (/^\d{1,7}$/.test(value) && Number(value) <= 1000000) filters[key] = Number(value);
      else invalid = true;
    }
  }
  if (filters.minPrice > filters.maxPrice) invalid = true;
  const unit = p.get('unit'),
    floor = p.get('floor');
  if (
    (unit && !Object.hasOwn(unitById, unit)) ||
    (floor && !Object.hasOwn(floorById, floor)) ||
    p.get('unit') === '' ||
    p.get('floor') === ''
  )
    invalid = true;
  if (invalid)
    return {
      view: { floorId: null, unitId: null, filters: { ...defaultFilters } },
      notice: 'This link could not be read. Showing all apartments.',
    };
  const view: View = { floorId: unit ? unitById[unit].floorId : floor, unitId: unit, filters };
  if (unit && unitById[unit].typeId === 'one' && p.get('interior') === '1') view.interior = true;
  if (unit && !matches(unitById[unit], filters))
    return {
      view: { ...view, filters: { ...defaultFilters } },
      notice: 'Filters were reset to show the apartment in this link.',
    };
  return { view, notice: '' };
}
export function serializeUrl(v: View): string {
  const p = new URLSearchParams();
  if (v.floorId) p.set('floor', v.floorId);
  if (v.unitId) p.set('unit', v.unitId);
  if (v.interior && v.unitId && unitById[v.unitId]?.typeId === 'one') p.set('interior', '1');
  if (v.filters.bedrooms) p.set('beds', String(v.filters.bedrooms));
  if (v.filters.availability !== 'all') p.set('status', v.filters.availability);
  if (v.filters.minPrice !== 0) p.set('min', String(v.filters.minPrice));
  if (v.filters.maxPrice !== 1000000) p.set('max', String(v.filters.maxPrice));
  return p.size ? `?${p}` : '';
}
export const favoriteKey = 'aster-house:favorites';
export function readFavorites(raw: string | null): string[] {
  try {
    const v = JSON.parse(raw ?? 'null');
    return v?.version === 1 && Array.isArray(v.ids)
      ? [
          ...new Set<string>(
            v.ids.filter((id: unknown) => typeof id === 'string' && Object.hasOwn(unitById, id)),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}
