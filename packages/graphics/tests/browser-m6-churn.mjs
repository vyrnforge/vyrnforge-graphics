import assert from 'node:assert/strict';
import {distribution} from './benchmark-report.mjs';
export async function runM6Churn({page,browser,engine,artifact}){
    const result=await page.evaluate(async({webgl,cycles})=>{
        const {Scene2D,Shape2D,Camera2D,CanvasRenderer2D,SVGRenderer2D,pick2D}=await import('/dist/2d/index.js');
        const records=[],ensure=(ok,message)=>{if(!ok)throw Error(message);};
        for(const backend of ['canvas2d','svg']){
            const surface=backend==='svg'?document.createElementNS('http://www.w3.org/2000/svg','svg'):document.createElement('canvas');
            document.body.append(surface);
            const renderer=backend==='svg'?new SVGRenderer2D(surface):new CanvasRenderer2D(surface),scene=new Scene2D(),camera=new Camera2D();
            const stable=Array.from({length:16},(_,i)=>scene.add(Shape2D.circle('stable-'+i,1)).setPosition((i%4-1.5)*8,(Math.floor(i/4)-1.5)*8));
            let dynamic=[],peakRecords=0,peakNodes=0,retired=0;const ms=[],checkpoints=[];
            try{
                for(let i=0;i<cycles;i++){
                    for(const n of dynamic)scene.remove(n);
                    const prior=dynamic;dynamic=Array.from({length:8},(_,j)=>scene.add(Shape2D.rectangle('dynamic-'+i+'-'+j,3,3)).setPosition((j%4-1.5)*8,(Math.floor(j/4)-.5)*8+((i%2)?1:-1)));
                    const [w,h]=i%2?[80,64]:[64,48];renderer.resize(w,h,1);
                    const start=performance.now(),s=renderer.render(scene,camera);ms.push(performance.now()-start);
                    ensure(s.shapes===24&&s.totalShapes===24&&s.resources===0,backend+' shape count');
                    ensure(stable.every(n=>scene.children.includes(n)),backend+' stable model');
                    if(backend==='svg'){
                        ensure(renderer.records.size===24&&prior.every(n=>!renderer.records.has(n)),backend+' retirement');
                        if(i)retired+=prior.length;
                        peakRecords=Math.max(peakRecords,renderer.records.size);peakNodes=Math.max(peakNodes,surface.querySelectorAll('*').length);
                    }
                    const node=dynamic[0],hit=pick2D(scene,camera,w/2-12,h/2-4+(i%2?1:-1),w,h);
                    ensure(hit?.node===node,backend+' pick');
                    if((i+1)%30===0)checkpoints.push({cycle:i+1,shapes:s.shapes,records:renderer.records?.size??0,images:renderer.images?.entries.size??0,domNodes:surface.querySelectorAll('*').length});
                }
                for(const n of [...scene.children])scene.remove(n);renderer.render(scene,camera);renderer.dispose();
                records.push({backend,cycles,ms,peakRecords,peakNodes,retired,checkpoints,terminal:{scene:scene.children.length,records:renderer.records?.size??0,images:renderer.images?.entries.size??0,domNodes:surface.querySelectorAll('*').length,disposed:renderer.disposed}});
            }finally{renderer.dispose();surface.remove();}
        }
        if(webgl){
            const {Scene3D,Mesh,Geometry,Camera3D,AdvancedRenderer,SurfaceTexture,PBRMaterial}=await import('/dist/3d/index.js');
            const surface=document.createElement('canvas'),r=new AdvancedRenderer(surface),gl=r.gl,scene=new Scene3D('root'),camera=new Camera3D({eye:[0,0,5]});
            const mesh=scene.add(new Mesh('mesh',Geometry.box()));r.options.shadows=false;r.options.bloom=0;r.textures.budget=0;
            const ms=[],checkpoints=[];let previous=null,retired=0;
            const released=o=>!gl.isVertexArray(o.vao)&&o.buffers.every(b=>!gl.isBuffer(b))&&!gl.isTexture(o.texture)&&o.targets.every(t=>!gl.isFramebuffer(t.framebuffer)&&!gl.isTexture(t.texture)&&(!t.depth||!gl.isRenderbuffer(t.depth)));
            try{
                for(let i=0;i<cycles;i++){
                    r.resize(...(i%2?[48,32]:[64,48]));
                    const g=new Geometry([-1,-1,0,1,-1,0,0,1,(i%10)/100],[0,1,2]),texture=SurfaceTexture.procedural(4);
                    mesh.geometry=g;mesh.material=new PBRMaterial({texture});
                    const start=performance.now(),s=r.render(scene,camera);ms.push(performance.now()-start);
                    ensure(s.resources===1&&s.textureResources===1&&s.textureBytes===84&&s.drawCalls===1,'WebGL resource counts');
                    if(previous){ensure(released(previous),'WebGL retired handles');retired++;}
                    const res=r.meshes.get(g);
                    previous={vao:res.vao,buffers:[...res.buffers],texture:r.textures.get(texture),targets:r.targets.map(t=>({framebuffer:t.framebuffer,texture:t.texture,depth:t.depth}))};
                    ensure(gl.getError()===0,'WebGL error');
                    if((i+1)%30===0)checkpoints.push({cycle:i+1,geometry:s.resources,textures:s.textureResources,estimatedTextureBytes:s.textureBytes,draws:s.drawCalls});
                }
                r.dispose();gl.useProgram(null);
                records.push({backend:'webgl2',cycles,ms,retired,checkpoints,terminal:{geometry:r.meshes.size,textures:r.textures.size,estimatedTextureBytes:r.textures.bytes,handlesReleased:released(previous),disposed:r.disposed,error:gl.getError()}});
            }finally{r.dispose();}
        }
        return {records};
    },{webgl:engine==='chromium',cycles:120});
    assert.equal(result.records.length,engine==='chromium'?3:2);
    for(const row of result.records){
        const timing=distribution(row.ms);
        console.log('GRAPHICS_M6_CHURN_V1 '+JSON.stringify({...artifact,browser:engine,browserVersion:browser.version(),metric:'cpu-render-call-wall-ms',fixture:'bounded-resource-churn-v1',...row,timing,limitations:'120 cycles, one browser context, no GPU completion/FPS or total memory claim'}));
        assert.equal(row.cycles,120);assert.equal(row.ms.length,120);assert.equal(row.checkpoints.length,4);
        if(row.backend==='webgl2'){
            assert.equal(row.retired,119);assert.deepEqual(row.terminal,{geometry:0,textures:0,estimatedTextureBytes:0,handlesReleased:true,disposed:true,error:0});
        }else{
            assert.equal(row.retired,row.backend==='svg'?119*8:0);assert.equal(row.peakRecords,row.backend==='svg'?24:0);
            assert.deepEqual(row.terminal,{scene:0,records:0,images:0,domNodes:0,disposed:true});
        }
    }
}
