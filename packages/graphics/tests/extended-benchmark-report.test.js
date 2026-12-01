import test from 'node:test';
import assert from 'node:assert/strict';
import {extendedWorkloads,makeExtendedReport} from './extended-benchmark-report.mjs';
const meta={checkoutSha:'a'.repeat(40),archiveSha256:'b'.repeat(64),packageTreeSha256:'c'.repeat(64),distSha256:'d'.repeat(64),lockSha256:'e'.repeat(64),
    buildScope:'extracted private archive',browser:'chromium',browserVersion:'test',node:'test',runnerPlatform:'test',cpu:'test',
    sessionKind:'fresh contexts',playwrightVersion:'test',warmup:0,samples:2,sessions:3};
const spec=extendedWorkloads('chromium')[0];
const makeSessions=()=>[1,2,3].map(session=>({session,userAgent:'test',devicePixelRatio:1,surface:{kind:'virtual-picking-viewport',logicalWidth:240,logicalHeight:240,backingWidth:null,backingHeight:null,requestedDpr:null},
    samplesMs:Object.fromEntries(spec.metrics.map(k=>[k,[session*10,session]])),
    counters:Array.from({length:2},()=>({objects:64,queries:8,hits:4,indexNodes:56,indexCandidates:4,refreshedHits:4,refreshedNodes:56,refreshedCandidates:4,bruteCandidateUpperBound:512,mutatedNodes:4})),
    terminal:{sceneChildren:0}}));
test('extended workloads preserve three spatial scales and backend-specific lifecycle coverage',()=>{
    assert.deepEqual(extendedWorkloads('chromium').slice(0,3).map(s=>s.objects),[64,256,1024]);
    assert.equal(extendedWorkloads('chromium').length,6);
    for(const engine of ['firefox','webkit'])assert.equal(extendedWorkloads(engine).length,5);
});
test('extended reports retain independent raw sessions and variation without pooling or speed limits',()=>{
    const sessions=makeSessions(),r=makeExtendedReport(meta,spec,sessions);
    assert.deepEqual(r.sessions[0].samplesMs.indexBuild,[10,1]);
    assert.deepEqual(r.variation.indexBuild,{p50BySession:[1,2,3],minP50:1,maxP50:3});
    assert.equal(r.sessions[2].timing.indexBuild.p99,30);
    sessions[0].samplesMs.indexBuild[0]=1e9;
    assert.equal(makeExtendedReport(meta,spec,sessions).sessions[0].timing.indexBuild.max,1e9);
});
test('extended reports fail on missing identity, session, raw metric, counters or cleanup',()=>{
    assert.throws(()=>makeExtendedReport({...meta,archiveSha256:undefined},spec,makeSessions()));
    assert.throws(()=>makeExtendedReport({...meta,sessions:2},spec,makeSessions().slice(0,2)));
    assert.throws(()=>makeExtendedReport(meta,spec,makeSessions().slice(0,2)));
    for(const mutate of [
        s=>s[1].session=1,s=>s[1].surface={kind:'changed'},s=>s[1].samplesMs.indexBuild=[NaN,1],
        s=>delete s[0].samplesMs.mutation,s=>delete s[0].counters[0].queries,s=>s[0].terminal.sceneChildren=1,
        s=>s[0].counters[0].queries=-1,s=>s[0].counters[0].hits=0,s=>s[0].counters[0].bruteCandidateUpperBound=1]){
        const sessions=makeSessions();mutate(sessions);assert.throws(()=>makeExtendedReport(meta,spec,sessions));
    }
});
