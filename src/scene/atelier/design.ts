import type { Finish } from './finishes';
import type { V3 } from '../geometry';

export type Form =
  | 'panel'
  | 'rounded'
  | 'pillow'
  | 'ball'
  | 'pot'
  | 'drum'
  | 'shade'
  | 'ring'
  | 'patch'
  | 'drape';
export type Item = { position: V3; size: V3; rotation: V3; color: string };
export type SetOfParts = { form: Form; finish: Finish; parts: Item[] };
export const walnut = '#875738',
  teak = '#b17e50',
  ink = '#302d28',
  ivory = '#fff8e9',
  green = '#667b60',
  clay = '#b46543',
  gold = '#d8ae6b',
  flax = '#deccb1';

export function workshop() {
  const sets = new Map<string, SetOfParts>();
  function add(
    form: Form,
    finish: Finish,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    const key = form + finish;
    if (!sets.has(key)) sets.set(key, { form, finish, parts: [] });
    sets
      .get(key)!
      .parts.push({ position: [x, y, z], size: [w, h, d], rotation: [rx, ry, rz], color });
  }
  const box = (
    f: Finish,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) => add('panel', f, c, x, y, z, w, h, d, angle);
  const soft = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) => add('pillow', 'cloth', c, x, y, z, w, h, d, ry, rx, rz);
  const round = (
    f: Finish,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d = w,
  ) => add('drum', f, c, x, y, z, w, h, d);
  const shade = (x: number, z: number, w: number, d: number, y = 0.006) =>
    add('patch', 'contact', '#ffffff', x, y, z, w, 1, d, 0, -Math.PI / 2);
  const books = (x: number, y: number, z: number, s = 1) => {
    for (let i = 0; i < 3; i++) {
      box(
        'clay',
        [ink, ivory, clay][i],
        x,
        y + s * (0.02 + i * 0.042),
        z,
        0.3 * s,
        0.041 * s,
        0.195 * s,
        i * 0.12,
      );
      box(
        'clay',
        ivory,
        x,
        y + s * (0.021 + i * 0.042),
        z,
        0.297 * s,
        0.031 * s,
        0.196 * s,
        i * 0.12,
      );
    }
  };
  const vase = (x: number, y: number, z: number, s: number, c = ivory) => {
    round('clay', c, x, y + 0.026 * s, z, 0.18 * s, 0.05 * s);
    add('ball', 'satin', c, x, y + 0.16 * s, z, 0.235 * s, 0.3 * s, 0.235 * s);
    round('satin', c, x, y + 0.305 * s, z, 0.101 * s, 0.111 * s);
    round('clay', ink, x, y + 0.361 * s, z, 0.081 * s, 0.002);
  };
  const plant = (x: number, y: number, z: number, s: number) => {
    add('pot', 'clay', '#cda17a', x, y + 0.16 * s, z, 0.39 * s, 0.32 * s, 0.39 * s);
    round('clay', '#513222', x, y + 0.32 * s, z, 0.35 * s, 0.014 * s);
    const colors = ['#2b5031', '#789552', '#556f43', '#38573b', '#859c6d'];
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        dx = Math.sin(a),
        dz = Math.cos(a),
        h = 0.46 + 0.052 * i,
        r = 0.32 - 0.009 * i;
      add(
        'drum',
        'clay',
        '#4b5d32',
        x + dx * r * 0.5 * s,
        y + (0.29 + h * 0.5) * s,
        z + dz * r * 0.5 * s,
        0.008 * s,
        Math.hypot(r, h) * s,
        0.008 * s,
        a,
        Math.atan2(r, h),
      );
      add(
        'ball',
        'leaf',
        colors[i % 5],
        x + dx * (r + 0.054) * s,
        y + (0.34 + h) * s,
        z + dz * (r + 0.054) * s,
        0.12 * s,
        0.38 * s,
        0.032 * s,
        a,
        0.55 + 0.85 * Math.sin(i) ** 2,
      );
    }
  };
  const art = (x: number, y: number, z: number, w: number, h: number, angle: number) => {
    const panel = (mat: Finish, c: string, offset: number, dw: number, dh: number, depth: number) =>
      box(
        mat,
        c,
        x + Math.sin(angle) * offset,
        y,
        z + Math.cos(angle) * offset,
        dw,
        dh,
        depth,
        angle,
      );
    panel('wood', walnut, 0, w, h, 0.045);
    panel('clay', ivory, 0.025, w - 0.05, h - 0.05, 0.012);
    panel('art', '#fff', 0.036, w - 0.18, h - 0.18, 0.01);
  };
  const rug = (x: number, z: number, w: number, d: number) => {
    shade(x, z, w * 1.33, d * 1.31);
    box('cloth', '#dcc9ac', x, 0.014, z, w, 0.025, d);
    for (const sign of [-1, 1])
      for (const k of [0, 0.046]) {
        box('cloth', '#896d4f', x + sign * (w / 2 - 0.12 - k), 0.028, z, 0.018, 0.003, d - 0.2);
        box('cloth', '#907b5b', x, 0.028, z + sign * (d / 2 - 0.12 - k), w - 0.2, 0.003, 0.018);
      }
  };
  return { sets, add, box, soft, round, shade, books, vase, plant, art, rug };
}
export type Kit = ReturnType<typeof workshop>;
