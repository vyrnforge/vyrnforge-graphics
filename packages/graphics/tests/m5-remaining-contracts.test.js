import test from 'node:test';
import assert from 'node:assert/strict';
import {Geometry,Mesh,Scene3D,Camera3D,Picker,SpatialPicker,BVH,geometryBounds,CanvasRenderer,GeometryLOD,GraphicsViewport} from '@vyrnforge/graphics/3d';
import {defineGraphicsElement} from '@vyrnforge/graphics/web-component';
import {createGraphicsView} from '../dist/react/view.js';

const receipt=(name,data)=>console.log('GRAPHICS_M5_CONTRACT_V1 '+JSON.stringify({name,...data}));
const attempt=fn=>{try{return {value:fn(),threw:false};}catch(error){return {error,threw:true};}};
const triangle=(z=0)=>new Geometry([-1,-1,z,1,-1,z,0,1,z],[0,1,2]);
const hitName=hit=>hit?.mesh?.id??null;
test('C01 warmed geometry identity caches and explicit replacement contract',()=>{
    const root=new Scene3D('root'),source=[9,-1,0,11,-1,0,10,1,0],g=new Geometry(source,[0,1,2]);
    const mesh=root.add(new Mesh('triangle',g)),ray={origin:[0,0,5],direction:[0,0,-1]};
    source[0]=-123;assert.equal(g.positions[0],9); // constructor owns a copy
    const bounds=geometryBounds(g),bvh=new BVH(g);
    assert.equal(SpatialPicker.raycast(root,ray),null);
    // Warm the identity-keyed picker tree using a ray that hits original geometry.
    assert.equal(hitName(SpatialPicker.raycast(root,{origin:[10,0,5],direction:[0,0,-1]})),'triangle');
    g.positions.set([-1,-1,0,1,-1,0,0,1,1]);
    const fresh=new Geometry(g.positions,g.indices,g.colors),oldNormal=[...g.normals.slice(0,3)],newNormal=[...fresh.normals.slice(0,3)];
    const mutated={linear:hitName(Picker.raycast(root,ray)),spatial:hitName(SpatialPicker.raycast(root,ray)),bvh:bvh.intersect(ray)?.triangle??null,
        cachedMin:geometryBounds(g).min,correctMin:geometryBounds(fresh).min,oldNormal,newNormal};
    assert.equal(mutated.linear,'triangle');assert.equal(mutated.spatial,null);assert.equal(mutated.bvh,null);
    assert.equal(geometryBounds(g),bounds);assert.deepEqual(mutated.cachedMin,[9,-1,0]);assert.deepEqual(mutated.correctMin,[-1,-1,0]);assert.notDeepEqual(oldNormal,newNormal);
    mesh.geometry=fresh;
    const replacement={linear:hitName(Picker.raycast(root,ray)),spatial:hitName(SpatialPicker.raycast(root,ray)),distance:SpatialPicker.raycast(root,ray)?.distance};
    assert.equal(replacement.linear,'triangle');assert.equal(replacement.spatial,'triangle');assert.equal(replacement.distance,Picker.raycast(root,ray).distance);
    const low=triangle(2);mesh.lod=new GeometryLOD([{minPixels:100,geometry:fresh},{minPixels:0,geometry:low}]);
    assert.equal(mesh.lod.select(0),low);assert.equal(SpatialPicker.raycast(root,ray).distance,replacement.distance);
    receipt('geometry-identity',{mutated,replacement,lodCanonical:true});
});
test('C03 explicit ray intervals, clipping and singular transform are distinct contracts',()=>{
    const root=new Scene3D('root'),camera=new Camera3D({eye:[0,0,5],near:2,far:4});
    for(const [id,z] of [['near',4],['inside',2],['far',0]])root.add(new Mesh(id,triangle(z)));
    const ray=camera.ray(50,50,100,100),ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})});
    const renderer=new CanvasRenderer({getContext:()=>ctx});renderer.resize(100,100);
    const stats=renderer.render(root,camera),unbounded=[Picker,SpatialPicker].map(p=>hitName(p.raycast(root,ray))),limited=[Picker,SpatialPicker].map(p=>hitName(p.raycast(root,ray,2,4)));
    const singular=new Scene3D('singular');singular.add(new Mesh('plane',triangle())).setScale(1,1,0);
    const singularHits=[Picker,SpatialPicker].map(p=>hitName(p.raycast(singular,ray)));
    const offAxis=camera.ray(95,50,100,100),depthFactor=offAxis.direction.reduce((sum,n,i)=>sum+n*camera.basis().forward[i],0);
    const singularCamera=attempt(()=>new Camera3D({eye:[0,0,0],target:[0,0,0]}).ray(1,1,2,2));
    const invalidProjection=new Camera3D({near:2,far:2}).matrix(1);
    const crossing=new Scene3D('crossing');crossing.add(new Mesh('crossing',new Geometry([-1,-1,4,1,-1,2,0,1,2],[0,1,2])));
    const crossingStats=renderer.render(crossing,camera);renderer.dispose();
    receipt('clip-ray-contract',{unbounded,limited,canvasTriangles:stats.triangles,singularHits,depthFactor,farPlaneRayParameter:camera.far/depthFactor,
        singularCamera:singularCamera.threw,equalNearFarNonfinite:[...invalidProjection].some(n=>!Number.isFinite(n)),crossingTriangles:crossingStats.triangles});
    assert.deepEqual(unbounded,['near','near']);assert.deepEqual(limited,['inside','inside']);assert.equal(stats.triangles,1);
    assert.deepEqual(singularHits,['plane',null]);assert(depthFactor<1&&depthFactor>0);assert(camera.far/depthFactor>camera.far);
    assert(singularCamera.threw);assert([...invalidProjection].some(n=>!Number.isFinite(n)));assert.equal(crossingStats.triangles,0);
});
function reactHarness(){
    let cursor=0,created=0,disposed=0,failAdd=false,failRemove=false,failDispose=false;
    const refs=[],effects=[],queue=[],listeners=new Map(),error=new Error('injected adapter failure'),cleanupError=new Error('injected cleanup failure');
    const host={addEventListener(name,fn){listeners.set(name,fn);if(failAdd)throw error;},removeEventListener(name,fn){if(listeners.get(name)===fn)listeners.delete(name);if(failRemove)throw cleanupError;}};
    const hooks={useRef(value){const i=cursor++;return refs[i]??(refs[i]={current:value});},
        useEffect(fn,deps){const i=cursor++,prior=effects[i];if(!prior||deps.some((d,j)=>!Object.is(d,prior.deps[j])))queue.push(()=>{prior?.cleanup?.();effects[i]={deps,cleanup:fn()};});},
        createElement(_tag,props){props.ref.current=host;return props;}};
    class V{constructor(_host,options){this.options=options;this.canvas={};created++;}setBackend(){}setMode(){}pick(){return null;}dispose(){disposed++;if(failDispose)throw cleanupError;}}
    const View=createGraphicsView(V,'auto',hooks),scene={},camera={};
    return {error,cleanupError,render(props={}){cursor=0;View({scene,camera,...props});while(queue.length)queue.shift()();},unmount(){for(const e of effects)e?.cleanup?.();},
        fault({add=false,remove=false,dispose=false}){failAdd=add;failRemove=remove;failDispose=dispose;},
        snap(){return {created,disposed,listeners:listeners.size,instanceCleared:refs[1]?.current===null,appliedCleared:refs[2]?.current===null};}};
}
test('A01 React onReady failure, limits recreation and current callbacks',()=>{
    const h=reactHarness(),ready=[];
    const failure=attempt(()=>h.render({onReady:()=>{throw h.error;}}));
    assert.equal(failure.error,h.error);assert.deepEqual(h.snap(),{created:1,disposed:1,listeners:0,instanceCleared:true,appliedCleared:true});
    const k=reactHarness();k.render({maxPixels:16,onReady:v=>ready.push(v)});k.render({maxPixels:32,onReady:v=>ready.push(v)});k.unmount();
    receipt('react-ready-limits',{failed:h.snap(),limits:k.snap(),ready:ready.length});
    assert.equal(ready.length,2);assert.equal(ready[0].options.maxPixels,16);assert.equal(ready[1].options.maxPixels,32);
    assert.deepEqual(k.snap(),{created:2,disposed:2,listeners:0,instanceCleared:true,appliedCleared:true});
});
for(const mode of ['attach','ready-cleanup','unmount-cleanup'])test('A01 React cleanup retains first failure and exhausts owned actions: '+mode,()=>{
    const h=reactHarness();let outcome;
    if(mode==='attach'){h.fault({add:true,remove:true,dispose:true});outcome=attempt(()=>h.render());}
    else if(mode==='ready-cleanup'){h.fault({remove:true,dispose:true});outcome=attempt(()=>h.render({onReady:()=>{throw h.error;}}));}
    else{h.render();h.fault({remove:true,dispose:true});outcome=attempt(()=>h.unmount());}
    const result={mode,original:outcome.error===(mode==='unmount-cleanup'?h.cleanupError:h.error),...h.snap()};
    receipt('react-fault',result);
    assert(result.original);assert.deepEqual(h.snap(),{created:1,disposed:1,listeners:0,instanceCleared:true,appliedCleared:true});
});
function elementHarness(){
    let id=0,created=0,disposed=0;const frames=new Map(),win=new EventTarget(),doc=new EventTarget();
    Object.assign(win,{devicePixelRatio:1,performance:{now:()=>0},requestAnimationFrame:f=>{frames.set(++id,f);return id;},cancelAnimationFrame:i=>frames.delete(i)});
    class Element extends EventTarget{
        constructor(){super();this.ownerDocument=doc;this.children=[];this.style={};this.clientWidth=64;this.clientHeight=32;this.isConnected=false;}
        setAttribute(){} appendChild(n){this.children.push(n);n.parent=this;}remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
    }
    Object.assign(doc,{defaultView:win,hidden:false,createElement:()=>new Element()});
    const registry=new Map();registry.define=(name,cls)=>registry.set(name,cls);
    const C=defineGraphicsElement('vf-test',registry,Element),el=new C();
    const scene=new Scene3D('root'),camera=new Camera3D(),factory=canvas=>{created++;return {canvas,resize(){},render(){return {drawCalls:1};},dispose(){disposed++;}};};
    const options={scene,camera,backend:'canvas',capabilities:{canvas2d:true,webgl2:true,software:false,maxTextureSize:4096},factories:{canvas:factory,webgl:factory}};
    return {el,options,snap(){return {created,disposed,surfaces:el.children.length,frames:frames.size,hasViewport:!!el.viewport};}};
}
test('A01 connected configuration replacement and invalid configuration cleanup',()=>{
    const h=elementHarness(),{el,options}=h;el.isConnected=true;el.configuration=options;const first=el.viewport;
    el.configuration={...options,scene:new Scene3D('replacement')};assert(first.disposed);assert.equal(el.viewport.scene.id,'replacement');
    assert.throws(()=>{el.configuration={...options,maxPixels:0};},RangeError);
    const invalid=h.snap();assert.equal(invalid.surfaces,0);assert.equal(invalid.frames,0);assert(!invalid.hasViewport);
    el.configuration=options;el.isConnected=false;el.disconnectedCallback();const terminal=h.snap();receipt('element-config',{invalid,terminal});
    assert.deepEqual(terminal,{created:3,disposed:3,surfaces:0,frames:0,hasViewport:false});
});
for(const mode of ['replace','disconnect'])test('A01 element reentrant '+mode+' during viewport construction',()=>{
    const h=elementHarness(),{el,options}=h;el.isConnected=true;
    const replacement={...options,scene:new Scene3D('replacement')};
    el.configuration={...options,backend:'webgl',factories:{...options.factories,webgl(){throw Error('preferred failed');}},onError(){
        if(mode==='replace')el.configuration=replacement;
        else{el.isConnected=false;el.disconnectedCallback();}
    }};
    const active={...h.snap(),scene:el.viewport?.scene.id??null};
    el.isConnected=false;el.disconnectedCallback();const terminal=h.snap();
    receipt('element-reentrant',{mode,active,terminal});
    if(mode==='replace'){assert.equal(active.scene,'replacement');assert.equal(active.surfaces,1);assert.equal(active.frames,1);}
    else{assert.equal(active.hasViewport,false);assert.equal(active.surfaces,0);assert.equal(active.frames,0);}
    assert.equal(terminal.created,terminal.disposed);assert.equal(terminal.surfaces,0);assert.equal(terminal.frames,0);assert(!terminal.hasViewport);
});

test('A01 repeated reentrant element replacement is bounded and leaves no owned viewport',()=>{
    const h=elementHarness(),{el,options}=h;el.isConnected=true;let reports=0;
    const config={...options,backend:'webgl',factories:{...options.factories,webgl(){throw Error('preferred failed');}},onError(){reports++;el.configuration=config;}};
    const result=attempt(()=>{el.configuration=config;});
    const terminal=h.snap();receipt('element-bounded',{reports,threw:result.threw,terminal});
    assert.match(result.error?.message??'',/changed repeatedly/);assert.equal(reports,2);
    assert.deepEqual(terminal,{created:2,disposed:2,surfaces:0,frames:0,hasViewport:false});
    el.configuration=options;assert(el.viewport);el.isConnected=false;el.disconnectedCallback();assert.equal(h.snap().created,h.snap().disposed);
});
