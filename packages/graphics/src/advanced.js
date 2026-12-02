/** Vyrnforge Graphics 0.4.0 — advanced module. */
import { Mat4 } from './core.js';
import { Renderer, WebGLRenderer, ResourceCache, Camera3D } from './rendering.js';
import { Frustum, worldBounds, visibleMeshes } from './spatial.js';
import { InstanceStaging, TextureBudget, projectedDiameter } from './3d/quality.js';
import { releaseAll } from './3d/release.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
class PBRMaterial {
    constructor({ color = [1, 1, 1], metallic = 0, roughness = .5, emission = 0, texture = null, textureScale = 3 } = {}) {
        if (color.length !== 3 || ![...color, metallic, roughness, emission, textureScale].every(Number.isFinite))
            throw new Error('Invalid material');
        this.color = Object.freeze(color.map(v => clamp(v, 0, 1)));
        this.metallic = clamp(metallic, 0, 1);
        this.roughness = clamp(roughness, .045, 1);
        this.emission = Math.max(0, emission);
        this.emissive = emission > 0;
        this.texture = texture;
        this.textureScale = textureScale;
        Object.freeze(this);
    }
}
class SurfaceTexture {
    constructor(width, height, pixels) {
        if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 2048 || height > 2048 || pixels.length !== width * height * 4)
            throw new Error('Invalid texture');
        this.width = width;
        this.height = height;
        this.pixels = new Uint8Array(pixels);
    }
    static procedural(size = 128, seed = 7) {
        if (!Number.isInteger(size) || size < 1 || size > 2048)
            throw new Error('Invalid texture size');
        const pixels = new Uint8Array(size * size * 4);
        let state = seed | 0;
        for (let y = 0; y < size; y++)
            for (let x = 0; x < size; x++) {
                state = Math.imul(state, 1664525) + 1013904223 | 0;
                const grain = (state >>> 0) / 4294967296;
                const band = .5 + .5 * Math.sin(x * .19 + Math.sin(y * .12) * 2 + Math.sin(y * .37) * .45);
                const value = Math.round(135 + 60 * band + 55 * grain), i = (y * size + x) * 4;
                pixels.set([value, value, value, 255], i);
            }
        return new SurfaceTexture(size, size, pixels);
    }
}
// A single draw can represent many transforms with the same geometry and material.
function batches(meshes, selected = null, geometryFor = mesh => mesh.geometry) {
    const grouped = new Map();
    for (const mesh of meshes) {
        if (mesh === selected) {
            continue;
        }
        const geometry = geometryFor(mesh);
        let materials = grouped.get(geometry);
        if (!materials)
            grouped.set(geometry, materials = new Map());
        let group = materials.get(mesh.material);
        if (!group)
            materials.set(mesh.material, group = []);
        group.push(mesh);
    }
    const out = [];
    for (const [geometry, materials] of grouped)
        for (const [material, nodes] of materials)
            out.push({ geometry, material, nodes, selected: false });
    if (selected && meshes.includes(selected))
        out.push({ geometry: geometryFor(selected), material: selected.material, nodes: [selected], selected: true });
    return out;
}
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec3 tint;
layout(location=3) in mat4 model;
uniform mat4 vp, lightVP;
out vec3 world, n, c, local, localN; out vec4 shadowPosition;
void main(){vec4 p=model*vec4(position,1.);world=p.xyz; n=transpose(inverse(mat3(model)))*normal;
  c=tint;local=position;localN=normal;shadowPosition=lightVP*p;gl_Position=vp*p;}`;
const FS = `#version 300 es
precision highp float;
in vec3 world,n,c,local,localN;in vec4 shadowPosition;
uniform vec3 baseColor, eye, lightDir;uniform float metallic,roughness,emission,lightPower,textureScale;
uniform bool selected,useTexture,shadows;uniform sampler2D surfaceMap,shadowMap;
out vec4 color;
const float PI=3.14159265;
float shadow(vec3 N,vec3 L){if(!shadows)return 1.;vec3 p=shadowPosition.xyz/shadowPosition.w*.5+.5;
  if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
  float bias=max(.0005,.0025*(1.-dot(N,L))),sum=0.;vec2 texel=1./vec2(textureSize(shadowMap,0));
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)sum+=p.z-bias<=texture(shadowMap,p.xy+vec2(x,y)*texel).r?1.:0.;return sum/9.;}
void main(){vec3 N=normalize(n),V=normalize(eye-world),L=normalize(lightDir),H=normalize(V+L);
  vec3 albedo=baseColor*c;
  if(useTexture){vec3 w=pow(abs(normalize(localN)),vec3(4.));w/=max(dot(w,vec3(1.)),.001);
    albedo*=texture(surfaceMap,local.yz*textureScale).rgb*w.x+texture(surfaceMap,local.xz*textureScale).rgb*w.y+texture(surfaceMap,local.xy*textureScale).rgb*w.z;}
  albedo=pow(max(albedo,vec3(0.)),vec3(2.2));
  float nv=max(dot(N,V),.001),nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),hv=max(dot(H,V),0.);
  float a=roughness*roughness,a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/max(PI*d*d,.00001);
  float k=pow(roughness+1.,2.)/8.;float G=nv/(nv*(1.-k)+k)*nl/max(nl*(1.-k)+k,.001);
  vec3 F0=mix(vec3(.04),albedo,metallic),F=F0+(1.-F0)*pow(1.-hv,5.);
  vec3 spec=D*G*F/max(4.*nv*nl,.001),kd=(1.-F)*(1.-metallic);
  // Analytic studio environment approximation, not a prefiltered IBL cubemap.
  vec3 R=reflect(-V,N);float sky=smoothstep(-.2,.85,R.y);
  float softbox=pow(max(dot(R,normalize(vec3(-.65,.7,.4))),0.),mix(110.,3.,roughness));
  vec3 env=mix(vec3(.035,.045,.065),vec3(.38,.48,.65),sky)+vec3(1.7,1.45,1.1)*softbox;
  vec3 ambient=albedo*(1.-metallic)*(.13+.14*max(N.y,0.))+env*(F0+(1.-F0)*pow(1.-nv,5.));
  vec3 radiance=ambient+(kd*albedo/PI+spec)*nl*lightPower*shadow(N,L)+albedo*emission;
  if(selected)radiance+=vec3(.05,.22,.15)*pow(1.-nv,2.);
  color=vec4(radiance,1.);}`;
const DEPTH_VS = `#version 300 es
layout(location=0) in vec3 position;layout(location=3) in mat4 model;uniform mat4 lightVP;
void main(){gl_Position=lightVP*model*vec4(position,1.);}`;
const DEPTH_FS = `#version 300 es
precision mediump float;void main(){}`;
const QUAD = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const BLUR = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image;uniform vec2 stepUV;uniform bool extract;uniform float threshold;out vec4 color;
vec3 sampleAt(vec2 p){vec3 c=texture(image,p).rgb;return extract?max(c-vec3(threshold),vec3(0.)):c;}
void main(){vec3 c=sampleAt(uv)*.227027;c+=(sampleAt(uv+stepUV*1.384615)+sampleAt(uv-stepUV*1.384615))*.316216;c+=(sampleAt(uv+stepUV*3.230769)+sampleAt(uv-stepUV*3.230769))*.070270;color=vec4(c,1.);}`;
const COMPOSITE = `#version 300 es
precision highp float;in vec2 uv;uniform sampler2D scene,bloom;uniform float exposure,bloomStrength;out vec4 color;
void main(){vec3 x=(texture(scene,uv).rgb+texture(bloom,uv).rgb*bloomStrength)*exposure;
  vec3 mapped=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);color=vec4(pow(mapped,vec3(1./2.2)),1.);}`;
function program(gl, vs, fs) {
    const shaders = [];
    const p = gl.createProgram();
    if (!p) throw new Error('Unable to allocate WebGL program');
    try {
        for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
            const s = gl.createShader(type);
            if (!s) throw new Error('Unable to allocate WebGL shader');
            shaders.push(s);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
                throw new Error(gl.getShaderInfoLog(s));
            gl.attachShader(p, s);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
            throw new Error(gl.getProgramInfoLog(p));
        return p;
    }
    catch (e) {
        try { gl.deleteProgram(p); } catch {}
        throw e;
    }
    finally {
        for (const s of shaders) try { gl.deleteShader(s); } catch {}
    }
}
function uniforms(gl, p, names) { return Object.fromEntries(names.split(' ').map(n => [n, gl.getUniformLocation(p, n)])); }
function texture2D(gl, w, h, internal, format, type, data = null, filter = gl.LINEAR) {
    const t = gl.createTexture();
    if (!t) throw new Error('Unable to allocate WebGL texture');
    try {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
        for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
            gl.texParameteri(gl.TEXTURE_2D, key, value);
        return t;
    } catch (e) {
        try { gl.deleteTexture(t); } catch {}
        throw e;
    }
}
class RenderTarget {
    constructor(gl, width, height, { hdr = false, depth = false, shadow = false } = {}) {
        this.gl = gl;
        this.width = width;
        this.height = height;
        try {
            this.framebuffer = gl.createFramebuffer();
            if (!this.framebuffer) throw new Error('Unable to allocate WebGL framebuffer');
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
            if (shadow) {
                this.texture = texture2D(gl, width, height, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, gl.NEAREST);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.texture, 0);
                gl.drawBuffers([gl.NONE]);
                gl.readBuffer(gl.NONE);
            }
            else {
                this.texture = texture2D(gl, width, height, hdr ? gl.RGBA16F : gl.RGBA8, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
                if (depth) {
                    this.depth = gl.createRenderbuffer();
                    if (!this.depth) throw new Error('Unable to allocate WebGL renderbuffer');
                    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
                    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
                    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
                }
            }
            const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            if (!ok) throw new Error('Incomplete framebuffer');
        } catch (e) {
            try { gl.bindFramebuffer(gl.FRAMEBUFFER, null); } catch {}
            if (this.framebuffer) try { gl.deleteFramebuffer(this.framebuffer); } catch {}
            if (this.texture) try { gl.deleteTexture(this.texture); } catch {}
            if (this.depth) try { gl.deleteRenderbuffer(this.depth); } catch {}
            this.framebuffer = this.texture = this.depth = null;
            throw e;
        }
    }
    dispose() {
        const {gl,framebuffer,texture,depth}=this;
        this.framebuffer=this.texture=this.depth=null;
        releaseAll([
            () => { if(framebuffer)gl.deleteFramebuffer(framebuffer); },
            () => { if(texture)gl.deleteTexture(texture); },
            () => { if(depth)gl.deleteRenderbuffer(depth); }
        ]);
    }
}
function lightMatrix(direction, center, extent) {
    const eye = center.map((v, i) => v + direction[i] * extent * 2);
    const camera = new Camera3D({ eye, target: center });
    const { right: r, up: u, forward: f } = camera.basis();
    const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    const view = new Float64Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);
    const near = .1, far = extent * 4;
    const ortho = new Float64Array([1 / extent, 0, 0, 0, 0, 1 / extent, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);
    return Mat4.multiply(ortho, view);
}
class AdvancedRenderer extends Renderer {
    constructor(canvas) {
        super(canvas);
        const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
        if (!gl)
            throw new Error('WebGL 2 unavailable');
        this.hdr = !!gl.getExtension('EXT_color_buffer_float');
        this.options = { exposure: 1, bloom: .38, shadows: true, lightPower: 5, lightAngle: -.7, shadowExtent: 14, shadowCenter: [0, 1, 0], shadowSize: 1024 };
        this.programs = [];
        this.staging = new InstanceStaging();
        this.instanceCapacity = 0;
        this.targets = [];
        try {
            this.main = this.make(VS, FS, 'vp lightVP baseColor eye lightDir metallic roughness emission lightPower textureScale selected useTexture shadows surfaceMap shadowMap');
            this.depthProgram = this.make(DEPTH_VS, DEPTH_FS, 'lightVP');
            this.blur = this.make(QUAD, BLUR, 'image stepUV extract threshold');
            this.composite = this.make(QUAD, COMPOSITE, 'scene bloom exposure bloomStrength');
            this.instance = gl.createBuffer();
            if (!this.instance) throw new Error('Unable to allocate WebGL instance buffer');
            this.quad = gl.createVertexArray();
            if (!this.quad) throw new Error('Unable to allocate WebGL quad vertex array');
            this.meshes = new ResourceCache(g => WebGLRenderer.prototype.upload.call(this, g), r => releaseAll([
                () => gl.deleteVertexArray(r.vao), ...r.buffers.map(b => () => gl.deleteBuffer(b))
            ]));
            this.textures = new TextureBudget(t => {
                const x = texture2D(gl, t.width, t.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.pixels);
                try {
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
                    gl.generateMipmap(gl.TEXTURE_2D);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                    return x;
                } catch (e) {
                    try { gl.deleteTexture(x); } catch {}
                    throw e;
                }
            }, t => gl.deleteTexture(t));
            this.white = texture2D(gl, 1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
            this.shadow = null;
        }
        catch (e) {
            try { this.dispose(); } catch {}
            throw e;
        }
    }
    make(v, f, names) { this.assertActive(); const p = program(this.gl, v, f); this.programs.push(p); return { p, u: uniforms(this.gl, p, names) }; }
    resize(width, height, dpr = 1) {
        this.assertActive();
        if(this.allocatingTargets)throw new Error('Render target allocation in progress');
        super.resize(width, height, dpr); this.allocateTargets();
    }
    allocateTargets() {
        this.assertActive();
        if(this.allocatingTargets)throw new Error('Render target allocation in progress');
        this.allocatingTargets=true;
        try {
            const gl = this.gl, w = this.canvas.width, h = this.canvas.height;
            const previous=this.targets;
            this.targets=[];
            releaseAll(previous.map(target=>()=>target.dispose()));
            this.assertActive();
            const allocate = () => {
                const next = [];
                try {
                    for (const [x, y, d] of [[w, h, true], [Math.max(1, w >> 1), Math.max(1, h >> 1), false], [Math.max(1, w >> 1), Math.max(1, h >> 1), false]])
                        next.push(new RenderTarget(gl, x, y, { hdr: this.hdr, depth: d }));
                    return next;
                } catch (e) {
                    for (const target of next) try { target.dispose(); } catch {}
                    throw e;
                }
            };
            try {
                this.targets = allocate();
            } catch (e) {
                if (this.disposed || !this.hdr) throw e;
                this.hdr = false;
                this.targets = allocate();
            }
        } finally {
            this.allocatingTargets=false;
        }
    }
    bind(target) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null); gl.viewport(0, 0, target?.width ?? this.canvas.width, target?.height ?? this.canvas.height); }
    bindTexture(unit, texture) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); }
    draw(batch) {
        const gl = this.gl, r = this.meshes.get(batch.geometry);
        gl.bindVertexArray(r.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.instance);
        let calls=0;
        for(let offset=0;offset<batch.nodes.length;offset+=this.staging.maxInstances){
            const matrices=this.staging.pack(batch.nodes,offset);
            if(this.instanceCapacity<this.staging.data.byteLength){
                this.instanceCapacity=this.staging.data.byteLength;
                gl.bufferData(gl.ARRAY_BUFFER,this.instanceCapacity,gl.DYNAMIC_DRAW);
            }
            gl.bufferSubData(gl.ARRAY_BUFFER,0,matrices);
            for(let i=0;i<4;i++){
                gl.enableVertexAttribArray(3+i);
                gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,64,i*16);
                gl.vertexAttribDivisor(3+i,1);
            }
            gl.drawElementsInstanced(gl.TRIANGLES,r.count,r.type,0,matrices.length/16);
            calls++;
        }
        return calls;
    }
    ensureShadow(){
        this.assertActive();
        if(!this.options.shadows){const previous=this.shadow;this.shadow=null;previous?.dispose();return;}
        const requested=this.options.shadowSize;
        if(!Number.isInteger(requested)||requested<1)throw new RangeError('Invalid shadow resolution');
        const size=Math.min(requested,this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE),4096);
        if(this.shadow?.width===size)return;
        const next=new RenderTarget(this.gl,size,size,{shadow:true});
        const previous=this.shadow;this.shadow=next;previous?.dispose();
    }
    postPass(input, output, extract, horizontal) { const gl = this.gl, { p, u } = this.blur; this.bind(output); gl.useProgram(p); this.bindTexture(0, input.texture); gl.uniform1i(u.image, 0); gl.uniform2f(u.stepUV, horizontal ? 1.5 / input.width : 0, horizontal ? 0 : 1.5 / input.height); gl.uniform1i(u.extract, +extract); gl.uniform1f(u.threshold, this.hdr ? 1 : .65); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    render(root, camera, selected = null) {
        this.assertActive();
        const gl = this.gl, o = this.options;
        if (gl.isContextLost())
            throw new Error('WebGL context lost');
        if (!this.targets.length)
            this.allocateTargets();
        const [scene, b1, b2] = this.targets, all = visibleMeshes(root), vp = camera.matrix(this.canvas.width / this.canvas.height), frustum = new Frustum(vp);
        const bounds = new Map(all.map(n=>[n,worldBounds(n.geometry,n.worldMatrix)]));
        const visible = all.filter(n => frustum.intersects(bounds.get(n)));
        const geometryFor=n=>n===selected||!n.lod?n.geometry:n.lod.select(projectedDiameter(bounds.get(n),camera,this.canvas.height));
        const groups = batches(visible, selected, geometryFor), light = [Math.sin(o.lightAngle) * .65, .85, Math.cos(o.lightAngle) * .65], len = Math.hypot(...light);
        light.forEach((v, i) => light[i] = v / len);
        const lv = lightMatrix(light, o.shadowCenter, o.shadowExtent), shadowFrustum = new Frustum(lv);
        let drawCalls = 0, shadowCalls = 0, triangles = 0;
        this.ensureShadow();
        this.assertActive();
        const activeGeometry=new Set(groups.map(g=>g.geometry));
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.disable(gl.CULL_FACE);
        gl.depthMask(true);
        if (o.shadows) {
            this.bind(this.shadow);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.useProgram(this.depthProgram.p);
            gl.uniformMatrix4fv(this.depthProgram.u.lightVP, false, new Float32Array(lv));
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(1.5, 2);
            for (const g of batches(all.filter(n => n.castShadow !== false && shadowFrustum.intersects(bounds.get(n))))) {
                activeGeometry.add(g.geometry);
                shadowCalls+=this.draw(g);
            }
            gl.disable(gl.POLYGON_OFFSET_FILL);
        }
        this.bind(scene);
        gl.clearColor(.012, .019, .032, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.main.p);
        const u = this.main.u;
        gl.uniformMatrix4fv(u.vp, false, new Float32Array(vp));
        gl.uniformMatrix4fv(u.lightVP, false, new Float32Array(lv));
        gl.uniform3fv(u.eye, camera.eye);
        gl.uniform3fv(u.lightDir, light);
        gl.uniform1f(u.lightPower, o.lightPower);
        gl.uniform1i(u.shadows, +o.shadows);
        this.bindTexture(1, this.shadow?.texture ?? this.white);
        gl.uniform1i(u.shadowMap, 1);
        gl.uniform1i(u.surfaceMap, 0);
        const activeTextures = new Set();
        for (const g of groups) {
            const m = g.material;
            gl.uniform3fv(u.baseColor, m.color);
            gl.uniform1f(u.metallic, m.metallic ?? 0);
            gl.uniform1f(u.roughness, m.roughness ?? .6);
            gl.uniform1f(u.emission, m.emission ?? (m.emissive ? 1 : 0));
            gl.uniform1i(u.selected, +g.selected);
            gl.uniform1i(u.useTexture, +!!m.texture);
            gl.uniform1f(u.textureScale, m.textureScale ?? 1);
            gl.activeTexture(gl.TEXTURE0);
            if (m.texture)
                activeTextures.add(m.texture);
            this.bindTexture(0, m.texture ? this.textures.get(m.texture) : this.white);
            drawCalls+=this.draw(g);
            triangles += g.geometry.triangleCount * g.nodes.length;
        }
        gl.bindVertexArray(this.quad);
        gl.disable(gl.DEPTH_TEST);
        // Skip the blur passes when bloom is disabled; the composite weight is zero.
        let postCalls = 1;
        if (o.bloom > 0) {
            this.postPass(scene, b1, true, true);
            this.postPass(b1, b2, false, false);
            postCalls += 2;
        }
        this.bind(null);
        gl.useProgram(this.composite.p);
        const c = this.composite.u;
        this.bindTexture(0, scene.texture);
        this.bindTexture(1, o.bloom > 0 ? b2.texture : this.white);
        gl.uniform1i(c.scene, 0);
        gl.uniform1i(c.bloom, 1);
        gl.uniform1f(c.exposure, o.exposure);
        gl.uniform1f(c.bloomStrength, o.bloom);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
        this.meshes.sweep(activeGeometry);
        this.textures.sweep(activeTextures);
        return this.stats = { drawCalls, shadowCalls, postCalls, triangles, resources: this.meshes.size, textureResources: this.textures.size, visible: visible.length, culled: all.length - visible.length, hdr: this.hdr, textureBytes:this.textures.bytes, instanceCapacityBytes:this.instanceCapacity, lodMeshes:visible.filter(n=>geometryFor(n)!==n.geometry).length };
    }
    dispose() {
        if(this.disposed)return;
        super.dispose();
        const {gl,targets=[],shadow,meshes,textures,programs=[],white,instance,quad}=this;
        this.targets=[];this.shadow=null;this.programs=[];
        // Keep emptied cache objects inspectable for existing resource accounting.
        this.white=this.instance=this.quad=null;
        releaseAll([
            ...targets.map(target=>()=>target.dispose()),
            ()=>shadow?.dispose(),()=>meshes?.dispose(),()=>textures?.dispose(),
            ...programs.map(p=>()=>gl.deleteProgram(p)),
            ()=>{if(white)gl.deleteTexture(white);},
            ()=>{if(instance)gl.deleteBuffer(instance);},
            ()=>{if(quad)gl.deleteVertexArray(quad);}
        ]);
    }
}

export { PBRMaterial, SurfaceTexture, AdvancedRenderer, RenderTarget, batches, lightMatrix };
