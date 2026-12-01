import assert from 'node:assert/strict';
import {flatScene,referenceFrame,compareRgba} from './visual-reference.mjs';

// Test-owned deterministic reference, never a golden captured from the implementation.
export async function runVisualSmoke({page,browser,engine,artifact,launchOptions}){
    for(const backend of ['canvas2d','svg']){
        try{
            await page.evaluate(async({backend,width,height})=>{
                const {Scene2D,Shape2D,Camera2D,CanvasRenderer2D,SVGRenderer2D}=await import('/dist/2d/index.js');
                const surface=backend==='svg'?document.createElementNS('http://www.w3.org/2000/svg','svg'):document.createElement('canvas');
                surface.id='vf-visual-fixture';surface.style.cssText='display:block;width:'+width+'px;height:'+height+'px';
                document.body.append(surface);
                const scene=new Scene2D('visual',{background:'#0000ff'}),camera=new Camera2D();
                scene.add(Shape2D.rectangle('red',32,24,{fill:'#ff0000'})).setPosition(-8,0);
                const green=scene.add(Shape2D.rectangle('green',24,16,{fill:'#00ff00'})).setPosition(8,0);
                const renderer=backend==='svg'?new SVGRenderer2D(surface):new CanvasRenderer2D(surface);
                window.vfVisual={surface,scene,camera,green,renderer};
                renderer.resize(width,height,1);renderer.render(scene,camera);
            },{backend,width:flatScene.width,height:flatScene.height});
            for(const stage of ['green-front','red-front']){
                if(stage==='red-front')await page.evaluate(()=>{const v=window.vfVisual;v.green.setOrder(-1);v.renderer.render(v.scene,v.camera);});
                const png=await page.locator('#vf-visual-fixture').screenshot({scale:'css',animations:'disabled'});
                // Decode locally in browser, no screenshots or raw pixels uploaded or logged.
                const decoded=await page.evaluate(async base64=>{
                    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
                    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
                    try{
                        const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
                        const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
                        return {width:canvas.width,height:canvas.height,rgba:Array.from(ctx.getImageData(0,0,canvas.width,canvas.height).data),
                            userAgent:navigator.userAgent,dpr:devicePixelRatio};
                    }finally{image.close();}
                },png.toString('base64'));
                assert.equal(decoded.width,flatScene.width);assert.equal(decoded.height,flatScene.height);
                const comparison=compareRgba(referenceFrame(stage),Uint8Array.from(decoded.rgba));
                console.log('GRAPHICS_VISUAL_SMOKE_V1 '+JSON.stringify({...artifact,fixture:flatScene.id,stage,backend,browser:engine,browserVersion:browser.version(),
                    launchOptions,userAgent:decoded.userAgent,devicePixelRatio:decoded.dpr,method:'element screenshot CSS pixels; opaque interiors exact; predeclared edge mask',comparison}));
                assert(comparison.passed,'Opaque interior comparison failed: '+backend+' '+stage);
            }
        }finally{
            await page.evaluate(()=>{const v=window.vfVisual;if(v){try{v.renderer.dispose();}finally{v.surface.remove();delete window.vfVisual;}}});
        }
    }
}
