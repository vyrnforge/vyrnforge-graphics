/** Vyrnforge Graphics 0.10.0-rc.2 — core module. */
const version = '0.10.0-rc.2';

// Column-major matrices, right-handed coordinates, column vectors.
class Mat4 {
    static identity() { return new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
    static multiply(a, b, out = new Float64Array(16)) {
        // Temporary output permits in-place multiplication.
        const v = out === a || out === b ? new Float64Array(16) : out;
        for (let c = 0; c < 4; c++)
            for (let r = 0; r < 4; r++) {
                v[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
            }
        if (v !== out)
            out.set(v);
        return out;
    }
    static compose(p, r, s, out = Mat4.identity()) {
        // Euler XYZ (applied X, then Y, then Z); local matrix T * Rz * Ry * Rx * S.
        const [x, y, z] = r, [sx, sy, sz] = s;
        const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
        out.set([e * c * sx, f * c * sx, -d * sx, 0,
            (e * d * b - f * a) * sy, (f * d * b + e * a) * sy, c * b * sy, 0,
            (e * d * a + f * b) * sz, (f * d * a - e * b) * sz, c * a * sz, 0,
            p[0], p[1], p[2], 1]);
        return out;
    }
    static point(m, x, y, z, out = new Float64Array(3)) {
        out[0] = m[0] * x + m[4] * y + m[8] * z + m[12];
        out[1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        out[2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        return out;
    }
}
class SceneNode {
    constructor(id, data = null) {
        this.id = id;
        this.data = data;
        this.parent = null;
        this.children = [];
        this.position = new Float64Array(3);
        this.world = new Float64Array(3);
        this.rotation = new Float64Array(3);
        this.scale = new Float64Array([1, 1, 1]);
        this.localMatrix = Mat4.identity();
        this.worldMatrix = Mat4.identity();
        this.visible = true;
    }
    add(node) {
        for (let p = this; p; p = p.parent) {
            if (p === node)
                throw new Error('Scene graph cycle');
        }
        if (node.parent)
            node.parent.remove(node);
        node.parent = this;
        this.children.push(node);
        return node;
    }
    remove(node) {
        const i = this.children.indexOf(node);
        if (i >= 0) {
            this.children.splice(i, 1);
            node.parent = null;
        }
    }
    setPosition(x, y, z = 0) {
        this.position[0] = x;
        this.position[1] = y;
        this.position[2] = z;
        return this;
    }
    setRotation(x, y, z) { this.rotation.set([x, y, z]); return this; }
    setScale(x, y = x, z = x) { this.scale.set([x, y, z]); return this; }
    updateWorld(parent = null) {
        // A 3-element parent translation remains accepted for the V7 adapter.
        Mat4.compose(this.position, this.rotation, this.scale, this.localMatrix);
        if (parent && parent.length === 16)
            Mat4.multiply(parent, this.localMatrix, this.worldMatrix);
        else {
            this.worldMatrix.set(this.localMatrix);
            if (parent)
                for (let i = 0; i < 3; i++)
                    this.worldMatrix[12 + i] += parent[i];
        }
        this.world.set(this.worldMatrix.subarray(12, 15));
        for (const child of this.children)
            child.updateWorld(this.worldMatrix);
    }
    traverse(visit) {
        visit(this);
        for (const child of this.children)
            child.traverse(visit);
    }
}
class OrbitCamera {
    constructor({ rotation = 0, tilt = Math.PI / 3, zoom = 1, damping = 14 } = {}) {
        this.rotation = rotation;
        this.tilt = tilt;
        this.zoom = zoom;
        this.target = { rotation, tilt, zoom };
        this.damping = damping;
        this.focal = 1000;
        this.perspective = true;
        this.updateBasis();
    }
    setTarget(values) { Object.assign(this.target, values); }
    update(dt) {
        const weight = 1 - Math.exp(-this.damping * Math.max(0, dt));
        let changed = false;
        for (const key of ['rotation', 'tilt', 'zoom']) {
            const difference = this.target[key] - this[key];
            if (difference !== 0) {
                this[key] += difference * weight;
                if (Math.abs(this.target[key] - this[key]) < 0.0001)
                    this[key] = this.target[key];
                changed = true;
            }
        }
        this.updateBasis();
        return changed;
    }
    updateBasis() {
        this.cos = Math.cos(this.rotation);
        this.sin = Math.sin(this.rotation);
        this.tiltCos = Math.cos(this.tilt);
        this.tiltSin = Math.sin(this.tilt);
    }
    view(x, y, z = 0) {
        const a = x * this.cos - y * this.sin;
        const b = x * this.sin + y * this.cos;
        return [a, b * this.tiltSin - z * this.tiltCos, b * this.tiltCos + z * this.tiltSin];
    }
    scaleAt(depth) {
        return this.perspective ? this.focal / Math.max(this.focal * 0.15, this.focal - depth) : 1;
    }
    projectView(x, y, depth, cx, cy) {
        const scale = this.scaleAt(depth);
        return [cx + x * scale, cy + y * scale, depth, scale];
    }
    project(x, y, z, cx, cy, units = 1) {
        const v = this.view(x, y, z);
        return this.projectView(v[0] * units, v[1] * units, v[2] * units, cx, cy);
    }
}
class Material {
    constructor({ color = [1, 1, 1], atmosphere = [0, 0, 0], shape = [1, 1, 1], emissive = false, clouds = false, differential = false } = {}) {
        this.color = Object.freeze([...color]);
        this.atmosphere = Object.freeze([...atmosphere]);
        this.shape = Object.freeze([...shape]);
        this.emissive = emissive;
        this.clouds = clouds;
        this.differential = differential;
        Object.freeze(this);
    }
}
class ParticleBuffer {
    constructor(stride, rows) {
        if (!Number.isInteger(stride) || stride < 1)
            throw new Error('Invalid particle stride');
        this.stride = stride;
        this.data = new Float32Array(rows.length * stride);
        rows.forEach((row, i) => {
            if (row.length !== stride)
                throw new Error('Particle record size mismatch');
            this.data.set(row, i * stride);
        });
        this.count = rows.length;
    }
}
class EffectPipeline {
    constructor() { this.effects = new Map(); }
    add(name, draw) { this.effects.set(name, draw); return this; }
    remove(name) { this.effects.delete(name); }
    render(context, width, height) {
        context.clearRect(0, 0, width, height);
        for (const effect of this.effects.values()) {
            context.save();
            try {
                effect(context, width, height);
            }
            finally {
                context.restore();
            }
        }
    }
}

export { version, Mat4, SceneNode, OrbitCamera, Material, ParticleBuffer, EffectPipeline };
