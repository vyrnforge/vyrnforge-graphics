# Graphics 0.8 — performance engineering

## Implemented
- Both renderers skip offscreen shapes using conservative transformed AABBs. Bézier control hulls and stroke margins avoid underestimating bounds. Text is not culled because glyphs can exceed layout bounds. Selected shapes are retained.
- Both renderers enumerate a conservative visible tile range with a one-cell guard. Contiguous same-index opaque six-digit hex tiles merge into horizontal runs. Other paints and images remain separate. This is range-based iteration, not chunk storage or GPU batching.
- SceneIndex2D is a reusable median-split BVH over a scene snapshot. Query returns candidates in paint order; pick uses the shared narrow-phase logic. Explicit refresh is required after scene edits. Default viewport picking stays fresh and linear to preserve compatibility with direct mutable scene properties. Rendering culling still traverses the scene each frame, not the BVH.
- SVG retains per-visible-shape subtrees. Unchanged subtrees are reused; transform and opacity patch attributes; changed geometry, paint, clips or visible tile runs rebuild the affected subtree. Removed and offscreen shapes release records. Camera changes update a shared group.
- Canvas image cache retains up to 32 inactive URLs by recency and suppresses offscreen load invalidations. Active visible resources are not capped. This is a count limit, not a decoded-byte memory budget.
- React stays strict TypeScript, with unchanged component API and shared telemetry.

## Evidence (operation counts, not elapsed time)
- 81 rays, 1,601 objects: indexed hit results matched fresh linear picking, 45 candidate records total (maximum two per ray). Linear candidate population upper bound was 129,681, not actual narrow-phase checks; linear picking exits early. Index construction excluded.
- 256×256 uniform color map, 16px tiles, 320×240 viewport at zoom 1: 65,536 total cells, 396 candidate cells including guard, 18 horizontal runs/draw operations for terrain. Other zooms, colors, images and rotations yield different counts.
- Unchanged two-shape SVG scene: zero new shape subtrees and zero new DOM allocations in mock; transform-only change preserved identity. Paint edits rebuilt one subtree. Reordering and culling verified.
- 18 native 2D cases passed in isolated JavaScript with mocked DOM and Canvas. Full npm build, actual browser rendering/FPS, React runtime, strict compiler and workspace CI not executed.

## Demo
Run npm install and npm run build from packages/graphics, then python -m http.server 8000. Open /examples/performance2d.html. The demo has 65,536 cells and 4,096 markers. React TSX example uses same scene. Native demo uses explicit index for static-scene picking.

## Remaining
Dirty subtree tracking, incrementally maintained indexes, tile chunk caches, sprite atlases, GPU instancing, hard byte budgets and browser benchmarks. No production FPS or memory guarantee. 3D renderer algorithms unchanged.
