# API inventory

[Named export inventory](inventory.json) records all twelve manifest entrypoints, each named symbol's declaration origin and runtime/type-only classification. A class has a runtime value and may also be used as a type; runtime does not mean type absence. Aliases preserve the original declaration name. The inventory is a dated snapshot of current source, verified by TypeScript's built declaration module exports and actual ESM namespace imports in the candidate tests. No declaration or runtime symbol is added, removed or reclassified by documentation. The local static reference additionally enumerates packed declaration signatures and declared public members, including overload declarations and base-class references. It is not semantic or stable ABI qualification.

| Path | Runtime names | Type-only names |
| --- | ---: | ---: |
| `.` | 31 | 20 |
| `./core` | 7 | 6 |
| `./rendering` | 9 | 4 |
| `./spatial` | 7 | 2 |
| `./advanced` | 6 | 2 |
| `./viewport` | 2 | 6 |
| `./web-component` | 1 | 1 |
| `./react` | 1 | 2 |
| `./2d` | 29 | 23 |
| `./3d` | 38 | 20 |
| `./react/2d` | 1 | 1 |
| `./react/3d` | 1 | 1 |

The generated local API page lists every distinct declaration origin and its aliases, plus referenced React supporting types. Signatures are extracted from the exact candidate with the pinned TypeScript compiler; declared public members are shown, inherited members are found via base classes. The following source-reviewed behavior is limited to these entrypoints, not an exhaustive error or compatibility guarantee. M5 owns behavioral/compatibility assessment. Source declaration paths in inventory are repository-relative, not supported deep imports. TypeScript source paths for adapters are authoritative before emission. See [VG-05](../../standards/VG-05.md) and [compatibility](../compatibility.md).

## Viewport ownership and lifecycle

Both viewport constructors require a host with an owner document, scene and camera; nonzero host dimensions are needed for drawing, not constructor validation. A zero-size host suppresses drawing until a later invalidation or resize. viewport owns surface, renderer, resize/visibility listeners and frame scheduling; scene/camera remain caller-owned. `setBackend(backend)` returns effective backend, not requested. The current implementation constructs replacement before releasing prior renderer, falls back to Canvas for failed non-Canvas initialization and does not automatically restore WebGL. `setMode(mode)`, `setPaused(paused)`, `invalidate()` and `select(node)` request a frame, coalesced with pending work and suppressed while hidden/disposed. Pausing continuous updates does not disable explicit redraws. Continuous update receives seconds clamped to 0.1, paused or hidden suppresses continuous updates. `subscribe(listener)` returns unsubscribe; stats are frozen scoped snapshots, not GPU timing or total memory. `dispose()` is idempotent; active operations after disposal throw Error. Invalid mode/backend or pixel settings throw RangeError; missing host/scene/camera throws TypeError. Some construction or explicit backend failures throw synchronously; non-Canvas fallback, update, draw, listener and renderer-disposal errors are reported through onError where provided; update errors pause; canvas render failure pauses; listener exceptions are reported. Construction rolls back acquired surface, frame, observers and listeners on failure. Explicit replacement retains the previous renderer until attachment/scheduling succeeds; nested backend changes during a transition throw Error, and disposal takes precedence. A callback that replaces a renderer during update or stats notification defers new rendering until its own frame and stops obsolete notification. Cleanup is best effort if host/device methods themselves throw; factory-internal allocations not returned to the viewport remain the factory's responsibility. See [M5 lifecycle evidence](../../standards/M5-lifecycle-acquisition.md).

Raster viewport backing dimensions respect `floor(maxPixels)` (default 4,000,000), the configured `maxDpr` (default 1.5), device DPR and known positive WebGL texture dimension limit. Native rounding and minimum one pixel per axis are accounted for before resize; already-fitting sizes are preserved. Raster stats report actual backing dimensions, SVG stats/viewBox report logical CSS dimensions; raster budgets do not constrain SVG logical size. `pick` remains in CSS coordinates. At tiny budgets integer quantization can change the backing aspect ratio; 3D projection still uses that ratio. This cap is per viewport backing surface, not all offscreen/texture memory or guaranteed device allocation. Direct renderer `resize` and custom factories do not acquire a new budget contract; custom factories must honor the supplied logical dimensions and DPR. See [M5-C02 evidence](../../standards/M5-pixel-limits.md).

Source: [2D declarations](../../packages/graphics/src/2d/index.d.ts), [3D viewport declarations](../../packages/graphics/src/viewport.d.ts), [shared viewport implementation](../../packages/graphics/src/shared/viewport.js), [2D renderer](../../packages/graphics/src/2d/renderer.js), [3D viewport](../../packages/graphics/src/viewport.js).

## Coordinates and mutation

- `GraphicsViewport2D.pick(x,y)` and `GraphicsViewport3D.pick(clientX,clientY)` accept client CSS pixels, not backing-buffer pixels. Outside/zero-size surface returns null. The 2D result includes node/world/local and optional tile; the 3D hit contains mesh, distance, point and triangle.
- `pick2D(scene,camera,x,y,w,h)`, `SceneIndex2D.pick(camera,x,y,width,height,stats?)` and `Camera2D.screenToWorld(x,y,w,h)` use logical viewport-relative coordinates. SceneIndex2D is an explicit snapshot; refresh after edits. `Camera3D.ray(x,y,width,height)` likewise uses logical viewport coordinates; raycast takes a world ray. Camera eye equal to target fails when computing basis.
- Node mutation is explicit: call invalidate after scene/camera edits in demand mode. 2D transforms use finite numbers, zoom must be positive, add rejects invalid node/cycles; 3D SceneNode rejects scene cycles. Shape and tile factories validate geometry/indices in selected cases, not a guarantee all mutable fields are validated. Geometry rejects invalid triangle positions/indices/colors. Angles are radians. Caller retains model and resources referenced by it.

Source: [2D scene](../../packages/graphics/src/2d/scene.js), [2D index](../../packages/graphics/src/2d/spatial.js), [3D core](../../packages/graphics/src/core.js), [3D rendering](../../packages/graphics/src/rendering.js).

## Optional React contracts

Graphics2D and Graphics3D accept their respective scene/camera and typed backend, mode, maxDpr, maxPixels, label, update, onError, onReady, onPick, className and style. React owns host; adapter owns viewport and click listener. Model identity, limits or label changes recreate; backend/mode changes update existing viewport; callback changes use latest callback refs without recreation. onReady may fire multiple times under StrictMode; onPick receives hit or null and viewport after picking at client CSS coordinates. onReady throwing triggers cleanup and rethrows. Do not hold a stale viewport or manually dispose an adapter-owned instance. SSR creates host only. The older createUseGraphicsViewport compatibility hook depends on options identity and disposes on cleanup. No new public path for supporting view types.

Source: [adapter](../../packages/graphics/src/react/view.ts), [2D adapter](../../packages/graphics/src/react/2d.ts), [3D adapter](../../packages/graphics/src/react/3d.ts), [legacy hook](../../packages/graphics/src/react.ts). Runnable local pages: [React 2D](../react-2d.md), [React 3D](../react-3d.md), [Native 2D](../native-2d.md), [Native 3D](../native-3d.md).
