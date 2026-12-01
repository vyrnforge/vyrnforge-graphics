const requireFinite = values => {
    if (!values.every(Number.isFinite)) throw new RangeError('Expected finite coordinates');
};

/** Immutable path snapshots. Curves are drawn exactly by Canvas, sampled for CPU picking. */
export class PathBuilder2D {
    #commands = [];
    #started = false;
    moveTo(x, y) {
        requireFinite([x, y]);
        this.#commands.push(['M', x, y]); this.#started = true;
        return this;
    }
    lineTo(x, y) { return this.#append('L', [x, y]); }
    quadraticTo(cx, cy, x, y) { return this.#append('Q', [cx, cy, x, y]); }
    cubicTo(cx1, cy1, cx2, cy2, x, y) { return this.#append('C', [cx1, cy1, cx2, cy2, x, y]); }
    close() { return this.#append('Z', []); }
    #append(op, values) {
        if (!this.#started) throw new Error('Start a path with moveTo');
        requireFinite(values);
        this.#commands.push([op, ...values]);
        return this;
    }
    build({ fillRule = 'nonzero', curveSteps = 24 } = {}) {
        if (!this.#started) throw new Error('Empty path');
        if (!['nonzero', 'evenodd'].includes(fillRule)) throw new RangeError('Invalid fill rule');
        if (!Number.isInteger(curveSteps) || curveSteps < 4 || curveSteps > 256) throw new RangeError('curveSteps must be 4..256');
        const commands = Object.freeze(this.#commands.map(c => Object.freeze([...c])));
        return Object.freeze({ type: 'path', commands, fillRule, subpaths: flatten(commands, curveSteps) });
    }
}
function flatten(commands, steps) {
    const result = [];
    let points = null, current = null;
    const start = p => { points = [p]; current = p; result.push({ points, closed: false }); };
    for (const [op, ...v] of commands) {
        if (op === 'M') { start(v); continue; }
        if (op === 'Z') {
            result.at(-1).closed = true;
            current = points[0];
            continue;
        }
        // Canvas starts a new subpath from the closed path's start after closePath.
        if (result.at(-1).closed) start([...current]);
        if (op === 'L') { points.push(v); current = v; continue; }
        const [x0, y0] = current;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps, u = 1 - t;
            points.push(op === 'Q'
                ? [u*u*x0 + 2*u*t*v[0] + t*t*v[2], u*u*y0 + 2*u*t*v[1] + t*t*v[3]]
                : [u*u*u*x0 + 3*u*u*t*v[0] + 3*u*t*t*v[2] + t*t*t*v[4],
                   u*u*u*y0 + 3*u*u*t*v[1] + 3*u*t*t*v[3] + t*t*t*v[5]]);
        }
        current = points.at(-1);
    }
    return Object.freeze(result.map(p => Object.freeze({
        closed: p.closed, points: Object.freeze(p.points.map(q => Object.freeze(q)))
    })));
}
export function tracePath2D(ctx, path) {
    for (const [op, ...v] of path.commands) {
        if (op === 'M') ctx.moveTo(...v);
        else if (op === 'L') ctx.lineTo(...v);
        else if (op === 'Q') ctx.quadraticCurveTo(...v);
        else if (op === 'C') ctx.bezierCurveTo(...v);
        else ctx.closePath();
    }
}
function distanceToSegment(x, y, a, b) {
    const dx = b[0]-a[0], dy = b[1]-a[1], length = dx*dx+dy*dy;
    const t = length ? Math.max(0, Math.min(1, ((x-a[0])*dx+(y-a[1])*dy)/length)) : 0;
    return Math.hypot(x-a[0]-dx*t, y-a[1]-dy*t);
}
export function pathContains2D(path, x, y) {
    let winding = 0, crossings = 0;
    for (const { points } of path.subpaths) {
        if (points.length < 3) continue;
        for (let i = 0; i < points.length; i++) {
            const a = points[i], b = points[(i+1)%points.length];
            if (distanceToSegment(x, y, a, b) < 1e-9) return true;
            if ((a[1]>y) === (b[1]>y)) continue;
            const edgeX = a[0] + (b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
            if (edgeX > x) { crossings++; winding += b[1]>a[1] ? 1 : -1; }
        }
    }
    return path.fillRule === 'evenodd' ? crossings%2 === 1 : winding !== 0;
}
export function pathStrokeContains2D(path, x, y, halfWidth) {
    for (const { points, closed } of path.subpaths) {
        for (let i = 0; i < points.length-(closed?0:1); i++) {
            if (distanceToSegment(x,y,points[i],points[(i+1)%points.length])<=halfWidth) return true;
        }
    }
    return false;
}
