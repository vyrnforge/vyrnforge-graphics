/** Local operator only. Structural/byte checks, not authentication of approval or storage security. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstat,realpath,readFile} from 'node:fs/promises';
import {writeExclusiveBundle} from './private-bundle-storage.mjs';
import path from 'node:path';
import {sha256} from './artifact-identity.mjs';
import {checkIdentity} from './qualification-evidence.mjs';

const sha=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
const sri=b=>'sha512-'+createHash('sha512').update(b).digest('base64');
const same=(actual,expected,keys)=>{for(const k of keys)assert.deepEqual(actual[k],expected[k],'Private candidate mismatch: '+k);};
const identityKeys=['checkoutSha','gitTree','archiveSha256','packageTreeSha256','distSha256','lockSha256','integrity','bytes','files','name','version','private'];
const contains=(parent,child)=>child===parent||child.startsWith(parent+path.sep);
export function assertPrivateExecution(env=process.env,platform=process.platform){
    assert(['linux','darwin'].includes(platform),'Private retention requires an approved POSIX operator environment');
    assert(!['CI','GITHUB_ACTIONS','GITHUB_RUN_ID','GITHUB_EVENT_NAME','GITHUB_OUTPUT','GITLAB_CI','TF_BUILD','BUILDKITE','JENKINS_URL'].some(k=>env[k]&&env[k]!=='false'),'Private retention prohibited in CI');
}
export function parsePrivateArgs(args,env=process.env,platform=process.platform){
    const keys=args.filter(a=>a.startsWith('--private-'));
    if(!keys.length)return null;
    assertPrivateExecution(env,platform);
    const gpuProbe=keys.includes('--private-gpu-probe');
    assert.equal(keys.length,gpuProbe?3:2);
    const mode=keys.find(a=>a.startsWith('--private-mode='))?.slice(15);
    const plan=keys.find(a=>a.startsWith('--private-plan='))?.slice(15);
    assert(['retain','verify'].includes(mode)&&plan&&path.isAbsolute(plan),'Explicit private mode and absolute plan path required');
    assert(!args.includes('--docs-preview'),'Interactive preview not allowed with private retention');
    assert(!gpuProbe||(mode==='verify'&&!args.includes('--browser')),'GPU probe requires retained verification without the software browser lane');
    return {mode,plan,...(gpuProbe?{gpuProbe:true}:{})};
}
export function validatePrivatePlan(plan,mode,canonical,source){
    assert.equal(plan.schema,'graphics-private-candidate-plan-v1');
    assert.equal(plan.testingOnly,true);assert.equal(plan.productionApproved,false);assert.equal(plan.distributionApproved,false);
    assert.equal(plan.privateExecutionApproved,true);
    for(const k of ['authorizationId','operatorId','storagePolicyId','retentionPolicyId'])
        assert(typeof plan[k]==='string'&&/^[A-Za-z0-9._-]{1,128}$/.test(plan[k]),'Missing private approval reference: '+k);
    assert(typeof plan.qualifiedMainRunId==='string'&&/^[1-9]\d*$/.test(plan.qualifiedMainRunId));
    assert(path.isAbsolute(plan.store));
    checkIdentity(plan.expected);assert(sha(plan.expected.gitTree,40));
    same(plan.expected,source,['checkoutSha','gitTree','lockSha256']);
    assert.equal(source.dirty,false,'Clean reviewed checkout required');
    same(plan.expected,canonical,['archiveSha256','packageTreeSha256','distSha256','lockSha256','integrity','bytes','files','name','version','private']);
    assert.equal(plan.expected.private,true);
    assert.deepEqual(plan.expected.toolchain,canonical.toolchain);
    assert.equal(mode==='retain'?plan.retainedManifestSha256===null:sha(plan.retainedManifestSha256,64),true,'Manifest digest required for retrieval only');
}
async function privatePath(file,kind,repository){
    assert(path.isAbsolute(file));
    const resolved=await realpath(file);
    assert.equal(path.resolve(file),resolved,'Private paths must be canonical, without symbolic aliases');
    assert(!contains(repository,resolved)&&!contains(resolved,repository),'Private paths must be outside checkout');
    const s=await lstat(resolved);
    assert(kind==='directory'?s.isDirectory():s.isFile(),'Unexpected private path kind');
    assert.equal(s.uid,process.getuid(),'Private path must be operator owned');
    assert.equal(s.mode&0o077,0,'Private path accessible to group/others');
    return resolved;
}
export async function loadPrivatePlan(request,repository,canonical,source,env=process.env){
    assertPrivateExecution(env);
    const repo=await realpath(repository),planPath=await privatePath(request.plan,'file',repo);
    const plan=JSON.parse(await readFile(planPath,'utf8'));
    validatePrivatePlan(plan,request.mode,canonical,source);
    await privatePath(plan.store,'directory',repo);
    if(request.gpuProbe){
        assert.equal(request.mode,'verify');
        assert.equal(plan.gpuProbeApproved,true,'Specific private GPU probe approval required');
        for(const k of ['deviceId','capturePolicyId'])assert(typeof plan[k]==='string'&&/^[A-Za-z0-9._-]{1,128}$/.test(plan[k]),'Missing GPU probe reference: '+k);
    }
    return {mode:request.mode,plan,repository:repo,...(request.gpuProbe?{gpuProbe:true}:{})};
}
export function validateArchiveBytes(bytes,expected){
    assert.equal(bytes.length,expected.bytes,'Archive size mismatch');
    assert.equal(sha256(bytes),expected.archiveSha256,'Archive SHA-256 mismatch');
    assert.equal(sri(bytes),expected.integrity,'Archive SRI mismatch');
}
export function validateRetainedManifest(record,plan){
    assert.equal(record.schema,'graphics-private-retained-candidate-v1');
    assert.equal(record.testingOnly,true);assert.equal(record.productionApproved,false);assert.equal(record.distributionApproved,false);
    assert.equal(record.scope,'local candidate verification; not production qualification');
    same(record,plan,['authorizationId','storagePolicyId','retentionPolicyId','qualifiedMainRunId']);
    same(record.identity,plan.expected,identityKeys);
    assert.deepEqual(record.identity.toolchain,plan.expected.toolchain);
    assert.equal(record.identity.dirty,false);
    assert(Array.isArray(record.inventory)&&record.inventory.length===plan.expected.files);
    const seen=new Set();
    for(const f of record.inventory){
        assert(typeof f.path==='string'&&/^(dist\/|docs\/|README\.md$|LICENSE$|package\.json$)/.test(f.path));
        assert(!f.path.includes('\\')&&!f.path.split('/').some(p=>!p||p==='.'||p==='..')&&!seen.has(f.path));
        assert(Number.isSafeInteger(f.size)&&f.size>=0&&sha(f.sha256,64));seen.add(f.path);
    }
    assert(seen.has('LICENSE')&&seen.has('package.json'));
}
export async function retainPrivateCandidate(context,bytes,identity,inventory){
    const {plan,repository,mode}=context;assert.equal(mode,'retain');assertPrivateExecution();
    await privatePath(plan.store,'directory',repository);
    validateArchiveBytes(bytes,plan.expected);same(identity,plan.expected,identityKeys);
    const record={schema:'graphics-private-retained-candidate-v1',testingOnly:true,productionApproved:false,distributionApproved:false,
        authorizationId:plan.authorizationId,operatorId:plan.operatorId,storagePolicyId:plan.storagePolicyId,retentionPolicyId:plan.retentionPolicyId,
        qualifiedMainRunId:plan.qualifiedMainRunId,createdAt:new Date().toISOString(),scope:'local candidate verification; not production qualification',
        identity,inventory:inventory.map(({path,size,sha256})=>({path,size,sha256}))};
    validateRetainedManifest(record,plan);
    const dir=path.join(plan.store,identity.archiveSha256);
    const data=Buffer.from(JSON.stringify(record,null,2)+'\n');
    await writeExclusiveBundle(dir,bytes,data);
    const manifestSha256=sha256(data);
    const stored=await readRetainedCandidate({...context,mode:'verify',plan:{...plan,retainedManifestSha256:manifestSha256}});
    assert.deepEqual(stored.bytes,bytes);
    return {archiveSha256:identity.archiveSha256,manifestSha256,retained:true,testingOnly:true,productionApproved:false,distributionApproved:false};
}
export async function readRetainedCandidate({mode,plan,repository}){
    assert.equal(mode,'verify');assertPrivateExecution();
    const dir=path.join(await privatePath(plan.store,'directory',repository),plan.expected.archiveSha256);
    await privatePath(dir,'directory',repository);
    const manifestBytes=await readFile(await privatePath(path.join(dir,'manifest.json'),'file',repository));
    assert.equal(sha256(manifestBytes),plan.retainedManifestSha256,'Retained manifest digest mismatch');
    const record=JSON.parse(manifestBytes);validateRetainedManifest(record,plan);
    const bytes=await readFile(await privatePath(path.join(dir,'candidate.tgz'),'file',repository));
    validateArchiveBytes(bytes,plan.expected);
    return {record,bytes};
}
