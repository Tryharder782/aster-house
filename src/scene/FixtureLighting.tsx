import { useEffect, useMemo } from 'react';
import { AdditiveBlending, CanvasTexture, SRGBColorSpace } from 'three';
import { fixtures } from './lighting';
import { Batch, type V3 } from './geometry';
import type { Materials } from './materials';

export function FixtureLighting({
  evening,
  lowQuality,
  focus,
  materials: m,
}: {
  evening: boolean;
  lowQuality: boolean;
  focus: V3;
  materials: Materials;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const c = canvas.getContext('2d')!;
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,190,102,.42)');
    gradient.addColorStop(0.35, 'rgba(255,181,97,.16)');
    gradient.addColorStop(1, 'rgba(255,206,132,0)');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 128, 128);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  const parts = useMemo(() => fixtures.map((f) => ({ position: f.position, size: f.size })), []);
  const nearest = useMemo(
    () =>
      [...fixtures]
        .sort(
          (a, b) =>
            Math.hypot(a.position[0] - focus[0], a.position[2] - focus[2]) -
            Math.hypot(b.position[0] - focus[0], b.position[2] - focus[2]),
        )
        .slice(0, lowQuality ? 0 : 1),
    [focus[0], focus[2], lowQuality],
  );
  return (
    <group>
      <Batch parts={parts} material={m.lamp} shadow={false} />
      {evening && (
        <>
          {fixtures.map((f, i) => (
            <mesh
              key={i}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[f.position[0], 0.142, f.position[2]]}
            >
              <planeGeometry args={[f.pool * 2, f.pool * 2]} />
              <meshBasicMaterial
                map={texture}
                transparent
                depthWrite={false}
                blending={AdditiveBlending}
                toneMapped={false}
              />
            </mesh>
          ))}
          {fixtures.map(({ position, pool }, i) => (
            <sprite key={i} position={position} scale={[pool * 0.54, pool * 0.54, 1]}>
              <spriteMaterial
                transparent
                map={texture}
                depthWrite={false}
                blending={AdditiveBlending}
                toneMapped={false}
              />
            </sprite>
          ))}
        </>
      )}
      {/* Retain the light count to avoid recompiling every PBR shader at dusk. */}
      {nearest.map((f) => (
        <pointLight
          key={f.position.join(',')}
          position={f.position}
          color="#ffd29b"
          intensity={evening ? f.power : 0}
          distance={f.distance}
          decay={2}
        />
      ))}
    </group>
  );
}
