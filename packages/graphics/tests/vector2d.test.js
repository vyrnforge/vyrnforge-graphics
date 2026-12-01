import test from 'node:test';
import assert from 'node:assert/strict';
import { PathBuilder2D, pathContains2D, pathStrokeContains2D, linearGradient2D, radialGradient2D, Scene2D, Node2D, Shape2D, Camera2D, pick2D, CanvasRenderer2D } from '../dist/2d/index.js';

const rectangle=(b,x,y,w,h)=>b.moveTo(x,y).lineTo(x+w,y).lineTo(x+w,y+h).lineTo(x,y+h).close();
test('immutable path, quadratic/cubic sampling, fill rules',()=>{
    const builder=rectangle(rectangle(new PathBuilder2D(),-50,-50,100,100),-20,-20,40,40);
    const hole=builder.build({fillRule:'evenodd'});
    assert.equal(pathContains2D(hole,0,0),false);
    assert.equal(pathContains2D(hole,30,0),true);
    assert.equal(pathContains2D(builder.build(),0,0),true);
    builder.moveTo(100,100).lineTo(120,100);
    assert.equal(hole.commands.length,10);
    assert(Object.isFrozen(hole.commands[0]));
    const curve=new PathBuilder2D().moveTo(0,0).quadraticTo(10,20,20,0).cubicTo(30,-20,40,-20,50,0).build();
    assert.equal(pathStrokeContains2D(curve,10,10,1),true);
    assert.equal(pathStrokeContains2D(curve,35,-15,1),true);
    assert.throws(()=>new PathBuilder2D().lineTo(1,2),/moveTo/);
});
test('nested transformed clips restrict picking and text uses layout bounds',()=>{
    const scene=new Scene2D(),camera=new Camera2D();
    const clip=rectangle(new PathBuilder2D(),-10,-10,20,20).build();
    const group=scene.add(new Node2D('clip')).setPosition(20,0).setClip(clip);
    const nested=group.add(new Node2D('nested')).setPosition(5,0).setClip(clip);
    const shape=nested.add(Shape2D.rectangle('large',100,100));
    assert.equal(pick2D(scene,camera,75,50,100,100).node,shape);
    assert.equal(pick2D(scene,camera,83,50,100,100),null);
    const text=scene.add(Shape2D.text('label','Hello',40,20)).setPosition(-25,0);
    assert.equal(pick2D(scene,camera,25,50,100,100).node,text);
    assert.equal(pick2D(scene,camera,25,65,100,100),null);
});
test('local gradients, native curves, text and clip commands',()=>{
    const stops=[{offset:1,color:'#fff'},{offset:0,color:'#000'}];
    const paint=linearGradient2D(0,0,100,0,stops);
    assert.equal(paint.stops[0].offset,0);
    assert(Object.isFrozen(paint.stops[0]));
    assert.throws(()=>radialGradient2D(0,0,-1,0,0,10,stops),/radial/);
    const calls=[],gradient={addColorStop:(...a)=>calls.push(['stop',...a])};
    const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...a)=>{calls.push([k,...a]);if(k==='createLinearGradient'||k==='createRadialGradient')return gradient;})});
    const scene=new Scene2D();
    const path=new PathBuilder2D().moveTo(0,0).quadraticTo(10,20,20,0).cubicTo(25,-10,35,-10,40,0).close().build();
    scene.add(Shape2D.path('curve',path,{fill:paint})).setClip(path);
    scene.add(Shape2D.text('text','Label',80,20,{fill:radialGradient2D(0,0,0,0,0,30,stops),stroke:'white'}));
    const r=new CanvasRenderer2D({getContext:()=>ctx});r.resize(200,100);
    assert.equal(r.render(scene,new Camera2D()).shapes,2);
    for(const name of ['quadraticCurveTo','bezierCurveTo','clip','createLinearGradient','createRadialGradient','fillText','strokeText'])assert(calls.some(c=>c[0]===name));
});
