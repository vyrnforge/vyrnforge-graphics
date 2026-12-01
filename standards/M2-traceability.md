# M2 requirement-to-evidence traceability

Audit: 2026-12-01. Baseline source: [333eecd9806ef29b47e854a460807c9986fbb1b6](https://github.com/vyrnforge/vyrnforge-graphics/commit/333eecd9806ef29b47e854a460807c9986fbb1b6); [qualified main run 46611545672](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46611545672) (48 unit tests, candidate/Chromium, Firefox, WebKit, ci-gate; 10 benchmark records). Parent [#3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3). Scope: all 99 requirement IDs, not approval or complete conformance. Requirements and acceptance text remain authoritative in their respective standards; each section's accountable role owns verification, with specialist roles noted in the standard. Follow-up owners are defined in the linked issues.

Coverage vocabulary: **automated-scoped** = a directly relevant executable check passed at the baseline within the described scope, not full universal compliance; **partial** = some observed evidence, with material remaining gaps; **review** = recurring review/decision procedure, not a machine test or future approval; **deferred** = substantive evidence/implementation not yet established. This is a coverage inventory, not an executed-result ledger or maturity score. The TRACE reference concerns this increment and is not a claim of baseline execution. No approval inferred from any row. Existing automated evidence is bound to the baseline run; future work must attach exact revision and relevant test/inspection results. No exceptions granted.

## Evidence catalog

| Key | Source / procedure | Evidence boundary |
| --- | --- | --- |
| ARCH | [packages/graphics/tests/architecture-contract.test.js](../packages/graphics/tests/architecture-contract.test.js) | Source/declaration ownership, literal import resolution, runtime cycles, exact candidate export mapping; not arbitrary runtime behavior |
| BUNDLE | [tooling/verify-boundaries.mjs](../tooling/verify-boundaries.mjs) | Four built dimensional bundles, dependency closure, unminified bytes, external React |
| PACK | [packages/graphics/tests/verify-candidate.mjs](../packages/graphics/tests/verify-candidate.mjs) | Local packed native/React runtime/types, SRI/SHA-256, manifest/license, unchanged tarball; not retained or browser-packed |
| PKG | [packages/graphics/tests/package-contract.test.js](../packages/graphics/tests/package-contract.test.js) | Built entrypoint resolution, private manifest and optional peer |
| TYPES | [packages/graphics/tests/tsconfig.json](../packages/graphics/tests/tsconfig.json) | Strict TypeScript fixtures including React examples; not all consumers or symbols |
| VIEW | [packages/graphics/tests/viewport.test.js](../packages/graphics/tests/viewport.test.js) | Injected viewport scheduling, loss/fallback, failed replacement, multi-viewport ownership and observer faults; not actual GPU deletion |
| IMAGE | [packages/graphics/tests/image-cache.test.js](../packages/graphics/tests/image-cache.test.js) | Image cache retention, stale completion and disposal; not decoded memory |
| REACT | [packages/graphics/tests/react-view.test.js](../packages/graphics/tests/react-view.test.js) | Adapter lifecycle and callback mapping at test layer |
| SSR | [packages/graphics/tests/react-ssr.test.js](../packages/graphics/tests/react-ssr.test.js) | React server rendering to host, not exhaustive side-effect probe |
| BROWSER | [packages/graphics/tests/browser-conformance.mjs](../packages/graphics/tests/browser-conformance.mjs) | Chromium/Firefox/WebKit built-dist scenarios, native/React, Canvas/SVG switching, selected software WebGL2 pixel and stats |
| D2 | [packages/graphics/tests/2d.test.js](../packages/graphics/tests/2d.test.js) | Native 2D scene, rendering and interaction scenarios |
| VECTOR | [packages/graphics/tests/vector2d.test.js](../packages/graphics/tests/vector2d.test.js) | Paths, transforms, clipping and paint scenarios |
| LAYERS | [packages/graphics/tests/layers-sprites.test.js](../packages/graphics/tests/layers-sprites.test.js) | Layer order, tiles, sprites and image scenarios |
| PERF2 | [packages/graphics/tests/performance2d.test.js](../packages/graphics/tests/performance2d.test.js) | Index parity, conservative culling, visible tiles, SVG reuse and operation counts |
| ENGINE | [packages/graphics/tests/engine.test.js](../packages/graphics/tests/engine.test.js) | 3D engine geometry/spatial regression scenarios |
| RENDER | [packages/graphics/tests/rendering.test.js](../packages/graphics/tests/rendering.test.js) | Renderer and resource-cache scenarios |
| ADVANCED | [packages/graphics/tests/advanced.test.js](../packages/graphics/tests/advanced.test.js) | Advanced rendering logic scenarios |
| QUALITY | [packages/graphics/tests/quality3d.test.js](../packages/graphics/tests/quality3d.test.js) | LOD, affine bounds, staging and texture active-resource protection |
| BENCH | [packages/graphics/tests/browser-benchmark.mjs](../packages/graphics/tests/browser-benchmark.mjs) | Two deterministic workloads, ten backend/browser CPU render-call records, raw samples and scoped counters |
| REPORT | [packages/graphics/tests/benchmark-report.test.js](../packages/graphics/tests/benchmark-report.test.js) | Nearest-rank, metadata, counters and invalid sample regression |
| REPO | [packages/graphics/tests/repository-contract.test.js](../packages/graphics/tests/repository-contract.test.js) | Scoped repository/private/CI and current-doc consistency assertions, not an administrative audit |
| CI | [.github/workflows/ci.yml](../.github/workflows/ci.yml) | Required candidate and browser lanes with fail-closed gate; exact run metadata |
| INSTALL | [.github/actions/validation-dependencies/action.yml](../.github/actions/validation-dependencies/action.yml) | Pinned Node setup, committed lockfile and frozen install |
| MANIFEST | [packages/graphics/package.json](../packages/graphics/package.json) | Declared candidate version, private ESM, optional React, twelve exports; declared ranges not verified ranges |
| CHANGES | [.changeset/config.json](../.changeset/config.json) | Restricted version intent and private tag disabled |
| DOC | [packages/graphics/docs/CURRENT-CANDIDATE.md](../packages/graphics/docs/CURRENT-CANDIDATE.md) | Dated independent candidate claims and explicit gaps |
| MIGRATION | [MIGRATION.md](../MIGRATION.md) | Snapshot provenance, historical versus machine acceptance |
| REGISTER | [standards/README.md](../standards/README.md) | Authority, evidence, requirement IDs and exception convention |
| TRACE | [standards/M2-traceability.md](../standards/M2-traceability.md) | This matrix; proposed structural validation, not a behavioral pass |
| GOV | [GitHub record](https://github.com/vyrnforge/vyrnforge-graphics/rules/28456486) | Active v* tag ruleset and audited repository/branch metadata; administrative endpoints unavailable |
| REVIEW | [GitHub record](https://github.com/vyrnforge/vyrnforge-graphics/issues/3) | Recorded issue/PR and engineering decisions; future per-change review is a procedure, not executed evidence for future changes |
| OWNER | [GitHub record](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) | Reserved product-owner decision and future acceptance procedure; not approval |

## Requirement matrix

### [VG-01](VG-01.md) — architecture owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-01-R01 | partial | ARCH, BUNDLE, PACK, REVIEW | Native split verified; scope of future features requires review | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-01-R02 | automated-scoped | ARCH, BUNDLE, PACK | Current dimensional entrypoints and optional React | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-01-R03 | review | REVIEW, REGISTER | Review alternatives before any new external technology | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-01-R04 | partial | DOC, BENCH, BROWSER | Current claims dated; physical GPU/accessibility and representative benchmarks missing | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-01-R05 | partial | PACK, REPO, MIGRATION, OWNER | Private/license checked; migration and distribution reserved | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-01-R06 | review | REGISTER, REVIEW | Require decision records for material future choices | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |

### [VG-02](VG-02.md) — engine architecture owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-02-R01 | automated-scoped | ARCH, BUNDLE | Current dimensional import edges; semantic ownership also reviewed | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-02-R02 | partial | ARCH, BUNDLE | No reverse imports; pure/browser global audit pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-02-R03 | partial | ARCH, REACT, SSR, BROWSER | Adapter parity and callback outcomes not exhaustive | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-02-R04 | partial | D2, VECTOR, PERF2, ENGINE, VIEW | Mutation/invalidation and coordinate contract inventory | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11), [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10) |
| VG-02-R05 | partial | VIEW, BROWSER, RENDER | Loss/restoration and capability limitations pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-02-R06 | partial | ARCH, PACK, REVIEW | Preserved paths; symbol and behavioral compatibility pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |

### [VG-03](VG-03.md) — package owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-03-R01 | automated-scoped | MANIFEST, ARCH, PACK, REPO | Current private ESM, optional React and no runtime dependencies | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-03-R02 | automated-scoped | ARCH, BUNDLE | Current 2D/3D/shared import edges | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-03-R03 | automated-scoped | ARCH, BUNDLE | Matching adapters and React locality | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-03-R04 | automated-scoped | ARCH, PKG | Compatibility façades one-way | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-03-R05 | automated-scoped | ARCH, PKG, PACK | Twelve exact runtime/type targets; not symbol signatures | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-03-R06 | automated-scoped | ARCH | Scoped source syntax and runtime cycles; no arbitrary execution analysis | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-03-R07 | partial | PKG, PACK, TYPES, SSR, BUNDLE | Exhaustive side effects and consumer ranges pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |

### [VG-04](VG-04.md) — rendering architecture owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-04-R01 | automated-scoped | ARCH, BUNDLE | Dimensional pipeline separation; architecture review for new design | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-04-R02 | partial | VIEW, BROWSER, DOC | Effective backend exercised; capability/degradation matrix pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-04-R03 | partial | D2, VECTOR, ENGINE, VIEW | DPR, transforms, clipping and picking breadth pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-04-R04 | partial | LAYERS, VECTOR, RENDER, BROWSER | Backend-specific visual references and compositing coverage | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-04-R05 | partial | PERF2, QUALITY, ENGINE, ADVANCED | Mutation/invalidation and visual evidence pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-04-R06 | partial | VIEW, BENCH | Zero-size and sizing exercised; hard allocation/device limits pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-04-R07 | partial | VIEW, BROWSER | Replacement and selection verified; partial allocation failure pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-04-R08 | partial | BENCH, REPORT, QUALITY | Scoped CPU/counter evidence; GPU/display/total allocation pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-04-R09 | partial | BROWSER, DOC | Software evidence only; physical support matrix pending | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-04-R10 | partial | BROWSER, DOC | Role/pick smoke; keyboard, focus and nonvisual evidence pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |

### [VG-05](VG-05.md) — API owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-05-R01 | automated-scoped | ARCH, PKG, PACK | Current documented paths and negative deep import | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-05-R02 | partial | ARCH, PACK, TYPES | Symbol/signature/behavior capture pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-05-R03 | partial | PKG, PACK, SSR | Explicit import side-effect probes and environments pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-05-R04 | deferred | REVIEW | API contract/error/coordinate/cancellation inventory not complete | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-05-R05 | partial | REACT, SSR, PACK, BROWSER | Callback failure and supported React range pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-05-R06 | partial | REACT, VIEW, BROWSER | Additional update/reentrant/error paths pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-05-R07 | partial | PKG, PACK, VIEW | Explicit registration/reconnect/config replacement coverage inventory | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-05-R08 | partial | MANIFEST, CI, DOC | Actual supported Node/React/browser/backend ranges pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-05-R09 | review | REGISTER, REVIEW | No additional adapter approved; evaluate only when needed | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |

### [VG-06](VG-06.md) — lifecycle/resource owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-06-R01 | partial | VIEW, RENDER | Borrowing and injected isolation verified; broader resource ownership audit | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R02 | partial | VIEW, IMAGE, BROWSER, RENDER | GPU deletion and retained memory/post-disposal contracts pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R03 | partial | VIEW, IMAGE, BROWSER | Real async and adapter stale-completion breadth pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R04 | automated-scoped | VIEW, BROWSER | Current coalescing, visibility, pause, dispose and zero-size scenarios | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R05 | partial | VIEW, RENDER | Partial GPU acquisition fault injection pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R06 | partial | VIEW, BROWSER | Fallback and simulated loss; real restoration and physical matrix pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-06-R07 | partial | RENDER, QUALITY, IMAGE, BENCH | Scoped cache limits; actual memory/resource growth pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R08 | partial | VIEW | Injected renderer isolation; actual device/context isolation pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R09 | partial | REACT, SSR, VIEW, BROWSER | Callback and element lifecycle breadth pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-06-R10 | partial | VIEW, RENDER | Observer exception verified; reentrancy/partial GPU failure audit pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |

### [VG-07](VG-07.md) — performance owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-07-R01 | automated-scoped | BENCH, REPORT, PERF2, QUALITY | Two versioned deterministic smoke workloads; new workloads require review | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-07-R02 | partial | BENCH, REPORT | CPU-only timing; other measurement boundaries not yet instrumented | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-07-R03 | automated-scoped | BENCH, REPORT | Current checkout, dist, environment and configuration records | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-07-R04 | automated-scoped | BENCH, REPORT | Raw samples and independently verified nearest-rank distributions | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-07-R05 | partial | BENCH, QUALITY, IMAGE | Scoped counters/estimates; total memory and growth pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-07-R06 | partial | BENCH, REVIEW | Independent PR/main smoke not representative repeated baseline study | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-07-R07 | partial | PERF2, QUALITY, ENGINE, VECTOR | Correctness regression scope; visual/lifecycle coverage pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-07-R08 | partial | BUNDLE | Unminified externalized sizes; tool provenance and compressed/packed study pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-07-R09 | review | REPORT, BENCH, REVIEW | No timing/bundle thresholds; review representative baselines before proposing limits | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-07-R10 | review | REVIEW, BENCH | Future suspected regression comparison and profiling procedure | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |

### [VG-08](VG-08.md) — quality owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-08-R01 | partial | TRACE, REGISTER, REVIEW | All 99 mapped structurally in this increment; scenario-level traceability ongoing | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-08-R02 | partial | D2, ENGINE, VIEW, BROWSER | Layer separation in existing tests; broaden scenarios | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-08-R03 | partial | ARCH, PACK, PKG, TYPES, BUNDLE | Side-effect/consumer matrix pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-08-R04 | partial | REACT, SSR, VIEW, IMAGE, BROWSER | Full backend/physical recovery matrix pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-08-R05 | partial | BROWSER | Selected pixel/DOM checks; reference scenes/tolerances not established | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-08-R06 | automated-scoped | BENCH, REPORT | No speed gate; raw distribution and scope checked | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-08-R07 | partial | CI, PACK, BENCH, REVIEW | Exact PR/main and artifact records; retained promotion and skipped-scope registry pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-08-R08 | automated-scoped | CI, REPO | Broad required gate; no impact selector introduced | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-08-R09 | partial | BROWSER | Software WebGL lane; physical isolated lane not established | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-08-R10 | partial | BROWSER, DOC | Labels/picks only; manual accessibility evidence pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-08-R11 | partial | CI, REVIEW, OWNER | Exact PR/main and failed evidence tracked; separate acceptance reserved | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |

### [VG-09](VG-09.md) — repository/CI owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-09-R01 | partial | GOV, REPO, PACK | Protected main/tag rules and private license verified; detailed admin settings unavailable | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-09-R02 | automated-scoped | INSTALL, REPO, CI | Pinned toolchain, committed frozen lockfile; dependency review ongoing | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R03 | partial | CI, INSTALL, REPO, GOV | Textual guards and hosted runners; remote permission/security audit pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R04 | review | CI, REVIEW | Observed prior exact-head squash/main process; repeat per increment | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R05 | automated-scoped | CI, REPO | Existing candidate and three browser prerequisites fail closed | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R06 | automated-scoped | REPO, CHANGES, CI, PACK | Current validation-only scope; not a security sandbox | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R07 | partial | PACK, BENCH | Digest and extracted consumers; retained exact packed browser/promotion pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R08 | partial | INSTALL, REVIEW | Dependency duplication, portability, security and integrity review | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R09 | partial | REPO, CI, REVIEW | Clean diff and scoped review; comprehensive secret/supply-chain audit pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-09-R10 | partial | MIGRATION, DOC, REVIEW | Historical setup separated; corrective procedures pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |

### [VG-10](VG-10.md) — documentation owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-10-R01 | partial | DOC, MANIFEST, REPO | Primary paths matched; independent information architecture pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10) |
| VG-10-R02 | partial | DOC, BENCH, BROWSER | Dated claims; ongoing support and physical evidence pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-10-R03 | deferred | REVIEW | Full source-backed API contracts/reference not established | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-10-R04 | partial | INSTALL, REPO, TYPES | Locked setup and example presence/types; broader runnable examples pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10) |
| VG-10-R05 | partial | ARCH, TYPES, BROWSER | Snippet execution/cleanup breadth pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10) |
| VG-10-R06 | partial | BROWSER, DOC | Keyboard/focus, alternatives and manual evidence pending | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-10-R07 | automated-scoped | REPO, DOC, MANIFEST | Scoped current links/version/paths; historical archives not current support | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10) |
| VG-10-R08 | partial | REVIEW | No new private references in reviewed diff; inherited reference disclosure review pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10) |
| VG-10-R09 | partial | REPO, TYPES, BROWSER | Independent site build/validated promotion not implemented | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-10-R10 | automated-scoped | REPO, CI, GOV | No Pages or publication workflow; separate deployment authority | [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |

### [VG-11](VG-11.md) — release owner

| Requirement | Coverage | Evidence keys | Scope / remaining work | Follow-up |
| --- | --- | --- | --- | --- |
| VG-11-R01 | automated-scoped | MANIFEST, CHANGES, PACK, REPO | Private independent 0.10.0-rc.2; no stability claim | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-11-R02 | review | CHANGES, REVIEW | Per-change reviewed version intent; current repository-only increments no bump | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-11-R03 | partial | ARCH, PACK, TYPES, REVIEW | Paths verified; symbols/behavior and breaking-change authorization pending | [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) |
| VG-11-R04 | partial | CI, MANIFEST, DOC | Locked tested environment only; actual support matrix pending | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9), [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-11-R05 | partial | PACK, BENCH | Matching PR/main tarball digests; no retained artifact or packed browser lane | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-11-R06 | automated-scoped | PACK, PKG, ARCH | Exact local payload identity/license/runtime/type checks | [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) |
| VG-11-R07 | review | OWNER, MIGRATION, DOC | Machine evidence exists; acceptance and production/distribution decision reserved | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-11-R08 | automated-scoped | CI, REPO, CHANGES | Current normal CI no publication or tags/deployment | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-11-R09 | deferred | OWNER, REVIEW | No distributed release; corrective procedure not exercised | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |
| VG-11-R10 | partial | DOC, PACK, REVIEW | Current evidence notes; release manifest/incident procedure pending | [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) |

## Coverage summary

| Coverage | Requirement rows |
| --- | ---: |
| automated-scoped | 24 |
| partial | 64 |
| review | 8 |
| deferred | 3 |
| Total | 99 |

Counts are mapping categories, not a qualification percentage. Every row links to ongoing verification or a remaining implementation gap. Review and deferred rows must never be silently converted into passes.
