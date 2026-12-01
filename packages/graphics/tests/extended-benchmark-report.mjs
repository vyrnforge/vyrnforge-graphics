import assert from 'node:assert/strict';
import {distribution} from './benchmark-report.mjs';

const spatialMetrics=['indexBuild','brutePickBatch','indexedPickBatch','mutation','indexRefresh','refreshedPickBatch'];
const spatialCounters=['objects','queries','hits','indexNodes','indexCandidates','refreshedHits','refreshedNodes','refreshedCandidates','bruteCandidateUpperBound','mutatedNodes'];
const churnMetrics=['mutation','render'];
const churnCounters=['shapes','drawCalls','resources','created','removed','retainedRecords','domNodes'];
export function extendedWorkloads(engine){
    return [
        ...[8,16,32].map(side=>({id:'grid-pick-refresh-2d-v1',backend:'scene-index-2d',side,objects:side*side,
            queries:8,mutatedNodes:4,metrics:spatialMetrics,counters:spatialCounters,terminal:['sceneChildren']})),
        ...['canvas2d','svg'].map(backend=>({id:'shape-churn-2d-v1',backend,stable:16,replaced:8,
            metrics:churnMetrics,counters:churnCounters,terminal:['retainedRecords','domNodes','imageEntries','disposed']})),
        ...(engine==='chromium'?[{id:'mesh-texture-churn-3d-v1',backend:'webgl2',activeMeshes:2,textureSize:16,budgetTextures:3,
            metrics:churnMetrics,counters:['drawCalls','triangles','geometryResources','textureResources','estimatedTextureBytes','instanceCapacityBytes'],
            terminal:['geometryResources','textureResources','estimatedTextureBytes','disposed']}]:[])
    ];
}
const sorted=a=>[...a].sort();
function checkFields(value,keys,label){
    assert(value&&typeof value==='object'&&!Array.isArray(value),label+' missing');
    assert.deepEqual(sorted(Object.keys(value)),sorted(keys),label+' keys mismatch');
}
function checkCounts(value,keys,label){
    checkFields(value,keys,label);
    for(const k of keys)assert(Number.isSafeInteger(value[k])&&value[k]>=0,label+' invalid '+k);
}
export function makeExtendedReport(meta,spec,sessions){
    for(const [key,len] of [['checkoutSha',40],['archiveSha256',64],['packageTreeSha256',64],['distSha256',64],['lockSha256',64]])
        assert(typeof meta[key]==='string'&&new RegExp('^[a-f0-9]{'+len+'}$').test(meta[key]),'Missing provenance: '+key);
    assert.equal(meta.buildScope,'extracted private archive');
    for(const key of ['browser','browserVersion','node','runnerPlatform','cpu','sessionKind','playwrightVersion'])
        assert(typeof meta[key]==='string'&&meta[key].length>0,'Missing environment: '+key);
    assert(Number.isSafeInteger(meta.sessions)&&meta.sessions>=3,'At least three separate sessions required');
    assert(Number.isSafeInteger(meta.samples)&&meta.samples>0&&Number.isSafeInteger(meta.warmup)&&meta.warmup>=0);
    assert.equal(sessions.length,meta.sessions,'Session count mismatch');
    const records=sessions.map((s,i)=>{
        assert.equal(s.session,i+1,'Session order mismatch');
        assert(typeof s.userAgent==='string'&&s.userAgent.length>0);
        assert(Number.isFinite(s.devicePixelRatio)&&s.devicePixelRatio>0);
        assert.deepEqual(s.surface,sessions[0].surface,'Surface configuration changed across sessions');
        assert.equal(s.userAgent,sessions[0].userAgent,'User agent changed across sessions');
        assert.equal(s.devicePixelRatio,sessions[0].devicePixelRatio,'Device pixel ratio changed across sessions');
        checkFields(s.samplesMs,spec.metrics,'Timing metrics');
        const timing=Object.fromEntries(spec.metrics.map(k=>{
            assert.equal(s.samplesMs[k].length,meta.samples,'Timing count mismatch: '+k);
            return [k,distribution(s.samplesMs[k])];
        }));
        assert.equal(s.counters.length,meta.samples,'Counter count mismatch');
        for(const row of s.counters)checkCounts(row,spec.counters,'Counters');
        checkCounts(s.terminal,spec.terminal,'Terminal counters');
        for(const k of spec.terminal)assert.equal(s.terminal[k],k==='disposed'?1:0,'Cleanup mismatch: '+k);
        const counterSummary=Object.fromEntries(spec.counters.map(k=>{
            const values=s.counters.map(row=>row[k]);
            return [k,{first:values[0],last:values.at(-1),peak:Math.max(...values)}];
        }));
        return {...s,timing,counterSummary};
    });
    const variation=Object.fromEntries(spec.metrics.map(k=>{
        const p50BySession=records.map(s=>s.timing[k].p50);
        return [k,{p50BySession,minP50:Math.min(...p50BySession),maxP50:Math.max(...p50BySession)}];
    }));
    return {schema:'graphics-extended-benchmark-v1',meta,workload:spec,quantile:'nearest-rank',
        metricUnit:'ms per declared synchronous operation or batch',sessions:records,variation,
        limitations:['fresh browser contexts in one browser process, not independent machines','no pooling or timing limits',
            'CPU wall-clock only; not GPU completion, frame presentation or FPS','resource counts and estimated texture bytes are scoped, not total memory',
            'internal cache/DOM inspection is diagnostic; no physical GPU or long-duration leak qualification']};
}
