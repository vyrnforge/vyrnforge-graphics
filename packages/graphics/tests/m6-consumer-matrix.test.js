import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateFixtureLock,validateMatrixReceipt,runtimePins} from './m6-consumer-matrix.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
test('M6 React 18 fixture is isolated, versioned and integrity locked',()=>{
    const manifest=read('./fixtures/react18/package.json'),lock=read('./fixtures/react18/package-lock.json');
    validateFixtureLock(manifest,lock);
    for(const change of [l=>delete l.packages['node_modules/scheduler'],l=>l.packages['node_modules/react'].integrity='',l=>l.packages['node_modules/react'].resolved='https://example.org/react.tgz',l=>l.packages['node_modules/react'].version='19.0.0',l=>l.packages['node_modules/react'].hasInstallScript=true]){
        const copy=structuredClone(lock);change(copy);assert.throws(()=>validateFixtureLock(manifest,copy));
    }
    const workflow=readFileSync(new URL('../../../.github/workflows/ci.yml',import.meta.url),'utf8');
    assert.match(workflow,/node-version: '20\.19\.0'/);assert.match(workflow,/node-version: '22\.16\.0'/);
    assert.match(workflow,/VF_M6_MATRIX: '1'/);assert.match(workflow,/VF_M6_REACT18: '1'/);
});
test('M6 matrix receipt rejects missing cells, unexpected versions, browser cleanup and release claims',()=>{
    const receipt={platform:'linux',arch:'x64',retained:false,productionApproved:false,archiveSha256:'a'.repeat(64),packageTreeSha256:'b'.repeat(64),distSha256:'c'.repeat(64),fixtureLockSha256:'d'.repeat(64),
        rows:runtimePins.flatMap(node=>[null,'18.3.1','19.3.1'].map(react=>({node,react,reactDom:react,imports:react?12:9,ssr:react?2:0,domReads:react?null:0,passed:true}))),
        types:{react:'18.3.12',reactDom:'18.3.1',typescript:'5.9.3',strict:true,skipLibCheck:false,paths:12,passed:true},
        browser:{react:'18.3.1',browser:'chromium',strictMounts:4,picks:2,switchRetained:true,oldDetached:true,allDisposed:true,terminalSurfaces:0,errors:[]}};
    validateMatrixReceipt(receipt);
    for(const mutate of [r=>r.rows.pop(),r=>r.rows[0].node='20.0.0',r=>r.rows[0].passed=false,r=>r.rows[0].domReads=1,r=>r.browser.allDisposed=false,r=>r.types.skipLibCheck=true,r=>r.types.passed=false,r=>r.productionApproved=true,r=>r.retained=true]){
        const copy=structuredClone(receipt);mutate(copy);assert.throws(()=>validateMatrixReceipt(copy));
    }
});
