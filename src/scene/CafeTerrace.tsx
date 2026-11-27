import { useEffect, useMemo } from 'react';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three';
import { Batch, type Part, type V3 } from './geometry';
import type { Materials } from './materials';

const tables = [
  { x: -11.3, z: 19.3, angle: 0.18 },
  { x: -7.6, z: 21.9, angle: -0.49 },
];
const pavingHeight = 0.095;

function canopyGeometry() {
  const vertices: number[] = [],
    colors: number[] = [];
  const point = (angle: number, r: number, y: number): V3 => [
    Math.cos(angle) * r,
    y,
    Math.sin(angle) * r,
  ];
  for (let panel = 0; panel < 10; panel++) {
    const a = (panel * Math.PI) / 5;
    const b = ((panel + 1) * Math.PI) / 5;
    const middle = (a + b) / 2;
    const color = new Color(panel % 2 ? '#fff1cd' : '#db8254');
    const peak: V3 = [0, 2.75, 0];
    const left = point(a, 1.52, 2.29),
      right = point(b, 1.52, 2.29);
    const crown = point(middle, 0.88, 2.57),
      hem = point(middle, 1.45, 2.25);
    const bottom = point(middle, 1.45, 2.11);
    const triangles = [
      [peak, crown, left],
      [peak, right, crown],
      [left, crown, hem],
      [crown, right, hem],
      [left, hem, bottom],
      [hem, right, bottom],
      [left, bottom, point(a, 1.52, 2.17)],
      [right, point(b, 1.52, 2.17), bottom],
    ];
    for (const triangle of triangles)
      for (const vertex of triangle) {
        vertices.push(...vertex);
        colors.push(color.r, color.g, color.b);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  g.setAttribute('color', new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

const furniture = (() => {
  const frames: Part[] = [],
    slats: Part[] = [];
  for (const { x, z, angle } of tables) {
    for (const facing of [angle, angle + Math.PI]) {
      const sin = Math.sin(facing),
        cos = Math.cos(facing);
      const part = (list: Part[], u: number, y: number, v: number, size: V3) =>
        list.push({
          position: [x + cos * u + sin * (0.82 + v), y, z - sin * u + cos * (0.82 + v)],
          size,
          rotation: [0, facing, 0],
        });
      for (const u of [-0.19, 0.19])
        for (const v of [-0.18, 0.18]) {
          const h = v > 0 ? 0.8 : 0.44;
          part(frames, u, h / 2, v, [0.035, h, 0.035]);
        }
      for (let n = 0; n < 4; n++) part(slats, 0, 0.45, (n - 1.5) * 0.105, [0.47, 0.035, 0.096]);
      for (const h of [0.65, 0.78]) part(slats, 0, h, 0.18, [0.45, 0.09, 0.032]);
    }
  }
  return { frames, slats };
})();

export function CafeTerrace({ materials: m }: { materials: Materials }) {
  const canopy = useMemo(canopyGeometry, []);
  useEffect(() => () => canopy.dispose(), [canopy]);
  return (
    <group position={[0, pavingHeight, 0]}>
      <Batch parts={furniture.frames} material={m.metal} />
      <Batch parts={furniture.slats} material={m.wood} />
      {tables.map(({ x, z }, index) => (
        <group key={x} position={[x, 0, z]}>
          <mesh position={[0, 0.035, 0]} material={m.metal} receiveShadow>
            <cylinderGeometry args={[0.3, 0.33, 0.07, 24]} />
          </mesh>
          <mesh position={[0, 0.39, 0]} material={m.metal} castShadow>
            <cylinderGeometry args={[0.055, 0.073, 0.71, 12]} />
          </mesh>
          <mesh position={[0, 0.755, 0]} material={m.castStone} castShadow receiveShadow>
            <cylinderGeometry args={[0.47, 0.46, 0.055, 32]} />
          </mesh>
          {index === 0 && (
            <>
              <mesh position={[0, 1.75, 0]} material={m.wood} castShadow>
                <cylinderGeometry args={[0.028, 0.032, 2.0, 12]} />
              </mesh>
              <mesh geometry={canopy} castShadow receiveShadow>
                <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.94} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}
