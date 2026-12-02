import { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { NativeSelect } from '@vyrnforge/react/native-select';
import { AdvancedRenderer, Camera3D, Geometry, GeometryLOD, Mesh, PBRMaterial, Scene3D, SurfaceTexture } from '@vyrnforge/graphics/3d';
import type { BackendPreference, GraphicsViewport3D, ViewportStats } from '@vyrnforge/graphics/3d';
import { Graphics3D } from '@vyrnforge/graphics/react/3d';
import { StudioInspector, StudioWorkspace } from './studio-workspace';
import { StudioDeveloperTools } from './studio-developer-tools';
import { appendStudioEvent, boundedNumber } from './studio-foundation';
import type { StudioEvent } from './studio-foundation';
import { colorChannels, defaultScene, presets, sceneSource } from './react-3d-config';
import type { ObjectConfig, ObjectId, SceneConfig } from './react-3d-config';

function Range({ label, value, min, max, step, change }: {
  label: string; value: number; min: number; max: number; step: number; change: (value: number) => void;
}) {
  return <label className="studio-field">
    <span>{label}: <span>{Number(value.toFixed(2))}</span></span>
    <input aria-label={label} type="range" value={value} min={min} max={max} step={step}
      onChange={e => change(boundedNumber(e.currentTarget.valueAsNumber, value, min, max))}/>
  </label>;
}

function ModelLab() {
  const model = useMemo(() => {
    const scene = new Scene3D('model-lab');
    const sphere = Geometry.sphere(24, 32), box = Geometry.box();
    const texture = SurfaceTexture.procedural(64, 42);
    const lod = new GeometryLOD([{ minPixels: 120, geometry: sphere }, { minPixels: 0, geometry: Geometry.sphere(8, 12) }]);
    const meshes = { Model: scene.add(new Mesh('Model', sphere)), Companion: scene.add(new Mesh('Companion', box)) };
    return { scene, camera: new Camera3D({ eye: [0, 1, 5] }), sphere, box, texture, lod, meshes };
  }, []);
  const viewport = useRef<GraphicsViewport3D | null>(null);
  const unsubscribe = useRef<(() => void) | null>(null);
  const [config, setConfig] = useState(defaultScene);
  const [selected, setSelected] = useState<ObjectId | null>(null);
  const [stats, setStats] = useState<Readonly<ViewportStats> | null>(null);
  const [events, setEvents] = useState<StudioEvent[]>([]);
  const [error, setError] = useState('');
  const [preset, setPreset] = useState('Basic scene');
  const [appearance, setAppearance] = useState('light');
  const objectId = selected ?? 'Model';
  const object = config.objects[objectId];
  const source = useMemo(() => sceneSource(config), [config]);

  function report(message: string) { setEvents(previous => appendStudioEvent(previous, message)); }
  function patch(values: Partial<SceneConfig>) {
    setConfig(previous => ({ ...previous, ...values })); setPreset('Custom');
  }
  function patchObject(values: Partial<ObjectConfig>) {
    setConfig(previous => ({ ...previous, objects: { ...previous.objects, [objectId]: { ...previous.objects[objectId], ...values } } }));
    setPreset('Custom');
  }
  function select(id: ObjectId | null) {
    viewport.current?.select(id ? model.meshes[id] : null);
    setSelected(id); report(id ? id + ' selected' : 'Selection cleared');
  }
  function restore(label: string) {
    const definition = presets.find(item => item.label === label);
    if (!definition) return;
    setConfig(definition.create()); setPreset(label); setSelected(null);
    viewport.current?.select(null); setError('');
    setEvents([{ id: 1, message: 'Loaded ' + label }]);
  }

  function applyLighting(v: GraphicsViewport3D) {
    if (v.renderer instanceof AdvancedRenderer) {
      v.renderer.options.lightPower = config.lightPower;
      v.renderer.options.shadows = config.shadows;
    }
  }

  useEffect(() => {
    for (const id of ['Model', 'Companion'] as const) {
      const mesh = model.meshes[id], item = config.objects[id];
      mesh.visible = id === 'Model' || config.companion;
      mesh.pickable = mesh.visible;
      mesh.geometry = item.geometry === 'sphere' ? model.sphere : model.box;
      mesh.lod = item.lod && item.geometry === 'sphere' ? model.lod : undefined;
      mesh.setPosition(item.x, 0, 0).setScale(item.scale).setRotation(0, item.rotation, 0);
      mesh.material = new PBRMaterial({ color: colorChannels(item.color), roughness: item.roughness, metallic: item.metallic, texture: item.texture ? model.texture : null });
    }
    viewport.current?.invalidate();
  }, [config.objects, config.companion, model]);

  useEffect(() => {
    model.camera.eye = [Math.sin(config.orbit) * config.distance, config.elevation, Math.cos(config.orbit) * config.distance];
    viewport.current?.invalidate();
  }, [config.orbit, config.distance, config.elevation, model]);

  useEffect(() => {
    const v = viewport.current;
    if (v) { applyLighting(v); v.invalidate(); }
  }, [config.backend, config.lightPower, config.shadows]);

  useEffect(() => {
    document.documentElement.setAttribute('data-vf-theme', appearance);
  }, [appearance]);

  useEffect(() => () => { unsubscribe.current?.(); unsubscribe.current = null; viewport.current = null; }, []);

  const toolbar = <Flow gap="sm" style={{ marginBlockEnd: 'var(--vf-space-sm)' }}>
    <Text as="h2" variant="heading-md">3D Playground Studio</Text>
    <Text as="p" variant="body-sm">Configure a real scene, inspect rendering, and copy the current starting configuration.</Text>
    <Flow direction="inline" wrap="wrap" align="center" gap="sm">
      <label>Preset <NativeSelect value={preset} onChange={e => restore(e.currentTarget.value)}>
        {presets.map(item => <option key={item.label}>{item.label}</option>)}
        <option disabled value="Custom">Custom</option>
      </NativeSelect></label>
    <label className="studio-field">Renderer <NativeSelect value={config.backend} onChange={e => { const backend = e.currentTarget.value as BackendPreference; patch({ backend }); report('Requested ' + backend); }}><option value="auto">Auto</option><option value="canvas">Canvas</option><option value="webgl">WebGL 2</option></NativeSelect></label>
      <Button size="sm" aria-pressed={config.playing} onClick={() => { patch({ playing: !config.playing }); report(config.playing ? 'Playback paused' : 'Playback started'); }}>
        {config.playing ? 'Pause rotation' : 'Play rotation'}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => restore('Basic scene')}>Reset studio</Button>
      <label>Appearance <NativeSelect value={appearance} onChange={e => setAppearance(e.currentTarget.value === 'dark' ? 'dark' : 'light')}><option value="light">Light</option><option value="dark">Dark</option></NativeSelect></label>
    </Flow>
  </Flow>;

  const scene = <Flow gap="sm">
    <Text as="p" variant="body-sm">Scene3D / Camera3D</Text>
    <Button size="sm" variant={selected === 'Model' ? 'primary' : 'secondary'} aria-pressed={selected === 'Model'} onClick={() => select('Model')}>Select model</Button>
    {config.companion && <Button size="sm" variant={selected === 'Companion' ? 'primary' : 'secondary'} aria-pressed={selected === 'Companion'} onClick={() => select('Companion')}>Select companion</Button>}
    <Button size="sm" variant="secondary" onClick={() => { if (selected === 'Companion') select(null); patch({ companion: !config.companion }); }}>
      {config.companion ? 'Remove companion' : 'Add companion'}
    </Button>
    <Button size="sm" variant="secondary" onClick={() => select(null)}>Clear selection</Button>
    <Text as="p" role="status">{selected ? selected + ' selected' : 'No selection'}</Text>
  </Flow>;

  const preview = <Flow gap="sm">
    <Graphics3D scene={model.scene} camera={model.camera} backend={config.backend}
      mode={config.playing ? 'continuous' : 'demand'} label="Interactive 3D model"
      style={{ height: 420 }} maxDpr={1.5} maxPixels={1000000}
      onReady={v => {
        unsubscribe.current?.(); viewport.current = v; applyLighting(v);
        let last = -Infinity;
        unsubscribe.current = v.subscribe(next => {
          const now = performance.now();
          if (now - last > 250 || v.mode === 'demand') { last = now; setStats(next); }
        });
        v.invalidate();
      }}
      onError={e => setError(String(e))}
      update={dt => { const mesh = model.meshes.Model; mesh.setRotation(0, mesh.rotation[1] + dt * .5, 0); }}
      onPick={(hit, v) => {
        const id = hit?.mesh === model.meshes.Model ? 'Model' : hit?.mesh === model.meshes.Companion ? 'Companion' : null;
        v.select(id ? model.meshes[id] : null); setSelected(id); report(id ? id + ' picked' : 'No object picked');
      }}/>
    <Text as="p" data-graphics-stats>{stats ? stats.backend + ' · ' + stats.triangles + ' triangles · ' + stats.drawCalls + ' draw calls · ' + stats.cpuMs.toFixed(2) + ' ms CPU' : 'Initializing renderer'}</Text>
    {error && <Text as="p" role="alert">{error}</Text>}
    <Flow direction="inline" wrap="wrap" gap="sm">
      <Button size="sm" variant="secondary" onClick={() => patch({ orbit: (config.orbit + .35) % (Math.PI * 2) })}>Orbit camera</Button>
      <Button size="sm" variant="secondary" onClick={() => patchObject({ rotation: (object.rotation + .35) % (Math.PI * 2) })}>Rotate model</Button>
    </Flow>
    <Text as="p" variant="body-sm">Canvas is an approximate fallback. Requested backend: {config.backend}; actual: {stats?.backend ?? 'initializing'}.</Text>
  </Flow>;

  const inspector = <Flow gap="sm">
    <Text as="p" variant="body-sm">Editing {objectId}</Text>
    <StudioInspector sections={[
      {label:'Geometry',content:<>
    <label className="studio-field">Geometry <NativeSelect value={object.geometry} onChange={e => patchObject({ geometry: e.currentTarget.value === 'box' ? 'box' : 'sphere' })}><option value="sphere">Sphere</option><option value="box">Box</option></NativeSelect></label>
    <label><input type="checkbox" checked={object.lod && object.geometry === 'sphere'} disabled={object.geometry !== 'sphere'} onChange={e => patchObject({ lod: e.currentTarget.checked })}/> Geometry LOD</label>
    <Range label="Scale" value={object.scale} min={.25} max={2} step={.05} change={scale => patchObject({ scale })}/>
    <Range label="Position X" value={object.x} min={-3} max={3} step={.1} change={x => patchObject({ x })}/>
    <Range label="Rotation Y" value={object.rotation} min={0} max={Math.PI * 2} step={.05} change={rotation => patchObject({ rotation })}/>
      </>},
      {label:'Material',content:<>
    <label className="studio-field">Material color <input type="color" value={object.color} onChange={e => patchObject({ color: e.currentTarget.value })}/></label>
    <Range label="Roughness" value={object.roughness} min={.05} max={1} step={.05} change={roughness => patchObject({ roughness })}/>
    <Range label="Metallic" value={object.metallic} min={0} max={1} step={.05} change={metallic => patchObject({ metallic })}/>
    <label><input type="checkbox" checked={object.texture} onChange={e => patchObject({ texture: e.currentTarget.checked })}/> Procedural texture</label>
      </>},
      {label:'Camera',content:<>
    <Range label="Camera distance" value={config.distance} min={3} max={18} step={.25} change={distance => patch({ distance })}/>
    <Range label="Camera elevation" value={config.elevation} min={-2} max={5} step={.25} change={elevation => patch({ elevation })}/>
      </>},
      {label:'Lighting',content:<>
    <Range label="Light power" value={config.lightPower} min={0} max={3} step={.1} change={lightPower => patch({ lightPower })}/>
    <label><input type="checkbox" checked={config.shadows} onChange={e => patch({ shadows: e.currentTarget.checked })}/> Shadows</label>
    <Text as="p" variant="body-sm">Lighting settings are retained but only applied by the advanced WebGL renderer.</Text>
      </>},
    ]}/>
  </Flow>;

  const details = <StudioDeveloperTools source={source} events={events} performance={(stats ? <dl className="studio-metrics">
          <div><dt>Actual renderer</dt><dd>{stats.backend}</dd></div>
          <div><dt>Triangles</dt><dd>{stats.triangles}</dd></div>
          <div><dt>Draw calls</dt><dd>{stats.drawCalls}</dd></div>
          <div><dt>CPU submission</dt><dd>{stats.cpuMs.toFixed(2)} ms</dd></div>
          <div><dt>LOD meshes</dt><dd>{stats.lodMeshes ?? 'Not reported'}</dd></div>
          <div><dt>Texture bytes (estimate)</dt><dd>{stats.textureBytes ?? 'Not reported'}</dd></div>
          <div><dt>Viewport</dt><dd>{stats.width} × {stats.height}</dd></div>
        </dl> : <Text as="p">Waiting for renderer telemetry.</Text>)}/>;

  return <StudioWorkspace toolbar={toolbar} scene={scene} viewport={preview} inspector={inspector} details={details}/>;
}
createRoot(document.getElementById('graphics-preview')!).render(<ModelLab/>);
