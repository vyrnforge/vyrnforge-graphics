import {createElement} from 'react';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
import {Scene2D,Shape2D,Camera2D,type GraphicsViewport2D,type Backend2D,type Hit2D} from '@vyrnforge/graphics/2d';
import {wireReact} from './react-controller.js';
const make=()=>{const scene=new Scene2D('react-2d'),camera=new Camera2D();const marker=scene.add(Shape2D.circle('marker',24));return{scene,camera,marker};};
wireReact<ReturnType<typeof make>,Backend2D,GraphicsViewport2D,Hit2D>({
    make,render:({model,...props})=>createElement(Graphics2D,{scene:model.scene,camera:model.camera,...props}),
    mutate:m=>{m.marker.setPosition(32,0);},reset:m=>{m.marker.setPosition(0,0);},
    select:(v,m,selected)=>v.select(selected?m.marker:null),
    pick:(v,hit)=>{v.select(hit?.node??null);return hit?.node.id??null;}
});
