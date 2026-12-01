import test from 'node:test';
import assert from 'node:assert/strict';
import {ImageCache2D} from '../dist/2d/images.js';
test('inactive image cache retains only recent resources and ignores offscreen completion',()=>{
    let invalidations=0;
    const images=[];
    const cache=new ImageCache2D({createElement(){const image={};images.push(image);return image;}},()=>invalidations++,2);
    cache.get('one.png');cache.get('two.png');cache.get('three.png');
    cache.sweep(new Set(['three.png']));
    assert.equal(cache.entries.size,3);
    images[0].onload();assert.equal(invalidations,0);
    cache.get('one.png');cache.get('four.png');cache.sweep(new Set(['four.png']));
    assert.equal(cache.entries.size,3);assert.equal(cache.entries.has('two.png'),false);
    assert.equal(images[1].onload,null);
    assert.equal(cache.get('one.png'),images[0]);
    cache.dispose();assert.equal(cache.entries.size,0);assert.equal(images[0].onload,null);
});

test('late callbacks from evicted and disposed image entries cannot invalidate or replace current state',()=>{
    let invalidations=0;const images=[];
    const cache=new ImageCache2D({createElement(){const image={};images.push(image);return image;}},()=>invalidations++,0);
    cache.get('one.png');const oldLoad=images[0].onload,oldError=images[0].onerror;
    cache.sweep(new Set());assert.equal(cache.entries.size,0);
    cache.get('one.png');const current=cache.entries.get('one.png');
    oldLoad();oldError();assert.equal(invalidations,0);assert.equal(current.state,'loading');
    const lateLoad=images[1].onload,lateError=images[1].onerror;
    cache.dispose();lateLoad();lateError();
    assert.equal(invalidations,0);assert.equal(cache.entries.size,0);
    assert.equal(cache.get('one.png'),null);assert.equal(images.length,2);
});
