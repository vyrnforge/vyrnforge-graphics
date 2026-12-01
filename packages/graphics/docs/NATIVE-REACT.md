# Native-first graphics — 0.8.0 candidate

Native 2D and 3D plus React are the current implementation scope. Angular, Vue and further Elements integration are deferred; the original experimental custom element remains compatible.

## Public candidate entry points

| Entry | Responsibility |
| --- | --- |
| @vyrnforge/graphics/2d | 2D scene, affine transforms, Canvas/SVG renderers, viewport and picking |
| @vyrnforge/graphics/3d | Existing 3D engine and viewport, with explicit dimensional aliases |
| @vyrnforge/graphics/react/2d | Graphics2D React host |
| @vyrnforge/graphics/react/3d | Graphics3D React host |

The original root and 0.4 subpaths are retained for compatibility. 2D does not import 3D or React. Both native viewports use a framework-neutral internal viewport implementation that owns requestAnimationFrame, coalesced invalidation, resize and pixel limits, visibility, pause, telemetry, and disposal. Renderers and picking are dimension-specific.

React is an optional peer. React owns the host div; the native engine owns the canvas and frame loop. Callbacks are updated after commit, without viewport recreation. Changing mode/backend delegates to native methods; replacing scene, camera, pixel budget or label remounts. Keep scene and camera identities stable with useMemo or equivalent. Do not copy individual frame updates into React state unless needed; provide accessible DOM selection, text alternatives and explicit animation controls.

## Run

From packages/graphics, use the repository's supported Node version. Install dev dependencies, run npm run build, npm test and npm run typecheck. Public exports point to dist; React source uses strict TypeScript and the compiler generates its declarations. Native JS and its declarations are copied into dist. Run python -m http.server 8000, then open /examples/network2d.html, /examples/vector2d.html, /examples/tilemap.html or /examples/index.html. python build.py rebuilds the original offline 3D playground. The React TSX files are examples to import into an existing React application, not standalone bundled demos.

## Scope and limits

2D supports rectangle, circle, polygon, polyline, hierarchy, affine transforms, opacity, fill/stroke, pan/zoom, picking, quadratic and cubic Bézier paths, linear and radial gradients, inherited path clipping, and basic Canvas text with caller-provided layout bounds. Canvas draws the exact curves; CPU hit tests sample curves, and text selection uses layout bounds rather than glyph outlines. Text is single-line; caller provides font and dimensions. It is not yet a complete vector or game engine: rich text, sprite atlases, spatial acceleration, retained SVG diffing and GPU 2D remain future work. Hit tests are geometric approximations; stroke joins and CSS alpha are not fully represented. The 3D renderer algorithms are unchanged.

This is a private evaluation candidate outside the seven-package workspace. The React subpaths are provisional until the approved architecture determines whether to project them into the existing React port. No workspace registration or release is authorized by this change. Full browser and React runtime/Strict Mode validation, hardware GPU, accessibility, TypeScript and repository CI are required before promotion.


The 0.7 React 2D backend type includes `svg`; the shared typed viewport contract accepts HTMLCanvasElement or SVGSVGElement. See ADVANCED-2D.md for backend limitations.


## 0.8 performance
Native renderers share culling, tile ranges and opaque runs. React receives the same telemetry and renderer improvements. Explicit snapshot SceneIndex2D is available independently. See PERFORMANCE-2D.md.
