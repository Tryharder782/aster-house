import { type Kit, walnut, teak, ink, ivory, green, clay, gold, flax } from './design';
import { furniture as plan } from '../../data/atelier';
import { seats } from './route';

export function lounge(
  { box, soft, add, round, shade, rug, art, books, vase, plant }: Kit,
  cut: boolean,
) {
  const [x, z, w, d] = plan.sofa;
  rug(5.11, 2.23, 2.68, 3.29);
  shade(x, z, w * 1.8, d * 1.45, 0.031);
  box('wood', walnut, x, 0.15, z, 0.92, 0.15, d - 0.09);
  soft('#e6d6be', x, 0.28, z, w, 0.25, d);
  soft('#ebdfcc', 6.75, 0.61, z, 0.245, 0.65, d);
  for (let i = 0; i < 3; i++) {
    const cz = z + (i - 1) * 0.825;
    soft(ivory, 6.27, 0.458, cz, 0.8, 0.2, 0.82);
    soft('#f4e8d7', 6.57, 0.76, cz, 0.23, 0.54, 0.84, 0, 0, -0.16);
  }
  for (const s of [-1, 1]) soft(flax, x, 0.51, z + s * 1.31, 1, 0.61, 0.175);
  for (const [cz, c, a] of [
    [1.31, green, 0.19],
    [1.755, clay, -0.27],
    [2.97, green, -0.18],
    [3.402, flax, 0.22],
  ] as const)
    soft(c, c === green ? 6.331 : 6.219, 0.757, cz, 0.223, 0.482, 0.449, a, a * 0.54, -0.294);
  if (!cut) art(6.892, 1.78, 3.24, 1.22, 1.36, -Math.PI / 2);
  const [cx, cz, cw, cd] = plan.coffee;
  shade(cx, cz, 1.46, 1.84, 0.031);
  round('wood', walnut, cx, 0.19, cz, 0.56, 0.33, 0.92);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    round('wood', teak, cx + 0.28 * Math.cos(a), 0.205, cz + 0.46 * Math.sin(a), 0.033, 0.29);
  }
  round('marble', ivory, cx, 0.408, cz, cw, 0.08, cd);
  books(cx - 0.13, 0.45, cz + 0.16);
  vase(cx + 0.055, 0.45, cz - 0.21, 0.67, clay);
  const [tx, tz, tw, td] = plan.console;
  shade(tx, tz, 0.95, td * 1.4);
  box('wood', walnut, tx, 0.275, tz, tw, 0.33, td);
  for (let j = 0; j < 32; j++)
    box('wood', teak, tx + 0.218, 0.275, tz - 1.08 + j * 0.069, 0.033, 0.32, 0.039);
  box('marble', ivory, tx, 0.472, tz, tw + 0.02, 0.052, td + 0.04);
  vase(tx, 0.499, tz - 0.84, 0.87);
  books(tx, 0.499, tz + 0.8, 0.84);
  box('metal', ink, 3.428, 1.21, tz, 0.08, 0.94, 1.68);
  box('screen', '#171f22', 3.47, 1.21, tz, 0.012, 0.887, 1.63);
  plant(6.49, 0, 0.59, 1.05);
  shade(6.49, 0.59, 1.1, 0.87);
  // Reading lamp at the end of the sofa.
  round('metal', ink, 6.59, 0.04, 3.93, 0.29, 0.071);
  round('metal', gold, 6.59, 0.89, 3.93, 0.022, 1.68);
  add('shade', 'cloth', ivory, 6.59, 1.65, 3.93, 0.42, 0.34, 0.42);
  round('glow', ivory, 6.59, 1.48, 3.93, 0.39, 0.018);
}
export function dining({ box, add, round, shade, books, vase, plant }: Kit, cut: boolean) {
  const [x, z, w] = plan.table;
  shade(x, z, 1.83, 1.8);
  round('wood', walnut, x, 0.385, z, 0.38, 0.71);
  for (let i = 0; i < 32; i++)
    round(
      'wood',
      teak,
      x + 0.186 * Math.cos(i * 0.19635),
      0.38,
      z + 0.186 * Math.sin(i * 0.19635),
      0.03,
      0.67,
    );
  round('wood', walnut, x, 0.732, z, w - 0.04, 0.055);
  round('marble', ivory, x, 0.774, z, w, 0.046);
  for (const cz of seats) {
    const s = Math.sign(cz - z);
    shade(x, cz, 0.86, 0.9);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        add(
          'drum',
          'wood',
          walnut,
          x + i * 0.18,
          0.228,
          cz + j * 0.178,
          0.047,
          0.46,
          0.047,
          0,
          j * 0.1,
          -i * 0.11,
        );
    round('wood', walnut, x, 0.435, cz, 0.5, 0.06);
    round('cloth', green, x, 0.493, cz, 0.488, 0.075);
    for (let i of [-1, 1])
      round('wood', walnut, x + i * 0.218, 0.648, cz + 0.134 * s, 0.035, 0.392);
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.165;
      box(
        'wood',
        teak,
        x + 0.252 * Math.sin(a),
        0.81,
        cz + s * 0.255 * Math.cos(a),
        0.048,
        0.135,
        0.038,
        a * s,
      );
    }
    const pz = z + 0.345 * s;
    round('satin', ivory, x, 0.814, pz, 0.276, 0.026);
    round('satin', '#e8d5b3', x, 0.83, pz, 0.202, 0.016);
    box('metal', gold, x + 0.181, 0.813, pz, 0.02, 0.012, 0.18);
  }
  vase(x, 0.797, z, 0.85, clay);
  if (!cut) {
    for (const [h, r] of [
      [1.72, 0.46],
      [1.81, 0.38],
      [1.91, 0.27],
    ]) {
      add('shade', 'metal', gold, x, h, z, r, 0.12, r);
    }
    round('glow', ivory, x, 1.667, z, 0.39, 0.026);
    round('metal', ink, x, 2.49, z, 0.012, 1.17);
  }
  // Tall appliance bank and a mitred stone return.
  box('wood', walnut, 5.31, cut ? 0.64 : 1.46, 7.66, 1.96, cut ? 1.28 : 2.92, 0.56);
  for (let i = 0; i < 3; i++) {
    const cx = 4.64 + i * 0.656;
    box('wood', teak, cx, cut ? 0.64 : 1.46, 7.363, 0.642, cut ? 1.24 : 2.87, 0.05);
    if (i !== 1) box('metal', gold, cx + 0.245, 1.12, 7.32, 0.019, 0.55, 0.022);
  }
  for (const y of [1.06, 1.69]) {
    box('metal', ink, 5.3, y, 7.317, 0.6, 0.61, 0.065);
    box('screen', '#161919', 5.3, y - 0.055, 7.276, 0.53, 0.35, 0.013);
    box('metal', gold, 5.3, y + 0.15, 7.26, 0.51, 0.038, 0.04);
    for (let j of [-1, 1])
      add(
        'drum',
        'metal',
        '#bbb',
        5.3 + j * 0.18,
        y + 0.245,
        7.264,
        0.05,
        0.034,
        0.05,
        0,
        Math.PI / 2,
      );
  }
  box('wood', walnut, 6.63, 0.46, 6.02, 0.64, 0.89, 3.78);
  box('marble', ivory, 6.606, 0.928, 6.02, 0.69, 0.069, 3.8);
  box('marble', ivory, 6.898, 1.35, 5.91, 0.063, 0.78, 3.58);
  for (let i = 0; i < 6; i++) {
    let zz = 4.46 + i * 0.623;
    for (let j = 0; j < 3; j++) {
      box('wood', teak, 6.298, 0.217 + j * 0.27, zz, 0.04, 0.256, 0.606);
      box('metal', gold, 6.259, 0.29 + j * 0.27, zz, 0.038, 0.016, 0.24);
    }
    if (!cut) {
      box('clay', '#d2c8b4', 6.734, 2.287, zz, 0.413, 1.17, 0.608);
      box('glow', ivory, 6.607, 1.697, zz, 0.037, 0.014, 0.62);
    }
  }
  box('screen', ink, 6.57, 0.97, 5.39, 0.46, 0.021, 0.65);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      add(
        'ring',
        'metal',
        '#777',
        6.57 + i * 0.098,
        0.986,
        5.39 + j * 0.133,
        0.16,
        0.16,
        0.16,
        0,
        Math.PI / 2,
      );
  box('metal', ink, 6.56, 0.974, 6.54, 0.42, 0.02, 0.51);
  box('satin', '#646864', 6.56, 0.986, 6.54, 0.375, 0.01, 0.465);
  round('metal', gold, 6.807, 1.139, 6.54, 0.031, 0.35);
  box('metal', gold, 6.713, 1.31, 6.54, 0.2, 0.028, 0.029);
  round('metal', gold, 6.62, 1.275, 6.54, 0.03, 0.085);
  plant(6.57, 0.97, 4.406, 0.34);
  vase(6.6, 0.974, 4.74, 0.72);
  books(6.53, 0.973, 7.12, 0.89);
}
export function privateRooms(
  { box, soft, add, round, shade, rug, art, plant, vase }: Kit,
  cut: boolean,
) {
  const [x, z, w, d] = plan.bed;
  rug(1.42, 2.73, 2.51, 2.8);
  shade(x, z, 2.98, 3.62, 0.034);
  box('wood', walnut, x, 0.153, z, w - 0.11, 0.26, d - 0.1);
  soft('#ac9476', x, 0.31, z, w, 0.26, d);
  soft(ivory, x, 0.49, z, w, 0.28, d);
  soft('#fffcf4', x, 0.635, z - 0.29, w + 0.07, 0.23, d - 0.4);
  for (let i = 0; i < 9; i++) soft('#d7c5a4', 0.211 + i * 0.229, 0.708, 4.175, 0.245, 1.366, 0.165);
  for (let s of [-1, 1]) {
    soft(ivory, x + 0.394 * s, 0.869, 3.873, 0.777, 0.519, 0.252, 0.05 * s, -0.245);
    soft(flax, x + 0.4 * s, 0.808, 3.62, 0.752, 0.413, 0.217, -0.04 * s, -0.19);
  }
  soft(green, x, 0.837, 3.425, 0.86, 0.294, 0.24, 0, -0.08);
  soft('#888d71', x, 0.763, 2.49, 1.87, 0.11, 0.705);
  for (let s of [-1, 1]) soft(green, x + 0.89 * s, 0.563, 2.49, 0.119, 0.43, 0.68);
  for (let i = 0; i < 4; i++) box('cloth', flax, x, 0.824, 2.27 + 0.035 * i, 1.74, 0.008, 0.012);
  round('wood', walnut, 0.291, 0.291, 3.66, 0.38, 0.52);
  round('marble', ivory, 0.291, 0.562, 3.66, 0.414, 0.06);
  vase(0.291, 0.595, 3.66, 0.64, clay);
  if (!cut) {
    for (let cx of [0.225, 2.109]) {
      round('metal', gold, cx, 2.05, 3.864, 0.014, 1.936);
      add('ball', 'glow', ivory, cx, 1.135, 3.864, 0.197, 0.247, 0.197);
    }
    // A timber reveal and linen panel above the headboard.
    box('wood', walnut, 1.167, 1.505, 4.253, 2.17, 3.01, 0.041);
    for (let i = 0; i < 32; i++)
      box('wood', teak, 0.121 + i * 0.0674, 1.505, 4.218, 0.039, 3.01, 0.042);
    box('cloth', '#d6c3a0', 1.168, 2.046, 4.171, 1.61, 0.962, 0.059);
    for (let i = 0; i < 3; i++) {
      add(
        'drum',
        'clay',
        [clay, green, '#b89561'][i],
        0.735 + i * 0.422,
        2.025 + (i % 2) * 0.112,
        4.117 - i * 0.022,
        0.499,
        0.02,
        0.499,
        0,
        Math.PI / 2,
      );
    }
    art(3.213, 1.67, 1.49, 1.09, 1.36, -Math.PI / 2);
  }
  plant(2.94, 0, 0.57, 0.794);
  const height = cut ? 1.12 : 2.95;
  box('wood', walnut, 1.12, height / 2, 5.27, 2.04, height, 0.54);
  for (let i = 0; i < 4; i++) {
    box('wood', teak, 0.36 + i * 0.506, height / 2, 4.996, 0.492, height - 0.05, 0.042);
    box('metal', gold, 0.36 + i * 0.506 + (i % 2 ? -1 : 1) * 0.201, 1, 4.963, 0.014, 0.303, 0.026);
  }
  if (!cut) art(2.541, 1.69, 7.888, 0.59, 1.15, Math.PI);
  // Walk-in shower, partition and brushed metal fittings.
  box('marble', ivory, 0.57, 0.042, 6.8, 0.92, 0.074, 2.18);
  box('glass', ivory, 1.052, cut ? 0.5 : 1.124, 7.256, 0.024, cut ? 1 : 2.244, 1.355);
  box('metal', gold, 1.05, cut ? 0.51 : 1.12, 6.588, 0.02, cut ? 1.02 : 2.24, 0.023);
  if (!cut) {
    box('marble', '#f3ebe1', 0.56, 1.017, 7.795, 0.75, 0.052, 0.192);
    for (let i = 0; i < 2; i++) {
      const sx = 0.51 + 0.17 * i;
      round('satin', i ? green : clay, sx, 1.136, 7.735, 0.082, 0.191);
      round('metal', gold, sx, 1.266, 7.735, 0.05, 0.072);
    }
    box('metal', gold, 1.76, 0.587, 7.392, 0.96, 0.025, 0.076);
    soft(ivory, 1.465, 0.427, 7.317, 0.306, 0.351, 0.071);
    box('cloth', green, 1.465, 0.318, 7.277, 0.3, 0.016, 0.012);
    box('metal', gold, 2.34, 1.22, 7.198, 0.104, 0.036, 0.334);
    soft('#f0dfca', 2.302, 0.946, 7.189, 0.055, 0.581, 0.267);
  }
  round('metal', gold, 0.25, 1.422, 7.84, 0.021, 1.69);
  box('metal', gold, 0.25, 2.257, 7.62, 0.025, 0.028, 0.448);
  round('metal', gold, 0.25, 2.228, 7.409, 0.267, 0.031);
  box('metal', gold, 0.252, 1.057, 7.822, 0.272, 0.056, 0.083);
  box('wood', walnut, 1.77, 0.512, 7.659, 1.12, 0.595, 0.512);
  box('marble', ivory, 1.77, 0.849, 7.659, 1.18, 0.081, 0.535);
  add('rounded', 'satin', ivory, 1.75, 0.944, 7.615, 0.682, 0.128, 0.34);
  add('rounded', 'clay', '#cdc6b3', 1.75, 1.006, 7.615, 0.59, 0.015, 0.28);
  round('metal', gold, 1.75, 1.035, 7.827, 0.032, 0.294);
  box('metal', gold, 1.75, 1.17, 7.751, 0.033, 0.032, 0.176);
  plant(2.189, 0.891, 7.688, 0.209);
  if (!cut) {
    add('drum', 'glow', ivory, 1.75, 1.714, 7.887, 0.965, 0.04, 0.965, 0, Math.PI / 2);
    add('drum', 'screen', '#becacd', 1.75, 1.714, 7.851, 0.908, 0.04, 0.908, 0, Math.PI / 2);
  }
  round('satin', ivory, 1.65, 0.143, 5.996, 0.28, 0.27, 0.334);
  add('rounded', 'satin', ivory, 1.65, 0.311, 6.029, 0.39, 0.293, 0.602);
  add('rounded', 'satin', ivory, 1.65, 0.476, 6.029, 0.406, 0.056, 0.63);
  box('metal', gold, 1.65, 0.957, 5.691, 0.234, 0.139, 0.019);
}
