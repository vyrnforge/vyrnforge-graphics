# M5-C02 — hard integer backing-pixel limits, 2026-12-02

Tracking [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11), [PR #28](https://github.com/vyrnforge/vyrnforge-graphics/pull/28). Base main `ac41d590fa2d44e798163276604f5b3f9af9fb3e`, [L03 PR run 46812732449](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46812732449); [post-merge 46813069993](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46813069993) must qualify separately before merging this increment.

## Before — executed red evidence

Regression-only commit `297d0d5e098fa1fcc64bb0b2acebcc59b2f0cba6`, [run 46814059733](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46814059733), [Linux job 143231141315](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46814059733/job/143231141315) and [Windows job 143231141065](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46814059733/job/143231141065). Both candidates 110/115 tests pass, all five new groups fail, required gate fails. Runtime unchanged, identical GRAPHICS_PIXEL_CAP_V1, GRAPHICS_PIXEL_RESIZE_V1 and GRAPHICS_PIXEL_IMPOSSIBLE_V1 receipts.

Grid per backend: seven integer widths and heights (1,2,3,7,31,257,1000), six budgets (1,1.9,5.9,16,100.5,1000), three device DPRs (.75,1,2.5), maxDpr 1.75, modeled WebGL texture limit 31. Actual CanvasRenderer2D and base 3D Renderer resize code on mock surfaces; custom factory for WebGL sizing model, not a real context. Separate 14 named cases per backend include representable canvas-axis overflow and huge dimensions without actual allocation.

| Backend sizing | Grid cases | Violations | Worst tested area / floor(budget) |
| --- | ---: | ---: | ---: |
| Canvas 2D floor | 882 | 382 | 43 |
| Canvas 3D round | 882 | 491 | 44 |
| WebGL base round with texture cap | 882 | 406 | 31 |
| Total | 2646 | 1279 | 44 |

1000x1 (and transpose), budget 16 -> 126x1; one-pixel budget -> 31x1 (2D) or 32x1 (3D). 7x3 budget 5.9 -> 4x2 in 3D. 101x79 with synthetic WebGL texture limit 2.7 -> 3x2, exceeding the integer axis cap. A synthetic positive texture limit .5 still silently yields 1x1. At 2147483647x1 budget 16, Canvas 3D requests 185364x1. With huge budget/DPR a mock axis request 6442450941 exceeds unsigned-long canvas attribute range. Zero-size resume and CSS picks pass their old logical contract; subsequent raster sizes may violate the budget. No real huge canvas was allocated. No pixel fidelity or hardware throughput claim.

## Bounded correction and compatibility decision

Choose the old scalar DPR candidate from configured maximum, device DPR, continuous area estimate and reported positive WebGL texture limit, bounded additionally by the representable unsigned-long canvas dimension. Treat nonpositive/nonfinite device DPR as 1; unknown/nonpositive texture probe remains uncapped except representable axis. Use the native integer dimension rules (2D floors, 3D rounds, minimum one per axis) to test the candidate against floor(maxPixels) and floor(axis limit). Use exact integer comparison for areas outside JS safe-integer range. If candidate fits, return it unchanged. Otherwise use bounded monotonic search for a known-fitting lower DPR, at most 64 iterations, no post-allocation adjustment or upward scaling. A positive reported texture limit below one is impossible; report RangeError through existing WebGL fallback. Keep the old zero-size skip. The chosen scalar does not make the minimum one-pixel raster an exact isotropic DPR at extreme aspect ratios.

SVG retains logical CSS size, viewBox and stats, unaffected by raster limits; DPR-only change need not resize SVG. CSS host dimensions and picking remain unchanged, and 2D renderer continues mapping logical width/height to actual backing dimensions. Existing 3D projection still uses backing aspect ratio; severe quantization can distort visual representation relative to CSS picking at extremely small budgets. Full render/pick clip/visibility and visual parity assessment is C03, not implied by center picking. No public signature, renderer resize overload, dependency, gate, license/version or publication change.

This is a hard **SDK viewport backing attribute** area cap for built-in raster resizing, not total GPU memory, aggregate scene/bloom/shadow/texture allocations, physical canvas support or total GPU resource bytes. Custom 3D renderer factories still receive logical size and bounded scalar DPR and are responsible for honoring the sizing contract; direct renderer.resize has no viewport budget. Known WebGL MAX_TEXTURE_SIZE is a capability probe; max renderbuffer/viewport size, physical allocation support and device-specific limits may be lower. Existing error/fallback policy remains; no guaranteed allocation at a representable extreme. No claim about DPR as hard per-axis pixel-density ceiling when minimum one pixel forces a higher effective ratio.

## Executed corrected runtime evidence (intermediate head)

Head `10b0015b80ba5b947d3c6f47fe28f7ec443c4c92`, [run 46814289947](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46814289947), synthetic checkout `552520f2a65022e84279d9adaecf693f30c836f2`: both candidate jobs successful, 115/115 tests per lane, identical zero violations in 2646 grid and 42 named cases; all 1367 previously fitting grid cases retain dimensions, no changed valid or other failed cases. Nine resize/zero-resume observations pass; impossible limit .5 reports one RangeError and falls back to Canvas 5x3. Chromium packed DPR 2 receipt: 11 observations, wide 16x1, tall 1x16 for all three raster paths, 31x7 -> 8x1 (2D), 8x2 (3D/WebGL); SVG viewBox 0 0 31 7 and logical stats, Canvas round trip. Actual software WebGL drawing buffer equals requested dimensions, reported MAX_TEXTURE_SIZE 8192, full and half-resolution targets correct, zero GL errors. All center picks and CSS rects unchanged; zero remaining surfaces/errors. Archive `7269c67988e07f3c1a9ed6ec949c9990466f56f9f4b6198b0fb3b8de7731b8f5`, package tree `545782f7808c0fc12be2a293375d89d4ba2e23c506ef119cbc62d88b4aeeb398`, dist `8083379600540d03833ad1b6a43960738fcdabae895da045617264bd1dd6b503`. Final documentation-inclusive exact PR and main runs are separate.

## Qualification scope

Same five regression assertions unchanged: 2646 grid scenarios, 42 named scenarios, nine repeated resize/zero-resume observations, one impossible-limit case. Require zero integer cap violations, no dimension changes for already-fitting legacy cases, positive representable sizes, no upscale, preserved center pick, correct stats and cleanup. Exact packed browser tests at device DPR 2 run actual 2D and 3D Canvas wide/tall/fractional sizes on Chromium, Firefox and WebKit, SVG round trip, plus explicit Chromium software WebGL and its three render targets/drawing buffer; require no errors, retained CSS coordinates and clean surface removal. Preserve all 110 earlier tests and gates; final 115 tests expected. Record executed exact receipts in #11, not inferred from implementation.

VG-04-R03/R06, VG-06-R04 (resize/invalidation), VG-08 evidence convention. No production or physical GPU qualification inferred; #3 and #12 remain owner/manual/device gates.
