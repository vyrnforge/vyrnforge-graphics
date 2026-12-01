import os from 'node:os';
import {sampleCount} from './benchmark-report.mjs';
import {extendedWorkloads,makeExtendedReport} from './extended-benchmark-report.mjs';

// Each evaluation creates its own fixture; browser modules resolve only from extracted dist.
async function measureExtended({spec,warmup,samples}){
    const ms=Object.fromEntries(spec.metrics.map(k=>[k,[]])),counters=[];
    const ensure=(ok,message)=>{if(!ok)throw Error(spec.id+': '+message);};
    const measured=(key,record,fn)=>{
        const start=performance.now(),value=fn(),elapsed=performance.now()-start;
        if(record)ms[key].push(elapsed);
        return value;
    };
    const userAgent=navigator.userAgent,devicePixelRatio=window.devicePixelRatio;
    if(spec.backend==='scene-index-2d'){
        const {Scene2D,Shape2D,Camera2D,SceneIndex2D,pick2D}=await import('/dist/2d/index.js');
        const scene=new Scene2D(),camera=new Camera2D(),nodes=[],side=spec.side;
        const extent=side*24+48,position=i=>[(i%side)*24-(side-1)*12,Math.floor(i/side)*24-(side-1)*12];
        for(let i=0;i<spec.objects;i++)nodes.push(scene.add(Shape2D.circle('cell-'+i,5)).setPosition(...position(i)));
        // Four first-row hits and four horizontal-gap misses, shifted with the chosen four nodes.
        let shift=0;
        const queries=()=>Array.from({length:8},(_,i)=>{
            const [x,y]=position(i%4);
            return [x+extent/2+(i>=4?12:0),y+extent/2+shift];
        });
        const expected=()=>[...nodes.slice(0,4),null,null,null,null];
        const brute=qs=>qs.map(([x,y])=>pick2D(scene,camera,x,y,extent,extent)?.node??null);
        const indexed=(index,qs)=>{
            let visits=0,candidates=0;
            const hits=qs.map(([x,y])=>{
                const stat={},hit=index.pick(camera,x,y,extent,extent,stat);
                visits+=stat.nodes;candidates+=stat.candidates;return hit?.node??null;
            });
            return {hits,visits,candidates};
        };
        const parity=(actual,reference)=>actual.length===reference.length&&actual.every((node,i)=>node===reference[i]);
        const run=(i,record)=>{
            const index=measured('indexBuild',record,()=>new SceneIndex2D(scene));
            const qs=queries(),truth=measured('brutePickBatch',record,()=>brute(qs));
            const fast=measured('indexedPickBatch',record,()=>indexed(index,qs));
            ensure(index.count===spec.objects&&parity(truth,expected())&&parity(fast.hits,truth),'initial pick parity');
            measured('mutation',record,()=>{
                shift=shift===0?8:0;
                for(let j=0;j<4;j++){const [x,y]=position(j);nodes[j].setPosition(x,y+shift);}
            });
            measured('indexRefresh',record,()=>index.refresh());
            const next=queries(),refreshed=measured('refreshedPickBatch',record,()=>indexed(index,next));
            // Brute reference and old-position check outside the measured scopes.
            ensure(index.count===spec.objects&&parity(refreshed.hits,expected())&&parity(refreshed.hits,brute(next)),'refreshed pick parity');
            for(let j=0;j<4;j++)ensure(index.pick(camera,...qs[j],extent,extent)===null,'stale index after refresh');
            if(record)counters.push({objects:spec.objects,queries:qs.length,hits:fast.hits.filter(Boolean).length,
                indexNodes:fast.visits,indexCandidates:fast.candidates,refreshedHits:refreshed.hits.filter(Boolean).length,
                refreshedNodes:refreshed.visits,refreshedCandidates:refreshed.candidates,
                bruteCandidateUpperBound:spec.objects*qs.length,mutatedNodes:4});
        };
        for(let i=0;i<warmup;i++)run(i,false);
        shift=0;for(let j=0;j<4;j++)nodes[j].setPosition(...position(j));
        for(let i=0;i<samples;i++)run(i,true);
        for(const node of nodes)scene.remove(node);
        ensure(scene.children.length===0,'scene cleanup');
        return {samplesMs:ms,counters,userAgent,devicePixelRatio,
            surface:{kind:'virtual-picking-viewport',logicalWidth:extent,logicalHeight:extent,backingWidth:null,backingHeight:null,requestedDpr:null},
            terminal:{sceneChildren:scene.children.length}};
    }
    const svg=spec.backend==='svg',gpu=spec.backend==='webgl2';
    const surface=svg?document.createElementNS('http://www.w3.org/2000/svg','svg'):document.createElement('canvas');
    surface.style.cssText='display:block;width:320px;height:240px';document.body.append(surface);
    let renderer,terminal;
    try{
        if(!gpu){
            const {Scene2D,Shape2D,Camera2D,CanvasRenderer2D,SVGRenderer2D}=await import('/dist/2d/index.js');
            const scene=new Scene2D(),camera=new Camera2D();
            renderer=svg?new SVGRenderer2D(surface):new CanvasRenderer2D(surface);renderer.resize(320,240,1);
            const stable=Array.from({length:spec.stable},(_,i)=>scene.add(Shape2D.circle('stable-'+i,5)).setPosition((i%8-3.5)*24,-36+Math.floor(i/8)*24));
            let transient=[];
            const run=(i,record)=>{
                measured('mutation',record,()=>{
                    for(const node of transient)scene.remove(node);
                    transient=Array.from({length:spec.replaced},(_,j)=>scene.add(Shape2D.rectangle('churn-'+i+'-'+j,10,10)).setPosition((j-3.5)*24,36+(i%2)*8));
                    stable[0].setPosition(-84,-36+(i%2)*8);
                });
                const stats=measured('render',record,()=>renderer.render(scene,camera));
                ensure(stats.shapes===spec.stable+spec.replaced&&stats.drawCalls>0&&stats.resources===0,'visible shape/resource count');
                if(svg)ensure(renderer.records.size===stats.shapes&&stats.svgCreated===spec.replaced&&stats.svgRemoved===spec.replaced&&stats.svgReused===spec.stable,'SVG retention/churn count');
                if(record)counters.push({shapes:stats.shapes,drawCalls:stats.drawCalls,resources:stats.resources,
                    created:svg?stats.svgCreated:0,removed:svg?stats.svgRemoved:0,
                    retainedRecords:svg?renderer.records.size:0,domNodes:surface.querySelectorAll('*').length});
            };
            // Establish a known populated starting frame; excluded from timing.
            transient=Array.from({length:spec.replaced},(_,j)=>scene.add(Shape2D.rectangle('initial-'+j,10,10)).setPosition((j-3.5)*24,36));
            renderer.render(scene,camera);
            for(let i=0;i<warmup;i++)run(i,false);
            for(let i=0;i<samples;i++)run(i,true);
            for(const node of [...scene.children])scene.remove(node);
            renderer.render(scene,camera);
            ensure(!svg||renderer.records.size===0,'empty SVG records');
            renderer.dispose();
            terminal={retainedRecords:svg?renderer.records.size:0,domNodes:surface.querySelectorAll('*').length,
                imageEntries:svg?0:renderer.images.entries.size,disposed:+renderer.disposed};
        }else{
            const {AdvancedRenderer,Scene3D,Mesh,Geometry,Camera3D,PBRMaterial,SurfaceTexture,textureBytes3D}=await import('/dist/3d/index.js');
            renderer=new AdvancedRenderer(surface);renderer.options.shadows=false;renderer.options.bloom=0;renderer.resize(320,240,1);
            const scene=new Scene3D('churn'),camera=new Camera3D({eye:[0,0,8]});
            const texture=SurfaceTexture.procedural(spec.textureSize,7),oneTextureBytes=textureBytes3D(texture);
            // Explicit fixture cache policy, not an SDK memory limit or performance target.
            renderer.textures.budget=spec.budgetTextures*oneTextureBytes;
            scene.add(new Mesh('stable',Geometry.box(),new PBRMaterial({texture}))).setPosition(-1,0,0);
            let transient=null;
            const run=(i,record)=>{
                measured('mutation',record,()=>{
                    if(transient)scene.remove(transient);
                    transient=scene.add(new Mesh('churn-'+i,Geometry.box(),new PBRMaterial({texture:SurfaceTexture.procedural(spec.textureSize,100+i)}))).setPosition(1,0,0);
                });
                const stats=measured('render',record,()=>renderer.render(scene,camera));
                ensure(stats.visible===spec.activeMeshes&&stats.resources===spec.activeMeshes&&stats.triangles===24,'active geometry count');
                ensure(stats.textureResources>=2&&stats.textureResources<=spec.budgetTextures&&stats.textureBytes===stats.textureResources*oneTextureBytes,'texture budget accounting');
                ensure(renderer.textures.entries.has(texture)&&renderer.textures.entries.has(transient.material.texture),'active texture retention');
                ensure(renderer.gl.getError()===0,'WebGL error');
                if(record)counters.push({drawCalls:stats.drawCalls,triangles:stats.triangles,geometryResources:stats.resources,
                    textureResources:stats.textureResources,estimatedTextureBytes:stats.textureBytes,instanceCapacityBytes:stats.instanceCapacityBytes});
            };
            for(let i=0;i<warmup;i++)run(i,false);
            for(let i=0;i<samples;i++)run(warmup+i,true);
            for(const node of [...scene.children])scene.remove(node);
            const empty=renderer.render(scene,camera);ensure(empty.resources===0,'empty geometry cache');
            renderer.dispose();
            terminal={geometryResources:renderer.meshes.size,textureResources:renderer.textures.size,
                estimatedTextureBytes:renderer.textures.bytes,disposed:+renderer.disposed};
            ensure(renderer.gl.getError()===0,'WebGL error after dispose');
        }
        for(const [key,value] of Object.entries(terminal))ensure(value===(key==='disposed'?1:0),'cleanup '+key);
        return {samplesMs:ms,counters,userAgent,devicePixelRatio,terminal,
            surface:{kind:svg?'svg':'canvas',logicalWidth:320,logicalHeight:240,
                backingWidth:svg?null:surface.width,backingHeight:svg?null:surface.height,requestedDpr:svg?null:1}};
    }finally{try{renderer?.dispose();}finally{surface.remove();}}
}

export async function runExtendedBenchmarks({browser,engine,baseUrl,artifact,launchOptions}){
    const warmup=sampleCount(process.env.VF_BENCHMARK_EXTENDED_WARMUP,3,true);
    const samples=sampleCount(process.env.VF_BENCHMARK_EXTENDED_SAMPLES,10);
    const sessions=sampleCount(process.env.VF_BENCHMARK_SESSIONS,3);
    if(sessions<3)throw Error('At least three separate benchmark contexts required');
    const specs=extendedWorkloads(engine),results=specs.map(()=>[]);
    for(let session=1;session<=sessions;session++){
        const context=await browser.newContext({viewport:{width:800,height:800}});
        try{
            const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
            await page.goto(baseUrl+'/benchmark');
            for(let i=0;i<specs.length;i++)results[i].push({session,...await page.evaluate(measureExtended,{spec:specs[i],warmup,samples})});
            if(errors.length)throw Error('Extended benchmark page error');
        }finally{await context.close();}
    }
    const common={...artifact,buildScope:'extracted private archive',browser:engine,browserVersion:browser.version(),
        runnerPlatform:os.platform()+' '+os.release()+' '+os.arch(),cpu:os.cpus()[0]?.model??'unknown',
        logicalCpuCount:os.cpus().length,hostMemoryBytes:os.totalmem(),launchOptions,warmup,samples,sessions,
        sessionKind:'fresh browser contexts in same browser process'};
    for(let i=0;i<specs.length;i++){
        const record=makeExtendedReport({...common,acceleration:specs[i].backend==='webgl2'?'Chromium SwiftShader requested; not physical GPU':'unknown or not applicable'},specs[i],results[i]);
        console.log('GRAPHICS_EXTENDED_BENCHMARK_V1 '+JSON.stringify(record));
    }
}
