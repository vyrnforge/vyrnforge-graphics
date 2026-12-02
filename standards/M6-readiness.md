# M6 — Integrated qualification entry and release readiness, 2026-12-02

Tracking [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12); owner acceptance [#3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3). This increment is a dated evidence reconciliation and release-preparation record, not an authorization or release. Baseline `7fa892b284e9ddd37dde7d90fde3798fbb0adad9`, [main run 46817343140](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140), 5/5 successful jobs, 127/127 tests per candidate. [M5 reconciliation](M5-reconciliation.md) completed. See [machine-readable readiness](M6-readiness.json). The original M3 support register remains historical.

## Exact observed candidate

Private experimental ESM package @vyrnforge/graphics 0.10.0-rc.2, unchanged license, 12 export paths, 50 packed files, 58,316 archive bytes. SHA-256 `f42672fb0b6cf29d08dd0d8e650e48abd7bb2b41bb411c463e8d62fd226d457d`; extracted tree `cf4bc1f89bcd7433bc3e436f44570258faf894f065e2a0965993d8eb828ad98f`; dist `dabbf84813f942bffee73e3d089eda739eba6139651396e61cba2449a7221c1f`; lock `880d9a117773572ae2e3f80f2c835f13259b8f202e234b1bc4bf5ae3d4303075`. All four independent local packs byte-identical, 19 matching static output files and exact license/runtime/type checks. No retained archive, no artifact uploads; digest equality is not physical retention or an approved distribution candidate. Toolchain Node 24.18.0, npm 11.16.0, pnpm 12.16.1, React/DOM 19.3.1, TS 5.9.3, esbuild 0.28.2, Playwright 1.65.1. Registry audit clear only at observed time; not a future security assurance.

| Observation | Job | Scope |
| --- | --- | --- |
| linux chromium 159.0.8154.6 | [143242186645](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140/job/143242186645) | packed native/React, Canvas2D/SVG/Canvas3D, lifecycle, image churn, sizing, scoped visual and automated accessibility; software WebGL2 acquisition/deletion, context retry, buffer and GPU churn |
| win32 Node-only  | [143242186691](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140/job/143242186691) | packed Node native/React runtime, SSR and strict types; no browser |
| linux firefox 159.0 | [143242717620](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140/job/143242717620) | packed native/React, Canvas2D/SVG/Canvas3D, lifecycle, image churn, sizing, scoped visual and automated accessibility |
| linux webkit 27.2 | [143242717661](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140/job/143242717661) | packed native/React, Canvas2D/SVG/Canvas3D, lifecycle, image churn, sizing, scoped visual and automated accessibility |

Actual Chromium software WebGL2; Linux WebKit does not represent Safari on Apple hardware. Declared Node >=20 and optional React >=18 <20 are not qualified ranges. Missing: Node 20/22 and other declared versions, React 18/other versions, Windows/macOS/mobile browsers, other bundlers/SSR frameworks, representative physical WebGL2 devices/drivers. No WebGPU or GPU 2D support inferred. Proposed matrix for owner scope review: Node minimum and current supported majors, React minimum and current peer major, native no-React and SSR + client, Windows/Linux/macOS desktop and iOS/Android only if targeted, physical integrated/discrete/Apple GPU as relevant. Select exact versions, devices, backend and workload before execution; unsupported cells must carry rationale, never blanket pass. No external provisioning or dependency change here.

## Measurement reconciliation

The JSON records 10 original and 16 extended reports directly from exact main logs. Original p50/p95/p99 are synchronous CPU render-call wall milliseconds; extended per-session p50 distributions remain separated by workload, scale, backend, browser and runner CPU. Raw samples and counters remain in linked logs; not retained release evidence. 12 scoped reference comparisons, 26880 compared pixel observations, 0 differences; masks exclude edges, no comprehensive visual equivalence. Existing 54 responsive and 54 accessibility route observations, 12 playgrounds, 27 raster/SVG sizing observations, 120 image cycles, 24 software GPU churn cycles and context loss/retry do not constitute manual/device qualification.

| Browser | Workload / backend | p50 ms | p95 ms |
| --- | --- | ---: | ---: |
| chromium | grid-pan-2d-v1 / canvas2d | 4.000 | 6.900 |
| chromium | grid-pan-2d-v1 / svg | 3.900 | 4.300 |
| chromium | sphere-rotate-3d-v1 / canvas3d | 0.400 | 1.200 |
| chromium | sphere-rotate-3d-v1 / webgl2 | 0.100 | 0.100 |
| firefox | grid-pan-2d-v1 / canvas2d | 3.000 | 6.000 |
| firefox | grid-pan-2d-v1 / svg | 3.000 | 6.000 |
| firefox | sphere-rotate-3d-v1 / canvas3d | 1.000 | 2.000 |
| webkit | grid-pan-2d-v1 / canvas2d | 4.000 | 8.000 |
| webkit | grid-pan-2d-v1 / svg | 5.000 | 5.000 |
| webkit | sphere-rotate-3d-v1 / canvas3d | 1.000 | 1.000 |

Do not pool unlike CPU/browser runners; quantized zero is below timer resolution, not zero cost. Smoke samples do not establish FPS, GPU completion, display latency or total memory. Before production thresholds, product owner supplies representative scenes/asset scales, interactions, target devices, fidelity, duration and latency/resource requirements. Quality/performance review preregisters configurations, repeat counts, measurement boundaries and acceptable tradeoffs. Run at least three independent comparable executions per selected cell; preserve raw samples, failures, all distributions, thermal/power state and device diagnostics. For GPU completion/frame pacing use separately validated timing mechanisms, not CPU render relabeling. No arbitrary performance target added.

## Gate status and next work

| Gate | Status | Accountable | Remaining scope |
| --- | --- | --- | --- |
| machine-baseline | observed | quality | Exact main CI, all required jobs; no release implication |
| private-retention | blocked | organization owner | No approved storage or retained artifact; build once in authorized environment |
| consumer-matrix | unverified | quality/API | Node 20/22, React 18 and other versions, other bundlers and OS/browser platforms |
| physical-gpu | unverified | quality/rendering | No approved physical device or authenticated device receipt |
| visual-full | unverified | rendering/quality | Reviewed backend-specific references and tolerances required |
| representative-performance | unverified | performance/product | Representative workloads/devices, independent repeated studies and approved product requirements |
| manual-accessibility | unverified | quality/accessibility | Human keyboard, assistive technology, zoom, contrast and touch review |
| standards-migration | blocked | product owner | Explicit standards and human migration acceptance; #3. UI source disposition completed separately (MIGRATION.md). |
| compatibility-decisions | blocked | product/API owner | Dynamic geometry and visible-surface picking remain reserved |
| license-commercial | blocked | product/legal owner | Separate license/commercial/distribution review |
| production-decision | blocked | product owner | Explicit production go/no-go after evidence review |
| distribution-decision | blocked | product owner | Separate authorization for exact retained digest and channel |
| post-release | not-applicable | release owner | No authorized distribution has occurred |

Current release recommendation: **NO-GO**. Machine baseline is observed; no authorization, retained bytes, manual/device results or release acceptance supplied. See [artifact retention design](M3-artifact-qualification.md), [physical/visual procedure](M3-device-visual-qualification.md), [manual accessibility procedure](M4-reconciliation.md), and [M5 remaining contracts](M5-remaining-contracts.md). Subsequent M6 work adds private receipt/decision packet procedures, broader feasible machine observations and final evidence reconciliation; the public CI remains validation-only. No change to source runtime, public package, license, version, lockfile, workflows or publication authority. This documentation/test-only increment needs no Changeset.


Later dated observations: [consumer expansion](M6-consumer-matrix.md), [visual and bounded resource study](M6-visual-churn.md), and [independent hosted repeat observations](M6-repeat-observations.md). The JSON baseline remains a fixed historical M5 receipt; do not reinterpret it as a complete current supported matrix. Production/distribution remain no-go.
