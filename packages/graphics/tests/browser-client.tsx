import {StrictMode, useMemo} from 'react';
import {createRoot} from 'react-dom/client';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
import {Graphics3D} from '@vyrnforge/graphics/react/3d';
import {Scene2D,Shape2D,Camera2D} from '@vyrnforge/graphics/2d';
import type {GraphicsViewport2D} from '@vyrnforge/graphics/2d';
import {Scene3D,Mesh,Geometry,Camera3D,PBRMaterial,GeometryLOD} from '@vyrnforge/graphics/3d';
import type {GraphicsViewport3D} from '@vyrnforge/graphics/3d';
const host=document.getElementById('root')!;
const root=createRoot(host);
const state={view2:null as GraphicsViewport2D|null,view3:null as GraphicsViewport3D|null,instances:[] as (GraphicsViewport2D|GraphicsViewport3D)[],picks:0};
function Demo({backend}:{backend:'canvas'|'svg'}){
    const model=useMemo(()=>{
        const s2=new Scene2D(),c2=new Camera2D();
        s2.add(Shape2D.circle('circle',40,{fill:'#4bd1af'}));
        const s3=new Scene3D('root'),c3=new Camera3D({eye:[0,0,6]});
        const hi=Geometry.sphere(24,32),lo=Geometry.sphere(8,12),mat=new PBRMaterial({color:[.3,.7,.9]});
        const mesh=s3.add(new Mesh('sphere',hi,mat));
        mesh.lod=new GeometryLOD([{minPixels:200,geometry:hi},{minPixels:0,geometry:lo}]);
        return {s2,c2,s3,c3};
    },[]);
    return <>
        <Graphics2D scene={model.s2} camera={model.c2} backend={backend} style={{width:320,height:240}}
            label="2D graphic" onReady={v=>{state.view2=v;state.instances.push(v);}} onPick={(hit,v)=>{if(hit)state.picks++;v.select(hit?.node??null);}}/>
        <Graphics3D scene={model.s3} camera={model.c3} backend="canvas" style={{width:320,height:240}}
            label="3D graphic" onReady={v=>{state.view3=v;state.instances.push(v);}}/>
    </>;
}
Object.assign(window,{graphicsTest:state,renderGraphics:(backend:'canvas'|'svg')=>root.render(<StrictMode><Demo backend={backend}/></StrictMode>),disposeGraphics:()=>root.unmount()});
root.render(<StrictMode><Demo backend="canvas"/></StrictMode>);
