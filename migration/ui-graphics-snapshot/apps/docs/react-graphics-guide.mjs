import { createElement as h, useEffect, useRef, useState } from 'react';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { Code, CodeBlock } from '@vyrnforge/react/code';
import { Button } from '@vyrnforge/react/button';
import { Link } from '@vyrnforge/react/link';

function Source({source}) {
  const [status,setStatus]=useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(source);setStatus('Copied'); }
    catch { setStatus('Copy unavailable. Select the source and copy manually.'); }
  }
  return h(Flow,{gap:'sm'},
    h(Button,{variant:'ghost',size:'sm',onClick:copy},'Copy TypeScript'),
    h(Text,{as:'p',role:'status'},status),
    h(CodeBlock,{tabIndex:0},source));
}
const react3dProps = [
  [
    "scene",
    "Scene3D",
    "Required",
    "Stable native scene identity; contains mesh nodes."
  ],
  [
    "camera",
    "Camera3D",
    "Required",
    "Stable native perspective camera."
  ],
  [
    "backend",
    "'auto' | 'canvas' | 'webgl'",
    "auto",
    "Requested renderer; the actual backend can differ."
  ],
  [
    "mode",
    "'demand' | 'continuous'",
    "demand",
    "Static invalidation or continuous frame scheduling."
  ],
  [
    "maxDpr",
    "number",
    "Engine default",
    "Cap device pixel ratio; changing it recreates the viewport."
  ],
  [
    "maxPixels",
    "number",
    "Engine default",
    "Cap pixel workload; changing it recreates the viewport."
  ],
  [
    "label",
    "string",
    "Engine default",
    "Accessible drawing surface name."
  ],
  [
    "style / className",
    "CSSProperties / string",
    "Optional",
    "Host styling; provide a nonzero height."
  ],
  [
    "onReady",
    "(viewport) => void",
    "Optional",
    "Access the mounted viewport; may be called again after recreation."
  ],
  [
    "onPick",
    "(hit | null, viewport) => void",
    "Optional",
    "Pointer hit or miss; app owns selection behavior."
  ],
  [
    "update",
    "(dt, viewport) => void",
    "Optional",
    "Native frame callback; dt in seconds."
  ],
  [
    "onError",
    "(error: unknown) => void",
    "Optional",
    "Report engine errors and offer recovery."
  ]
];
const viewportMethods = [
  ['invalidate()', 'Request a frame after mutating native objects in demand mode.'],
  ['select(mesh | null)', 'Set or clear native selection. Provide an accessible parallel control.'],
  ['pick(clientX, clientY)', 'Resolve a hit in client coordinates. Use the canonical mesh.'],
  ['setBackend(backend)', 'Returns the actual backend. Prefer the controlled React backend prop.'],
  ['setMode(mode)', 'Choose frame scheduling. Prefer the controlled React mode prop.'],
  ['subscribe(listener)', 'Observe runtime stats and retain the returned unsubscribe function.'],
  ['dispose()', 'The React adapter owns disposal; consumers must not dispose a mounted adapter viewport directly.'],
];
function ApiSummary({dimension}) {
  const is2d = dimension === '2d';
  const name = is2d ? 'Graphics2D' : 'Graphics3D';
  const props = is2d ? react3dProps.map(([key,type,def,usage]) => key === 'scene' ? [key,'Scene2D',def,'Stable native 2D scene identity; contains layers and shapes.'] : key === 'camera' ? [key,'Camera2D',def,'Stable pan and zoom camera.'] : key === 'backend' ? [key,"'auto' | 'canvas' | 'svg'",def,'Requested renderer; inspect the actual backend.'] : [key,type,def,usage]) : react3dProps;
  const methods = is2d ? viewportMethods.map(([key,description]) => key === 'select(mesh | null)' ? ['select(node | null)',description] : key.startsWith('pick(') ? [key,'Resolve a shape hit, with world/local positions and optional tile coordinates.'] : [key,description]) : viewportMethods;
  return h(Flow,{gap:'lg'},
    h(Text,{as:'h2',variant:'heading-md'},name+' props'),
    h(Text,{as:'p'},'Import '+name+' from @vyrnforge/graphics/react/'+dimension+'; import native scene types from @vyrnforge/graphics/'+dimension+'.'),
    h('div',{style:{overflowX:'auto'}},h('table',null,
      h('caption',null,'React adapter properties and callbacks'),
      h('thead',null,h('tr',null,...['Property','Type','Default','Usage'].map(name=>h('th',{key:name,scope:'col'},name)))),
      h('tbody',null,...props.map(([name,type,defaultValue,usage])=>h('tr',{key:name},
        h('th',{scope:'row'},h(Code,null,name)),h('td',null,h(Code,null,type)),h('td',null,defaultValue),h('td',null,usage)))))),
    h(Text,{as:'h2',variant:'heading-md'},'Viewport methods'),
    h('dl',null,...methods.flatMap(([name,description])=>[h('dt',{key:name},h(Code,null,name)),h('dd',{key:name+'-description'},description)])),
    h(Text,{as:'h2',variant:'heading-md'},'Native types'),
    h(Text,{as:'p'},is2d?'Scene2D contains Layer2D and Shape2D nodes. TileMap2D stores palette-indexed cells; SceneIndex2D is an explicit spatial snapshot. The source-backed declarations below are authoritative for this candidate.':'Scene3D and Mesh own the scene graph. GeometryLOD supplies projected-size levels; AdvancedRenderer exposes conditional WebGL lighting. The source-backed declarations below are authoritative for this candidate.'));
}

function PlaygroundFrame({page}) {
  const frame = useRef(null);
  const [height,setHeight] = useState(1000);
  function measure() { frame.current?.contentWindow?.postMessage({type:'vf-graphics-studio-measure'},'*'); }
  useEffect(()=>{
    function receive(event) {
      if(event.source!==frame.current?.contentWindow || event.data?.type!=='vf-graphics-studio-size') return;
      const size=event.data.height;
      if(typeof size==='number' && Number.isFinite(size) && size>=200 && size<=5000) setHeight(Math.ceil(size)+2);
    }
    window.addEventListener('message',receive);
    measure();
    return ()=>window.removeEventListener('message',receive);
  },[page.id]);
  return h('iframe',{ref:frame,onLoad:measure,className:'vf-docs-react-example-frame vf-docs-graphics-frame',title:page.title+' React live example',src:'./preview/',sandbox:'allow-scripts',style:{height:height+'px',minHeight:0}});
}

const launchCards = [
  {id:'2d',title:'2D Playground',description:'Vector paths, diagrams, layers and tilemaps.',tags:'Canvas · SVG',view:'2d'},
  {id:'3d',title:'3D Playground',description:'Meshes, materials, camera, lighting and LOD.',tags:'WebGL 2 · Canvas',view:'3d'},
];
function LaunchCard({card,href}) {
  const illustration=card.id==='2d'
    ? h('svg',{viewBox:'0 0 320 120','aria-hidden':'true'},h('rect',{x:0,y:0,width:320,height:120,rx:8,fill:'#17242e'}),h('path',{d:'M26 92 C65 92 80 20 120 33 S190 103 236 52 L294 92 Z',fill:'#38a99b',stroke:'#9de4db',strokeWidth:2}),h('circle',{cx:232,cy:46,r:26,fill:'#e5a34e',opacity:.9}),h('path',{d:'M24 100H296',stroke:'#8395a7',strokeDasharray:'4 6'}))
    : h('svg',{viewBox:'0 0 320 120','aria-hidden':'true'},h('defs',null,h('radialGradient',{id:'vf-graphics-launch-sphere',cx:'32%',cy:'26%',r:'74%'},h('stop',{offset:0,stopColor:'#e4fff8'}),h('stop',{offset:.42,stopColor:'#38a99b'}),h('stop',{offset:1,stopColor:'#184753'}))),h('rect',{width:320,height:120,rx:8,fill:'#17242e'}),h('ellipse',{cx:130,cy:100,rx:68,ry:8,fill:'#101820'}),h('circle',{cx:122,cy:56,r:44,fill:'url(#vf-graphics-launch-sphere)'}),h('path',{d:'M201 46 242 29 277 48 236 65Z',fill:'#91acc4'}),h('path',{d:'M201 46 236 65 236 104 201 85Z',fill:'#527694'}),h('path',{d:'M236 65 277 48 277 87 236 104Z',fill:'#355775'}));
  return h('a',{href,className:'vf-docs-graphics-launch'},illustration,h('div',null,h(Text,{as:'h2',variant:'heading-md'},card.title),h(Text,{as:'p',variant:'body-sm'},card.description),h('span',{className:'vf-docs-graphics-meta'},card.tags),h('span',{className:'vf-docs-graphics-launch-action'},'Open playground →')));
}
export function GraphicsGuide({page,links}){
  const guide=Boolean(page.source);
  const api=page.id.endsWith('-api');
  const overview=page.id==='overview';
  const apiLink=links.graphics.find(item=>item.id===page.id+'-api');
  return h(Flow,{as:'article',gap:'md',className:'vf-docs-article vf-docs-graphics-guide','data-vf-docs-graphics':page.id},
    h('header',{className:'vf-docs-component-header vf-docs-graphics-header'},
      h(Text,{as:'p',variant:'overline',className:'vf-docs-eyebrow'},'Graphics / React · Evaluation '+page.version),
      h(Text,{as:'h1',variant:'heading-lg'},page.title+' — React'),
      h(Text,{as:'p',variant:'body-lg',className:'vf-docs-lede'},guide?(page.id==='2d'?'Build and configure vector scenes, layers and tilemaps.':'Build and configure meshes, materials, cameras and lighting.'):page.intro)),
    h(Flow,{as:'nav',direction:'inline',wrap:'wrap',gap:'sm',className:'vf-docs-graphics-nav','aria-label':'Graphics guides'},
      ...links.graphics.map(item=>h(Link,{key:item.id,href:item.href,'aria-current':item.id===page.id?'page':undefined},item.title))),
    overview?h('div',{className:'vf-docs-graphics-launch-grid'},...launchCards.map(card=>h(LaunchCard,{key:card.id,card,href:links.graphics.find(item=>item.id===card.id).href}))):null,
    guide?h(Flow,{as:'section',id:'graphics-studio',gap:'sm',className:'vf-docs-graphics-workbench'},
      h('div',{className:'vf-docs-graphics-section-head'},
        h('div',null,h(Text,{as:'h2',variant:'heading-md'},page.id.toUpperCase()+' Playground Studio'),h('span',{className:'vf-docs-graphics-meta'},'Interactive evaluation · Real renderer')),
        h(Flow,{direction:'inline',wrap:'wrap',gap:'sm'},h(Link,{href:'#graphics-examples'},'Examples'),apiLink?h(Link,{href:apiLink.href},'API reference'):null,h(Link,{href:'./preview/',target:'_blank',rel:'noopener noreferrer'},'Open full-width studio (new tab)'))),
      h(PlaygroundFrame,{page,key:page.id}),
      h(Text,{as:'p',variant:'body-sm'},'Configure the scene and copy the generated React TSX. Evaluation demo; the npm package is not publicly released.')):null,
    guide?h(Flow,{as:'section',id:'graphics-examples',gap:'md'},
      h(Text,{as:'h2',variant:'heading-md'},'Examples & learning path'),
      h(Text,{as:'p'},'Pick a task, try it in the studio and copy the relevant code.'),
      h('div',{className:'vf-docs-graphics-lessons'},...page.lessons.map((lesson,index)=>h('section',{key:lesson.title,id:'lesson-'+(index+1),className:'vf-docs-graphics-lesson'},
        h(Text,{as:'h3',variant:'heading-sm'},lesson.title),
        h(Text,{as:'p',variant:'body-sm'},lesson.goal),
        h('details',null,h('summary',null,'Steps and code'),h('ol',null,...lesson.steps.map(step=>h('li',{key:step},step))),lesson.code?h(CodeBlock,{tabIndex:0},lesson.code):null,
          index===0?h('details',{className:'vf-docs-source-disclosure'},h('summary',null,'View React TypeScript source'),h(Source,{source:page.source})):null,
          h(Text,{as:'p'},h('strong',null,'Try in the studio: '),lesson.try),h(Link,{href:'#graphics-studio'},'Return to playground')))))):null,
    page.entries.length?h('details',{className:'vf-docs-graphics-setup',open:api||undefined},h('summary',null,'Imports and setup'),
      h(Flow,{gap:'sm'},...page.entries.map(entry=>h(Code,{key:entry},entry)),h(Text,{as:'p'},page.adaptation),h(Link,{href:links.graphics[0].href},'Private package installation'))):null,
    !guide?page.sections.map(([heading,body])=>h(Flow,{as:'section',key:heading,gap:'sm'},h(Text,{as:'h2',variant:'heading-md'},heading),h(Text,{as:'p'},body))):null,
    api?h(ApiSummary,{dimension:page.id.split('-')[0]}):null,
    ...page.references.map(ref=>h('details',{key:ref.file,className:'vf-docs-source-disclosure'},h('summary',null,ref.file),h(CodeBlock,{tabIndex:0},ref.source))),
    h(Text,{as:'p'},h(Link,{href:links.native},'Open the equivalent Native Web guide')));
}
