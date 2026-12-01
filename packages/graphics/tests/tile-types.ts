import {Layer2D,Scene2D,Sprite2D,TileMap2D,Camera2D,GraphicsViewport2D,type Backend2D} from '@vyrnforge/graphics/2d';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
const scene=new Scene2D(),layer=scene.add(new Layer2D('units',10));
layer.add(new Sprite2D('sprite','icon.png',24,24,{smoothing:false}));
const map=scene.add(new TileMap2D('map',{columns:2,rows:1,tileWidth:20,tiles:[0,-1],palette:[{type:'color',color:'red'}]}));
map.setTile(1,0,0);
const backend:Backend2D='svg',camera=new Camera2D();
Graphics2D({scene,camera,backend,onPick:(hit,v)=>{if(hit?.tile)map.setTile(hit.tile.column,hit.tile.row,0);v.invalidate();}});
declare const host:HTMLElement;
const v=new GraphicsViewport2D(host,{scene,camera,backend});
v.setBackend('canvas');
// @ts-expect-error 2D does not have a WebGL backend
v.setBackend('webgl');
// @ts-expect-error tile indices must be numeric
map.setTile(0,0,'red');
