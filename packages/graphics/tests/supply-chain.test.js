import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {verifyLockIntegrity,checkDisclosure,summarizeAudit} from '../../../tooling/supply-chain-checks.mjs';
const root=fileURLToPath(new URL('../../../',import.meta.url));
test('all locked registry resolutions carry valid SHA-512 integrity',()=>{
    const source=readFileSync(path.join(root,'pnpm-lock.yaml'),'utf8');
    assert(verifyLockIntegrity(source)>0);
    assert.throws(()=>verifyLockIntegrity(source.replace(/    resolution: \{integrity: sha512-[^}]+\}/,'    resolution: {tarball: example}')));
    assert.throws(()=>verifyLockIntegrity(source.replace(/    resolution: \{integrity: sha512-[^}]+\}\r?\n/,'')));
});
test('tracked documentation disclosure guard allows only inherited organizational reference',()=>{
    const paths=execFileSync('git',['ls-files','-z','--','*.md'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
    for(const file of paths)checkDisclosure(file,readFileSync(path.join(root,file),'utf8'));
    const link='https://'+['docs','google','com'].join('.')+'/document/example';
    assert.throws(()=>checkDisclosure('README.md',link),/review required/);
    assert.throws(()=>checkDisclosure('packages/graphics/docs/ADOPTION-PROPOSAL.md',link+' '+link),/review required/);
    assert.throws(()=>checkDisclosure('packages/graphics/docs/ADOPTION-PROPOSAL.md',link),/review required/);
    const historical=readFileSync(path.join(root,'packages/graphics/docs/ADOPTION-PROPOSAL.md'),'utf8');
    assert.throws(()=>checkDisclosure('packages/graphics/docs/ADOPTION-PROPOSAL.md',historical+'\nchanged'),/review required/);
    assert.throws(()=>checkDisclosure('README.md','ghp_'+'x'.repeat(30)),/review required/);
});
test('advisory observation distinguishes clear, findings and unavailable',()=>{
    const zero={info:0,low:0,moderate:0,high:0,critical:0};
    const mock=(counts,advisories={})=>JSON.stringify({metadata:{vulnerabilities:counts},advisories});
    assert.equal(summarizeAudit(mock(zero),0).status,'clear');
    assert.equal(summarizeAudit(mock({...zero,low:1,high:1}),1).status,'findings');
    assert.equal(summarizeAudit(mock(zero),1).status,'unavailable');
    assert.equal(summarizeAudit(mock({}),0).status,'unavailable');
    assert.equal(summarizeAudit(mock({low:0}),0).status,'unavailable');
    assert.equal(summarizeAudit(mock({...zero,total:1}),0).status,'unavailable');
    assert.equal(summarizeAudit(mock(zero,{advisory:{id:1}}),0).status,'unavailable');
    assert.equal(summarizeAudit('network error',1).status,'unavailable');
    assert.equal(summarizeAudit('{}',0).status,'unavailable');
});
