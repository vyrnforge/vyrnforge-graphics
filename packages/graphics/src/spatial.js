/** Vyrnforge Graphics 0.4.0 — spatial module. */
import { Mat4 } from './core.js';
import { Mesh, rayTriangle } from './rendering.js';

const trees = new WeakMap();
const bounds = new WeakMap();
const empty = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
function grow(box, point) {
    for (let i = 0; i < 3; i++) {
        box.min[i] = Math.min(box.min[i], point[i]);
        box.max[i] = Math.max(box.max[i], point[i]);
    }
    return box;
}
function geometryBounds(g) {
    if (!bounds.has(g)) {
        const b = empty();
        for (let i = 0; i < g.positions.length; i += 3)
            grow(b, g.positions.subarray(i, i + 3));
        bounds.set(g, b);
    }
    return bounds.get(g);
}
function worldBounds(g, matrix) {
    const {min,max}=geometryBounds(g), center=min.map((v,i)=>(v+max[i])/2), half=min.map((v,i)=>(max[i]-v)/2);
    const c=Mat4.point(matrix,...center);
    const extent=[0,1,2].map(i=>Math.abs(matrix[i])*half[0]+Math.abs(matrix[4+i])*half[1]+Math.abs(matrix[8+i])*half[2]);
    return {min:extent.map((v,i)=>c[i]-v),max:extent.map((v,i)=>c[i]+v)};
}
class Frustum {
    constructor(matrix) {
        const row = i => [matrix[i], matrix[4 + i], matrix[8 + i], matrix[12 + i]];
        const w = row(3);
        this.planes = [0, 1, 2].flatMap(i => [-1, 1].map(sign => w.map((v, j) => v + sign * row(i)[j])));
    }
    intersects(box) {
        return this.planes.every(p => p[3] + p.slice(0, 3).reduce((s, v, i) => s + v * (v >= 0 ? box.max[i] : box.min[i]), 0) >= 0);
    }
}
function rayBox(ray, b, limit = Infinity) {
    let near = 0, far = limit;
    for (let i = 0; i < 3; i++) {
        const d = ray.direction[i], o = ray.origin[i];
        if (Math.abs(d) < 1e-12) {
            if (o < b.min[i] || o > b.max[i])
                return Infinity;
            continue;
        }
        let a = (b.min[i] - o) / d, z = (b.max[i] - o) / d;
        if (a > z)
            [a, z] = [z, a];
        near = Math.max(near, a);
        far = Math.min(far, z);
        if (near > far)
            return Infinity;
    }
    return near;
}
function localRay(ray, m) {
    // Inverse linear transform via cross products of matrix columns.
    const a = [m[0], m[1], m[2]], b = [m[4], m[5], m[6]], c = [m[8], m[9], m[10]];
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
    const rows = [cross(b, c), cross(c, a), cross(a, b)], det = dot(a, rows[0]);
    if (Math.abs(det) < 1e-12)
        return null;
    const transform = v => rows.map(r => dot(r, v) / det);
    return { origin: transform(ray.origin.map((v, i) => v - m[12 + i])), direction: transform(ray.direction) };
}
class BVH {
    constructor(geometry, leafSize = 8) {
        if (!Number.isInteger(leafSize) || leafSize < 1)
            throw new Error('Invalid BVH leaf size');
        this.geometry = geometry;
        const { positions: p, indices: ix } = geometry;
        this.vertex = j => p.subarray(j * 3, j * 3 + 3);
        const triangles = Array.from({ length: ix.length / 3 }, (_, id) => {
            const box = empty();
            for (let k = 0; k < 3; k++)
                grow(box, this.vertex(ix[id * 3 + k]));
            return { id, box, center: box.min.map((v, i) => (v + box.max[i]) / 2) };
        });
        function build(items) {
            const box = empty();
            for (const t of items) {
                grow(box, t.box.min);
                grow(box, t.box.max);
            }
            if (items.length <= leafSize)
                return { box, ids: items.map(t => t.id) };
            const span = box.max.map((v, i) => v - box.min[i]), axis = span.indexOf(Math.max(...span));
            items.sort((a, b) => a.center[axis] - b.center[axis]);
            const mid = items.length >> 1;
            return { box, left: build(items.slice(0, mid)), right: build(items.slice(mid)) };
        }
        this.root = triangles.length ? build(triangles) : null;
    }
    intersect(ray, near = 0, far = Infinity, stats = { triangles: 0, nodes: 0 }) {
        let best = null, limit = far;
        const ix = this.geometry.indices;
        const visit = node => {
            if (!node)
                return;
            stats.nodes++;
            if (!Number.isFinite(rayBox(ray, node.box, limit)))
                return;
            if (node.ids) {
                for (const id of node.ids) {
                    stats.triangles++;
                    const t = rayTriangle(ray, this.vertex(ix[id * 3]), this.vertex(ix[id * 3 + 1]), this.vertex(ix[id * 3 + 2]));
                    if (Number.isFinite(t) && t >= near && t <= limit) {
                        limit = t;
                        best = { distance: t, triangle: id };
                    }
                }
            }
            else {
                const a = rayBox(ray, node.left.box, limit), b = rayBox(ray, node.right.box, limit);
                if (a <= b) {
                    visit(node.left);
                    visit(node.right);
                }
                else {
                    visit(node.right);
                    visit(node.left);
                }
            }
        };
        visit(this.root);
        return best;
    }
}
function visibleMeshes(root) {
    root.updateWorld();
    const meshes = [];
    function visit(node) { if (!node.visible)
        return; if (node instanceof Mesh)
        meshes.push(node); for (const child of node.children)
        visit(child); }
    visit(root);
    return meshes;
}
class SpatialPicker {
    static raycast(root, ray, near = 0, far = Infinity, stats = { triangles: 0, nodes: 0 }) {
        let best = null;
        for (const mesh of visibleMeshes(root)) {
            if (!mesh.pickable || !Number.isFinite(rayBox(ray, worldBounds(mesh.geometry, mesh.worldMatrix), best?.distance ?? far)))
                continue;
            const local = localRay(ray, mesh.worldMatrix);
            if (!local)
                continue;
            if (!trees.has(mesh.geometry))
                trees.set(mesh.geometry, new BVH(mesh.geometry));
            const hit = trees.get(mesh.geometry).intersect(local, near, best?.distance ?? far, stats);
            if (hit)
                best = { ...hit, mesh, point: ray.origin.map((v, i) => v + hit.distance * ray.direction[i]) };
        }
        return best;
    }
}

export { BVH, Frustum, geometryBounds, worldBounds, rayBox, SpatialPicker, visibleMeshes };
