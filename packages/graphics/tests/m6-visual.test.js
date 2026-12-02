import test from 'node:test';
import assert from 'node:assert/strict';
import {alphaFrame,compareAlpha,depthFrame} from './browser-m6-visual.mjs';
import {compareRgba} from './visual-reference.mjs';
test('M6 analytic alpha reference detects clip translation and wrong composition beyond one code value',()=>{
    const right=alphaFrame('right'),left=alphaFrame('left');
    assert(compareAlpha(right,right.rgba).passed);
    const changed=right.rgba.slice(),i=right.mask.findIndex(x=>x===1);
    changed[i*4]=Math.min(255,changed[i*4]+1);assert(compareAlpha(right,changed).passed);
    changed[i*4]=Math.min(255,right.rgba[i*4]+2);assert(!compareAlpha(right,changed).passed);
    const alpha=right.rgba.slice();alpha[i*4+3]=254;assert(!compareAlpha(right,alpha).passed);
    assert(!compareAlpha(right,left.rgba).passed);assert.throws(()=>alphaFrame('unknown'));
});
test('M6 analytic depth probes detect lost near occlusion and opaque clear color',()=>{
    const near=depthFrame('near-first'),far=depthFrame('far-only');
    assert(compareRgba(near,near.rgba).passed);assert(!compareRgba(near,far.rgba).passed);
    const changed=near.rgba.slice(),i=2*near.width+2;changed[i*4+3]=255;
    assert(!compareRgba(near,changed).passed);assert.throws(()=>depthFrame('unknown'));
});
