import { Scene2D,Shape2D,Camera2D,GraphicsViewport2D } from '@vyrnforge/graphics/2d';
import { Scene3D,Camera3D } from '@vyrnforge/graphics/3d';
import { Graphics2D, type Graphics2DProps } from '@vyrnforge/graphics/react/2d';
import { Graphics3D } from '@vyrnforge/graphics/react/3d';
const scene=new Scene2D(),camera=new Camera2D();
const node=scene.add(Shape2D.circle('node',10));
const props:Graphics2DProps={scene,camera,onPick:(hit,v)=>v.select(hit?.node??null)};
Graphics2D(props);
Graphics3D({scene:new Scene3D('s'),camera:new Camera3D()});
declare const host:HTMLElement;
const v=new GraphicsViewport2D(host,{scene,camera});
v.select(node);
// @ts-expect-error 2D has no WebGL backend yet
v.setBackend('webgl');
// @ts-expect-error 3D camera cannot be passed to 2D
Graphics2D({scene,camera:new Camera3D()});
