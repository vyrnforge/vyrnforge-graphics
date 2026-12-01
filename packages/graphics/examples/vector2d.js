import { GraphicsViewport2D } from '../dist/2d/index.js';
import { createVectorScene } from './vector-scene.js';
const {scene,camera,group,layer,clipPath,objects}=createVectorScene();
const stage=document.querySelector('#stage'),status=document.querySelector('#status');
const viewport=new GraphicsViewport2D(stage,{scene,camera,label:'Vector art with a clipped gradient wave and circular halo'});
const buttons=new Map();
function select(node){
    viewport.select(node);
    status.textContent=node?'Selected: '+node.id:'No selection';
    for(const [shape,button] of buttons)button.setAttribute('aria-pressed',String(shape===node));
}
for(const shape of objects){
    const button=document.createElement('button');button.textContent=shape.id;button.setAttribute('aria-pressed','false');
    button.onclick=()=>select(shape);document.querySelector('#selection').append(button);buttons.set(shape,button);
}
stage.addEventListener('click',e=>{if(e.target===viewport.canvas)select(viewport.pick(e.clientX,e.clientY)?.node??null);});
const angle=document.querySelector('#angle'),zoom=document.querySelector('#zoom'),clip=document.querySelector('#clip');
angle.oninput=()=>{group.setRotation(Number(angle.value)*Math.PI/180);viewport.invalidate();};
zoom.oninput=()=>{camera.setZoom(Number(zoom.value)/100);viewport.invalidate();};
function setClip(enabled){layer.setClip(enabled?clipPath:null);clip.setAttribute('aria-pressed',String(enabled));clip.textContent=enabled?'Clipping on':'Clipping off';viewport.invalidate();}
clip.onclick=()=>setClip(!layer.clip);
document.querySelector('#reset').onclick=()=>{angle.value='0';zoom.value='100';group.setRotation(0);camera.setZoom(1);setClip(true);select(null);};
window.addEventListener('pagehide',e=>{if(!e.persisted)viewport.dispose();});
