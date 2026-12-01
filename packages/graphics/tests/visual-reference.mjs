import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export const flatScene=Object.freeze({id:'opaque-overlap-2d-v1',width:64,height:48,
    background:[0,0,255,255],rectangles:[{id:'red',bounds:[8,12,40,36],rgba:[255,0,0,255]},{id:'green',bounds:[28,16,52,32],rgba:[0,255,0,255]}]});
export function referenceFrame(stage){
    assert(['green-front','red-front'].includes(stage));
    const {width,height,background,rectangles}=flatScene,rgba=new Uint8Array(width*height*4),mask=new Uint8Array(width*height);
    const ordered=stage==='green-front'?rectangles:[...rectangles].reverse();
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        let color=background;
        for(const rect of ordered){const [l,t,r,b]=rect.bounds;if(x>=l&&x<r&&y>=t&&y<b)color=rect.rgba;}
        const offset=y*width+x;rgba.set(color,offset*4);
        // Predeclared edge exclusions: exclude one pixel on each side of integer boundaries.
        mask[offset]=+!rectangles.some(({bounds:[l,t,r,b]})=>[l,r].some(edge=>x===edge-1||x===edge)||[t,b].some(edge=>y===edge-1||y===edge));
    }
    return {width,height,rgba,mask};
}
export function compareRgba(reference,actual){
    const {width,height,rgba,mask}=reference;
    assert(Number.isSafeInteger(width)&&width>0&&Number.isSafeInteger(height)&&height>0);
    assert(rgba instanceof Uint8Array&&actual instanceof Uint8Array&&mask instanceof Uint8Array);
    assert.equal(rgba.length,width*height*4);assert.equal(actual.length,rgba.length);assert.equal(mask.length,width*height);
    let comparedPixels=0,changedPixels=0,maxChannelDelta=0,sum=0;let firstDifference=null;
    for(let i=0;i<mask.length;i++){
        assert(mask[i]===0||mask[i]===1,'Invalid comparison mask');
        if(!mask[i])continue;
        comparedPixels++;let changed=false;
        for(let c=0;c<4;c++){const delta=Math.abs(rgba[i*4+c]-actual[i*4+c]);sum+=delta;maxChannelDelta=Math.max(maxChannelDelta,delta);if(delta)changed=true;}
        if(changed){changedPixels++;if(!firstDifference)firstDifference={x:i%width,y:Math.floor(i/width)};}
    }
    assert(comparedPixels>0,'Empty comparison mask');
    return {width,height,comparedPixels,excludedPixels:mask.length-comparedPixels,changedPixels,maxChannelDelta,
        meanAbsoluteChannelDelta:sum/(comparedPixels*4),firstDifference,referenceSha256:digest(rgba),actualSha256:digest(actual),maskSha256:digest(mask),passed:changedPixels===0};
}
