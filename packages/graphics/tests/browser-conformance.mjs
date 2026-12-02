import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {chromium,firefox,webkit} from '@playwright/test';
import {runBenchmarkSmoke} from './browser-benchmark.mjs';
import {runExtendedBenchmarks} from './browser-extended-benchmark.mjs';
import {runVisualSmoke} from './browser-visual-smoke.mjs';
import {runDocsBrowser} from './browser-docs-site.mjs';
import {runM5RemainingContracts} from './browser-m5-contracts.mjs';
import {runM6Visual} from './browser-m6-visual.mjs';
import {runM6Churn} from './browser-m6-churn.mjs';
import {checkBundleInputs} from './artifact-identity.mjs';

export async function runBrowserConformance({root,consumer,installed,artifact,engine,docsSite}){
const entry=path.join(consumer,'browser-client.tsx'),bundle=path.join(consumer,'browser-client.js');
let server,browser;
try{
await writeFile(entry,await readFile(path.join(root,'tests/browser-client.tsx')));
const result=await build({absWorkingDir:consumer,entryPoints:[entry],outfile:bundle,bundle:true,metafile:true,format:'esm',jsx:'automatic',define:{'process.env.NODE_ENV':'"development"'}});
const sdkInputs=checkBundleInputs(result.metafile.inputs,consumer,installed,root);
const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>Graphics conformance</title><div id="root"></div><script type="module" src="/client.js"></script></html>';
server=createServer(async(req,res)=>{
    try{
        const url=new URL(req.url,'http://localhost');
        if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
        else if(url.pathname==='/benchmark'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Isolated benchmark</title><body></body></html>');}
        else if(url.pathname==='/client.js'){res.setHeader('Content-Type','text/javascript');res.end(await readFile(bundle));}
        else if(url.pathname==='/examples/performance-scene.js'){res.setHeader('Content-Type','text/javascript');res.end(await readFile(path.join(root,'examples/performance-scene.js')));}
        else if(/^\/dist\/[\w./-]+\.js$/.test(url.pathname)){
            const file=path.resolve(installed,'.'+url.pathname);
            if(!file.startsWith(path.join(installed,'dist')+path.sep))throw Error('Invalid path');
            res.setHeader('Content-Type','text/javascript');res.end(await readFile(file));
        }else{res.statusCode=404;res.end();}
    }catch{res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const type={chromium,firefox,webkit}[engine];
    const launchOptions=engine==='chromium'?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{};
    browser=await type.launch(launchOptions);
    const page=await browser.newPage({viewport:{width:800,height:800}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.waitForFunction(()=>window.graphicsTest?.view2?.stats?.shapes===1&&window.graphicsTest?.view3?.stats?.triangles>0);
    assert.equal(await page.locator('#root canvas').count(),2);
    assert.equal(await page.getByRole('img',{name:'2D graphic'}).count(),1);
    const canvas=page.getByRole('img',{name:'2D graphic'});
    await canvas.click({position:{x:160,y:120}});
    await page.waitForFunction(()=>window.graphicsTest.picks===1);
    await page.evaluate(()=>window.renderGraphics('svg'));
    await page.waitForFunction(()=>window.graphicsTest.view2.backend==='svg'&&window.graphicsTest.view2.stats?.shapes===1);
    assert.equal(await page.locator('#root svg circle').count(),2); // shape + selection outline
    assert.equal(await page.locator('#root canvas').count(),1);
    const stable=await page.evaluate(async()=>{
        const v=window.graphicsTest.view2,first=v.surface.querySelector('circle');
        v.invalidate();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        return first===v.surface.querySelector('circle')&&v.stats.svgCreated===0;
    });
    assert(stable);
    // Round trip must keep the native viewport, caller model and selection.
    const beforeSwitch=await page.evaluate(()=>{
        const v=window.graphicsTest.view2;
        window.graphicsRoundTrip={viewport:v,surface:v.surface,scene:v.scene,camera:v.camera,selected:v.selected};
        return v.backend;
    });
    assert.equal(beforeSwitch,'svg');
    await page.evaluate(()=>window.renderGraphics('canvas'));
    await page.waitForFunction(()=>window.graphicsTest.view2.backend==='canvas'&&window.graphicsTest.view2.stats?.shapes===1);
    assert(await page.evaluate(()=>{
        const v=window.graphicsTest.view2,b=window.graphicsRoundTrip;
        return v===b.viewport&&v.scene===b.scene&&v.camera===b.camera&&v.selected===b.selected&&
            v.surface!==b.surface&&!b.surface.isConnected&&v.surface.isConnected;
    }));
    assert.equal(await page.locator('#root svg').count(),0);
    assert.equal(await page.locator('#root canvas').count(),2);
    await page.getByRole('img',{name:'2D graphic'}).click({position:{x:160,y:120}});
    await page.waitForFunction(()=>window.graphicsTest.picks===2);
    await page.evaluate(()=>window.disposeGraphics());
    await page.waitForFunction(()=>document.getElementById('root').children.length===0);
    assert(await page.evaluate(()=>window.graphicsTest.instances.length>=4&&window.graphicsTest.instances.every(v=>v.disposed)));
    // Exact packed real-DOM regression: update replacement cannot draw before resize,
    // and a subscriber's replacement must suppress obsolete notification.
    await page.evaluate(async()=>{
        const {GraphicsViewport2D,Scene2D,Shape2D,Camera2D}=await import('/dist/2d/index.js');
        const host=document.createElement('div');host.style.cssText='width:320px;height:240px';document.body.append(host);
        const scene=new Scene2D();scene.add(Shape2D.circle('marker',24));
        const state=window.graphicsLifecycleReceipt={complete:false,updates:0,firstSubscriber:[],secondSubscriber:[],errors:[]};
        const v=new GraphicsViewport2D(host,{scene,camera:new Camera2D(),backend:'canvas',mode:'continuous',
            update(_dt,self){if(++state.updates===1){self.setBackend('svg');self.setMode('demand');}},
            onError:e=>state.errors.push(String(e))});
        const first=v.surface;let middle;
        v.subscribe(s=>{
            state.firstSubscriber.push(s.backend);
            if(s.backend==='svg'){middle=v.surface;v.setBackend('canvas');}
        });
        v.subscribe(s=>{
            state.secondSubscriber.push(s.backend);
            if(s.backend==='canvas'){
                const last=v.surface;state.finalSize=[s.width,s.height];v.dispose();
                state.disposed=v.disposed;state.detached=[first,middle,last].every(e=>e&&!e.isConnected);
                state.surfaces=host.querySelectorAll('canvas,svg').length;
                host.remove();state.complete=true;
            }
        });
    });
    await page.waitForFunction(()=>window.graphicsLifecycleReceipt?.complete===true);
    const lifecycle=await page.evaluate(()=>window.graphicsLifecycleReceipt);
    assert.deepEqual(lifecycle.firstSubscriber,['svg','canvas']);
    assert.deepEqual(lifecycle.secondSubscriber,['canvas']);
    assert.equal(lifecycle.updates,1);assert.deepEqual(lifecycle.errors,[]);
    assert(lifecycle.disposed&&lifecycle.detached&&lifecycle.surfaces===0);
    assert(lifecycle.finalSize.every(n=>n>0));
    console.log('GRAPHICS_VIEWPORT_BROWSER_V1 '+JSON.stringify({checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,
        packageTreeSha256:artifact.packageTreeSha256,distSha256:artifact.distSha256,browser:engine,...lifecycle}));
    // Exercise actual CSS layout/backing attributes at a high device DPR,
    // independent of the regular packed consumer and its viewport.
    const pixelPage=await browser.newPage({viewport:{width:800,height:800},deviceScaleFactor:2});
    try {
        const pixelErrors=[];pixelPage.on('pageerror',e=>pixelErrors.push(e.message));
        await pixelPage.goto('http://127.0.0.1:'+server.address().port+'/benchmark');
        const pixelReceipt=await pixelPage.evaluate(async({webgl})=>{
            const {GraphicsViewport2D,Scene2D,Shape2D,Camera2D}=await import('/dist/2d/index.js');
            const {GraphicsViewport,Scene3D,Mesh,Geometry,Camera3D}=await import('/dist/3d/index.js');
            const records=[],errors=[],wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            for(const kind of webgl?['2d','3d','webgl']:['2d','3d']){
                const host=document.createElement('div');host.style.cssText='display:block;width:1000px;height:1px';document.body.append(host);
                let v,marker;
                try {
                    const options={maxPixels:16.9,maxDpr:3,onError:e=>errors.push(String(e))};
                    if(kind==='2d'){
                        const scene=new Scene2D();marker=scene.add(Shape2D.circle('center',5));
                        v=new GraphicsViewport2D(host,{...options,backend:'canvas',scene,camera:new Camera2D()});
                    }else{
                        const scene=new Scene3D('root');marker=scene.add(new Mesh('center',Geometry.box()));
                        v=new GraphicsViewport(host,{...options,backend:kind==='webgl'?'webgl':'canvas',scene,camera:new Camera3D({eye:[0,0,5]})});
                        if(kind==='webgl'&&v.backend==='webgl'){v.renderer.options.shadows=false;v.renderer.options.bloom=0;}
                    }
                    const capture=label=>{
                        const surface=v.surface,rect=surface.getBoundingClientRect(),pick=v.pick(rect.left+rect.width/2,rect.top+rect.height/2);
                        const gl=v.backend==='webgl'?v.renderer.gl:null;
                        return {kind,label,backend:v.backend,logical:[host.clientWidth,host.clientHeight],
                            rect:[rect.width,rect.height],stats:[v.stats?.width??null,v.stats?.height??null],
                            backing:v.backend==='svg'?null:[surface.width,surface.height],
                            viewBox:v.backend==='svg'?surface.getAttribute('viewBox'):null,
                            pick:(kind==='2d'?pick?.node:pick?.mesh)===marker,
                            gl:gl?{drawing:[gl.drawingBufferWidth,gl.drawingBufferHeight],maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),
                                targets:v.renderer.targets.map(t=>[t.width,t.height]),error:gl.getError()}:null};
                    };
                    await wait();records.push(capture('wide'));
                    host.style.width='1px';host.style.height='1000px';v.invalidate();await wait();records.push(capture('tall'));
                    host.style.width='31px';host.style.height='7px';v.invalidate();await wait();records.push(capture('fractional'));
                    if(kind==='2d'){
                        v.setBackend('svg');await wait();records.push(capture('svg'));
                        v.setBackend('canvas');await wait();records.push(capture('canvas-again'));
                    }
                }finally{v?.dispose();host.remove();}
            }
            return {deviceDpr:window.devicePixelRatio,records,errors,remaining:document.querySelectorAll('canvas,svg').length};
        },{webgl:engine==='chromium'});
        console.log('GRAPHICS_PIXEL_BROWSER_V1 '+JSON.stringify({checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,browser:engine,...pixelReceipt}));
        assert.equal(pixelReceipt.deviceDpr,2);assert.deepEqual(pixelReceipt.errors,[]);assert.deepEqual(pixelErrors,[]);assert.equal(pixelReceipt.remaining,0);
        assert.equal(pixelReceipt.records.length,engine==='chromium'?11:8);
        for(const c of pixelReceipt.records){
            assert(c.pick);assert.deepEqual(c.logical,c.rect);
            if(c.label==='svg'){assert.equal(c.backend,'svg');assert.deepEqual(c.stats,c.logical);assert.equal(c.viewBox,'0 0 31 7');continue;}
            assert.equal(c.backend,c.kind==='webgl'?'webgl':'canvas');assert.deepEqual(c.stats,c.backing);
            const [w,h]=c.backing;assert(w>=1&&h>=1&&Number.isInteger(w)&&Number.isInteger(h));assert(w*h<=16);
            if(c.label==='wide')assert.deepEqual(c.backing,[16,1]);
            if(c.label==='tall')assert.deepEqual(c.backing,[1,16]);
            if(c.kind==='webgl'){
                assert(c.gl);assert.deepEqual(c.gl.drawing,c.backing);assert.equal(c.gl.error,0);
                assert(w<=c.gl.maxTextureSize&&h<=c.gl.maxTextureSize);
                assert.deepEqual(c.gl.targets,[[w,h],[Math.max(1,w>>1),Math.max(1,h>>1)],[Math.max(1,w>>1),Math.max(1,h>>1)]]);
            }
        }
    } finally {await pixelPage.close();}
    if(engine==='chromium'){
        const result=await page.evaluate(async()=>{
            const {AdvancedRenderer,Scene3D,Mesh,Geometry,Camera3D,PBRMaterial,SurfaceTexture,GeometryLOD}=await import('/dist/3d/index.js');
            const canvas=document.createElement('canvas');document.body.append(canvas);
            const r=new AdvancedRenderer(canvas);
            try{
                r.resize(320,240);
                const scene=new Scene3D('root'),camera=new Camera3D({eye:[0,0,8]});
                const hi=Geometry.sphere(24,32),lo=Geometry.sphere(8,12);
                const mesh=scene.add(new Mesh('sphere',hi,new PBRMaterial({texture:SurfaceTexture.procedural(16)})));
                mesh.lod=new GeometryLOD([{minPixels:10000,geometry:hi},{minPixels:0,geometry:lo}]);
                r.options.shadowSize=256;
                const first=r.render(scene,camera);
                r.options.shadows=false;r.options.bloom=0;
                const next=r.render(scene,camera);
                const pixel=new Uint8Array(4);r.gl.readPixels(160,120,1,1,r.gl.RGBA,r.gl.UNSIGNED_BYTE,pixel);
                return {first,next,error:r.gl.getError(),pixel:[...pixel]};
            }finally{r.dispose();canvas.remove();}
        });
        assert.equal(result.error,0);
        assert.equal(result.first.lodMeshes,1);
        assert.equal(result.first.triangles,192);
        assert(result.first.shadowCalls>0);
        assert.equal(result.next.shadowCalls,0);assert.equal(result.next.postCalls,1);
        assert(result.pixel.slice(0,3).some(v=>v>30));
        console.log('Software WebGL 2 rendering:',JSON.stringify(result));
        const ownership=await page.evaluate(async()=>{
            const {AdvancedRenderer,Scene3D,Mesh,Geometry,Camera3D,PBRMaterial,SurfaceTexture}=await import('/dist/3d/index.js');
            const kinds=['Program','Shader','Texture','Framebuffer','Renderbuffer','Buffer','VertexArray'];
            const make=()=>{
                const canvas=document.createElement('canvas');document.body.append(canvas);
                const gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
                if(!gl)throw new Error('WebGL 2 unavailable');
                const handles=new Map(),live=new Set(),counts=Object.fromEntries(kinds.map(k=>[k,{created:0,deleted:0}]));
                let unexpected=0,nullCreates=0,afterDelete=null;
                for(const k of kinds){
                    const create=gl['create'+k].bind(gl),destroy=gl['delete'+k].bind(gl);
                    gl['create'+k]=(...args)=>{const h=create(...args);if(h){handles.set(h,k);live.add(h);counts[k].created++;}else nullCreates++;return h;};
                    gl['delete'+k]=h=>{if(handles.get(h)!==k||!live.delete(h))unexpected++;else counts[k].deleted++;const result=destroy(h);afterDelete?.(k,h);return result;};
                }
                const snapshot=()=>({counts:structuredClone(counts),live:live.size,unexpected,nullCreates});
                const r=new AdvancedRenderer(canvas);
                return {r,gl,canvas,handles,live,snapshot,setHook:fn=>{afterDelete=fn;}};
            };
            const a=make(),b=make();
            const scene=new Scene3D('root'),camera=new Camera3D({eye:[0,0,8]});
            scene.add(new Mesh('box',Geometry.box(),new PBRMaterial({texture:SurfaceTexture.procedural(8)})));
            const draw=x=>x.r.render(scene,camera);
            const terminal=x=>{x.gl.useProgram(null);x.canvas.remove();return {...x.snapshot(),
                stillObjects:[...x.handles].filter(([h,k])=>x.gl['is'+k](h)).map(([,k])=>k),error:x.gl.getError()};};
            const finish=x=>{x.r.dispose();return terminal(x);};
            try {
                for(const x of [a,b]){x.r.resize(96,64);x.r.options.shadowSize=32;draw(x);}
                const initialA=a.snapshot(),initialB=b.snapshot(),bHandles=[...b.live];
                a.r.resize(80,48);a.r.options.shadowSize=64;draw(a);
                const replacedA=a.snapshot();
                const terminalA=finish(a);
                const isolated=bHandles.length===b.live.size&&bHandles.every(h=>b.live.has(h))&&
                    [...a.handles].every(([h])=>!b.handles.has(h));
                const afterA=b.snapshot();const secondDraw=draw(b);const afterDraw=b.snapshot();
                const terminalB=finish(b);
                const destruction=[];
                for(const mode of ['throw-after-delete','reentrant-dispose']){
                    const x=make();let fired=false,original=false,threw=false,nestedThrew=false;
                    const injected=new Error('after native delete');
                    try{
                        x.r.resize(96,64);x.r.options.shadowSize=32;draw(x);
                        x.setHook(kind=>{if(kind!=='Framebuffer'||fired)return;fired=true;
                            if(mode==='throw-after-delete')throw injected;
                            try{x.r.dispose();}catch{nestedThrew=true;}});
                        try{x.r.dispose();}catch(e){threw=true;original=e===injected;}
                        const first=x.snapshot();x.setHook(null);x.r.dispose();
                        destruction.push({mode,fired,threw,original,nestedThrew,disposed:x.r.disposed,
                            secondInert:JSON.stringify(first)===JSON.stringify(x.snapshot()),terminal:terminal(x)});
                    }finally{x.setHook(null);x.r.dispose();x.canvas.remove();}
                }
                return {initialA,initialB,replacedA,terminalA,afterA,afterDraw,terminalB,isolated,secondDraw,destruction};
            } finally {a.r.dispose();b.r.dispose();a.canvas.remove();b.canvas.remove();}
        });
        const {destruction,...ownershipReceipt}=ownership;
        console.log('GRAPHICS_GPU_WEBGL_OWNERSHIP_V1 '+JSON.stringify({checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,...ownershipReceipt}));
        console.log('GRAPHICS_GPU_WEBGL_DESTRUCTION_V1 '+JSON.stringify({checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,cases:destruction}));
        for(const c of destruction){
            assert(c.fired);assert(c.disposed);assert(c.secondInert);assert(!c.nestedThrew);
            assert.equal(c.threw,c.mode==='throw-after-delete');if(c.threw)assert(c.original);
            assert.equal(c.terminal.live,0);assert.equal(c.terminal.unexpected,0);assert.equal(c.terminal.nullCreates,0);
            assert.equal(c.terminal.error,0);assert.deepEqual(c.terminal.stillObjects,[]);
            for(const counts of Object.values(c.terminal.counts)){assert(counts.created>0);assert.equal(counts.created,counts.deleted);}
        }
        assert(ownership.isolated);
        assert.deepEqual(ownership.initialB,ownership.afterA);
        assert.deepEqual(ownership.afterA,ownership.afterDraw);
        assert(ownership.secondDraw.drawCalls>0);
        for(const terminal of [ownership.terminalA,ownership.terminalB]){
            assert.equal(terminal.live,0);assert.equal(terminal.unexpected,0);assert.equal(terminal.nullCreates,0);
            assert.equal(terminal.error,0);assert.deepEqual(terminal.stillObjects,[]);
            for(const counts of Object.values(terminal.counts)){assert(counts.created>0);assert.equal(counts.created,counts.deleted);}
        }
        assert(ownership.replacedA.counts.Framebuffer.deleted>ownership.initialA.counts.Framebuffer.deleted);
        assert(ownership.replacedA.counts.Texture.deleted>ownership.initialA.counts.Texture.deleted);
    }
    await runM5RemainingContracts({page,engine,artifact});
    await runVisualSmoke({page,browser,engine,artifact,launchOptions});
    await runM6Visual({page,browser,engine,artifact});
    await runM6Churn({page,browser,engine,artifact});
    await runDocsBrowser({browser,engine,site:docsSite,artifact});
    await runBenchmarkSmoke({page,browser,engine,root,launchOptions,artifact});
    await runExtendedBenchmarks({browser,engine,baseUrl:'http://127.0.0.1:'+server.address().port,artifact,launchOptions});
    assert.deepEqual(errors,[]);
    console.log(engine+': native 2D, React StrictMode, 3D Canvas, SVG retention and cleanup passed');
    return {browser:engine,browserVersion:browser.version(),sdkInputs,scope:'extracted archive; React consumer bundle and native modules',passed:true};
}finally{
    try{await browser?.close();}finally{
        if(server?.listening)await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
        await rm(entry,{force:true});await rm(bundle,{force:true});
    }
}
}
