import assert from 'node:assert/strict';
const sha=(value,length)=>typeof value==='string'&&new RegExp('^[a-f0-9]{'+length+'}$').test(value);
const present=value=>typeof value==='string'&&value.trim().length>0;
const runId=value=>typeof value==='string'&&/^[1-9]\d*$/.test(value);
export function checkIdentity(value){
    assert(value&&sha(value.checkoutSha,40),'Exact checkout required');
    for(const key of ['archiveSha256','packageTreeSha256','distSha256','lockSha256'])assert(sha(value[key],64),'Missing digest: '+key);
}
export function validateSupportMatrix(matrix,manifest){
    assert.equal(matrix.schema,'graphics-support-evidence-v1');
    assert.equal(matrix.productionApproved,false);assert.equal(matrix.distributionApproved,false);
    assert(/^\d{4}-\d{2}-\d{2}$/.test(matrix.asOf));
    assert.deepEqual(matrix.declared,{node:manifest.engines.node,react:manifest.peerDependencies.react,reactOptional:manifest.peerDependenciesMeta.react.optional});
    assert.equal(manifest.private,true);assert.equal(matrix.baseline.packageVersion,manifest.version);
    checkIdentity(matrix.baseline);assert(runId(matrix.baseline.runId));assert.equal(matrix.baseline.event,'push');
    assert(Number.isSafeInteger(matrix.baseline.runAttempt)&&matrix.baseline.runAttempt>0);
    for(const key of ['node','pnpm','playwright','react','reactDom','typescript','esbuild'])assert(/^\d+\.\d+\.\d+$/.test(matrix.baseline[key]),'Missing exact tool version: '+key);
    const ids=new Set();
    for(const row of [...matrix.observations,...matrix.gaps]){
        assert(present(row.id)&&!ids.has(row.id),'Duplicate/invalid evidence row');ids.add(row.id);
        assert(present(row.scope)&&present(row.limitations)&&row.environment&&Object.values(row.environment).every(present));
    }
    const required=['node-linux','node-windows','browser-chromium','browser-firefox','browser-webkit','webgl-software','bundler-esbuild'];
    assert.deepEqual(matrix.observations.map(r=>r.id).sort(),required.sort());
    for(const row of matrix.observations){
        assert.equal(row.status,'observed');assert(runId(row.jobId));
        assert(!/physical|hardware/i.test(row.environment.acceleration??''),'No physical claim in hosted baseline');
        if(row.environment.browser){assert.equal(row.environment.platform,'Linux x64');assert(present(row.environment.browserVersion));}
        if(row.environment.react)assert.equal(row.environment.react,matrix.baseline.react);
        if(row.environment.node)assert.equal(row.environment.node,matrix.baseline.node);
    }
    assert.equal(matrix.observations.find(r=>r.id==='webgl-software').environment.acceleration,'software SwiftShader requested');
    assert.equal(matrix.observations.find(r=>r.id==='node-windows').environment.browser,undefined);
    for(const row of matrix.gaps){assert.equal(row.status,'unverified');assert.equal(row.jobId,undefined);assert(/^#\d+$/.test(row.followUp));}
    for(const id of ['node-range','react-range','browser-platforms','physical-webgl','visual-full','bundler-range','accessibility-human','future-backends'])
        assert(matrix.gaps.some(row=>row.id===id),'Missing scope gap: '+id);
}

// Offline structure/identity check only. This does NOT authenticate authorization or hardware.
export function validatePhysicalReceipt(receipt,approved){
    checkIdentity(approved);checkIdentity(receipt);
    for(const k of ['checkoutSha','archiveSha256','packageTreeSha256','distSha256','lockSha256'])assert.equal(receipt[k],approved[k],'Identity mismatch: '+k);
    assert.equal(approved.event,'push');assert.equal(approved.reviewedMain,true);assert.equal(approved.privateExecutionApproved,true);
    assert(present(approved.authorizationId));assert.equal(receipt.authorizationId,approved.authorizationId);
    assert.equal(receipt.trigger,'reviewed-manual');assert.equal(receipt.isolation,'private-dedicated');assert.equal(receipt.publicUpload,false);
    assert.equal(receipt.acceleration,'physical-confirmed');assert.equal(receipt.softwareFallback,false);
    for(const key of ['runId','deviceId','os','driver','gpuVendor','gpuModel','browser','browserVersion','renderer','capabilityEvidenceSha256','capturePolicyId'])
        assert(present(receipt[key]),'Missing physical evidence: '+key);
    assert(sha(receipt.capabilityEvidenceSha256,64));assert(!/swiftshader|llvmpipe|softpipe|software|unknown/i.test(receipt.renderer),'Software or unknown renderer');
    assert.equal(receipt.backend,'webgl2');assert.equal(receipt.webgl2,true);
    assert.equal(receipt.cleanCheckout,true);
    assert.equal(receipt.result,'passed');assert(Array.isArray(receipt.scenarios)&&receipt.scenarios.length>0);
    const ids=new Set();
    for(const s of receipt.scenarios){assert(present(s.id)&&!ids.has(s.id));ids.add(s.id);assert.equal(s.result,'passed');assert(sha(s.evidenceSha256,64));}
    for(const id of ['capability','render','lifecycle','context-loss','visual','benchmark'])assert(ids.has(id),'Missing required physical scenario: '+id);
    return true;
}
