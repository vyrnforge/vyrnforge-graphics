import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../standards/',import.meta.url));
const read=p=>readFileSync(path.join(root,p),'utf8');
const ids=s=>s.split('\n').filter(l=>/^\| VG-\d\d-R\d\d /.test(l));
function validate(matrix,baseline){
    const expected=ids(baseline).filter(l=>l.includes('/issues/12)')).map(l=>l.split('|')[1].trim()).sort();
    const rows=ids(matrix).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()));
    assert.equal(expected.length,27);assert.deepEqual(rows.map(r=>r[0]).sort(),expected);
    for(const r of rows){assert.equal(r.length,4);const [id,coverage,evidence,scope]=r;
        assert(['partial','automated-scoped','review','deferred'].includes(coverage),id);
        assert(!evidence.includes('..')&&!path.isAbsolute(evidence)&&existsSync(path.join(root,evidence)),id);
        assert(scope.length>12,id);}
}
function validateTemplate(t){
    assert.equal(t.schema,'graphics-m6-decision-packet-template-v1');assert.equal(t.templateOnly,true);
    const gates=['retained-artifact','consumer-matrix','physical-gpu','visual-full','representative-performance','manual-accessibility','standards-migration','compatibility-decisions','license-commercial','production-decision','distribution-decision'];
    assert.deepEqual(t.gates.map(g=>g.id).sort(),gates.sort());
    for(const g of t.gates)assert.deepEqual(g,{id:g.id,status:'unverified',reviewer:null,evidenceSha256:null,decisionRef:null,limitations:null});
    for(const k of ['sourceSha','gitTree','archiveSha256','integrity','packageTreeSha256','distSha256','lockSha256','toolchain','privateRetentionApproval','retainedEvidenceManifestSha256','reviewers','productionDecision','distributionDecision','postRelease'])assert.equal(t[k],null,k);
}
test('M6 reconciles all 27 M2 handoffs without unsupported coverage',()=>{
    const matrix=read('M6-reconciliation.md'),baseline=read('M2-traceability.md');
    validate(matrix,baseline);
    assert.throws(()=>validate(matrix.replace(/^\| VG-01-R04 .*$/m,''),baseline));
    assert.throws(()=>validate(matrix.replace('| VG-01-R04 | partial |','| VG-01-R04 | passed |'),baseline));
});
test('M6 public decision packet remains an unfilled template, never approval',()=>{
    const t=JSON.parse(read('M6-decision-packet.json'));validateTemplate(t);
    for(const mutate of [x=>x.productionDecision='approved',x=>x.distributionDecision='approved',x=>x.archiveSha256='a'.repeat(64),x=>x.gates.pop(),x=>x.gates[0].status='passed']){
        const copy=structuredClone(t);mutate(copy);assert.throws(()=>validateTemplate(copy));
    }
});
