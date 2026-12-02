import {createElement} from 'react';
import {Graphics3D} from '@vyrnforge/graphics/react/3d';
import {Scene3D,Mesh,Geometry,Camera3D,PBRMaterial,type GraphicsViewport3D,type BackendPreference,type Hit} from '@vyrnforge/graphics/3d';
import {wireReact} from './react-controller.js';
const make=()=>{const scene=new Scene3D('react-3d'),camera=new Camera3D({eye:[0,1,5]});const mesh=scene.add(new Mesh('box',Geometry.box(),new PBRMaterial({color:[.2,.6,.9]})));return{scene,camera,mesh};};
wireReact<ReturnType<typeof make>,BackendPreference,GraphicsViewport3D,Hit>({
    make,render:({model,...props})=>createElement(Graphics3D,{scene:model.scene,camera:model.camera,...props}),
    mutate:m=>{m.mesh.setRotation(0,.65,0);},reset:m=>{m.mesh.setRotation(0,0,0);},
    select:(v,m,selected)=>v.select(selected?m.mesh:null),
    pick:(v,hit)=>{v.select(hit?.mesh??null);return hit?.mesh.id??null;}
});
