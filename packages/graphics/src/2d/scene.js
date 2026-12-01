import { pathContains2D, pathStrokeContains2D } from './path.js';
import { imageSource2D } from './images.js';

/** Canvas-compatible affine transforms: [a,b,c,d,e,f]. */
export const Affine2D = Object.freeze({
    identity: () => [1,0,0,1,0,0],
    multiply(a,b) {
        return [a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1],
            a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3],
            a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5]];
    },
    compose(x,y,r,sx,sy) {
        const c=Math.cos(r), s=Math.sin(r);
        return [c*sx,s*sx,-s*sy,c*sy,x,y];
    },
    point(m,x,y) { return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]; },
    inverse(m) {
        const [a,b,c,d,e,f]=m, det=a*d-b*c;
        if(!Number.isFinite(det)||Math.abs(det)<1e-12)return null;
        return [d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det];
    }
});
function finite(...values) {
    if(!values.every(Number.isFinite))throw new RangeError('Expected finite numbers');
}
function positive(n) {
    finite(n);
    if(n<=0)throw new RangeError('Expected positive number');
    return n;
}
export class Node2D {
    constructor(id) {
        if(typeof id!=='string'||!id)throw new TypeError('Node id required');
        this.id=id; this.parent=null; this.children=[];
        this.x=this.y=this.rotation=0; this.scaleX=this.scaleY=1;
        this.visible=true; this.opacity=1; this.pickable=true; this.clip=null; this.order=0;
    }
    add(node) {
        if(!(node instanceof Node2D))throw new TypeError('Expected Node2D');
        for(let p=this;p;p=p.parent)if(p===node)throw new Error('Scene cycle');
        if(node.parent===this)return node;
        node.parent?.remove(node);
        this.children.push(node); node.parent=this;
        return node;
    }
    remove(node) {
        const i=this.children.indexOf(node);
        if(i>=0){this.children.splice(i,1);node.parent=null;}
    }
    setPosition(x,y){finite(x,y);this.x=x;this.y=y;return this;}
    setRotation(r){finite(r);this.rotation=r;return this;}
    setScale(x,y=x){finite(x,y);this.scaleX=x;this.scaleY=y;return this;}
    setOrder(order){finite(order);this.order=order;return this;}
    setClip(path){if(path!==null&&path?.type!=='path')throw new TypeError('Expected path or null');this.clip=path;return this;}
    localMatrix(){return Affine2D.compose(this.x,this.y,this.rotation,this.scaleX,this.scaleY);}
}
/** Layer ordering is local to siblings; descendants stay within the layer. */
export class Layer2D extends Node2D {
    constructor(id,order=0){super(id);this.setOrder(order);}
}
export class Scene2D extends Node2D {
    constructor(id='scene',{background='#101923'}={}){super(id);this.background=background;}
}
function pointsOf(points,min) {
    if(!Array.isArray(points)||points.length<min)throw new RangeError('Insufficient points');
    return points.map(p=>{
        if(!Array.isArray(p)||p.length!==2)throw new TypeError('Expected coordinate pair');
        finite(...p);return Object.freeze([...p]);
    });
}
export class Shape2D extends Node2D {
    constructor(id,geometry,{fill='#38a99b',stroke=null,lineWidth=1}={}) {
        super(id); finite(lineWidth);
        if(lineWidth<0)throw new RangeError('Invalid line width');
        this.geometry=geometry;this.fill=fill;this.stroke=stroke;this.lineWidth=lineWidth;
    }
    static rectangle(id,width,height,style){return new Shape2D(id,{type:'rect',width:positive(width),height:positive(height)},style);}
    static circle(id,radius,style){return new Shape2D(id,{type:'circle',radius:positive(radius)},style);}
    static polygon(id,points,style){return new Shape2D(id,{type:'polygon',points:pointsOf(points,3)},style);}
    static path(id,path,style){
        if(path?.type!=='path')throw new TypeError('Expected built path');
        return new Shape2D(id,path,style);
    }
    /** Bounds are explicit local layout dimensions, not measured glyph outlines. */
    static text(id,text,width,height,{font='16px sans-serif',...style}={}){
        if(typeof text!=='string'||typeof font!=='string'||!font.trim())throw new TypeError('Invalid text or font');
        return new Shape2D(id,{type:'text',text,width:positive(width),height:positive(height),font},style);
    }
    static polyline(id,points,style){return new Shape2D(id,{type:'line',points:pointsOf(points,2)},{fill:null,stroke:'#8395a7',...style});}
}
/** Image stretched to a centered local rectangle. Alpha is not used for picking. */
export class Sprite2D extends Shape2D {
    constructor(id,source,width,height,{smoothing=true}={}){
        super(id,{type:'sprite',source:imageSource2D(source),width:positive(width),height:positive(height),smoothing:!!smoothing},{fill:null});
    }
    setSource(source){this.geometry={...this.geometry,source:imageSource2D(source)};return this;}
}
function tileValue(value, count) {
    if(!Number.isInteger(value)||value<-1||value>=count)throw new RangeError('Invalid tile index');
    return value;
}
export class TileMap2D extends Shape2D {
    constructor(id,{columns,rows,tileWidth,tileHeight=tileWidth,tiles,palette}){
        if(!Number.isSafeInteger(columns)||!Number.isSafeInteger(rows)||columns<1||rows<1||columns*rows>65536)
            throw new RangeError('Tile map must contain 1..65536 cells');
        positive(tileWidth);positive(tileHeight);
        if(!Array.isArray(palette)||palette.length<1||palette.length>4096)throw new RangeError('Invalid palette');
        const colors=Object.freeze(palette.map(entry=>{
            if(entry?.type==='color'&&typeof entry.color==='string'&&entry.color.trim())
                return Object.freeze({type:'color',color:entry.color});
            if(entry?.type==='image')return Object.freeze({type:'image',source:imageSource2D(entry.source),smoothing:entry.smoothing!==false});
            throw new TypeError('Invalid tile palette entry');
        }));
        if(!tiles||tiles.length!==columns*rows)throw new RangeError('Incorrect tile count');
        const data=Int32Array.from(Array.from(tiles,v=>tileValue(v,colors.length)));
        super(id,{type:'tilemap',columns,rows,tileWidth,tileHeight,width:columns*tileWidth,height:rows*tileHeight,palette:colors,tiles:data},{fill:null});
    }
    setTile(column,row,index){
        const g=this.geometry;
        if(!Number.isInteger(column)||!Number.isInteger(row)||column<0||row<0||column>=g.columns||row>=g.rows)throw new RangeError('Tile coordinate out of bounds');
        g.tiles[row*g.columns+column]=tileValue(index,g.palette.length);return this;
    }
    tileAt(x,y){return tileAt2D(this.geometry,x,y);}
}
export function tileAt2D(g,x,y){
    const column=Math.floor((x+g.width/2)/g.tileWidth),row=Math.floor((y+g.height/2)/g.tileHeight);
    if(column<0||row<0||column>=g.columns||row>=g.rows)return null;
    const index=g.tiles[row*g.columns+column];
    return index>=0&&index<g.palette.length?{column,row,index}:null;
}
/** Shared visible-cell iteration in row-major order, before later spatial optimization. */
export function* tiles2D(g,range={columnStart:0,columnEnd:g.columns,rowStart:0,rowEnd:g.rows}){
    for(let row=range.rowStart;row<range.rowEnd;row++)for(let column=range.columnStart;column<range.columnEnd;column++){
        const index=g.tiles[row*g.columns+column],entry=g.palette[index];
        if(!entry)continue;
        yield {column,row,index,entry,x:column*g.tileWidth-g.width/2,y:row*g.tileHeight-g.height/2,width:g.tileWidth,height:g.tileHeight};
    }
}
export class Camera2D {
    constructor({x=0,y=0,zoom=1}={}){this.setPosition(x,y);this.setZoom(zoom);}
    setPosition(x,y){finite(x,y);this.x=x;this.y=y;return this;}
    setZoom(z){this.zoom=positive(z);return this;}
    matrix(w,h){return [this.zoom,0,0,this.zoom,w/2-this.x*this.zoom,h/2-this.y*this.zoom];}
    screenToWorld(x,y,w,h){return Affine2D.point(Affine2D.inverse(this.matrix(w,h)),x,y);}
}
/** Parent before children; stable sibling order, then insertion order. */
export function collect2D(root) {
    const result=[];
    function walk(node,parent,alpha,clips){
        if(!node.visible)return;
        const opacity=alpha*Math.max(0,Math.min(1,node.opacity));
        if(!(opacity>0))return;
        const matrix=Affine2D.multiply(parent,node.localMatrix());
        const nextClips=node.clip?[...clips,{path:node.clip,matrix}]:clips;
        if(node instanceof Shape2D)result.push({node,matrix,opacity,clips:nextClips});
        for(const child of [...node.children].sort((a,b)=>a.order-b.order))walk(child,matrix,opacity,nextClips);
    }
    walk(root,Affine2D.identity(),1,[]);return result;
}
function segmentDistance(x,y,a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
    const t=len?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/len)):0;
    return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
function contains(shape,x,y){
    const g=shape.geometry,half=shape.stroke?shape.lineWidth/2:0;
    if(g.type==='sprite')return Math.abs(x)<=g.width/2&&Math.abs(y)<=g.height/2;
    if(g.type==='tilemap')return tileAt2D(g,x,y)!==null;
    if(g.type==='path') return (shape.fill!=null&&pathContains2D(g,x,y))||
        (half>0&&pathStrokeContains2D(g,x,y,half));
    if(g.type==='text') return (shape.fill!=null||half>0)&&Math.abs(x)<=g.width/2&&Math.abs(y)<=g.height/2;
    if(g.type==='circle'){
        const d=Math.hypot(x,y);
        return (shape.fill!=null&&d<=g.radius)||(half>0&&Math.abs(d-g.radius)<=half);
    }
    let points=g.points;
    if(g.type==='rect'){
        if(shape.fill!=null&&Math.abs(x)<=g.width/2&&Math.abs(y)<=g.height/2)return true;
        points=[[-g.width/2,-g.height/2],[g.width/2,-g.height/2],[g.width/2,g.height/2],[-g.width/2,g.height/2]];
    }
    const closed=g.type!=='line';
    if(half>0)for(let i=0;i<points.length-(closed?0:1);i++){
        if(segmentDistance(x,y,points[i],points[(i+1)%points.length])<=half)return true;
    }
    if(!closed||shape.fill==null||g.type==='rect')return false;
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
        const [xi,yi]=points[i],[xj,yj]=points[j];
        if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
    }
    return inside;
}
export function pick2D(scene,camera,x,y,w,h){
    return pickEntries2D(collect2D(scene),camera.screenToWorld(x,y,w,h));
}
export function pickEntries2D(shapes,world){
    for(let i=shapes.length-1;i>=0;i--){
        const {node,matrix,clips}=shapes[i];
        if(!node.pickable)continue;
        if(clips.some(clip=>{const inverse=Affine2D.inverse(clip.matrix);return !inverse||!pathContains2D(clip.path,...Affine2D.point(inverse,...world));}))continue;
        const inverse=Affine2D.inverse(matrix);
        if(!inverse)continue;
        const local=Affine2D.point(inverse,...world);
        if(contains(node,...local))return node.geometry.type==='tilemap'?{node,world,local,tile:tileAt2D(node.geometry,...local)}:{node,world,local};
    }
    return null;
}
