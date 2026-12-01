import {Scene2D,Layer2D,Shape2D,Camera2D,TileMap2D,SceneIndex2D} from '../dist/2d/index.js';

export function createPerformanceScene(){
    const scene=new Scene2D('performance',{background:'#101d2b'}),camera=new Camera2D({zoom:1.8});
    const terrain=scene.add(new Layer2D('terrain',0)),objects=scene.add(new Layer2D('objects',10));
    const tiles=Int32Array.from({length:65536},(_,i)=>{
        const x=i%256,y=i>>8;
        return x%32===0||y%32===0?2:((x>>4)+(y>>4))%2;
    });
    terrain.add(new TileMap2D('terrain-map',{columns:256,rows:256,tileWidth:16,tiles,
        palette:[{type:'color',color:'#284c46'},{type:'color',color:'#315c50'},{type:'color',color:'#a18b62'}]}));
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
        objects.add(Shape2D.circle('marker-'+x+'-'+y,5,{fill:'#79d7cd'})).setPosition(x*64-2016,y*64-2016);
    }
    return {scene,camera,index:new SceneIndex2D(scene)};
}
