function stopsOf(stops) {
    if (!Array.isArray(stops) || stops.length < 2) throw new RangeError('At least two gradient stops required');
    return Object.freeze(stops.map(({ offset, color }) => {
        if (!Number.isFinite(offset) || offset < 0 || offset > 1 || typeof color !== 'string' || !color.trim())
            throw new RangeError('Invalid gradient stop');
        return Object.freeze({ offset, color });
    }).sort((a,b) => a.offset-b.offset));
}
function coordinates(values) {
    if (!values.every(Number.isFinite)) throw new RangeError('Invalid gradient coordinates');
    return Object.freeze(values);
}
/** Paint coordinates are local to the shape, and follow its transform. */
export function linearGradient2D(x0,y0,x1,y1,stops) {
    if (x0===x1 && y0===y1) throw new RangeError('Gradient endpoints must differ');
    return Object.freeze({ type:'linear', coordinates:coordinates([x0,y0,x1,y1]), stops:stopsOf(stops) });
}
export function radialGradient2D(x0,y0,r0,x1,y1,r1,stops) {
    if (r0<0 || r1<0 || (x0===x1 && y0===y1 && r0===r1)) throw new RangeError('Invalid radial gradient circles');
    return Object.freeze({ type:'radial', coordinates:coordinates([x0,y0,r0,x1,y1,r1]), stops:stopsOf(stops) });
}
export function resolvePaint2D(ctx, paint) {
    if (typeof paint === 'string' || paint == null) return paint;
    const gradient = paint.type === 'linear'
        ? ctx.createLinearGradient(...paint.coordinates)
        : ctx.createRadialGradient(...paint.coordinates);
    for (const stop of paint.stops) gradient.addColorStop(stop.offset,stop.color);
    return gradient;
}
