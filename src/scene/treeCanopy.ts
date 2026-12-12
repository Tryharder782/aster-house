import {
  CanvasTexture,
  Color,
  DoubleSide,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { V3 } from './geometry';

export type Plant = {
  p: V3;
  h: number;
  r: number;
  red?: boolean;
  imported?: boolean;
  lush?: boolean;
};
const up = new Vector3(0, 1, 0);
const crowns = ['#849849', '#62914a', '#759849', '#568049', '#93a650'];
function sequence(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

// A cutout represents a whole twig. The stem starts at the lower edge,
// so leaves remain attached when the branch length or inclination varies.
export function twigMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!,
    random = sequence(865);
  const stroke = (x: number, y: number, X: number, Y: number, width: number) => {
    c.strokeStyle = '#95784a';
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  };
  function leaf(x: number, y: number, angle: number, size: number) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    const l = 61 + random() * 28;
    const grad = c.createLinearGradient(-0.2, 0, 0.23, 0);
    grad.addColorStop(0, 'hsl(64,20%,' + (l - 10) + '%)');
    grad.addColorStop(0.49, 'hsl(68,25%,' + l + '%)');
    grad.addColorStop(0.51, 'hsl(64,24%,' + (l + 9) + '%)');
    grad.addColorStop(1, 'hsl(71,23%,' + (l - 2) + '%)');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-0.33, -0.19, -0.26, -0.67, 0, -1);
    c.bezierCurveTo(0.21, -0.65, 0.38, -0.24, 0, 0);
    c.fill();
    c.strokeStyle = '#eeefbfab';
    c.lineWidth = 0.019;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -0.9);
    c.stroke();
    c.restore();
  }
  stroke(128, 256, 128, 38, 3.4);
  for (let i = 0; i < 10; i++) {
    const s = i % 2 ? 1 : -1,
      y = 223 - i * 17;
    const dx = s * (82 - i * 4),
      dy = -26 - random() * 20;
    stroke(128, y, 128 + dx, y + dy, 1.9);
    for (let j = 0; j < 5; j++) {
      const t = (1 + j) / 5;
      leaf(
        128 + dx * t,
        y + dy * t,
        s * (j === 4 ? 1.14 : j % 2 ? 0.54 : 1.97) + random() * 0.36 - 0.16,
        28 + random() * 17,
      );
    }
  }
  leaf(128, 44, 0.13, 42);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new MeshStandardMaterial({
    map,
    side: DoubleSide,
    alphaTest: 0.33,
    roughness: 0.96,
    envMapIntensity: 0.68,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
    #include <normal_fragment_begin>
    // Bias both leaf faces toward the skylight, retaining the directional shadows.
    normal=normalize(normal*.69+mat3(viewMatrix)*vec3(0.,.84,0.));
    `,
    );
  };
  return mat;
}

export function shapePlants(plants: Plant[], lowQuality: boolean) {
  const leaves: { matrix: Matrix4; color: Color }[] = [],
    branches: Matrix4[] = [];
  const limb = (a: Vector3, b: Vector3, r: number) => {
    const direction = b.clone().sub(a);
    const scale = new Vector3(r, direction.length(), r);
    branches.push(
      new Matrix4().compose(
        a.clone().lerp(b, 0.5),
        new Quaternion().setFromUnitVectors(up, direction.normalize()),
        scale,
      ),
    );
  };
  plants.forEach(({ p, h, r, red, lush }, id) => {
    // The woody skeleton uses its own random stream. The Light profile
    // thins only the outer sprays so switching quality keeps the silhouette.
    const random = sequence(6543 + id * 3251),
      leafRandom = sequence(8341 + id * 1855);
    const bush = h < 1.5;
    const origin = new Vector3(...p),
      phase = random() * 6.28;
    const tint = new Color(red ? '#b84039' : crowns[id % crowns.length]);
    const offset = (a: number, d: number, y: number) =>
      new Vector3(Math.cos(a) * d, y, Math.sin(a) * d);
    const trunk = [origin];
    for (let i = 1; i <= 4; i++) {
      const joint = origin
        .clone()
        .add(offset(phase + i * 0.64, r * (0.012 * i * i), h * 0.215 * i));
      limb(trunk[i - 1], joint, h * (0.023 - i * 0.0039));
      trunk.push(joint);
    }
    const levels = bush ? 5 : 14;
    for (let j = 0; j < levels; j++) {
      const f = (j + random() * 0.55) / levels;
      const angle = phase + j * 2.4 + random() * 0.39;
      const t = bush ? 0.53 * f : 1.32 + 2.48 * f;
      const start = trunk[Math.floor(t)].clone().lerp(trunk[Math.ceil(t)], t % 1);
      const spread =
        r * (0.73 + random() * 0.29) * Math.sqrt(1 - f * f) * (id % 4 === 1 ? 0.83 : 1);
      const top = origin
        .clone()
        .add(
          offset(
            angle,
            spread,
            h * ((bush ? 0.26 : 0.49) + f * (bush ? 0.52 : 0.43) + random() * 0.091),
          ),
        );
      const elbow = start
        .clone()
        .lerp(top, 0.54)
        .add(offset(angle + 1.54, r * (random() - 0.5) * 0.26, h * 0.039));
      limb(start, elbow, h * 0.009);
      limb(elbow, top, h * 0.005);
      const forks = bush ? 4 : 8;
      for (let k = 0; k < forks; k++) {
        const base = elbow.clone().lerp(top, k / (forks - 1));
        const az = angle + (k % 2 ? 1 : -1) * (0.62 + random() * 1.35);
        const tip = base
          .clone()
          .add(offset(az, r * (0.13 + 0.28 * random()), (random() - 0.26) * h * 0.21));
        limb(base, tip, h * 0.0026);
        const twigCount = bush ? 2 : 4;
        for (let l = 0; l < twigCount; l++) {
          const pos = base.clone().lerp(tip, (l + 1) / twigCount);
          const outward = az + 2.4 * l;
          const bud = pos
            .clone()
            .add(offset(outward, r * (0.08 + random() * 0.16), h * (random() - 0.36) * 0.13));
          if (!bush && !lowQuality) limb(pos, bud, h * 0.0013);
          const sprays = lowQuality ? 2 : 3;
          for (let n = 0; n < sprays; n++) {
            const a = outward + 2.1 * n + leafRandom();
            const aim = offset(a, 1, leafRandom() * 2 - 0.79).normalize();
            const size =
              (bush ? r * 1.04 : r * 0.294) *
              (0.72 + 0.53 * leafRandom()) *
              (lush ? 1.12 : 1) *
              (lowQuality ? 1.23 : 1);
            const rot = new Quaternion()
              .setFromUnitVectors(up, aim)
              .multiply(new Quaternion().setFromAxisAngle(up, leafRandom() * Math.PI));
            const center = bud.clone().addScaledVector(aim, size * 0.44);
            const light = 0.51 + (0.64 * (bud.y - origin.y)) / h + 0.26 * leafRandom();
            const color = tint
              .clone()
              .offsetHSL((leafRandom() - 0.5) * 0.045, 0, 0)
              .multiplyScalar(light);
            leaves.push({
              matrix: new Matrix4().compose(center, rot, new Vector3(size * 0.92, size, 1)),
              color,
            });
          }
        }
      }
    }
  });
  return { leaves, branches };
}
