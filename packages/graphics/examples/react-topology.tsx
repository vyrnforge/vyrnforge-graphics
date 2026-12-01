import { useMemo,useRef,useState } from 'react';
import type { GraphicsViewport2D,Shape2D } from '@vyrnforge/graphics/2d';
import { Graphics2D } from '@vyrnforge/graphics/react/2d';
import { createTopology } from './topology-scene.js';

export function Topology(){
    const {scene,camera,nodes}=useMemo(createTopology,[]);
    const viewport=useRef<GraphicsViewport2D|null>(null);
    const [selection,setSelection]=useState<string|null>(null);
    function select(node:Shape2D|null){viewport.current?.select(node);setSelection(node?.id??null);}
    return <section>
        <Graphics2D scene={scene} camera={camera} style={{height:420}}
            onReady={v=>{viewport.current=v}} onPick={hit=>select(hit?.node??null)} />
        {nodes.map(n=><button key={n.id} aria-pressed={selection===n.id} onClick={()=>select(n)}>{n.id}</button>)}
        <p role="status">{selection??'No selection'}</p>
    </section>;
}
