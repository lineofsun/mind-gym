import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { dependency, qa, root } from './deps.mjs';

const { Document, NodeIO } = await dependency('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTTextureWebP } = await dependency('@gltf-transform/extensions');
const { dequantize, weld, simplify, meshopt, prune, compactPrimitive } = await dependency('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await dependency('meshoptimizer', 'index.js');
const { default: sharp } = await dependency('sharp', 'lib/index.js');
const THREE = await dependency('three', 'build/three.module.js');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
sharp.concurrency(1);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
  'meshopt.decoder': MeshoptDecoder,
});
const sources = JSON.parse(fs.readFileSync(path.join(qa, 'sources.json'), 'utf8'));
const output = path.join(root, 'web/public/models/interior');
fs.mkdirSync(output, { recursive: true });
const documents = [];
const swatches = [];
const styleColors = {
  frame:'#363e48', metal:'#abb5bf', rubber:'#171b20', accent:'#eabf4e',
  dark:'#252c35', pad:'#253442', carcass:'#c4c9cc', screen:'#21425b',
  soft:'#537f80', floor:'#30363b', timber:'#97744f', glass:'#c8dfe5',
  wood:'#a47a50', woodDark:'#725238', plant:'#456c4e', carpet:'#596a72', lamp:'#f4db99',
};
function materialValues(material) {
  assert(!material.getBaseColorTexture(), 'Textured source needs a separate reviewed bake');
  assert(!material.getMetallicRoughnessTexture(), 'Unexpected material map');
  const color = styleColors[material.getName()]
    ? new THREE.Color(styleColors[material.getName()]).toArray()
    : material.getBaseColorFactor().slice(0, 3);
  return [...color, material.getRoughnessFactor(), material.getMetallicFactor()];
}
function swatchIndex(values) {
  const key = values.map(v => v.toFixed(5)).join(',');
  const existing = swatches.findIndex(s => s.key === key);
  if (existing >= 0) return existing;
  swatches.push({ key, values });
  return swatches.length - 1;
}
for (const record of sources) {
  const doc = await io.read(record.localSource);
  await doc.transform(dequantize());
  for (const mat of doc.getRoot().listMaterials()) swatchIndex(materialValues(mat));
  documents.push({ record, doc });
}
// Constant-colour source materials need no photographic 1K maps. A 256px
// lossless palette preserves exact colours/PBR while staying below the 1K cap.
const atlasSize = 256;
const columns = 16;
const cell = atlasSize / columns;
assert(swatches.length <= columns * columns);
const colorPixels = Buffer.alloc(atlasSize * atlasSize * 3);
const pbrPixels = Buffer.alloc(atlasSize * atlasSize * 3);
for (let i = 0; i < swatches.length; i++) {
  const [r, g, b, roughness, metalness] = swatches[i].values;
  const c = new THREE.Color(r, g, b).convertLinearToSRGB();
  const rgb = [c.r, c.g, c.b].map(v => Math.round(Math.max(0, Math.min(1, v)) * 255));
  for (let y = Math.floor(i / columns) * cell; y < (Math.floor(i / columns) + 1) * cell; y++) {
    for (let x = (i % columns) * cell; x < ((i % columns) + 1) * cell; x++) {
      const p = (y * atlasSize + x) * 3;
      colorPixels.set(rgb, p);
      pbrPixels.set([255, Math.round(roughness * 255), Math.round(metalness * 255)], p);
    }
  }
}
const raw = { width: atlasSize, height: atlasSize, channels: 3 };
const colorWebp = await sharp(colorPixels, { raw }).webp({ lossless: true }).toBuffer();
const pbrWebp = await sharp(pbrPixels, { raw }).webp({ lossless: true }).toBuffer();
const paletteHash = crypto.createHash('sha256').update(colorWebp).update(pbrWebp).digest('hex');
const manifest = {
  version: 1,
  generatedAt: new Date().toISOString(),
  units: 'meter', upAxis: '+Y', frontAxis: '+Z', origin: 'bottom-center',
  materialKey: `interior-palette-${paletteHash.slice(0, 12)}`,
  texturePolicy: { maxDimension: 1024, actualDimension: atlasSize, format: 'image/webp', embedded: true, maps: ['baseColor', 'metallicRoughness'] },
  usage: '정적 인테리어용. GLTFLoader.setMeshoptDecoder 필요. 같은 materialKey는 재질 공유 가능. 충돌·운동 시연 리그 없음.',
  scaleBasis: '파일 좌표 경계에서 산출한 미터 치수. 제조사 실측값이 아님. 일부 소품은 일반 크기로 보정하며 축별 보정값을 processing.scaleCorrectionXYZ에 기록.',
  models: [],
};
for (const { record, doc } of documents) {
  const positions = [], normals = [], uvs = [];
  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const sourceMaterials = new Set();
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const matrix = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix);
    for (const primitive of mesh.listPrimitives()) {
      assert.equal(primitive.getMode(), 4, 'Only triangle sources accepted');
      const pos = primitive.getAttribute('POSITION');
      const norm = primitive.getAttribute('NORMAL');
      const mat = primitive.getMaterial();
      assert(pos && norm && mat, 'Missing geometry or material');
      assert(!primitive.getAttribute('COLOR_0'), 'Source vertex colors need a reviewed bake');
      sourceMaterials.add(mat.getName());
      const paletteIndex = swatchIndex(materialValues(mat));
      const uv = [(paletteIndex % columns + .5) / columns, (Math.floor(paletteIndex / columns) + .5) / columns];
      const idx = primitive.getIndices();
      const count = idx ? idx.getCount() : pos.getCount();
      for (let t = 0; t < count; t += 3) {
        const winding = matrix.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
        for (const corner of winding) {
          const index = idx ? idx.getScalar(t + corner) : t + corner;
          vertex.fromArray(pos.getElement(index, [])).applyMatrix4(matrix);
          normal.fromArray(norm.getElement(index, [])).applyNormalMatrix(normalMatrix);
          assert([...vertex.toArray(), ...normal.toArray()].every(Number.isFinite));
          box.expandByPoint(vertex);
          positions.push(...vertex.toArray()); normals.push(...normal.toArray()); uvs.push(...uv);
        }
      }
    }
  }
  if (record.id === 'rowing-machine') {
    // The published static rail had a visible gap above its rear floor foot.
    // Add a small generic support; the downloaded source remains untouched.
    const support = new THREE.BoxGeometry(.065,.33,.08).toNonIndexed();
    const paletteIndex = swatchIndex(materialValues(doc.getRoot().listMaterials().find(m=>m.getName()==='frame')));
    const uv = [(paletteIndex % columns + .5)/columns,(Math.floor(paletteIndex/columns)+.5)/columns];
    for (let i=0;i<support.attributes.position.count;i++) {
      vertex.fromBufferAttribute(support.attributes.position,i).add(new THREE.Vector3(0,.19,1.04));
      normal.fromBufferAttribute(support.attributes.normal,i);
      positions.push(...vertex.toArray());normals.push(...normal.toArray());uvs.push(...uv);box.expandByPoint(vertex);
    }
    support.dispose();
  }
  const originalSize = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = record.targetWidth ? record.targetWidth / originalSize.x : record.targetHeight ? record.targetHeight / originalSize.y : 1;
  const xOnly = ['dumbbell-light','dumbbell-medium','dumbbell-heavy','barbell-loaded','olympic-bar'].includes(record.id);
  const scaleXYZ = xOnly ? [scale, 1, 1] : [scale, scale, scale];
  if (record.id === 'yoga-mat') scaleXYZ[1] = .012 / originalSize.y;
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (positions[i] - center.x) * scaleXYZ[0];
    positions[i + 1] = (positions[i + 1] - box.min.y) * scaleXYZ[1];
    positions[i + 2] = (positions[i + 2] - center.z) * scaleXYZ[2];
    normal.fromArray(normals, i).set(normal.x/scaleXYZ[0], normal.y/scaleXYZ[1], normal.z/scaleXYZ[2]).normalize();
    normals.splice(i, 3, ...normal.toArray());
    if (record.id === 'incline-bench') {
      positions[i] *= -1; positions[i+2] *= -1;
      normals[i] *= -1; normals[i+2] *= -1;
    }
  }
  const result = new Document();
  result.createExtension(EXTTextureWebP).setRequired(true);
  const buffer = result.createBuffer();
  const colorTexture = result.createTexture('interior-color-palette').setImage(colorWebp).setMimeType('image/webp');
  const pbrTexture = result.createTexture('interior-metal-rough-palette').setImage(pbrWebp).setMimeType('image/webp');
  const material = result.createMaterial(manifest.materialKey)
    .setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(colorTexture)
    .setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(pbrTexture);
  for (const info of [material.getBaseColorTextureInfo(), material.getMetallicRoughnessTextureInfo()]) {
    info.setMagFilter(9728).setMinFilter(9728).setWrapS(33071).setWrapT(33071);
  }
  const accessor = (name, type, array) => result.createAccessor(name).setType(type).setArray(new Float32Array(array)).setBuffer(buffer);
  const primitive = result.createPrimitive()
    .setAttribute('POSITION', accessor('position', 'VEC3', positions))
    .setAttribute('NORMAL', accessor('normal', 'VEC3', normals))
    .setAttribute('TEXCOORD_0', accessor('uv', 'VEC2', uvs))
    .setMaterial(material);
  const mesh = result.createMesh(record.id).addPrimitive(primitive);
  const node = result.createNode(record.id).setMesh(mesh);
  result.createScene('interior').addChild(node);
  await result.transform(weld());
  const sourceTriangles = positions.length / 9;
  if (sourceTriangles > record.maxTriangles) {
    await result.transform(simplify({ simplifier: MeshoptSimplifier, ratio: (record.maxTriangles - 120) / sourceTriangles, error: .025, lockBorder: false }));
  }
  let triangles = primitive.getIndices().getCount() / 3;
  if (triangles > record.maxTriangles) {
    const p = primitive.getAttribute('POSITION');
    const n = primitive.getAttribute('NORMAL');
    const uv = primitive.getAttribute('TEXCOORD_0');
    const attributes = new Float32Array(p.getCount() * 5);
    for (let i = 0; i < p.getCount(); i++) {
      attributes.set([...n.getElement(i, []), ...uv.getElement(i, [])], i * 5);
    }
    // Permit hard-normal seam collapses while weighting palette boundaries.
    const [indices] = MeshoptSimplifier.simplifyWithAttributes(
      new Uint32Array(primitive.getIndices().getArray()), p.getArray(), 3,
      attributes, 5, [.01, .01, .01, 10, 10], null,
      (record.maxTriangles - 120) * 3, .1, ['Permissive'],
    );
    primitive.getIndices().setArray(indices);
    triangles = primitive.getIndices().getCount() / 3;
  }
  assert(triangles <= record.maxTriangles, `${record.id}: ${triangles} > ${record.maxTriangles}`);
  compactPrimitive(primitive);
  // Simplification may remove a low foot vertex. Re-center the surviving
  // indexed surface so placement at y=0 remains exact after reduction.
  const finalPos = primitive.getAttribute('POSITION');
  const finalBox = new THREE.Box3();
  for (const index of primitive.getIndices().getArray()) {
    finalBox.expandByPoint(vertex.fromArray(finalPos.getElement(index, [])));
  }
  const finalCenter = finalBox.getCenter(new THREE.Vector3());
  for (let i = 0; i < finalPos.getCount(); i++) {
    const point = finalPos.getElement(i, []);
    finalPos.setElement(i, [point[0] - finalCenter.x, point[1] - finalBox.min.y, point[2] - finalCenter.z]);
  }
  const size = finalBox.getSize(new THREE.Vector3());
  await result.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const dir = path.join(output, record.category);
  fs.mkdirSync(dir, { recursive: true });
  const filename = path.join(dir, `${record.id}.glb`);
  await io.write(filename, result);
  const bytes = fs.readFileSync(filename);
  const src = record.source.asset;
  const license = {
    name: src.license.name, spdx: 'CC0-1.0', author: src.contributor.name,
    url: src.license.url, sourceUrl: record.source.pageUrl,
    attribution: `${src.title} by ${src.contributor.name}, CC0 1.0; modified for MIND GYM.`,
  };
  manifest.models.push({
    id: record.id, name: record.nameKo, nameKo: record.nameKo,
    url: `/models/interior/${record.category}/${record.id}.glb`,
    kind: record.id, category: record.category,
    bounds: { width: +size.x.toFixed(5), depth: +size.z.toFixed(5), height: +size.y.toFixed(5) },
    sizeMeters: size.toArray().map(v => +v.toFixed(5)),
    triangles, maxTriangles: record.maxTriangles, materials: 1, meshes: 1,
    bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    license, aiGenerated: src.aiGenerated, aiModel: src.aiModel ?? null,
    recommendedZones: record.zones.map(z => ({'free-weights':'free','upper-body':'upper','lower-body':'lower','lounge':'reception'}[z] ?? z)), mount: record.mount ?? 'floor',
    frontAxis: '+Z', origin: 'bottom-center', materialKey: manifest.materialKey,
    source: { id: record.sourceId, title: src.title, url: record.source.pageUrl, original: record.source.downloadedFilename, sha256: record.source.sha256 },
    processing: { sourceTriangles: sourceTriangles-(record.id==='rowing-machine'?12:0), sourceMaterials: [...sourceMaterials], scaleCorrectionXYZ: scaleXYZ, animation: 'static-rest-pose', materialsMerged: true, alpha: 'opaque', palette: '256px-lossless-webp', colorAdjustment: 'MIND GYM graphite / warm yellow / muted teal', geometryRepairs: record.id==='rowing-machine'?['후단 레일과 바닥 받침 사이 지지대 추가 12 triangles']:record.id==='incline-bench'?['패드 정면이 +Z를 향하도록 Y축 180도 회전']:[], compression: 'EXT_meshopt_compression' },
    orientationReview: 'contact-sheet.png 및 contact-sheet-back.png의 실제 출력 GLB로 확인',
  });
  console.log(`${record.id}: ${sourceTriangles} -> ${triangles} tris, ${bytes.length} bytes`);
}
manifest.totalBytes = manifest.models.reduce((sum, m) => sum + m.bytes, 0);
manifest.totalTriangles = manifest.models.reduce((sum, m) => sum + m.triangles, 0);
assert(manifest.totalBytes < 8_000_000);
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`READY ${manifest.models.length} models / ${manifest.totalBytes} bytes / ${manifest.totalTriangles} triangles`);
