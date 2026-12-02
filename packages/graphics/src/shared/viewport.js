// Canvas width/height are unsigned-long IDL attributes. Actual device allocation
// limits can be lower; the viewport does not promise physical allocation success.
const MAX_CANVAS_AXIS = 0xffffffff;
function backingDpr(width,height,desired,maxPixels,axisLimit,round) {
    const budget=Math.floor(maxPixels),limit=Math.min(MAX_CANVAS_AXIS,Math.floor(axisLimit));
    if(limit<1)throw new RangeError('Backing surface cannot allocate one pixel');
    const candidate=Math.min(desired,Math.sqrt(maxPixels/(width*height)),axisLimit/Math.max(width,height));
    const fits=dpr=>{
        const w=Math.max(1,round(width*dpr)),h=Math.max(1,round(height*dpr));
        if(w>limit||h>limit)return false;
        const area=w*h;
        return Number.isSafeInteger(area)?area<=budget:BigInt(w)*BigInt(h)<=BigInt(budget);
    };
    // Preserve the old DPR and integer dimensions whenever they already fit.
    if(fits(candidate))return candidate;
    // The integer allocation is monotonic in scalar DPR, even when one axis
    // is forced to 1. Keep a known-fitting lower bound; no post-resize clamp.
    // Cap the search interval even if a caller supplied a very large finite budget.
    let low=0,high=Math.min(candidate,(limit+1)/Math.max(width,height));
    if(fits(high))return high;
    for(let i=0;i<64;i++){
        const mid=low+(high-low)/2;
        if(mid===low||mid===high)break;
        if(fits(mid))low=mid;else high=mid;
    }
    return low;
}

/** Owns exactly one drawing surface and one active renderer. Scene ownership remains with the caller. */
export class ViewportBase {
    constructor(host, options, roundBackingPixels = Math.round) {
        if (!host?.ownerDocument || !options?.scene || !options?.camera) throw new TypeError('Host, scene and camera are required');
        this.host = host;
        this.document = host.ownerDocument;
        this.window = this.document.defaultView;
        this.scene = options.scene;
        this.camera = options.camera;
        this.selected = null;
        this.mode = options.mode ?? 'demand';
        this.maxDpr = options.maxDpr ?? 1.5;
        this.maxPixels = options.maxPixels ?? 4_000_000;
        this.roundBackingPixels = roundBackingPixels;
        if (!['demand','continuous'].includes(this.mode) || !Number.isFinite(this.maxDpr) || this.maxDpr <= 0 || !Number.isFinite(this.maxPixels) || this.maxPixels < 1) throw new RangeError('Invalid viewport settings');
        this.update = options.update;
        this.onError = options.onError;
        this.label = options.label ?? 'Interactive graphics visualization';
        this.capabilities = options.capabilities;
        this.factories = options.factories;
        this.picker = options.picker;
        this.listeners = new Set();
        this.frame = null;
        this.frameToken = null;
        this.transitioning = false;
        this.recovering = false;
        this.lastTime = null;
        this.disposed = false;
        this.paused = false;
        this.dirty = true;
        this.stats = null;
        this.size = null;
        this.onContextLost = event => {
            if (this.disposed || event.currentTarget !== this.canvas) return;
            event.preventDefault();
            if (this.backend === 'webgl') this.fallback(new Error('WebGL context lost'));
        };
        this.onVisibility = () => {
            if (this.disposed) return;
            this.lastTime = null;
            if (this.document.hidden) this.cancelFrame();
            else this.invalidate();
        };
        this.onResize = () => { if (!this.disposed) this.invalidate(); };
        try {
            this.setBackend(options.backend ?? 'auto');
            this.document.addEventListener('visibilitychange', this.onVisibility);
            if (this.window.ResizeObserver) {
                this.observer = new this.window.ResizeObserver(() => { if (!this.disposed) this.invalidate(); });
                this.observer.observe(host);
            }
            this.window.addEventListener('resize', this.onResize);
        } catch (error) {
            // Roll back all acquired state, retaining the original failure.
            this.dispose();
            throw error;
        }
    }

    assertActive() { if (this.disposed) throw new Error('Viewport disposed'); }

    get surface() { return this.canvas; }

    createSurface(backend) { return this.document.createElement('canvas'); }

    createRenderer(backend) {
        const canvas = this.createSurface(backend);
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', this.label);
        canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
        const renderer = this.factories[backend](canvas);
        return { canvas, renderer, backend };
    }

    setBackend(requested) {
        this.assertActive();
        if (this.transitioning) throw new Error('Backend transition in progress');
        if (requested !== 'auto' && !Object.hasOwn(this.factories, requested)) throw new RangeError('Unknown backend');
        const preferred = requested === 'auto' ? (this.capabilities.webgl2 && this.capabilities.software !== true ? 'webgl' : 'canvas') : requested;
        if (this.backend === preferred) return this.backend;
        let next;
        this.transitioning = true;
        try {
            try { next = this.createRenderer(preferred); }
            catch (error) {
                if (preferred === 'canvas') throw error;
                this.report(error);
                this.assertActive();
                next = this.createRenderer('canvas');
            }
            this.assertActive();
            // Keep the old renderer usable until the candidate is attached and scheduling succeeds.
            // Both elements may exist synchronously during attachment; only one is owned as active.
            next.canvas.addEventListener('webglcontextlost', this.onContextLost);
            this.host.appendChild(next.canvas);
            this.assertActive();
            this.invalidate();
            this.assertActive();
            const previous = this.renderer && { canvas: this.canvas, renderer: this.renderer };
            Object.assign(this, next);
            next = null; // ownership transferred
            this.size = null;
            this.stats = null;
            // Detach the old surface before invoking a potentially reentrant destructor/error observer.
            if (previous) this.destroyRenderer(previous);
            this.assertActive(); // disposal during notification wins
            return this.backend;
        } catch (error) {
            if (next) this.destroyRenderer(next);
            throw error;
        } finally {
            this.transitioning = false;
        }
    }

    cleanup(action) {
        try { action(); } catch (error) { this.report(error); }
    }

    destroyRenderer({ canvas, renderer }) {
        this.cleanup(() => canvas.removeEventListener('webglcontextlost', this.onContextLost));
        this.cleanup(() => canvas.remove());
        this.cleanup(() => renderer.dispose());
    }

    releaseRenderer() {
        if (!this.renderer) return;
        const previous = { canvas: this.canvas, renderer: this.renderer };
        this.renderer = null; // clear ownership before invoking external code
        this.destroyRenderer(previous);
    }

    report(error) { try { this.onError?.(error); } catch { /* observer errors must not break cleanup */ } }
    fallback(error) {
        if (this.disposed || this.recovering) return;
        const renderer = this.renderer;
        this.recovering = true;
        try {
            this.report(error);
            // An observer may explicitly replace or dispose the failed renderer.
            if (this.disposed || this.renderer !== renderer) return;
            try { this.setBackend('canvas'); }
            catch (failure) {
                this.report(failure);
                if (!this.disposed && this.renderer === renderer) { this.paused = true; this.cancelFrame(); }
            }
        } finally { this.recovering = false; }
    }

    subscribe(listener) {
        this.assertActive();
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    invalidate() {
        this.assertActive();
        this.dirty = true;
        this.schedule();
    }

    schedule() {
        if (this.frameToken !== null || this.document.hidden || this.disposed) return;
        const token = {};
        this.frameToken = token;
        try {
            this.frame = this.window.requestAnimationFrame(time => {
                if (this.frameToken !== token) return;
                this.frameToken = null;
                this.frame = null;
                this.draw(time);
            });
        } catch (error) {
            if (this.frameToken === token) { this.frameToken = null; this.frame = null; }
            throw error;
        }
    }

    cancelFrame() {
        const frame = this.frame;
        this.frameToken = null;
        this.frame = null;
        if (frame !== null) this.window.cancelAnimationFrame(frame);
    }

    setMode(mode) {
        this.assertActive();
        if (!['demand','continuous'].includes(mode)) throw new RangeError('Unknown render mode');
        this.mode = mode;
        this.lastTime = null;
        this.invalidate();
    }

    setPaused(paused) {
        this.assertActive();
        this.paused = !!paused;
        this.lastTime = null;
        this.invalidate();
    }

    select(mesh) { this.assertActive(); this.selected = mesh; this.invalidate(); }

    resize() {
        const width = this.host.clientWidth, height = this.host.clientHeight;
        if (!(width > 0 && height > 0)) return false;
        const textureLimit = this.backend === 'webgl' && this.capabilities.maxTextureSize > 0 ? this.capabilities.maxTextureSize : Infinity;
        const deviceDpr=this.window.devicePixelRatio;
        const desired=Math.min(this.maxDpr,Number.isFinite(deviceDpr)&&deviceDpr>0?deviceDpr:1);
        // SVG has logical dimensions only; raster limits apply to Canvas/WebGL.
        const dpr=this.backend==='svg'?1:backingDpr(width,height,desired,this.maxPixels,textureLimit,this.roundBackingPixels);
        if (!this.size || this.size.width !== width || this.size.height !== height || this.size.dpr !== dpr) {
            const renderer = this.renderer;
            renderer.resize(width, height, dpr);
            if (this.disposed || this.renderer !== renderer) return false;
            this.size = { width, height, dpr };
        }
        return true;
    }

    draw(time) {
        if (this.disposed || this.document.hidden) return;
        const renderer = this.renderer;
        const current = () => !this.disposed && this.renderer === renderer;
        const animate = this.mode === 'continuous' && !this.paused;
        if (!animate && !this.dirty) return;
        this.dirty = false;
        const dt = this.lastTime === null ? 0 : Math.min(.1, Math.max(0, (time - this.lastTime) / 1000));
        this.lastTime = time;
        try {
            if (!this.resize()) { this.lastTime = null; return; }
            if (animate) {
                try { this.update?.(dt, this); }
                catch (error) {
                    this.report(error);
                    if (current()) { this.paused = true; this.cancelFrame(); }
                    return;
                }
            }
            // Replacement already requested its own frame; do not render an unresized surface.
            if (!current()) return;
            const start = this.window.performance.now();
            const stats = renderer.render(this.scene, this.camera, this.selected);
            if (!current()) return;
            const snapshot = this.stats = Object.freeze({ ...stats, backend: this.backend, cpuMs: this.window.performance.now() - start, frameIntervalMs: dt * 1000, width: this.backend === 'svg' ? this.size.width : this.canvas.width, height: this.backend === 'svg' ? this.size.height : this.canvas.height });
            for (const listener of [...this.listeners]) {
                if (!current()) return;
                if (!this.listeners.has(listener)) continue;
                try { listener(snapshot); } catch (error) { this.report(error); }
            }
        } catch (error) {
            if (!current()) return;
            if (this.backend === 'webgl' || this.backend === 'svg') this.fallback(error);
            else {
                this.report(error);
                if (current()) { this.paused = true; this.cancelFrame(); }
            }
            return;
        }
        if (!current()) return;
        if ((this.mode === 'continuous' && !this.paused) || this.dirty) this.schedule();
        else this.lastTime = null;
    }

    pick(clientX, clientY) {
        this.assertActive();
        const r = this.canvas.getBoundingClientRect();
        const x = clientX - r.left, y = clientY - r.top;
        if (!r.width || !r.height || x < 0 || y < 0 || x > r.width || y > r.height) return null;
        return this.picker(this.scene, this.camera, x, y, r.width, r.height);
    }

    dispose() {
        if (this.disposed) return;
        this.disposed = true;
        this.cleanup(() => this.cancelFrame());
        this.cleanup(() => this.observer?.disconnect());
        this.cleanup(() => this.window.removeEventListener('resize', this.onResize));
        this.cleanup(() => this.document.removeEventListener('visibilitychange', this.onVisibility));
        this.listeners.clear();
        this.releaseRenderer();
    }
}
