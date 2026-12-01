import {Scene2D,Camera2D,SceneIndex2D,type SpatialQueryStats2D,type Bounds2D,type ViewportStats2D} from '@vyrnforge/graphics/2d';
const scene=new Scene2D(),camera=new Camera2D(),index=new SceneIndex2D(scene);
const stats:SpatialQueryStats2D={nodes:0,candidates:0};
const bounds:Bounds2D={minX:-10,minY:-10,maxX:10,maxY:10};
index.query(bounds,stats);index.refresh(scene).pick(camera,0,0,100,100,stats);
declare const telemetry:ViewportStats2D;
const backend:'canvas'|'svg'=telemetry.backend;
// @ts-expect-error bounds must be numeric
index.query({...bounds,minX:'0'});
