import { strict as assert } from 'node:assert';
import { build } from 'esbuild';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const dir = path.dirname(fileURLToPath(import.meta.url));
const { outputFiles } = await build({
  entryPoints: [path.join(dir, 'react-3d-config.ts')],
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const { defaultScene, presets, sceneSource } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const vectorBuild = await build({entryPoints:[path.join(dir,'react-2d-config.ts')],bundle:true,write:false,platform:'node',format:'esm'});
const { defaultVector, vectorPresets, vectorSource } = await import('data:text/javascript;base64,'+Buffer.from(vectorBuild.outputFiles[0].text).toString('base64'));
const temp = await mkdtemp(path.join(dir, '.studio-check-'));
try {
  const custom = defaultScene();
  custom.backend = 'webgl'; custom.playing = true; custom.companion = true;
  custom.objects.Model.geometry = 'box'; custom.objects.Companion.geometry = 'sphere';
  custom.objects.Companion.lod = true; custom.objects.Companion.texture = true;
  custom.objects.Model.roughness = .15; custom.lightPower = 2; custom.shadows = true;
  const generated = sceneSource(custom);
  assert.match(generated, /Geometry\.box\(\)/);
  assert.match(generated, /GeometryLOD/);
  assert.match(generated, /mode="continuous"/);
  assert.match(generated, /lightPower = 2/);
  assert.match(generated, /SurfaceTexture\.procedural/);
  assert.equal(sceneSource(defaultScene()), sceneSource(defaultScene()));
  assert.doesNotMatch(sceneSource(defaultScene()), /Companion/);
  const configs = [...presets.map(preset => preset.create()), custom];
  await Promise.all(configs.map((config, index) => writeFile(path.join(temp, 'scene-' + index + '.tsx'), sceneSource(config))));
  const customVector = {...defaultVector(),kind:'tilemap',mapSize:256,backend:'svg',overlay:true,foreground:true,playing:true};
  const vectorConfigs = [...vectorPresets.map(preset=>preset.create()),customVector];
  assert.match(vectorSource(customVector), /65536/);
  assert.match(vectorSource(customVector), /Layer2D\('Artwork', 2\)/);
  assert.match(vectorSource(customVector), /backend="svg"/);
  assert.equal(vectorSource(defaultVector()),vectorSource(defaultVector()));
  await Promise.all(vectorConfigs.map((config,index)=>writeFile(path.join(temp,'vector-'+index+'.tsx'),vectorSource(config))));
  await writeFile(path.join(temp, 'tsconfig.json'), JSON.stringify({ extends: '../tsconfig.json', include: ['*.tsx'] }));
  execFileSync(process.execPath, [path.resolve(dir, '../../../node_modules/typescript/bin/tsc'), '--noEmit', '-p', path.join(temp, 'tsconfig.json')], { stdio: 'inherit' });
  console.log('Generated React TSX type-checked for ' + (configs.length + vectorConfigs.length) + ' scene configurations.');
} finally {
  await rm(temp, { recursive: true, force: true });
}
