import {StrictMode,createElement as h,version} from 'react';
import {createRoot} from 'react-dom/client';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
import {Graphics3D} from '@vyrnforge/graphics/react/3d';
import {Scene2D,Shape2D,Camera2D} from '@vyrnforge/graphics/2d';
import {Scene3D,Geometry,Mesh,Camera3D} from '@vyrnforge/graphics/3d';
const scene2=new Scene2D(),camera2=new Camera2D(),scene3=new Scene3D('root'),camera3=new Camera3D({eye:[0,0,5]});
scene2.add(Shape2D.circle('marker',20));scene3.add(new Mesh('box',Geometry.box()));
const fixture={version,view2:null,view3:null,picks:0,instances:[]};
const root=createRoot(document.getElementById('root'));
const render=backend=>root.render(h(StrictMode,null,
    h(Graphics2D,{scene:scene2,camera:camera2,backend,label:'React 18 2D',style:{width:160,height:120},
        onReady:v=>{fixture.view2=v;fixture.instances.push(v);},onPick:hit=>{if(hit)fixture.picks++;}}),
    h(Graphics3D,{scene:scene3,camera:camera3,backend:'canvas',label:'React 18 3D',style:{width:160,height:120},
        onReady:v=>{fixture.view3=v;fixture.instances.push(v);}})));
Object.assign(window,{fixture,switchBackend:render,unmountFixture:()=>root.unmount()});render('canvas');
