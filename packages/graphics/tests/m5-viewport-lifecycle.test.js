import test from 'node:test';
import assert from 'node:assert/strict';
import {GraphicsViewport,Scene3D,Camera3D} from '@vyrnforge/graphics/3d';

// Deterministic owned-resource ledger. Faults occur after registration/attachment
// where possible, so rollback must remove partially installed state.
function harness(failAt=null){
    const error=new Error('injected '+failAt),frames=new Map(),listeners=new Map(),observers=new Set(),renderers=[];
    let sequence=0,failed=false,draws=0;
    const fault=stage=>{if(!failed&&stage===failAt){failed=true;throw error;}};
    function target(name){
        return {addEventListener(type,fn){let set=listeners.get(this);if(!set)listeners.set(this,set=new Map());set.set(type,fn);fault(name+':'+type);},
            removeEventListener(type,fn){const set=listeners.get(this);if(set?.get(type)===fn)set.delete(type);},
            emit(type){listeners.get(this)?.get(type)?.({currentTarget:this,preventDefault(){}});}};
    }
    const win={...target('window'),devicePixelRatio:1,performance:{now:()=>0},
        requestAnimationFrame(cb){fault('raf');frames.set(++sequence,cb);return sequence;},
        cancelAnimationFrame(id){frames.delete(id);},
        ResizeObserver:class{constructor(cb){this.cb=cb;fault('observer-constructor');}
            observe(){observers.add(this);fault('observe');}disconnect(){observers.delete(this);}}};
    const doc={...target('document'),defaultView:win,hidden:false,createElement(){return {...target('surface'),style:{},setAttribute(){},
        remove(){host.children=host.children.filter(c=>c!==this);},getBoundingClientRect(){return {left:0,top:0,width:320,height:240};}};}};
    const host={ownerDocument:doc,clientWidth:320,clientHeight:240,children:[],
        appendChild(c){this.children.push(c);fault('append');}};
    const create=backend=>canvas=>{
        const record={backend,disposed:0,resized:0,drawn:0,throwOnDispose:false};renderers.push(record);
        return {canvas,resize(w,h,dpr){record.resized++;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);},
            render(){record.drawn++;draws++;assert(record.resized>0,'render before resize');return {drawCalls:1,triangles:1,resources:1};},
            dispose(){record.disposed++;if(record.throwOnDispose)throw new Error('injected destructor');}};
    };
    const options={scene:new Scene3D('root'),camera:new Camera3D(),backend:'webgl',capabilities:{webgl2:true,canvas2d:true,software:false,maxTextureSize:4096},factories:{webgl:create('webgl'),canvas:create('canvas')}};
    const snapshot=()=>({created:renderers.length,deleted:renderers.reduce((n,r)=>n+r.disposed,0),
        live:renderers.filter(r=>r.disposed===0).length,double:renderers.filter(r=>r.disposed>1).length,
        surfaces:host.children.length,frames:frames.size,listeners:[...listeners.values()].reduce((n,s)=>n+s.size,0),observers:observers.size,draws});
    const step=()=>{const entries=[...frames.values()];frames.clear();for(const cb of entries)cb(16);};
    return {error,host,doc,win,options,renderers,frames,snapshot,step};
}
const receipt=(scenario,data)=>console.log('GRAPHICS_VIEWPORT_LEDGER_V1 '+JSON.stringify({scenario,...data}));
function empty(s){assert.equal(s.live,0);assert.equal(s.double,0);assert.equal(s.created,s.deleted);for(const k of ['surfaces','frames','listeners','observers'])assert.equal(s[k],0,k);}
test('L01 constructor rolls back every acquired surface, frame, observer and listener',()=>{
    const cases=[];
    for(const stage of ['surface:webglcontextlost','append','raf','document:visibilitychange','observer-constructor','observe','window:resize']){
        const h=harness(stage);let actual;try{new GraphicsViewport(h.host,h.options);}catch(e){actual=e;}
        cases.push({stage,originalError:actual===h.error,...h.snapshot()});
    }
    receipt('constructor-rollback',{cases});
    for(const c of cases){assert(c.originalError,c.stage);empty(c);}
});
test('L01 disposal during failing old renderer release wins without double destruction',()=>{
    const h=harness();let v;v=new GraphicsViewport(h.host,{...h.options,onError(){v.dispose();}});
    h.renderers[0].throwOnDispose=true;
    let error;try{v.setBackend('canvas');}catch(e){error=e;}
    const s=h.snapshot();receipt('dispose-during-release',{disposed:v.disposed,error:error?.message??null,...s});
    assert(v.disposed);assert.match(error?.message??'',/disposed/i);empty(s);
});
test('L01 nested switch during release is rejected and leaves exactly one owned renderer',()=>{
    const h=harness();let v,nested,reported=0;v=new GraphicsViewport(h.host,{...h.options,onError(){if(++reported===1){try{v.setBackend('canvas');}catch(e){nested=e;}}}});
    h.renderers[0].throwOnDispose=true;
    const backend=v.setBackend('canvas'),active=h.snapshot();v.dispose();const terminal=h.snapshot();
    receipt('nested-switch',{backend,reported,nested:nested?.message??null,active,terminal});
    assert.match(nested?.message??'',/transition/i);assert.equal(backend,'canvas');assert.equal(active.created,2);assert.equal(active.live,1);assert.equal(active.surfaces,1);empty(terminal);
});
test('L01 disposal on failed preferred initialization prevents fallback acquisition',()=>{
    const h=harness();let v;v=new GraphicsViewport(h.host,{...h.options,backend:'canvas',factories:{...h.options.factories,webgl(){throw new Error('preferred failed');}},onError(){v.dispose();}});
    let error;try{v.setBackend('webgl');}catch(e){error=e;}
    const s=h.snapshot();receipt('dispose-during-factory-error',{error:error?.message??null,...s});
    assert.match(error?.message??'',/disposed/i);assert.equal(s.created,1);empty(s);
});
test('L01 failed replacement attachment preserves prior active renderer and state',()=>{
    const h=harness();const v=new GraphicsViewport(h.host,h.options);h.step();const old=v.canvas,stats=v.stats;
    const append=h.host.appendChild;const error=new Error('replacement append');
    h.host.appendChild=function(c){append.call(this,c);throw error;};
    let thrown;try{v.setBackend('canvas');}catch(e){thrown=e;}
    const active=h.snapshot(),preserved=v.canvas===old&&v.stats===stats&&v.backend==='webgl';h.host.appendChild=append;v.dispose();const terminal=h.snapshot();
    receipt('replacement-attachment',{originalError:thrown===error,preserved,active,terminal});
    assert.equal(thrown,error);assert(preserved);assert.equal(active.live,1);assert.equal(active.surfaces,1);empty(terminal);
});
test('L01 canceled callback cannot consume the newly scheduled frame',()=>{
    const h=harness(),v=new GraphicsViewport(h.host,h.options),stale=[...h.frames.values()][0];
    h.doc.hidden=true;h.doc.emit('visibilitychange');h.doc.hidden=false;h.doc.emit('visibilitychange');
    stale(1);const afterStale=h.snapshot();v.invalidate();const afterInvalidate=h.snapshot();h.step();const afterStep=h.snapshot();v.dispose();
    receipt('stale-frame',{afterStale,afterInvalidate,afterStep,terminal:h.snapshot()});
    assert.equal(afterStale.draws,0);assert.equal(afterInvalidate.frames,1);assert.equal(afterStep.draws,1);empty(h.snapshot());
});
test('L01 update-triggered backend replacement defers drawing until new surface resize',()=>{
    const h=harness(),errors=[];let updates=0;
    const v=new GraphicsViewport(h.host,{...h.options,mode:'continuous',onError:e=>errors.push(e.message),update(_dt,self){if(++updates===1){self.setBackend('canvas');self.setMode('demand');}}});
    h.step();const first=h.snapshot();h.step();const second=h.snapshot(),backend=v.stats?.backend??null;v.dispose();
    receipt('update-switch',{first,second,backend,errors,terminal:h.snapshot()});
    assert.equal(first.draws,0);assert.equal(second.draws,1);assert.equal(backend,'canvas');assert.deepEqual(errors,[]);empty(h.snapshot());
});
test('L01 subscriber replacement stops obsolete frame notification',()=>{
    const h=harness(),v=new GraphicsViewport(h.host,h.options),seen=[];let once=false;
    v.subscribe(()=>{if(!once){once=true;v.setBackend('canvas');}});
    v.subscribe(s=>seen.push(s?.backend??null));
    h.step();h.step();v.dispose();
    receipt('subscriber-switch',{seen,terminal:h.snapshot()});
    assert.deepEqual(seen,['canvas']);empty(h.snapshot());
});
