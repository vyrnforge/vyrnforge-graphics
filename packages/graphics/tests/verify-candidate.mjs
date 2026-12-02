/** Required private candidate verification. No registry publication or artifact upload. */
import assert from 'node:assert/strict';
import {buildDocsSite,verifyDocsUnchanged,previewDocsSite} from './local-docs-site.mjs';
import { resolveNpmCli, resolvePlaywrightCli, runExecutable } from './subprocess.mjs';
import { createHash } from 'node:crypto';
import {parsePrivateArgs,loadPrivatePlan,retainPrivateCandidate,readRetainedCandidate,validateArchiveBytes} from './m6-private-candidate.mjs';
import { sha256, snapshotTree, requireArchiveMatch, checkInventory, verifyUnchanged } from './artifact-identity.mjs';
import { access, appendFile, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repository = path.resolve(root, '../..');
const require = createRequire(import.meta.url);
const tsc = require.resolve('typescript/bin/tsc');
const reactDomRequire=createRequire(require.resolve('react-dom/package.json'));
const schedulerPackage=reactDomRequire.resolve('scheduler/package.json');
const npmCli = resolveNpmCli();
const playwrightCli = resolvePlaywrightCli(require);
const run = (cmd, args, cwd = root, capture = false, env = process.env) =>
    runExecutable(cmd,args,{cwd,env,capture});
const npm = (args,cwd=root,capture=false) => run(process.execPath,[npmCli,...args],cwd,capture);
const browserRequested=process.env.CI==='true'||process.argv.includes('--browser');
const docsPreview=process.argv.includes('--docs-preview');
assert(!docsPreview||(process.env.GITHUB_ACTIONS!=='true'&&process.env.CI!=='true'),'Interactive preview prohibited in CI');
const engine=process.env.VF_BROWSER??'chromium';
assert(['chromium','firefox','webkit'].includes(engine),'Unsupported browser');
const manifest = JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
assert.equal(manifest.private, true);
assert.equal(manifest.name, '@vyrnforge/graphics');
assert.equal(manifest.license, 'SEE LICENSE IN LICENSE');
assert.equal(await readFile(path.join(root,'LICENSE'),'utf8'), await readFile(path.join(repository,'LICENSE'),'utf8'));
assert.deepEqual(manifest.dependencies ?? {}, {});
assert.equal(manifest.peerDependenciesMeta.react.optional, true);

const request=parsePrivateArgs(process.argv.slice(2));
const sourceIdentity=async()=>({checkoutSha:run('git',['rev-parse','HEAD'],repository,true).trim(),
    gitTree:run('git',['rev-parse','HEAD^{tree}'],repository,true).trim(),
    lockSha256:sha256(await readFile(path.join(repository,'pnpm-lock.yaml'))),
    dirty:!!run('git',['status','--porcelain','--untracked-files=normal'],repository,true).trim()});
const privateContext=request?await loadPrivatePlan(request,repository,
    JSON.parse(await readFile(path.join(repository,'standards/M6-readiness.json'),'utf8')).baseline,await sourceIdentity()):null;
if(privateContext){
    const actualToolchain={node:process.version,npm:npm(['--version'],root,true).trim(),
        pnpmPin:JSON.parse(await readFile(path.join(repository,'package.json'),'utf8')).packageManager,
        playwrightVersion:require('@playwright/test/package.json').version,esbuildVersion:require('esbuild/package.json').version,
        typescriptVersion:require('typescript/package.json').version,reactVersion:require('react/package.json').version,
        reactDomVersion:require('react-dom/package.json').version,schedulerVersion:JSON.parse(await readFile(schedulerPackage,'utf8')).version};
    assert.deepEqual(actualToolchain,privateContext.plan.expected.toolchain,'Private operator toolchain differs from reviewed build');
}
assert(!privateContext?.gpuProbe||(engine==='chromium'&&process.env.VF_M6_MATRIX!=='1'&&process.env.VF_M6_REACT18!=='1'),'Private GPU probe requires standalone Chromium');
const retrieval=privateContext?.mode==='verify'?await readRetainedCandidate(privateContext):null;
if(!retrieval){
    run(process.execPath, ['build.mjs']);
    const tests = (await readdir(path.join(root,'tests'))).filter(p=>p.endsWith('.test.js')).map(p=>'tests/'+p);
    run(process.execPath, ['--test', ...tests]);
    run(process.execPath, [tsc,'--noEmit','-p','tests/tsconfig.json']);
}

const temp = await mkdtemp(path.join(tmpdir(),'vf-graphics-private-'));
try {
    const packed = retrieval?{filename:'candidate.tgz',files:retrieval.record.inventory,integrity:retrieval.record.identity.integrity}:
        JSON.parse(npm(['pack','--ignore-scripts','--json','--pack-destination',temp],root,true))[0];
    if(retrieval)await writeFile(path.join(temp,'candidate.tgz'),retrieval.bytes,{flag:'wx',mode:0o600});
    assert(packed.files.some(f=>f.path==='LICENSE'));
    assert(packed.files.every(f=>/^(?:dist\/|docs\/|README\.md$|LICENSE$|package\.json$)/.test(f.path)), 'Unexpected source or test in packed payload');
    const tarball = path.join(temp, path.basename(packed.filename));
    await access(tarball);
    const bytes = await readFile(tarball);
    if(privateContext)validateArchiveBytes(bytes,privateContext.plan.expected);
    const archiveSha256 = sha256(bytes);
    requireArchiveMatch(archiveSha256,process.env.VF_EXPECTED_PACK_SHA256);
    const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
    assert.equal(packed.integrity, integrity, 'npm pack integrity does not match tarball bytes');
    const consumer = path.join(temp,'consumer');
    const modules = path.join(consumer,'node_modules');
    const scope = path.join(modules,'@vyrnforge');
    await mkdir(scope,{recursive:true});
    // Install the exact packed bytes into an isolated consumer, not a source symlink.
    // GNU tar interprets a Windows drive-letter archive path as a remote host.
    // Both archive and extraction directory are relative to the temporary cwd.
    run('tar',['-xzf',path.basename(tarball),'-C',path.relative(temp,scope).split(path.sep).join('/')],temp);
    await rename(path.join(scope,'package'),path.join(scope,'graphics'));
    const installed = path.join(scope,'graphics');
    const packageTree=await snapshotTree(installed);
    checkInventory(packageTree.files,packed.files);
    const dist=await snapshotTree(path.join(installed,'dist'));
    if(!retrieval)assert.deepEqual(dist,await snapshotTree(path.join(root,'dist')),'Packed dist differs from the single build');
    if(privateContext){
        assert.equal(packageTree.sha256,privateContext.plan.expected.packageTreeSha256);
        assert.equal(dist.sha256,privateContext.plan.expected.distSha256);
        assert.equal(archiveSha256,privateContext.plan.expected.archiveSha256);
        assert.equal(integrity,privateContext.plan.expected.integrity);
    }
    const provenance={checkoutSha:run('git',['rev-parse','HEAD'],repository,true).trim(),
        githubSha:process.env.GITHUB_SHA??null,githubRunId:process.env.GITHUB_RUN_ID??null,
        githubRunAttempt:process.env.GITHUB_RUN_ATTEMPT??null,githubEvent:process.env.GITHUB_EVENT_NAME??null,
        platform:process.platform,arch:process.arch,node:process.version,npm:npm(['--version'],root,true).trim(),
        pnpmPin:JSON.parse(await readFile(path.join(repository,'package.json'),'utf8')).packageManager,
        lockSha256:sha256(await readFile(path.join(repository,'pnpm-lock.yaml'))),
        playwrightVersion:require('@playwright/test/package.json').version,
        esbuildVersion:require('esbuild/package.json').version,typescriptVersion:require('typescript/package.json').version,
        reactVersion:require('react/package.json').version,reactDomVersion:require('react-dom/package.json').version,schedulerVersion:JSON.parse(await readFile(schedulerPackage,'utf8')).version,
        dirty:!!run('git',['status','--porcelain','--untracked-files=normal'],repository,true).trim(),
        archiveSha256,packageTreeSha256:packageTree.sha256,distSha256:dist.sha256};
    const identity={tarball,installed,archiveSha256,packageTreeSha256:packageTree.sha256,distSha256:dist.sha256};
    if(privateContext){
        const toolchain=Object.fromEntries(Object.keys(privateContext.plan.expected.toolchain).map(k=>[k,provenance[k]]));
        assert.deepEqual(toolchain,privateContext.plan.expected.toolchain,'Private operator toolchain differs from reviewed build');
    }
    const extracted = JSON.parse(await readFile(path.join(installed,'package.json'),'utf8'));
    for(const key of ['name','version','private','type','license','exports','peerDependencies','peerDependenciesMeta'])
        assert.deepEqual(extracted[key],manifest[key], 'Packed manifest mismatch: '+key);
    assert.deepEqual(await readFile(path.join(installed,'LICENSE')), await readFile(path.join(repository,'LICENSE')));
    await writeFile(path.join(consumer,'package.json'),JSON.stringify({private:true,type:'module'}));
    const entries=Object.keys(manifest.exports).map(k=>k==='.'?manifest.name:manifest.name+'/'+k.slice(2));
    const native=entries.filter(k=>!k.includes('/react'));
    await writeFile(path.join(consumer,'native.mjs'),`
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
assert.throws(()=>require.resolve('react'),{code:'MODULE_NOT_FOUND'});
for(const name of ${JSON.stringify(native)})await import(name);
const {Scene2D,Shape2D}=await import('@vyrnforge/graphics/2d');
const {Scene3D,Geometry,Mesh}=await import('@vyrnforge/graphics/3d');
assert.equal(new Scene2D().add(Shape2D.circle('circle',10)).id,'circle');
assert.equal(new Scene3D('scene').add(new Mesh('box',Geometry.box())).geometry.triangleCount,12);
await assert.rejects(import('@vyrnforge/graphics/src/core.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
console.log('Packed native consumer: passed without React');
`);
    run(process.execPath,['native.mjs'],consumer);
    // Reuse exact React and declaration versions from the locked installed toolchain.
    for(const name of ['react','react-dom','@types/react','@types/react-dom']){
        const source=path.dirname(require.resolve(name+'/package.json'));
        const target=path.join(modules,name);
        await mkdir(path.dirname(target),{recursive:true});
        await symlink(source,target,'junction');
    }
    await symlink(path.dirname(schedulerPackage),path.join(modules,'scheduler'),'junction');
    await writeFile(path.join(consumer,'react.mjs'),`
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToString} from 'react-dom/server';
for(const name of ${JSON.stringify(entries)})await import(name);
const {Graphics2D}=await import('@vyrnforge/graphics/react/2d');
const {Scene2D,Camera2D}=await import('@vyrnforge/graphics/2d');
assert.match(renderToString(createElement(Graphics2D,{scene:new Scene2D(),camera:new Camera2D()})),/<div/);
console.log('Packed React consumer: passed');
`);
    run(process.execPath,['react.mjs'],consumer);
    await writeFile(path.join(consumer,'consumer.ts'),entries.map((e,i)=>'import type * as Surface'+i+' from '+JSON.stringify(e)+';').join('\n')+'\nexport type Surfaces=['+entries.map((_,i)=>'typeof Surface'+i).join(',')+'];\n');
    await verifyUnchanged(identity);
    const docsSite=await buildDocsSite({repository,consumer,installed,artifact:provenance});
    await writeFile(path.join(consumer,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'NodeNext',moduleResolution:'NodeNext',strict:true,noEmit:true,skipLibCheck:false},include:['consumer.ts','docs-source/docs-native-2d.ts','docs-source/docs-native-3d.ts','docs-source/react-2d.ts','docs-source/react-3d.ts','docs-source/react-controller.ts']}));
    run(process.execPath,[tsc,'-p','tsconfig.json'],consumer);
    console.log('Packed private consumer: all runtime and type exports verified, license included');
    await verifyUnchanged(identity);
    let browserEvidence=null,privateGpuObservation=null;
    if(privateContext?.gpuProbe){
        const {runPrivateGpuProbe}=await import('./m6-private-gpu-probe.mjs');
        privateGpuObservation=await runPrivateGpuProbe({context:privateContext,installed,artifact:provenance});
    }
    if(browserRequested){
        if(process.env.CI==='true')run(process.execPath,[playwrightCli,'install','--with-deps',engine],root);
        const {runBrowserConformance}=await import('./browser-conformance.mjs');
        browserEvidence=await runBrowserConformance({root,consumer,installed,artifact:provenance,engine,docsSite});
    }
    if(process.env.VF_M6_MATRIX==='1'){
        assert(browserRequested&&engine==='chromium','M6 matrix requires the installed Chromium candidate lane');
        const {runM6ConsumerMatrix}=await import('./m6-consumer-matrix.mjs');
        await runM6ConsumerMatrix({root,temp,consumer,installed,identity,provenance,entries,npmCli,tsc});
    }else if(process.env.VF_M6_REACT18==='1'){
        assert(browserRequested&&['firefox','webkit'].includes(engine),'M6 React 18 browser lane mismatch');
        const {runM6React18Only}=await import('./m6-consumer-matrix.mjs');
        await runM6React18Only({root,temp,installed,identity,provenance,entries,npmCli,tsc,engine});
    }
    await verifyUnchanged(identity);
    await verifyDocsUnchanged(docsSite);
    if(privateContext){
        const actualSource=await sourceIdentity();
        assert.deepEqual(actualSource,{checkoutSha:privateContext.plan.expected.checkoutSha,gitTree:privateContext.plan.expected.gitTree,lockSha256:privateContext.plan.expected.lockSha256,dirty:false});
        const toolchain=Object.fromEntries(Object.keys(privateContext.plan.expected.toolchain).map(k=>[k,provenance[k]]));
        if(retrieval){
            const again=await readRetainedCandidate(privateContext);
            assert.deepEqual(again.bytes,retrieval.bytes);
            assert.deepEqual(again.record,retrieval.record);
            if(privateGpuObservation){
                console.log('GRAPHICS_PRIVATE_GPU_PROBE_V1 '+JSON.stringify(privateGpuObservation));
                assert.equal(privateGpuObservation.result,'passed','Private GPU probe did not pass bounded scene or hardware-candidate diagnostic');
            }
            console.log('GRAPHICS_PRIVATE_RETRIEVAL_V1 '+JSON.stringify({checkoutSha:provenance.checkoutSha,archiveSha256,manifestSha256:privateContext.plan.retainedManifestSha256,scope:'retrieved consumer verification without SDK rebuild',browser:browserEvidence?.browser??null,productionApproved:false,distributionApproved:false}));
        }else{
            const receipt=await retainPrivateCandidate(privateContext,await readFile(tarball),{...actualSource,...identityFields(),toolchain},packageTree.files);
            console.log('GRAPHICS_PRIVATE_RETENTION_V1 '+JSON.stringify(receipt));
        }
        function identityFields(){return {archiveSha256,packageTreeSha256:packageTree.sha256,distSha256:dist.sha256,integrity,bytes:bytes.length,files:packageTree.files.length,name:manifest.name,version:manifest.version,private:true};}
    }
    console.log('GRAPHICS_DOCS_SITE_V1 '+JSON.stringify({...provenance,siteSha256:docsSite.sha256,siteSourceSha256:docsSite.provenance.sourceSha256,siteFiles:docsSite.files.map(f=>({path:f.path,size:f.size,sha256:f.sha256})),bundles:docsSite.provenance.bundles,apiReference:docsSite.provenance.apiReference,repeatedBuildMatch:true,canonicalMatch:process.env.VF_EXPECTED_DOCS_SHA256===undefined?null:true,retained:false}));
    console.log('GRAPHICS_PACKAGE_FILES_V1 '+JSON.stringify({checkoutSha:provenance.checkoutSha,archiveSha256,packageTreeSha256:packageTree.sha256,platform:process.platform,files:packageTree.files}));
    if(browserEvidence)console.log('GRAPHICS_PACKED_BROWSER_V1 '+JSON.stringify({...provenance,...browserEvidence}));
    console.log((privateContext?'GRAPHICS_PRIVATE_OPERATOR_CHECK_V1 ':'GRAPHICS_PRIVATE_PACK_V1 ')+JSON.stringify({name:manifest.name,version:manifest.version,private:true,
        ...provenance,sha256:archiveSha256,integrity,bytes:bytes.length,files:packageTree.files.length,
        canonicalMatch:process.env.VF_EXPECTED_PACK_SHA256===undefined?null:true,
        scope:(retrieval?'private retrieval without SDK build/pack':'single local build/pack')+'; extracted native/React runtime and types'+(browserEvidence?'; exact packed browser '+engine:'; browser not requested'),
        browser:browserEvidence?.browser??null,retained:!!privateContext}));
    // Only non-secret digest metadata crosses jobs, never archive bytes or paths.
    if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,'pack_sha256='+archiveSha256+'\npackage_tree_sha256='+packageTree.sha256+'\ndist_sha256='+dist.sha256+'\ndocs_sha256='+docsSite.sha256+'\n');
    if(docsPreview)await previewDocsSite(docsSite);
} finally {
    await rm(temp,{recursive:true,force:true});
}
console.log('Graphics private candidate verification passed.');
