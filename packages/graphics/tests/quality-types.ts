import {GeometryLOD,Geometry,Mesh,Camera3D,projectedDiameter,worldBounds,type RenderStats} from '@vyrnforge/graphics/3d';
const geometry=Geometry.sphere(24,32),mesh=new Mesh('sphere',geometry);
mesh.lod=new GeometryLOD([{minPixels:80,geometry},{minPixels:0,geometry:Geometry.sphere(8,12)}]);
mesh.castShadow=false;
projectedDiameter(worldBounds(geometry,mesh.worldMatrix),new Camera3D(),600);
declare const stats:RenderStats;
const bytes:number|undefined=stats.textureBytes;
// @ts-expect-error thresholds must be numbers
new GeometryLOD([{minPixels:'80',geometry}]);
