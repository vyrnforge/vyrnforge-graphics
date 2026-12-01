# Validation — V10

## Executed checks

- Node 22: eight test entries passed, including three migrated V9 regression files and five lifecycle/adapter tests. BVH matched all 49 reference rays; 903,168 baseline triangle checks vs 378 BVH checks after construction. One warm-cache run: 240.51 ms vs 1.26 ms. Not a universal benchmark.
- TypeScript strict consumer fixture: passed, including expected compile errors for invalid modes, material values and mesh geometry. Declarations are hand-maintained.
- Chromium (headless): in-page harness rendered standalone import-map demo, validated object selection via DOM, animation start/stop, idle frame count stability, unmount/remount, backend fallback and real custom element connect/disconnect/reconnect. No JS page errors. Direct file navigation blocked by environment policy, so file:// launch not independently tested.
- Fault injection: failed initialization, synthetic context-loss event, runtime render failure, pixel budget, visibility pause, frame coalescing and idempotent disposal. React adapter tested with injected fake hooks only.
- WebGL 2 browser probe returned false even with software-renderer flags. Full advanced GPU rendering, visual shadow/bloom correctness, GPU context recovery on actual hardware and hardware performance remain unverified. V9's previous native GLES shader compile/link result is inherited evidence, not a new browser test.

## Required before production

1. Real GPU matrix: Chromium, Firefox, Safari on representative Windows, macOS, mobile hardware; verify HDR and RGBA8 fallback, instanced draws, shadows/bloom, repeated resize, context loss, memory trends.
2. Real React integration including Strict Mode and app navigation; evaluate Vue/Angular/Svelte wrappers only as needed.
3. Bundler and installed-package consumer tests across supported app build tools, API declaration audit and tree-shaking size budgets.
4. Long-run benchmark for frame time p50/p95/p99, resource growth, scene loading and culling on defined workloads. Avoid treating warm-cache BVH speedup as GPU FPS.
5. Accessibility and responsive interaction audit; motion preferences and accessible data alternatives.
6. Migrate existing V9 examples and confirm astronomy renderer parity; publish only after code review, license decision and API versioning policy.

Repository import: original Node tests and strict consumer compilation were re-run before import. Full repository CI and physical GPU validation are pending.


## 0.5 validation
Four new 2D test cases and the React lifecycle contract were executed in an isolated JavaScript harness using authored module bodies and mocked DOM/React hooks. This is not a browser or installed React runtime test. Node ESM, strict TypeScript, React SSR, real browser lifecycle, hardware WebGL and monorepo CI need to be run on the new commit. The prior 0.4 validation remains historical, not evidence of full 0.5 compatibility.


## 0.6 validation
The seven native 2D test cases (four 0.5 regressions plus three vector feature tests) passed in the isolated JavaScript harness using authored module bodies and mocked Canvas/DOM. Tests cover immutable path snapshots, curve sampling, even-odd/nonzero fill, nested transformed clip picking, text layout bounds and native draw commands. The new React source uses strict TypeScript with declaration emission and no handwritten adapter declarations. TypeScript compiler and React packages were not available together in the connected execution environment; the npm registry was unreachable from the local environment. Build, real typecheck against React types, SSR, browser rendering, full 3D regression and monorepo CI remain pending. No GPU or React runtime certification is claimed.


## 0.7 validation
All 12 native 2D tests passed in an isolated JavaScript harness executing the authored module bodies with mocked DOM and Canvas (7 prior plus 5 new). New evidence covers stable layer/pick order, occupied/empty tile selection and editing, image URL checks, Canvas resource deduplication/invalidation/disposal, SVG node construction including gradient IDs and clipping, and Canvas/SVG switching with retained selection and idle scheduling. This is not actual browser rendering or installed-package ESM validation. A real-browser smoke fixture and strict type fixtures were added but not run. The connected execution environment cannot run the installed React/TypeScript build; local direct GitHub clone DNS resolution failed. React and browser visual parity, full regression and workspace CI are pending.


## 0.8 validation
18 native 2D cases passed against final authored module bodies in an isolated JavaScript harness with mocked DOM/Canvas. Six new cases cover indexed selection parity, conservative culling, visible tile ranges, run batching, retained SVG identity and inactive image cache. 81 rays over 1,601 objects returned identical picks, 45 indexed candidates total (maximum two per ray); 129,681 is the baseline population upper bound, not observed exact comparison count. Uniform 65,536-cell map produced 396 candidate cells and 18 runs in a 320×240 view. No browser FPS or decoded-memory measurements. Full installed ESM build, strict TS, actual React runtime, GPU, browser parity, 3D regressions and workspace CI remain unverified. See PERFORMANCE-2D.md.


## 0.10.0-rc.1
Three existing 3D regression files and four new 3D quality tests passed in the isolated JS module-body harness. Four new cases cover LOD, affine bounds, instance staging and texture-cache budget. The 18 previous 2D tests are unchanged. Actual package, TypeScript, React and browser checks are implemented as dedicated fixtures but require executed CI evidence. Prior 0.8 monorepo PR Validation failed with Unknown packed-package scope: graphics; see RELEASE-CANDIDATE.md. No v1.0 certification.
