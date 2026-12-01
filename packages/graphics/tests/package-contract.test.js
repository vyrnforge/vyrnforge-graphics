import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
test('private candidate exports resolve from built artifacts',async()=>{
    const manifest=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
    assert.equal(manifest.private,true);
    assert.equal(manifest.peerDependenciesMeta.react.optional,true);
    for(const [key,entry] of Object.entries(manifest.exports)){
        assert(entry.types.startsWith('./dist/'));assert(entry.import.startsWith('./dist/'));
        await access(new URL('../'+entry.types,import.meta.url));
        await access(new URL('../'+entry.import,import.meta.url));
        await import(key==='.'?manifest.name:manifest.name+'/'+key.slice(2));
    }
});
