import assert from 'node:assert/strict';
import {compareRgba} from './visual-reference.mjs';
const width=64,height=48;
export function alphaFrame(stage){
    assert(['right','left'].includes(stage));
    const red=[8,12,40,36],clip=stage==='right'?[32,16,48,32]:[16,16,32,32];
    const inside=(x,y,[l,t,r,b])=>x>=l&&x<r&&y>=t&&y<b;
    const rgba=new Uint8Array(width*height*4),mask=new Uint8Array(width*height);
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        let color=inside(x,y,red)?[200,0,0,255]:[0,0,200,255];
        if(inside(x,y,clip))color=[color[0]/2,100,color[2]/2,255];
        const i=y*width+x;rgba.set(color,i*4);
        mask[i]=+![red,clip].some(([l,t,r,b])=>[l,r].some(e=>x===e-1||x===e)||[t,b].some(e=>y===e-1||y===e));
    }
    return {width,height,rgba,mask};
}
export function compareAlpha(reference,actual){
    const result=compareRgba(reference,actual);
    // The fixture uses half-opacity and even channel values. Quantization of
    // 0.5 to 8-bit alpha and intermediate rounding allow one RGB code value.
    // Alpha must remain exactly opaque; no geometric/edge tolerance beyond mask.
    let outside=0;
    for(let i=0;i<reference.mask.length;i++)if(reference.mask[i]){
        if([0,1,2,3].some(c=>Math.abs(reference.rgba[i*4+c]-actual[i*4+c])>(c===3?0:1)))outside++;
    }
    return {...result,exact:result.passed,rgbTolerance:1,alphaTolerance:0,outsideTolerance:outside,passed:outside===0};
}
export function depthFrame(stage){
    assert(['near-first','far-first','far-only'].includes(stage));
    const rgba=new Uint8Array(width*height*4),mask=new Uint8Array(width*height);
    const center=stage==='far-only'?[255,0,0,255]:[0,255,0,255];
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const i=y*width+x;
        if(x>=30&&x<34&&y>=22&&y<26){mask[i]=1;rgba.set(center,i*4);}
        if(x>=2&&x<6&&y>=2&&y<6)mask[i]=1; // transparent corner away from triangle
    }
    return {width,height,rgba,mask};
}

export async function runM6Visual({page,browser,engine,artifact}){
    for(const backend of ['canvas2d','svg']){
        try{
            await page.evaluate(async({backend,width,height})=>{
                const {Scene2D,Shape2D,Layer2D,PathBuilder2D,Camera2D,CanvasRenderer2D,SVGRenderer2D}=await import('/dist/2d/index.js');
                const surface=backend==='svg'?document.createElementNS('http://www.w3.org/2000/svg','svg'):document.createElement('canvas');
                surface.id='vf-m6-alpha';surface.style.cssText='display:block;width:'+width+'px;height:'+height+'px';document.body.append(surface);
                const scene=new Scene2D('alpha',{background:'#0000c8'}),camera=new Camera2D();
                scene.add(Shape2D.rectangle('red',32,24,{fill:'#c80000'})).setPosition(-8,0);
                const layer=scene.add(new Layer2D('clipped')).setPosition(8,0);
                layer.opacity=.5;layer.setClip(new PathBuilder2D().moveTo(-8,-8).lineTo(8,-8).lineTo(8,8).lineTo(-8,8).close().build());
                layer.add(Shape2D.rectangle('green',32,24,{fill:'#00c800'}));
                const renderer=backend==='svg'?new SVGRenderer2D(surface):new CanvasRenderer2D(surface);
                window.vfM6Alpha={surface,scene,camera,layer,renderer};renderer.resize(width,height,1);renderer.render(scene,camera);
            },{backend,width,height});
            for(const stage of ['right','left']){
                if(stage==='left')await page.evaluate(()=>{const v=window.vfM6Alpha;v.layer.setPosition(-8,0);v.renderer.render(v.scene,v.camera);});
                const png=await page.locator('#vf-m6-alpha').screenshot({scale:'css',animations:'disabled'});
                const decoded=await page.evaluate(async base64=>{
                    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),img=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
                    try{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
                        return {width:c.width,height:c.height,rgba:Array.from(ctx.getImageData(0,0,c.width,c.height).data),dpr:devicePixelRatio};}
                    finally{img.close();}
                },png.toString('base64'));
                assert.equal(decoded.width,width);assert.equal(decoded.height,height);
                const comparison=compareAlpha(alphaFrame(stage),Uint8Array.from(decoded.rgba));
                console.log('GRAPHICS_M6_VISUAL_V1 '+JSON.stringify({...artifact,fixture:'alpha-clip-translation-2d-v1',stage,backend,browser:engine,browserVersion:browser.version(),devicePixelRatio:decoded.dpr,method:'element CSS screenshot; half-alpha RGB tolerance 1; opaque alpha exact; predeclared edge mask',comparison}));
                assert(comparison.passed,'Alpha/clip reference failed '+engine+' '+backend+' '+stage);
            }
        }finally{await page.evaluate(()=>{const v=window.vfM6Alpha;if(v){try{v.renderer.dispose();}finally{v.surface.remove();delete window.vfM6Alpha;}}});}
    }
    for(const backend of engine==='chromium'?['canvas3d','webgl2']:['canvas3d']){
        const frames=await page.evaluate(async({backend,width,height})=>{
            const {Scene3D,Mesh,Geometry,Material,Camera3D,CanvasRenderer,WebGLRenderer}=await import('/dist/3d/index.js');
            const canvas=document.createElement('canvas'),renderer=backend==='webgl2'?new WebGLRenderer(canvas):new CanvasRenderer(canvas);
            const scene=new Scene3D('root'),camera=new Camera3D({eye:[0,0,5],fov:Math.PI/4});
            const make=(id,z,color)=>new Mesh(id,new Geometry([-1,-1,z,1,-1,z,0,1,z],[0,1,2]),new Material({emissive:true,color}));
            const near=make('near',1,[0,1,0]),far=make('far',0,[1,0,0]);scene.add(near);scene.add(far);
            const result=[];
            try{
                renderer.resize(width,height);
                for(const stage of ['near-first','far-first','far-only']){
                    if(stage==='far-first'){scene.remove(near);scene.add(near);}
                    if(stage==='far-only')scene.remove(near);
                    const stats=renderer.render(scene,camera);let rgba,error=0;
                    if(backend==='webgl2'){
                        const gl=renderer.gl,raw=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,raw);
                        rgba=new Uint8Array(raw.length);for(let y=0;y<height;y++)rgba.set(raw.subarray(y*width*4,(y+1)*width*4),(height-y-1)*width*4);
                        error=gl.getError();
                    }else rgba=renderer.ctx.getImageData(0,0,width,height).data;
                    result.push({stage,rgba:Array.from(rgba),triangles:stats.triangles,error});
                }
                return result;
            }finally{renderer.dispose();renderer.gl?.useProgram(null);}
        },{backend,width,height});
        for(const f of frames){
            const comparison=compareRgba(depthFrame(f.stage),Uint8Array.from(f.rgba));
            console.log('GRAPHICS_M6_VISUAL_V1 '+JSON.stringify({...artifact,fixture:'emissive-depth-interior-3d-v1',stage:f.stage,backend,browser:engine,browserVersion:browser.version(),method:'actual raster buffer; center and clear corner patches exact',triangles:f.triangles,error:f.error,comparison}));
            assert.equal(f.triangles,f.stage==='far-only'?1:2);assert.equal(f.error,0);assert(comparison.passed,'Depth reference failed '+engine+' '+backend+' '+f.stage);
        }
    }
}
