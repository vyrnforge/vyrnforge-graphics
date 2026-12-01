import test from 'node:test';
import assert from 'node:assert/strict';
import {GeometryLOD,projectedDiameter,InstanceStaging,TextureBudget,textureBytes3D,Geometry,Mesh,SceneNode,Camera3D,worldBounds,Mat4,batches} from '../dist/3d/index.js';
test('LOD thresholds, conservative projection, and geometry-specific batching',()=>{
    const hi=Geometry.sphere(32,48),lo=Geometry.sphere(8,12),lod=new GeometryLOD([{minPixels:100,geometry:hi},{minPixels:0,geometry:lo}]);
    assert.equal(lod.select(99),lo);assert.equal(lod.select(100),hi);
    assert.throws(()=>new GeometryLOD([{minPixels:1,geometry:hi}]),/fallback/);
    const camera=new Camera3D({eye:[0,0,5]}),mesh=new Mesh('sphere',hi),root=new SceneNode('root');
    root.add(mesh);root.updateWorld();
    assert(projectedDiameter(worldBounds(hi,mesh.worldMatrix),camera,600)>100);
    mesh.setPosition(0,0,-100);root.updateWorld();
    assert(projectedDiameter(worldBounds(hi,mesh.worldMatrix),camera,600)<100);
    assert.equal(batches([mesh],null,()=>lo)[0].geometry,lo);
    assert.equal(mesh.geometry,hi);
});
test('affine world bounds agree with transformed corners',()=>{
    const geo=Geometry.box(),mesh=new Mesh('box',geo).setPosition(4,-3,7).setScale(-2,.75,3).setRotation(.4,.7,-1);
    mesh.updateWorld();
    const b=worldBounds(geo,mesh.worldMatrix);
    for(let axis=0;axis<3;axis++){
        const corners=Array.from({length:8},(_,i)=>Mat4.point(mesh.worldMatrix,i&1?.5:-.5,i&2?.5:-.5,i&4?.5:-.5)[axis]);
        assert(Math.abs(b.min[axis]-Math.min(...corners))<1e-10);
        assert(Math.abs(b.max[axis]-Math.max(...corners))<1e-10);
    }
});
test('instance staging reuses allocation and splits batches',()=>{
    const staging=new InstanceStaging(4),nodes=Array.from({length:9},(_,i)=>({worldMatrix:new Float64Array(16).fill(i)}));
    const first=staging.pack(nodes);assert.equal(first.length,64);assert.equal(first[48],3);
    const buffer=first.buffer;assert.equal(staging.pack(nodes,4).buffer,buffer);assert.equal(staging.pack(nodes,8).length,16);assert.equal(staging.data[0],8);
});
test('texture budget accounts mipmaps and protects active textures',()=>{
    const a={width:4,height:4},b={width:4,height:4},c={width:4,height:4},deleted=[];
    assert.equal(textureBytes3D(a),84);
    const cache=new TextureBudget(k=>k,k=>deleted.push(k),168);
    cache.get(a);cache.get(b);cache.get(c);cache.get(a);
    cache.sweep(new Set([c]));assert.equal(cache.bytes,168);assert.equal(deleted[0],b);
    cache.budget=0;cache.sweep(new Set([a,c]));assert.equal(cache.size,2);
    cache.dispose();assert.equal(cache.bytes,0);assert.equal(deleted.length,3);
});
