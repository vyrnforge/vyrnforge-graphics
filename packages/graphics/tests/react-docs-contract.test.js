import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {packedSignatures} from './api-signatures.mjs';
import {validateReactInputs} from './local-docs-site.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),repo=fileURLToPath(new URL('../../../',import.meta.url));
test('declaration reference covers every inventoried alias and declared public members',()=>{
    const manifest=JSON.parse(readFileSync(path.join(root,'package.json'),'utf8'));
    const inventory=JSON.parse(readFileSync(path.join(repo,'docs/api/inventory.json'),'utf8'));
    const ref=packedSignatures(root,manifest,inventory);
    assert.equal(ref.symbols.length,new Set(inventory.entrypoints.flatMap(e=>e.symbols.map(s=>s.declaration+':'+s.declaredName))).size);
    assert.equal(ref.symbols.reduce((n,s)=>n+s.exposures.length,0),221);
    const viewport=ref.symbols.find(s=>s.declaredName==='GraphicsViewport');
    assert(viewport.exposures.some(e=>e.name==='GraphicsViewport3D'));
    assert(viewport.declarations[0].members.some(s=>s.includes('pick(clientX: number, clientY: number)')));
    assert(viewport.declarations[0].members.some(s=>s.includes('dispose(): void')));
    assert.equal(ref.support.length,4);
    const changed=structuredClone(inventory);changed.entrypoints.find(e=>e.key==='./3d').symbols.find(s=>s.name==='Scene3D').declaredName='Mesh';
    assert.throws(()=>packedSignatures(root,manifest,changed));
});
test('optional bundles only allow matching packed adapter and locked consumer framework inputs',()=>{
    const consumer=path.resolve('fixture-consumer'),installed=path.join(consumer,'node_modules','@vyrnforge','graphics');
    const prefix='node_modules/@vyrnforge/graphics/dist/';
    const inputs={'docs-source/react-2d.ts':{},'docs-source/react-controller.ts':{},[prefix+'2d/index.js']:{},[prefix+'react/2d.js']:{},[prefix+'react/view.js']:{},
        'node_modules/react/index.js':{},'node_modules/react-dom/client.js':{},'node_modules/scheduler/index.js':{}};
    const outputs={'bundle.js':{imports:[]}};
    assert.equal(validateReactInputs({inputs,outputs},consumer,installed,'2d').sdkInputs.length,3);
    for(const extra of [prefix+'3d/index.js',prefix+'react/3d.js','../packages/graphics/dist/2d/index.js','node_modules/other/index.js'])
        assert.throws(()=>validateReactInputs({inputs:{...inputs,[extra]:{}},outputs},consumer,installed,'2d'));
    const missing={...inputs};delete missing[prefix+'react/2d.js'];assert.throws(()=>validateReactInputs({inputs:missing,outputs},consumer,installed,'2d'));
    assert.throws(()=>validateReactInputs({inputs,outputs:{'bundle.js':{imports:[{path:'react'}]}}},consumer,installed,'2d'));
});
