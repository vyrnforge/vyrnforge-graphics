import {Component, StrictMode, useMemo} from 'react';
import type {ReactNode} from 'react';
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


// Isolated packed adapter tests; the primary StrictMode consumer is already unmounted.
class M5Boundary extends Component<{children:ReactNode},{failed:boolean}> {
    state={failed:false};
    static getDerivedStateFromError(){return {failed:true};}
    render(){return this.state.failed?<span data-m5-error="true">Adapter error</span>:this.props.children;}
}
async function runM5ReactContracts(){
    const wait=async(check:()=>boolean,label:string)=>{
        const end=performance.now()+5000;
        while(!check()){if(performance.now()>end)throw Error('Timed out: '+label);await new Promise(r=>setTimeout(r,16));}
    };
    const scene=new Scene2D(),camera=new Camera2D();scene.add(Shape2D.circle('marker',5));
    const container=document.createElement('div');document.body.append(container);
    const injected=new Error('M5 onReady');let caught:unknown,failed:GraphicsViewport2D|null=null;
    const root=createRoot(container,{onCaughtError:e=>{caught=e;}});
    let failure;
    try{
        root.render(<M5Boundary><Graphics2D scene={scene} camera={camera} backend="canvas" style={{width:32,height:16}}
            onReady={v=>{failed=v;throw injected;}}/></M5Boundary>);
        await wait(()=>!!container.querySelector('[data-m5-error]'),'onReady boundary');
        const v=failed as GraphicsViewport2D|null;
        failure={caught:caught===injected,disposed:v?.disposed===true,surfaceDetached:v?.surface.isConnected===false,surfaces:container.querySelectorAll('canvas,svg').length};
    }finally{root.unmount();container.remove();}
    const host=document.createElement('div');document.body.append(host);const secondRoot=createRoot(host),views:GraphicsViewport2D[]=[];let pick=0,limits;
    const ready=(v:GraphicsViewport2D)=>views.push(v);
    const props={scene,camera,backend:'canvas' as const,style:{width:32,height:16},onReady:ready};
    try{
        secondRoot.render(<Graphics2D {...props} maxPixels={16} onPick={()=>{pick+=100;}}/>);
        await wait(()=>!!views[0]?.stats,'first limits');
        const a=views[0],first=[a.stats!.width,a.stats!.height];
        secondRoot.render(<Graphics2D {...props} maxPixels={32} onPick={hit=>{if(hit)pick++;}}/>);
        await wait(()=>!!views[1]?.stats,'second limits');
        const b=views[1],rect=b.surface.getBoundingClientRect(),second=[b.stats!.width,b.stats!.height];
        b.surface.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2}));
        limits={distinct:a!==b,oldDisposed:a.disposed,oldDetached:!a.surface.isConnected,pick,first,second,surfaces:host.querySelectorAll('canvas,svg').length,terminal:-1,disposed:false};
        secondRoot.unmount();limits.terminal=host.querySelectorAll('canvas,svg').length;limits.disposed=b.disposed;
    }finally{secondRoot.unmount();host.remove();}
    return {failure,limits};
}
Object.assign(window,{runM5ReactContracts});
