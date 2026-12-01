import { Scene2D,Layer2D,Shape2D,Sprite2D,TileMap2D,Camera2D } from '../dist/2d/index.js';

// Original 16x16 procedural pixel character, embedded raster; no external requests.
const avatar='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAeUlEQVR4nGNgGGjAiE3w04GK/9jE+Rw6MNQz4TJZPXUXVjbVXYAhkHnjDFbNMDBdwwRFD04vEAtQDDCJqfh/umUNTsWnW9YwmMSgeo+6LqCaAYrnWOB4uoYJI4wd5hVBfRewIHPOLIHEc5hXBM6ohKmhmgsoNoBiAACDKSM+5EPOrgAAAABJRU5ErkJggg==';

export function createTileScene(){
    const scene=new Scene2D('tile-lab',{background:'#101d2b'});
    const camera=new Camera2D();
    // Deliberately add in reverse display order.
    const overlay=scene.add(new Layer2D('overlay',20));
    const units=scene.add(new Layer2D('units',10));
    const terrain=scene.add(new Layer2D('terrain',0));
    const columns=14,rows=10,size=28;
    const tiles=Array.from({length:columns*rows},(_,i)=>{
        const x=i%columns,y=Math.floor(i/columns);
        if((x===0||x===columns-1)&&(y===0||y===rows-1))return -1;
        if(y===4||x===7)return 2;
        if(x<4&&y<3)return 3;
        return (x+y)%2;
    });
    const map=terrain.add(new TileMap2D('Terrain',{
        columns,rows,tileWidth:size,tiles,
        palette:[{type:'color',color:'#315e4d'},{type:'color',color:'#386954'},
            {type:'color',color:'#aa8e62'},{type:'color',color:'#2d6886'}]
    }));
    const actor=units.add(new Sprite2D('Scout',avatar,36,36,{smoothing:false}));
    function move(column,row){
        const x=Math.min(columns-1,Math.max(0,Math.trunc(column)));
        const y=Math.min(rows-1,Math.max(0,Math.trunc(row)));
        if(map.geometry.tiles[y*columns+x]<0)return false;
        actor.setPosition((x+.5)*size-columns*size/2,(y+.5)*size-rows*size/2);
        return true;
    }
    move(7,4);
    const marker=overlay.add(Shape2D.rectangle('Grid focus',size-2,size-2,{fill:null,stroke:'#f5d68c',lineWidth:2}));
    marker.pickable=false;marker.visible=false;
    function highlight(tile){
        marker.visible=!!tile;
        if(tile)marker.setPosition((tile.column+.5)*size-columns*size/2,(tile.row+.5)*size-rows*size/2);
    }
    return {scene,camera,map,actor,marker,move,highlight};
}
