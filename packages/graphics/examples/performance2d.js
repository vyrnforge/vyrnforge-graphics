import {GraphicsViewport2D} from '../dist/2d/index.js';
import {createPerformanceScene} from './performance-scene.js';
const {scene,camera,index}=createPerformanceScene(),host=document.querySelector('#stage');
const viewport=new GraphicsViewport2D(host,{scene,camera,backend:'canvas',label:'Large grid and marker field'});
const output=document.querySelector('#stats');
viewport.subscribe(s=>{
    output.textContent=[
        s.backend.toUpperCase()+' · CPU submission '+s.cpuMs.toFixed(2)+' ms (not GPU timing)',
        'Visible shapes '+s.shapes+' / '+s.totalShapes+' · culled '+s.culled,
        'Candidate tiles '+s.tileCandidates+' / 65536 · occupied '+s.tiles+' · draw operations '+s.drawCalls,
        ...(s.backend==='svg'?['SVG shape subtrees: '+s.svgCreated+' new, '+s.svgReused+' reused, '+s.svgRemoved+' removed']:[])
    ].join('\n');
});
function pan(dx,dy){camera.setPosition(camera.x+dx/camera.zoom,camera.y+dy/camera.zoom);viewport.invalidate();}
for(const [id,x,y] of [['left',-120,0],['right',120,0],['up',0,-120],['down',0,120]])document.querySelector('#'+id).onclick=()=>pan(x,y);
document.querySelector('#zoom').oninput=e=>{camera.setZoom(Number(e.target.value)/100);viewport.invalidate();};
document.querySelector('#backend').onchange=e=>{e.target.value=viewport.setBackend(e.target.value);};
document.querySelector('#reset').onclick=()=>{camera.setPosition(0,0).setZoom(1.8);document.querySelector('#zoom').value='180';viewport.select(null);};
host.addEventListener('click',e=>{
    if(!viewport.surface.contains(e.target))return;
    const rect=viewport.surface.getBoundingClientRect(),stats={nodes:0,candidates:0};
    const hit=index.pick(camera,e.clientX-rect.left,e.clientY-rect.top,rect.width,rect.height,stats);
    viewport.select(hit?.node??null);
    document.querySelector('#selection').textContent=(hit?.node.id??'No selection')+' · '+stats.candidates+' indexed candidates · '+stats.nodes+' BVH nodes';
});
window.addEventListener('pagehide',e=>{if(!e.persisted)viewport.dispose();});
