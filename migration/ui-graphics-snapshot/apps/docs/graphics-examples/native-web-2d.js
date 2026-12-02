import {Scene2D,Shape2D,Camera2D,PathBuilder2D,linearGradient2D,GraphicsViewport2D} from '@vyrnforge/graphics/2d';
const host=document.getElementById('graphics-preview'),stage=document.createElement('div');stage.style.height='280px';host.append(stage);
const scene=new Scene2D(),camera=new Camera2D();
const path=new PathBuilder2D().moveTo(-85,25).cubicTo(-60,-100,40,80,85,-25).lineTo(85,55).lineTo(-85,55).close().build();
const shape=scene.add(Shape2D.path('Wave',path,{fill:linearGradient2D(-85,0,85,0,[{offset:0,color:'#38bba7'},{offset:1,color:'#5599ee'}]),stroke:'#c2f4ec',lineWidth:2}));
const viewport=new GraphicsViewport2D(stage,{scene,camera,backend:'canvas',label:'Interactive vector wave'});
const controls=document.createElement('div');controls.setAttribute('data-vf-flow','');controls.setAttribute('data-vf-flow-direction','inline');controls.setAttribute('data-vf-flow-wrap','wrap');controls.setAttribute('data-vf-flow-gap','sm');host.append(controls);
const label=document.createElement('label'),backend=document.createElement('select');backend.setAttribute('data-vf-native-select','');label.append('Renderer ',backend);
for(const [value,text] of [['canvas','Canvas'],['svg','SVG']]){const option=document.createElement('option');option.value=value;option.textContent=text;backend.append(option);}
backend.onchange=()=>{backend.value=viewport.setBackend(backend.value);};controls.append(label);
const status=document.createElement('p');status.setAttribute('role','status');status.textContent='No selection';host.append(status);
function button(label,action){const b=document.createElement('button');b.type='button';b.setAttribute('data-vf-button','');b.textContent=label;b.onclick=action;controls.append(b);}
function select(node){viewport.select(node);status.textContent=node?.id??'No selection';}
button('Rotate',()=>{shape.setRotation(shape.rotation+.25);viewport.invalidate();});
button('Zoom in',()=>{camera.setZoom(Math.min(3,camera.zoom*1.2));viewport.invalidate();});
button('Select wave',()=>select(shape));
button('Reset',()=>{shape.setRotation(0);camera.setZoom(1);select(null);});
stage.addEventListener('click',e=>{if(viewport.surface.contains(e.target))select(viewport.pick(e.clientX,e.clientY)?.node??null);});
window.addEventListener('pagehide',e=>{if(!e.persisted)viewport.dispose();});
