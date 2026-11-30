import { flowerBeds, isInPlantingIsland, plantingBeds, plantingIslands, walks } from './courtyard';
import { site, sitePaving } from './site';

function bounds({ x, z, width, depth }: { x: number; z: number; width: number; depth: number }) {
  return { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
}
const cutouts = [
  ...Object.values(walks),
  ...[...flowerBeds, ...plantingBeds, ...sitePaving, site.playground, site.guardhouse].map(bounds),
  bounds({ x: 0, z: 0, width: 28.2, depth: 30 }),
];
const islandBounds = plantingIslands.map((island) => ({
  island,
  minX: island.x - island.radiusX * 1.14,
  maxX: island.x + island.radiusX * 1.14,
  minZ: island.z - island.radiusZ * 1.14,
  maxZ: island.z + island.radiusZ * 1.14,
}));
export function isLawn(x: number, z: number) {
  const b = site.bounds;
  const border = 0.24;
  if (x < b.minX + border || x > b.maxX - border || z < b.minZ + border || z > b.maxZ - border)
    return false;
  return (
    !cutouts.some(
      (r) => x >= r.minX - 0.15 && x <= r.maxX + 0.15 && z >= r.minZ - 0.15 && z <= r.maxZ + 0.15,
    ) &&
    !islandBounds.some(
      ({ island, minX, maxX, minZ, maxZ }) =>
        x >= minX && x <= maxX && z >= minZ && z <= maxZ && isInPlantingIsland(island, x, z),
    )
  );
}
