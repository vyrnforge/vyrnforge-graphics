import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateSupportMatrix,validatePhysicalReceipt} from './qualification-evidence.mjs';
import {referenceFrame,compareRgba} from './visual-reference.mjs';
const matrix=JSON.parse(readFileSync(new URL('../../../standards/support-evidence.json',import.meta.url)));
const manifest=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
test('support matrix preserves observed versions and explicitly unverified scopes',()=>{
    validateSupportMatrix(matrix,manifest);
    for(const mutate of [
        m=>m.productionApproved=true,m=>m.declared.node='>=18',m=>m.baseline.archiveSha256='',
        m=>m.observations[0].status='supported',m=>m.observations.find(r=>r.id==='webgl-software').environment.acceleration='physical GPU',
        m=>m.gaps=m.gaps.filter(r=>r.id!=='physical-webgl'),m=>m.gaps[0].jobId='1']){
        const copy=structuredClone(matrix);mutate(copy);assert.throws(()=>validateSupportMatrix(copy,manifest));
    }
});
test('physical evidence intake rejects unreviewed identity, public execution, software and incomplete scenarios',()=>{
    const approved={...matrix.baseline,reviewedMain:true,privateExecutionApproved:true,authorizationId:'fixture-only'};
    const receipt={...matrix.baseline,authorizationId:'fixture-only',trigger:'reviewed-manual',isolation:'private-dedicated',publicUpload:false,
        acceleration:'physical-confirmed',softwareFallback:false,runId:'fixture',deviceId:'fixture',os:'fixture',driver:'fixture',gpuVendor:'fixture',
        gpuModel:'fixture',browser:'fixture',browserVersion:'fixture',renderer:'fixture hardware renderer',capabilityEvidenceSha256:'a'.repeat(64),
        capturePolicyId:'fixture',backend:'webgl2',webgl2:true,cleanCheckout:true,result:'passed',
        scenarios:['capability','render','lifecycle','context-loss','visual','benchmark'].map(id=>({id,result:'passed',evidenceSha256:'b'.repeat(64)}))};
    assert(validatePhysicalReceipt(receipt,approved));
    for(const mutate of [r=>r.checkoutSha='c'.repeat(40),r=>r.archiveSha256='d'.repeat(64),r=>r.trigger='pull_request',
        r=>r.publicUpload=true,r=>r.renderer='ANGLE SwiftShader',r=>r.acceleration='unknown',r=>r.softwareFallback=true,
        r=>r.scenarios.pop(),r=>r.scenarios[0].result='failed',r=>delete r.driver]){
        const copy=structuredClone(receipt);mutate(copy);assert.throws(()=>validatePhysicalReceipt(copy,approved));
    }
    assert.throws(()=>validatePhysicalReceipt(receipt,{...approved,privateExecutionApproved:false}));
    assert.throws(()=>validatePhysicalReceipt(receipt,{...approved,reviewedMain:false}));
});
test('flat reference comparison detects interior color and ordering changes, never treats empty masks as success',()=>{
    const green=referenceFrame('green-front'),red=referenceFrame('red-front');
    const exact=compareRgba(green,green.rgba);assert(exact.passed);assert(exact.comparedPixels>0&&exact.excludedPixels>0);
    const swapped=compareRgba(green,red.rgba);assert(!swapped.passed);assert(swapped.changedPixels>0);
    const altered=green.rgba.slice(),i=green.mask.findIndex(x=>x===1);altered[i*4]=255;
    assert(!compareRgba(green,altered).passed);
    const edge=green.rgba.slice(),j=green.mask.findIndex(x=>x===0);edge[j*4]=255;
    assert(compareRgba(green,edge).passed);
    assert.throws(()=>compareRgba({...green,mask:new Uint8Array(green.mask.length)},green.rgba));
    assert.throws(()=>compareRgba(green,new Uint8Array(4)));
    assert.throws(()=>referenceFrame('unknown'));
});
