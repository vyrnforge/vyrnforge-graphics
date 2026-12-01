/** Accept raster data, blob, or normal HTTP(S)/relative image URLs only. */
export function imageSource2D(source) {
    if (typeof source !== 'string' || !source.trim() || /[\u0000-\u001f\u007f]/.test(source))
        throw new TypeError('Invalid image source');
    const value = source.trim();
    if (/^data:/i.test(value)) {
        if (!/^data:image\/(?:png|jpeg|gif|webp|avif);base64,[a-z0-9+/=]+$/i.test(value))
            throw new TypeError('Only base64 raster image data is supported');
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^(https?:|blob:)/i.test(value)) {
        throw new TypeError('Unsupported image URL scheme');
    }
    return value;
}

/** Per-renderer cache. Scene owns URLs, renderer owns image loading and subscriptions. */
export class ImageCache2D {
    constructor(document, invalidate = () => {}, maxInactive = 32) {
        this.document = document;
        this.invalidate = invalidate;
        this.entries = new Map();
        this.disposed = false;
        this.maxInactive = maxInactive;
        this.active = new Set();
    }
    get(source) {
        if (this.disposed) return null;
        source = imageSource2D(source);
        this.active.add(source);
        let entry = this.entries.get(source);
        if (!entry) {
            const image = this.document.createElement('img');
            entry = { image, state: 'loading' };
            this.entries.set(source, entry);
            image.onload = () => {
                if (this.entries.get(source) !== entry) return;
                entry.state = 'ready'; if(this.active.has(source))this.invalidate();
            };
            image.onerror = () => {
                if (this.entries.get(source) !== entry) return;
                entry.state = 'error'; if(this.active.has(source))this.invalidate();
            };
            image.src = source;
        }
        // Insertion order tracks recency without a separate list.
        this.entries.delete(source);this.entries.set(source,entry);
        return entry.state === 'ready' ? entry.image : null;
    }
    sweep(used) {
        this.active = new Set(used);
        const inactive = [...this.entries.keys()].filter(source=>!used.has(source));
        const excess = this.disposed ? inactive.length : Math.max(0,inactive.length-this.maxInactive);
        for(let i=0;i<excess;i++){
            const source=inactive[i],entry=this.entries.get(source);
            entry.image.onload=entry.image.onerror=null;
            this.entries.delete(source);
        }
    }
    dispose() { this.disposed = true; this.sweep(new Set()); }
}
