import { useMemo,useRef,useState } from 'react';
import type { GraphicsViewport2D, Shape2D } from '@vyrnforge/graphics/2d';
import { Graphics2D } from '@vyrnforge/graphics/react/2d';
import { createVectorScene } from './vector-scene.js';

export function VectorStudio(){
    const {scene,camera,group,layer,clipPath,objects}=useMemo(createVectorScene,[]);
    const viewport=useRef<GraphicsViewport2D|null>(null);
    const [selection,setSelection]=useState<string|null>(null);
    const [clipping,setClipping]=useState(true);
    function select(node:Shape2D|null){viewport.current?.select(node);setSelection(node?.id??null);}
    return <section>
        <Graphics2D scene={scene} camera={camera} style={{height:420}}
            onReady={v=>{viewport.current=v}} onPick={hit=>select(hit?.node??null)} />
        {objects.map(node=><button key={node.id} aria-pressed={selection===node.id} onClick={()=>select(node)}>{node.id}</button>)}
        <label>Rotation <input type="range" min={-180} max={180} defaultValue={0}
            onChange={e=>{group.setRotation(Number(e.currentTarget.value)*Math.PI/180);viewport.current?.invalidate();}}/></label>
        <button aria-pressed={clipping} onClick={()=>{const enabled=!clipping;layer.setClip(enabled?clipPath:null);setClipping(enabled);viewport.current?.invalidate();}}>Clipping {clipping?'on':'off'}</button>
        <p role="status">{selection??'No selection'}</p>
    </section>;
}
