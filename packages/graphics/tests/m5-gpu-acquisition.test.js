import test from 'node:test';
import assert from 'node:assert/strict';
import {Geometry,WebGLRenderer} from '@vyrnforge/graphics/3d';

// Model WebGL handle identity and call ownership, not driver memory.
// The same upload implementation is called by AdvancedRenderer.
function glLedger(fault=null,mode='throw'){
    const live=new Map(),deleted=new Set(),counts=new Map(),trace=[],error=new Error('injected '+fault);
    let created=0,duplicate=0,fired=false;
    const call=(op,action)=>{const n=(counts.get(op)??0)+1;counts.set(op,n);const stage=op+'#'+n;trace.push(stage);
        if(stage===fault&&!fired){fired=true;if(mode==='null')return null;throw error;}return action?.();};
    const create=kind=>call('create'+kind,()=>{const handle={kind,id:++created};live.set(handle,kind);return handle;});
    const destroy=(kind,handle)=>{if(live.get(handle)!==kind||deleted.has(handle)){duplicate++;return;}live.delete(handle);deleted.add(handle);};
    const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,FLOAT:4,UNSIGNED_INT:5,UNSIGNED_SHORT:6,
        createVertexArray:()=>create('VertexArray'),createBuffer:()=>create('Buffer'),
        deleteVertexArray:h=>destroy('VertexArray',h),deleteBuffer:h=>destroy('Buffer',h)};
    for(const op of ['bindVertexArray','bindBuffer','bufferData','enableVertexAttribArray','vertexAttribPointer'])gl[op]=()=>call(op);
    return {gl,error,trace,snapshot:()=>({created,deleted:deleted.size,live:live.size,duplicate,fired})};
}
test('L02 mesh acquisition rollback at every thrown operation and null allocation',()=>{
    const geometry=Geometry.box(),normal=glLedger();
    const upload=ledger=>WebGLRenderer.prototype.upload.call({gl:ledger.gl},geometry);
    const result=upload(normal);assert.equal(result.count,geometry.indices.length);assert.equal(result.buffers.length,4);
    const stages=[...normal.trace];
    normal.gl.deleteVertexArray(result.vao);for(const b of result.buffers)normal.gl.deleteBuffer(b);
    const cases=[];
    for(const stage of stages)for(const mode of stage.startsWith('create')?['throw','null']:['throw']){
        const ledger=glLedger(stage,mode);let error;try{upload(ledger);}catch(e){error=e;}
        cases.push({stage,mode,threw:!!error,originalError:mode==='throw'?error===ledger.error:null,...ledger.snapshot()});
    }
    console.log('GRAPHICS_GPU_ACQUISITION_V1 '+JSON.stringify({scope:'injected WebGL mesh upload; handle calls only',success:normal.snapshot(),cases}));
    assert.equal(normal.snapshot().live,0);
    for(const c of cases){assert(c.fired,c.stage);assert(c.threw,c.stage+' '+c.mode);if(c.mode==='throw')assert(c.originalError,c.stage);
        assert.equal(c.live,0,c.stage+' '+c.mode);assert.equal(c.created,c.deleted,c.stage);assert.equal(c.duplicate,0,c.stage);}
});
