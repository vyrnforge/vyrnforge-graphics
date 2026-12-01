import { SceneNode, Mesh, Geometry, Camera3D, PBRMaterial, SurfaceTexture, GraphicsViewport, SpatialPicker, type Hit } from '@vyrnforge/graphics';
import { defineGraphicsElement } from '@vyrnforge/graphics/web-component';
import { createUseGraphicsViewport, type ReactHooks } from '@vyrnforge/graphics/react';
const scene = new SceneNode('root');
const sphere: Mesh = scene.add(new Mesh('sphere', Geometry.sphere(8, 12), new PBRMaterial({ metallic: .8, color: [1, .7, .3], texture: SurfaceTexture.procedural() }))).setPosition(1, 0, 0);
const camera = new Camera3D({eye: [0, 0, 5]});
const viewport = new GraphicsViewport(document.createElement('div'), { scene, camera, mode: 'demand', update: (dt, v) => v.select(sphere) });
viewport.subscribe(s => console.log(s.cpuMs, s.backend));
const hit: Hit | null = SpatialPicker.raycast(scene, camera.ray(0, 0, 100, 100));
viewport.select(hit?.mesh ?? null);
viewport.dispose();
const ElementClass = defineGraphicsElement();
new ElementClass().configuration = { scene, camera };
declare const hooks: ReactHooks;
createUseGraphicsViewport(hooks)({ scene, camera });
// @ts-expect-error invalid rendering mode
viewport.setMode('invalid');
// @ts-expect-error material expects a numeric roughness
new PBRMaterial({ roughness: 'glossy' });
// @ts-expect-error invalid mesh geometry
new Mesh('bad', {});
