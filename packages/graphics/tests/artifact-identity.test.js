import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {sha256,snapshotTree,requireArchiveMatch,checkInventory,verifyUnchanged,checkBundleInputs} from './artifact-identity.mjs';

test('canonical digest comparison rejects missing, invalid or different archive identity',()=>{
    const digest='a'.repeat(64);
    requireArchiveMatch(digest,undefined);
    requireArchiveMatch(digest,digest);
    for(const invalid of ['',null,'x','b'.repeat(64)])assert.throws(()=>requireArchiveMatch(digest,invalid));
    assert.throws(()=>requireArchiveMatch('bad',undefined));
});
test('extracted inventory and byte identity detect mutation, deletion and archive replacement',async()=>{
    const root=await mkdtemp(path.join(tmpdir(),'vf artifact-'));
    try{
        const installed=path.join(root,'package'),tarball=path.join(root,'archive.tgz'),dist=path.join(installed,'dist');
        await mkdir(dist,{recursive:true});await writeFile(path.join(dist,'entry.js'),'export {};');
        await writeFile(path.join(installed,'LICENSE'),'license');await writeFile(tarball,'archive');
        const initial=await snapshotTree(installed),d=await snapshotTree(dist);
        checkInventory(initial.files,[...initial.files].reverse());
        assert.throws(()=>checkInventory(initial.files,initial.files.slice(1)));
        assert.throws(()=>checkInventory(initial.files,initial.files.map(f=>({...f,size:f.size+1}))));
        const identity={installed,tarball,archiveSha256:sha256('archive'),packageTreeSha256:initial.sha256,distSha256:d.sha256};
        await verifyUnchanged(identity);
        await writeFile(path.join(dist,'entry.js'),'export {x};');
        await assert.rejects(verifyUnchanged(identity),/Extracted candidate changed/);
        await writeFile(path.join(dist,'entry.js'),'export {};');
        await rm(path.join(installed,'LICENSE'));
        await assert.rejects(verifyUnchanged(identity),/Extracted candidate changed/);
        await writeFile(path.join(installed,'LICENSE'),'license');
        await writeFile(tarball,'changed');
        await assert.rejects(verifyUnchanged(identity),/Archive differs/);
    }finally{await rm(root,{recursive:true,force:true});}
});
test('bundle provenance requires all packed dimensional inputs and rejects source fallback',()=>{
    const consumer=path.resolve('isolated-consumer'),installed=path.join(consumer,'node_modules','@vyrnforge','graphics'),source=path.resolve('repository-sdk');
    const inputs=Object.fromEntries(['2d/index.js','3d/index.js','react/2d.js','react/3d.js'].map(f=>[path.join(installed,'dist',f),{}]));
    assert.equal(checkBundleInputs(inputs,consumer,installed,source).length,4);
    assert.throws(()=>checkBundleInputs({},consumer,installed,source),/Missing packed/);
    assert.throws(()=>checkBundleInputs({...inputs,[path.join(source,'dist','index.js')]:{}},consumer,installed,source),/Source SDK/);
});
