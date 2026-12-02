/** Vyrnforge Graphics 0.4.0 — rendering module. */
import { Mat4, SceneNode, Material } from './core.js';
import { releaseAll } from './shared/release.js';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const n = Math.hypot(...a); return n ? a.map(v => v / n) : [0, 0, 0]; };
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, s) => a.map(v => v * s);
class Geometry {
    constructor(positions, indices, colors = null) {
        if (!positions.length || positions.length % 3 || indices.length % 3)
            throw new Error('Invalid triangle geometry');
        if (Array.from(positions).some(v => !Number.isFinite(v)))
            throw new Error('Invalid vertex');
        const count = positions.length / 3;
        if (Array.from(indices).some(i => !Number.isInteger(i) || i < 0 || i >= count))
            throw new Error('Invalid index');
        this.positions = new Float32Array(positions);
        this.indices = count <= 65536 ? new Uint16Array(indices) : new Uint32Array(indices);
        if (colors && (colors.length !== positions.length || Array.from(colors).some(v => !Number.isFinite(v))))
            throw new Error('Invalid colors');
        this.colors = colors ? new Float32Array(colors) : new Float32Array(positions.length).fill(1);
        this.normals = new Float32Array(positions.length);
        // Area-weighted vertex normals; degenerate triangles contribute zero.
        for (let i = 0; i < indices.length; i += 3) {
            const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]].map(j => j * 3);
            const p = this.positions;
            const n = cross(sub(p.subarray(b, b + 3), p.subarray(a, a + 3)), sub(p.subarray(c, c + 3), p.subarray(a, a + 3)));
            for (const j of [a, b, c])
                for (let k = 0; k < 3; k++)
                    this.normals[j + k] += n[k];
        }
        for (let i = 0; i < this.normals.length; i += 3)
            this.normals.set(unit(Array.from(this.normals.subarray(i, i + 3))), i);
        this.triangleCount = indices.length / 3;
    }
    static sphere(rows = 24, columns = 32) {
        if (!Number.isInteger(rows) || !Number.isInteger(columns) || rows < 2 || columns < 3 || rows > 256 || columns > 256)
            throw new Error('Invalid sphere tessellation');
        const p = [], ix = [];
        for (let y = 0; y <= rows; y++)
            for (let x = 0; x <= columns; x++) {
                const phi = Math.PI * y / rows, theta = 2 * Math.PI * x / columns;
                p.push(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
                if (y < rows && x < columns) {
                    const a = y * (columns + 1) + x, b = a + columns + 1;
                    ix.push(a, a + 1, b, a + 1, b + 1, b);
                }
            }
        const g = new Geometry(p, ix);
        g.normals.set(g.positions); // analytic normals avoid seams and pole degeneracy
        return g;
    }
    static box() {
        const p = [], ix = [];
        for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
            [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
            [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) {
            const k = p.length / 3;
            for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
                p.push(...mul(add(n, add(mul(u, a), mul(v, b))), .5));
            ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
        }
        return new Geometry(p, ix);
    }
    static grid(columns, rows, sample) {
        if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1 || columns > 256 || rows > 256)
            throw new Error('Invalid grid');
        const p = [], c = [], ix = [];
        for (let z = 0; z <= rows; z++)
            for (let x = 0; x <= columns; x++) {
                const s = sample(x / columns, z / rows);
                p.push(...s.position);
                c.push(...(s.color || [1, 1, 1]));
                if (x < columns && z < rows) {
                    const a = z * (columns + 1) + x, b = a + columns + 1;
                    ix.push(a, b, a + 1, a + 1, b, b + 1);
                }
            }
        return new Geometry(p, ix, c);
    }
}
class Mesh extends SceneNode {
    constructor(id, geometry, material = new Material()) { super(id); this.geometry = geometry; this.material = material; this.pickable = true; }
}
class Camera3D {
    constructor({ eye = [7, 5, 8], target = [0, 0, 0], fov = Math.PI / 4, near = .1, far = 200 } = {}) {
        this.eye = eye;
        this.target = target;
        this.fov = fov;
        this.near = near;
        this.far = far;
    }
    basis() {
        const forward = unit(sub(this.target, this.eye));
        if (!Math.hypot(...forward))
            throw new Error('Camera eye equals target');
        const right = unit(cross(forward, Math.abs(forward[1]) > .999 ? [0, 0, 1] : [0, 1, 0]));
        return { forward, right, up: cross(right, forward) };
    }
    matrix(aspect) {
        const { right: r, up: u, forward: f } = this.basis(), e = this.eye;
        const view = new Float64Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1]);
        const t = 1 / Math.tan(this.fov / 2), n = this.near, a = this.far;
        return Mat4.multiply(new Float64Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (a + n) / (n - a), -1, 0, 0, 2 * a * n / (n - a), 0]), view);
    }
    ray(x, y, width, height) {
        const { forward, right, up } = this.basis(), t = Math.tan(this.fov / 2);
        return { origin: this.eye.slice(), direction: unit(add(forward, add(mul(right, (2 * x / width - 1) * t * width / height), mul(up, (1 - 2 * y / height) * t)))) };
    }
}
function collect(root) {
    root.updateWorld();
    const meshes = [];
    function visit(node) { if (!node.visible)
        return; if (node instanceof Mesh)
        meshes.push(node); for (const child of node.children)
        visit(child); }
    visit(root);
    return meshes;
}
function rayTriangle(ray, a, b, c) {
    const e1 = sub(b, a), e2 = sub(c, a), p = cross(ray.direction, e2), det = dot(e1, p);
    if (Math.abs(det) < 1e-10)
        return Infinity;
    const t = sub(ray.origin, a), u = dot(t, p) / det;
    if (u < 0 || u > 1)
        return Infinity;
    const q = cross(t, e1), v = dot(ray.direction, q) / det;
    if (v < 0 || u + v > 1)
        return Infinity;
    const distance = dot(e2, q) / det;
    return distance > 1e-7 ? distance : Infinity;
}
class Picker {
    static raycast(root, ray, near = 0, far = Infinity) {
        let best = null;
        for (const mesh of collect(root)) {
            if (!mesh.pickable)
                continue;
            const { positions: p, indices } = mesh.geometry;
            const vertices = [];
            for (let i = 0; i < p.length; i += 3)
                vertices.push(Mat4.point(mesh.worldMatrix, p[i], p[i + 1], p[i + 2]));
            for (let i = 0; i < indices.length; i += 3) {
                const t = rayTriangle(ray, vertices[indices[i]], vertices[indices[i + 1]], vertices[indices[i + 2]]);
                if (Number.isFinite(t) && t >= near && t <= far && (!best || t < best.distance))
                    best = { mesh, distance: t, point: add(ray.origin, mul(ray.direction, t)), triangle: i / 3 };
            }
        }
        return best;
    }
    static screen(hits, x, y, padding = 5) {
        // Nearest visible body by depth; prefer actual silhouette over padded hit target.
        let best = null, score = -Infinity;
        for (const h of hits) {
            const d = Math.hypot(h.x - x, h.y - y);
            if (d > h.r + padding)
                continue;
            const s = (d <= h.r ? 1e9 : 0) + (h.depth || 0) + Math.sqrt(Math.max(0, h.r * h.r - d * d));
            if (s >= score) {
                best = h;
                score = s;
            }
        }
        return best;
    }
}
class ResourceCache {
    constructor(create, destroy) { this.create = create; this.destroy = destroy; this.entries = new Map(); this.closed = false; }
    get(key) { if (this.closed)
        throw new Error('Cache disposed'); if (!this.entries.has(key))
        this.entries.set(key, this.create(key)); return this.entries.get(key); }
    sweep(active) {
        const victims = [];
        for (const [key, value] of this.entries) {
            if (!active.has(key)) { this.entries.delete(key); victims.push(value); }
        }
        releaseAll(victims.map(value => () => this.destroy(value)));
    }
    dispose() {
        if (this.closed) return;
        this.closed = true;
        const values = [...this.entries.values()];
        this.entries.clear();
        releaseAll(values.map(value => () => this.destroy(value)));
    }
    get size() { return this.entries.size; }
}
class Renderer {
    constructor(canvas) { this.canvas = canvas; this.disposed = false; this.stats = { drawCalls: 0, triangles: 0, resources: 0 }; }
    resize(width, height, dpr = 1) { this.canvas.width = Math.max(1, Math.round(width * dpr)); this.canvas.height = Math.max(1, Math.round(height * dpr)); }
    render() { throw new Error('Renderer.render must be implemented'); }
    dispose() { this.disposed = true; }
    assertActive() { if (this.disposed)
        throw new Error('Renderer disposed'); }
}
const LIGHT = unit([-.5, 1, .7]);
// Lightweight CPU approximation for the advanced studio. The original
// Lambert path remains unchanged for V8 materials and astronomy.
function previewMaterial(material, normal, view, lighting, tint) {
    const angle = lighting.lightAngle ?? -.7;
    const light = unit([Math.sin(angle) * .65, .85, Math.cos(angle) * .65]);
    const h = unit(add(view, light));
    const nl = Math.max(0, dot(normal, light));
    const nv = Math.max(0, dot(normal, view));
    const metal = material.metallic, rough = material.roughness;
    const gloss = Math.max(2, 2 / (rough * rough) - 2);
    const reflection = sub(mul(normal, 2 * nv), view);
    const sky = .12 + .38 * Math.max(0, reflection[1]);
    const highlight = Math.pow(Math.max(0, dot(reflection, unit([-.65, .7, .4]))), 2 + (1 - rough) * 45);
    return material.color.map((channel, i) => {
        const albedo = Math.pow(Math.max(0, channel * tint[i]), 2.2);
        const f0 = .04 * (1 - metal) + albedo * metal;
        const fresnel = f0 + (1 - f0) * Math.pow(1 - nv, 5);
        const spec = f0 * Math.pow(Math.max(0, dot(normal, h)), gloss) * (1 - rough * .65);
        const direct = (albedo * (1 - metal) * nl / Math.PI + spec * nl) * (lighting.lightPower ?? 5);
        const ambient = albedo * (1 - metal) * .17 + fresnel * (sky + highlight * 1.2);
        const x = (direct + ambient + albedo * material.emission) * (lighting.exposure ?? 1);
        const mapped = Math.max(0, Math.min(1, x * (2.51*x+.03) / (x*(2.43*x+.59)+.14)));
        return Math.round(255 * Math.pow(mapped, 1/2.2));
    });
}
class CanvasRenderer extends Renderer {
    constructor(canvas) { super(canvas); this.ctx = canvas.getContext('2d'); if (!this.ctx)
        throw new Error('Canvas 2D unavailable'); }
    render(root, camera, selected = null) {
        this.assertActive();
        const ctx = this.ctx, w = this.canvas.width, h = this.canvas.height, m = camera.matrix(w / h), faces = [];
        const meshes = collect(root);
        for (const mesh of meshes) {
            const g = mesh.geometry, p = g.positions, ix = g.indices, world = mesh.worldMatrix, verts = [];
            for (let i = 0; i < p.length; i += 3) {
                const v = Mat4.point(world, p[i], p[i + 1], p[i + 2]), [x, y, z] = v;
                const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
                const cz = m[2] * x + m[6] * y + m[10] * z + m[14];
                verts.push({ v, x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / cw + 1) * w / 2, y: (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw) * h / 2, depth: cw, visible: cw > 0 && cz >= -cw && cz <= cw });
            }
            for (let i = 0; i < ix.length; i += 3) {
                const a = verts[ix[i]], b = verts[ix[i + 1]], c = verts[ix[i + 2]];
                if (!a.visible || !b.visible || !c.visible)
                    continue;
                const n = unit(cross(sub(b.v, a.v), sub(c.v, a.v)));
                if (dot(n, sub(camera.eye, a.v)) <= 0)
                    continue;
                const shade = mesh.material.emissive ? 1 : .24 + .76 * Math.max(0, dot(n, LIGHT));
                const tint = [0,1,2].map(j => (g.colors[ix[i]*3+j]+g.colors[ix[i+1]*3+j]+g.colors[ix[i+2]*3+j])/3);
                const rgb = this.lighting && Number.isFinite(mesh.material.roughness)
                    ? previewMaterial(mesh.material, n, unit(sub(camera.eye, a.v)), this.lighting, tint).map(v=>Math.min(255,v+(mesh===selected?12:0)))
                    : mesh.material.color.map((v,j)=>Math.min(255,Math.round(255*shade*v*tint[j]+(mesh===selected?26:0))));
                faces.push({ a, b, c, order: mesh.renderOrder ?? 0, depth: (a.depth + b.depth + c.depth) / 3, color: `rgb(${rgb.join(',')})` });
            }
        }
        faces.sort((a, b) => a.order - b.order || b.depth - a.depth);
        ctx.clearRect(0, 0, w, h);
        for (const f of faces) {
            ctx.beginPath();
            ctx.moveTo(f.a.x, f.a.y);
            ctx.lineTo(f.b.x, f.b.y);
            ctx.lineTo(f.c.x, f.c.y);
            ctx.closePath();
            ctx.fillStyle = ctx.strokeStyle = f.color;
            ctx.lineWidth = .55;
            ctx.fill();
            ctx.stroke();
        }
        this.stats = { drawCalls: faces.length, triangles: faces.length, resources: 0 };
        return this.stats;
    }
}
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec3 tint;
uniform mat4 viewProjection,model;out vec3 n,c;
void main(){gl_Position=viewProjection*model*vec4(position,1.0);n=transpose(inverse(mat3(model)))*normal;c=tint;}`;
const FS = `#version 300 es
precision highp float;in vec3 n,c;uniform vec3 baseColor;uniform bool selected,emissive;out vec4 color;
void main(){float s=emissive?1.0:0.24+0.76*max(0.0,dot(normalize(n),normalize(vec3(-0.5,1.0,0.7))));color=vec4(baseColor*c*s+(selected?vec3(0.10):vec3(0.0)),1.0);}`;
class WebGLRenderer extends Renderer {
    constructor(canvas) {
        super(canvas);
        const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
        if (!gl)
            throw new Error('WebGL 2 unavailable');
        const shaders = [];
        let program;
        try {
            program = gl.createProgram();
            if (!program) throw new Error('Unable to allocate WebGL program');
            for (const [type, source] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
                const shader = gl.createShader(type);
                if (!shader) throw new Error('Unable to allocate WebGL shader');
                shaders.push(shader);
                gl.shaderSource(shader, source);
                gl.compileShader(shader);
                if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
                    throw new Error(gl.getShaderInfoLog(shader));
            }
            for (const shader of shaders) gl.attachShader(program, shader);
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS))
                throw new Error(gl.getProgramInfoLog(program));
            this.locations = Object.fromEntries(['viewProjection', 'model', 'baseColor', 'selected', 'emissive'].map(k => [k, gl.getUniformLocation(program, k)]));
            this.program = program;
        } catch (e) {
            if (program) try { gl.deleteProgram(program); } catch {}
            throw e;
        } finally {
            for (const shader of shaders) try { gl.deleteShader(shader); } catch {}
        }
        this.cache = new ResourceCache(g => this.upload(g), r => releaseAll([
            () => gl.deleteVertexArray(r.vao), ...r.buffers.map(b => () => gl.deleteBuffer(b))
        ]));
    }
    upload(g) {
        const gl = this.gl, buffers = [];
        let vao;
        const buffer = () => {
            const b = gl.createBuffer();
            if (!b) throw new Error('Unable to allocate WebGL mesh buffer');
            buffers.push(b);
            return b;
        };
        try {
            vao = gl.createVertexArray();
            if (!vao) throw new Error('Unable to allocate WebGL mesh vertex array');
            gl.bindVertexArray(vao);
            for (const [i, data] of [g.positions, g.normals, g.colors].entries()) {
                const b = buffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, b);
                gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
                gl.enableVertexAttribArray(i);
                gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
            }
            const e = buffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.indices, gl.STATIC_DRAW);
            return { vao, buffers, count: g.indices.length, type: g.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
        } catch (error) {
            // Only release this attempt's acquired handles. Continue best-effort
            // rollback if a wrapper's cleanup throws; preserve the acquisition error.
            const cleanup = action => { try { action(); } catch { /* original error takes precedence */ } };
            cleanup(() => gl.bindVertexArray(null));
            cleanup(() => gl.bindBuffer(gl.ARRAY_BUFFER, null));
            if (vao) cleanup(() => gl.deleteVertexArray(vao));
            for (const b of buffers) cleanup(() => gl.deleteBuffer(b));
            throw error;
        }
    }
    render(root, camera, selected = null) {
        this.assertActive();
        const gl = this.gl, l = this.locations, meshes = collect(root), active = new Set();
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.useProgram(this.program);
        gl.uniformMatrix4fv(l.viewProjection, false, new Float32Array(camera.matrix(this.canvas.width / this.canvas.height)));
        let triangles = 0;
        for (const mesh of meshes) {
            active.add(mesh.geometry);
            const r = this.cache.get(mesh.geometry);
            gl.uniformMatrix4fv(l.model, false, new Float32Array(mesh.worldMatrix));
            gl.uniform3fv(l.baseColor, mesh.material.color);
            gl.uniform1i(l.selected, +(mesh === selected));
            gl.uniform1i(l.emissive, +mesh.material.emissive);
            gl.bindVertexArray(r.vao);
            gl.drawElements(gl.TRIANGLES, r.count, r.type, 0);
            triangles += r.count / 3;
        }
        gl.bindVertexArray(null);
        this.cache.sweep(active);
        this.stats = { drawCalls: meshes.length, triangles, resources: this.cache.size };
        return this.stats;
    }
    dispose() {
        if (this.disposed) return;
        super.dispose();
        const program = this.program;
        this.program = null;
        releaseAll([() => this.cache.dispose(), () => { if (program) this.gl.deleteProgram(program); }]);
    }
}

export { Geometry, Mesh, Camera3D, Picker, ResourceCache, Renderer, CanvasRenderer, WebGLRenderer, rayTriangle };
