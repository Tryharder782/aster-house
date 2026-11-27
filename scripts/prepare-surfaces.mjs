import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(process.argv[2] || 'sharp');
const root = 'public/assets/architecture';
const jobs = [
  ['.asset-cache/surfaces/stone-color.jpg', 'stone-color', 768, 86],
  ['.asset-cache/surfaces/stone-normal.jpg', 'stone-normal', 512, 82],
  ['.asset-cache/surfaces/stone-rough.jpg', 'stone-rough', 384, 76],
  ['.asset-cache/surfaces/concrete_pavers-Diffuse.jpg', 'pavers-color', 768, 84],
  ['.asset-cache/surfaces/concrete_pavers-nor_gl.jpg', 'pavers-normal', 512, 82],
  ['.asset-cache/surfaces/concrete_pavers-Rough.jpg', 'pavers-rough', 320, 76],
  ['.asset-cache/surfaces/asphalt_01-Diffuse.jpg', 'asphalt-color', 512, 80],
  ['.asset-cache/surfaces/asphalt_01-nor_gl.jpg', 'asphalt-normal', 384, 79],
  ['.asset-cache/surfaces/asphalt_01-Rough.jpg', 'asphalt-rough', 256, 73],
];

await Promise.all(
  jobs.map(([input, name, size, quality]) =>
    sharp(input).resize(size, size).webp({ quality }).toFile(`${root}/${name}.webp`),
  ),
);
