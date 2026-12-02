import { releaseAll } from '../shared/release.js';

/** Explicit opt-in LOD; canonical geometry remains the picking geometry. */
export class GeometryLOD {
    constructor(levels){
        if(!Array.isArray(levels)||!levels.length)throw new RangeError('LOD levels required');
        this.levels=Object.freeze(levels.map(({minPixels,geometry})=>{
            if(!Number.isFinite(minPixels)||minPixels<0||!geometry?.positions||!geometry?.indices)throw new TypeError('Invalid LOD level');
            return Object.freeze({minPixels,geometry});
        }).sort((a,b)=>b.minPixels-a.minPixels));
        if(this.levels.at(-1).minPixels!==0||new Set(this.levels.map(l=>l.minPixels)).size!==this.levels.length)throw new RangeError('LOD needs unique thresholds and a zero fallback');
    }
    select(pixels){return this.levels.find(l=>pixels>=l.minPixels)?.geometry??this.levels[0].geometry;}
}
/** Conservative screen diameter of world-space bounding sphere. Near plane => highest detail. */
export function projectedDiameter(bounds,camera,viewportHeight){
    const center=bounds.min.map((v,i)=>(v+bounds.max[i])/2);
    const radius=Math.hypot(...bounds.max.map((v,i)=>(v-bounds.min[i])/2));
    const {forward}=camera.basis();
    const depth=center.reduce((s,v,i)=>s+(v-camera.eye[i])*forward[i],0);
    if(depth-radius<=camera.near)return Infinity;
    return radius*viewportHeight/(Math.tan(camera.fov/2)*(depth-radius));
}
/** Reusable CPU staging storage; cap each draw to bound allocations. */
export class InstanceStaging {
    constructor(maxInstances=4096){
        if(!Number.isInteger(maxInstances)||maxInstances<1||maxInstances>65536)throw new RangeError('Invalid instance limit');
        this.maxInstances=maxInstances;this.data=new Float32Array(0);
    }
    pack(nodes,start=0){
        const count=Math.min(this.maxInstances,nodes.length-start);
        if(count<0||!Number.isInteger(start)||start<0)throw new RangeError('Invalid instance offset');
        const size=count*16;
        if(this.data.length<size)this.data=new Float32Array(Math.min(this.maxInstances*16,2**Math.ceil(Math.log2(size))));
        for(let i=0;i<count;i++)this.data.set(nodes[start+i].worldMatrix,i*16);
        return this.data.subarray(0,size);
    }
}
export function textureBytes3D(texture){
    let w=texture.width,h=texture.height,bytes=0;
    do{bytes+=w*h*4;if(w===1&&h===1)break;w=Math.max(1,w>>1);h=Math.max(1,h>>1);}while(true);
    return bytes;
}
/** Evict inactive GPU textures by last use; never evict textures used by the current frame. */
export class TextureBudget {
    constructor(create,destroy,budget=64*1024*1024){this.create=create;this.destroy=destroy;this.budget=budget;this.entries=new Map();this.bytes=0;this.disposing=false;}
    get(key){
        if(this.disposing)throw new Error('Texture budget disposing');
        let entry=this.entries.get(key);
        if(!entry){entry={value:this.create(key),bytes:textureBytes3D(key)};this.bytes+=entry.bytes;}
        this.entries.delete(key);this.entries.set(key,entry);return entry.value;
    }
    sweep(active){
        const victims=[];
        for(const [key,e] of this.entries){
            if(this.bytes<=this.budget)break;
            if(active.has(key))continue;
            this.entries.delete(key);this.bytes-=e.bytes;victims.push(e.value);
        }
        releaseAll(victims.map(value=>()=>this.destroy(value)));
    }
    get size(){return this.entries.size;}
    dispose(){
        if(this.disposing)return;
        this.disposing=true;
        const values=[...this.entries.values()].map(e=>e.value);
        this.entries.clear();this.bytes=0;
        try{releaseAll(values.map(value=>()=>this.destroy(value)));}
        finally{this.disposing=false;}
    }
}
