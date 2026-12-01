import { GraphicsViewport } from './viewport.js';
import type { ViewportOptions } from './viewport.js';

export interface Ref<T> { current: T }
export interface ReactHooks {
    useRef<T>(value: T): Ref<T>;
    useEffect(effect: () => void | (() => void), deps: readonly unknown[]): void;
}

/** Compatibility hook; React is supplied by the consumer. */
export function createUseGraphicsViewport({ useRef, useEffect }: ReactHooks) {
    return function useGraphicsViewport(options: ViewportOptions | null) {
        const hostRef = useRef<HTMLDivElement | null>(null);
        const viewportRef = useRef<GraphicsViewport | null>(null);
        useEffect(() => {
            if (!hostRef.current || !options) return;
            const viewport = new GraphicsViewport(hostRef.current, options);
            viewportRef.current = viewport;
            return () => {
                viewport.dispose();
                if (viewportRef.current === viewport) viewportRef.current = null;
            };
        }, [options]);
        return { hostRef, viewportRef };
    };
}
