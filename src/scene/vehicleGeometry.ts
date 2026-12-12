import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { V3 } from './geometry';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const tau = Math.PI * 2;

// Sweep connected strips, keeping hard edges between panels. Each finish
// becomes one indexed mesh shared by all cars of the same body style.
class Skin {
  private vertices: number[] = [];
  private indices: number[] = [];
  patch(cols: number, rows: number, sample: (u: number, v: number) => V3) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const a = this.vertices.length / 3,
          b = a + cols + 1;
        this.vertices.push(...sample(i / cols, j / rows));
        if (i < cols && j < rows) this.indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
  }
  finish() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

export function vehicleGeometry(estate: boolean) {
  const paint = new Skin(),
    glass = new Skin(),
    trim = new Skin(),
    silver = new Skin(),
    rubber = new Skin(),
    led = new Skin(),
    red = new Skin(),
    plate = new Skin();
  const plateUV: number[] = [];
  const length = estate ? 2.24 : 2.27,
    width = estate ? 0.929 : 0.91;
  const roof = estate ? 1.62 : 1.405,
    base = estate ? 0.215 : 0.158;
  const belt = (z: number) =>
    (estate ? 1.038 : 0.948) - 0.024 * z - 0.12 * Math.pow(Math.abs(z) / length, 6);
  const corner = (z: number) => width - 0.156 * Math.pow(Math.abs(z) / length, 12);
  const line = (z: number) => Math.abs(Math.abs(z) - 1.34);
  const sill = (z: number) => {
    const d = line(z);
    return d > 0.395 ? base : 0.34 + Math.sqrt(Math.max(0, 0.395 ** 2 - d * d));
  };
  const flank = (z: number, t: number): V3 => {
    const y = mix(sill(z), belt(z), t);
    const fold = Math.exp(-Math.pow((y - belt(z) + 0.123) * 29, 2));
    const x =
      corner(z) +
      0.026 * Math.exp(-(line(z) ** 2) / 0.19) -
      0.066 * (1 - t) ** 4 -
      0.048 * t ** 9 +
      0.017 * fold;
    return [x, y, z];
  };
  const end = (s: number, u: number, t: number): V3 => {
    const [x, y] = flank(s * length, t);
    return [
      x * u,
      y + 0.035 * t * (1 - u * u),
      s * (length + 0.104 * (1 - u * u) + 0.026 * (1 - u * u) * Math.sin(Math.PI * t)),
    ];
  };
  for (const s of [-1, 1]) {
    // Dense samples around the arch, with a near vertical return to the sill.
    const sections = [-length, length, 0];
    for (let i = -46; i <= 46; i++) sections.push(i * 0.047);
    for (const z of [-1.34, 1.34]) {
      for (let i = 0; i <= 28; i++) sections.push(z + 0.395 * Math.cos((Math.PI * i) / 28));
      sections.push(z - 0.397, z + 0.397);
    }
    const zs = [...new Set(sections)].sort((a, b) => a - b);
    const side = (i: number) => zs[Math.round(i * (zs.length - 1))];
    paint.patch(zs.length - 1, 15, (u, v) => {
      const [x, y, z] = flank(side(u), v);
      return [s * x, y, z];
    });
    trim.patch(zs.length - 1, 1, (u, v) => {
      const [x, y, z] = flank(side(u), 0);
      return [s * mix(x, 0.46, v), y, z];
    });
    // Hood and rear deck round over toward the bumper.
    paint.patch(24, (zs.length - 1) / 2, (u, v) => {
      const z = s * side(0.5 + 0.5 * v),
        [x, y] = flank(z, 1),
        k = u * 2 - 1;
      return [
        x * k,
        y +
          0.035 * (1 - k * k) +
          (1 - k * k) * 0.018 * Math.exp(-Math.pow((Math.abs(k) - 0.73) * 10, 2)) * (1 - v),
        z + s * 0.104 * (1 - k * k) * v ** 6,
      ];
    });
    paint.patch(24, 14, (u, v) => end(s, 2 * u - 1, v));
    const panel = (
      layer: Skin,
      x1: number,
      x2: number,
      y1: number,
      y2: number,
      offset: number,
      flare = 0,
      rake = 0,
    ) => {
      layer.patch(12, 4, (u, v) => {
        const x = mix(x1, x2, u) * (1 + flare * (1 - v));
        const [px, py, pz] = end(s, x, mix(y1, y2, v) + rake * x * x);
        return [px, py, pz + s * offset];
      });
    };
    panel(trim, -0.98, 0.98, 0, 0.104, 0.009);
    panel(silver, -0.87, 0.87, 0.085, 0.108, 0.013);
    if (s > 0) {
      panel(trim, -0.64, 0.64, 0.145, 0.525, 0.012, 0.19);
      for (let i = 0; i < 6; i++)
        panel(silver, -0.55, 0.55, 0.18 + i * 0.06, 0.19 + i * 0.06, 0.016, 0.12);
      panel(trim, -0.95, 0.95, 0.61, 0.765, 0.008, 0, 0.129);
    } else {
      panel(trim, -0.97, 0.97, 0.535, 0.74, 0.01, 0, 0.05);
      panel(red, -0.96, 0.96, 0.67, 0.704, 0.02, 0, 0.05);
    }
    for (const sign of [-1, 1]) {
      if (s > 0) {
        panel(led, 0.49 * sign, 0.943 * sign, 0.683, 0.739, 0.018, 0, 0.129);
        panel(silver, 0.595 * sign, 0.91 * sign, 0.622, 0.65, 0.019, 0, 0.129);
        panel(trim, 0.81 * sign, 0.95 * sign, 0.2, 0.461, 0.01, 0.025);
      } else panel(red, 0.53 * sign, 0.96 * sign, 0.58, 0.655, 0.02, 0, 0.05);
    }
    panel(trim, -0.34, 0.34, 0.295, 0.546, 0.021);
    plate.patch(8, 2, (u, v) => {
      plateUV.push(u, v);
      const [x, y, z] = end(s, s * (u - 0.5) * 0.621, 0.324 + 0.193 * v);
      return [x, y, z + s * 0.026];
    });

    for (const axle of [-1.34, 1.34]) {
      const wheel = (skin: Skin, r1: number, r2: number, x1: number, x2: number) => {
        skin.patch(36, 1, (u, v) => {
          const r = mix(r1, r2, v);
          return [s * mix(x1, x2, v), 0.34 + r * Math.cos(u * tau), axle + r * Math.sin(u * tau)];
        });
      };
      const x = width - 0.008;
      wheel(rubber, 0.23, 0.312, x, x + 0.007);
      wheel(rubber, 0.312, 0.34, x + 0.007, x - 0.026);
      wheel(rubber, 0.34, 0.34, x - 0.026, x - 0.186);
      wheel(rubber, 0.34, 0.22, x - 0.186, x - 0.21);
      wheel(trim, 0.01, 0.235, x - 0.054, x - 0.054);
      wheel(trim, 0.194, 0.226, x - 0.044, x);
      wheel(silver, 0.216, 0.235, x, x);
      wheel(silver, 0.001, 0.052, x + 0.01, x + 0.006);
      wheel(trim, 0.001, 0.032, x + 0.013, x + 0.014);
      for (let i = 0; i < (estate ? 6 : 10); i++) {
        silver.patch(2, 3, (u, v) => {
          const angle =
            (i * tau) / (estate ? 6 : 10) + (u - 0.5) * (estate ? 0.32 : 0.19) + 0.23 * v;
          const r = mix(0.045, 0.222, v);
          return [
            s * (x + 0.005 - 0.014 * Math.sin(v * Math.PI)),
            0.34 + r * Math.cos(angle),
            axle + r * Math.sin(angle),
          ];
        });
      }
      // Fender lip traces the top half of the tyre.
      (estate ? trim : paint).patch(32, 3, (u, v) => {
        const r = 0.38 + v * (estate ? 0.061 : 0.04);
        return [
          s * (width + 0.03 - 0.018 * Math.abs(2 * v - 1)),
          0.34 + r * Math.sin(Math.PI * u),
          axle + r * Math.cos(Math.PI * u),
        ];
      });
    }
    trim.patch(1, 1, (u, v) => [s * (width - 0.034), base + v * 0.073, 1.84 * u - 0.92]);
    for (const z of [-1.088, -0.1, 0.964]) {
      trim.patch(1, 14, (u, v) => {
        const [x, y, depth] = flank(z + 0.009 * u - 0.043 * v, 0.04 + v * 0.95);
        return [s * (x + 0.003), y, depth];
      });
    }
    for (const z of [-0.76, 0.124]) {
      silver.patch(6, 2, (u, v) => [
        s * (width + 0.022 + 0.018 * Math.sin(u * Math.PI)),
        belt(z) - 0.165 + 0.033 * v,
        z + 0.18 * u,
      ]);
    }
  }

  // Sloping A pillars, curved glazing and the roof all share their boundaries.
  const edge = (s: number, v: number) =>
    s > 0 ? mix(1.21, 0.304, v) : mix(estate ? -1.96 : -1.71, estate ? -1.58 : -0.78, v);
  const cabin = (z: number, t: number): V3 => [
    width - 0.072 - 0.192 * t + 0.024 * Math.sin(t * Math.PI),
    mix(belt(z) - 0.035, roof - 0.034, t),
    z,
  ];
  for (const s of [-1, 1]) {
    const sidePane = (
      layer: Skin,
      start: number,
      stop: number,
      bottom: number,
      top: number,
      lift: number,
    ) => {
      layer.patch(16, 5, (u, v) => {
        const t = mix(bottom, top, v);
        const [x, y, z] = cabin(mix(edge(-1, t), edge(1, t), mix(start, stop, u)), t);
        return [s * (x + lift), y, z];
      });
    };
    sidePane(trim, 0, 1, 0, 1, 0);
    const mid = estate ? 0.602 : 0.493;
    sidePane(glass, 0.09, mid - 0.02, 0.116, 0.91, 0.005);
    sidePane(glass, mid + 0.022, 0.955, 0.116, 0.91, 0.005);
    sidePane(paint, 0, 0.081, 0, 1, 0.009);
    sidePane(paint, 0.96, 1, 0, 1, 0.009);
    sidePane(silver, 0.065, 0.969, 0.074, 0.109, 0.012);
    sidePane(silver, 0.073, 0.964, 0.91, 0.937, 0.011);
    sidePane(paint, 0, 1, 0.941, 1, 0.008);
    if (estate) sidePane(trim, 0.245, 0.267, 0.094, 0.92, 0.011);
    const screen = (layer: Skin, span: number, start: number, stop: number, lift: number) => {
      layer.patch(18, 10, (u, v) => {
        const t = mix(start, stop, v),
          k = (2 * u - 1) * span;
        const [x, y, z] = cabin(edge(s, t), t);
        return [x * k, y + 0.034 * (1 - k * k), z + s * ((1 - k * k) * (0.145 - 0.086 * t) + lift)];
      });
    };
    screen(paint, 1, 0, 1, 0);
    screen(trim, 0.963, 0.058, 0.976, 0.009);
    screen(glass, 0.927, 0.108, 0.925, 0.014);
    // Wing mirror, stem and indicator.
    trim.patch(10, 1, (u, v) => [
      s * (0.785 + 0.18 * v),
      belt(0.83) + 0.044 + 0.035 * Math.sin(u * tau),
      0.83 + 0.043 * Math.cos(u * tau),
    ]);
    paint.patch(14, 8, (u, v) => [
      s * (0.991 + 0.128 * Math.sin(Math.PI * v) * Math.cos(tau * u)),
      belt(0.83) + 0.106 + 0.069 * Math.cos(Math.PI * v),
      0.83 + 0.092 * Math.sin(Math.PI * v) * Math.sin(tau * u),
    ]);
    trim.patch(12, 3, (u, v) => [
      s * (0.991 + 0.114 * v * Math.cos(tau * u)),
      belt(0.83) + 0.106 + 0.06 * v * Math.sin(tau * u),
      0.776 - 0.05 * (1 - v),
    ]);
    if (estate)
      silver.patch(20, 6, (u, v) => [
        s * (0.567 + 0.024 * Math.sin(tau * v)),
        roof + 0.033 * Math.sin(Math.PI * u) + 0.02 * Math.cos(tau * v),
        -1.5 + u * 1.71,
      ]);
  }
  const roofPanel = (layer: Skin, span: number, margin: number, lift: number) => {
    layer.patch(14, 12, (u, v) => {
      const k = (2 * u - 1) * span,
        f = mix(margin, 1 - margin, v);
      const [x, y, z] = cabin(mix(edge(-1, 1), edge(1, 1), f), 1);
      return [
        x * k,
        y + 0.034 * (1 - k * k) + 0.041 * Math.sin(Math.PI * f) + lift,
        z + (2 * f - 1) * 0.059 * (1 - k * k),
      ];
    });
  };
  roofPanel(paint, 1, 0, 0);
  roofPanel(glass, 0.789, 0.09, 0.006);
  const label = plate.finish();
  label.setAttribute('uv', new Float32BufferAttribute(plateUV, 2));
  return {
    plate: label,
    paint: paint.finish(),
    glass: glass.finish(),
    silver: silver.finish(),
    trim: trim.finish(),
    rubber: rubber.finish(),
    led: led.finish(),
    red: red.finish(),
  };
}
