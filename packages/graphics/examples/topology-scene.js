import { Scene2D,Shape2D,Camera2D } from '../dist/2d/index.js';

export function createTopology(){
    const scene=new Scene2D('network',{background:'#101c29'});
    const points=[['Gateway',0,0],['API',-160,-95],['Identity',160,-95],['Storage',-160,95],['Analytics',160,95]];
    for(const [id,x,y] of points.slice(1)){
        scene.add(Shape2D.polyline('link-'+id,[[0,0],[x,y]],{stroke:'#536c84',lineWidth:2})).pickable=false;
    }
    const colors=['#298b78','#235b8c','#7b639e','#986d38','#287a87'];
    const nodes=points.map(([id,x,y],i)=>scene.add(Shape2D.rectangle(id,i?104:120,56,{fill:colors[i],stroke:'#a4c9d8',lineWidth:1.5})).setPosition(x,y));
    return {scene,camera:new Camera2D(),nodes};
}
