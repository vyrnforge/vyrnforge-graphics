import { SceneNode, Geometry, Mesh, Camera3D, PBRMaterial, GraphicsViewport, detectCapabilities } from '../src/index.js';
const $ = id => document.getElementById(id);
const scene = new SceneNode('assembly');
const pivot = scene.add(new SceneNode('rotating assembly'));
const camera = new Camera3D({ eye: [8, 5, 12], target: [0, .6, 0] });
const sphere = Geometry.sphere(16, 24), box = Geometry.box();
const materials = [new PBRMaterial({color:[.94,.65,.25], metallic:.95, roughness:.24}),new PBRMaterial({color:[.16,.70,.65], roughness:.28}),new PBRMaterial({color:[.61,.73,.84], metallic:.9, roughness:.38}),new PBRMaterial({color:[.92,.42,.22], emission:.8, roughness:.34})];
const platform = scene.add(new Mesh('Foundation',box,new PBRMaterial({color:[.19,.25,.32],roughness:.85}))).setScale(8,.25,8).setPosition(0,-.13,0);
platform.pickable = false;
const central = pivot.add(new Mesh('Central rotor',box,materials[2])).setPosition(0,.65,0).setScale(1.6,1.3,1.6);
const selectable = [central];
for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const p=pivot.add(new Mesh(`Pedestal ${i+1}`,box,materials[2])).setPosition(2.6*Math.cos(a),.23,2.6*Math.sin(a)).setScale(.9,.46,.9);
    p.pickable=false;
    const b=pivot.add(new Mesh(`Sample ${i+1}`,sphere,materials[i%4])).setPosition(2.6*Math.cos(a),1.04,2.6*Math.sin(a)).setScale(.67);
    selectable.push(b);
}
for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4;
    const b=pivot.add(new Mesh(`Indicator ${i+1}`,box,materials[3])).setPosition(1.35*Math.cos(a),.45,1.35*Math.sin(a)).setScale(.32,.9,.32);
    selectable.push(b);
}
const objects = new Map(selectable.map(n=>[n.id,n]));
$('objects').append(new Option('No selection',''));
for(const n of selectable) $('objects').append(new Option(n.id,n.id));
let angle=34, elevation=.38, distance=12, viewport=null, animated=false, frames=0, chosen=null;
const capabilities=detectCapabilities();
function cameraUpdate(){const a=angle*Math.PI/180;camera.eye=[distance*Math.cos(elevation)*Math.sin(a),.6+distance*Math.sin(elevation),distance*Math.cos(elevation)*Math.cos(a)];$('angle').value=angle;viewport?.invalidate();}
function pickObject(mesh){chosen=mesh;viewport?.select(mesh);$('objects').value=mesh?.id??'';$('selected').textContent=mesh?.id??'None';}
function mount(){
    viewport=new GraphicsViewport($('stage'),{scene,camera,capabilities,backend:$('backend').value,maxDpr:Number($('scale').value),mode:animated?'continuous':'demand',label:'Procedural assembly with metallic material samples',update(dt){pivot.rotation[1]+=dt*.32;},onError(error){$('status').textContent=`Renderer notice: ${error.message??error}`;}});
    viewport.select(chosen);
    viewport.subscribe(s=>{frames++;$('frames').textContent=frames;$('actual').textContent=s.backend==='canvas'?'Canvas 2D':'WebGL 2';$('calls').textContent=s.drawCalls.toLocaleString();$('triangles').textContent=s.triangles.toLocaleString();$('ms').textContent=s.cpuMs.toFixed(1)+' ms';$('res').textContent=`${s.width} × ${s.height}`;});
    $('mount').textContent='Unmount viewport';
    $('status').textContent=capabilities.webgl2?(capabilities.software?'Software GPU detected; Auto prefers Canvas.':'WebGL 2 available; HDR capability is provisional.'):'WebGL 2 unavailable; Canvas fallback active.';
}
function unmount(){viewport?.dispose();viewport=null;$('mount').textContent='Mount viewport';$('actual').textContent='Unmounted';$('status').textContent='Viewport disposed. Scene data retained.';}
function togglePlay(){animated=!animated;viewport?.setMode(animated?'continuous':'demand');$('play').textContent=animated?'Pause rotation':'Play rotation';}
$('mount').onclick=()=>viewport?unmount():mount();$('play').onclick=togglePlay;$('backend').onchange=()=>viewport?.setBackend($('backend').value);$('scale').onchange=()=>{if(viewport){unmount();mount();}};$('objects').onchange=()=>pickObject(objects.get($('objects').value)??null);
$('angle').oninput=()=>{angle=Number($('angle').value);cameraUpdate();};$('reset').onclick=()=>{angle=34;elevation=.38;distance=12;cameraUpdate();};
const stage=$('stage');let drag=null;
stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY};stage.setPointerCapture(e.pointerId);});
stage.addEventListener('pointermove',e=>{if(!drag)return;angle=((angle+(e.clientX-drag.x)*.35+180)%360+360)%360-180;elevation=Math.max(.08,Math.min(1.35,elevation+(e.clientY-drag.y)*.004));drag.x=e.clientX;drag.y=e.clientY;cameraUpdate();});
stage.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.ox,e.clientY-drag.oy)<5)pickObject(viewport?.pick(e.clientX,e.clientY)?.mesh??null);drag=null;});stage.addEventListener('pointercancel',()=>drag=null);
stage.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(5,Math.min(28,distance*Math.exp(e.deltaY*.001)));cameraUpdate();},{passive:false});
stage.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')angle-=5;if(e.key==='ArrowRight')angle+=5;angle=((angle+180)%360+360)%360-180;if(e.key==='ArrowUp')elevation=Math.min(1.35,elevation+.05);if(e.key==='ArrowDown')elevation=Math.max(.08,elevation-.05);if(e.key==='+')distance=Math.max(5,distance-.5);if(e.key==='-')distance=Math.min(28,distance+.5);cameraUpdate();});
cameraUpdate();mount();
