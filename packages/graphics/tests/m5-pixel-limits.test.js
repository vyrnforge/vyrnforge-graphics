import test from 'node:test';
import assert from 'node:assert/strict';
import {GraphicsViewport2D,Scene2D,Shape2D,Camera2D} from '@vyrnforge/graphics/2d';
import {GraphicsViewport,Scene3D,Camera3D,Geometry,Mesh,Renderer} from '@vyrnforge/graphics/3d';

// Actual CanvasRenderer2D and 3D base resize arithmetic on mock surfaces.
// No backing store or real GPU allocation is implied.
function harness(width,height,dpr){
    let next=0;const pending=new Map(),ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})});
    const win=new EventTarget();Object.assign(win,{devicePixelRatio:dpr,performance:{now:()=>0},requestAnimationFrame:f=>{pending.set(++next,f);return next;},cancelAnimationFrame:id=>pending.delete(id)});
    const doc=new EventTarget();
    class Surface extends EventTarget{
        constructor(){super();this.ownerDocument=doc;this.style={};this.children=[];this.attributes=new Map();}
        setAttribute(k,v){this.attributes.set(k,String(v));}
        getAttribute(k){return this.attributes.get(k)??null;}
        getContext(){return ctx;}
        appendChild(c){if(c.parent)c.remove();this.children.push(c);c.parent=this;return c;}
        remove(){if(this.parent){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null;}}
        getBoundingClientRect(){return {left:10,top:20,width:host.clientWidth,height:host.clientHeight};}
    }
    Object.assign(doc,{defaultView:win,hidden:false,createElement:()=>new Surface(),createElementNS:()=>new Surface()});
    const host=new Surface();host.clientWidth=width;host.clientHeight=height;
    const step=()=>{const frames=[...pending.values()];pending.clear();for(const f of frames)f(16);};
    return {host,win,pending,step};
}
function setup(kind,s){
    const h=harness(s.w,s.h,s.dpr),errors=[];
    let v,marker;
    const common={maxPixels:s.cap,maxDpr:s.maxDpr,onError:e=>errors.push(String(e)),backend:kind==='webgl'?'webgl':'canvas'};
    if(kind==='2d'){
        const scene=new Scene2D();marker=scene.add(Shape2D.circle('center',5));
        v=new GraphicsViewport2D(h.host,{...common,scene,camera:new Camera2D()});
    }else{
        const scene=new Scene3D('root');marker=scene.add(new Mesh('center',Geometry.box()));
        const factory=canvas=>{const r=new Renderer(canvas);r.render=()=>({drawCalls:1,triangles:12,resources:1});return r;};
        v=new GraphicsViewport(h.host,{...common,scene,camera:new Camera3D({eye:[0,0,5]}),
            capabilities:{canvas2d:true,webgl2:true,software:false,hdrCandidate:false,maxTextureSize:s.texture??4096},
            factories:{canvas:factory,webgl:factory}});
    }
    return {h,v,marker,errors};
}
const named=[
    {id:'wide',w:1000,h:1,cap:16,dpr:1,maxDpr:1.5},
    {id:'tall',w:1,h:1000,cap:16,dpr:1,maxDpr:1.5},
    {id:'one-pixel',w:1000,h:1,cap:1,dpr:3,maxDpr:3},
    {id:'fractional-budget',w:7,h:3,cap:5.9,dpr:2,maxDpr:2},
    {id:'rounding',w:7,h:7,cap:10,dpr:2,maxDpr:2},
    {id:'normal',w:800,h:600,cap:480000,dpr:3,maxDpr:2},
    {id:'normal-floor',w:101,h:79,cap:4000000,dpr:1.25,maxDpr:1.5},
    {id:'dpr-limit',w:101,h:79,cap:4000000,dpr:3,maxDpr:1.25},
    {id:'texture-limit',w:101,h:79,cap:4000000,dpr:3,maxDpr:3,texture:31},
    {id:'fractional-texture-limit',w:101,h:79,cap:4000000,dpr:3,maxDpr:3,texture:2.7},
    {id:'unknown-texture-limit',w:101,h:79,cap:4000000,dpr:2,maxDpr:2,texture:0},
    {id:'maximum-axis',w:2147483647,h:1,cap:16,dpr:3,maxDpr:3,texture:4096},
    {id:'idl-axis',w:2147483647,h:1,cap:1e30,dpr:3,maxDpr:3,texture:1e20},
    {id:'tiny-dpr',w:257,h:173,cap:100.5,dpr:1,maxDpr:1e-12}
];
function nominal(kind,s){
    const limit=kind==='webgl'&&(s.texture??4096)>0?(s.texture??4096):Infinity;
    const dpr=Math.min(s.maxDpr,s.dpr,Math.sqrt(s.cap/(s.w*s.h)),limit/Math.max(s.w,s.h));
    const round=kind==='2d'?Math.floor:Math.round;
    return [Math.max(1,round(s.w*dpr)),Math.max(1,round(s.h*dpr))];
}
function inspect(kind,s){
    const {h,v,marker,errors}=setup(kind,s);
    try{
        h.step();
        const actual=[v.surface.width,v.surface.height],previous=nominal(kind,s),limit=kind==='webgl'&&(s.texture??4096)>0?Math.floor(s.texture??4096):Infinity;
        const fits=([w,h])=>Number.isInteger(w)&&Number.isInteger(h)&&w>=1&&h>=1&&Math.max(w,h)<=Math.min(limit,0xffffffff)&&BigInt(w)*BigInt(h)<=BigInt(Math.floor(s.cap));
        const pick=v.pick(10+s.w/2,20+s.h/2);
        const valid=fits(actual),nominalFits=fits(previous),unchanged=!nominalFits||actual.every((n,i)=>n===previous[i]);
        return {id:s.id,actual,previous,area:actual[0]*actual[1],valid,nominalFits,unchanged,
            noUpscale:actual.every((n,i)=>n<=previous[i]),pick:(kind==='2d'?pick?.node:pick?.mesh)===marker,
            stats:v.stats?.width===actual[0]&&v.stats?.height===actual[1],backend:v.backend,errors:[...errors]};
    }finally{v.dispose();assert.equal(h.host.children.length,0);assert.equal(h.pending.size,0);}
}
for(const kind of ['2d','3d','webgl'])test('C02 hard backing limits '+kind,()=>{
    const cases=named.map(s=>inspect(kind,s));
    let total=0,violations=0,legacyViolations=0,changedValid=0,otherFailures=0,maxRatio=0;
    for(const w of [1,2,3,7,31,257,1000])for(const h of [1,2,3,7,31,257,1000])
        for(const cap of [1,1.9,5.9,16,100.5,1000])for(const dpr of [.75,1,2.5]){
            const s={id:'grid',w,h,cap,dpr,maxDpr:1.75,texture:31},c=inspect(kind,s);
            total++;if(!c.valid)violations++;if(!c.nominalFits)legacyViolations++;if(!c.unchanged)changedValid++;
            if(!c.pick||!c.stats||!c.noUpscale||c.errors.length)otherFailures++;
            maxRatio=Math.max(maxRatio,c.area/Math.floor(cap));
        }
    console.log('GRAPHICS_PIXEL_CAP_V1 '+JSON.stringify({kind,cases,grid:{total,violations,legacyViolations,changedValid,otherFailures,maxRatio}}));
    for(const c of cases){assert(c.valid,c.id);assert(c.unchanged,c.id);assert(c.noUpscale,c.id);assert(c.pick,c.id);assert(c.stats,c.id);assert.deepEqual(c.errors,[],c.id);}
    for(const id of ['wide','tall','one-pixel']){const c=cases.find(c=>c.id===id);assert.equal(c.area,id==='one-pixel'?1:16,id);}
    assert.equal(violations,0);assert.equal(changedValid,0);assert.equal(otherFailures,0);
});
test('C02 zero-size resume and repeated resize maintain hard cap and logical picking',()=>{
    const s={w:0,h:1,cap:16,dpr:2,maxDpr:2},records=[];
    for(const kind of ['2d','3d','webgl']){
        const {h,v,marker,errors}=setup(kind,s);
        h.step();const zero=v.stats===null;
        for(const [w,height,dpr] of [[1000,1,2],[1,1000,3],[31,7,1.25]]){
            h.host.clientWidth=w;h.host.clientHeight=height;h.win.devicePixelRatio=dpr;v.invalidate();h.step();
            const pick=v.pick(10+w/2,20+height/2);
            records.push({kind,zero,w,height,actual:[v.stats?.width,v.stats?.height],pick:(kind==='2d'?pick?.node:pick?.mesh)===marker,errors:[...errors]});
        }
        v.dispose();
    }
    console.log('GRAPHICS_PIXEL_RESIZE_V1 '+JSON.stringify(records));
    for(const c of records){assert(c.zero);assert(c.pick);assert.deepEqual(c.errors,[]);assert(c.actual[0]*c.actual[1]<=16);}
});
test('C02 fractional subpixel WebGL limit cannot allocate one pixel, reports and falls back',()=>{
    const {h,v,errors}=setup('webgl',{w:20,h:10,cap:16,dpr:2,maxDpr:2,texture:.5});
    h.step();h.step();const record={backend:v.backend,errors,actual:[v.stats?.width??null,v.stats?.height??null]};v.dispose();
    console.log('GRAPHICS_PIXEL_IMPOSSIBLE_V1 '+JSON.stringify(record));
    assert.equal(record.backend,'canvas');assert.equal(record.errors.length,1);assert(record.actual[0]*record.actual[1]<=16);
});

test('C02 preserve already-fitting fractional reported texture limit',()=>{
    const s={id:'fractional-fitting',w:20,h:13,cap:100,dpr:1,maxDpr:.12,texture:2.7};
    const c=inspect('webgl',s);
    console.log('GRAPHICS_PIXEL_COMPAT_V1 '+JSON.stringify(c));
    assert.deepEqual(c.previous,[2,2]);assert.deepEqual(c.actual,c.previous);
    assert(c.valid&&c.nominalFits&&c.unchanged&&c.pick&&c.stats);assert.deepEqual(c.errors,[]);
});
