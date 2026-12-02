import test from 'node:test';
import assert from 'node:assert/strict';
import {ResourceCache,TextureBudget,Geometry,WebGLRenderer,AdvancedRenderer,SurfaceTexture} from '@vyrnforge/graphics/3d';
import {RenderTarget} from '@vyrnforge/graphics/advanced';

const attempt=fn=>{try{return {threw:false,value:fn()};}catch(error){return {threw:true,error};}};
const receipt=(name,data)=>console.log('GRAPHICS_GPU_DESTRUCTION_V1 '+JSON.stringify({name,...data}));
const error=new Error('injected destruction failure');
const keys=[{width:4,height:4},{width:4,height:4},{width:4,height:4}];
for(const kind of ['resource','texture']){
    const make=(create,destroy)=>kind==='resource'?new ResourceCache(create,destroy):new TextureBudget(create,destroy,0);
    test('L03 '+kind+' dispose continues after throws, detaches before callbacks, retains reuse contract',()=>{
        const calls=[],observed=[];let c,first=true;
        c=make(k=>keys.indexOf(k),v=>{calls.push(v);observed.push({size:c.size,bytes:c.bytes??null,closed:c.closed??null});
            if(first){first=false;c.dispose();const got=attempt(()=>c.get(keys[0]));observed.push({reentrantGetRejected:got.threw});throw error;}
            if(v===1)throw new Error('second error');});
        keys.forEach(k=>c.get(k));const result=attempt(()=>c.dispose()),after={size:c.size,bytes:c.bytes??null,closed:c.closed??null};
        const again=attempt(()=>c.dispose());const terminal=attempt(()=>c.get(keys[0]));
        receipt(kind+'-dispose',{calls,observed,after,original:result.error===error,again:again.threw,postGet:!terminal.threw});
        assert.equal(result.error,error);assert.deepEqual(calls,[0,1,2]);assert.equal(after.size,0);assert.equal(again.threw,false);
        assert.equal(observed[0].size,0);assert.equal(observed[1].reentrantGetRejected,true);
        if(kind==='resource'){assert.equal(after.closed,true);assert.equal(terminal.threw,true);}
        else{assert.equal(after.bytes,0);assert.equal(terminal.threw,false);assert.equal(c.bytes,84);c.dispose();}
    });
    test('L03 '+kind+' sweep removes only selected old ownership and preserves reentrant reacquisition',()=>{
        let c,seq=0,replacement;const calls=[];let first=true;
        c=make(()=>++seq,v=>{calls.push(v);if(first){first=false;replacement=c.get(keys[0]);throw error;}});
        keys.forEach(k=>c.get(k));const active=new Set([keys[2]]);
        const result=attempt(()=>c.sweep(active));const after={size:c.size,bytes:c.bytes??null,replacement,retained:c.get(keys[0]),active:c.get(keys[2]),calls:[...calls]};
        const terminal=attempt(()=>c.dispose());receipt(kind+'-sweep',{after,calls,original:result.error===error,terminal:terminal.threw});
        assert.equal(result.error,error);assert.deepEqual(after.calls,[1,2]);assert.equal(after.replacement,4);assert.equal(after.retained,4);assert.equal(after.active,3);assert.equal(after.size,2);
        if(kind==='texture')assert.equal(after.bytes,168);
        assert.equal(terminal.threw,false);assert.deepEqual(calls,kind==='texture'?[1,2,4,3]:[1,2,3,4]);assert.equal(c.size,0);
    });
    test('L03 '+kind+' reentrant dispose during sweep cannot double destroy',()=>{
        let c,first=true;const calls=[];c=make(k=>keys.indexOf(k),v=>{calls.push(v);if(first){first=false;c.dispose();}});
        keys.forEach(k=>c.get(k));const result=attempt(()=>c.sweep(new Set([keys[2]])));
        receipt(kind+'-nested',{calls,size:c.size,bytes:c.bytes??null,threw:result.threw});
        assert.equal(result.threw,false);assert.equal(c.size,0);assert.deepEqual([...calls].sort(),[0,1,2]);if(kind==='texture')assert.equal(c.bytes,0);
    });
}
test('L03 preserves first thrown value even if undefined',()=>{
    const calls=[];const c=new ResourceCache(x=>x,x=>{calls.push(x);if(x===1)throw undefined;if(x===2)throw error;});
    c.get(1);c.get(2);const res=attempt(()=>c.dispose());receipt('undefined-error',{calls,threw:res.threw,undefinedError:res.error===undefined,size:c.size});
    assert(res.threw);assert.equal(res.error,undefined);assert.deepEqual(calls,[1,2]);assert.equal(c.size,0);
});

// Simulated GL ledger records attempts separately from successful deletes.
// A throw BEFORE delete cannot establish physical cleanup and is never retried blindly.
function glLedger(){
    let next=0,hook=null,unexpected=0;const live=new Map(),attempts=[],constants=new Map();
    const gl={};for(const kind of ['Program','Shader','Texture','Framebuffer','Renderbuffer','Buffer','VertexArray']){
        gl['create'+kind]=()=>{const h={id:++next,kind};live.set(h.id,h);return h;};
        gl['delete'+kind]=h=>{attempts.push(h?.id??null);if(!h||live.get(h.id)!==h){unexpected++;return;}hook?.(h,'before');live.delete(h.id);hook?.(h,'after');};
    }
    for(const op of ['shaderSource','compileShader','attachShader','linkProgram','bindTexture','texImage2D','texParameteri','generateMipmap','bindFramebuffer','framebufferTexture2D','drawBuffers','readBuffer','bindRenderbuffer','renderbufferStorage','framebufferRenderbuffer','bindVertexArray','bindBuffer','bufferData','enableVertexAttribArray','vertexAttribPointer'])gl[op]=()=>{};
    Object.assign(gl,{getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:()=>({}),getExtension:()=>null,getParameter:()=>4096,checkFramebufferStatus:()=>proxy.FRAMEBUFFER_COMPLETE});
    const proxy=new Proxy(gl,{get(o,k){if(k in o)return o[k];if(typeof k==='string'&&/^[A-Z][A-Z0-9_]*$/.test(k)){if(!constants.has(k))constants.set(k,constants.size+1);return constants.get(k);}throw Error('Unexpected GL member '+String(k));}});
    return {gl:proxy,canvas:{width:64,height:32,getContext:()=>proxy},live,attempts,setHook(fn){hook=fn;},snapshot(){return {live:[...live.keys()],attempts:[...attempts],unexpected};}};
}
function setup(kind,l){
    if(kind==='target')return new RenderTarget(l.gl,16,8,{depth:true});
    if(kind==='basic'){const r=new WebGLRenderer(l.canvas);r.cache.get(Geometry.box());return r;}
    const r=new AdvancedRenderer(l.canvas);r.resize(64,32);r.options.shadowSize=16;r.ensureShadow();r.meshes.get(Geometry.box());r.textures.get(SurfaceTexture.procedural(4));return r;
}
for(const kind of ['target','basic','advanced'])test('L03 '+kind+' terminal deletion fault matrix',()=>{
    const reference=glLedger(),owner=setup(kind,reference),ids=[...reference.live.keys()];owner.dispose();
    const cases=[];
    for(const id of ids)for(const mode of ['before','after','reenter']){
        const l=glLedger(),r=setup(kind,l),owned=[...l.live.keys()];l.attempts.length=0;let fired=false,nestedThrew=false;
        l.setHook((h,stage)=>{if(h.id!==id||fired||stage!==(mode==='before'?'before':'after'))return;fired=true;if(mode==='reenter')nestedThrew=attempt(()=>r.dispose()).threw;else throw error;});
        const result=attempt(()=>r.dispose());const first=l.snapshot();l.setHook(null);const second=attempt(()=>r.dispose());const final=l.snapshot();
        cases.push({id,mode,fired,nestedThrew,original:mode==='reenter'?!result.threw:result.error===error,first,final,expectedLive:mode==='before'?[id]:[],allAttempted:JSON.stringify([...first.attempts].sort((a,b)=>a-b))===JSON.stringify(owned),secondInert:!second.threw&&JSON.stringify(first)===JSON.stringify(final),disposed:kind==='target'?r.framebuffer===null&&r.texture===null:r.disposed});
    }
    receipt(kind+'-matrix',{cases});
    for(const c of cases){const label=kind+' '+c.id+' '+c.mode;assert(c.fired,label);assert(c.original,label);assert(!c.nestedThrew,label);assert(c.allAttempted,label);assert(c.secondInert,label);assert(c.disposed,label);assert.equal(c.final.unexpected,0,label);assert.deepEqual(c.final.live,c.expectedLive,label);}
});
test('L03 advanced target replacement continues retiring old targets and can retry',()=>{
    const l=glLedger(),r=setup('advanced',l),old=r.targets.flatMap(t=>[t.framebuffer,t.texture,t.depth].filter(Boolean)).map(h=>h.id);let fired=false;
    l.setHook((h,stage)=>{if(!fired&&h.id===old[0]&&stage==='after'){fired=true;throw error;}});
    const result=attempt(()=>r.resize(80,40));const after={targets:r.targets.length,oldLive:old.filter(id=>l.live.has(id))};l.setHook(null);
    const retry=attempt(()=>r.resize(80,40));const recovered=r.targets.length===3;r.dispose();const final=l.snapshot();
    receipt('target-replace',{after,original:result.error===error,recovered,retry:retry.threw,final});
    assert.equal(result.error,error);assert.equal(after.targets,0);assert.deepEqual(after.oldLive,[]);assert(!retry.threw);assert(recovered);assert.deepEqual(final.live,[]);assert.equal(final.unexpected,0);
});
test('L03 advanced shadow replacement commits candidate before throwing old destructor',()=>{
    const l=glLedger(),r=setup('advanced',l),old=r.shadow.framebuffer.id;let fired=false;r.options.shadowSize=32;
    l.setHook((h,stage)=>{if(!fired&&h.id===old&&stage==='after'){fired=true;throw error;}});
    const result=attempt(()=>r.ensureShadow());const width=r.shadow?.width;l.setHook(null);r.dispose();const final=l.snapshot();
    receipt('shadow-replace',{original:result.error===error,width,final});assert.equal(result.error,error);assert.equal(width,32);assert.deepEqual(final.live,[]);assert.equal(final.unexpected,0);
});
test('L03 disposal during target retirement cannot publish new handles',()=>{
    const l=glLedger(),r=setup('advanced',l),id=r.targets[0].framebuffer.id;let fired=false;
    l.setHook((h,stage)=>{if(!fired&&h.id===id&&stage==='after'){fired=true;r.dispose();}});
    const result=attempt(()=>r.resize(80,40));l.setHook(null);const final=l.snapshot();
    receipt('target-reentrant-dispose',{threw:result.threw,disposed:r.disposed,targets:r.targets.length,final});
    assert(fired);assert(result.threw);assert(r.disposed);assert.equal(r.targets.length,0);assert.deepEqual(final.live,[]);assert.equal(final.unexpected,0);
});
