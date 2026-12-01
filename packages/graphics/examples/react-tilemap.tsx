import {useMemo,useRef,useState} from 'react';
import type {Backend2D,GraphicsViewport2D,TileHit2D} from '@vyrnforge/graphics/2d';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
import {createTileScene} from './tile-scene.js';

export function TilemapLab(){
    const {scene,camera,map,move,highlight}=useMemo(createTileScene,[]);
    const viewport=useRef<GraphicsViewport2D|null>(null);
    const [backend,setBackend]=useState<Backend2D>('canvas');
    const [tile,setTile]=useState<TileHit2D|null>(null);
    function select(next:TileHit2D|null){
        setTile(next);highlight(next);
        if(next)move(next.column,next.row);
        viewport.current?.invalidate();
    }
    function step(dx:number,dy:number){
        const column=Math.max(0,Math.min(map.geometry.columns-1,(tile?.column??7)+dx));
        const row=Math.max(0,Math.min(map.geometry.rows-1,(tile?.row??4)+dy));
        const index=map.geometry.tiles[row*map.geometry.columns+column];
        if(index>=0)select({column,row,index});
    }
    return <section>
        <label>Renderer <select value={backend} onChange={e=>setBackend(e.currentTarget.value==='svg'?'svg':'canvas')}>
            <option value="canvas">Canvas</option><option value="svg">SVG</option>
        </select></label>
        <Graphics2D scene={scene} camera={camera} backend={backend} style={{height:420}}
            onReady={v=>{viewport.current=v;}} onPick={hit=>select(hit?.tile??null)} />
        <button onClick={()=>step(0,-1)}>Up</button><button onClick={()=>step(-1,0)}>Left</button>
        <button onClick={()=>step(0,1)}>Down</button><button onClick={()=>step(1,0)}>Right</button>
        <button disabled={!tile} onClick={()=>{
            if(!tile)return;
            const index=(tile.index+1)%map.geometry.palette.length;
            map.setTile(tile.column,tile.row,index);select({...tile,index});
        }}>Cycle selected tile</button>
        <p role="status">{tile?'Column '+tile.column+', row '+tile.row:'No selection'}</p>
    </section>;
}
