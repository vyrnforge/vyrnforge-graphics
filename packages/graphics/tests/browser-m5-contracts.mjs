import assert from 'node:assert/strict';

export async function runM5RemainingContracts({page,engine,artifact}){
    const receipt=await page.evaluate(async({webgl})=>{
        const {ImageCache2D}=await import('/dist/2d/images.js');
        const {GraphicsViewport,Scene3D,Mesh,Geometry,Camera3D,WebGLRenderer,AdvancedRenderer,Picker,SpatialPicker,PBRMaterial,SurfaceTexture}=await import('/dist/3d/index.js');
        const {defineGraphicsElement}=await import('/dist/web-component.js');
        const waitUntil=async(predicate,label)=>{
            const end=performance.now()+5000;
            while(!predicate()){if(performance.now()>end)throw Error('Timed out: '+label);await new Promise(r=>setTimeout(r,16));}
        };
        const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        // Real image elements, browser load/error events and object URLs.
        const canvas=document.createElement('canvas');canvas.width=canvas.height=2;
        const ctx=canvas.getContext('2d');ctx.fillStyle='#27a';ctx.fillRect(0,0,2,2);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        const urls=[];const url=()=>{const u=URL.createObjectURL(blob);urls.push(u);return u;};
        let invalidations=0;const cache=new ImageCache2D(document,()=>invalidations++,2);
        let images;
        try{
            const same=url();cache.get(same);const old=cache.entries.get(same),oldLoad=old.image.onload,oldError=old.image.onerror;
            cache.maxInactive=0;cache.sweep(new Set());cache.get(same);
            const current=cache.entries.get(same);oldLoad();oldError();
            const staleIgnored=current.state==='loading'&&invalidations===0&&old.image.onload===null;
            await waitUntil(()=>current.state!=='loading','reacquired image');const loaded=current.state==='ready'&&cache.get(same)===current.image&&current.image.naturalWidth===2;
            const invalid='data:image/png;base64,AAAA';cache.get(invalid);
            await waitUntil(()=>cache.entries.get(invalid).state!=='loading','image error');const errored=cache.entries.get(invalid).state==='error'&&cache.get(invalid)===null;
            cache.maxInactive=2;let peak=0;
            for(let i=0;i<40;i++){
                const u=url();cache.get(u);await waitUntil(()=>cache.entries.get(u).state!=='loading','image churn '+i);
                if(cache.entries.get(u).state!=='ready')throw Error('Image failed '+i);
                cache.sweep(new Set([u]));peak=Math.max(peak,cache.entries.size);
            }
            const late=[...cache.entries.values()].map(e=>[e.image.onload,e.image.onerror]);const before=invalidations;
            cache.dispose();for(const [load,error] of late){load();error();}
            images={staleIgnored,loaded,errored,cycles:40,peak,invalidations,lateIgnored:before===invalidations,terminal:cache.entries.size};
        }finally{cache.dispose();for(const u of urls)URL.revokeObjectURL(u);}
        const makeHost=()=>{const host=document.createElement('div');host.style.cssText='width:64px;height:48px';document.body.append(host);return host;};
        const makeScene=()=>{const scene=new Scene3D('root');scene.add(new Mesh('box',Geometry.box()));return scene;};
        const camera=new Camera3D({eye:[0,0,5]}),capabilities={canvas2d:true,webgl2:true,software:false,maxTextureSize:4096};
        const host=makeHost(),tag='vf-m5-recovery';defineGraphicsElement(tag);
        const element=document.createElement(tag);element.style.cssText='display:block;width:64px;height:48px';host.append(element);
        let elementResult;
        try{
            const config={scene:makeScene(),camera,backend:'canvas',capabilities};
            const replacement={...config,scene:new Scene3D('replacement')};let reported=0;
            // Inject only the preferred factory failure; fallback is the real Canvas renderer.
            const {CanvasRenderer}=await import('/dist/3d/index.js');
            element.configuration={...config,backend:'webgl',factories:{webgl(){throw Error('preferred failed');},canvas:c=>new CanvasRenderer(c)},onError(){reported++;element.configuration=replacement;}};
            await waitUntil(()=>element.viewport?.stats!=null,'element replacement');
            const active={scene:element.viewport.scene.id,surfaces:element.querySelectorAll('canvas').length,reported};
            const previous=element.viewport;element.remove();const terminal={disposed:previous.disposed,surfaces:element.querySelectorAll('canvas').length,viewport:element.viewport===null};
            elementResult={active,terminal};
        }finally{element.remove();host.remove();}
        const clipHost=makeHost(),clipScene=new Scene3D('clip'),clipCamera=new Camera3D({eye:[0,0,5],near:2,far:4});
        const tri=z=>new Geometry([-1,-1,z,1,-1,z,0,1,z],[0,1,2]);
        for(const [id,z] of [['near',4],['inside',2],['far',0]])clipScene.add(new Mesh(id,tri(z)));
        let clip,cv;
        try{
            cv=new GraphicsViewport(clipHost,{scene:clipScene,camera:clipCamera,backend:'canvas',capabilities});
            await waitUntil(()=>cv.stats!=null,'clip viewport');
            const rect=cv.surface.getBoundingClientRect(),ray=clipCamera.ray(rect.width/2,rect.height/2,rect.width,rect.height);
            clip={viewportPick:cv.pick(rect.left+rect.width/2,rect.top+rect.height/2)?.mesh.id??null,
                explicitPick:SpatialPicker.raycast(clipScene,ray,2,4)?.mesh.id??null,canvasTriangles:cv.stats.triangles};
        }finally{cv?.dispose();clipHost.remove();}
        let gpu=null;
        if(webgl){
            // Native GL buffer snapshot versus identity-keyed cache after typed-array mutation.
            const canvas=document.createElement('canvas');document.body.append(canvas);
            const renderer=new WebGLRenderer(canvas),gl=renderer.gl;
            const root=new Scene3D('root'),g=new Geometry([9,-1,0,11,-1,0,10,1,0],[0,1,2]),mesh=root.add(new Mesh('triangle',g));
            const ray={origin:[0,0,5],direction:[0,0,-1]};
            renderer.resize(64,48);let geometry;
            try{
                renderer.render(root,camera);const first=renderer.cache.get(g),buffer=first.buffers[0];
                SpatialPicker.raycast(root,{origin:[10,0,5],direction:[0,0,-1]});
                const read=b=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);const data=new Float32Array(9);gl.getBufferSubData(gl.ARRAY_BUFFER,0,data);gl.bindBuffer(gl.ARRAY_BUFFER,null);return [...data];};
                const uploaded=read(buffer);g.positions.set([-1,-1,0,1,-1,0,0,1,1]);renderer.render(root,camera);
                const stale=read(buffer),sameHandle=renderer.cache.get(g)===first;
                const linear=Picker.raycast(root,ray)?.mesh.id??null,spatial=SpatialPicker.raycast(root,ray)?.mesh.id??null;
                mesh.geometry=new Geometry(g.positions,g.indices,g.colors);renderer.render(root,camera);
                const fresh=renderer.cache.get(mesh.geometry),replacement=read(fresh.buffers[0]);
                geometry={uploaded,stale,sameHandle,linear,spatial,replacement,oldDeleted:!gl.isBuffer(buffer),newHandle:fresh!==first,cache:renderer.cache.size,error:gl.getError()};
            }finally{renderer.dispose();gl.useProgram(null);canvas.remove();}
            // Partial near clipping is not identical in Canvas and hardware rasterization.
            const clipCanvas=document.createElement('canvas');const cr=new WebGLRenderer(clipCanvas),cg=cr.gl;
            let crossing;
            try{
                cr.resize(64,48);
                const crossScene=new Scene3D('crossing');crossScene.add(new Mesh('triangle',new Geometry([-1,-1,4,1,-1,2,0,1,2],[0,1,2])));
                cr.render(crossScene,clipCamera);const pixels=new Uint8Array(64*48*4);cg.readPixels(0,0,64,48,cg.RGBA,cg.UNSIGNED_BYTE,pixels);
                crossing={submitted:cr.stats.triangles,covered:pixels.filter((v,i)=>i%4===3&&v>0).length,error:cg.getError()};
            }finally{cr.dispose();cg.useProgram(null);}
            // Repeated actual AdvancedRenderer resize, geometry and texture replacement.
            const churnCanvas=document.createElement('canvas'),ar=new AdvancedRenderer(churnCanvas),ag=ar.gl;
            const churnRoot=new Scene3D('churn'),churnMesh=churnRoot.add(new Mesh('mesh',tri(0)));
            ar.options.shadows=false;ar.options.bloom=0;ar.textures.budget=0;
            const retired=[],counters=[];let last=null,churn;
            const deleted=o=>!ag.isVertexArray(o.vao)&&o.buffers.every(b=>!ag.isBuffer(b))&&!ag.isTexture(o.texture)&&o.targets.every(t=>!ag.isFramebuffer(t.framebuffer)&&!ag.isTexture(t.texture)&&(!t.depth||!ag.isRenderbuffer(t.depth)));
            try{
                for(let i=0;i<24;i++){
                    const size=i%2?[48,32]:[64,48];ar.resize(...size);
                    const geometry=new Geometry([-1,-1,0,1,-1,0,0,1,i/100],[0,1,2]),texture=SurfaceTexture.procedural(4);
                    churnMesh.geometry=geometry;churnMesh.material=new PBRMaterial({texture});
                    const s=ar.render(churnRoot,camera),resource=ar.meshes.get(geometry);
                    if(last)retired.push(deleted(last));
                    counters.push({geometry:s.resources,textures:s.textureResources,bytes:s.textureBytes,draws:s.drawCalls});
                    last={vao:resource.vao,buffers:[...resource.buffers],texture:ar.textures.get(texture),targets:ar.targets.map(t=>({framebuffer:t.framebuffer,texture:t.texture,depth:t.depth}))};
                }
                ar.dispose();ag.useProgram(null);
                churn={cycles:counters.length,retired:retired.filter(Boolean).length,allRetired:retired.every(Boolean),counters,
                    terminal:deleted(last),geometry:ar.meshes.size,textures:ar.textures.size,bytes:ar.textures.bytes,error:ag.getError()};
            }finally{ar.dispose();}
            const a=makeHost(),b=makeHost(),errors=[],otherErrors=[];
            const shared=makeScene(),options={scene:shared,camera,backend:'webgl',maxPixels:4096,capabilities};
            let va,vb,loss;
            try{
                va=new GraphicsViewport(a,{...options,onError:e=>errors.push(String(e))});vb=new GraphicsViewport(b,{...options,onError:e=>otherErrors.push(String(e))});
                for(const v of [va,vb]){if(v.backend!=='webgl')throw Error('Expected software WebGL');v.renderer.options.shadows=false;v.renderer.options.bloom=0;}
                await waitUntil(()=>va.stats?.backend==='webgl'&&vb.stats?.backend==='webgl','initial WebGL');
                const old=va.surface,oldRenderer=va.renderer,other=vb.surface,otherRenderer=vb.renderer;
                const extension=oldRenderer.gl.getExtension('WEBGL_lose_context');if(!extension)throw Error('WEBGL_lose_context unavailable');
                va.select(shared.children[0]);extension.loseContext();
                await waitUntil(()=>va.stats?.backend==='canvas','context fallback');
                const fallback={detached:!old.isConnected,disposed:oldRenderer.disposed,scene:va.scene===shared,camera:va.camera===camera,selection:va.selected===shared.children[0],surfaces:a.querySelectorAll('canvas').length};
                va.setBackend('webgl');if(va.backend==='webgl'){va.renderer.options.shadows=false;va.renderer.options.bloom=0;}
                await waitUntil(()=>va.stats?.backend==='webgl','explicit WebGL retry');
                vb.invalidate();await frame();
                const retried={fresh:va.surface!==old&&va.renderer!==oldRenderer,backend:va.backend,draws:va.stats.drawCalls,otherUnchanged:vb.surface===other&&vb.renderer===otherRenderer,otherDraws:vb.stats?.drawCalls,otherError:vb.renderer.gl.getError(),surfaces:a.querySelectorAll('canvas').length};
                va.dispose();vb.dispose();loss={fallback,retried,errors,otherErrors,terminal:a.querySelectorAll('canvas').length+b.querySelectorAll('canvas').length};
            }finally{va?.dispose();vb?.dispose();a.remove();b.remove();}
            gpu={geometry,loss,crossing,churn};
        }
        return {images,element:elementResult,clip,gpu};
    },{webgl:engine==='chromium'});
    console.log('GRAPHICS_M5_BROWSER_CONTRACT_V1 '+JSON.stringify({checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,browser:engine,...receipt}));
    const i=receipt.images;assert(i.staleIgnored&&i.loaded&&i.errored&&i.lateIgnored);assert.equal(i.cycles,40);assert(i.peak<=3);assert.equal(i.terminal,0);
    assert.deepEqual(receipt.element.active,{scene:'replacement',surfaces:1,reported:1});
    assert.deepEqual(receipt.element.terminal,{disposed:true,surfaces:0,viewport:true});
    assert.deepEqual(receipt.clip,{viewportPick:'near',explicitPick:'inside',canvasTriangles:1});
    const react=await page.evaluate(()=>window.runM5ReactContracts());
    console.log('GRAPHICS_M5_REACT_BROWSER_V1 '+JSON.stringify({checkoutSha:artifact.checkoutSha,archiveSha256:artifact.archiveSha256,browser:engine,...react}));
    assert.deepEqual(react.failure,{caught:true,disposed:true,surfaceDetached:true,surfaces:0});
    assert.deepEqual(react.limits,{distinct:true,oldDisposed:true,oldDetached:true,pick:1,first:[5,2],second:[8,4],surfaces:1,terminal:0,disposed:true});
    if(engine==='chromium'){
        const {geometry:g,loss:l,crossing,churn}=receipt.gpu;
        assert.equal(crossing.submitted,1);assert(crossing.covered>0);assert.equal(crossing.error,0);
        assert.equal(churn.cycles,24);assert.equal(churn.retired,23);assert(churn.allRetired&&churn.terminal);
        for(const c of churn.counters)assert.deepEqual(c,{geometry:1,textures:1,bytes:84,draws:1});
        assert.equal(churn.geometry,0);assert.equal(churn.textures,0);assert.equal(churn.bytes,0);assert.equal(churn.error,0);
        assert.deepEqual(g.uploaded,[9,-1,0,11,-1,0,10,1,0]);assert.deepEqual(g.stale,g.uploaded);assert(g.sameHandle);
        assert.equal(g.linear,'triangle');assert.equal(g.spatial,null);
        assert.deepEqual(g.replacement,[-1,-1,0,1,-1,0,0,1,1]);assert(g.oldDeleted&&g.newHandle);assert.equal(g.cache,1);assert.equal(g.error,0);
        assert.deepEqual(l.fallback,{detached:true,disposed:true,scene:true,camera:true,selection:true,surfaces:1});
        assert(l.retried.fresh&&l.retried.otherUnchanged&&l.retried.draws>0&&l.retried.otherDraws>0);
        assert.equal(l.retried.backend,'webgl');assert.equal(l.retried.surfaces,1);assert.equal(l.retried.otherError,0);
        assert.equal(l.errors.length,1);assert.deepEqual(l.otherErrors,[]);assert.equal(l.terminal,0);
    }
}
