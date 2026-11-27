// Authoring only: node scripts/prepare-environment-models.mjs <path-to-sharp>
// Inputs are licensed source files in ignored .asset-cache; runtime needs only emitted GLBs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer';
const require = createRequire(import.meta.url),
  sharp = require(process.argv[2] || 'sharp');
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready, MeshoptDecoder.ready]);
const output = 'public/assets/environment';
mkdirSync(output, { recursive: true });
const report = { generatedAt: new Date().toISOString(), meshoptimizer: '1.1.1', assets: [] };
function load(path) {
  const raw = readFileSync(path);
  if (path.endsWith('.glb')) {
    const jsonLength = raw.readUInt32LE(12),
      json = JSON.parse(raw.subarray(20, 20 + jsonLength).toString());
    return {
      json,
      bin: raw.subarray(28 + jsonLength),
      path,
      sha256: createHash('sha256').update(raw).digest('hex'),
    };
  }
  const json = JSON.parse(raw.toString());
  return {
    json,
    bin: readFileSync(join(dirname(path), json.buffers[0].uri)),
    path,
    sha256: createHash('sha256').update(raw).digest('hex'),
  };
}
const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const typed = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
function accessor(source, index) {
  const a = source.json.accessors[index],
    v = source.json.bufferViews[a.bufferView];
  if (a.sparse) throw Error('Sparse source accessor requires an explicit conversion');
  const Type = typed[a.componentType],
    size = components[a.type];
  const start = (v.byteOffset || 0) + (a.byteOffset || 0),
    stride = v.byteStride || Type.BYTES_PER_ELEMENT * size;
  const result = new Type(a.count * size);
  for (let i = 0; i < a.count; i++) {
    const bytes = source.bin.subarray(
      start + i * stride,
      start + i * stride + size * Type.BYTES_PER_ELEMENT,
    );
    new Uint8Array(result.buffer, i * size * Type.BYTES_PER_ELEMENT, bytes.length).set(bytes);
  }
  return { values: result, size, type: a.type };
}
function sampleLeaves(indices, positions, targetLeaves, leafScale) {
  // Keep complete disconnected leaf components; randomly deleting individual triangles tears leaves.
  const vertexCount = positions.length / 3;
  const parent = Int32Array.from({ length: vertexCount }, (_, i) => i);
  const root = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  for (let i = 0; i < indices.length; i += 3) {
    const r = root(indices[i]);
    parent[root(indices[i + 1])] = r;
    parent[root(indices[i + 2])] = r;
  }
  const roots = new Set();
  for (let i = 0; i < vertexCount; i++) roots.add(root(i));
  const keep = new Set(
    [...roots]
      .sort((a, b) => (Math.imul(a + 1, 2654435761) >>> 0) - (Math.imul(b + 1, 2654435761) >>> 0))
      .slice(0, targetLeaves),
  );
  // Modest LOD leaf enlargement maintains canopy coverage as whole leaves are removed.
  const centers = new Map([...keep].map((r) => [r, [0, 0, 0, 0]]));
  for (let i = 0; i < vertexCount; i++) {
    const c = centers.get(root(i));
    if (!c) continue;
    for (let k = 0; k < 3; k++) c[k] += positions[i * 3 + k];
    c[3]++;
  }
  for (let i = 0; i < vertexCount; i++) {
    const c = centers.get(root(i));
    if (!c) continue;
    for (let k = 0; k < 3; k++)
      positions[i * 3 + k] = c[k] / c[3] + (positions[i * 3 + k] - c[k] / c[3]) * leafScale;
  }
  const selected = [];
  for (let i = 0; i < indices.length; i += 3)
    if (keep.has(root(indices[i]))) selected.push(indices[i], indices[i + 1], indices[i + 2]);
  return Uint32Array.from(selected);
}
function simplify(source, primitive, profile, name) {
  const attributes = Object.fromEntries(
    Object.entries(primitive.attributes)
      .filter(
        ([key]) =>
          /^(POSITION|NORMAL|TEXCOORD_[01])$/.test(key) &&
          (key !== 'TEXCOORD_1' ||
            JSON.stringify(source.json.materials[primitive.material]).includes('"texCoord":1')),
      )
      .map(([key, value]) => [key, accessor(source, value)]),
  );
  const pos = attributes.POSITION.values;
  let indices = new Uint32Array(accessor(source, primitive.indices).values);
  const originalTriangles = indices.length / 3;
  const leaf = profile.leaves && name.includes('leaves');
  if (leaf) indices = sampleLeaves(indices, pos, profile.leaves, profile.leafScale);
  const uv = attributes.TEXCOORD_0?.values;
  const target = Math.max(
    12,
    Math.floor((leaf ? profile.leafTriangles * 3 : indices.length * profile.ratio) / 3) * 3,
  );
  if (indices.length > target) {
    [indices] = uv
      ? MeshoptSimplifier.simplifyWithAttributes(
          indices,
          pos,
          3,
          uv,
          2,
          [0.15, 0.15],
          null,
          target,
          profile.error,
          ['Permissive'],
        )
      : MeshoptSimplifier.simplify(indices, pos, 3, target, profile.error);
  }
  // Reindex every attribute using the same map; preserve UV0 and UV1 texture transforms.
  const [remap, count] = MeshoptSimplifier.compactMesh(indices);
  for (const a of Object.values(attributes)) {
    const compact = new Float32Array(count * a.size);
    for (let old = 0; old < remap.length; old++)
      if (remap[old] !== 0xffffffff)
        for (let c = 0; c < a.size; c++)
          compact[remap[old] * a.size + c] = a.values[old * a.size + c];
    a.values = compact;
  }
  return {
    attributes,
    indices,
    originalTriangles,
    triangles: indices.length / 3,
    vertices: count,
    material: primitive.material,
  };
}
async function prepare(id, path, profiles) {
  const source = load(path),
    src = source.json;
  if (src.skins?.length || src.animations?.length)
    throw Error('Only static posed sources are supported');
  const g = {
    asset: { version: '2.0', generator: 'Property Explorer licensed static-asset preparation' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    accessors: [],
    bufferViews: [],
    materials: structuredClone(src.materials),
    textures: structuredClone(src.textures || []),
    images: [],
    samplers: structuredClone(src.samplers || []),
    buffers: [],
    extensionsUsed: [
      ...new Set([...(src.extensionsUsed || []), 'EXT_meshopt_compression', 'EXT_texture_webp']),
    ],
    extensionsRequired: ['EXT_meshopt_compression', 'EXT_texture_webp'],
  };
  const chunks = [],
    details = [];
  let length = 0,
    fallback = 0;
  const append = (bytes) => {
    const pad = (4 - (length % 4)) % 4;
    if (pad) {
      chunks.push(Buffer.alloc(pad));
      length += pad;
    }
    const offset = length;
    const b = Buffer.from(bytes);
    chunks.push(b);
    length += b.length;
    return offset;
  };
  const compressed = (values, size, mode, type, semantic) => {
    const count = values.length / size,
      stride = values.BYTES_PER_ELEMENT * size;
    let input = new Uint8Array(values.buffer, values.byteOffset, values.byteLength),
      filter;
    if (mode === 'ATTRIBUTES') {
      input = MeshoptEncoder.encodeFilterExp(
        values,
        count,
        stride,
        semantic === 'POSITION' ? 16 : semantic === 'NORMAL' ? 10 : 12,
        'SharedVector',
      );
      filter = 'EXPONENTIAL';
    }
    const encoded = MeshoptEncoder.encodeGltfBuffer(input, count, stride, mode, 0);
    const decoded = new Uint8Array(count * stride);
    MeshoptDecoder.decodeGltfBuffer(decoded, count, stride, encoded, mode, filter);
    const view =
      g.bufferViews.push({
        buffer: 1,
        byteOffset: fallback,
        byteLength: decoded.length,
        ...(mode === 'ATTRIBUTES' ? { byteStride: stride, target: 34962 } : { target: 34963 }),
        extensions: {
          EXT_meshopt_compression: {
            buffer: 0,
            byteOffset: append(encoded),
            byteLength: encoded.length,
            byteStride: stride,
            count,
            mode,
            ...(filter ? { filter } : {}),
          },
        },
      }) - 1;
    fallback += decoded.length;
    const a = {
      bufferView: view,
      componentType: mode === 'ATTRIBUTES' ? 5126 : values.BYTES_PER_ELEMENT === 2 ? 5123 : 5125,
      count,
      type,
    };
    if (semantic === 'POSITION') {
      const positions = new Float32Array(decoded.buffer);
      a.min = [Infinity, Infinity, Infinity];
      a.max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < positions.length; i++) {
        if (!Number.isFinite(positions[i])) throw Error('Invalid encoded position');
        a.min[i % 3] = Math.min(a.min[i % 3], positions[i]);
        a.max[i % 3] = Math.max(a.max[i % 3], positions[i]);
      }
    }
    return g.accessors.push(a) - 1;
  };
  for (const profile of profiles) {
    const meshMap = new Map();
    for (const [meshIndex, mesh] of src.meshes.entries()) {
      if (id !== 'tree' && /teeth|eyelash|eyebrow/i.test(mesh.name)) continue;
      const primitives = [];
      for (const primitive of mesh.primitives) {
        const name = src.materials[primitive.material].name || '';
        const p = simplify(source, primitive, profile, name);
        const attrs = Object.fromEntries(
          Object.entries(p.attributes).map(([key, a]) => [
            key,
            compressed(a.values, a.size, 'ATTRIBUTES', a.type, key),
          ]),
        );
        const indexValues = p.vertices < 65536 ? new Uint16Array(p.indices) : p.indices;
        primitives.push({
          attributes: attrs,
          indices: compressed(indexValues, 1, 'TRIANGLES', 'SCALAR', 'INDEX'),
          material: primitive.material,
        });
        details.push({
          lod: profile.name,
          material: name,
          sourceTriangles: p.originalTriangles,
          triangles: p.triangles,
          vertices: p.vertices,
        });
      }
      meshMap.set(meshIndex, g.meshes.length);
      g.meshes.push({ name: `${id}_${profile.name}_${mesh.name || 'mesh'}`, primitives });
    }
    const nodeOffset = g.nodes.length;
    g.nodes.push(
      ...src.nodes.map((node) => ({
        ...structuredClone(node),
        extras: undefined,
        name: `${profile.name}_${node.name || 'node'}`,
        mesh: meshMap.get(node.mesh),
        ...(node.children ? { children: node.children.map((i) => i + nodeOffset) } : {}),
      })),
    );
    const roots = src.scenes[src.scene || 0].nodes.map((i) => i + nodeOffset);
    if (profiles.length > 1) {
      g.scenes[0].nodes.push(g.nodes.length);
      g.nodes.push({ name: profile.name, children: roots });
    } else g.scenes[0].nodes.push(...roots);
  }
  // Prune unused facial-detail materials/images, not just their meshes.
  const materialIds = [
    ...new Set(g.meshes.flatMap((mesh) => mesh.primitives.map((p) => p.material))),
  ];
  const materialMap = new Map(materialIds.map((old, i) => [old, i]));
  g.materials = materialIds.map((i) => g.materials[i]);
  for (const mesh of g.meshes)
    for (const p of mesh.primitives) p.material = materialMap.get(p.material);
  const textureInfos = [];
  const visit = (value) => {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (key.endsWith('Texture') && Number.isInteger(child?.index)) textureInfos.push(child);
      visit(child);
    }
  };
  g.materials.forEach(visit);
  const textureIds = [...new Set(textureInfos.map((info) => info.index))];
  const textureMap = new Map(textureIds.map((old, i) => [old, i]));
  const imageIds = [...new Set(textureIds.map((i) => src.textures[i].source))];
  const imageMap = new Map(imageIds.map((old, i) => [old, i]));
  textureInfos.forEach((info) => {
    info.index = textureMap.get(info.index);
  });
  for (const i of imageIds) {
    const image = src.images[i];
    const bytes = image.uri
      ? readFileSync(join(dirname(path), image.uri))
      : (() => {
          const v = src.bufferViews[image.bufferView];
          return source.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
        })();
    const size = /nor|hair|rough|arm/i.test(image.name || image.uri || '') ? 256 : 384;
    let imagePipeline = sharp(bytes).resize({
      width: size,
      height: size,
      fit: 'inside',
      withoutEnlargement: true,
    });
    if (id === 'tree' && image.name.includes('leaves_diff')) {
      const color = await imagePipeline.removeAlpha().toBuffer();
      const { width, height } = await sharp(color).metadata();
      const alpha = await sharp('.asset-cache/tree-small-02/textures/leaves-alpha.png')
        .resize(width, height)
        .extractChannel(0)
        .toBuffer();
      imagePipeline = sharp(color).joinChannel(alpha);
    }
    const webp = await imagePipeline.webp({ quality: 82, alphaQuality: 95 }).toBuffer();
    g.images.push({
      name: image.name || `${id}_${i}`,
      mimeType: 'image/webp',
      bufferView:
        g.bufferViews.push({ buffer: 0, byteOffset: append(webp), byteLength: webp.length }) - 1,
    });
  }
  // All textures refer to WebP through its explicit extension; no hidden network fallback.
  g.textures = textureIds.map((i) => {
    const t = structuredClone(src.textures[i]);
    t.extensions = { ...t.extensions, EXT_texture_webp: { source: imageMap.get(t.source) } };
    delete t.source;
    return t;
  });
  if (id === 'tree') {
    for (const material of g.materials) {
      material.alphaMode = 'OPAQUE';
      material.pbrMetallicRoughness.roughnessFactor = 0.85;
      if (material.name.includes('leaves')) {
        material.alphaMode = 'MASK';
        material.alphaCutoff = 0.45;
        material.pbrMetallicRoughness.baseColorFactor = [0.9, 1, 0.8, 1];
      }
    }
  }
  const bin = Buffer.concat(chunks);
  const pad = (4 - (bin.length % 4)) % 4;
  const paddedBin = Buffer.concat([bin, Buffer.alloc(pad)]);
  g.buffers = [
    { byteLength: paddedBin.length },
    { byteLength: fallback, extensions: { EXT_meshopt_compression: { fallback: true } } },
  ];
  const json = Buffer.from(JSON.stringify(g)),
    paddedJson = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
  const header = Buffer.alloc(20);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + paddedJson.length + paddedBin.length, 8);
  header.writeUInt32LE(paddedJson.length, 12);
  header.writeUInt32LE(0x4e4f534a, 16);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(paddedBin.length);
  binHeader.writeUInt32LE(0x004e4942, 4);
  const file = Buffer.concat([header, paddedJson, binHeader, paddedBin]);
  writeFileSync(`${output}/${id}.glb`, file);
  report.assets.push({
    id,
    sourcePath: path,
    sourceSha256: source.sha256,
    bytes: file.length,
    sha256: createHash('sha256').update(file).digest('hex'),
    profiles,
    primitives: details,
  });
  console.log(
    `${id}: ${(file.length / 1e6).toFixed(3)} MB; ${details.reduce((n, p) => n + p.triangles, 0)} triangles across LODs`,
  );
}
await prepare('tree', '.asset-cache/tree-small-02/source.gltf', [
  {
    name: 'standard',
    ratio: 0.08,
    error: 0.004,
    leaves: 9000,
    leafScale: 1.25,
    leafTriangles: 40000,
  },
  { name: 'light', ratio: 0.025, error: 0.009, leaves: 3400, leafScale: 1.9, leafTriangles: 12000 },
]);
for (const id of ['daniel', 'sage', 'leo'])
  await prepare(id, `.asset-cache/people/${id}.glb`, [
    { name: 'standard', ratio: 0.12, error: 0.0025 },
  ]);
writeFileSync('artifacts/environment-models.json', JSON.stringify(report, null, 2));
