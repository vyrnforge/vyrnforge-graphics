export type Vec3 = readonly [number, number, number];
export type NumericArray = ArrayLike<number>;
export declare const version: '0.10.0-rc.2';
export declare class Mat4 {
    static identity(): Float64Array;
    static multiply(a: NumericArray, b: NumericArray, out?: Float64Array): Float64Array;
    static compose(p: Iterable<number> & NumericArray, r: Iterable<number>, s: Iterable<number>, out?: Float64Array): Float64Array;
    static point(m: NumericArray, x: number, y: number, z: number, out?: Float64Array): Float64Array;
}
export declare class SceneNode<T = unknown> {
    constructor(id: string, data?: T | null);
    id: string; data: T | null; parent: SceneNode | null; children: SceneNode[];
    position: Float64Array; rotation: Float64Array; scale: Float64Array;
    world: Float64Array; localMatrix: Float64Array; worldMatrix: Float64Array; visible: boolean;
    add<N extends SceneNode>(node: N): N;
    remove(node: SceneNode): void;
    setPosition(x: number, y: number, z?: number): this;
    setRotation(x: number, y: number, z: number): this;
    setScale(x: number, y?: number, z?: number): this;
    updateWorld(parent?: NumericArray | null): void;
    traverse(visit: (node: SceneNode) => void): void;
}
export interface OrbitSettings { rotation?: number; tilt?: number; zoom?: number; damping?: number }
export declare class OrbitCamera {
    constructor(options?: OrbitSettings);
    rotation: number; tilt: number; zoom: number; damping: number; focal: number; perspective: boolean;
    target: Required<Omit<OrbitSettings, 'damping'>>;
    setTarget(values: Partial<typeof this.target>): void;
    update(dt: number): boolean; updateBasis(): void;
    view(x: number, y: number, z?: number): number[];
    scaleAt(depth: number): number;
    projectView(x: number, y: number, depth: number, cx: number, cy: number): number[];
    project(x: number, y: number, z: number, cx: number, cy: number, units?: number): number[];
}
export interface MaterialOptions { color?: Vec3; atmosphere?: Vec3; shape?: Vec3; emissive?: boolean; clouds?: boolean; differential?: boolean }
export interface MaterialLike { readonly color: readonly number[]; readonly emissive: boolean }
export declare class Material implements MaterialLike {
    constructor(options?: MaterialOptions);
    readonly color: readonly number[]; readonly atmosphere: readonly number[]; readonly shape: readonly number[];
    readonly emissive: boolean; readonly clouds: boolean; readonly differential: boolean;
}
export declare class ParticleBuffer { constructor(stride: number, rows: readonly NumericArray[]); stride: number; data: Float32Array; count: number }
export type Effect = (context: CanvasRenderingContext2D, width: number, height: number) => void;
export declare class EffectPipeline { effects: Map<string, Effect>; add(name: string, draw: Effect): this; remove(name: string): void; render(context: CanvasRenderingContext2D, width: number, height: number): void }
