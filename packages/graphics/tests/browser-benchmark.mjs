import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,readdir} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {makeReport,sampleCount} from './benchmark-report.mjs';

// Serialized into the browser; no closure over Node state.
async function measure({backend,warmup,samples}) {
    const width=320,height=240,dpr=1;
    const is2d=backend==='canvas2d'||backend==='svg';
    const surface=backend==='svg'?document.createElementNS('http://www.w3.org/2000/svg','svg'):document.createElement('canvas');
    surface.style.cssText='display:block;width:320px;height:240px';
    document.body.append(surface);
    let renderer;
    try {
        let scene,camera,mutate;
        if(is2d) {
            const {CanvasRenderer2D,SVGRenderer2D}=await import('/dist/2d/index.js');
            const {createPerformanceScene}=await import('/examples/performance-scene.js');
            ({scene,camera}=createPerformanceScene());
            renderer=backend==='svg'?new SVGRenderer2D(surface):new CanvasRenderer2D(surface);
            mutate=i=>camera.setPosition((i%9-4)*32,((i%9)*2%9-4)*24);
        } else {
            const {CanvasRenderer,AdvancedRenderer,Scene3D,Mesh,Geometry,Camera3D,PBRMaterial}=await import('/dist/3d/index.js');
            scene=new Scene3D('benchmark');camera=new Camera3D({eye:[0,0,8]});
            const mesh=scene.add(new Mesh('sphere',Geometry.sphere(8,12),new PBRMaterial({color:[.3,.7,.9]})));
            renderer=backend==='webgl2'?new AdvancedRenderer(surface):new CanvasRenderer(surface);
            if(backend==='webgl2'){renderer.options.shadows=false;renderer.options.bloom=0;}
            else renderer.lighting={};
            mutate=i=>mesh.setRotation(0,(i%9)*.12,0);
        }
        renderer.resize(width,height,dpr);
        for(let i=0;i<warmup;i++){mutate(i);renderer.render(scene,camera);}
        const ms=[],counters=[];
        for(let i=0;i<samples;i++){
            mutate(i);
            const start=performance.now(),stats=renderer.render(scene,camera);
            ms.push(performance.now()-start);
            const row=Object.fromEntries(Object.entries(stats).filter(([,v])=>typeof v==='number'));
            if(!(row.drawCalls>0))throw Error('Expected nonempty render workload');
            counters.push(row);
        }
        if(backend==='webgl2'&&renderer.gl.getError()!==0)throw Error('Benchmark WebGL error');
        return {backend,ms,counters,userAgent:navigator.userAgent,
            surface:{logicalWidth:width,logicalHeight:height,backingWidth:backend==='svg'?null:surface.width,
                backingHeight:backend==='svg'?null:surface.height,requestedDpr:backend==='svg'?null:dpr,devicePixelRatio:window.devicePixelRatio}};
    } finally {try{renderer?.dispose();}finally{surface.remove();}}
}

async function digestDist(root) {
    const hash=createHash('sha256');
    async function visit(dir,relative='') {
        const entries=await readdir(dir,{withFileTypes:true});
        entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
        for(const e of entries){
            const rel=relative+e.name,absolute=path.join(dir,e.name);
            if(e.isDirectory())await visit(absolute,rel+'/');
            else if(e.isFile()){
                const bytes=await readFile(absolute);
                hash.update(JSON.stringify([rel,bytes.length])+'\n');hash.update(bytes);
            }else throw Error('Unexpected dist entry: '+rel);
        }
    }
    await visit(path.join(root,'dist'));
    return hash.digest('hex');
}

export async function runBenchmarkSmoke({page,browser,engine,root,launchOptions}) {
    const warmup=sampleCount(process.env.VF_BENCHMARK_WARMUP,5,true);
    const samples=sampleCount(process.env.VF_BENCHMARK_SAMPLES,20);
    const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
    const require=createRequire(path.join(root,'package.json'));
    const common={playwrightVersion:require('@playwright/test/package.json').version,checkoutSha:git('rev-parse','HEAD'),dirty:!!git('status','--porcelain','--untracked-files=normal'),
        distSha256:await digestDist(root),buildScope:'built dist, not packed artifact',
        githubSha:process.env.GITHUB_SHA??null,githubRunId:process.env.GITHUB_RUN_ID??null,
        githubRunAttempt:process.env.GITHUB_RUN_ATTEMPT??null,githubEvent:process.env.GITHUB_EVENT_NAME??null,
        browser:engine,browserVersion:browser.version(),node:process.version,platform:os.platform()+' '+os.release()+' '+os.arch(),
        cpu:os.cpus()[0]?.model??'unknown',logicalCpuCount:os.cpus().length,hostMemoryBytes:os.totalmem(),
        launchOptions,warmup,samples};
    const backends=['canvas2d','svg','canvas3d',...(engine==='chromium'?['webgl2']:[])];
    for(const backend of backends){
        const result=await page.evaluate(measure,{backend,warmup,samples});
        const meta={...common,userAgent:result.userAgent,backend,workload:backend==='canvas2d'||backend==='svg'?'grid-pan-2d-v1':'sphere-rotate-3d-v1',
            acceleration:backend==='webgl2'?'chromium SwiftShader requested by launch flags; not physical GPU':'unknown browser raster acceleration',
            rendererOptions:backend==='webgl2'?{shadows:false,bloom:0,remaining:'candidate defaults'}:backend==='canvas3d'?{lighting:{}}:'candidate defaults'};
        const record=makeReport(meta,result);
        console.log('GRAPHICS_BENCHMARK_V1 '+JSON.stringify(record));
    }
}
