import { Affine2D, collect2D, pickEntries2D } from './scene.js';

/** Conservative AABBs in local/world space. Text is unbounded because glyphs can exceed layout bounds. */
export function localBounds2D(node) {
    const g=node.geometry;
    if(g.type==='text')return null;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    const point=(x,y)=>{minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);};
    if(g.type==='circle'){point(-g.radius,-g.radius);point(g.radius,g.radius);}
    else if(g.type==='path'){
        // Bézier convex hull, not sampled extrema: never underestimates the curve.
        for(const [op,...v] of g.commands)if(op!=='Z')for(let i=0;i<v.length;i+=2)point(v[i],v[i+1]);
    }else if(g.points){for(const p of g.points)point(...p);}
    else {point(-g.width/2,-g.height/2);point(g.width/2,g.height/2);}
    const pad=node.stroke?node.lineWidth*5:0; // conservative default miter limit
    const b={minX:minX-pad,minY:minY-pad,maxX:maxX+pad,maxY:maxY+pad};
    return Object.values(b).every(Number.isFinite)?b:null;
}
export function transformBounds2D(b,m){
    if(!b)return null;
    const points=[[b.minX,b.minY],[b.minX,b.maxY],[b.maxX,b.minY],[b.maxX,b.maxY]].map(p=>Affine2D.point(m,...p));
    const result={minX:Math.min(...points.map(p=>p[0])),minY:Math.min(...points.map(p=>p[1])),maxX:Math.max(...points.map(p=>p[0])),maxY:Math.max(...points.map(p=>p[1]))};
    return Object.values(result).every(Number.isFinite)?result:null;
}
export function intersects2D(a,b){
    return !a||!b||a.minX<=b.maxX&&a.maxX>=b.minX&&a.minY<=b.maxY&&a.maxY>=b.minY;
}
export function viewportBounds2D(camera,width,height){
    const a=camera.screenToWorld(0,0,width,height),b=camera.screenToWorld(width,height,width,height);
    return {minX:Math.min(a[0],b[0]),minY:Math.min(a[1],b[1]),maxX:Math.max(a[0],b[0]),maxY:Math.max(a[1],b[1])};
}
export function visibleEntries2D(scene,camera,width,height,selected=null){
    const entries=collect2D(scene),bounds=viewportBounds2D(camera,width,height);
    const visible=entries.filter(e=>e.node===selected||intersects2D(transformBounds2D(localBounds2D(e.node),e.matrix),bounds));
    return {entries:visible,bounds,total:entries.length,culled:entries.length-visible.length};
}
/** Conservative range under arbitrary affine transforms. Ends are exclusive. */
export function tileRange2D(g,worldMatrix,viewBounds){
    const inverse=Affine2D.inverse(worldMatrix),b=inverse&&transformBounds2D(viewBounds,inverse);
    if(!b)return {columnStart:0,columnEnd:g.columns,rowStart:0,rowEnd:g.rows};
    const clamp=(v,n)=>Math.max(0,Math.min(n,v));
    // One-cell guard for pixel edge/rounding differences.
    return {columnStart:clamp(Math.floor((b.minX+g.width/2)/g.tileWidth)-1,g.columns),
        columnEnd:clamp(Math.ceil((b.maxX+g.width/2)/g.tileWidth)+1,g.columns),
        rowStart:clamp(Math.floor((b.minY+g.height/2)/g.tileHeight)-1,g.rows),
        rowEnd:clamp(Math.ceil((b.maxY+g.height/2)/g.tileHeight)+1,g.rows)};
}
/** Reusable explicit snapshot BVH. Refresh after scene mutation; no implicit stale cache. */
export class SceneIndex2D {
    constructor(scene){this.refresh(scene);}
    refresh(scene=this.scene){
        this.scene=scene;this.always=[];
        const bounded=[];
        for(const [order,entry] of collect2D(scene).entries()){
            const bounds=transformBounds2D(localBounds2D(entry.node),entry.matrix);
            const record={entry,order,bounds};
            (bounds?bounded:this.always).push(record);
        }
        this.count=bounded.length+this.always.length;
        this.root=build(bounded);return this;
    }
    query(bounds,stats){
        const found=[...this.always];
        if(stats){stats.nodes=0;stats.candidates=0;}
        function visit(node){
            if(!node)return;
            if(stats)stats.nodes++;
            if(!intersects2D(node.bounds,bounds))return;
            if(node.items){for(const record of node.items)if(intersects2D(record.bounds,bounds))found.push(record);}
            else{visit(node.left);visit(node.right);}
        }
        visit(this.root);
        if(stats)stats.candidates=found.length;
        return found.sort((a,b)=>a.order-b.order).map(r=>r.entry);
    }
    pick(camera,x,y,width,height,stats){
        const world=camera.screenToWorld(x,y,width,height);
        return pickEntries2D(this.query({minX:world[0],maxX:world[0],minY:world[1],maxY:world[1]},stats),world);
    }
}
function build(items){
    if(!items.length)return null;
    const bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
    for(const {bounds:b} of items){bounds.minX=Math.min(bounds.minX,b.minX);bounds.minY=Math.min(bounds.minY,b.minY);bounds.maxX=Math.max(bounds.maxX,b.maxX);bounds.maxY=Math.max(bounds.maxY,b.maxY);}
    if(items.length<=8)return {bounds,items};
    const x=bounds.maxX-bounds.minX>=bounds.maxY-bounds.minY;
    items.sort((a,b)=>x?(a.bounds.minX+a.bounds.maxX)-(b.bounds.minX+b.bounds.maxX):(a.bounds.minY+a.bounds.maxY)-(b.bounds.minY+b.bounds.maxY));
    const mid=items.length>>1;
    return {bounds,left:build(items.slice(0,mid)),right:build(items.slice(mid))};
}
