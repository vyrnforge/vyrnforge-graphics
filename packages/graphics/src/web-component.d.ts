import type { GraphicsViewport, ViewportOptions } from './viewport.js';
export interface GraphicsElement extends HTMLElement { configuration: ViewportOptions | null | undefined; readonly viewport: GraphicsViewport | null }
export declare function defineGraphicsElement(name?: string, registry?: CustomElementRegistry, Base?: typeof HTMLElement): CustomElementConstructor & { new(): GraphicsElement };
