import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { Scene2D, Layer2D, Shape2D, Camera2D, PathBuilder2D, linearGradient2D, TileMap2D } from '@vyrnforge/graphics/2d';
import type { Backend2D, GraphicsViewport2D, ViewportStats2D } from '@vyrnforge/graphics/2d';
import { Graphics2D } from '@vyrnforge/graphics/react/2d';
import { StudioInspector, StudioWorkspace } from './studio-workspace';
import { StudioDeveloperTools } from './studio-developer-tools';
import { appendStudioEvent, boundedNumber } from './studio-foundation';
import type { StudioEvent } from './studio-foundation';
import { defaultVector, vectorPresets, vectorSource, tileValue } from './react-2d-config';
import type { VectorConfig, ShapeKind } from './react-2d-config';

function Range({label,value,min,max,step,change}: {label:string;value:number;min:number;max:number;step:number;change:(value:number)=>void}) {
  return <label className="studio-field"><span>{label}: {Number(value.toFixed(2))}</span>
    <input type="range" aria-label={label} value={value} min={min} max={max} step={step}
      onChange={e=>change(boundedNumber(e.currentTarget.valueAsNumber,value,min,max))}/></label>;
}

function VectorLab() {
  const model=useMemo(()=>{
    const scene=new Scene2D('vector-lab'), camera=new Camera2D();
    const layer=scene.add(new Layer2D('Artwork',0)), annotation=scene.add(new Layer2D('Annotation',1));
    const wave=new PathBuilder2D().moveTo(-85,25).cubicTo(-60,-100,40,80,85,-25).lineTo(85,55).lineTo(-85,55).close().build();
    const shape=layer.add(Shape2D.path('Wave',wave));
    const marker=annotation.add(Shape2D.circle('Marker',35,{fill:'#e5a34e',stroke:'#fff0cf',lineWidth:2})).setPosition(45,10);
    annotation.visible=false;
    return {scene,camera,layer,annotation,shape,marker,wave};
  },[]);
  const viewport=useRef<GraphicsViewport2D|null>(null), unsubscribe=useRef<(()=>void)|null>(null);
  const [config,setConfig]=useState(defaultVector);
  const [preset,setPreset]=useState('Vector path'),[appearance,setAppearance]=useState('light');
  const [selection,setSelection]=useState('No selection');
  const [stats,setStats]=useState<Readonly<ViewportStats2D>|null>(null);
  const [events,setEvents]=useState<StudioEvent[]>([]),[error,setError]=useState('');
  const source=useMemo(()=>vectorSource(config),[config]);
  const mapGeometry=useMemo(()=>new TileMap2D('tiles',{
    columns:config.mapSize,rows:config.mapSize,tileWidth:16,
    palette:[{type:'color',color:config.color},{type:'color',color:config.accent}],
    tiles:Array.from({length:config.mapSize*config.mapSize},(_,i)=>tileValue(i,config.mapSize)),
  }).geometry,[config.mapSize,config.color,config.accent]);
  function report(message:string){setEvents(old=>appendStudioEvent(old,message));}
  function patch(values:Partial<VectorConfig>){setConfig(old=>({...old,...values}));setPreset('Custom');}
  function select(node:Shape2D|null){viewport.current?.select(node);setSelection(node?.id??'No selection');report(node?node.id+' selected':'Selection cleared');}
  function restore(label:string){
    const next=vectorPresets.find(item=>item.label===label);if(!next)return;
    setConfig(next.create());setPreset(label);setSelection('No selection');viewport.current?.select(null);setError('');
    setEvents([{id:1,message:'Loaded '+label}]);
  }
  useEffect(()=>{
    const s=model.shape;
    s.geometry=config.kind==='wave'?model.wave:config.kind==='rectangle'?{type:'rect',width:170,height:110}:config.kind==='circle'?{type:'circle',radius:60}:mapGeometry;
    s.fill=config.kind==='tilemap'?null:config.gradient?linearGradient2D(-85,0,85,0,[{offset:0,color:config.color},{offset:1,color:config.accent}]):config.color;
    s.stroke=config.kind==='tilemap'?null:config.stroke;s.lineWidth=config.lineWidth;
    viewport.current?.invalidate();
  },[model,config.kind,config.gradient,config.color,config.accent,config.stroke,config.lineWidth,mapGeometry]);
  useEffect(()=>{
    model.shape.setPosition(config.x,config.y).setRotation(config.rotation).setScale(config.scale);
    model.shape.opacity=config.opacity;model.layer.setOrder(config.foreground?2:0);model.annotation.visible=config.overlay;
    viewport.current?.invalidate();
  },[model,config.x,config.y,config.rotation,config.scale,config.opacity,config.foreground,config.overlay]);
  useEffect(()=>{
    model.camera.setPosition(config.panX,config.panY).setZoom(config.zoom);viewport.current?.invalidate();
  },[model,config.panX,config.panY,config.zoom]);
  useEffect(()=>{document.documentElement.setAttribute('data-vf-theme',appearance);},[appearance]);
  useEffect(()=>()=>{unsubscribe.current?.();unsubscribe.current=null;viewport.current=null;},[]);
  const toolbar=<Flow gap="sm" style={{marginBlockEnd:'var(--vf-space-sm)'}}>
    <Text as="h2" variant="heading-md">2D Playground Studio</Text>
    <Text as="p" variant="body-sm">Explore vector shapes, layer order and real tilemap workload in Canvas and SVG.</Text>
    <Flow direction="inline" wrap="wrap" align="center" gap="sm">
      <label>Preset <NativeSelect value={preset} onChange={e=>restore(e.currentTarget.value)}>{vectorPresets.map(item=><option key={item.label}>{item.label}</option>)}<option disabled value="Custom">Custom</option></NativeSelect></label>
    <label className="studio-field">Renderer <NativeSelect value={config.backend} onChange={e=>{const backend=e.currentTarget.value as Backend2D;patch({backend});report('Requested '+backend);}}><option value="canvas">Canvas</option><option value="svg">SVG</option><option value="auto">Auto</option></NativeSelect></label>
      <Button size="sm" aria-pressed={config.playing} onClick={()=>{patch({playing:!config.playing});report(config.playing?'Playback paused':'Playback started');}}>{config.playing?'Pause rotation':'Play rotation'}</Button>
      <Button size="sm" variant="secondary" onClick={()=>restore('Vector path')}>Reset studio</Button>
      <label>Appearance <NativeSelect value={appearance} onChange={e=>setAppearance(e.currentTarget.value==='dark'?'dark':'light')}><option value="light">Light</option><option value="dark">Dark</option></NativeSelect></label>
    </Flow>
  </Flow>;
  const scene=<Flow gap="sm">
    <Text as="p" variant="body-sm">Scene2D / Camera2D</Text>
    <Button size="sm" variant={selection==='Wave'?'primary':'secondary'} aria-pressed={selection==='Wave'} onClick={()=>select(model.shape)}>Select wave</Button>
    {config.overlay&&<Button size="sm" variant={selection==='Marker'?'primary':'secondary'} aria-pressed={selection==='Marker'} onClick={()=>select(model.marker)}>Select marker</Button>}
    <Button size="sm" variant="secondary" onClick={()=>{if(selection==='Marker')select(null);patch({overlay:!config.overlay});report(config.overlay?'Removed annotation':'Added annotation');}}>{config.overlay?'Remove annotation':'Add annotation'}</Button>
    <Button size="sm" variant="secondary" onClick={()=>select(null)}>Clear selection</Button>
    <Text as="p" role="status">{selection}</Text>
  </Flow>;
  const preview=<Flow gap="sm">
    <Graphics2D scene={model.scene} camera={model.camera} backend={config.backend} mode={config.playing?'continuous':'demand'}
      label="Interactive vector wave" style={{height:420}} maxDpr={1.5} maxPixels={1000000}
      onReady={v=>{unsubscribe.current?.();viewport.current=v;let last=-Infinity;unsubscribe.current=v.subscribe(next=>{const now=performance.now();if(now-last>250||v.mode==='demand'){last=now;setStats(next);}});v.invalidate();}}
      onPick={(hit,v)=>{v.select(hit?.node??null);setSelection(hit?.node.id??'No selection');report(hit?.tile?'Tile '+hit.tile.column+', '+hit.tile.row+' picked':hit?hit.node.id+' picked':'No object picked');}}
      update={dt=>{model.shape.setRotation(model.shape.rotation+dt*.4);}} onError={e=>setError(String(e))}/>
    <Text as="p" data-graphics-stats>{stats?stats.backend+' · '+stats.shapes+' shapes · '+stats.drawCalls+' draw calls · '+stats.cpuMs.toFixed(2)+' ms CPU':'Initializing renderer'}</Text>
    {error&&<Text as="p" role="alert">{error}</Text>}
    <Flow direction="inline" wrap="wrap" gap="sm"><Button size="sm" variant="secondary" onClick={()=>patch({rotation:(config.rotation+.25)%(Math.PI*2)})}>Rotate</Button><Button size="sm" variant="secondary" onClick={()=>patch({zoom:Math.min(3,config.zoom*1.2)})}>Zoom in</Button></Flow>
    <Text as="p" variant="body-sm">Requested renderer: {config.backend}; actual: {stats?.backend??'initializing'}. Inspector edits the artwork; the marker is an independent fixed annotation.</Text>
  </Flow>;
  const inspector=<StudioInspector sections={[
    {label:'Geometry',content:<>
    <label className="studio-field">Geometry <NativeSelect value={config.kind} onChange={e=>patch({kind:e.currentTarget.value as ShapeKind})}><option value="wave">Vector path</option><option value="rectangle">Rectangle</option><option value="circle">Circle</option><option value="tilemap">Tilemap</option></NativeSelect></label>
{config.kind==='tilemap'?<label className="studio-field">Map size <NativeSelect value={String(config.mapSize)} onChange={e=>patch({mapSize:Number(e.currentTarget.value) as VectorConfig['mapSize']})}><option value="16">16 × 16</option><option value="64">64 × 64</option><option value="256">256 × 256</option></NativeSelect></label>:null}
    <Range label="Opacity" value={config.opacity} min={.1} max={1} step={.05} change={opacity=>patch({opacity})}/>
    <Range label="Position X" value={config.x} min={-100} max={100} step={5} change={x=>patch({x})}/>
    <Range label="Position Y" value={config.y} min={-100} max={100} step={5} change={y=>patch({y})}/>
    <Range label="Scale" value={config.scale} min={.25} max={2} step={.05} change={scale=>patch({scale})}/>
    <Range label="Rotation" value={config.rotation} min={0} max={Math.PI*2} step={.05} change={rotation=>patch({rotation})}/>
    <label><input type="checkbox" checked={config.foreground} onChange={e=>patch({foreground:e.currentTarget.checked})}/> Artwork above annotation</label>
    </>},
    {label:'Paint',content:<>
    <label className="studio-field">Fill / palette A <input type="color" value={config.color} onChange={e=>patch({color:e.currentTarget.value})}/></label>
    <label className="studio-field">Gradient / palette B <input type="color" value={config.accent} onChange={e=>patch({accent:e.currentTarget.value})}/></label>
    {config.kind==='tilemap'?null:<>
      <label><input type="checkbox" checked={config.gradient} onChange={e=>patch({gradient:e.currentTarget.checked})}/> Gradient fill</label>
      <label className="studio-field">Stroke <input type="color" value={config.stroke} onChange={e=>patch({stroke:e.currentTarget.value})}/></label>
      <Range label="Stroke width" value={config.lineWidth} min={0} max={10} step={1} change={lineWidth=>patch({lineWidth})}/>
    </>}
    </>},
    {label:'Camera',content:<>
    <Range label="Zoom" value={config.zoom} min={.25} max={3} step={.05} change={zoom=>patch({zoom})}/>
    <Range label="Pan X" value={config.panX} min={-200} max={200} step={10} change={panX=>patch({panX})}/>
    <Range label="Pan Y" value={config.panY} min={-200} max={200} step={10} change={panY=>patch({panY})}/>
    </>},
  ]}/>;
  const metrics=stats?<dl className="studio-metrics">
    <div><dt>Actual renderer</dt><dd>{stats.backend}</dd></div>
    <div><dt>Draw calls</dt><dd>{stats.drawCalls}</dd></div>
    <div><dt>CPU submission</dt><dd>{stats.cpuMs.toFixed(2)} ms</dd></div>
    <div><dt>Visible shapes</dt><dd>{stats.shapes}</dd></div>
    <div><dt>Culled shapes</dt><dd>{stats.culled??'Not reported'}</dd></div>
    <div><dt>Map cells</dt><dd>{config.kind==='tilemap'?config.mapSize*config.mapSize:0}</dd></div>
    <div><dt>Candidate tiles</dt><dd>{stats.tileCandidates??'Not reported'}</dd></div>
    <div><dt>SVG reused</dt><dd>{stats.svgReused??'Not reported'}</dd></div>
  </dl>:<Text as="p">Waiting for renderer telemetry.</Text>;
  return <StudioWorkspace toolbar={toolbar} scene={scene} viewport={preview} inspector={inspector} details={<StudioDeveloperTools source={source} events={events} performance={metrics}/>}/>;
}
createRoot(document.getElementById('graphics-preview')!).render(<VectorLab/>);
