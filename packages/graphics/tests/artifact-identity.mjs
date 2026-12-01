/** Identity checks for locally created, ephemeral candidate archives. Not an untrusted tar extractor. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';

export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

export async function snapshotTree(root){
    const hash=createHash('sha256'),files=[];
    async function visit(dir,relative=''){
        const entries=await readdir(dir,{withFileTypes:true});
        entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
        for(const e of entries){
            const rel=relative+e.name,absolute=path.join(dir,e.name);
            if(e.isDirectory())await visit(absolute,rel+'/');
            else if(e.isFile()){
                const bytes=await readFile(absolute);
                hash.update(JSON.stringify([rel,bytes.length])+'\n');hash.update(bytes);
                // Raw digests are authoritative; normalized digests and newline counts only diagnose differences.
                const utf8=bytes.toString('utf8');
                const text=Buffer.from(utf8,'utf8').equals(bytes)&&!bytes.includes(0);
                files.push({path:rel,size:bytes.length,sha256:sha256(bytes),
                    lf:text?(utf8.match(/\n/g)??[]).length:null,
                    crlf:text?(utf8.match(/\r\n/g)??[]).length:null,
                    lfNormalizedSha256:text?sha256(utf8.replace(/\r\n/g,'\n')):null});
            }else throw Error('Unexpected non-regular candidate entry: '+rel);
        }
    }
    await visit(root);
    return {sha256:hash.digest('hex'),files};
}
export function requireArchiveMatch(actual,expected){
    assert.match(actual,/^[a-f0-9]{64}$/,'Invalid archive digest');
    if(expected!==undefined){
        assert.match(expected,/^[a-f0-9]{64}$/,'Missing or invalid canonical archive digest');
        assert.equal(actual,expected,'Archive differs from canonical candidate');
    }
}
export function checkInventory(actual,expected){
    const normalize=files=>files.map(f=>({path:f.path,size:f.size})).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
    assert.deepEqual(normalize(actual),normalize(expected),'Extracted payload differs from npm pack inventory');
}
export async function verifyUnchanged({tarball,installed,archiveSha256,packageTreeSha256,distSha256}){
    requireArchiveMatch(sha256(await readFile(tarball)),archiveSha256);
    assert.equal((await snapshotTree(installed)).sha256,packageTreeSha256,'Extracted candidate changed during verification');
    assert.equal((await snapshotTree(path.join(installed,'dist'))).sha256,distSha256,'Extracted dist changed during verification');
}
export function checkBundleInputs(inputs,consumer,installed,sourceRoot){
    const inside=(file,dir)=>file.startsWith(dir+path.sep);
    const dist=path.resolve(installed,'dist'),source=path.resolve(sourceRoot);
    const normalized=Object.keys(inputs).map(p=>path.resolve(consumer,p));
    assert(!normalized.some(p=>inside(p,path.join(source,'dist'))||inside(p,path.join(source,'src'))),'Source SDK used by consumer bundle');
    const sdk=normalized.filter(p=>inside(p,dist));
    for(const file of ['2d/index.js','3d/index.js','react/2d.js','react/3d.js'])
        assert(sdk.includes(path.resolve(dist,file)),'Missing packed SDK bundle input: '+file);
    assert(normalized.filter(p=>inside(p,path.resolve(installed))).every(p=>inside(p,dist)),'Unexpected packed SDK bundle input');
    return sdk.map(p=>path.relative(dist,p).split(path.sep).join('/')).sort();
}
