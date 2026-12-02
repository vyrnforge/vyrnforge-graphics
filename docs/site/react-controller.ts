import {StrictMode,createElement,type ReactElement} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';

type Mode='demand'|'continuous';
type Stats={backend:string;drawCalls:number;triangles:number;resources:number};
type View={readonly disposed:boolean;readonly canvas:HTMLCanvasElement|SVGSVGElement;
    readonly backend:string;readonly mode:Mode;invalidate():void;subscribe(listener:(stats:Readonly<Stats>)=>void):()=>void};
type Props<M,B,V,H>={model:M;backend:B;mode:Mode;label:string;onReady:(v:V)=>void;
    onPick:(hit:H|null,v:V)=>void;update:(dt:number,v:V)=>void;onError:(error:unknown)=>void};
type Fixture<M,B extends string,V extends View,H>={
    make:()=>M;render:(props:Props<M,B,V,H>)=>ReactElement;mutate:(model:M)=>void;reset:(model:M)=>void;
    select:(v:V,model:M,selected:boolean)=>void;pick:(v:V,hit:H|null)=>string|null;
};

/** Page owns React root and model. Adapter alone owns native viewport disposal. */
export function wireReact<M,B extends string,V extends View,H>(fixture:Fixture<M,B,V,H>){
    const $=(id:string)=>document.getElementById(id)!;
    const host=$('demo-host'),status=$('demo-status'),stats=$('demo-stats'),selection=$('demo-selection'),error=$('demo-error');
    const backend=$('demo-backend') as HTMLSelectElement,mode=$('demo-mode') as HTMLSelectElement;
    const mountButton=$('demo-mount') as HTMLButtonElement;
    const controls=['demo-backend','demo-mode','demo-mutate','demo-reset','demo-select','demo-clear','demo-unmount','demo-replace','demo-label','demo-callback'].map(id=>$(id) as HTMLButtonElement|HTMLSelectElement);
    let root:Root|null=null,model:M|null=null,active:{view:V;unsubscribe:()=>void}|null=null;
    let ready=0,disposed=0,frames=0,picks=0,updates=0,revision=0,label=0;
    const setControls=(mounted:boolean)=>{mountButton.disabled=mounted;for(const control of controls)control.disabled=!mounted;};
    const report=(e:unknown)=>{error.textContent='Renderer or adapter error: '+(e instanceof Error?e.message:'unknown');};
    function show(){
        status.dataset.mounted=String(root!==null);
        status.dataset.ready=String(ready);status.dataset.disposed=String(disposed);
        status.dataset.picks=String(picks);status.dataset.updates=String(updates);status.dataset.callback=String(revision);
        if(active){
            status.dataset.effective=active.view.backend;status.dataset.requested=backend.value;status.dataset.mode=active.view.mode;
            status.textContent='Mounted — requested '+backend.value+', effective '+active.view.backend+'; '+active.view.mode;
        }else{
            delete status.dataset.effective;delete status.dataset.requested;delete status.dataset.mode;
            status.textContent='Unmounted';stats.textContent='No active renderer';stats.removeAttribute('data-frames');
        }
    }
    function retire(){
        const previous=active;active=null;
        if(!previous)return;
        previous.unsubscribe();
        // Inspect actual adapter-owned instance. Never manually dispose it.
        if(!previous.view.disposed||previous.view.canvas.isConnected){
            report(new Error('Adapter did not dispose the previous viewport'));return;
        }
        disposed++;
    }
    function readyView(view:V){
        retire();ready++;
        active={view,unsubscribe:view.subscribe(s=>{
            if(active?.view!==view)return;
            stats.dataset.frames=String(++frames);
            stats.textContent='Draw calls: '+s.drawCalls+'; triangles: '+s.triangles+'; scoped resources: '+s.resources;
            show();
        })};
        show();
    }
    function render(){
        if(!root||!model)return;
        const callbackRevision=revision;
        const element=fixture.render({model,backend:backend.value as B,mode:mode.value as Mode,label:'React graphics fixture '+label,
            onReady:readyView,onError:report,
            onPick:(hit,v)=>{picks++;const id=fixture.pick(v,hit);selection.textContent=id?'Selected: '+id:'No selection';status.dataset.lastPickCallback=String(callbackRevision);show();},
            update:(_dt,_v)=>{updates++;status.dataset.lastUpdateCallback=String(callbackRevision);show();}});
        flushSync(()=>root!.render(createElement(StrictMode,null,element)));
        // Same effective backend may not schedule a frame; explicit demand invalidation.
        active?.view.invalidate();show();
    }
    function stop(){
        const old=root;root=null;
        try{old?.unmount();}finally{retire();model=null;selection.textContent='No selection';setControls(false);show();}
    }
    function start(){
        if(root)return;
        error.textContent='';backend.value='canvas';mode.value='demand';label=0;revision=0;
        ready=disposed=frames=picks=updates=0;
        delete status.dataset.lastPickCallback;delete status.dataset.lastUpdateCallback;
        model=fixture.make();root=createRoot(host);setControls(true);
        try{render();$('demo-unmount').focus();}catch(e){report(e);stop();}
    }
    mountButton.addEventListener('click',start);
    $('demo-unmount').addEventListener('click',()=>{stop();mountButton.focus();});
    backend.addEventListener('change',render);mode.addEventListener('change',render);
    $('demo-mutate').addEventListener('click',()=>{if(model&&active){fixture.mutate(model);active.view.invalidate();}});
    $('demo-reset').addEventListener('click',()=>{if(model&&active){fixture.reset(model);fixture.select(active.view,model,false);selection.textContent='No selection';backend.value='canvas';mode.value='demand';render();}});
    $('demo-select').addEventListener('click',()=>{if(model&&active){fixture.select(active.view,model,true);selection.textContent='Selected fixture object';}});
    $('demo-clear').addEventListener('click',()=>{if(model&&active){fixture.select(active.view,model,false);selection.textContent='No selection';}});
    $('demo-replace').addEventListener('click',()=>{if(root){model=fixture.make();selection.textContent='No selection';render();}});
    $('demo-label').addEventListener('click',()=>{if(root){label++;selection.textContent='No selection';render();}});
    $('demo-callback').addEventListener('click',()=>{revision++;render();});
    window.addEventListener('pagehide',stop);
    setControls(false);show();
}
