import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@vyrnforge/react/button';
import { Flow } from '@vyrnforge/react/layout';
import { Text } from '@vyrnforge/react/text';
import { StudioPanel } from './studio-workspace';
import type { StudioEvent } from './studio-foundation';

export function StudioDeveloperTools({ source, events, performance }: {
  source: string; events: readonly StudioEvent[]; performance: ReactNode;
}) {
  const [panel, setPanel] = useState<'source' | 'events' | 'performance'>('source');
  const [feedback, setFeedback] = useState('');
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const request = useRef(0);
  useEffect(() => { request.current++; setFeedback(''); return () => { request.current++; }; }, [source]);
  async function copy() {
    const token = ++request.current;
    try {
      await navigator.clipboard.writeText(source);
      if (token === request.current) setFeedback('React example copied.');
    } catch {
      if (token !== request.current) return;
      textarea.current?.focus(); textarea.current?.select();
      setFeedback('Source selected. Use your device copy command.');
    }
  }
  return <div style={{marginBlockStart:'var(--vf-space-sm)'}}>
    <StudioPanel title="Developer tools">
      <Flow gap="sm">
        <Flow direction="inline" wrap="wrap" gap="xs">
          {(['source','events','performance'] as const).map(id => <Button key={id} size="sm" variant={panel === id ? 'primary' : 'secondary'} aria-pressed={panel === id} onClick={() => setPanel(id)}>{id === 'source' ? 'React TSX' : id === 'events' ? 'Events' : 'Performance'}</Button>)}
        </Flow>
        {panel === 'source' && <>
          <Text as="p" variant="body-sm">Recreates the configured starting scene. Playback time and selection are transient.</Text>
          <Flow direction="inline" justify="end"><Button size="sm" variant="secondary" onClick={copy}>Copy React example</Button></Flow>
          {feedback && <Text as="p" variant="body-sm" aria-live="polite">{feedback}</Text>}
          <textarea ref={textarea} className="studio-code" aria-label="Generated React TypeScript" value={source} readOnly spellCheck={false} wrap="off"/>
        </>}
        {panel === 'events' && <ol aria-label="Studio events">{events.length ? events.map(event => <li key={event.id}>{event.message}</li>) : <li>No interaction events yet.</li>}</ol>}
        {panel === 'performance' && performance}
      </Flow>
    </StudioPanel>
  </div>;
}
