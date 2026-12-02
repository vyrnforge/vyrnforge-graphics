import {Camera3D,Geometry,GeometryLOD,GraphicsViewport3D,Mesh,PBRMaterial,Scene3D,SurfaceTexture} from '@vyrnforge/graphics/3d';
const host=document.getElementById('graphics-preview');
const stage=document.createElement('div');stage.style.height='320px';host.append(stage);
const scene=new Scene3D('model-lab'),camera=new Camera3D({eye:[0,1,5]});
const sphere=Geometry.sphere(24,32),box=Geometry.box(),texture=SurfaceTexture.procedural(64,42);
const mesh=scene.add(new Mesh('Model',sphere,new PBRMaterial({color:[.28,.65,.9],roughness:.35})));
const lod=new GeometryLOD([{minPixels:120,geometry:sphere},{minPixels:0,geometry:Geometry.sphere(8,12)}]);
const controls=document.createElement('div');controls.setAttribute('data-vf-flow','');controls.setAttribute('data-vf-flow-direction','inline');controls.setAttribute('data-vf-flow-wrap','wrap');controls.setAttribute('data-vf-flow-gap','sm');host.append(controls);
const status=document.createElement('p');status.setAttribute('role','status');status.textContent='No selection';
const stats=document.createElement('p');stats.setAttribute('data-graphics-stats','');host.append(status,stats);
const viewport=new GraphicsViewport3D(stage,{scene,camera,label:'Interactive 3D model',maxDpr:1.5,maxPixels:1000000,update:dt=>mesh.setRotation(0,mesh.rotation[1]+dt*.5,0),onError:e=>{status.textContent=String(e);}});
let last=0;
viewport.subscribe(s=>{const now=performance.now();if(now-last>250||viewport.mode==='demand'){last=now;stats.textContent=s.backend+' · '+s.triangles+' triangles · '+s.drawCalls+' draw calls · '+s.cpuMs.toFixed(2)+' ms CPU';}});
function select(label,choices,change){const wrapper=document.createElement('label'),control=document.createElement('select');control.setAttribute('data-vf-native-select','');wrapper.append(label+' ',control);for(const [value,text] of choices){const option=document.createElement('option');option.value=value;option.textContent=text;control.append(option);}control.onchange=()=>change(control.value);controls.append(wrapper);}
function button(label,action){const b=document.createElement('button');b.type='button';b.setAttribute('data-vf-button','');b.textContent=label;b.onclick=action;controls.append(b);return b;}
select('Renderer',[['auto','Auto'],['canvas','Canvas'],['webgl','WebGL 2']],v=>viewport.setBackend(v));
select('Geometry',[['sphere','Sphere'],['box','Box']],v=>{mesh.geometry=v==='box'?box:sphere;mesh.lod=v==='box'?undefined:lod;viewport.invalidate();});
select('Material',[['matte','Matte'],['metal','Metal'],['texture','Procedural texture']],v=>{mesh.material=new PBRMaterial({color:[.28,.65,.9],roughness:v==='metal'?.15:.65,metallic:v==='metal'?.85:0,texture:v==='texture'?texture:null});viewport.invalidate();});
button('Orbit camera',()=>{const [x,y,z]=camera.eye;camera.eye=[x*Math.cos(.35)+z*Math.sin(.35),y,z*Math.cos(.35)-x*Math.sin(.35)];viewport.invalidate();});
button('Rotate model',()=>{mesh.setRotation(0,mesh.rotation[1]+.35,0);viewport.invalidate();});
const play=button('Play rotation',()=>{const playing=viewport.mode!=='continuous';viewport.setMode(playing?'continuous':'demand');play.textContent=playing?'Pause rotation':'Play rotation';play.setAttribute('aria-pressed',String(playing));});play.setAttribute('aria-pressed','false');
function selectModel(node){viewport.select(node);status.textContent=node?node.id+' selected':'No selection';}
button('Select model',()=>selectModel(mesh));button('Clear selection',()=>selectModel(null));
stage.addEventListener('click',e=>{if(e.target===viewport.canvas)selectModel(viewport.pick(e.clientX,e.clientY)?.mesh??null);});
window.addEventListener('pagehide',e=>{if(!e.persisted)viewport.dispose();});
