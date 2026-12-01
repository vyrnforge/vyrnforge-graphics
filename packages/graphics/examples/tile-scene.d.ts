import type {Scene2D,Camera2D,TileMap2D,Sprite2D,Shape2D,TileHit2D} from '../dist/2d/index.js';
export function createTileScene():{
    scene:Scene2D;camera:Camera2D;map:TileMap2D;actor:Sprite2D;marker:Shape2D;
    move(column:number,row:number):boolean;highlight(tile:TileHit2D|null):void;
};
