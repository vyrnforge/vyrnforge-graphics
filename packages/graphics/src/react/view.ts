import { createElement, useEffect, useRef } from 'react';
import type { CSSProperties, ReactElement } from 'react';

export type RenderMode = 'demand' | 'continuous';
export interface ViewportContract<Backend extends string, Hit> {
    readonly canvas: HTMLCanvasElement | SVGSVGElement;
    setBackend(backend: Backend): string;
    setMode(mode: RenderMode): void;
    pick(x: number, y: number): Hit | null;
    dispose(): void;
}
export interface ViewportConfig<Scene, Camera, Backend extends string, Viewport> {
    scene: Scene;
    camera: Camera;
    backend?: Backend;
    mode?: RenderMode;
    maxDpr?: number;
    maxPixels?: number;
    label?: string;
    update?: (dt: number, viewport: Viewport) => void;
    onError?: (error: unknown) => void;
}
export interface GraphicsViewProps<Scene, Camera, Backend extends string, Hit, Viewport>
    extends ViewportConfig<Scene, Camera, Backend, Viewport> {
    className?: string;
    style?: CSSProperties;
    onReady?: (viewport: Viewport) => void;
    onPick?: (hit: Hit | null, viewport: Viewport) => void;
}
type Hooks = Pick<typeof import('react'), 'createElement' | 'useEffect' | 'useRef'>;

/** React owns the host. The native engine owns the canvas and frame loop. */
export function createGraphicsView<
    Scene, Camera, Backend extends string, Hit,
    Viewport extends ViewportContract<Backend, Hit>
>(
    ViewportClass: new (host: HTMLElement, options: ViewportConfig<Scene, Camera, Backend, Viewport>) => Viewport,
    defaultBackend: Backend,
    hooks: Hooks = { createElement, useEffect, useRef },
): (props: GraphicsViewProps<Scene, Camera, Backend, Hit, Viewport>) => ReactElement {
    const { createElement: element, useEffect: effect, useRef: ref } = hooks;
    return function GraphicsView({
        scene, camera, backend = defaultBackend, mode = 'demand',
        maxDpr, maxPixels, label, update, onError, onReady, onPick, className, style,
    }) {
        const host = ref<HTMLDivElement | null>(null);
        const instance = ref<Viewport | null>(null);
        const applied = ref<{ backend: Backend; mode: RenderMode } | null>(null);
        const current = ref({ backend, mode, update, onError, onReady, onPick });
        effect(() => {
            current.current = { backend, mode, update, onError, onReady, onPick };
        }, [backend, mode, update, onError, onReady, onPick]);
        effect(() => {
            const container = host.current;
            if (!container) return;
            const initial = current.current;
            const viewport = new ViewportClass(container, {
                scene, camera, backend: initial.backend, mode: initial.mode,
                maxDpr, maxPixels, label,
                update: (dt, v) => current.current.update?.(dt, v),
                onError: error => current.current.onError?.(error),
            });
            instance.current = viewport;
            applied.current = { backend: initial.backend, mode: initial.mode };
            const click = (event: MouseEvent) => {
                if (event.target !== viewport.canvas && !(event.target instanceof Node && viewport.canvas.contains(event.target))) return;
                current.current.onPick?.(viewport.pick(event.clientX, event.clientY), viewport);
            };
            let cleaned = false;
            const cleanup = () => {
                if (cleaned) return;
                cleaned = true;
                if (instance.current === viewport) {
                    instance.current = null;
                    applied.current = null;
                }
                let failed = false, first: unknown;
                const attempt = (action: () => void) => {
                    try { action(); }
                    catch (error) { if (!failed) { failed = true; first = error; } }
                };
                attempt(() => container.removeEventListener('click', click));
                attempt(() => viewport.dispose());
                if (failed) throw first;
            };
            try {
                container.addEventListener('click', click);
                current.current.onReady?.(viewport);
            } catch (error) {
                try { cleanup(); } catch { /* preserve the mount failure */ }
                throw error;
            }
            return cleanup;
        }, [scene, camera, maxDpr, maxPixels, label]);
        effect(() => {
            const viewport = instance.current;
            if (!viewport || !applied.current) return;
            if (applied.current.backend !== backend) {
                viewport.setBackend(backend);
                applied.current.backend = backend;
            }
            if (applied.current.mode !== mode) {
                viewport.setMode(mode);
                applied.current.mode = mode;
            }
        }, [backend, mode]);
        return element('div', {
            ref: host, className,
            style: { width: '100%', height: '100%', minWidth: 0, ...style },
        });
    };
}
