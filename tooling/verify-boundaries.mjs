import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const packageRoot = path.join(root, 'packages/graphics');
const require = createRequire(path.join(packageRoot, 'package.json'));
const { build } = require('esbuild');
const manifest = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'));
assert.equal(manifest.private, true);
assert.deepEqual(manifest.dependencies ?? {}, {});
assert.equal(manifest.peerDependenciesMeta.react.optional, true);
const threeOnly = /^(?:3d\/|core\.js$|rendering\.js$|spatial\.js$|advanced\.js$|viewport\.js$)/;
for (const [entry, dimension, framework] of [['2d','2d',false],['3d','3d',false],['react/2d','2d',true],['react/3d','3d',true]]) {
  const result = await build({absWorkingDir: root,stdin:{contents:'export * from '+JSON.stringify('@vyrnforge/graphics/'+entry),resolveDir:packageRoot,sourcefile:'boundary-entry.js'},bundle:true,write:false,format:'esm',metafile:true,platform:'browser',external:['react','react/*']});
  const inputs = Object.keys(result.metafile.inputs).map(p=>p.replaceAll('\\','/'));
  const engine = inputs.filter(p=>p.includes('packages/graphics/dist/')).map(p=>p.split('packages/graphics/dist/')[1]);
  assert(engine.length, entry+' did not resolve built SDK');
  assert(engine.some(p=>dimension==='2d'?p.startsWith('2d/'):threeOnly.test(p)), entry+' did not include expected engine');
  assert(!engine.some(p=>dimension==='2d'?threeOnly.test(p):p.startsWith('2d/')),entry+' includes opposite engine');
  if (!framework) {
    assert(!engine.some(p=>p.startsWith('react/')),entry+' includes React adapter');
    assert(!Object.values(result.metafile.outputs).some(o=>o.imports.some(i=>/^react(?:\/|$)/.test(i.path))),entry+' imports React');
  }
  console.log(entry+': '+engine.length+' SDK modules; '+result.outputFiles[0].contents.length+' unminified bundle bytes');
}
