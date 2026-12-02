import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const repo=fileURLToPath(new URL('../../../',import.meta.url));
const read=p=>readFileSync(path.join(repo,p),'utf8');
function validateReconciliation(matrix,baseline){
    const expected=baseline.split('\n').filter(l=>/^\| VG-\d\d-R\d\d /.test(l)&&l.includes('/issues/10)')).map(l=>l.split('|')[1].trim());
    const records=matrix.split('\n').filter(l=>/^\| VG-\d\d-R\d\d /.test(l)).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()));
    assert.deepEqual(records.map(r=>r[0]).sort(),expected.sort());
    for(const [id,coverage,evidence,scope] of records){
        assert(['partial','automated-scoped','review'].includes(coverage),id);
        assert(evidence&&!evidence.includes('..')&&existsSync(path.join(repo,evidence)),id);
        assert(scope.length>12,id);
    }
}
test('M4 reconciliation covers exactly every M2 documentation handoff with bounded evidence',()=>{
    const matrix=read('standards/M4-reconciliation.md'),baseline=read('standards/M2-traceability.md');
    validateReconciliation(matrix,baseline);
    assert.throws(()=>validateReconciliation(matrix.replace(/^\| VG-10-R01 .*$/m,''),baseline));
    assert.throws(()=>validateReconciliation(matrix.replace('| VG-10-R02 | partial |','| VG-10-R02 | qualified |'),baseline));
});
test('example register classifies all tracked examples and keeps packed fixture evidence distinct',()=>{
    const register=JSON.parse(read('standards/M4-example-coverage.json'));
    assert.equal(register.schema,'graphics-example-coverage-v1');
    const files=register.examples.flatMap(e=>e.files);
    assert.equal(new Set(files).size,files.length);
    assert.deepEqual(files.filter(f=>f.startsWith('packages/graphics/examples/')).sort(),
        readdirSync(path.join(repo,'packages/graphics/examples')).map(f=>'packages/graphics/examples/'+f).sort());
    assert.deepEqual(register.examples.filter(e=>e.scope==='packed-browser').map(e=>e.id),['native-2d','native-3d','react-2d','react-3d']);
    for(const e of register.examples){
        assert(['packed-browser','repository-demo-and-type-sample','historical-source-demo','type-sample'].includes(e.scope));
        assert(e.evidence.length>20);
        for(const f of e.files)assert(existsSync(path.join(repo,f)));
    }
    assert.match(read('docs/api/README.md'),/nonzero host dimensions are needed for drawing, not constructor validation/);
    assert.doesNotMatch(read('packages/graphics/README.md'),/documentation\/playground is planned/);
});
