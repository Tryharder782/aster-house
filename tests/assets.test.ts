import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { MeshoptDecoder } from 'meshoptimizer';

const report = JSON.parse(readFileSync('artifacts/environment-models.json', 'utf8'));
beforeAll(async () => {
  await MeshoptDecoder.ready;
});
describe('prepared licensed environment assets', () => {
  for (const asset of report.assets)
    it(`${asset.id}: self-contained, finite geometry with valid indices`, () => {
      const file = readFileSync(`public/assets/environment/${asset.id}.glb`);
      expect(createHash('sha256').update(file).digest('hex')).toBe(asset.sha256);
      expect(file.readUInt32LE(0)).toBe(0x46546c67);
      expect(file.readUInt32LE(8)).toBe(file.length);
      const jsonLength = file.readUInt32LE(12);
      const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
      const bin = file.subarray(28 + jsonLength);
      expect(gltf.buffers.some((b: { uri?: string }) => b.uri)).toBe(false);
      expect(
        gltf.images.every(
          (image: { uri?: string; bufferView?: number }) =>
            !image.uri && Number.isInteger(image.bufferView),
        ),
      ).toBe(true);
      const decoded = new Map<number, Uint8Array>();
      for (const [i, view] of gltf.bufferViews.entries()) {
        const ext = view.extensions?.EXT_meshopt_compression;
        if (!ext) continue;
        expect(ext.byteOffset + ext.byteLength).toBeLessThanOrEqual(bin.length);
        const bytes = new Uint8Array(ext.count * ext.byteStride);
        MeshoptDecoder.decodeGltfBuffer(
          bytes,
          ext.count,
          ext.byteStride,
          bin.subarray(ext.byteOffset, ext.byteOffset + ext.byteLength),
          ext.mode,
          ext.filter,
        );
        decoded.set(i, bytes);
      }
      for (const mesh of gltf.meshes)
        for (const primitive of mesh.primitives) {
          const position = gltf.accessors[primitive.attributes.POSITION];
          const positions = new Float32Array(decoded.get(position.bufferView)!.buffer);
          expect(positions.every(Number.isFinite)).toBe(true);
          for (let i = 0; i < positions.length; i++) {
            expect(positions[i]).toBeGreaterThanOrEqual(position.min[i % 3]);
            expect(positions[i]).toBeLessThanOrEqual(position.max[i % 3]);
          }
          const accessor = gltf.accessors[primitive.indices],
            bytes = decoded.get(accessor.bufferView)!;
          const indices =
            accessor.componentType === 5123
              ? new Uint16Array(bytes.buffer)
              : new Uint32Array(bytes.buffer);
          expect(indices.length % 3).toBe(0);
          expect(indices.every((index) => index < position.count)).toBe(true);
          for (const index of Object.values(primitive.attributes) as number[])
            expect(gltf.accessors[index].count).toBe(position.count);
        }
      if (asset.id === 'tree')
        expect(gltf.nodes.map((n: { name: string }) => n.name)).toEqual(
          expect.arrayContaining(['standard', 'light']),
        );
    });
  it('keeps added model files within 2.1 MB without relying on HTTP compression', () => {
    const bytes = report.assets.reduce(
      (total: number, asset: { id: string }) =>
        total + readFileSync(`public/assets/environment/${asset.id}.glb`).length,
      0,
    );
    expect(bytes).toBeLessThanOrEqual(2_100_000);
  });
});
