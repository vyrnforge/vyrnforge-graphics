import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {classifyGpu,validateWebglProbe} from './browser-webgl-probe.mjs';
import {parsePrivateArgs} from './m6-private-candidate.mjs';

test('GPU diagnostic classification never promotes a renderer string to physical proof',()=>{
    const observation={webgl2:true,debug:{vendor:'example',renderer:'example graphics'}};
    assert.equal(classifyGpu(observation),'hardware-candidate');
    assert.equal(classifyGpu(observation,true),'software-requested');
    for(const renderer of ['ANGLE SwiftShader','llvmpipe','Microsoft Basic Render Driver','VMware SVGA','lavapipe'])assert.equal(classifyGpu({...observation,debug:{vendor:'example',renderer}}),'software-or-virtual');
    assert.equal(classifyGpu({...observation,debug:null}),'unknown');
    assert.equal(classifyGpu({...observation,debug:{vendor:'example',renderer:'WebGL'}}),'unknown');
    assert.equal(classifyGpu({...observation,webgl2:false}),'unavailable');
});
test('bounded GPU fixture rejects missing draws, pixels, resource cleanup or WebGL errors',()=>{
    const observation={failure:null,webgl2:true,limits:{maxTextureSize:4096,maxRenderbufferSize:4096},
        result:{first:{lodMeshes:1,triangles:192,shadowCalls:1},next:{shadowCalls:0,postCalls:1},error:0,pixel:[50,0,0,255]},
        cleanup:{disposed:true,geometry:0,textures:0,error:0}};
    assert(validateWebglProbe(observation));
    for(const mutate of [o=>o.webgl2=false,o=>o.failure='unavailable',o=>o.result.first.shadowCalls=0,o=>o.result.pixel=[0,0,0,255],o=>o.result.error=1282,o=>o.cleanup.geometry=1,o=>o.cleanup.disposed=false]){
        const copy=structuredClone(observation);mutate(copy);assert.throws(()=>validateWebglProbe(copy));
    }
});
test('private GPU mode rejects hosted, retention and mixed software execution',()=>{
    const plan='--private-plan='+path.resolve('private-plan.json'),args=['--private-mode=verify',plan,'--private-gpu-probe'];
    assert.equal(parsePrivateArgs(args,{},'linux').gpuProbe,true);
    for(const bad of [[plan,'--private-gpu-probe'],['--private-mode=retain',plan,'--private-gpu-probe'],[...args,'--browser'],[...args,'--private-gpu-probe']])assert.throws(()=>parsePrivateArgs(bad,{},'linux'));
    assert.throws(()=>parsePrivateArgs(args,{CI:'true'},'linux'));
    assert.throws(()=>parsePrivateArgs(args,{},'win32'));
});
