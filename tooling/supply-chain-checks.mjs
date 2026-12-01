import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Scoped to the current pnpm v9 lockfile's two YAML documents; no general YAML parser.
// Fail closed if the reviewed package/resolution structure changes.
export function verifyLockIntegrity(source){
    const sections=[...source.matchAll(/^packages:\r?\n([\s\S]*?)(?=^snapshots:)/gm)];
    assert.equal(sections.length,2,'Unexpected lockfile package section count');
    let count=0;
    for(const [,section] of sections){
        const records=section.split(/^  (?=\S)/m).slice(1);
        assert(records.length>0,'Empty package section');
        for(const record of records){
            const lines=record.trimEnd().split(/\r?\n/);
            assert(/^[^\s].*:$/.test(lines[0]),'Unexpected lockfile record');
            const resolution=lines.filter(l=>/^    resolution:/.test(l));
            assert.equal(resolution.length,1,'Missing or duplicate package resolution');
            const match=resolution[0].match(/^    resolution: \{integrity: sha512-([A-Za-z0-9+/]{86}==)\}$/);
            assert(match,'Non-SHA512 or nonstandard package resolution');
            const bytes=Buffer.from(match[1],'base64');
            assert(bytes.length===64&&bytes.toString('base64')===match[1],'Malformed integrity value');
            count++;
        }
    }
    assert.equal(count,(source.match(/^    resolution:/gm)??[]).length,'Unaccounted lockfile resolution');
    return count;
}

// Report path/count only, never matched URLs or credential-like values.
export function checkDisclosure(path,source){
    const organizational=(source.match(/https?:\/\/(?:docs|drive)\.google\.com\//gi)??[]).length;
    const credentials=(source.match(/(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[A-Z0-9]{16})/g)??[]).length;
    // Bind the inherited exception to the exact reviewed Git blob, not merely a path/count.
    // Removing all organizational references clears this scoped guard; owner review still applies.
    if(organizational){
        const blob=createHash('sha1').update('blob '+Buffer.byteLength(source)+'\0').update(source).digest('hex');
        assert(organizational===1&&path==='packages/graphics/docs/ADOPTION-PROPOSAL.md'&&
            blob==='4c0c163e1a05ce273943cf00bf937fe74746325f','Organizational link review required: '+path);
    }
    assert.equal(credentials,0,'Credential-like text review required: '+path);
    return {organizational,credentials};
}

// Advisory service output is a dated diagnostic, not proof of no vulnerabilities.
export function summarizeAudit(raw,status){
    let report;
    try{report=JSON.parse(raw);}catch{return {status:'unavailable',reason:'non-JSON registry response'};}
    const counts=report?.metadata?.vulnerabilities;
    const levels=['info','low','moderate','high','critical'];
    const valid=n=>Number.isSafeInteger(n)&&n>=0;
    if(!counts||typeof counts!=='object'||Array.isArray(counts)||
        !levels.every(k=>Object.hasOwn(counts,k)&&valid(counts[k]))||
        !Object.keys(counts).every(k=>levels.includes(k)||k==='total'))
        return {status:'unavailable',reason:'unrecognized audit response'};
    const severities=Object.fromEntries(levels.map(k=>[k,counts[k]]));
    const total=Object.values(severities).reduce((a,b)=>a+b,0);
    if(!Number.isSafeInteger(total)||(Object.hasOwn(counts,'total')&&counts.total!==total))
        return {status:'unavailable',reason:'inconsistent advisory counts'};
    const entries=report.advisories??{};
    if(typeof entries!=='object'||Array.isArray(entries)||!Object.values(entries).every(a=>a&&typeof a==='object'))
        return {status:'unavailable',reason:'unrecognized advisory details'};
    if(total===0&&(status!==0||Object.keys(entries).length>0))
        return {status:'unavailable',reason:'audit exited without consistent zero-advisory evidence'};
    const advisories=Object.values(entries).map(a=>({
        package:typeof a.module_name==='string'?a.module_name:null,
        severity:typeof a.severity==='string'?a.severity:null,
        id:typeof a.github_advisory_id==='string'?a.github_advisory_id:(Number.isSafeInteger(a.id)?String(a.id):null)
    }));
    return {status:total?'findings':'clear',severities,advisories};
}
