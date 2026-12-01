export type Point2D = readonly [number,number];
export type Matrix2D = [number,number,number,number,number,number];
export const Affine2D: {
    identity():Matrix2D; multiply(a:Matrix2D,b:Matrix2D):Matrix2D;
    compose(x:number,y:number,r:number,sx:number,sy:number):Matrix2D;
    point(m:Matrix2D,x:number,y:number):[number,number]; inverse(m:Matrix2D):Matrix2D|null;
};
export type PathCommand2D =
    | readonly ['M'|'L',number,number]
    | readonly ['Q',number,number,number,number]
    | readonly ['C',number,number,number,number,number,number]
    | readonly ['Z'];
export type FillRule2D = 'nonzero'|'evenodd';
export interface PathGeometry2D {
    readonly type:'path';readonly commands:readonly PathCommand2D[];
    readonly fillRule:FillRule2D;
    readonly subpaths:readonly {readonly points:readonly Point2D[];readonly closed:boolean}[];
}
export class PathBuilder2D {
    moveTo(x:number,y:number):this;lineTo(x:number,y:number):this;
    quadraticTo(cx:number,cy:number,x:number,y:number):this;
    cubicTo(cx1:number,cy1:number,cx2:number,cy2:number,x:number,y:number):this;
    close():this;build(options?:{fillRule?:FillRule2D;curveSteps?:number}):PathGeometry2D;
}
export function pathContains2D(path:PathGeometry2D,x:number,y:number):boolean;
export function pathStrokeContains2D(path:PathGeometry2D,x:number,y:number,halfWidth:number):boolean;
export interface GradientStop2D {readonly offset:number;readonly color:string}
export interface GradientPaint2D {
    readonly type:'linear'|'radial';readonly coordinates:readonly number[];
    readonly stops:readonly GradientStop2D[];
}
export type Paint2D = string|GradientPaint2D;
export function linearGradient2D(x0:number,y0:number,x1:number,y1:number,stops:readonly GradientStop2D[]):GradientPaint2D;
export function radialGradient2D(x0:number,y0:number,r0:number,x1:number,y1:number,r1:number,stops:readonly GradientStop2D[]):GradientPaint2D;
export class Node2D {
    constructor(id:string);
    id:string;parent:Node2D|null;children:Node2D[];
    x:number;y:number;rotation:number;scaleX:number;scaleY:number;visible:boolean;opacity:number;pickable:boolean;order:number;setOrder(order:number):this;
    add<T extends Node2D>(node:T):T;remove(node:Node2D):void;
    setPosition(x:number,y:number):this;setRotation(r:number):this;setScale(x:number,y?:number):this;
    clip:PathGeometry2D|null;setClip(path:PathGeometry2D|null):this;
    localMatrix():Matrix2D;
}
export class Layer2D extends Node2D {constructor(id:string,order?:number)}
export class Scene2D extends Node2D {
    constructor(id?:string,options?:{background?:string|null});background:string|null;
}
export type SpriteGeometry2D = {type:'sprite';source:string;width:number;height:number;smoothing:boolean};
export type TilePaletteEntry2D = {readonly type:'color';readonly color:string}|{readonly type:'image';readonly source:string;readonly smoothing?:boolean};
export interface TileGeometry2D {type:'tilemap';columns:number;rows:number;tileWidth:number;tileHeight:number;width:number;height:number;palette:readonly TilePaletteEntry2D[];tiles:Int32Array}
export interface TileHit2D {column:number;row:number;index:number}
export type ShapeGeometry2D = SpriteGeometry2D|TileGeometry2D| {type:'rect';width:number;height:number}|{type:'circle';radius:number}|{type:'polygon'|'line';points:readonly Point2D[]}|PathGeometry2D|{type:'text';text:string;width:number;height:number;font:string};
export interface ShapeStyle2D {fill?:Paint2D|null;stroke?:Paint2D|null;lineWidth?:number}
export class Shape2D extends Node2D {
    constructor(id:string,geometry:ShapeGeometry2D,style?:ShapeStyle2D);
    geometry:ShapeGeometry2D;fill:Paint2D|null;stroke:Paint2D|null;lineWidth:number;
    static rectangle(id:string,width:number,height:number,style?:ShapeStyle2D):Shape2D;
    static circle(id:string,radius:number,style?:ShapeStyle2D):Shape2D;
    static polygon(id:string,points:readonly Point2D[],style?:ShapeStyle2D):Shape2D;
    static path(id:string,path:PathGeometry2D,style?:ShapeStyle2D):Shape2D;
    static text(id:string,text:string,width:number,height:number,style?:ShapeStyle2D&{font?:string}):Shape2D;
    static polyline(id:string,points:readonly Point2D[],style?:ShapeStyle2D):Shape2D;
}
export class Sprite2D extends Shape2D {constructor(id:string,source:string,width:number,height:number,options?:{smoothing?:boolean});geometry:SpriteGeometry2D;setSource(source:string):this}
export class TileMap2D extends Shape2D {constructor(id:string,options:{columns:number;rows:number;tileWidth:number;tileHeight?:number;tiles:ArrayLike<number>;palette:readonly TilePaletteEntry2D[]});geometry:TileGeometry2D;setTile(column:number,row:number,index:number):this;tileAt(x:number,y:number):TileHit2D|null}
export function tileAt2D(g:TileGeometry2D,x:number,y:number):TileHit2D|null;
export interface TileRange2D {columnStart:number;columnEnd:number;rowStart:number;rowEnd:number}
export function tiles2D(g:TileGeometry2D,range?:TileRange2D):IterableIterator<TileHit2D&{entry:TilePaletteEntry2D;x:number;y:number;width:number;height:number}>;
export class Camera2D {
    constructor(options?:{x?:number;y?:number;zoom?:number});x:number;y:number;zoom:number;
    setPosition(x:number,y:number):this;setZoom(z:number):this;
    matrix(w:number,h:number):Matrix2D;screenToWorld(x:number,y:number,w:number,h:number):[number,number];
}
export interface Hit2D {node:Shape2D;world:Point2D;local:Point2D;tile?:TileHit2D}
export function collect2D(root:Node2D):{node:Shape2D;matrix:Matrix2D;opacity:number;clips:{path:PathGeometry2D;matrix:Matrix2D}[]}[];
export function pick2D(scene:Scene2D,camera:Camera2D,x:number,y:number,w:number,h:number):Hit2D|null;
export interface RenderStats2D {drawCalls:number;shapes:number;triangles:0;resources:number;tiles?:number;tileCandidates?:number;culled?:number;totalShapes?:number;svgCreated?:number;svgReused?:number;svgRemoved?:number;svgMoved?:number;svgUpdated?:number}
export interface ViewportStats2D extends RenderStats2D {backend:'canvas'|'svg';cpuMs:number;frameIntervalMs:number;width:number;height:number}
export class CanvasRenderer2D {
    constructor(canvas:HTMLCanvasElement,invalidate?:()=>void);canvas:HTMLCanvasElement;disposed:boolean;stats:RenderStats2D;
    resize(w:number,h:number,dpr?:number):void;render(scene:Scene2D,camera:Camera2D,selected?:Shape2D|null):RenderStats2D;dispose():void;
}
export class SVGRenderer2D {
    constructor(svg:SVGSVGElement);canvas:SVGSVGElement;disposed:boolean;stats:RenderStats2D;
    resize(w:number,h:number,dpr?:number):void;render(scene:Scene2D,camera:Camera2D,selected?:Shape2D|null):RenderStats2D;dispose():void;
}
export type Backend2D = 'auto'|'canvas'|'svg';
export interface ViewportOptions2D {
    scene:Scene2D;camera:Camera2D;backend?:Backend2D;mode?:'demand'|'continuous';
    label?:string;maxDpr?:number;maxPixels?:number;
    update?:(dt:number,viewport:GraphicsViewport2D)=>void;onError?:(error:unknown)=>void;
}
export class GraphicsViewport2D {
    constructor(host:HTMLElement,options:ViewportOptions2D);
    readonly host:HTMLElement;readonly canvas:HTMLCanvasElement|SVGSVGElement;readonly surface:HTMLCanvasElement|SVGSVGElement;readonly renderer:CanvasRenderer2D|SVGRenderer2D;
    readonly backend:'canvas'|'svg';readonly mode:'demand'|'continuous';readonly paused:boolean;readonly disposed:boolean;
    readonly stats:Readonly<ViewportStats2D>|null;readonly selected:Shape2D|null;scene:Scene2D;camera:Camera2D;
    setBackend(backend:Backend2D):'canvas'|'svg';setMode(mode:'demand'|'continuous'):void;setPaused(paused:boolean):void;
    invalidate():void;select(node:Shape2D|null):void;pick(x:number,y:number):Hit2D|null;
    subscribe(listener:(stats:Readonly<ViewportStats2D>)=>void):()=>void;dispose():void;
}

export interface Bounds2D {minX:number;minY:number;maxX:number;maxY:number}
export type SceneEntry2D = ReturnType<typeof collect2D>[number];
export interface SpatialQueryStats2D {nodes:number;candidates:number}
export function localBounds2D(node:Shape2D):Bounds2D|null;
export function transformBounds2D(bounds:Bounds2D|null,matrix:Matrix2D):Bounds2D|null;
export function intersects2D(a:Bounds2D|null,b:Bounds2D|null):boolean;
export function viewportBounds2D(camera:Camera2D,width:number,height:number):Bounds2D;
export function visibleEntries2D(scene:Scene2D,camera:Camera2D,width:number,height:number,selected?:Shape2D|null):{entries:SceneEntry2D[];bounds:Bounds2D;total:number;culled:number};
export function tileRange2D(g:TileGeometry2D,matrix:Matrix2D,bounds:Bounds2D):TileRange2D;
export function tileRuns2D(g:TileGeometry2D,range?:TileRange2D):IterableIterator<TileHit2D&{entry:TilePaletteEntry2D;x:number;y:number;width:number;height:number;count:number;merge:boolean}>;
export function pickEntries2D(entries:SceneEntry2D[],world:Point2D):Hit2D|null;
/** Explicit snapshot: refresh after scene edits before querying. */
export class SceneIndex2D {
    constructor(scene:Scene2D);readonly scene:Scene2D;readonly count:number;
    refresh(scene?:Scene2D):this;
    query(bounds:Bounds2D,stats?:SpatialQueryStats2D):SceneEntry2D[];
    pick(camera:Camera2D,x:number,y:number,width:number,height:number,stats?:SpatialQueryStats2D):Hit2D|null;
}
