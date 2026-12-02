import {Scene2D,Shape2D,Camera2D,GraphicsViewport2D} from '@vyrnforge/graphics/2d';

/** Host must have nonzero dimensions. Caller owns host and model. */
export function mountNative2D(host:HTMLElement,onError?:(error:unknown)=>void){
    const scene=new Scene2D('docs-2d');
    const marker=scene.add(Shape2D.circle('marker',24));
    const camera=new Camera2D();
    const viewport=new GraphicsViewport2D(host,{scene,camera,backend:'canvas',mode:'demand',onError,label:'A circle at the center of a 2D scene'});
    viewport.invalidate();
    return {scene,camera,viewport,move(x:number,y:number){marker.setPosition(x,y);viewport.invalidate();},
        dispose(){viewport.dispose();}};
}
