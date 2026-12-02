import test from 'node:test';
import assert from 'node:assert/strict';
import {WebGLRenderer} from '@vyrnforge/graphics/3d';
import {AdvancedRenderer,RenderTarget,SurfaceTexture} from '@vyrnforge/graphics/advanced';

// One ledger per context; handle identity, not driver memory. Faults fire before
// the specified operation, and status failures model explicit GL status results.
function ledger(hdr=false){
    const live=new Map(),counts=new Map(),constants=new Map(),trace=[];
    let faults=new Map(),fired=[],created=0,deleted=0,duplicate=0;
    const call=(op,fn)=>{const n=(counts.get(op)??0)+1;counts.set(op,n);const stage=op+'#'+n;trace.push(stage);
        const fault=faults.get(stage);if(fault){fired.push(stage);if(fault.mode==='throw')throw fault.error;if(fault.mode==='null')return null;return op==='checkFramebufferStatus'?-1:false;}return fn?.();};
    const gl={};
    for(const kind of ['Program','Shader','Texture','Framebuffer','Renderbuffer','Buffer','VertexArray']){
        gl['create'+kind]=()=>call('create'+kind,()=>{const h={kind,id:++created};live.set(h,kind);return h;});
        gl['delete'+kind]=h=>{if(live.get(h)!==kind){duplicate++;return;}live.delete(h);deleted++;};
    }
    for(const op of ['shaderSource','compileShader','attachShader','linkProgram','bindTexture','texImage2D','texParameteri','generateMipmap','bindFramebuffer','framebufferTexture2D','drawBuffers','readBuffer','bindRenderbuffer','renderbufferStorage','framebufferRenderbuffer'])gl[op]=()=>call(op);
    Object.assign(gl,{getShaderParameter:()=>call('getShaderParameter',()=>true),getProgramParameter:()=>call('getProgramParameter',()=>true),
        getShaderInfoLog:()=> 'compile failure',getProgramInfoLog:()=> 'link failure',getUniformLocation:()=>call('getUniformLocation',()=>({})),
        getExtension:()=>hdr?{}:null,getParameter:()=>4096,checkFramebufferStatus:()=>call('checkFramebufferStatus',()=>proxy.FRAMEBUFFER_COMPLETE)});
    const proxy=new Proxy(gl,{get(target,key){if(key in target)return target[key];if(typeof key==='string'&&/^[A-Z][A-Z0-9_]*$/.test(key)){if(!constants.has(key))constants.set(key,constants.size+1);return constants.get(key);}throw new Error('Unexpected GL member '+String(key));}});
    return {gl:proxy,canvas:{width:64,height:32,getContext:()=>proxy},live,trace,
        reset(spec=[]){counts.clear();trace.length=0;fired=[];faults=new Map(spec.map(([stage,mode])=>[stage,{mode,error:new Error('injected '+stage)}]));},
        error(stage){return faults.get(stage)?.error;},
        snap(){return {created,deleted,live:live.size,duplicate,fired:[...fired],kinds:[...live.values()].sort()};}};
}
const specs=trace=>trace.flatMap(stage=>[[stage,'throw'],...(stage.startsWith('create')?[[stage,'null']]:[]),...(/^(getShaderParameter|getProgramParameter|checkFramebufferStatus)#/.test(stage)?[[stage,'status']]:[])]);
function invoke(fn){try{return {value:fn()};}catch(error){return {error};}}
function report(name,cases){console.log('GRAPHICS_GPU_ROLLBACK_V2 '+JSON.stringify({name,cases}));}
function verify(cases){for(const c of cases){const label=c.stage+' '+c.mode;assert(c.fired,label);assert(c.threw,label);assert(c.original,label);assert(c.restored,label);assert.equal(c.duplicate,0,label);assert(c.terminal,label);}}
const equalLive=(a,b)=>a.size===b.size&&[...a].every(([h,k])=>b.get(h)===k);
function matrix(name,setup,action,cleanup,check=()=>true){
    const normal=ledger();const owner=setup(normal);normal.reset();const v=action(owner,normal);const stages=[...normal.trace];cleanup(owner,v);assert.equal(normal.live.size,0);
    const cases=[];
    for(const [stage,mode] of specs(stages)){
        const l=ledger(),o=setup(l),before=new Map(l.live);l.reset([[stage,mode]]);
        const {value,error}=invoke(()=>action(o,l));const snap=l.snap();
        const restored=equalLive(before,l.live)&&check(o);
        cleanup(o,value);
        cases.push({stage,mode,fired:snap.fired.includes(stage),threw:!!error,original:mode!=='throw'||error===l.error(stage),restored,duplicate:l.snap().duplicate,terminal:l.live.size===0,before:before.size,after:snap});
    }
    report(name,cases);verify(cases);
}
test('L02 basic program acquisition and uniform lookup rollback',()=>matrix('basic-program',()=>null,(_,l)=>new WebGLRenderer(l.canvas),(_,v)=>v?.dispose()));
test('L02 advanced renderer constructor acquisition rollback',()=>matrix('advanced-constructor',()=>null,(_,l)=>new AdvancedRenderer(l.canvas),(_,v)=>v?.dispose()));
test('L02 surface texture and mipmap rollback leaves cache untouched',()=>{
    const tex=SurfaceTexture.procedural(4);
    matrix('surface-texture',l=>new AdvancedRenderer(l.canvas),r=>r.textures.get(tex),r=>r.dispose(),r=>r.textures.size===0&&r.textures.bytes===0);
});
for(const options of [{depth:true},{hdr:true,depth:true},{shadow:true},{}]){
    test('L02 target rollback '+JSON.stringify(options),()=>matrix('target '+JSON.stringify(options),()=>null,(_,l)=>new RenderTarget(l.gl,16,8,options),(_,v)=>v?.dispose()));
}
test('L02 shadow replacement retains original handle set on failure',()=>{
    matrix('shadow-replacement',l=>{const r=new AdvancedRenderer(l.canvas);r.options.shadowSize=8;r.ensureShadow();r.options.shadowSize=16;return r;},r=>r.ensureShadow(),r=>r.dispose(),r=>r.shadow?.width===8);
});
test('L02 HDR fallback and failed LDR retry leave no partial targets, allow retry',()=>{
    const setup=()=>{const l=ledger(true),r=new AdvancedRenderer(l.canvas);return {l,r,before:new Map(l.live)};};
    const n=setup();n.l.reset([['checkFramebufferStatus#2','status']]);n.r.allocateTargets();
    assert.equal(n.r.hdr,false);assert.equal(n.r.targets.length,3);assert.equal(n.l.live.size-n.before.size,7);
    const stages=n.l.trace.slice(n.l.trace.indexOf('checkFramebufferStatus#2')+1);
    // A successful fallback may unbind the failing attempt before its retry.
    // Only faults in the actual second allocation attempt are selected.
    const retry=stages.slice(stages.indexOf('createFramebuffer#3'));
    n.r.dispose();assert.equal(n.l.live.size,0);
    const cases=[];
    for(const [stage,mode] of specs(retry)){
        const {l,r,before}=setup();l.reset([['checkFramebufferStatus#2','status'],[stage,mode]]);
        const {error}=invoke(()=>r.allocateTargets());const snap=l.snap();
        const restored=equalLive(before,l.live)&&r.targets.length===0;
        l.reset();const result=invoke(()=>r.allocateTargets());const recovered=!result.error&&r.targets.length===3&&!r.hdr;
        r.dispose();
        cases.push({stage,mode,fired:snap.fired.includes(stage),threw:!!error,original:mode!=='throw'||error?.message==='injected '+stage,restored,duplicate:l.snap().duplicate,terminal:l.live.size===0&&recovered,before:before.size,after:snap});
    }
    report('hdr-retry',cases);verify(cases);
});
