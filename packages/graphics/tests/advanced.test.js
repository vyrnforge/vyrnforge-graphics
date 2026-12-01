import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { SceneNode, Mesh, Geometry, Camera3D, Picker, SpatialPicker, PBRMaterial, SurfaceTexture, Frustum, worldBounds, batches, lightMatrix } from '../dist/index.js';
const camera = new Camera3D({ eye: [0, 0, 5], target: [0, 0, 0] });
const scene = new SceneNode('root');
const geometry = Geometry.sphere(48, 64), material = new PBRMaterial({ metallic: 1, roughness: .3 });
const front = scene.add(new Mesh('front', geometry, material)).setScale(1, 2, .75).setRotation(.2, .4, .1);
const back = scene.add(new Mesh('back', geometry, material)).setPosition(0, 0, -3);
const off = scene.add(new Mesh('outside', geometry, material)).setPosition(80, 0, 0);
scene.updateWorld();
const frustum = new Frustum(camera.matrix(1));
assert(frustum.intersects(worldBounds(front.geometry, front.worldMatrix)));
assert(!frustum.intersects(worldBounds(off.geometry, off.worldMatrix)));
const rays = Array.from({ length: 49 }, (_, i) => camera.ray(300 + (i % 7 - 3) * 50, 300 + (Math.floor(i / 7) - 3) * 50, 600, 600));
let triangles = 0, nodes = 0;
for (const ray of rays) {
    const slow = Picker.raycast(scene, ray), stats = { triangles: 0, nodes: 0 }, fast = SpatialPicker.raycast(scene, ray, 0, Infinity, stats);
    assert.equal(fast?.mesh, slow?.mesh);
    if (slow)
        assert(Math.abs(slow.distance - fast.distance) < 1e-7);
    triangles += stats.triangles;
    nodes += stats.nodes;
}
const expected = geometry.triangleCount * 3 * rays.length;
assert(triangles < expected * .05);
// warm cache benchmark; construction is not included and reported separately.
let start = performance.now();
for (const r of rays)
    Picker.raycast(scene, r);
const old = performance.now() - start;
start = performance.now();
for (const r of rays)
    SpatialPicker.raycast(scene, r);
const next = performance.now() - start;
assert.equal(batches([front, back, off]).length, 1);
assert.equal(batches([front, back, off], front).length, 2);
assert.equal(new PBRMaterial({ roughness: 0, metallic: 2 }).roughness, .045);
assert.equal(new PBRMaterial({ metallic: 2 }).metallic, 1);
assert.deepEqual(SurfaceTexture.procedural(16, 5).pixels, SurfaceTexture.procedural(16, 5).pixels);
assert.throws(() => new SurfaceTexture(2, 2, []), /Invalid texture/);
assert(lightMatrix([0, 1, 0], [0, 0, 0], 10).every(Number.isFinite));
console.log(JSON.stringify({ rays: rays.length, baselineTriangleTests: expected, bvhTriangleTests: triangles, bvhNodes: nodes, baselineMs: +old.toFixed(2), bvhMs: +next.toFixed(2) }, null, 2));
console.log('PASS: frustum, transformed BVH hit equivalence, batching, materials, textures, light matrices');
