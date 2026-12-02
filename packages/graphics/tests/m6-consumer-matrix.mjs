import assert from 'node:assert/strict';
import {cp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {build} from 'esbuild';
import {chromium,firefox,webkit} from '@playwright/test';
import {runExecutable} from './subprocess.mjs';
import {sha256,snapshotTree,verifyUnchanged,checkBundleInputs} from './artifact-identity.mjs';

export const runtimePins=['20.19.0','22.16.0','24.18.0'];
export const react18Pins={'react':'18.3.1','react-dom':'18.3.1','scheduler':'0.23.2','loose-envify':'1.4.0','js-tokens':'4.0.0','@types/react':'18.3.12','@types/react-dom':'18.3.1','@types/prop-types':'15.7.5','csstype':'3.1.2'};
export function validateFixtureLock(manifest,lock){
    assert.equal(manifest.private,true);assert.equal(manifest.scripts,undefined);
    assert.deepEqual(manifest.dependencies,{react:'18.3.1','react-dom':'18.3.1'});
    assert.deepEqual(manifest.devDependencies,{'@types/react':'18.3.12','@types/react-dom':'18.3.1'});
    assert.equal(lock.lockfileVersion,3);
    assert.deepEqual(lock.packages[''].devDependencies,manifest.devDependencies);
    assert.deepEqual(lock.packages[''].dependencies,manifest.dependencies);
    assert.deepEqual(Object.keys(lock.packages).sort(),['',...Object.keys(react18Pins).map(k=>'node_modules/'+k)].sort());
    for(const [name,version] of Object.entries(react18Pins)){
        const p=lock.packages['node_modules/'+name];
        assert.equal(p.version,version);assert.equal(p.resolved,'https://registry.npmjs.org/'+name+'/-/'+name.split('/').at(-1)+'-'+version+'.tgz');
        assert.match(p.integrity,/^sha512-[A-Za-z0-9+/]{86}==$/);
        assert(!p.hasInstallScript&&!p.link&&!p.optional);
        for(const dep of Object.keys(p.dependencies??{}))assert(Object.hasOwn(react18Pins,dep));
    }
}
export function validateMatrixReceipt(receipt){
    assert.equal(receipt.platform,'linux');assert.equal(receipt.arch,'x64');
    assert.equal(receipt.retained,false);assert.equal(receipt.productionApproved,false);
    for(const key of ['archiveSha256','packageTreeSha256','distSha256','fixtureLockSha256'])assert.match(receipt[key],/^[a-f0-9]{64}$/);
    assert.equal(receipt.rows.length,9);
    for(const version of runtimePins){
        const rows=receipt.rows.filter(r=>r.node===version);
        assert.equal(rows.length,3);
        for(const r of rows){assert.equal(r.passed,true);assert.equal(r.domReads,r.react===null?0:null);
            if(r.react===null){assert.equal(r.imports,9);assert.equal(r.ssr,0);}
            else{assert.equal(r.imports,12);assert.equal(r.ssr,2);assert.equal(r.react,r.reactDom);}
        }
        assert.deepEqual(rows.map(r=>r.react??'native').sort(),['18.3.1','19.3.1','native']);
    }
    assert.deepEqual(receipt.types,{react:'18.3.12',reactDom:'18.3.1',typescript:'5.9.3',strict:true,skipLibCheck:false,paths:12,passed:true});
    assert.equal(receipt.browser.react,'18.3.1');assert.equal(receipt.browser.browser,'chromium');
    assert(receipt.browser.strictMounts>=4);assert.equal(receipt.browser.picks,2);
    assert(receipt.browser.switchRetained&&receipt.browser.oldDetached&&receipt.browser.allDisposed);
    assert.equal(receipt.browser.terminalSurfaces,0);assert.deepEqual(receipt.browser.errors,[]);
}
const nativeSource=entries=>`
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
assert.throws(()=>require.resolve('react'),{code:'MODULE_NOT_FOUND'});
let reads=0;
const names=['document','window','customElements','HTMLElement','requestAnimationFrame','ResizeObserver'];
for(const key of names)Object.defineProperty(globalThis,key,{configurable:true,get(){reads++;throw Error('Implicit DOM read '+key);}});
for(const entry of ${JSON.stringify(entries)})await import(entry);
for(const key of names)delete globalThis[key];
const {Scene2D,Shape2D,Camera2D,pick2D}=await import('@vyrnforge/graphics/2d');
const {Scene3D,Mesh,Geometry,Camera3D,SpatialPicker}=await import('@vyrnforge/graphics/3d');
const s=new Scene2D(),n=s.add(Shape2D.circle('marker',5));assert.equal(pick2D(s,new Camera2D(),50,50,100,100).node,n);
const s3=new Scene3D('root'),m=s3.add(new Mesh('box',Geometry.box()));
assert.equal(SpatialPicker.raycast(s3,new Camera3D({eye:[0,0,5]}).ray(50,50,100,100)).mesh,m);
await assert.rejects(import('@vyrnforge/graphics/src/core.js'),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
assert.equal(reads,0);
console.log(JSON.stringify({node:process.versions.node,react:null,reactDom:null,imports:${entries.length},ssr:0,domReads:reads,passed:true}));
`;
const ssrSource=(entries,reactVersion)=>`
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createElement,version} from 'react';
import {renderToString} from 'react-dom/server';
const require=createRequire(import.meta.url);
assert.equal(version,${JSON.stringify(reactVersion)});
const dom=require('react-dom/package.json').version;assert.equal(dom,version);
for(const entry of ${JSON.stringify(entries)})await import(entry);
const {Graphics2D}=await import('@vyrnforge/graphics/react/2d');
const {Graphics3D}=await import('@vyrnforge/graphics/react/3d');
const {Scene2D,Camera2D}=await import('@vyrnforge/graphics/2d');
const {Scene3D,Camera3D}=await import('@vyrnforge/graphics/3d');
for(const [View,scene,camera] of [[Graphics2D,new Scene2D(),new Camera2D()],[Graphics3D,new Scene3D('root'),new Camera3D()]]){
    const html=renderToString(createElement(View,{scene,camera,style:{height:64}}));
    assert.match(html,/<div/);assert.doesNotMatch(html,/<canvas|<svg/);
}
assert.equal(typeof document,'undefined');assert.equal(typeof window,'undefined');
console.log(JSON.stringify({node:process.versions.node,react:version,reactDom:dom,imports:${entries.length},ssr:2,domReads:null,passed:true}));
`;
async function copyCandidate(installed,identity,cwd){
    const dst=path.join(cwd,'node_modules','@vyrnforge','graphics');
    await mkdir(path.dirname(dst),{recursive:true});await cp(installed,dst,{recursive:true,errorOnExist:true,force:false});
    assert.equal((await snapshotTree(dst)).sha256,identity.packageTreeSha256);
    return dst;
}
async function prepareLegacy({root,temp,installed,identity,npmCli,env,entries,tsc}){
    const legacy=path.join(temp,'m6-react18');await mkdir(legacy);
    const fixture=path.join(root,'tests','fixtures','react18'),manifestBytes=await readFile(path.join(fixture,'package.json')),lockBytes=await readFile(path.join(fixture,'package-lock.json'));
    validateFixtureLock(JSON.parse(manifestBytes),JSON.parse(lockBytes));
    await writeFile(path.join(legacy,'package.json'),manifestBytes);await writeFile(path.join(legacy,'package-lock.json'),lockBytes);
    runExecutable(process.execPath,[npmCli,'ci','--ignore-scripts','--include=dev','--no-audit','--no-fund','--registry=https://registry.npmjs.org'],{cwd:legacy,env});
    assert.deepEqual(await readFile(path.join(legacy,'package-lock.json')),lockBytes);
    const modules=path.join(legacy,'node_modules'),actual=[];
    for(const n of (await readdir(modules)).filter(n=>!n.startsWith('.'))){
        if(n.startsWith('@'))for(const pkg of await readdir(path.join(modules,n)))actual.push(n+'/'+pkg);
        else actual.push(n);
    }
    assert.deepEqual(actual.sort(),Object.keys(react18Pins).sort(),'Unexpected fixture packages');
    for(const [n,version] of Object.entries(react18Pins))assert.equal(JSON.parse(await readFile(path.join(modules,n,'package.json'))).version,version);
    const legacySDK=await copyCandidate(installed,identity,legacy);
    await writeFile(path.join(legacy,'consumer.tsx'),entries.map((e,i)=>'import type * as Surface'+i+' from '+JSON.stringify(e)+';').join('\n')+
        '\nexport type Surfaces=['+entries.map((_,i)=>'typeof Surface'+i).join(',')+'];\n'+await readFile(path.join(fixture,'consumer.tsx'),'utf8'));
    await writeFile(path.join(legacy,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'NodeNext',moduleResolution:'NodeNext',strict:true,noEmit:true,skipLibCheck:false,jsx:'react-jsx'},include:['consumer.tsx']}));
    assert.equal(runExecutable(process.execPath,[tsc,'--version'],{cwd:legacy,env,capture:true}).trim(),'Version 5.9.3');
    runExecutable(process.execPath,[tsc,'-p','tsconfig.json'],{cwd:legacy,env});
    return {legacy,legacySDK,fixtureLockSha256:sha256(lockBytes),types:{react:'18.3.12',reactDom:'18.3.1',typescript:'5.9.3',strict:true,skipLibCheck:false,paths:entries.length,passed:true}};
}
function validateReact18Browser(receipt,engine){
    assert.equal(receipt.browser,engine);assert.equal(receipt.react,'18.3.1');
    assert(typeof receipt.browserVersion==='string'&&receipt.browserVersion.length>0);
    assert(receipt.strictMounts>=4);assert.equal(receipt.picks,2);
    assert(receipt.switchRetained&&receipt.oldDetached&&receipt.allDisposed);
    assert.equal(receipt.terminalSurfaces,0);assert.deepEqual(receipt.errors,[]);
}
export async function runM6React18Only({root,temp,installed,identity,provenance,entries,npmCli,tsc,engine}){
    assert.equal(process.platform,'linux');assert(['firefox','webkit'].includes(engine));
    const env={...process.env};delete env.NODE_PATH;
    const legacy=await prepareLegacy({root,temp,installed,identity,npmCli,env,entries,tsc});
    const browser=await runReact18Browser(root,legacy.legacy,legacy.legacySDK,engine);
    validateReact18Browser(browser,engine);
    assert.equal((await snapshotTree(legacy.legacySDK)).sha256,identity.packageTreeSha256);
    await verifyUnchanged(identity);
    console.log('GRAPHICS_M6_REACT18_BROWSER_V1 '+JSON.stringify({...provenance,fixtureLockSha256:legacy.fixtureLockSha256,types:legacy.types,...browser,retained:false,productionApproved:false}));
}
export async function runM6ConsumerMatrix({root,temp,consumer,installed,identity,provenance,entries,npmCli,tsc}){
    assert.equal(process.platform,'linux');
    const runtime=[process.env.VF_M6_NODE20,process.env.VF_M6_NODE22,process.execPath];
    const env={...process.env};delete env.NODE_PATH;
    for(let i=0;i<runtime.length;i++){
        assert(runtime[i]&&path.isAbsolute(runtime[i]),'Missing exact consumer executable');
        assert.equal(runExecutable(runtime[i],['-p','process.versions.node'],{cwd:temp,env,capture:true}).trim(),runtimePins[i]);
    }
    const rows=[],run=async(cwd,script,source)=>{
        await writeFile(path.join(cwd,script),source);
        for(let i=0;i<runtime.length;i++){
            const receipt=JSON.parse(runExecutable(runtime[i],[script],{cwd,env,capture:true}).trim());
            assert.equal(receipt.node,runtimePins[i]);rows.push(receipt);
        }
    };
    const native=path.join(temp,'m6-native');await mkdir(native);const nativeSDK=await copyCandidate(installed,identity,native);
    await run(native,'native.mjs',nativeSource(entries.filter(e=>!e.includes('/react'))));
    await run(consumer,'m6-react19.mjs',ssrSource(entries,'19.3.1'));
    const legacy=await prepareLegacy({root,temp,installed,identity,npmCli,env,entries,tsc});
    await run(legacy.legacy,'ssr.mjs',ssrSource(entries,'18.3.1'));
    const browser=await runReact18Browser(root,legacy.legacy,legacy.legacySDK,'chromium');
    validateReact18Browser(browser,'chromium');
    for(const sdk of [nativeSDK,legacy.legacySDK])assert.equal((await snapshotTree(sdk)).sha256,identity.packageTreeSha256);
    await verifyUnchanged(identity);
    const receipt={...provenance,fixtureLockSha256:legacy.fixtureLockSha256,rows,browser,types:legacy.types,retained:false,productionApproved:false};
    validateMatrixReceipt(receipt);console.log('GRAPHICS_M6_CONSUMER_MATRIX_V1 '+JSON.stringify(receipt));
    console.log('GRAPHICS_M6_REACT18_BROWSER_V1 '+JSON.stringify({...provenance,fixtureLockSha256:legacy.fixtureLockSha256,types:legacy.types,...browser,retained:false,productionApproved:false}));
}
async function runReact18Browser(root,consumer,installed,engine){
    const entry=path.join(consumer,'client.mjs'),bundle=path.join(consumer,'client.js');
    await writeFile(entry,await readFile(path.join(root,'tests','fixtures','react18','client.mjs')));
    const result=await build({absWorkingDir:consumer,entryPoints:[entry],outfile:bundle,bundle:true,metafile:true,format:'esm',define:{'process.env.NODE_ENV':'"development"'}});
    const sdkInputs=checkBundleInputs(result.metafile.inputs,consumer,installed,root);
    const inputs=Object.keys(result.metafile.inputs).map(p=>path.resolve(consumer,p));
    for(const name of ['react','react-dom'])assert(inputs.some(p=>p.startsWith(path.join(consumer,'node_modules',name)+path.sep)));
    const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>React 18 fixture</title><div id="root"></div><script type="module" src="/client.js"></script></html>';
    const bytes=await readFile(bundle);const server=createServer((req,res)=>{
        if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
        else if(req.url==='/client.js'){res.setHeader('Content-Type','text/javascript');res.end(bytes);}
        else{res.statusCode=404;res.end();}
    });
    let browser;
    try{
        await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
        browser=await {chromium,firefox,webkit}[engine].launch(engine==='chromium'?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
        const page=await browser.newPage({viewport:{width:800,height:600}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto('http://127.0.0.1:'+server.address().port);
        await page.waitForFunction(()=>window.fixture?.view2?.stats?.shapes===1&&window.fixture?.view3?.stats?.triangles>0);
        assert.equal(await page.locator('#root canvas').count(),2);
        await page.getByRole('img',{name:'React 18 2D'}).click({position:{x:80,y:60}});
        await page.waitForFunction(()=>window.fixture.picks===1);
        await page.evaluate(()=>{const f=window.fixture;f.initial=f.view2;f.old=f.view2.surface;window.switchBackend('svg');});
        await page.waitForFunction(()=>window.fixture.view2.backend==='svg'&&window.fixture.view2.stats?.shapes===1);
        assert.equal(await page.locator('#root svg').count(),1);
        await page.getByRole('img',{name:'React 18 2D'}).click({position:{x:80,y:60}});
        await page.waitForFunction(()=>window.fixture.picks===2);
        const before=await page.evaluate(()=>({react:window.fixture.version,strictMounts:window.fixture.instances.length,picks:window.fixture.picks,
            switchRetained:window.fixture.initial===window.fixture.view2,oldDetached:!window.fixture.old.isConnected}));
        await page.evaluate(()=>window.unmountFixture());
        const after=await page.evaluate(()=>({allDisposed:window.fixture.instances.every(v=>v.disposed),terminalSurfaces:document.querySelectorAll('#root canvas,#root svg').length}));
        return {...before,...after,browser:engine,browserVersion:browser.version(),sdkInputs,errors};
    }finally{try{await browser?.close();}finally{await new Promise(resolve=>server.close(resolve));}}
}
