import assert from 'node:assert/strict';
import {checkIdentity} from './qualification-evidence.mjs';
export const requiredGates=['machine-baseline','private-retention','consumer-matrix','physical-gpu','visual-full','representative-performance','manual-accessibility','standards-migration','compatibility-decisions','license-commercial','production-decision','distribution-decision','post-release'];
const present=x=>typeof x==='string'&&x.trim().length>0;
const unique=xs=>assert.equal(new Set(xs).size,xs.length);
const finite=x=>Number.isFinite(x)&&x>=0;
export function validateM6Baseline(record,manifest){
    assert.equal(record.schema,'graphics-m6-readiness-v1');
    assert.equal(record.releaseReady,false);assert.equal(record.productionApproved,false);assert.equal(record.distributionApproved,false);assert.equal(record.disposition,'no-go');
    const b=record.baseline;checkIdentity(b);
    assert.equal(b.name,manifest.name);assert.equal(b.version,manifest.version);assert.equal(b.private,true);assert.equal(manifest.private,true);
    assert.equal(b.retained,false);assert.equal(b.artifactUploads,0);assert.equal(b.event,'push');assert.equal(b.requiredJobs,5);assert.equal(b.successfulJobs,5);
    assert(/^\d+$/.test(b.runId)&&Number.isInteger(b.runAttempt)&&b.runAttempt>0);
    assert(/^sha512-[A-Za-z0-9+/]{86}==$/.test(b.integrity));assert(Number.isSafeInteger(b.bytes)&&b.bytes>0);
    for(const k of ['siteSha256','siteSourceSha256'])assert(/^[a-f0-9]{64}$/.test(b[k]));
    assert(/^[a-f0-9]{40}$/.test(b.gitTree));assert.equal(b.siteFiles,19);
    assert.deepEqual(Object.keys(b.toolchain).sort(),['node','npm','pnpmPin','playwrightVersion','esbuildVersion','typescriptVersion','reactVersion','reactDomVersion','schedulerVersion'].sort());
    assert(Object.values(b.toolchain).every(present));
    assert.equal(record.observations.length,4);unique(record.observations.map(o=>o.jobId));
    assert.deepEqual(record.observations.map(o=>o.browser??'node-only').sort(),['chromium','firefox','node-only','webkit']);
    for(const o of record.observations){
        assert.equal(o.status,'observed');assert.equal(o.retained,false);assert.equal(o.tests,127);assert.equal(o.arch,'x64');
        assert(/^\d+$/.test(o.jobId)&&present(o.scope));
        for(const k of ['archiveSha256','packageTreeSha256','distSha256','siteSha256'])assert.equal(o[k],b[k],k);
        assert(!/physical|hardware/i.test(o.acceleration));
        assert.equal(o.platform,o.browser?'linux':'win32');
        if(o.browser)assert(present(o.browserVersion));else assert.equal(o.browserVersion,null);
    }
    assert(record.observations.find(o=>o.browser==='chromium').acceleration.includes('software SwiftShader'));
    assert.equal(record.measurements.filter(m=>m.kind==='render').length,10);
    assert.equal(record.measurements.filter(m=>m.kind==='extended').length,16);
    unique(record.measurements.map(m=>JSON.stringify([m.jobId,m.kind,m.workload,m.backend,m.scale??null])));
    for(const m of record.measurements){
        assert(record.observations.some(o=>o.jobId===m.jobId&&o.browser===m.browser));
        assert(present(m.cpu)&&present(m.workload)&&present(m.backend));
        if(m.kind==='render'){assert.equal(m.samples,20);assert([m.p50,m.p95,m.p99].every(finite));assert(m.p50<=m.p95&&m.p95<=m.p99);}
        else{assert.equal(m.kind,'extended');assert.equal(m.sessions,3);assert.equal(m.samplesPerSession,10);
            for(const v of Object.values(m.variation)){assert.equal(v.p50BySession.length,m.sessions);assert(v.p50BySession.every(finite));assert.equal(v.minP50,Math.min(...v.p50BySession));assert.equal(v.maxP50,Math.max(...v.p50BySession));}}
    }
    assert.equal(record.visual.records,12);assert(record.visual.compared>0);assert.equal(record.visual.changed,0);
    assert.equal(record.registryAudit.githubRunId,b.runId);assert.equal(record.registryAudit.checkoutSha,b.checkoutSha);
    assert.deepEqual(record.gates.map(g=>g.id).sort(),[...requiredGates].sort());
    for(const g of record.gates){assert(present(g.owner)&&present(g.reason));assert.equal(g.status,g.id==='machine-baseline'?'observed':g.id==='post-release'?'not-applicable':(['private-retention','standards-migration','compatibility-decisions','license-commercial','production-decision','distribution-decision'].includes(g.id)?'blocked':'unverified'));}
    return true;
}
