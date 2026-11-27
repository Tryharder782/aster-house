import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

export function makeRubberTextures() {
  const size = 256;
  const color = document.createElement('canvas');
  const normal = document.createElement('canvas');
  color.width = color.height = normal.width = normal.height = size;
  const paint = color.getContext('2d')!;
  const relief = normal.getContext('2d')!;
  const colorPixels = paint.createImageData(size, size);
  const normalPixels = relief.createImageData(size, size);
  const height = new Float32Array(size * size);
  const index = (x: number, y: number) => ((x + size) % size) + ((y + size) % size) * size;
  let seed = 5299;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const shades = new Uint8Array(size * size).fill(94);

  // Overlapping, irregular EPDM granules. Both maps use the same chip pattern.
  for (let chip = 0; chip < 4300; chip++) {
    const cx = Math.floor(random() * size);
    const cy = Math.floor(random() * size);
    const radius = 1.3 + random() * 2.3;
    const aspect = 0.7 + random() * 0.55;
    const tint = 110 + random() * 122;
    const angle = random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let dy = -5; dy <= 5; dy++)
      for (let dx = -5; dx <= 5; dx++) {
        const u = (cos * dx + sin * dy) / radius;
        const v = (-sin * dx + cos * dy) / (radius * aspect);
        const shape = Math.abs(u) ** 2.7 + Math.abs(v) ** 2.7 + random() * 0.18;
        if (shape >= 1) continue;
        const pixel = index(cx + dx, cy + dy);
        const rise = (0.44 + 0.56 * (1 - shape)) * (0.55 + tint / 430);
        if (rise <= height[pixel]) continue;
        height[pixel] = rise;
        shades[pixel] = tint * (0.76 + 0.24 * (1 - shape));
      }
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const pixel = index(x, y);
      const offset = pixel * 4;
      const shade = shades[pixel] + random() * 16;
      colorPixels.data.set([shade, shade, shade, 255], offset);
      const dx = (height[index(x - 1, y)] - height[index(x + 1, y)]) * 0.55;
      const dy = (height[index(x, y + 1)] - height[index(x, y - 1)]) * 0.55;
      const length = Math.hypot(dx, dy, 1);
      normalPixels.data.set(
        [128 + (127 * dx) / length, 128 + (127 * dy) / length, 128 + 127 / length, 255],
        offset,
      );
    }
  paint.putImageData(colorPixels, 0, 0);
  relief.putImageData(normalPixels, 0, 0);
  const maps = [new CanvasTexture(color), new CanvasTexture(normal)] as const;
  maps[0].colorSpace = SRGBColorSpace;
  for (const map of maps) {
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 8;
  }
  return maps;
}
