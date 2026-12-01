import type { SceneNode } from './core.js';
import type { Camera3D, Mesh, Hit, Renderer, RenderStats } from './rendering.js';
export type Backend = 'canvas' | 'webgl';
export type BackendPreference = Backend | 'auto';
export type RenderMode = 'demand' | 'continuous';
export interface Capabilities { canvas2d: boolean; webgl2: boolean; hdrCandidate: boolean; software: boolean | null; maxTextureSize: number }
export interface ViewportStats extends RenderStats { backend: Backend; cpuMs: number; frameIntervalMs: number; width: number; height: number }
export interface ViewportOptions {
    scene: SceneNode; camera: Camera3D; backend?: BackendPreference; mode?: RenderMode;
    maxDpr?: number; maxPixels?: number; label?: string; capabilities?: Capabilities;
    factories?: Record<Backend, (canvas: HTMLCanvasElement) => Renderer>;
    update?: (dt: number, viewport: GraphicsViewport) => void; onError?: (error: unknown) => void;
}
export declare function detectCapabilities(doc?: Document): Capabilities;
export declare class GraphicsViewport {
    constructor(host: HTMLElement, options: ViewportOptions);
    readonly host: HTMLElement; readonly canvas: HTMLCanvasElement; readonly renderer: Renderer; readonly capabilities: Capabilities;
    readonly backend: Backend; readonly mode: RenderMode; readonly paused: boolean; readonly disposed: boolean; readonly stats: Readonly<ViewportStats> | null;
    scene: SceneNode; camera: Camera3D; readonly selected: Mesh | null;
    setBackend(requested: BackendPreference): Backend;
    setMode(mode: RenderMode): void; setPaused(paused: boolean): void;
    invalidate(): void; select(mesh: Mesh | null): void; pick(clientX: number, clientY: number): Hit | null;
    subscribe(listener: (stats: Readonly<ViewportStats>) => void): () => void; dispose(): void;
}
