// Turns the sculptures into public/assets/avatar/*.glb:  node src/avatar/sculpt/build.mjs [pupils|griffin] [only these parts …]
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { deserialize, serialize } from 'node:v8';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { borrow, store } from './clips.mjs';
import { mirror, sculpt, shade } from './sdf.mjs';

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
const OUT = 'public/assets/avatar';
const four = (weights, ids) => {
  const list = Object.entries(weights).filter(([, w]) => w > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = list.reduce((s, [, w]) => s + w, 0), w = list.map(([, v]) => Math.round((v / sum) * 255));
  w[0] += 255 - w.reduce((a, b) => a + b, 0);
  while (list.length < 4) { list.push([list[0][0], 0]); w.push(0); }
  return [list.map(([name]) => { if (ids[name] === undefined) throw new Error(`no bone ${name}`); return ids[name]; }), w];
};
const join = (list) => { const all = { points: [], normals: [], uvs: [], index: [] }; for (const m of list) { const o = all.points.length; all.points.push(...m.points); all.normals.push(...m.normals); all.uvs.push(...(m.uvs ?? m.points.map(() => [0, 0]))); all.index.push(...m.index.map((i) => i + o)); } return all; };

/** The game finds the bones by walking down the tree, so they are counted in that order. */
const count = (BONES) => { const ids = {}, walk = (parent) => { for (const [b, p] of BONES) if (p === parent) { ids[b] = Object.keys(ids).length; walk(b); } }; walk(null); return ids; };
/** One part in both levels of detail, ready to be stored */
function carvePart(part, { BONES, along }) {
  const ids = count(BONES);
  return [[0, 1], [1, part.lod ?? 0.22]].map(([detail, share]) => {
    let m;
    if (!share || (part.sheets && detail)) return null;
    if (part.sheets) m = join(part.sheets); else {
      m = sculpt(part.f, part.box, part.cell, Math.round(part.tris * share), (part.error ?? 0.02) * (detail ? 4 : 1), part.keep);
      if (part.both) m = join([m, mirror(m)]);
    }
    const { points, normals, uvs, index } = m, n = points.length, out = { index: new Uint16Array(index), position: new Int16Array(n * 3), normal: new Int8Array(n * 3), color: new Uint8Array(n * 4), joints: new Uint8Array(n * 4), weights: new Uint8Array(n * 4), uv: part.stripes || part.sheets ? new Uint16Array(n * 2) : null };
    points.forEach((p, i) => {
      const [j, w] = four(part.weights(p), ids), light = shade(part.around ?? part.f ?? (() => 1), p, normals[i], part.reach);
      out.joints.set(j, i * 4); out.weights.set(w, i * 4);
      out.position.set(p.map((c) => Math.round((c / 2) * 32767)), i * 3); out.normal.set(normals[i].map((c) => Math.round(c * 127)), i * 3);
      out.color.set([light, part.tint?.(p) ?? 0, 0, 1].map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255)), i * 4);
      out.uv?.set((part.stripes ? along(p) : uvs[i]).map((c) => Math.round(Math.min(1, Math.max(0, c)) * 65535)), i * 2);
    });
    return out;
  });
}
/** All parts, on several processor cores. With a list of names only these are made anew, the rest comes from the last run. */
async function carveAll(name, PARTS, wanted) {
  const store = `node_modules/.cache/avatar/${name}`, jobs = PARTS.map((part, i) => i).filter((i) => !wanted.length || wanted.some((w) => PARTS[i].name.startsWith(w)) || !existsSync(`${store}/${i}`)), done = PARTS.map((part, i) => ({ name: part.name, slot: part.slot, file: `${store}/${i}` }));
  mkdirSync(store, { recursive: true });
  await Promise.all(Array.from({ length: Math.min(jobs.length, Math.max(1, Math.floor(availableParallelism() / 3))) }, async () => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { name } }), broken = once(worker, 'error').then(([e]) => { throw e; });
    while (jobs.length) { const i = jobs.shift(); worker.postMessage(i); const [answer] = await Promise.race([once(worker, 'message'), broken]); writeFileSync(`${store}/${i}`, serialize(answer.details)); done[i].ms = answer.ms; }
    await worker.terminate();
  }));
  return done.map((d) => ({ ...d, details: deserialize(readFileSync(d.file)) }));
}

/** Parts become meshes called "part|slot|detail". Points are stored as whole numbers for -2 … 2 metres; the game does the rest. */
async function write(name, { BONES, PARTS }, wanted, animate) {
  const doc = new Document(), buffer = doc.createBuffer(), at = Object.fromEntries(BONES.map(([b, , p]) => [b, p])), scene = doc.createScene(), nodes = {};
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  for (const [bone, parent, own] of BONES) {
    nodes[bone] = doc.createNode(bone).setTranslation(own.map((c, i) => c - (parent ? at[parent][i] : 0)));
    if (parent) nodes[parent].addChild(nodes[bone]); else scene.addChild(nodes[bone]);
  }
  let total = 0;
  for (const { name: part, slot, details, ms } of await carveAll(name, PARTS, wanted)) {
    details.forEach((m, detail) => {
      if (!m) return;
      const accessor = (array, type, normalized) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array).setNormalized(normalized);
      const primitive = doc.createPrimitive().setIndices(accessor(m.index, 'SCALAR', false)).setAttribute('POSITION', accessor(m.position, 'VEC3', true)).setAttribute('NORMAL', accessor(m.normal, 'VEC3', true)).setAttribute('COLOR_0', accessor(m.color, 'VEC4', true)).setAttribute('JOINTS_0', accessor(m.joints, 'VEC4', false)).setAttribute('WEIGHTS_0', accessor(m.weights, 'VEC4', true));
      if (m.uv) primitive.setAttribute('TEXCOORD_0', accessor(m.uv, 'VEC2', true));
      scene.addChild(doc.createNode(`${part}|${slot}|${detail}`).setMesh(doc.createMesh().addPrimitive(primitive)));
      total += m.index.length / 3;
    });
    if (ms) console.log(part.padEnd(16), slot.padEnd(8), details.map((m) => (m ? m.index.length / 3 : '-')).join(' / '), 'triangles', `${ms} ms`);
  }
  await animate?.(doc, buffer, nodes);
  mkdirSync(OUT, { recursive: true });
  await new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(`${OUT}/${name}.glb`, doc);
  console.log(`${OUT}/${name}.glb`, Math.round(statSync(`${OUT}/${name}.glb`).size / 1024), 'kB', total, 'triangles');
}

if (!isMainThread) {
  const plan = await import(`./${workerData.name === 'pupils' ? 'pupil' : 'griffin'}.mjs`);
  parentPort.on('message', (i) => { const t = Date.now(); parentPort.postMessage({ details: carvePart(plan.PARTS[i], plan), ms: Date.now() - t }); });
} else {
const [what = 'pupils', ...wanted] = process.argv.slice(2);
if (what === 'pupils') {
  // Free "Standard" version from https://quaternius.itch.io/universal-animation-library, CC0. Only needed for this step, so it is not in the repository.
  const library = process.env.UAL1, pupil = await import('./pupil.mjs');
  if (!library) throw new Error('Set UAL1 to the path of UAL1_Standard.glb');
  const clips = await borrow(library, { walk: ['Walk_Loop', 0.8], jog: ['Jog_Fwd_Loop', 0.6], sprint: ['Sprint_Loop', 0.6] }, pupil.BONES);
  await write('pupils', pupil, wanted, (doc, buffer, nodes) => store(doc, buffer, nodes, clips));
}
else await write('griffin', await import('./griffin.mjs'), wanted);
}
