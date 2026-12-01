import test from 'node:test';
import assert from 'node:assert/strict';
import { createGraphicsView } from '../dist/react/view.js';

test('React adapter contract: mount, callback replacement, native mode change, unmount and remount',()=>{
    let cursor=0,created=0,disposed=0,picked=0,updated=0;
    const refs=[],effects=[],queue=[],listeners=new Map();
    const host={addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
    const hooks={
        useRef(value){const i=cursor++;return refs[i]??(refs[i]={current:value});},
        useEffect(fn,deps){const i=cursor++,prior=effects[i];
            if(!prior||deps.some((d,j)=>!Object.is(d,prior.deps[j]))){
                queue.push(()=>{prior?.cleanup?.();effects[i]={deps,cleanup:fn()};});
            }},
        createElement(_tag,props){props.ref.current=host;return props;}
    };
    class Viewport {
        constructor(container,options){this.container=container;this.options=options;this.canvas={};this.mode=options.mode;this.backend=options.backend;created++;}
        setMode(mode){this.mode=mode;}setBackend(backend){this.backend=backend;}
        pick(){return {id:'shape'};}dispose(){disposed++;}
    }
    const View=createGraphicsView(Viewport,'auto',hooks);
    function render(props){cursor=0;View(props);while(queue.length)queue.shift()();}
    const scene={},camera={};let v;
    const props={scene,camera,onReady:value=>v=value,onPick:()=>picked++};
    render(props);
    assert.equal(created,1);assert.equal(listeners.size,1);
    listeners.get('click')({target:v.canvas,clientX:0,clientY:0});assert.equal(picked,1);
    render({...props,mode:'continuous',onPick:()=>picked+=10,update:()=>updated++});
    assert.equal(created,1);assert.equal(v.mode,'continuous');
    listeners.get('click')({target:v.canvas,clientX:0,clientY:0});assert.equal(picked,11);
    v.options.update(.016,v);assert.equal(updated,1);
    render({...props,scene:{}});
    assert.equal(created,2);assert.equal(disposed,1);
    for(const e of effects)e?.cleanup?.();
    assert.equal(disposed,2);assert.equal(listeners.size,0);
    refs.length=effects.length=0;
    render(props);assert.equal(created,3);
    for(const e of effects)e?.cleanup?.();
    assert.equal(disposed,3);assert.equal(listeners.size,0);
});
