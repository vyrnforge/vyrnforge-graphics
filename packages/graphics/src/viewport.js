import { CanvasRenderer } from './rendering.js';
import { AdvancedRenderer } from './advanced.js';
import { SpatialPicker } from './spatial.js';
import { ViewportBase } from './shared/viewport.js';

/** Uses a temporary canvas, never locks the caller's canvas context. */
export function detectCapabilities(doc = globalThis.document) {
    if (!doc) return { canvas2d: false, webgl2: false, hdrCandidate: false, software: null, maxTextureSize: 0 };
    const canvas2d = !!doc.createElement('canvas').getContext('2d');
    const gl = doc.createElement('canvas').getContext('webgl2');
    if (!gl) return { canvas2d, webgl2: false, hdrCandidate: false, software: null, maxTextureSize: 0 };
    try {
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
        return { canvas2d, webgl2: true, hdrCandidate: !!gl.getExtension('EXT_color_buffer_float'),
            software: name ? /swiftshader|llvmpipe|software|swrast/i.test(name) : null,
            maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
    } finally { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

export class GraphicsViewport extends ViewportBase {
    constructor(host, options) {
        if (!host?.ownerDocument || !options?.scene || !options?.camera)
            throw new TypeError('Host, scene and camera are required');
        super(host, {
            ...options,
            label: options.label ?? 'Interactive 3D visualization',
            capabilities: options.capabilities ?? detectCapabilities(host.ownerDocument),
            factories: options.factories ?? {
                canvas: canvas => { const renderer = new CanvasRenderer(canvas); renderer.lighting = {}; return renderer; },
                webgl: canvas => new AdvancedRenderer(canvas)
            },
            picker: (scene, camera, x, y, width, height) =>
                SpatialPicker.raycast(scene, camera.ray(x, y, width, height))
        });
    }
}
