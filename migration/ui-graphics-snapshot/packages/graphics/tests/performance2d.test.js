import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene2D,Layer2D,Node2D,Shape2D,Camera2D,TileMap2D,PathBuilder2D,SceneIndex2D,localBounds2D,visibleEntries2D,viewportBounds2D,tileRange2D,tileRuns2D,tiles2D,pick2D,CanvasRenderer2D,SVGRenderer2D} from '../dist/2d/index.js';

test('indexed picks match brute-force including transforms, clips, ordering, and refresh',()=>{
    const scene=new Scene2D(),camera=new Camera2D();
    const layer=scene.add(new Layer2D('grid',0));
    for(let y=0;y<40;y++)for(let x=0;x<40;x++)layer.add(Shape2D.circle(x+':'+y,7)).setPosition(x*30-600,y*30-600);
    const group=scene.add(new Node2D('clip')).setPosition(40,30).setRotation(.3).setScale(2,1);
    group.setClip(new PathBuilder2D().moveTo(-15,-15).lineTo(15,-15).lineTo(15,15).lineTo(-15,15).close().build());
    const foreground=group.add(Shape2D.rectangle('front',100,100));
    const index=new SceneIndex2D(scene);
    let candidates=0,max=0,hits=0,misses=0;
    for(let y=20;y<=380;y+=45)for(let x=20;x<=380;x+=45){
        const stats={nodes:0,candidates:0};
        const a=pick2D(scene,camera,x,y,400,400),b=index.pick(camera,x,y,400,400,stats);
        assert.equal(a?.node,b?.node);
        if(a)hits++;else misses++;
        candidates+=stats.candidates;max=Math.max(max,stats.candidates);
    }
    assert(hits>0 && misses>0,'matrix must exercise hits and misses');
    assert(candidates>0 && max>0 && max<10,'indexed lookup must inspect real, bounded candidates');
    group.setPosition(-100,-100);index.refresh();
    assert.equal(index.pick(camera,100,100,400,400).node,foreground);
    group.visible=false;index.refresh();
    const hidden=index.pick(camera,100,100,400,400);
    assert.notEqual(hidden?.node,foreground,'hidden foreground must no longer be pickable');
    assert.equal(hidden?.node,pick2D(scene,camera,100,100,400,400)?.node);
    assert.equal(index.pick(camera,4000,4000,400,400),null,'known off-scene point must miss');
    console.log(JSON.stringify({rays:81,objects:1601,baselineCandidateUpperBound:1601*81,indexCandidates:candidates,maxCandidates:max}));
});
test('conservative culling preserves curve hull, stroke, text, and selected nodes',()=>{
    const scene=new Scene2D(),camera=new Camera2D();
    const far=scene.add(Shape2D.circle('far',10)).setPosition(1000,0);
    const near=scene.add(Shape2D.rectangle('near',20,20)).setPosition(55,0);
    const text=scene.add(Shape2D.text('text','text',10,10)).setPosition(1000,0);
    const path=scene.add(Shape2D.path('curve',new PathBuilder2D().moveTo(0,0).quadraticTo(100,200,200,0).build())).setPosition(-100,-100);
    const bounds=localBounds2D(path);
    assert.equal(bounds.maxY,200);
    const visible=visibleEntries2D(scene,camera,100,100);
    assert.equal(visible.culled,1);
    assert(visible.entries.some(e=>e.node===near));
    assert(visible.entries.some(e=>e.node===text));
    assert(visible.entries.some(e=>e.node===path));
    assert(visibleEntries2D(scene,camera,100,100,far).entries.some(e=>e.node===far));
});
test('tile range and opaque runs reduce candidate cells; rotated range is conservative',()=>{
    const scene=new Scene2D(),camera=new Camera2D();
    const map=scene.add(new TileMap2D('large',{columns:256,rows:256,tileWidth:16,tiles:new Int32Array(65536),palette:[{type:'color',color:'#123456'},{type:'color',color:'rgba(1,2,3,.5)'}]}));
    let range=tileRange2D(map.geometry,map.localMatrix(),viewportBounds2D(camera,320,240));
    const cells=(range.columnEnd-range.columnStart)*(range.rowEnd-range.rowStart);
    const runs=[...tileRuns2D(map.geometry,range)];
    assert.equal(cells,396);assert.equal(runs.length,18);
    assert.equal(runs.reduce((a,r)=>a+r.count,0),cells);
    map.setTile(128,128,1);
    const changed=[...tileRuns2D(map.geometry,range)];
    assert.equal(changed.filter(r=>r.index===1)[0].count,1);
    map.setRotation(Math.PI/4).setScale(2,.5);
    range=tileRange2D(map.geometry,map.localMatrix(),viewportBounds2D(camera,320,240));
    // All tile centers whose world positions are inside the viewport must be retained.
    const m=map.localMatrix();
    let visibleCenters=0;
    for(const tile of tiles2D(map.geometry)){
        const x=tile.x+8,y=tile.y+8,wx=m[0]*x+m[2]*y+m[4],wy=m[1]*x+m[3]*y+m[5];
        if(Math.abs(wx)<=160&&Math.abs(wy)<=120){
            visibleCenters++;
            assert(tile.column>=range.columnStart&&tile.column<range.columnEnd&&tile.row>=range.rowStart&&tile.row<range.rowEnd);
        }
    }
    assert(visibleCenters>0,'rotated fixture must include visible tile centers');
    console.log(JSON.stringify({totalCells:65536,candidateCells:cells,opaqueRuns:runs.length,visibleCenters}));
});
test('Canvas uses visible ranges and batches opaque runs',()=>{
    const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{})}),r=new CanvasRenderer2D({getContext:()=>ctx});
    r.resize(320,240);
    const scene=new Scene2D();
    scene.add(new TileMap2D('map',{columns:256,rows:256,tileWidth:16,tiles:new Int32Array(65536),palette:[{type:'color',color:'#123456'}]}));
    scene.add(Shape2D.circle('far',10)).setPosition(5000,0);
    const stats=r.render(scene,new Camera2D());
    assert.equal(stats.culled,1);assert.equal(stats.tiles,396);assert.equal(stats.drawCalls,18);
    r.dispose();
});
test('SVG retains stable DOM, updates transforms, rebuilds edited content and removes culled objects',()=>{
    let allocations=0;
    class E{
        constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.attrs={};this.style={};allocations++;}
        setAttribute(k,v){this.attrs[k]=v;}
        appendChild(n){this.insertBefore(n,null);}
        insertBefore(n,b){if(n===b)return;if(n.parent)n.remove();this.children.splice(b===null?this.children.length:this.children.indexOf(b),0,n);n.parent=this;}
        remove(){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}
        replaceChildren(){this.children=[];}
    }
    const doc={createElementNS(_ns,tag){return new E(tag,this);}};
    const root=new E('svg',doc),r=new SVGRenderer2D(root),scene=new Scene2D(),camera=new Camera2D();
    const a=scene.add(Shape2D.circle('a',10)),b=scene.add(Shape2D.rectangle('b',20,20)).setPosition(30,0);
    r.resize(200,100);
    let stats=r.render(scene,camera);
    assert.equal(stats.svgCreated,2);
    const first=r.records.get(a).root,n=allocations;
    stats=r.render(scene,camera);
    assert.equal(stats.svgReused,2);assert.equal(stats.svgCreated,0);assert.equal(stats.svgMoved,0);assert.equal(allocations,n);
    camera.setPosition(5,0);a.setPosition(10,0);
    stats=r.render(scene,camera);
    assert.equal(stats.svgUpdated,1);assert.equal(r.records.get(a).root,first);assert.equal(allocations,n);
    a.fill='red';stats=r.render(scene,camera);
    assert.equal(stats.svgCreated,1);assert.equal(stats.svgReused,1);assert(r.records.get(a).root!==first);
    a.setOrder(10);stats=r.render(scene,camera);
    assert.equal(stats.svgMoved,1);assert.equal(r.view.children[1],r.records.get(a).root);
    b.setPosition(5000,0);stats=r.render(scene,camera);
    assert.equal(stats.svgRemoved,1);assert.equal(r.records.size,1);
    r.dispose();assert.equal(r.records.size,0);assert.equal(root.children.length,0);
});
