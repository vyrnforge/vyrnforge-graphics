import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';

const styles = `
.vf-graphics-studio { color: var(--vf-color-text); font-family: var(--vf-font-family-sans); font-size: var(--vf-font-size-sm); min-inline-size: 0; }
.vf-graphics-studio * { box-sizing: border-box; }
.vf-graphics-studio .studio-workspace { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-areas: 'viewport' 'scene' 'inspector'; gap: var(--vf-space-sm); align-items: start; }
.vf-graphics-studio .studio-panel { min-inline-size: 0; border: 1px solid var(--vf-color-border); border-radius: var(--vf-radius-surface); padding: var(--vf-space-sm); background: var(--vf-color-surface); }
.vf-graphics-studio .studio-panel h3 { margin-block: 0 var(--vf-space-md); font-size: var(--vf-font-size-lg); font-weight: var(--vf-font-weight-semibold); }
.vf-graphics-studio .studio-panel h4 { margin: 0; font-size: var(--vf-font-size-sm); font-weight: var(--vf-font-weight-semibold); }
.vf-graphics-studio label { font-family: inherit; font-size: var(--vf-font-size-sm); }
.vf-graphics-studio label input[type=checkbox] { margin-inline-end: var(--vf-space-xs); accent-color: var(--vf-color-accent-background); }
.vf-graphics-studio .studio-inspector-tabs { border-block-end: 1px solid var(--vf-color-border); padding-block-end: var(--vf-space-sm); }
.vf-graphics-studio .studio-toolbar { padding: var(--vf-space-md); background: var(--vf-color-surface-subtle); border: 1px solid var(--vf-color-border); border-radius: var(--vf-radius-surface); }
html[data-vf-graphics-embedded] .vf-graphics-studio .studio-toolbar h2, html[data-vf-graphics-embedded] .vf-graphics-studio .studio-toolbar p { display: none; }
.vf-graphics-studio .studio-toolbar label { display: inline-flex; align-items: center; flex-wrap: wrap; gap: var(--vf-space-xs); }
.vf-graphics-studio [data-graphics-stats] { font-size: var(--vf-font-size-xs); font-variant-numeric: tabular-nums; color: var(--vf-color-text-muted); }
.vf-graphics-studio .studio-viewport [role=img] { border-radius: var(--vf-radius-surface); }
.vf-graphics-studio .studio-scene { grid-area: scene; }
.vf-graphics-studio .studio-inspector { grid-area: inspector; }
.vf-graphics-studio .studio-viewport { grid-area: viewport; min-inline-size: 0; background: var(--vf-color-surface-subtle); }
.vf-graphics-studio .studio-field { display: grid; gap: var(--vf-space-xs); min-inline-size: 0; }
.vf-graphics-studio .studio-field input[type=range] { inline-size: 100%; accent-color: var(--vf-color-accent-background); }
.vf-graphics-studio .studio-field input[type=color] { inline-size: 100%; min-block-size: 2rem; }
.vf-graphics-studio .studio-field :focus-visible { outline: 2px solid var(--vf-color-focus-ring); outline-offset: 2px; }
.vf-graphics-studio .studio-code { inline-size: 100%; min-block-size: 14rem; resize: vertical; font-size: var(--vf-font-size-xs); font-family: monospace; line-height: 1.5; white-space: pre; overflow: auto; color: var(--vf-color-text); background: var(--vf-color-surface-subtle); border: 1px solid var(--vf-color-border); padding: var(--vf-space-sm); }
.vf-graphics-studio .studio-metrics { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,8rem),1fr)); gap: var(--vf-space-sm); margin: 0; }
.vf-graphics-studio .studio-metrics dt { color: var(--vf-color-text-muted); }
.vf-graphics-studio .studio-metrics dd { margin: 0; font-variant-numeric: tabular-nums; }
.vf-graphics-studio button, .vf-graphics-studio select { max-inline-size: 100%; }
@media (min-width: 46rem) {
  .vf-graphics-studio .studio-workspace { grid-template-columns: minmax(0,1.9fr) minmax(13rem,1fr); grid-template-areas: 'viewport inspector' 'scene inspector'; }
  .vf-graphics-studio .studio-scene > [data-vf-flow] { flex-direction: row; flex-wrap: wrap; align-items: center; }
}
@media (min-width: 67rem) {
  .vf-graphics-studio .studio-workspace { grid-template-columns: minmax(8rem,.75fr) minmax(0,2.1fr) minmax(13rem,1.1fr); grid-template-areas: 'scene viewport inspector'; }
  .vf-graphics-studio .studio-scene > [data-vf-flow] { flex-direction: column; align-items: stretch; }
}
`;

export function StudioPanel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return <section className={'studio-panel ' + className} aria-label={title}>
    <Text as="h3" variant="heading-sm">{title}</Text>{children}
  </section>;
}

/** Shared presentation slots; each studio owns its own configuration and runtime. */
export function StudioWorkspace({ toolbar, scene, viewport, inspector, details }: {
  toolbar: ReactNode; scene: ReactNode; viewport: ReactNode; inspector: ReactNode; details: ReactNode;
}) {
  return <div className="vf-graphics-studio" data-vf-graphics-studio>
    <style>{styles}</style>
    <div className="studio-toolbar" style={{marginBlockEnd:'var(--vf-space-sm)'}}>{toolbar}</div>
    <div className="studio-workspace">
      <StudioPanel title="Scene explorer" className="studio-scene">{scene}</StudioPanel>
      <StudioPanel title="Viewport" className="studio-viewport">{viewport}</StudioPanel>
      <StudioPanel title="Inspector" className="studio-inspector">{inspector}</StudioPanel>
    </div>
    {details}
  </div>;
}

/** Native button selection keeps the inspector usable without nested scrolling. */
export function StudioInspector({ sections }: { sections: readonly { label: string; content: ReactNode }[] }) {
  const [active,setActive]=useState(sections[0].label);
  const selected=sections.find(section=>section.label===active)??sections[0];
  return <Flow gap="md">
    <Flow direction="inline" wrap="wrap" gap="xs" className="studio-inspector-tabs" role="group" aria-label="Inspector sections">
      {sections.map(section=><Button key={section.label} size="sm" variant={selected.label===section.label?'primary':'secondary'} aria-pressed={selected.label===section.label} onClick={()=>setActive(section.label)}>{section.label}</Button>)}
    </Flow>
    <Flow gap="md" aria-label={selected.label+' settings'}>{selected.content}</Flow>
  </Flow>;
}
