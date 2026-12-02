import assert from 'node:assert/strict';
import test from 'node:test';

// This file has no static SDK import: verify fresh evaluation in an otherwise isolated Node test process.
test('native public evaluation does not read DOM globals; explicit registration is idempotent',async()=>{
    const keys=['document','window','customElements','HTMLElement','requestAnimationFrame','ResizeObserver'];
    const previous=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
    let reads=0,elementModule;
    try{
        for(const key of keys)Object.defineProperty(globalThis,key,{configurable:true,get(){reads++;throw new Error('Implicit DOM read: '+key);}});
        for(const key of ['','/core','/rendering','/spatial','/advanced','/viewport','/2d','/3d','/web-component','/react']){
            const mod=await import('@vyrnforge/graphics'+key);
            if(key==='/web-component')elementModule=mod;
        }
        assert.equal(reads,0);
    }finally{
        for(const [key,descriptor] of previous){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
    }
    const registry=new Map();let registrations=0;
    registry.define=(name,value)=>{registrations++;registry.set(name,value);};
    class Base{}
    const first=elementModule.defineGraphicsElement('vf-characterization',registry,Base);
    assert.equal(elementModule.defineGraphicsElement('vf-characterization',registry,Base),first);
    assert.equal(registrations,1);
    assert.equal(registry.get('vf-characterization'),first);
    assert.throws(()=>elementModule.defineGraphicsElement('vf-characterization',null,Base),/browser/);
    console.log('GRAPHICS_API_BEHAVIOR_V1 '+JSON.stringify({scenario:'native-import-explicit-registration',entrypoints:10,implicitDomReads:reads,registrations}));
});
test('2D logical coordinate, paint order and explicit snapshot refresh contracts',async()=>{
    const {Scene2D,Shape2D,Camera2D,SceneIndex2D,pick2D}=await import('@vyrnforge/graphics/2d');
    const scene=new Scene2D(),camera=new Camera2D({x:10,y:20,zoom:2});
    const a=scene.add(Shape2D.circle('back',5)).setPosition(10,20);
    const b=scene.add(Shape2D.circle('front',5)).setPosition(10,20).setOrder(1);
    const index=new SceneIndex2D(scene),hit=pick2D(scene,camera,100,50,200,100);
    assert.equal(hit.node,b);assert.deepEqual(hit.world,[10,20]);assert.deepEqual(hit.local,[0,0]);
    assert.equal(index.pick(camera,100,50,200,100).node,b);
    b.setPosition(30,20);index.refresh();
    assert.equal(pick2D(scene,camera,100,50,200,100).node,a);
    assert.equal(index.pick(camera,100,50,200,100).node,a);
    assert.equal(index.pick(camera,140,50,200,100).node,b);
    assert.deepEqual(index.pick(camera,140,50,200,100).local,[0,0]);
    b.pickable=false;index.refresh();assert.equal(index.pick(camera,140,50,200,100),null);
    console.log('GRAPHICS_API_BEHAVIOR_V1 '+JSON.stringify({scenario:'2d-logical-order-refresh',initialHit:'front',oldCenterAfterRefresh:'back',newCenterAfterRefresh:'front',unpickable:null}));
});
test('3D compatibility aliases, normalized ray, explicit near/far and geometry identity replacement',async()=>{
    const {Scene3D,SceneNode,GraphicsViewport3D,GraphicsViewport,Geometry,Mesh,Camera3D,Picker,SpatialPicker}=await import('@vyrnforge/graphics/3d');
    assert.equal(Scene3D,SceneNode);assert.equal(GraphicsViewport3D,GraphicsViewport);
    const root=new Scene3D('root'),mesh=root.add(new Mesh('box',Geometry.box())),camera=new Camera3D({eye:[0,0,5],target:[0,0,0]});
    const ray=camera.ray(100,50,200,100);
    assert(Math.abs(Math.hypot(...ray.direction)-1)<1e-12);
    const hit=SpatialPicker.raycast(root,ray);
    assert.equal(hit.mesh,mesh);assert(Math.abs(hit.distance-4.5)<1e-8);
    for(const picker of [Picker,SpatialPicker]){
        assert.equal(picker.raycast(root,ray,0,4),null);
        assert.equal(picker.raycast(root,ray,0,4.6).mesh,mesh);
    }
    const first=mesh.geometry;
    mesh.geometry=new Geometry([9,9,0,11,9,0,10,11,0],[0,1,2]);
    assert.equal(Picker.raycast(root,ray),null);assert.equal(SpatialPicker.raycast(root,ray),null);
    mesh.geometry=first;assert.equal(SpatialPicker.raycast(root,ray).mesh,mesh);
    mesh.pickable=false;assert.equal(Picker.raycast(root,ray),null);assert.equal(SpatialPicker.raycast(root,ray),null);
    console.log('GRAPHICS_API_BEHAVIOR_V1 '+JSON.stringify({scenario:'3d-alias-ray-identity',centerDistance:hit.distance,far4:null,far4_6:'box',replacementHit:null,restoredHit:'box',unpickable:null}));
});
