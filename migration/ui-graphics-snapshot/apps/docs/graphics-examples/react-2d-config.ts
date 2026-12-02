import type { Backend2D } from '@vyrnforge/graphics/2d';
import type { StudioPreset } from './studio-foundation';

export type ShapeKind = 'wave' | 'rectangle' | 'circle' | 'tilemap';
export type VectorConfig = {
  backend: Backend2D; kind: ShapeKind; color: string; accent: string; gradient: boolean;
  stroke: string; lineWidth: number; opacity: number; rotation: number; scale: number;
  x: number; y: number; zoom: number; panX: number; panY: number; overlay: boolean;
  foreground: boolean; playing: boolean; mapSize: 16 | 64 | 256;
};
export const defaultVector = (): VectorConfig => ({
  backend:'canvas',kind:'wave',color:'#38bba7',accent:'#5599ee',gradient:true,stroke:'#c2f4ec',
  lineWidth:2,opacity:1,rotation:0,scale:1,x:0,y:0,zoom:1,panX:0,panY:0,
  overlay:false,foreground:false,playing:false,mapSize:64,
});
export const vectorPresets: readonly StudioPreset<VectorConfig>[] = [
  {label:'Vector path',create:defaultVector},
  {label:'Layered diagram',create:()=>({...defaultVector(),kind:'rectangle',overlay:true,gradient:false,opacity:.85})},
  {label:'Tilemap performance',create:()=>({...defaultVector(),kind:'tilemap',mapSize:256,zoom:1.5})},
];
export const tileValue = (index:number, size:number) => Math.floor(index / size / 4) % 2;

export function vectorSource(c: VectorConfig): string {
  const paint=c.gradient ? 'linearGradient2D(-85, 0, 85, 0, [{ offset: 0, color: '+JSON.stringify(c.color)+' }, { offset: 1, color: '+JSON.stringify(c.accent)+' }])' : JSON.stringify(c.color);
  const style='{ fill: '+paint+', stroke: '+JSON.stringify(c.stroke)+', lineWidth: '+c.lineWidth+' }';
  const shape = c.kind==='wave' ? "Shape2D.path('Wave', new PathBuilder2D().moveTo(-85, 25).cubicTo(-60, -100, 40, 80, 85, -25).lineTo(85, 55).lineTo(-85, 55).close().build(), "+style+")"
    : c.kind==='rectangle' ? "Shape2D.rectangle('Wave', 170, 110, "+style+")"
    : c.kind==='circle' ? "Shape2D.circle('Wave', 60, "+style+")"
    : "new TileMap2D('Wave', { columns: "+c.mapSize+", rows: "+c.mapSize+", tileWidth: 16, palette: [{ type: 'color', color: "+JSON.stringify(c.color)+" }, { type: 'color', color: "+JSON.stringify(c.accent)+" }], tiles: Array.from({ length: "+c.mapSize*c.mapSize+" }, (_, i) => Math.floor(i / "+c.mapSize+" / 4) % 2) })";
  return [
    "import { useMemo } from 'react';",
    "import { Camera2D, Scene2D, Layer2D, Shape2D, PathBuilder2D, linearGradient2D, TileMap2D } from '@vyrnforge/graphics/2d';",
    "import { Graphics2D } from '@vyrnforge/graphics/react/2d';",
    '',
    'export default function VectorExample() {',
    '  const { scene, camera, shape } = useMemo(() => {',
    "    const scene = new Scene2D('vector-lab');",
    "    const layer = scene.add(new Layer2D('Artwork', "+(c.foreground?2:0)+"));",
    '    const shape = layer.add('+shape+');',
    '    shape.setPosition('+c.x+', '+c.y+').setRotation('+c.rotation+').setScale('+c.scale+');',
    '    shape.opacity = '+c.opacity+';',
    ...(c.overlay ? ["    const overlay = scene.add(new Layer2D('Annotation', 1));","    overlay.add(Shape2D.circle('Marker', 35, { fill: '#e5a34e', stroke: '#fff0cf', lineWidth: 2 })).setPosition(45, 10);"] : []),
    '    const camera = new Camera2D({ x: '+c.panX+', y: '+c.panY+', zoom: '+c.zoom+' });',
    '    return { scene, camera, shape };',
    '  }, []);',
    '  return <Graphics2D scene={scene} camera={camera}',
    '    backend='+JSON.stringify(c.backend)+' mode='+JSON.stringify(c.playing?'continuous':'demand'),
    '    label="Interactive vector wave" style={{ height: 420 }} maxDpr={1.5} maxPixels={1000000}',
    '    onPick={(hit, viewport) => viewport.select(hit?.node ?? null)}',
    '    update={dt => { shape.setRotation(shape.rotation + dt * .4); }}',
    '  />;',
    '}',
  ].join('\n');
}
