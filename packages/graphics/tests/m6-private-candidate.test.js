import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,readFile,chmod,symlink,rm,stat,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {sha256} from './artifact-identity.mjs';
import {writeExclusiveBundle} from './private-bundle-storage.mjs';
import {assertPrivateExecution,parsePrivateArgs,validatePrivatePlan,validateArchiveBytes,validateRetainedManifest,loadPrivatePlan,retainPrivateCandidate,readRetainedCandidate} from './m6-private-candidate.mjs';

const bytes=Buffer.from('synthetic fixture only; not SDK archive');
const source={checkoutSha:'a'.repeat(40),gitTree:'b'.repeat(40),lockSha256:'c'.repeat(64),dirty:false};
const expected={...source,archiveSha256:sha256(bytes),packageTreeSha256:'d'.repeat(64),distSha256:'e'.repeat(64),integrity:'sha512-'+createHash('sha512').update(bytes).digest('base64'),bytes:bytes.length,files:2,name:'@vyrnforge/graphics',version:'0.10.0-rc.2',private:true,toolchain:{node:'v24.18.0'}};
const plan=store=>({schema:'graphics-private-candidate-plan-v1',testingOnly:true,productionApproved:false,distributionApproved:false,privateExecutionApproved:true,authorizationId:'test-auth',operatorId:'test-operator',storagePolicyId:'test-storage',retentionPolicyId:'test-retention',qualifiedMainRunId:'123',store,expected,retainedManifestSha256:null});
const inventory=['LICENSE','package.json'].map(path=>({path,size:1,sha256:'f'.repeat(64)}));
test('private candidate mode is explicit and rejects hosted execution and malformed plans',()=>{
    assert.equal(parsePrivateArgs(['--browser'],{CI:'true'},'linux'),null);
    assert.throws(()=>assertPrivateExecution({CI:'true'},'linux'));assert.throws(()=>assertPrivateExecution({GITHUB_RUN_ID:'1',CI:'false'},'linux'));
    assert.throws(()=>assertPrivateExecution({},'win32'));
    assert.throws(()=>parsePrivateArgs(['--private-mode=retain'],{},'linux'));
    assert.throws(()=>parsePrivateArgs(['--private-mode=retain','--private-plan=relative'],{},'linux'));
    // Use platform-appropriate absolute path even when tests execute on Windows.
    const p=plan(path.resolve('private-test-store'));
    validatePrivatePlan(p,'retain',expected,source);
    for(const mutate of [x=>x.productionApproved=true,x=>x.distributionApproved=true,x=>x.testingOnly=false,x=>x.privateExecutionApproved=false,x=>x.authorizationId='',x=>x.expected.archiveSha256='0'.repeat(64),x=>x.expected.checkoutSha='0'.repeat(40),x=>x.retainedManifestSha256='0'.repeat(64)]){
        const copy=structuredClone(p);mutate(copy);assert.throws(()=>validatePrivatePlan(copy,'retain',expected,source));
    }
    assert.throws(()=>validatePrivatePlan(p,'verify',expected,source));assert.throws(()=>validatePrivatePlan(p,'retain',expected,{...source,dirty:true}));
    validateArchiveBytes(bytes,expected);assert.throws(()=>validateArchiveBytes(Buffer.from('wrong'),expected));
});
test('retained manifest cannot assert release or accept mismatched or unsafe inventory',()=>{
    const p=plan(path.resolve('private-test-store'));
    const record={schema:'graphics-private-retained-candidate-v1',testingOnly:true,productionApproved:false,distributionApproved:false,scope:'local candidate verification; not production qualification',
        authorizationId:p.authorizationId,storagePolicyId:p.storagePolicyId,retentionPolicyId:p.retentionPolicyId,qualifiedMainRunId:p.qualifiedMainRunId,identity:expected,inventory};
    validateRetainedManifest(record,p);
    for(const mutate of [x=>x.distributionApproved=true,x=>x.identity.archiveSha256='0'.repeat(64),x=>x.identity.toolchain.node='other',x=>x.inventory[0].path='dist/../LICENSE',x=>x.inventory.pop(),x=>x.authorizationId='other']){
        const copy=structuredClone(record);mutate(copy);assert.throws(()=>validateRetainedManifest(copy,p));
    }
});
test('POSIX private path and exclusive-write operations on synthetic bytes, no SDK retention', {skip:process.platform==='win32'},async()=>{
    // Test real filesystem behavior only; deliberately not the private production operator
    // functions when running on CI. Guard remains active for actual retention and retrieval.
    const dir=await realpath(await mkdtemp(path.join(tmpdir(),'vf-private-fixture-')));
    try{
        const store=path.join(dir,'store'),repo=path.join(dir,'repo'),file=path.join(dir,'plan.json');
        await mkdir(store,{mode:0o700});await mkdir(repo,{mode:0o700});
        await writeFile(file,JSON.stringify(plan(store)),{mode:0o600});
        const ctx=await loadPrivatePlan({mode:'retain',plan:file},repo,expected,source,{});
        assert.equal(ctx.mode,'retain');
        await chmod(store,0o755);await assert.rejects(()=>loadPrivatePlan({mode:'retain',plan:file},repo,expected,source,{}));await chmod(store,0o700);
        await symlink(store,path.join(dir,'alias'));await writeFile(file,JSON.stringify(plan(path.join(dir,'alias'))));
        await assert.rejects(()=>loadPrivatePlan({mode:'retain',plan:file},repo,expected,source,{}));
        await writeFile(file,JSON.stringify(plan(store)));
        if(process.env.CI==='true'||process.env.GITHUB_ACTIONS==='true'){
            await assert.rejects(()=>retainPrivateCandidate(ctx,bytes,expected,inventory));
            return;
        }
        const receipt=await retainPrivateCandidate(ctx,bytes,expected,inventory);
        assert.equal(receipt.retained,true);assert.equal(receipt.productionApproved,false);
        await assert.rejects(()=>retainPrivateCandidate(ctx,bytes,expected,inventory));
        const verify={...ctx,mode:'verify',plan:{...ctx.plan,retainedManifestSha256:receipt.manifestSha256}};
        assert.deepEqual((await readRetainedCandidate(verify)).bytes,bytes);
        await assert.rejects(()=>readRetainedCandidate({...verify,plan:{...verify.plan,retainedManifestSha256:'0'.repeat(64)}}));
        await writeFile(path.join(store,expected.archiveSha256,'candidate.tgz'),Buffer.from('tampered'));
        await assert.rejects(()=>readRetainedCandidate(verify));
    }finally{await rm(dir,{recursive:true,force:true});}
});

test('exclusive storage primitive refuses existing directories and preserves synthetic bytes',async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'vf-bundle-fixture-'));
    try{
        const bundle=path.join(dir,'bundle'),manifest=Buffer.from('synthetic manifest');
        await writeExclusiveBundle(bundle,bytes,manifest);
        assert.deepEqual(await readFile(path.join(bundle,'candidate.tgz')),bytes);
        assert.deepEqual(await readFile(path.join(bundle,'manifest.json')),manifest);
        await assert.rejects(()=>writeExclusiveBundle(bundle,Buffer.from('wrong'),Buffer.from('wrong')));
        assert.deepEqual(await readFile(path.join(bundle,'candidate.tgz')),bytes);
        assert.deepEqual(await readFile(path.join(bundle,'manifest.json')),manifest);
        const incomplete=path.join(dir,'incomplete');await mkdir(incomplete);
        await assert.rejects(()=>writeExclusiveBundle(incomplete,bytes,manifest));
        if(process.platform!=='win32')for(const p of [bundle,path.join(bundle,'candidate.tgz'),path.join(bundle,'manifest.json')])
            assert.equal((await stat(p)).mode&0o077,0);
    }finally{await rm(dir,{recursive:true,force:true});}
});
