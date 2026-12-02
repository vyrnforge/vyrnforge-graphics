// Page-owned controls; each mount owns one native viewport and its subscription/listener.
export function wireNative({mount,mutate,reset,hit}){
    const $=id=>document.getElementById(id);
    const host=$('demo-host'),status=$('demo-status'),stats=$('demo-stats'),selection=$('demo-selection'),error=$('demo-error'),backend=$('demo-backend');
    const controls=['demo-backend','demo-mutate','demo-reset','demo-select','demo-clear','demo-unmount'].map($);
    let active=null;
    const setControls=mounted=>{$('demo-mount').disabled=mounted;for(const control of controls)control.disabled=!mounted;};
    const report=()=>{error.textContent='Renderer reported an error; check the effective backend.';};
    function showSelection(node){selection.textContent=node?'Selected: '+node.id:'No selection';}
    function setRequested(requested){
        const v=active.demo.viewport;
        status.dataset.requested=requested;
        status.dataset.effective=v.setBackend(requested);
        // Auto may keep the current renderer; still refresh status/stats on demand.
        v.invalidate();
        status.textContent='Mounted — requested '+requested+', effective '+v.backend;
    }
    function dispose(){
        const current=active;active=null;
        try{
            if(current){try{current.events.abort();}finally{try{current.unsubscribe();}finally{current.demo.dispose();}}}
        }finally{
            status.dataset.mounted='false';delete status.dataset.requested;delete status.dataset.effective;
            status.textContent='Unmounted';stats.textContent='No active renderer';stats.removeAttribute('data-frames');
            showSelection(null);setControls(false);
        }
    }
    function start(){
        if(active)return;
        error.textContent='';
        try{
            const demo=mount(host,report),events=new AbortController();
            active={demo,events,unsubscribe:()=>{}};
            const v=demo.viewport;
            let frames=0;
            active.unsubscribe=v.subscribe(s=>{
                if(active?.demo!==demo)return;
                status.dataset.effective=s.backend;
                status.textContent='Mounted — requested '+status.dataset.requested+', effective '+s.backend;
                stats.dataset.frames=String(++frames);
                stats.textContent='Draw calls: '+s.drawCalls+'; triangles: '+s.triangles+'; scoped resources: '+s.resources;
            });
            host.addEventListener('click',event=>{
                if(event.target!==v.canvas&&!v.canvas.contains(event.target))return;
                const node=hit(v.pick(event.clientX,event.clientY));v.select(node);showSelection(node);
            },{signal:events.signal});
            backend.value='canvas';status.dataset.mounted='true';setRequested('canvas');setControls(true);$('demo-unmount').focus();
        }catch{dispose();report();}
    }
    $('demo-mount').addEventListener('click',start);
    $('demo-unmount').addEventListener('click',()=>{dispose();$('demo-mount').focus();});
    backend.addEventListener('change',()=>{if(active)try{setRequested(backend.value);}catch{report();}});
    $('demo-mutate').addEventListener('click',()=>{if(active)mutate(active.demo);});
    $('demo-reset').addEventListener('click',()=>{if(active){reset(active.demo);active.demo.viewport.select(null);showSelection(null);backend.value='canvas';try{setRequested('canvas');}catch{report();}}});
    $('demo-select').addEventListener('click',()=>{if(active){const node=active.demo.scene.children[0];active.demo.viewport.select(node);showSelection(node);}});
    $('demo-clear').addEventListener('click',()=>{if(active){active.demo.viewport.select(null);showSelection(null);}});
    // Also dispose on history navigation; a restored page remains explicitly unmounted.
    window.addEventListener('pagehide',dispose);
    setControls(false);
}
