import assert from 'node:assert/strict';
import test from 'node:test';
import { GraphicsViewport, SceneNode, Camera3D, Mesh, Geometry } from '../dist/index.js';
import { createUseGraphicsViewport } from '../dist/react.js';
import { defineGraphicsElement } from '../dist/web-component.js';

function harness() {
    let id=0, time=0, created=0, disposed=0, drawn=0, resized=0;
    const frames=new Map();
    const win=new EventTarget();
    Object.assign(win,{devicePixelRatio:3,performance:{now:()=>time},requestAnimationFrame:cb=>{frames.set(++id,cb);return id;},cancelAnimationFrame:id=>frames.delete(id)});
    class Element extends EventTarget {
        constructor(){super();this.ownerDocument=doc;this.style={};this.children=[];this.clientWidth=800;this.clientHeight=600;this.isConnected=false;}
        setAttribute(){}
        appendChild(n){this.children.push(n);n.parent=this;}
        remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
        getBoundingClientRect(){return {left:10,top:20,width:800,height:600};}
    }
    const doc=new EventTarget();Object.assign(doc,{defaultView:win,hidden:false,createElement:()=>new Element()});
    let observer;
    win.ResizeObserver=class{constructor(cb){this.cb=cb;observer=this;}observe(){}disconnect(){this.disconnected=true;}};
    const host=new Element(), scene=new SceneNode('root'), camera=new Camera3D({eye:[0,0,5]});scene.add(new Mesh('box',Geometry.box()));
    const capabilities={canvas2d:true,webgl2:true,software:false,hdrCandidate:false,maxTextureSize:4096};
    const factory=canvas=>{created++;return {canvas,resize(w,h,dpr){resized++;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);},render(){drawn++;return {drawCalls:1,triangles:12,resources:1};},dispose(){disposed++;}}};
    const options={scene,camera,capabilities,factories:{canvas:factory,webgl:factory},maxDpr:2,maxPixels:480000};
    const step=()=>{time+=16;const list=[...frames.values()];frames.clear();for(const f of list)f(time);};
    return {host,doc,win,scene,camera,options,step,Element,frames,counts:()=>({created,disposed,drawn,resized}),observer:()=>observer};
}
test('demand, continuous, visibility, pixel budget and disposal',()=>{
    const h=harness(),v=new GraphicsViewport(h.host,h.options);let updates=0, signals=0;
    v.update=()=>updates++;const off=v.subscribe(()=>signals++);
    assert.equal(v.backend,'webgl');assert.equal(h.frames.size,1);v.invalidate();assert.equal(h.frames.size,1);
    h.step();assert.equal(h.frames.size,0);assert.equal(v.canvas.width,800);assert.equal(v.canvas.height,600);assert.equal(signals,1);
    assert.equal(v.pick(410,320)?.mesh.id,'box');assert.equal(v.pick(0,0),null);
    v.setMode('continuous');h.step();h.step();assert.equal(updates,2);assert.equal(h.counts().resized,1);
    h.doc.hidden=true;h.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(h.frames.size,0);
    h.doc.hidden=false;h.doc.dispatchEvent(new Event('visibilitychange'));h.step();assert.equal(h.frames.size,1);
    v.setPaused(true);h.step();assert.equal(h.frames.size,0);off();const n=signals;v.invalidate();h.step();assert.equal(signals,n);
    v.dispose();v.dispose();assert.equal(h.host.children.length,0);assert.equal(h.counts().disposed,1);assert.equal(h.frames.size,0);assert.equal(h.observer().disconnected,true);assert.throws(()=>v.invalidate(),/disposed/);
});
test('failed initialization and context loss use a different canvas',()=>{
    const h=harness();let errors=0;const v=new GraphicsViewport(h.host,{...h.options,onError:()=>errors++});const old=v.canvas;
    const event=new Event('webglcontextlost',{cancelable:true});old.dispatchEvent(event);assert(event.defaultPrevented);assert.equal(v.backend,'canvas');assert.notEqual(v.canvas,old);assert.equal(h.host.children.length,1);assert.equal(h.counts().disposed,1);assert.equal(errors,1);v.dispose();
    const v2=new GraphicsViewport(h.host,{...h.options,factories:{...h.options.factories,webgl(){throw new Error('init failed');}},onError:()=>errors++});assert.equal(v2.backend,'canvas');assert.equal(errors,2);v2.dispose();
});
test('render error falls back, software detection avoids GPU',()=>{
    const h=harness();let errors=0;const v=new GraphicsViewport(h.host,{...h.options,factories:{...h.options.factories,webgl(c){const r=h.options.factories.webgl(c);r.render=()=>{throw new Error('GPU failed');};return r;}},onError:()=>errors++});h.step();assert.equal(v.backend,'canvas');h.step();assert.equal(h.counts().drawn,1);assert.equal(errors,1);v.dispose();
    const v2=new GraphicsViewport(h.host,{...h.options,capabilities:{...h.options.capabilities,software:true}});assert.equal(v2.backend,'canvas');v2.dispose();
});
test('custom element connects, disconnects and reuses scene',()=>{
    const h=harness(),registry=new Map();registry.define=registry.set.bind(registry);const C=defineGraphicsElement('vf-graphics',registry,h.Element);const el=new C();el.configuration=h.options;assert.equal(el.viewport,null);el.isConnected=true;el.connectedCallback();const first=el.viewport;assert.equal(el.children.length,1);el.disconnectedCallback();assert.equal(first.disposed,true);assert.equal(el.children.length,0);el.connectedCallback();assert.equal(el.viewport.scene,h.scene);el.disconnectedCallback();assert.equal(h.frames.size,0);
});
test('React hook adapter cleanup contract using injected hook harness',()=>{
    const h=harness();let cursor=0;const refs=[],effects=[];const useViewport=createUseGraphicsViewport({useRef(value){const i=cursor++;return refs[i]??(refs[i]={current:value});},useEffect(effect){effects.push(effect);}});const r=useViewport(h.options);r.hostRef.current=h.host;const cleanup=effects[0]();assert.equal(h.host.children.length,1);assert.equal(r.viewportRef.current.scene,h.scene);cleanup();assert.equal(h.host.children.length,0);assert.equal(r.viewportRef.current,null);
});
