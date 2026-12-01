import type {Geometry,Camera3D,Mesh} from '../rendering.js';
import type {Bounds} from '../spatial.js';
import type {SurfaceTexture} from '../advanced.js';
export class GeometryLOD {constructor(levels:readonly {minPixels:number;geometry:Geometry}[]);readonly levels:readonly {minPixels:number;geometry:Geometry}[];select(pixels:number):Geometry}
export function projectedDiameter(bounds:Bounds,camera:Camera3D,viewportHeight:number):number;
export class InstanceStaging {constructor(maxInstances?:number);readonly maxInstances:number;data:Float32Array;pack(nodes:readonly Mesh[],start?:number):Float32Array}
export function textureBytes3D(texture:SurfaceTexture):number;
export class TextureBudget<T>{constructor(create:(texture:SurfaceTexture)=>T,destroy:(value:T)=>void,budget?:number);budget:number;readonly bytes:number;readonly size:number;get(key:SurfaceTexture):T;sweep(active:ReadonlySet<SurfaceTexture>):void;dispose():void}
