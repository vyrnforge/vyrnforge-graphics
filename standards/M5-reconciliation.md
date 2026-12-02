# M5 engineering reconciliation — 2026-12-02

Tracking [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11), parent [#3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3), downstream [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12). Dated evidence supplement to M2, not a revision of the normative statuses. No owner/production approval inferred. M5 covers prioritized behavioral assessment and bounded corrections, not every possible valid or invalid SDK call.

## Executed increments

| Finding / increment | Exact PR run | Main run |
| --- | --- | --- |
| Initial assessment #24 | [46798426544](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46798426544) | [46806360132](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46806360132) |
| L01 and mesh L02 #25 | [46807250672](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46807250672) | [46807608108](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46807608108) |
| L02 GPU acquisitions #26 | [46810483724](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46810483724) | [46810867240](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46810867240) |
| L03 destruction #27 | [46812732449](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46812732449) | [46813069993](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46813069993) |
| C02 allocation #28 | [46814775071](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46814775071) | [46816582703](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46816582703) — independent qualification |
| C01/C03/L04/A01 #29 stacked evidence | [46816244754](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46816244754) | Final exact PR/main evidence recorded in #11 only after execution |

L03 post-merge WebKit took longer than other jobs; final 5/5 gate successful, no waiver. C02 squash main `da35241c6ce7f37fc3b05ee108055f2d9f7e9747` matches exact qualified PR tree. Final reconciliation branch is merged with that base before exact qualification; stacked receipts alone are not a main gate.

Prior M5 results: 8 viewport regression groups including 7 constructor stages; 25 mesh +287 acquisition faults; 93 destruction fault cases; 2646 integer backing grid, 42 named cases, one supplemental fractional cap, 9 resize observations and one impossible-limit case; 27 real browser sizing observations. Red runs and intermediate gate failures retained in individual evidence documents. 126/126 tests per candidate in expanded stacked run 46816244754, 5/5 jobs; this final structural reconciliation adds one test. 12 paths, 221 exposures, 117 origins and 401 members remain checked. Earlier documentation, accessibility, benchmark and visual gates retained.

## Finding disposition

| Finding | Scoped engineering outcome | Reserved gap |
| --- | --- | --- |
| L01 | Corrected reentrant viewport ownership, constructor/attachment rollback and obsolete callbacks | Arbitrary custom factories/host exceptions, physical browser breadth |
| L02 | Corrected partial mesh/program/texture/target acquisition and fallback | Driver errors signaled without throws, physical memory |
| L03 | Corrected throwing/reentrant destruction, accounting and old target retirement | Unknown side effects of failed destructor; no blind retry |
| C02 | Corrected pre-allocation integer cap, preserve fitting sizes, SVG logical dimensions | Aggregate GPU bytes, physical limits, quantization |
| C01 | Reproduced and documented mutable-array identity inconsistency; coherent replacement verified | Owner decision on dynamic geometry update API or immutable-by-contract enforcement |
| C03 | Characterized unbounded spatial picking, explicit ray intervals, singular inputs and clip differences | Owner decision on visible-pixel picking, broader clipping/parity and input validation |
| L04 | Actual context fallback/retry, second-context isolation and asynchronous image/GPU churn tested | Physical device memory, auto restoration and long-duration representative runs |
| A01 | Corrected adapter mount/cleanup and nested configuration ownership | Arbitrary callback/host failures and broader supported React/browser ranges |

## Requirement-to-evidence reconciliation

Each requirement assigned to #11 in the M2 matrix appears once. Coverage labels describe scoped evidence, never acceptance of the complete requirement. Remaining scope is explicit; #3 owns standards/product decisions, #12 owns integrated/manual/physical/release qualification.

| Requirement | Coverage | Evidence path | Scope / remaining gap |
| --- | --- | --- | --- |
| VG-01-R01 | partial | standards/M5-initial-assessment.md | Native dimensions retained; no future feature or new backend decision inferred. |
| VG-01-R02 | automated-scoped | packages/graphics/tests/architecture-contract.test.js | Current native split, optional React and matching import boundaries verified. |
| VG-01-R03 | review | standards/M5-remaining-contracts.md | Dynamic geometry and rendered-pixel picking alternatives recorded; new technology needs separate authority. |
| VG-01-R06 | review | standards/M5-resource-destruction.md | Destructor exception/ownership decision recorded; significant future choices still require review. |
| VG-02-R01 | automated-scoped | packages/graphics/tests/architecture-contract.test.js | Current source edges and owner classes checked; no general proof of future modules. |
| VG-02-R02 | partial | packages/graphics/tests/m5-api-characterization.test.js | Fresh native import sentinel and explicit registration; arbitrary environment side effects not exhaustive. |
| VG-02-R03 | partial | standards/M5-remaining-contracts.md | React and custom element callback failures measured; full supported framework matrix #12. |
| VG-02-R04 | partial | standards/M5-remaining-contracts.md | Explicit 2D index refresh, new 3D geometry identity and invalidation; live mutation requires owner choice. |
| VG-02-R05 | partial | packages/graphics/tests/browser-m5-contracts.mjs | Actual Chromium context fallback and manual retry; automatic restoration and physical support not established. |
| VG-02-R06 | partial | docs/api/README.md | Current aliases, entrypoints and scoped behavior documented; exhaustive per-member compatibility review remains. |
| VG-03-R02 | automated-scoped | packages/graphics/tests/architecture-contract.test.js | Dimensional/shared dependencies and native bundle boundary retained. |
| VG-03-R03 | automated-scoped | packages/graphics/tests/architecture-contract.test.js | Matching React adapter locality verified; no cross-dimensional native imports. |
| VG-03-R04 | automated-scoped | packages/graphics/tests/architecture-contract.test.js | Compatibility façade direction retained; legacy paths not removed. |
| VG-03-R05 | automated-scoped | packages/graphics/tests/package-contract.test.js | Twelve runtime/type targets and packed consumer imports retained. |
| VG-03-R06 | automated-scoped | packages/graphics/tests/architecture-contract.test.js | Scoped AST import edges and acyclic runtime graph; not arbitrary runtime analysis. |
| VG-03-R07 | partial | packages/graphics/tests/m5-api-characterization.test.js | Ten fresh native/compatibility imports with DOM-global sentinels; broader consumer range #12. |
| VG-04-R01 | automated-scoped | packages/graphics/tests/architecture-contract.test.js | Independent 2D/3D source and packed bundle boundaries retained. |
| VG-04-R02 | partial | packages/graphics/tests/browser-m5-contracts.mjs | Effective Canvas/WebGL backend, actual fallback and retry, scoped capability only. |
| VG-04-R03 | partial | standards/M5-pixel-limits.md | Integer backing cap and CSS center picking; extreme aspect projection and full visibility parity remain. |
| VG-04-R04 | partial | standards/M5-remaining-contracts.md | Actual partial near clipping differs from Canvas; broader visual/compositing equivalence #12. |
| VG-04-R05 | partial | standards/M5-remaining-contracts.md | Identity replacement and canonical LOD pick established; no coherent dynamic in-place update promise. |
| VG-04-R06 | partial | standards/M5-pixel-limits.md | 2646 grid cases and real raster/SVG observations; physical allocation and device limits #12. |
| VG-04-R07 | partial | standards/M5-lifecycle-acquisition.md | Replacement/constructor rollback and stale frame ownership corrected; hostile external methods remain best effort. |
| VG-05-R01 | automated-scoped | packages/graphics/tests/package-contract.test.js | Current supported paths and negative deep-import checks preserved. |
| VG-05-R02 | partial | docs/api/README.md | Public declaration/exposure inventory and selected behavior; no exhaustive semantic proof. |
| VG-05-R03 | partial | packages/graphics/tests/m5-api-characterization.test.js | No observed DOM reads during fresh import; explicit registration; supported environment matrix #12. |
| VG-05-R04 | partial | docs/api/README.md | Source-backed lifecycle/errors/coordinates and observed geometry/clip semantics; not every member/input. |
| VG-05-R05 | partial | standards/M5-remaining-contracts.md | React error-boundary, callback and limits lifecycle checks; supported version range #12. |
| VG-05-R06 | partial | packages/graphics/tests/m5-remaining-contracts.test.js | Callback, mount cleanup and reconfiguration fault regression; arbitrary reentrant external code not certified. |
| VG-05-R07 | partial | packages/graphics/tests/m5-remaining-contracts.test.js | Registration, connected replacement, invalid configuration and bounded nested construction tested. |
| VG-05-R09 | review | standards/M5-initial-assessment.md | No new adapters approved; evaluate only after justified consumer need and review. |
| VG-06-R01 | partial | standards/M5-gpu-rollback.md | Renderer-local resource ownership and actual two-context isolation; custom factory internals remain caller responsibility. |
| VG-06-R02 | partial | standards/M5-resource-destruction.md | Terminal renderer/cache and reusable budget semantics; before-delete failure cannot prove physical release. |
| VG-06-R03 | partial | packages/graphics/tests/browser-m5-contracts.mjs | Real image load/error, evict/reacquire, captured stale completion, disposal; not every async mechanism. |
| VG-06-R04 | automated-scoped | standards/M5-lifecycle-acquisition.md | Demand scheduling, stale callbacks, visibility, pause, dispose and zero-size regression scope. |
| VG-06-R05 | partial | standards/M5-gpu-rollback.md | 312 deterministic acquisition faults including mesh, shader, texture and targets; real driver allocation failures not proven. |
| VG-06-R06 | partial | packages/graphics/tests/browser-m5-contracts.mjs | Actual context loss fallback/manual new-context retry; no automatic restoration or physical matrix. |
| VG-06-R07 | partial | standards/M5-resource-destruction.md | ResourceCache/TextureBudget teardown and scoped cache limits; repeated browser churn in remaining evidence, not total memory. |
| VG-06-R08 | partial | standards/M5-gpu-rollback.md | Actual software WebGL independent-context deletion and redraw; context-loss isolation further observed, physical matrix #12. |
| VG-06-R09 | partial | standards/M5-remaining-contracts.md | Five reproduced adapter faults corrected, bounded retry and real React/custom-element checks. |
| VG-06-R10 | partial | standards/M5-resource-destruction.md | 93 destruction faults and first thrown value; acquisition/viewport rollback separately tested, uncertain external deletion not retried. |
| VG-07-R05 | partial | packages/graphics/tests/browser-m5-contracts.mjs | 40 image cycles per browser and 24 real GPU replacement cycles; counters and estimated bytes, not physical memory. |
| VG-07-R07 | partial | packages/graphics/tests/m5-remaining-contracts.test.js | Targeted correctness regressions and characterization; earlier benchmark/visual gates retained, broader parity #12. |
| VG-07-R10 | review | standards/M5-initial-assessment.md | Failure-first method, comparable raw receipts and no arbitrary thresholds; future profiling remains workload-specific. |
| VG-08-R01 | partial | standards/M5-reconciliation.md | All 50 assigned handoffs explicitly mapped; scope is evidence inventory, not normative acceptance. |
| VG-08-R02 | partial | standards/M5-remaining-contracts.md | Deterministic model tests plus packed actual browsers separated; exhaustive feature/device matrix #12. |
| VG-08-R03 | partial | packages/graphics/tests/m5-api-characterization.test.js | Import sentinels, declaration/packed/architecture gates retained; representative consumer version breadth #12. |
| VG-08-R04 | partial | packages/graphics/tests/browser-m5-contracts.mjs | Actual loss/retry, image and adapter teardown in supported CI lanes; physical/auto restoration not established. |
| VG-10-R03 | partial | docs/api/README.md | Source-backed API contract clarification and preserved declaration reference; full per-member semantics not certified. |
| VG-11-R03 | partial | standards/M5-remaining-contracts.md | No public signature/export change; dynamic mesh and visible-surface picking require explicit compatibility decision. |

## Final acceptance and handoff

Engineering inventory and selected behavior: native/compatibility imports, 2D/3D source boundaries, declaration exposure and optional React, explicit registration, lifecycle/error paths, ownership and coordinate contracts. Evaluated Canvas/SVG/WebGL differences, canonical LOD and geometry mutation, hard pixel cap, near/far, real context loss/retry and bounded image/GPU churn. Red/green data and correction decisions preserved; no blanket rewrite or arbitrary performance targets. Final exact qualified PR and post-merge main results belong in #11, not declared here before execution.

M6 #12 must collect authorized retained candidate artifacts, representative OS/browser/framework/device/physical GPU and accessibility/manual review, real workload performance requirements and reviewed thresholds, richer visual/semantic compatibility evidence, release readiness and rollback plan. M2 #3 retains standards acceptance, historical disclosure/access review and human migration/UI disposition. Dynamic geometry updates and rendered-pixel picking semantics require separate owner approval; existing documented replacement and ray contracts remain. No automatic production or commercial acceptance, license/version change, publication, release tag, UI source change, administrative modification or external distribution.
