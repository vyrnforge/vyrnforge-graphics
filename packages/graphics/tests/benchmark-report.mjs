import assert from 'node:assert/strict';

export const schema = 'graphics-benchmark-v1';

export function distribution(samples) {
    assert(Array.isArray(samples) && samples.length > 0, 'Nonempty samples required');
    assert(Array.from(samples).every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0), 'Invalid timing sample');
    const sorted = [...samples].sort((a,b) => a-b);
    const q = p => sorted[Math.ceil(p*sorted.length)-1];
    return { count: sorted.length, min: sorted[0], p50: q(.5), p95: q(.95), p99: q(.99), max: sorted.at(-1) };
}

export function sampleCount(value, fallback, allowZero = false) {
    const n = value === undefined ? fallback : Number(value);
    assert(Number.isSafeInteger(n) && n >= (allowZero ? 0 : 1) && (value === undefined || /^\d+$/.test(value)), 'Invalid benchmark sample count');
    return n;
}

export function summarizeCounters(samples) {
    assert(Array.isArray(samples) && samples.length > 0, 'Counter samples required');
    const keys = Object.keys(samples[0]).sort();
    assert(keys.includes('drawCalls') && keys.includes('resources'), 'Required renderer counters absent');
    for (const row of samples) {
        assert.deepEqual(Object.keys(row).sort(), keys, 'Inconsistent counter keys');
        for (const key of keys) assert(typeof row[key] === 'number' && Number.isFinite(row[key]) && row[key] >= 0, 'Invalid counter: '+key);
    }
    return Object.fromEntries(keys.map(key => {
        const values = samples.map(row => row[key]);
        return [key, {first:values[0],last:values.at(-1),peak:values.reduce((a,b)=>Math.max(a,b),0)}];
    }));
}

export function makeReport(meta, result) {
    assert(/^[a-f0-9]{40}$/.test(meta.checkoutSha), 'Exact checkout required');
    assert(/^[a-f0-9]{64}$/.test(meta.distSha256), 'Build digest required');
    assert(/^[a-f0-9]{64}$/.test(meta.archiveSha256), 'Archive digest required');
    assert(/^[a-f0-9]{64}$/.test(meta.packageTreeSha256), 'Package tree digest required');
    assert.equal(meta.buildScope,'extracted private archive','Packed benchmark scope required');
    for (const key of ['browser','browserVersion','node','platform','cpu','userAgent','workload','backend','acceleration']) {
        assert(typeof meta[key] === 'string' && meta[key].length > 0, 'Missing metadata: '+key);
    }
    assert(Number.isSafeInteger(meta.warmup) && meta.warmup >= 0, 'Invalid warmup');
    assert(Number.isSafeInteger(meta.samples) && meta.samples > 0, 'Invalid sample count');
    assert.equal(result.ms.length,meta.samples,'Timing count mismatch');
    assert.equal(result.counters.length,meta.samples,'Counter count mismatch');
    assert.equal(result.backend,meta.backend,'Backend mismatch');
    for(const key of ['logicalWidth','logicalHeight','devicePixelRatio']) {
        assert(Number.isFinite(result.surface[key]) && result.surface[key] > 0,'Missing surface metadata: '+key);
    }
    for(const key of ['backingWidth','backingHeight','requestedDpr']) {
        if(meta.backend==='svg') assert.equal(result.surface[key],null,'SVG has no renderer-owned raster backing: '+key);
        else assert(Number.isFinite(result.surface[key]) && result.surface[key] > 0,'Missing raster metadata: '+key);
    }
    const timing = distribution(result.ms);
    return {schema,meta, surface:result.surface,metric:'cpu-render-call-wall-ms',quantile:'nearest-rank',
        timing, samplesMs:result.ms, counters:result.counters, counterSummary:summarizeCounters(result.counters),
        limitations:['not GPU completion','not frame presentation or FPS','not total process/device memory','smoke sample; not performance qualification']};
}
