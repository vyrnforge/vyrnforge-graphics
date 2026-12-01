import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene2D,Node2D,Layer2D,Shape2D,Sprite2D,TileMap2D,Camera2D,collect2D,pick2D,tiles2D,PathBuilder2D,linearGradient2D,SVGRenderer2D,CanvasRenderer2D,GraphicsViewport2D } from '../dist/2d/index.js';

function makeDOM(){
    class Element {
        constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.attrs={};this.style={};this.clientWidth=200;this.clientHeight=100;}
        setAttribute(k,v){this.attrs[k]=String(v);}
        appendChild(n){this.insertBefore(n,null);}
        insertBefore(n,before){if(n===before)return;if(n.parent)n.remove();const index=before===null?this.children.length:this.children.indexOf(before);if(index<0)throw Error('Missing reference');this.children.splice(index,0,n);n.parent=this;}
        replaceChildren(...nodes){this.children=nodes.flatMap(n=>n.tag==='fragment'?n.children:[n]);}
        remove(){this.parent.children=this.parent.children.filter(n=>n!==this);}
        addEventListener(){} removeEventListener(){}
        getBoundingClientRect(){return {left:0,top:0,width:200,height:100};}
        getContext(){return ctx;}
    }
    const calls=[],ctx=new Proxy({}, {get:(o,k)=>o[k]??((...a)=>calls.push([k,...a]))});
    const images=[],frames=new Map();let id=0;
    const win={devicePixelRatio:1,performance:{now:()=>0},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),addEventListener(){},removeEventListener(){}};
    const doc={defaultView:win,hidden:false,addEventListener(){},removeEventListener(){},
        createElement(tag){const e=new Element(tag,this);if(tag==='img')images.push(e);return e;},
        createElementNS(_ns,tag){return new Element(tag,this);},
        createDocumentFragment(){return new Element('fragment',this);}
    };
    return {doc,images,calls,frames,host:new Element('div',doc),tick(){const list=[...frames.values()];frames.clear();for(const fn of list)fn(16);}};
}
const descendants=(node,tag)=>[...(node.tag===tag?[node]:[]),...node.children.flatMap(c=>descendants(c,tag))];

test('stable layer ordering and matching topmost selection',()=>{
    const scene=new Scene2D(),front=scene.add(new Layer2D('front',10)),back=scene.add(new Layer2D('back',-1));
    const a=front.add(Shape2D.circle('front-shape',10)),b=back.add(Shape2D.rectangle('back-shape',20,20));
    assert.equal(collect2D(scene)[0].node,b);
    assert.equal(pick2D(scene,new Camera2D(),50,50,100,100).node,a);
    front.setOrder(-2);
    assert.equal(pick2D(scene,new Camera2D(),50,50,100,100).node,b);
    front.setOrder(-1);
    assert.equal(collect2D(scene)[0].node,a);
});

test('tile map empty cells, coordinates, edits and sprite validation',()=>{
    const scene=new Scene2D();
    const map=scene.add(new TileMap2D('map',{columns:2,rows:2,tileWidth:20,tiles:[0,-1,1,0],palette:[{type:'color',color:'red'},{type:'image',source:'tile.png'}]}));
    assert.equal([...tiles2D(map.geometry)].length,3);
    assert.equal(pick2D(scene,new Camera2D(),40,40,100,100).tile.index,0);
    assert.equal(pick2D(scene,new Camera2D(),60,40,100,100),null);
    map.setTile(1,0,1);
    const hit=pick2D(scene,new Camera2D(),60,40,100,100);
    assert.equal(hit.tile.column,1);assert.equal(hit.tile.row,0);
    assert.equal(hit.tile.index,1);
    assert.throws(()=>map.setTile(2,0,0),/bounds/);
    assert.throws(()=>map.setTile(0,0,2),/tile index/);
    const sprite=scene.add(new Sprite2D('sprite','icon.png',10,10));
    assert.equal(pick2D(scene,new Camera2D(),50,50,100,100).node,sprite);
    assert.throws(()=>sprite.setSource('javascript:alert(1)'),/scheme/);
    assert.throws(()=>sprite.setSource('data:image/svg+xml,<svg/>'),/raster/);
});

test('Canvas sprites deduplicate pending loads, invalidate and release cache',()=>{
    const h=makeDOM(),scene=new Scene2D(),camera=new Camera2D();
    const sprite=scene.add(new Sprite2D('sprite','icon.png',20,20));
    scene.add(new TileMap2D('map',{columns:1,rows:1,tileWidth:10,tiles:[0],palette:[{type:'image',source:'icon.png'}]}));
    let invalidations=0;
    const renderer=new CanvasRenderer2D(h.doc.createElement('canvas'),()=>invalidations++);
    renderer.resize(200,100);
    assert.equal(renderer.render(scene,camera).resources,1);
    assert.equal(h.images.length,1);assert.equal(h.calls.some(c=>c[0]==='drawImage'),false);
    h.images[0].onload();
    assert.equal(invalidations,1);
    assert.equal(renderer.render(scene,camera).drawCalls,2);
    sprite.setSource('other.png');renderer.render(scene,camera);
    assert.equal(h.images.length,2);
    renderer.dispose();
    assert.equal(h.images[0].onload,null);assert.equal(h.images[1].onerror,null);
});

test('SVG emits curves, gradient definitions, nested clips, safe text and tiles',()=>{
    const h=makeDOM(),scene=new Scene2D(),camera=new Camera2D();
    const path=new PathBuilder2D().moveTo(-10,-10).quadraticTo(0,-20,10,-10).lineTo(10,10).close().build();
    const group=scene.add(new Layer2D('clip')).setClip(path);
    group.add(Shape2D.path('shape',path,{fill:linearGradient2D(-10,0,10,0,[{offset:0,color:'red'},{offset:1,color:'blue'}])}));
    group.add(Shape2D.text('text','<b>not markup</b>',60,20));
    group.add(new Sprite2D('sprite','icon.png',10,10));
    group.add(new TileMap2D('map',{columns:2,rows:1,tileWidth:10,tiles:[0,-1],palette:[{type:'color',color:'green'}]}));
    const root=h.doc.createElementNS('svg','svg'),r=new SVGRenderer2D(root);
    r.resize(200,100);
    const stats=r.render(scene,camera);
    assert.equal(stats.shapes,4);assert.equal(stats.tiles,1);
    assert.equal(descendants(root,'linearGradient').length,1);
    assert.equal(descendants(root,'clipPath').length,4);
    assert.equal(descendants(root,'image')[0].attrs.href,'icon.png');
    assert.equal(descendants(root,'text')[0].textContent,'<b>not markup</b>');
    assert(descendants(root,'path').some(p=>p.attrs.d.includes('Q')));
    const first=descendants(root,'linearGradient')[0].attrs.id;
    const other=h.doc.createElementNS('svg','svg'),second=new SVGRenderer2D(other);
    second.resize(200,100);second.render(scene,camera);
    assert(first!==descendants(other,'linearGradient')[0].attrs.id);
    r.dispose();second.dispose();assert.equal(root.children.length,0);
});

test('shared viewport switches surfaces, retains selection, and remains demand-driven',()=>{
    const h=makeDOM(),scene=new Scene2D(),shape=scene.add(Shape2D.circle('center',20));
    const v=new GraphicsViewport2D(h.host,{scene,camera:new Camera2D(),backend:'canvas'});
    h.tick();assert.equal(h.frames.size,0);
    v.select(shape);v.setBackend('svg');
    assert.equal(h.host.children.length,1);assert.equal(v.surface.tag,'svg');
    h.tick();assert.equal(v.stats.backend,'svg');assert.equal(v.stats.width,200);
    assert.equal(v.selected,shape);assert.equal(v.pick(100,50).node,shape);
    assert.equal(h.frames.size,0);
    v.setBackend('canvas');h.tick();
    assert.equal(v.surface.tag,'canvas');assert.equal(v.stats.backend,'canvas');
    v.dispose();assert.equal(h.host.children.length,0);assert.equal(h.frames.size,0);
});
