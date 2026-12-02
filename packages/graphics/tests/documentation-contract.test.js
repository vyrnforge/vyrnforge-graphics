import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inspectBuiltApi,validateInventory} from './api-inventory.mjs';
const repo=fileURLToPath(new URL('../../../',import.meta.url));
const read=p=>readFileSync(path.join(repo,p),'utf8');
const json=p=>JSON.parse(read(p));
test('documentation API inventory exactly matches all built named runtime and declaration exports',async()=>{
    const manifest=json('packages/graphics/package.json'),inventory=json('docs/api/inventory.json');
    const actual=await inspectBuiltApi(manifest);
    validateInventory(inventory,manifest,actual);
    const missing=structuredClone(inventory);missing.entrypoints[0].symbols.pop();
    assert.throws(()=>validateInventory(missing,manifest,actual),/inventory differs/);
    const changed=structuredClone(inventory);changed.entrypoints.find(e=>e.key==='./3d').symbols.find(s=>s.name==='Scene3D').declaredName='Mesh';
    assert.throws(()=>validateInventory(changed,manifest,actual),/inventory differs/);
    const typed=structuredClone(inventory);typed.entrypoints[0].symbols[0].kind='unknown';
    assert.throws(()=>validateInventory(typed,manifest,actual),/inventory differs/);
    console.log('GRAPHICS_API_INVENTORY_V1 '+JSON.stringify({sourceBaseline:inventory.sourceBaseline,packageVersion:inventory.packageVersion,
        entrypoints:actual.map(e=>({key:e.key,runtime:e.symbols.filter(s=>s.kind==='runtime').length,typeOnly:e.symbols.filter(s=>s.kind==='type-only').length}))}));
});
test('independent docs navigation is complete, native-first and local links resolve',()=>{
    const nav=json('docs/navigation.json');
    assert.equal(nav.schema,'graphics-docs-navigation-v1');
    assert.deepEqual(nav.pages.map(p=>p.id),['start','native-2d','native-3d','react','react-2d','react-3d','api','compatibility','playground']);
    assert.equal(new Set(nav.pages.map(p=>p.path)).size,nav.pages.length);
    const index=read('docs/README.md');
    for(const page of nav.pages){
        assert(/^[\w/-]+\.md$/.test(page.path)&&!page.path.includes('..'));
        if(page.id!=='start')assert(index.includes(']('+page.path+')'),'Missing navigation '+page.path);
        const file='docs/'+page.path;
        for(const m of read(file).matchAll(/\]\(([^)\s]+)\)/g)){
            const link=m[1];
            if(/^(?:https:\/\/|#)/.test(link))continue;
            assert(!/^[a-z][a-z0-9+.-]*:/i.test(link),'Unexpected scheme '+link);
            const target=path.resolve(repo,path.dirname(file),link.split('#')[0]);
            assert(target.startsWith(path.resolve(repo)+path.sep)&&existsSync(target),'Invalid local link '+file+': '+link);
        }
    }
    assert(index.includes('0.10.0-rc.2'));
    assert.match(read('docs/compatibility.md'),/support-evidence\.json/);
    assert.match(read('docs/playground.md'),/No deployment/);
});
