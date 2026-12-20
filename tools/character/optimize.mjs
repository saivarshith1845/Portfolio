// Shrinks the raw sculpt into the file the site loads.
//   node tools/character/optimize.mjs build/character-raw.glb public/models/character.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplifyPrimitive, prune, dedup, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';

const [, , input, output] = process.argv;
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(input);
await doc.transform(weld());
for (const mesh of doc.getRoot().listMeshes()) {
  // the mirrored lenses fill the screen in the opening shot, so they stay smooth
  if (mesh.getName() === 'mirrors') continue;
  for (const prim of mesh.listPrimitives()) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: 0.24, error: 0.0007 });
}
await doc.transform(
  prune(),
  dedup(),
  quantize({ quantizePosition: 14, quantizeNormal: 12, quantizeTexcoord: 12, quantizeColor: 8, quantizeWeight: 8 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
await io.write(output, doc);
let tris = 0;
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
  const n = p.getIndices().getCount() / 3;
  tris += n;
  console.log(m.getName().padEnd(10), n);
}
console.log('triangles', tris);
