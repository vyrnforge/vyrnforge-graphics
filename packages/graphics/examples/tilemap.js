import { GraphicsViewport2D } from '../dist/2d/index.js';
import { createTileScene } from './tile-scene.js';
const {scene,camera,map,actor,move,highlight}=createTileScene();
const stage=document.querySelector('#stage'),status=document.querySelector('#status'),edit=document.querySelector('#edit');
const viewport=new GraphicsViewport2D(stage,{scene,camera,backend:'canvas',label:'Tilemap with a scout'});
let selected=null,column=7,row=4;
function select(tile){
    selected=tile;highlight(tile);edit.disabled=!tile;
    if(tile&&move(tile.column,tile.row)){column=tile.column;row=tile.row;}
    status.textContent=tile?'Selected column '+tile.column+', row '+tile.row+', palette '+tile.index:'No tile selected';
    viewport.invalidate();
}
stage.addEventListener('click',event=>{
    if(!viewport.surface.contains(event.target))return;
    const hit=viewport.pick(event.clientX,event.clientY);
    if(hit?.node===actor){status.textContent='Scout at column '+column+', row '+row;return;}
    select(hit?.tile??null);
});
for(const [id,dx,dy] of [['up',0,-1],['left',-1,0],['down',0,1],['right',1,0]]){
    document.querySelector('#'+id).onclick=()=>{
        const c=Math.min(map.geometry.columns-1,Math.max(0,column+dx)),r=Math.min(map.geometry.rows-1,Math.max(0,row+dy));
        const index=map.geometry.tiles[r*map.geometry.columns+c];
        if(index>=0)select({column:c,row:r,index});
    };
}
document.querySelector('#backend').onchange=event=>{event.target.value=viewport.setBackend(event.target.value);};
document.querySelector('#zoom').oninput=event=>{camera.setZoom(Number(event.target.value)/100);viewport.invalidate();};
edit.onclick=()=>{
    if(!selected)return;
    const index=(selected.index+1)%map.geometry.palette.length;
    map.setTile(selected.column,selected.row,index);select({...selected,index});
};
viewport.subscribe(stats=>{document.querySelector('#stats').textContent=stats.backend.toUpperCase()+' · '+stats.tiles+' visible occupied cells · '+stats.drawCalls+' draw operations';});
window.addEventListener('pagehide',e=>{if(!e.persisted)viewport.dispose();});
