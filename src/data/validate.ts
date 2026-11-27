import {
  building,
  floors,
  units,
  unitTypes,
  floorLayouts,
  type Unit,
  type Point2,
} from './catalog';
export const polygonArea = (p: Point2[]) =>
  Math.abs(
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length];
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0),
  ) / 2;
export function worldPolygon(u: Unit, polygon: Point2[]): Point2[] {
  // Three's positive Y rotation maps +X toward -Z.
  const c = Math.cos(u.placement.rotationY),
    s = Math.sin(u.placement.rotationY);
  return polygon.map(([x, z]) => [u.placement.x + x * c + z * s, u.placement.z - x * s + z * c]);
}
const bounds = (p: Point2[]) => ({
  minX: Math.min(...p.map((v) => v[0])),
  maxX: Math.max(...p.map((v) => v[0])),
  minZ: Math.min(...p.map((v) => v[1])),
  maxZ: Math.max(...p.map((v) => v[1])),
});
export function validateCatalog(fs = floors, us = units, ts = unitTypes): string[] {
  const errors: string[] = [];
  for (const [name, items] of [
    ['floor', fs],
    ['unit', us],
    ['type', ts],
  ] as const)
    if (new Set(items.map((x) => x.id)).size !== items.length) errors.push(`Duplicate ${name} IDs`);
  if (fs.length !== 12 || us.length !== 48 || ts.length !== 3)
    errors.push('Expected 12 floors, 48 units, 3 types');
  if (new Set(fs.map((f) => f.number)).size !== 12) errors.push('Floor numbers must be unique');
  for (const t of ts) {
    if (
      ![1, 2, 3].includes(t.bedrooms) ||
      t.footprint.length < 3 ||
      !t.footprint.flat().every(Number.isFinite) ||
      Math.abs(polygonArea(t.footprint) - t.areaM2) > 0.01
    )
      errors.push(`Invalid type ${t.id}`);
    if (Math.abs(t.rooms.reduce((n, r) => n + polygonArea(r.polygon), 0) - t.areaM2) > 0.01)
      errors.push(`Room area mismatch ${t.id}`);
  }
  for (const f of fs) {
    if (
      !Number.isInteger(f.number) ||
      f.number < 1 ||
      f.number > 12 ||
      f.id !== `F${String(f.number).padStart(2, '0')}` ||
      f.unitIds.length !== 4 ||
      new Set(f.unitIds).size !== 4 ||
      !floorLayouts.some((l) => l.id === f.layoutTypeId) ||
      !Number.isFinite(f.elevation) ||
      Math.abs(f.elevation - (building.podiumHeight + (f.number - 1) * building.floorHeight)) >
        0.001
    )
      errors.push(`Invalid floor ${f.id}`);
    const members = f.unitIds.map((id) => us.find((u) => u.id === id));
    for (const u of members)
      if (!u || u.floorId !== f.id) errors.push(`Invalid floor membership ${f.id}`);
    for (let i = 0; i < members.length; i++)
      for (let j = i + 1; j < members.length; j++) {
        const a = members[i],
          b = members[j],
          ta = ts.find((t) => t.id === a?.typeId),
          tb = ts.find((t) => t.id === b?.typeId);
        if (!a || !b || !ta || !tb) continue;
        // Conservative AABB check: also rejects non-overlapping concave polygons whose bounds overlap.
        const ba = bounds(worldPolygon(a, ta.footprint)),
          bb = bounds(worldPolygon(b, tb.footprint));
        if (
          Math.min(ba.maxX, bb.maxX) - Math.max(ba.minX, bb.minX) > 0.001 &&
          Math.min(ba.maxZ, bb.maxZ) - Math.max(ba.minZ, bb.minZ) > 0.001
        )
          errors.push(`Overlap ${a.id} ${b.id}`);
      }
  }
  for (const u of us) {
    const t = ts.find((t) => t.id === u.typeId),
      f = fs.find((f) => f.id === u.floorId);
    if (
      !t ||
      !f ||
      !f.unitIds.includes(u.id) ||
      !new RegExp(`^${u.floorId}-U0[1-4]$`).test(u.id) ||
      !['available', 'reserved', 'sold'].includes(u.availability) ||
      !Number.isFinite(u.samplePriceUsd) ||
      u.samplePriceUsd <= 0 ||
      !Object.values(u.placement).every(Number.isFinite)
    )
      errors.push(`Invalid unit ${u.id}`);
    if (t) {
      const b = bounds(worldPolygon(u, t.footprint));
      if (
        b.minX < -building.width / 2 ||
        b.maxX > building.width / 2 ||
        b.minZ < -building.depth / 2 ||
        b.maxZ > building.depth / 2
      )
        errors.push(`Out of slab ${u.id}`);
    }
  }
  return errors;
}
