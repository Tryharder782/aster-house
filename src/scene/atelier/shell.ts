import type { Unit } from '../../data/catalog';
import { doors, facade, envelope } from '../../data/atelier';
import { type Kit, ink, walnut, teak, ivory, flax, gold } from './design';

export function shell({ box, add, round, shade }: Kit, unit: Unit, cut: boolean) {
  const { walls, windows } = envelope(unit),
    { balcony } = facade(unit);
  const height = cut ? 1.16 : 3.07;
  box('clay', '#cebca4', 3.5, -0.115, 4, 7.18, 0.208, 8.18);
  box('oak', '#ffeacf', 3.5, -0.018, 4, 7, 0.036, 8);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      box('marble', '#d1d4ce', 0.306 + i * 0.612, 0.004, 5.9 + j * 0.6, 0.602, 0.009, 0.591);
  if (!cut) box('wall', ivory, 3.5, 3.123, 4, 7.22, 0.115, 8.24);
  for (const [x, z, a, b] of walls) {
    const cx = (a + x) / 2,
      cz = (z + b) / 2,
      dx = a - x,
      dz = b - z;
    box('wall', '#fbf4e7', cx, height / 2, cz, dx + 0.137, height, dz + 0.137);
    box('wood', '#f1ddba', cx, 0.074, cz, dx + 0.164, 0.147, dz + 0.164);
    shade(cx, cz, dx * 1.72 + 0.7, dz * 1.72 + 0.7, 0.014);
  }
  // Tile returns on the wet side only.
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < (cut ? 2 : 5); j++) {
      const offset = 0.367 + i * 0.575,
        y = 0.309 + j * 0.616;
      for (let z of [5.676, 7.924]) box('marble', ivory, offset, y, z, 0.569, 0.609, 0.012);
      box('marble', ivory, 0.075, y, 5.966 + i * 0.564, 0.012, 0.609, 0.556);
    }
  for (const [k, { x, z, width }] of Object.entries(doors)) {
    const vertical = k === 'bath';
    for (let s of [-1, 1])
      box(
        'wood',
        walnut,
        x + (vertical ? 0 : (s * width) / 2),
        Math.min(height / 2, 1.14),
        z + (vertical ? (s * width) / 2 : 0),
        vertical ? 0.18 : 0.054,
        Math.min(height, 2.28),
        vertical ? 0.054 : 0.18,
      );
    if (!cut) {
      box('wall', ivory, x, 2.67, z, vertical ? 0.137 : width, 0.8, vertical ? width : 0.137);
      box('wood', teak, x, 2.263, z, vertical ? 0.159 : width, 0.072, vertical ? width : 0.159);
    }
    if (k === 'entry') {
      box(
        'wood',
        walnut,
        x,
        Math.min(height / 2, 1.11),
        z,
        width - 0.042,
        Math.min(height, 2.215),
        0.069,
      );
      box('metal', gold, x + 0.28, 0.991, z - 0.076, 0.162, 0.04, 0.067);
    }
  }
  for (const [x, z, a, b] of windows) {
    const vertical = a === x,
      cx = (x + a) / 2,
      cz = (z + b) / 2;
    function frame(
      dx: number,
      y: number,
      depth: number,
      w: number,
      h: number,
      d: number,
      finish: 'wall' | 'metal' | 'marble' | 'glass',
      color: string,
    ) {
      box(
        finish,
        color,
        cx + (vertical ? depth : dx),
        y,
        cz + (vertical ? dx : depth),
        vertical ? d : w,
        h,
        vertical ? w : d,
      );
    }
    frame(0, 0.19, 0, 2.4, 0.38, 0.16, 'wall', ivory);
    frame(0, 0.409, 0, 2.4, 0.05, 0.28, 'marble', ivory);
    const top = cut ? height : 2.66;
    if (!cut) frame(0, 2.864, 0, 2.41, 0.41, 0.16, 'wall', ivory);
    for (let dx of [-1.172, 0, 1.172])
      frame(dx, (top + 0.414) / 2, 0, 0.05, top - 0.39, 0.097, 'metal', ink);
    for (let y of [0.454, top]) frame(0, y, 0, 2.38, 0.05, 0.104, 'metal', ink);
    frame(0, (top + 0.46) / 2, 0, 2.35, top - 0.49, 0.011, 'glass', ivory);
    if (!cut && !vertical) {
      frame(0, 2.878, 0.124, 2.831, 0.033, 0.03, 'metal', walnut);
      for (let s of [-1, 1])
        add('drape', 'cloth', flax, cx + s * 1.119, 1.46, 0.164, 0.468, 2.795, 0.168);
    }
  }
  // Projecting balcony and its metal balustrade match the facade.
  box('marble', '#cebfaa', balcony, -0.171, -1.157, 3.326, 0.164, 2.11);
  for (let s of [-1, 1])
    box('metal', '#494440', balcony + s * 1.628, height / 2, -1.19, 0.145, height, 2.1);
  if (!cut) box('clay', '#d3c7b0', balcony, 3.235, -1.18, 3.35, 0.28, 2.12);
  box('metal', ink, balcony, 0.913, -2.21, 3.24, 0.062, 0.066);
  for (let i = 0; i < 15; i++)
    box('metal', ink, balcony - 1.55 + i * 0.221, 0.425, -2.21, 0.025, 0.99, 0.033);
  if (!cut) {
    for (let [x, z] of [
      [4.2, 0.96],
      [4.2, 3.76],
      [6.3, 2.99],
      [1.71, 1.28],
      [3.48, 6.86],
      [5.99, 6.52],
      [1.55, 6.88],
    ]) {
      round('metal', ink, x, 3.047, z, 0.126, 0.029);
      round('glow', ivory, x, 3.025, z, 0.101, 0.022);
    }
  }
}
