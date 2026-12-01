import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const read=file=>readFileSync(path.join(root,file),'utf8');
const idsIn=s=>[...s.matchAll(/^\| (VG-\d{2}-R\d{2}) \|/gm)].map(m=>m[1]);
const unique=(items,label)=>assert.equal(new Set(items).size,items.length,'Duplicate '+label);
const standards=Array.from({length:11},(_,i)=>'VG-'+String(i+1).padStart(2,'0'));
const coverage=new Set(['automated-scoped','partial','review','deferred']);

function validate(clauses, rows, keys) {
    unique(clauses,'requirement ID');unique(rows.map(r=>r[0]),'mapping ID');
    assert.deepEqual(rows.map(r=>r[0]).sort(),[...clauses].sort(),'Missing or orphan requirement mapping');
    for(const [id,status,refs,scope,followup] of rows){
        assert(coverage.has(status),id+': invalid coverage');
        assert(refs.split(',').map(s=>s.trim()).every(k=>keys.has(k)),id+': unknown evidence reference');
        assert(scope.trim().length>0,id+': missing scope');
        assert(/^\[#(?:9|10|11|12)\]\(https:\/\/github\.com\/vyrnforge\/vyrnforge-graphics\/issues\/(?:9|10|11|12)\)(?:, \[#(?:9|10|11|12)\]\(https:\/\/github\.com\/vyrnforge\/vyrnforge-graphics\/issues\/(?:9|10|11|12)\))*$/.test(followup),id+': missing handoff');
        for(const m of followup.matchAll(/\[#(\d+)\]\([^)]*\/(\d+)\)/g))assert.equal(m[1],m[2],id+': wrong issue link');
    }
}
test('standards register and complete requirement-to-evidence mapping stay consistent',()=>{
    const names=readdirSync(path.join(root,'standards')).filter(n=>/^VG-\d{2}\.md$/.test(n)).sort();
    assert.deepEqual(names,standards.map(id=>id+'.md'));
    const clauses=[];
    for(const id of standards){
        const s=read('standards/'+id+'.md'),ids=idsIn(s);
        assert(s.includes('Status:')&&s.includes('Scope:')&&s.includes('Accountable:')&&s.includes('Dependencies:'),id+': missing governance fields');
        assert(/Exceptions?/i.test(s),id+': missing exception policy');
        assert(ids.length>0&&ids.every(k=>k.startsWith(id+'-')),id+': invalid requirement IDs');
        for(const line of s.split('\n').filter(l=>/^\| VG-\d{2}-R\d{2} \|/.test(l))){
            const cells=line.split('|').slice(1,-1).map(v=>v.trim());
            assert.equal(cells.length,3,id+': requirement table shape');
            assert(/\b(?:MUST|SHOULD|MAY)\b/.test(cells[1])&&cells[2].length>0,id+': requirement or acceptance absent');
        }
        clauses.push(...ids);
    }
    const matrix=read('standards/M2-traceability.md');
    const catalog=matrix.split('## Requirement matrix')[0];
    const entries=[...catalog.matchAll(/^\| ([A-Z][A-Z0-9]*) \| \[[^\]]+\]\(([^)]+)\) \| ([^|]+) \|$/gm)];
    unique(entries.map(m=>m[1]),'evidence key');
    for(const [,key,target,scope] of entries){
        assert(scope.trim(),key+': missing evidence scope');
        if(target.startsWith('../')){
            const resolved=path.resolve(root,'standards',target);
            assert(resolved.startsWith(path.resolve(root)+path.sep)&&existsSync(resolved),key+': missing local evidence source');
        }else assert(target.startsWith('https://github.com/vyrnforge/vyrnforge-graphics/'),key+': unsupported external source');
    }
    const rows=matrix.split('\n').filter(l=>/^\| VG-\d{2}-R\d{2} \|/.test(l)).map(l=>l.split('|').slice(1,-1).map(v=>v.trim()));
    assert(rows.every(r=>r.length===5),'Invalid mapping table shape');
    validate(clauses,rows,new Set(entries.map(m=>m[1])));
    for(const status of coverage){
        const count=rows.filter(r=>r[1]===status).length;
        assert(matrix.includes('| '+status+' | '+count+' |'),'Stale coverage summary: '+status);
    }
    assert(matrix.includes('| Total | '+clauses.length+' |'),'Stale total');
});
test('traceability validator rejects missing, duplicate, orphan and unsupported evidence mappings',()=>{
    const id='VG-01-R01',row=[id,'partial','ARCH','scope','[#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9)'],keys=new Set(['ARCH']);
    validate([id],[row],keys);
    assert.throws(()=>validate([id],[],keys),/Missing or orphan/);
    assert.throws(()=>validate([id],[row,row],keys),/Duplicate/);
    assert.throws(()=>validate([id],[['VG-01-R02',...row.slice(1)]],keys),/Missing or orphan/);
    assert.throws(()=>validate([id],[[id,'passed',...row.slice(2)]],keys),/invalid coverage/);
    assert.throws(()=>validate([id],[[id,'partial','UNKNOWN',...row.slice(3)]],keys),/unknown evidence/);
    assert.throws(()=>validate([id],[[id,'partial','ARCH','',row[4]]],keys),/missing scope/);
    assert.throws(()=>validate([id],[[id,'partial','ARCH','scope','[#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/10)']],keys),/wrong issue link/);
});
