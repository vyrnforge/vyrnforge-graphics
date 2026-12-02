import {Scene3D,Mesh,Geometry,Camera3D,PBRMaterial,GraphicsViewport3D} from '@vyrnforge/graphics/3d';

/** Introductory degraded Canvas backend; no physical GPU claim. */
export function mountNative3D(host:HTMLElement,onError?:(error:unknown)=>void){
    const scene=new Scene3D('docs-3d');
    const mesh=scene.add(new Mesh('box',Geometry.box(),new PBRMaterial({color:[.2,.6,.9]})));
    const camera=new Camera3D({eye:[0,1,5]});
    const viewport=new GraphicsViewport3D(host,{scene,camera,backend:'canvas',mode:'demand',onError,label:'A blue box in a 3D scene'});
    viewport.invalidate();
    return {scene,camera,viewport,rotate(y:number){mesh.setRotation(0,y,0);viewport.invalidate();},
        dispose(){viewport.dispose();}};
}
