import type { Vec3, NumericArray, MaterialLike } from './core.js';
import { SceneNode } from './core.js';
export declare class Geometry {
    constructor(positions: NumericArray, indices: NumericArray, colors?: NumericArray | null);
    readonly positions: Float32Array; readonly indices: Uint16Array | Uint32Array; readonly colors: Float32Array; readonly normals: Float32Array; readonly triangleCount: number;
    static sphere(rows?: number, columns?: number): Geometry;
    static box(): Geometry;
    static grid(columns: number, rows: number, sample: (x: number, z: number) => { position: Vec3; color?: Vec3 }): Geometry;
}
export declare class Mesh extends SceneNode { constructor(id: string, geometry: Geometry, material?: MaterialLike); geometry: Geometry; material: MaterialLike; pickable: boolean; renderOrder?: number; castShadow?: boolean; lod?: import('./3d/quality.js').GeometryLOD }
export interface Ray { origin: readonly number[]; direction: readonly number[] }
export interface Hit { mesh: Mesh; distance: number; point: number[]; triangle: number }
export interface CameraSettings { eye?: Vec3; target?: Vec3; fov?: number; near?: number; far?: number }
export declare class Camera3D {
    constructor(options?: CameraSettings); eye: readonly number[]; target: readonly number[]; fov: number; near: number; far: number;
    basis(): { forward: number[]; right: number[]; up: number[] }; matrix(aspect: number): Float64Array; ray(x: number, y: number, width: number, height: number): Ray;
}
export declare function rayTriangle(ray: Ray, a: NumericArray, b: NumericArray, c: NumericArray): number;
export declare class Picker { static raycast(root: SceneNode, ray: Ray, near?: number, far?: number): Hit | null; static screen<T extends { x: number; y: number; r: number; depth?: number }>(hits: T[], x: number, y: number, padding?: number): T | null }
export declare class ResourceCache<K, V> { constructor(create: (key: K) => V, destroy: (value: V) => void); get(key: K): V; sweep(active: ReadonlySet<K>): void; dispose(): void; readonly size: number; closed: boolean }
export interface RenderStats { drawCalls: number; triangles: number; resources: number; shadowCalls?: number; postCalls?: number; textureResources?: number; visible?: number; culled?: number; hdr?: boolean; textureBytes?: number; instanceCapacityBytes?: number; lodMeshes?: number }
export declare class Renderer { constructor(canvas: HTMLCanvasElement); canvas: HTMLCanvasElement; disposed: boolean; stats: RenderStats; resize(width: number, height: number, dpr?: number): void; render(root: SceneNode, camera: Camera3D, selected?: Mesh | null): RenderStats; dispose(): void; assertActive(): void }
export declare class CanvasRenderer extends Renderer { ctx: CanvasRenderingContext2D; lighting?: { lightAngle?: number; lightPower?: number; exposure?: number } }
export declare class WebGLRenderer extends Renderer { gl: WebGL2RenderingContext }
