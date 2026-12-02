import type { BackendPreference } from '@vyrnforge/graphics/3d';
import type { StudioPreset } from './studio-foundation';

export type ObjectConfig = {
  geometry: 'sphere' | 'box'; color: string; roughness: number; metallic: number;
  texture: boolean; scale: number; x: number; rotation: number; lod: boolean;
};
export type SceneConfig = {
  backend: BackendPreference; objects: { Model: ObjectConfig; Companion: ObjectConfig };
  companion: boolean; orbit: number; distance: number; elevation: number;
  lightPower: number; shadows: boolean; playing: boolean;
};
export type ObjectId = keyof SceneConfig['objects'];

export const defaultScene = (): SceneConfig => ({
  backend: 'auto', companion: false, orbit: 0, distance: 5, elevation: 1,
  lightPower: 1, shadows: false, playing: false,
  objects: {
    Model: { geometry: 'sphere', color: '#489fe5', roughness: .35, metallic: 0, texture: false, scale: 1, x: 0, rotation: 0, lod: false },
    Companion: { geometry: 'box', color: '#dc9c57', roughness: .6, metallic: 0, texture: false, scale: .65, x: 1.6, rotation: .2, lod: false },
  },
});

export const presets: readonly StudioPreset<SceneConfig>[] = [
  { label: 'Basic scene', create: defaultScene },
  { label: 'Material study', create: () => {
    const config = defaultScene(); config.companion = true; config.objects.Model.x = -.8;
    config.objects.Model.metallic = .85; config.objects.Model.roughness = .18;
    config.objects.Companion.texture = true; config.distance = 6; return config;
  }},
  { label: 'LOD and distance', create: () => {
    const config = defaultScene(); config.objects.Model.lod = true;
    config.distance = 12; return config;
  }},
];

export function colorChannels(hex: string): [number, number, number] {
  return [1, 3, 5].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255) as [number, number, number];
}

/** Generates a complete consumer component, not the documentation tooling itself.
 * Playback time and picking state are transient; the configured starting pose is exported. */
export function sceneSource(config: SceneConfig): string {
  const objects: [ObjectId, ObjectConfig][] = [['Model', config.objects.Model]];
  if (config.companion) objects.push(['Companion', config.objects.Companion]);
  const setup = objects.map(([name, object], index) => {
    const mesh = 'mesh' + index;
    const geometry = object.geometry === 'sphere' ? 'Geometry.sphere(24, 32)' : 'Geometry.box()';
    const rgb = [1, 3, 5].map(offset => Number.parseInt(object.color.slice(offset, offset + 2), 16) + ' / 255').join(', ');
    const materialCode = '{ color: [' + rgb + '], roughness: ' + object.roughness + ', metallic: ' + object.metallic + (object.texture ? ', texture: SurfaceTexture.procedural(64, 42)' : '') + ' }';
    return [
      '    const ' + mesh + ' = scene.add(new Mesh(' + JSON.stringify(name) + ', ' + geometry + ', new PBRMaterial(' + materialCode + ')));',
      '    ' + mesh + '.setPosition(' + object.x + ', 0, 0).setRotation(0, ' + object.rotation + ', 0).setScale(' + object.scale + ');',
      ...(object.lod && object.geometry === 'sphere' ? ['    ' + mesh + '.lod = new GeometryLOD([{ minPixels: 120, geometry: ' + mesh + '.geometry }, { minPixels: 0, geometry: Geometry.sphere(8, 12) }]);'] : []),
    ].join('\n');
  }).join('\n');
  const eye = [Math.sin(config.orbit) * config.distance, config.elevation, Math.cos(config.orbit) * config.distance];
  return [
    "import { useMemo } from 'react';",
    "import { AdvancedRenderer, Camera3D, Geometry, GeometryLOD, Mesh, PBRMaterial, Scene3D, SurfaceTexture } from '@vyrnforge/graphics/3d';",
    "import { Graphics3D } from '@vyrnforge/graphics/react/3d';",
    '',
    'export default function SceneExample() {',
    '  const { scene, camera, mesh0 } = useMemo(() => {',
    "    const scene = new Scene3D('model-lab');",
    setup,
    '    const camera = new Camera3D({ eye: ' + JSON.stringify(eye) + ' });',
    '    return { scene, camera, mesh0 };',
    '  }, []);',
    '  return <Graphics3D',
    '    scene={scene} camera={camera}',
    '    backend=' + JSON.stringify(config.backend) + ' mode=' + JSON.stringify(config.playing ? 'continuous' : 'demand'),
    '    label="Interactive 3D model" style={{ height: 420 }} maxDpr={1.5} maxPixels={1000000}',
    '    onReady={viewport => {',
    '      if (viewport.renderer instanceof AdvancedRenderer) {',
    '        viewport.renderer.options.lightPower = ' + config.lightPower + ';',
    '        viewport.renderer.options.shadows = ' + config.shadows + ';',
    '        viewport.invalidate();',
    '      }',
    '    }}',
    '    onPick={(hit, viewport) => viewport.select(hit?.mesh ?? null)}',
    '    update={dt => mesh0.setRotation(0, mesh0.rotation[1] + dt * .5, 0)}',
    '  />;',
    '}',
  ].join('\n');
}
