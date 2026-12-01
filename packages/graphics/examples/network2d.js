import { GraphicsViewport2D } from '../dist/2d/index.js';
import { createTopology } from './topology-scene.js';
const {scene,camera,nodes}=createTopology();
const host=document.querySelector('#stage'),status=document.querySelector('#status'),container=document.querySelector('#nodes');
const viewport=new GraphicsViewport2D(host,{scene,camera,label:'Network topology diagram'});
const buttons=new Map();
function select(node){
    viewport.select(node);status.textContent=node?'Selected: '+node.id:'No selection';
    for(const [n,b] of buttons)b.setAttribute('aria-pressed',String(n===node));
}
for(const node of nodes){
    const button=document.createElement('button');button.textContent=node.id;button.setAttribute('aria-pressed','false');
    button.onclick=()=>select(node);container.append(button);buttons.set(node,button);
}
function zoom(factor){camera.setZoom(Math.min(4,Math.max(.25,camera.zoom*factor)));viewport.invalidate();}
document.querySelector('#plus').onclick=()=>zoom(1.2);
document.querySelector('#minus').onclick=()=>zoom(1/1.2);
document.querySelector('#reset').onclick=()=>{camera.setPosition(0,0).setZoom(1);viewport.invalidate();};
host.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001));},{passive:false});
let drag=null;
host.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.target!==viewport.canvas)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};host.setPointerCapture(e.pointerId);
});
host.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(dx||dy){drag.moved=true;camera.setPosition(camera.x-dx/camera.zoom,camera.y-dy/camera.zoom);viewport.invalidate();}
    drag.x=e.clientX;drag.y=e.clientY;
});
host.addEventListener('pointerup',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.moved)select(viewport.pick(e.clientX,e.clientY)?.node??null);
    drag=null;
});
host.addEventListener('pointercancel',()=>{drag=null;});
window.addEventListener('pagehide',e=>{if(!e.persisted)viewport.dispose();});
