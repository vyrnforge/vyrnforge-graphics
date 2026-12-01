import { visibleEntries2D, tileRange2D } from './spatial.js';
import { tileRuns2D } from './tile-runs.js';
import { imageSource2D } from './images.js';

const NS='http://www.w3.org/2000/svg';
let nextRenderer=0;
const matrix=m=>'matrix('+m.join(' ')+')';
const pathData=path=>path.commands.map(command=>command.join(' ')).join(' ');
function element(doc,name,attrs={},parent=null){
    const node=doc.createElementNS(NS,name);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
    if(parent)parent.appendChild(node);
    return node;
}
function geometry(doc,g,parent){
    if(g.type==='circle')return element(doc,'circle',{cx:0,cy:0,r:g.radius},parent);
    if(g.type==='path')return element(doc,'path',{d:pathData(g),'fill-rule':g.fillRule},parent);
    if(g.type==='polygon'||g.type==='line')return element(doc,g.type==='polygon'?'polygon':'polyline',{points:g.points.map(p=>p.join(',')).join(' '),'fill-rule':'evenodd'},parent);
    return element(doc,'rect',{x:-g.width/2,y:-g.height/2,width:g.width,height:g.height},parent);
}
function paint(doc,defs,value,id){
    if(value==null)return 'none';
    if(typeof value==='string')return value;
    const c=value.coordinates;
    const gradient=value.type==='linear'
        ?element(doc,'linearGradient',{id,gradientUnits:'userSpaceOnUse',x1:c[0],y1:c[1],x2:c[2],y2:c[3]},defs)
        :element(doc,'radialGradient',{id,gradientUnits:'userSpaceOnUse',fx:c[0],fy:c[1],fr:c[2],cx:c[3],cy:c[4],r:c[5]},defs);
    for(const stop of value.stops)element(doc,'stop',{offset:stop.offset,'stop-color':stop.color},gradient);
    return 'url(#'+id+')';
}
function image(doc,parent,source,x,y,width,height,smoothing){
    return element(doc,'image',{href:imageSource2D(source),x,y,width,height,preserveAspectRatio:'none','image-rendering':smoothing?'auto':'pixelated'},parent);
}

/** Retain one subtree per visible shape, rebuild only changed content. */
export class SVGRenderer2D {
    constructor(svg){
        this.canvas=svg;this.document=svg.ownerDocument;this.disposed=false;
        this.width=this.height=0;this.prefix='vf-svg-'+(++nextRenderer)+'-';
        this.sequence=0;this.records=new Map();
        this.stats={drawCalls:0,shapes:0,tiles:0,triangles:0,resources:0};
        svg.setAttribute('preserveAspectRatio','none');
        this.output=element(this.document,'g',{'pointer-events':'none'},svg);
        this.background=element(this.document,'rect',{fill:'none'},this.output);
        this.view=element(this.document,'g',{},this.output);
    }
    resize(w,h){
        if(this.disposed)throw new Error('Renderer disposed');
        this.width=w;this.height=h;
        this.canvas.setAttribute('viewBox','0 0 '+w+' '+h);
        this.background.setAttribute('width',String(w));
        this.background.setAttribute('height',String(h));
    }
    createRecord(entry,signature,runs,selected,zoom){
        const doc=this.document,{node,clips}=entry,g=node.geometry;
        const root=element(doc,'g'),defs=element(doc,'defs',{},root);
        const id=()=>this.prefix+(++this.sequence);
        let parent=root,drawCalls=0,tiles=0;
        const resources=new Set();
        for(const clip of clips){
            const clipId=id();
            const definition=element(doc,'clipPath',{id:clipId,clipPathUnits:'userSpaceOnUse'},defs);
            element(doc,'path',{d:pathData(clip.path),transform:matrix(clip.matrix),'clip-rule':clip.path.fillRule},definition);
            parent=element(doc,'g',{'clip-path':'url(#'+clipId+')'},parent);
        }
        const group=element(doc,'g',{},parent);
        if(g.type==='sprite'){
            image(doc,group,g.source,-g.width/2,-g.height/2,g.width,g.height,g.smoothing);
            resources.add(g.source);drawCalls++;
        }else if(g.type==='tilemap'){
            for(const tile of runs){
                if(tile.entry.type==='color')element(doc,'rect',{x:tile.x,y:tile.y,width:tile.width,height:tile.height,fill:tile.entry.color},group);
                else {image(doc,group,tile.entry.source,tile.x,tile.y,tile.width,tile.height,tile.entry.smoothing);resources.add(tile.entry.source);}
                tiles+=tile.count;drawCalls++;
            }
        }else{
            let shape;
            if(g.type==='text'){
                shape=element(doc,'text',{x:0,y:0,'text-anchor':'middle','dominant-baseline':'central'},group);
                shape.style.font=g.font;shape.textContent=g.text;
            }else shape=geometry(doc,g,group);
            shape.setAttribute('fill',g.type==='line'?'none':paint(doc,defs,node.fill,id()));
            shape.setAttribute('stroke',node.lineWidth>0?paint(doc,defs,node.stroke,id()):'none');
            shape.setAttribute('stroke-width',String(node.lineWidth));
            if(node.fill!=null&&g.type!=='line')drawCalls++;
            if(node.stroke&&node.lineWidth>0)drawCalls++;
        }
        if(selected){
            const outline=geometry(doc,g,group);
            outline.setAttribute('fill','none');outline.setAttribute('stroke','#f6ce77');
            outline.setAttribute('stroke-width',String(3/zoom));drawCalls++;
        }
        return {root,group,signature,drawCalls,tiles,resources,transform:null,opacity:null};
    }
    render(scene,camera,selected=null){
        if(this.disposed)throw new Error('Renderer disposed');
        const viewTransform=matrix(camera.matrix(this.width,this.height));
        if(this.viewTransform!==viewTransform){this.view.setAttribute('transform',viewTransform);this.viewTransform=viewTransform;}
        const background=scene.background??'none';
        if(this.backgroundPaint!==background){this.background.setAttribute('fill',background);this.backgroundPaint=background;}
        const visible=visibleEntries2D(scene,camera,this.width,this.height,selected);
        let drawCalls=0,tiles=0,tileCandidates=0,created=0,reused=0,removed=0,moved=0,updated=0;
        const resources=new Set(),active=new Set();
        let position=0;
        for(const entry of visible.entries){
            const {node,matrix:world,opacity,clips}=entry,g=node.geometry;
            let runs=null;
            if(g.type==='tilemap'){
                const range=tileRange2D(g,world,visible.bounds);
                tileCandidates+=(range.columnEnd-range.columnStart)*(range.rowEnd-range.rowStart);
                runs=[...tileRuns2D(g,range)];
            }
            // Never stringify a full tile buffer: only visible runs affect content.
            const content=g.type==='tilemap'?['tilemap',g.width,g.height,runs]:g.type==='path'?['path',g.commands,g.fillRule]:g;
            const signature=JSON.stringify([content,node.fill,node.stroke,node.lineWidth,clips.map(c=>[c.path.commands,c.path.fillRule,c.matrix]),node===selected?camera.zoom:null]);
            let record=this.records.get(node);
            if(record?.signature!==signature){
                if(record){record.root.remove();removed++;}
                record=this.createRecord(entry,signature,runs,node===selected,camera.zoom);
                this.records.set(node,record);created++;
            }else reused++;
            const transform=matrix(world);
            if(record.transform!==transform){record.group.setAttribute('transform',transform);record.transform=transform;updated++;}
            if(record.opacity!==opacity){record.group.setAttribute('opacity',String(opacity));record.opacity=opacity;updated++;}
            // Move only when the stable paint order differs.
            const expected=this.view.children[position]??null;
            if(expected!==record.root){this.view.insertBefore(record.root,expected);moved++;}
            position++;
            active.add(node);drawCalls+=record.drawCalls;tiles+=record.tiles;
            for(const resource of record.resources)resources.add(resource);
        }
        for(const [node,record] of this.records)if(!active.has(node)){
            record.root.remove();this.records.delete(node);removed++;
        }
        return this.stats={drawCalls,shapes:visible.entries.length,tiles,tileCandidates,culled:visible.culled,totalShapes:visible.total,triangles:0,resources:resources.size,
            svgCreated:created,svgReused:reused,svgRemoved:removed,svgMoved:moved,svgUpdated:updated};
    }
    dispose(){if(this.disposed)return;this.disposed=true;this.records.clear();this.view.replaceChildren();this.canvas.replaceChildren();}
}
