import test from 'node:test';
import assert from 'node:assert/strict';
import {distribution,sampleCount,summarizeCounters,makeReport} from './benchmark-report.mjs';

test('benchmark distribution uses nearest rank, preserves raw order and rejects invalid observations',()=>{
    const samples=[9,1,5,0,3];
    assert.deepEqual(distribution(samples),{count:5,min:0,p50:3,p95:9,p99:9,max:9});
    assert.deepEqual(samples,[9,1,5,0,3]);
    assert.deepEqual(distribution([0]),{count:1,min:0,p50:0,p95:0,p99:0,max:0});
    for(const invalid of [[],[NaN],[Infinity],[-1],['1'],[null],Array(2)]) assert.throws(()=>distribution(invalid));
});
test('benchmark sample settings and scoped counter summaries validate structure, not speed',()=>{
    assert.equal(sampleCount(undefined,20),20);
    assert.equal(sampleCount('0',5,true),0);
    for(const invalid of ['','0','-1','1.5','NaN','1e2']) assert.throws(()=>sampleCount(invalid,20));
    const rows=[{drawCalls:1,resources:2},{drawCalls:3,resources:1}];
    assert.deepEqual(summarizeCounters(rows),{drawCalls:{first:1,last:3,peak:3},resources:{first:2,last:1,peak:2}});
    assert.throws(()=>summarizeCounters([{drawCalls:1}]));
    assert.throws(()=>summarizeCounters([...rows,{drawCalls:1,resources:-1}]));
    assert.throws(()=>summarizeCounters([...rows,{drawCalls:1,resources:1,other:3}]));
});
test('benchmark report retains scope and rejects missing or inconsistent evidence',()=>{
    const meta={checkoutSha:'a'.repeat(40),distSha256:'b'.repeat(64),archiveSha256:'c'.repeat(64),packageTreeSha256:'d'.repeat(64),buildScope:'extracted private archive',browser:'chromium',browserVersion:'test',node:'test',platform:'test',cpu:'test',
        userAgent:'test',workload:'grid-pan-2d-v1',backend:'canvas2d',acceleration:'unknown',warmup:0,samples:2};
    const result={backend:'canvas2d',ms:[0,100000],counters:[{drawCalls:1,resources:0},{drawCalls:2,resources:0}],
        surface:{logicalWidth:320,logicalHeight:240,backingWidth:320,backingHeight:240,requestedDpr:1,devicePixelRatio:1}};
    const record=makeReport(meta,result);
    assert.equal(record.metric,'cpu-render-call-wall-ms');assert.equal(record.timing.p99,100000);
    assert.deepEqual(record.samplesMs,result.ms);
    assert.throws(()=>makeReport({...meta,checkoutSha:'unknown'},result));
    assert.throws(()=>makeReport({...meta,archiveSha256:undefined},result));
    assert.throws(()=>makeReport({...meta,buildScope:'built dist'},result));
    assert.throws(()=>makeReport({...meta,samples:3},result));
    assert.throws(()=>makeReport(meta,{...result,backend:'svg'}));
    assert.throws(()=>makeReport(meta,{...result,counters:[]}));
    const svgMeta={...meta,backend:'svg'};
    const svgResult={...result,backend:'svg',surface:{...result.surface,backingWidth:null,backingHeight:null,requestedDpr:null}};
    assert.equal(makeReport(svgMeta,svgResult).surface.backingWidth,null);
    assert.throws(()=>makeReport(svgMeta,{...svgResult,surface:result.surface}));
    assert.throws(()=>makeReport(meta,{...result,surface:svgResult.surface}));
});
