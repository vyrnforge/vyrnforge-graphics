import { GraphicsViewport } from './viewport.js';

/** Explicit registration: importing this module is safe during server rendering. */
export function defineGraphicsElement(name = 'vf-graphics', registry = globalThis.customElements, Base = globalThis.HTMLElement) {
    if (!registry || !Base) throw new Error('Custom elements require a browser');
    if (registry.get(name)) return registry.get(name);
    class GraphicsElement extends Base {
        set configuration(value) {
            this._configuration = value;
            this.unmount();
            if (this.isConnected) this.mount();
        }
        get configuration() { return this._configuration; }
        connectedCallback() { this.mount(); }
        disconnectedCallback() { this.unmount(); }
        mount() {
            if (this._mounting || this.viewport || !this._configuration || !this.isConnected) return;
            this._mounting = true;
            try {
                // A synchronous factory/error callback may replace configuration or
                // disconnect the host. Never publish a candidate for obsolete state.
                for (let attempt = 0; attempt < 2; attempt++) {
                    if (!this.isConnected || !this._configuration || this.viewport) return;
                    const revision = this._revision;
                    const candidate = new GraphicsViewport(this, this._configuration);
                    if (revision === this._revision && this.isConnected) {
                        this.viewport = candidate;
                        return;
                    }
                    candidate.dispose();
                }
                if (this.isConnected && this._configuration && !this.viewport)
                    throw new Error('Custom element configuration changed repeatedly during mount');
            } finally { this._mounting = false; }
        }
        unmount() {
            this._revision = (this._revision ?? 0) + 1;
            const previous = this.viewport;
            this.viewport = null;
            previous?.dispose();
        }
    }
    registry.define(name, GraphicsElement);
    return GraphicsElement;
}
