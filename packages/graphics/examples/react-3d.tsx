import { useMemo } from 'react';
import { Scene3D,Mesh,Geometry,Camera3D,PBRMaterial } from '@vyrnforge/graphics/3d';
import { Graphics3D } from '@vyrnforge/graphics/react/3d';

export function Model(){
    const {scene,camera,mesh}=useMemo(()=>{
        const scene=new Scene3D('scene');
        const mesh=scene.add(new Mesh('sphere',Geometry.sphere(16,24),new PBRMaterial({color:[.2,.6,.9],roughness:.4})));
        return {scene,camera:new Camera3D({eye:[0,1,5]}),mesh};
    },[]);
    return <Graphics3D scene={scene} camera={camera} style={{height:420}} mode="continuous"
        update={dt=>mesh.setRotation(0,mesh.rotation[1]+dt*.4,0)}
        onPick={(hit,v)=>v.select(hit?.mesh??null)}/>;
}
