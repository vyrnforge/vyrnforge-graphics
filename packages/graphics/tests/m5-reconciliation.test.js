import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url));
const read=p=>readFileSync(path.join(root,p),'utf8');
function validate(matrix,baseline){
    const expected=baseline.split('\n').filter(l=>/^\| VG-\d\d-R\d\d /.test(l)&&l.includes('/issues/11)')).map(l=>l.split('|')[1].trim());
    const records=matrix.split('\n').filter(l=>/^\| VG-\d\d-R\d\d /.test(l)).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()));
    assert.equal(expected.length,50);
    assert.deepEqual(records.map(r=>r[0]).sort(),expected.sort());
    for(const r of records){
        assert.equal(r.length,4);const [id,coverage,evidence,scope]=r;
        assert(['partial','automated-scoped','review'].includes(coverage),id);
        assert(evidence&&!evidence.includes('..')&&!path.isAbsolute(evidence)&&existsSync(path.join(root,evidence)),id);
        assert(scope.length>12,id);
    }
}
test('M5 reconciliation covers all 50 M2 engineering handoffs with bounded evidence',()=>{
    const matrix=read('standards/M5-reconciliation.md'),baseline=read('standards/M2-traceability.md');
    validate(matrix,baseline);
    assert.throws(()=>validate(matrix.replace(/^\| VG-01-R01 .*$/m,''),baseline));
    assert.throws(()=>validate(matrix.replace('| VG-01-R01 | partial |','| VG-01-R01 | qualified |'),baseline));
    assert.match(matrix,/Dynamic geometry updates and rendered-pixel picking semantics require separate owner approval/);
});
