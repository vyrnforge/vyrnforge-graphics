import test from 'node:test';
import assert from 'node:assert/strict';
import { Affine2D, Scene2D, Node2D, Shape2D, Camera2D, pick2D, CanvasRenderer2D, GraphicsViewport2D } from '../dist/2d/index.js';

test('hierarchical transforms and topmost picking',()=>{
    const scene=new Scene2D(),g=scene.add(new Node2D('g')).setPosition(20,10).setRotation(Math.PI/2).setScale(2);
    const rect=g.add(Shape2D.rectangle('rect',20,10)).setPosition(5,0),camera=new Camera2D({zoom:2});
    const [x,y]=Affine2D.point(camera.matrix(200,200),20,20);
    assert.equal(pick2D(scene,camera,x,y,200,200).node,rect);
    const top=scene.add(Shape2D.circle('top',5)).setPosition(20,20);
    assert.equal(pick2D(scene,camera,x,y,200,200).node,top);
    top.visible=false;
    assert.equal(pick2D(scene,camera,x,y,200,200).node,rect);
    g.opacity=0;assert.equal(pick2D(scene,camera,x,y,200,200),null);
    assert.throws(()=>rect.add(scene),/cycle/);
    assert.equal(Affine2D.inverse([0,0,0,0,0,0]),null);
});
test('polygon, line and outline hit testing',()=>{
    const scene=new Scene2D(),camera=new Camera2D();
    const polygon=scene.add(Shape2D.polygon('polygon',[[0,0],[20,0],[10,20]]));
    assert.equal(pick2D(scene,camera,60,55,100,100).node,polygon);
    const line=scene.add(Shape2D.polyline('line',[[-20,0],[20,0]],{lineWidth:4}));
    assert.equal(pick2D(scene,camera,50,51,100,100).node,line);
    const outline=scene.add(Shape2D.rectangle('outline',10,10,{fill:null,stroke:'white',lineWidth:2})).setPosition(-20,-20);
    assert.equal(pick2D(scene,camera,30,30,100,100),null);
    assert.equal(pick2D(scene,camera,35,30,100,100).node,outline);
});
test('Canvas drawing and disposal',()=>{
    const calls=[],ctx=new Proxy({}, {get:(o,k)=>o[k]??((...a)=>calls.push([k,...a]))});
    const canvas={getContext:()=>ctx},r=new CanvasRenderer2D(canvas),scene=new Scene2D();
    const node=scene.add(Shape2D.circle('circle',5));r.resize(100,80,2);
    assert.equal(canvas.width,200);assert.equal(r.render(scene,new Camera2D(),node).shapes,1);
    assert(calls.some(c=>c[0]==='arc'));assert(calls.some(c=>c[0]==='stroke'));
    r.dispose();assert.throws(()=>r.render(scene,new Camera2D()),/disposed/);
});
test('viewport demand, pixel budget, continuous mode and cleanup',()=>{
    const callbacks=new Map();let next=0;
    class Target {
        addEventListener(){} removeEventListener(){}
    }
    const win=new Target();
    Object.assign(win,{devicePixelRatio:2,performance:{now:()=>0},requestAnimationFrame:cb=>{callbacks.set(++next,cb);return next;},cancelAnimationFrame:id=>callbacks.delete(id)});
    const doc=new Target(),ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})});
    class Element extends Target{
        constructor(){super();this.ownerDocument=doc;this.style={};this.children=[];this.clientWidth=100;this.clientHeight=80;}
        setAttribute(){} getContext(){return ctx;}
        appendChild(node){this.children.push(node);node.parent=this;}
        remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
        getBoundingClientRect(){return {left:0,top:0,width:100,height:80};}
    }
    Object.assign(doc,{defaultView:win,hidden:false,createElement:()=>new Element()});
    const host=new Element(),scene=new Scene2D(),shape=scene.add(Shape2D.circle('center',10));
    const v=new GraphicsViewport2D(host,{scene,camera:new Camera2D(),maxPixels:8000});
    assert.equal(callbacks.size,1);v.invalidate();assert.equal(callbacks.size,1);
    const tick=()=>{const pending=[...callbacks.values()];callbacks.clear();for(const fn of pending)fn(16);};
    tick();assert.equal(callbacks.size,0);assert.equal(v.canvas.width,100);
    assert.equal(v.pick(50,40).node,shape);
    v.setMode('continuous');tick();assert.equal(callbacks.size,1);
    v.setPaused(true);tick();assert.equal(callbacks.size,0);
    v.dispose();v.dispose();assert.equal(host.children.length,0);
    assert.throws(()=>v.invalidate(),/disposed/);
});
