import type { UnitType } from '../data/catalog';
export function roomBounds(room: UnitType['rooms'][number]) {
  const xs = room.polygon.map((p) => p[0]),
    zs = room.polygon.map((p) => p[1]);
  const x = Math.min(...xs),
    z = Math.min(...zs),
    w = Math.max(...xs) - x,
    d = Math.max(...zs) - z;
  return { x, z, w, d, cx: x + w / 2, cz: z + d / 2 };
}
export function interiorWalls(type: UnitType) {
  const lines = new Map<
    string,
    { axis: 'x' | 'z'; fixed: number; start: number; end: number; roomId: string }[]
  >();
  for (const room of type.rooms)
    room.polygon.forEach((a, i) => {
      const b = room.polygon[(i + 1) % room.polygon.length],
        axis = a[0] === b[0] ? 'z' : 'x';
      const fixed = axis === 'z' ? a[0] : a[1],
        start = Math.min(axis === 'z' ? a[1] : a[0], axis === 'z' ? b[1] : b[0]),
        end = Math.max(axis === 'z' ? a[1] : a[0], axis === 'z' ? b[1] : b[0]);
      const outer = type.footprint.some((p, j) => {
        const n = type.footprint[(j + 1) % type.footprint.length];
        return axis === 'z'
          ? p[0] === fixed &&
              n[0] === fixed &&
              Math.min(p[1], n[1]) <= start &&
              Math.max(p[1], n[1]) >= end
          : p[1] === fixed &&
              n[1] === fixed &&
              Math.min(p[0], n[0]) <= start &&
              Math.max(p[0], n[0]) >= end;
      });
      if (outer) return;
      const key = `${axis}:${fixed}`,
        existing = lines.get(key) ?? [];
      existing.push({ axis, fixed, start, end, roomId: room.id });
      lines.set(key, existing);
    });
  return [...lines.values()].flatMap((group) => {
    const breaks = [...new Set(group.flatMap((wall) => [wall.start, wall.end]))].sort(
      (a, b) => a - b,
    );
    const result: { axis: 'x' | 'z'; fixed: number; start: number; end: number; door: boolean }[] =
      [];
    for (let i = 0; i < breaks.length - 1; i++) {
      const start = breaks[i],
        end = breaks[i + 1],
        neighbors = group.filter((wall) => wall.start <= start && wall.end >= end);
      if (neighbors.length)
        result.push({
          axis: group[0].axis,
          fixed: group[0].fixed,
          start,
          end,
          door: neighbors.some((wall) => ['living', 'hall'].includes(wall.roomId)),
        });
    }
    return result;
  });
}
