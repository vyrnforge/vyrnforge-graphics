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
            if (this.viewport || !this._configuration) return;
            this.viewport = new GraphicsViewport(this, this._configuration);
        }
        unmount() { this.viewport?.dispose(); this.viewport = null; }
    }
    registry.define(name, GraphicsElement);
    return GraphicsElement;
}
