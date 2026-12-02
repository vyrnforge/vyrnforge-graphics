import { Affine2D, pick2D } from './scene.js';
import { ViewportBase } from '../shared/viewport.js';
import { tracePath2D } from './path.js';
import { resolvePaint2D } from './paint.js';
import { ImageCache2D } from './images.js';
import { SVGRenderer2D } from './svg.js';
import { visibleEntries2D, tileRange2D } from './spatial.js';
import { tileRuns2D } from './tile-runs.js';

function trace(ctx,g){
    ctx.beginPath();
    if(g.type==='path')tracePath2D(ctx,g);
    else if(['rect','text','sprite','tilemap'].includes(g.type))ctx.rect(-g.width/2,-g.height/2,g.width,g.height);
    else if(g.type==='circle')ctx.arc(0,0,g.radius,0,Math.PI*2);
    else{
        ctx.moveTo(...g.points[0]);
        for(let i=1;i<g.points.length;i++)ctx.lineTo(...g.points[i]);
        if(g.type==='polygon')ctx.closePath();
    }
}
export class CanvasRenderer2D {
    constructor(canvas,invalidate=()=>{}){
        this.canvas=canvas;this.ctx=canvas.getContext('2d');
        if(!this.ctx)throw new Error('Canvas 2D unavailable');
        this.disposed=false;this.width=this.height=0;
        this.images=new ImageCache2D(canvas.ownerDocument,invalidate);
        this.stats={drawCalls:0,shapes:0,triangles:0,resources:0};
    }
    resize(w,h,dpr=1){
        if(this.disposed)throw new Error('Renderer disposed');
        this.width=w;this.height=h;
        this.canvas.width=Math.max(1,Math.floor(w*dpr));
        this.canvas.height=Math.max(1,Math.floor(h*dpr));
    }
    render(scene,camera,selected=null){
        if(this.disposed)throw new Error('Renderer disposed');
        const ctx=this.ctx,w=this.canvas.width,h=this.canvas.height;
        ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
        if(scene.background!=null){ctx.fillStyle=scene.background;ctx.fillRect(0,0,w,h);}
        const view=Affine2D.multiply([w/this.width,0,0,h/this.height,0,0],camera.matrix(this.width,this.height));
        let drawCalls=0,shapes=0,tiles=0;
        const used=new Set();
        const image=(source,x,y,width,height,smoothing)=>{
            used.add(source);const resource=this.images.get(source);
            if(resource){ctx.imageSmoothingEnabled=smoothing;ctx.drawImage(resource,x,y,width,height);drawCalls++;}
        };
        const visible=visibleEntries2D(scene,camera,this.width,this.height,selected);
        let tileCandidates=0;
        for(const {node,matrix,opacity,clips} of visible.entries){
            ctx.save();
            try{
                for(const clip of clips){
                    ctx.setTransform(...Affine2D.multiply(view,clip.matrix));
                    trace(ctx,clip.path);ctx.clip(clip.path.fillRule);
                }
                ctx.setTransform(...Affine2D.multiply(view,matrix));ctx.globalAlpha=opacity;
                const g=node.geometry, text=g.type==='text';
                trace(ctx,g);
                if(g.type==='sprite')image(g.source,-g.width/2,-g.height/2,g.width,g.height,g.smoothing);
                else if(g.type==='tilemap'){
                    const range=tileRange2D(g,matrix,visible.bounds);
                    tileCandidates+=(range.columnEnd-range.columnStart)*(range.rowEnd-range.rowStart);
                    for(const tile of tileRuns2D(g,range)){
                        if(tile.entry.type==='color'){ctx.fillStyle=tile.entry.color;ctx.fillRect(tile.x,tile.y,tile.width,tile.height);drawCalls++;}
                        else image(tile.entry.source,tile.x,tile.y,tile.width,tile.height,tile.entry.smoothing);
                        tiles+=tile.count;
                    }
                }
                if(text){ctx.font=g.font;ctx.textAlign='center';ctx.textBaseline='middle';}
                if(node.fill!=null&&!['line','sprite','tilemap'].includes(g.type)){
                    ctx.fillStyle=resolvePaint2D(ctx,node.fill);
                    if(text)ctx.fillText(g.text,0,0,g.width);
                    else ctx.fill(g.type==='path'?g.fillRule:g.type==='polygon'?'evenodd':'nonzero');
                    drawCalls++;
                }
                if(node.stroke&&node.lineWidth>0&&!['sprite','tilemap'].includes(g.type)){
                    ctx.strokeStyle=resolvePaint2D(ctx,node.stroke);ctx.lineWidth=node.lineWidth;
                    if(text)ctx.strokeText(g.text,0,0,g.width);else ctx.stroke();
                    drawCalls++;
                }
                if(node===selected){ctx.strokeStyle='#f6ce77';ctx.lineWidth=3/camera.zoom;ctx.stroke();drawCalls++;}
                shapes++;
            }finally{ctx.restore();}
        }
        this.images.sweep(used);
        return this.stats={drawCalls,shapes,tiles,tileCandidates,culled:visible.culled,totalShapes:visible.total,triangles:0,resources:this.images.entries.size};
    }
    dispose(){this.disposed=true;this.images.dispose();}
}
export class GraphicsViewport2D extends ViewportBase {
    constructor(host,options){
        if(options?.backend&&!['auto','canvas','svg'].includes(options.backend))throw new RangeError('Unknown 2D backend');
        super(host,{
            ...options,backend:options?.backend??'auto',label:options?.label??'Interactive 2D visualization',
            capabilities:{canvas2d:true,webgl2:false,software:null,maxTextureSize:0,hdrCandidate:false},
            factories:{canvas:c=>new CanvasRenderer2D(c),svg:s=>new SVGRenderer2D(s)},picker:pick2D
        },Math.floor);
    }
    createSurface(backend){return backend==='svg'?this.document.createElementNS('http://www.w3.org/2000/svg','svg'):super.createSurface(backend);}
    createRenderer(backend){const next=super.createRenderer(backend);if(backend==='canvas')next.renderer.images.invalidate=()=>{if(!this.disposed&&this.renderer===next.renderer)this.invalidate();};return next;}
    setBackend(backend){if(!['auto','canvas','svg'].includes(backend))throw new RangeError('Unknown 2D backend');return super.setBackend(backend);}
}
