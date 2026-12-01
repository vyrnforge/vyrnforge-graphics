import type { Vec3, NumericArray, MaterialLike } from './core.js';
import { Renderer } from './rendering.js';
import type { Mesh, Geometry } from './rendering.js';
export declare class SurfaceTexture { constructor(width: number, height: number, pixels: NumericArray); readonly width: number; readonly height: number; readonly pixels: Uint8Array; static procedural(size?: number, seed?: number): SurfaceTexture }
export interface PBRSettings { color?: Vec3; metallic?: number; roughness?: number; emission?: number; texture?: SurfaceTexture | null; textureScale?: number }
export declare class PBRMaterial implements MaterialLike { constructor(options?: PBRSettings); readonly color: readonly number[]; readonly emissive: boolean; readonly metallic: number; readonly roughness: number; readonly emission: number; readonly texture: SurfaceTexture | null; readonly textureScale: number }
export interface AdvancedSettings { exposure: number; bloom: number; shadows: boolean; lightPower: number; lightAngle: number; shadowExtent: number; shadowCenter: readonly number[]; shadowSize: number }
export declare class AdvancedRenderer extends Renderer { gl: WebGL2RenderingContext; hdr: boolean; options: AdvancedSettings }
export declare class RenderTarget { constructor(gl: WebGL2RenderingContext, width: number, height: number, options?: { hdr?: boolean; depth?: boolean; shadow?: boolean }); width: number; height: number; framebuffer: WebGLFramebuffer | null; texture: WebGLTexture | null; dispose(): void }
export declare function batches(meshes: Mesh[], selected?: Mesh | null, geometryFor?: (mesh:Mesh)=>Geometry): { geometry: Geometry; material: MaterialLike; nodes: Mesh[]; selected: boolean }[];
export declare function lightMatrix(direction: Vec3, center: Vec3, extent: number): Float64Array;
