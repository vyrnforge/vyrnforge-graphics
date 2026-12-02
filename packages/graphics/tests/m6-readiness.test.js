import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateM6Baseline} from './m6-readiness.mjs';
const record=JSON.parse(readFileSync(new URL('../../../standards/M6-readiness.json',import.meta.url)));
const manifest=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
test('M6 exact machine baseline preserves evidence identity and explicit no-go',()=>{
    assert(validateM6Baseline(record,manifest));
    for(const change of [
        r=>r.releaseReady=true,r=>r.productionApproved=true,r=>r.distributionApproved=true,r=>r.baseline.retained=true,
        r=>r.baseline.artifactUploads=1,r=>r.baseline.successfulJobs=4,r=>r.observations[1].archiveSha256='a'.repeat(64),
        r=>r.observations[0].acceleration='physical GPU',r=>r.observations.pop(),r=>r.gates.pop(),
        r=>r.gates.find(g=>g.id==='manual-accessibility').status='observed',r=>r.measurements.pop(),
        r=>r.measurements.find(m=>m.kind==='render').p95=-1,r=>r.visual.changed=1]){
        const copy=structuredClone(record);change(copy);assert.throws(()=>validateM6Baseline(copy,manifest));
    }
});
