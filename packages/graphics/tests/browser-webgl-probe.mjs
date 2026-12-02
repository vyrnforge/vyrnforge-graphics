import assert from 'node:assert/strict';

// Diagnostic classification only; absence of a software marker never proves hardware.
export function classifyGpu(observation,softwareRequested=false){
    if(!observation.webgl2)return 'unavailable';
    if(softwareRequested)return 'software-requested';
    const {vendor,renderer}=observation.debug??{};
    if(!vendor||!renderer||/^(?:unknown|unavailable|masked|webgl|webkit|mozilla)$/i.test(renderer.trim()))return 'unknown';
    if(/swiftshader|llvmpipe|softpipe|software|basic render|warp|swrast|lavapipe|microsoft basic|virtualbox|vmware|virgl/i.test(vendor+' '+renderer))return 'software-or-virtual';
    return 'hardware-candidate';
}

// Same bounded scene and assertions as hosted Chromium; exact extracted SDK modules.
export async function observeWebglProbe(page){
    return page.evaluate(async()=>{
        const {AdvancedRenderer,Scene3D,Mesh,Geometry,Camera3D,PBRMaterial,SurfaceTexture,GeometryLOD}=await import('/dist/3d/index.js');
        const canvas=document.createElement('canvas');document.body.append(canvas);
        let r,gl;
        const observation={webgl2:false,debug:null,limits:null,result:null,failure:null,cleanup:null};
        try{
            gl=canvas.getContext('webgl2',{alpha:false,antialias:false});
            if(!gl){observation.failure='WebGL2 unavailable';return observation;}
            observation.webgl2=true;
            const ext=gl.getExtension('WEBGL_debug_renderer_info');
            if(ext)observation.debug={vendor:gl.getParameter(ext.UNMASKED_VENDOR_WEBGL),renderer:gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)};
            observation.limits={maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),maxRenderbufferSize:gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),maxViewportDims:[...gl.getParameter(gl.MAX_VIEWPORT_DIMS)]};
            r=new AdvancedRenderer(canvas);r.resize(320,240);
            const scene=new Scene3D('root'),camera=new Camera3D({eye:[0,0,8]});
            const hi=Geometry.sphere(24,32),lo=Geometry.sphere(8,12);
            const mesh=scene.add(new Mesh('sphere',hi,new PBRMaterial({texture:SurfaceTexture.procedural(16)})));
            mesh.lod=new GeometryLOD([{minPixels:10000,geometry:hi},{minPixels:0,geometry:lo}]);
            r.options.shadowSize=256;
            const first=r.render(scene,camera);
            r.options.shadows=false;r.options.bloom=0;
            const next=r.render(scene,camera);
            const pixel=new Uint8Array(4);r.gl.readPixels(160,120,1,1,r.gl.RGBA,r.gl.UNSIGNED_BYTE,pixel);
            observation.result={first,next,error:r.gl.getError(),pixel:[...pixel]};
        }catch(e){observation.failure=String(e?.message??e);}
        finally{
            try{if(r){r.dispose();gl.useProgram(null);observation.cleanup={disposed:r.disposed,geometry:r.meshes.size,textures:r.textures.size,error:gl.getError()};}}
            catch(e){observation.failure=String(e?.message??e);}
            canvas.remove();
        }
        return observation;
    });
}
export function validateWebglProbe(observation){
    assert.equal(observation.failure,null);
    assert.equal(observation.webgl2,true);
    assert(observation.limits.maxTextureSize>=320&&observation.limits.maxRenderbufferSize>=320);
    const result=observation.result;
    assert.equal(result.error,0);
    assert.equal(result.first.lodMeshes,1);
    assert.equal(result.first.triangles,192);
    assert(result.first.shadowCalls>0);
    assert.equal(result.next.shadowCalls,0);assert.equal(result.next.postCalls,1);
    assert(result.pixel.slice(0,3).some(v=>v>30));
    assert.deepEqual(observation.cleanup,{disposed:true,geometry:0,textures:0,error:0});
    return true;
}
