import type { SceneNode, NumericArray } from './core.js';
import type { Geometry, Mesh, Ray, Hit } from './rendering.js';
export interface Bounds { min: number[]; max: number[] }
export interface QueryStats { triangles: number; nodes: number }
export declare function geometryBounds(g: Geometry): Bounds;
export declare function worldBounds(g: Geometry, matrix: NumericArray): Bounds;
export declare function rayBox(ray: Ray, box: Bounds, limit?: number): number;
export declare function visibleMeshes(root: SceneNode): Mesh[];
export declare class Frustum { constructor(matrix: NumericArray); intersects(box: Bounds): boolean }
export declare class BVH { constructor(geometry: Geometry, leafSize?: number); intersect(ray: Ray, near?: number, far?: number, stats?: QueryStats): { distance: number; triangle: number } | null }
export declare class SpatialPicker { static raycast(root: SceneNode, ray: Ray, near?: number, far?: number, stats?: QueryStats): Hit | null }
