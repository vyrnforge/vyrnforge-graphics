import {useMemo,useRef,useState,useEffect} from 'react';
import type {Backend2D,GraphicsViewport2D,ViewportStats2D} from '@vyrnforge/graphics/2d';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
import {createPerformanceScene} from './performance-scene.js';

export function PerformanceLab(){
    const {scene,camera}=useMemo(createPerformanceScene,[]);
    const viewport=useRef<GraphicsViewport2D|null>(null);
    const unsubscribe=useRef<(()=>void)|null>(null);
    const [backend,setBackend]=useState<Backend2D>('canvas');
    const [stats,setStats]=useState<Readonly<ViewportStats2D>|null>(null);
    // Demand-mode telemetry only; do not route real-time animation through React state.
    useEffect(()=>()=>{unsubscribe.current?.();unsubscribe.current=null;},[]);
    return <section>
        <label>Backend <select value={backend} onChange={e=>setBackend(e.currentTarget.value==='svg'?'svg':'canvas')}>
            <option value="canvas">Canvas</option><option value="svg">SVG</option>
        </select></label>
        <Graphics2D scene={scene} camera={camera} backend={backend} style={{height:420}}
            onReady={v=>{unsubscribe.current?.();viewport.current=v;unsubscribe.current=v.subscribe(setStats);}}
            onPick={(hit,v)=>v.select(hit?.node??null)}/>
        <button onClick={()=>{camera.setPosition(camera.x-100,camera.y);viewport.current?.invalidate();}}>Left</button>
        <button onClick={()=>{camera.setPosition(camera.x+100,camera.y);viewport.current?.invalidate();}}>Right</button>
        <button onClick={()=>{camera.setPosition(0,0);viewport.current?.invalidate();}}>Reset</button>
        <p role="status">{stats?stats.shapes+' visible shapes / '+stats.totalShapes+' · '+stats.tileCandidates+' candidate tiles · '+stats.drawCalls+' draw operations':'No render yet'}</p>
    </section>;
}
