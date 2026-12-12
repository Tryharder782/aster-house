import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { Solid, type V3 } from './geometry';
import type { Materials } from './materials';

export function WallSign({
  text,
  position,
  width,
  height,
  materials: m,
  serif = false,
}: {
  text: string;
  position: V3;
  width: number;
  height: number;
  materials: Materials;
  serif?: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    const pixelsPerMetre = Math.min(320, 2048 / width);
    canvas.width = Math.ceil(width * pixelsPerMetre);
    canvas.height = Math.ceil(height * pixelsPerMetre);
    const ctx = canvas.getContext('2d')!;
    const { width: w, height: h } = canvas;
    ctx.fillStyle = '#183430';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8f8264';
    ctx.lineWidth = Math.max(2, h * 0.016);
    ctx.strokeRect(h * 0.075, h * 0.075, w - h * 0.15, h * 0.85);
    ctx.fillStyle = '#f3e4c4';
    for (const x of [h * 0.18, w - h * 0.18]) {
      ctx.beginPath();
      ctx.arc(x, h * 0.5, h * 0.027, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.font = serif ? `600 ${h * 0.66}px Georgia` : `600 ${h * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h * 0.52, w - h * 0.62);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 16;
    return map;
  }, [text, width, height, serif]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={position}>
      <Solid position={[0, 0, 0]} size={[width, height, 0.05]} material={m.metal} />
      <mesh position={[0, 0, 0.026]} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#fff1d5"
          emissiveIntensity={0.33}
          roughness={0.68}
        />
      </mesh>
    </group>
  );
}
