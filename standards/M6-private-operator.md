# M6 — Private candidate operator workflow (testing only)

2026-12-02; tracks #12. The proposed desktop/mobile, browser/framework/backend and physical GPU qualification scope and testing-only retention were accepted in the user conversation. This is not approval of a specific storage service, operator account, retention policy, normative standards, supported range, commercial license or production/distribution decision. The prior qualified main is b0fb27ddc168065d5ce3d124ef7eeb6f3fca9c88 ([46825016598](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46825016598)). No actual private store or device supplied. The new operator functionality must independently qualify before use.

## Required operator inputs

Use a dedicated approved POSIX operator environment (Linux/macOS) and an existing owner-only private directory outside the checkout, with separately reviewed access, encryption, backup, audit and retention/deletion policy. This tool is local filesystem only; it does not provision a vault, authenticate authorizations or guarantee immutable storage/ACLs. Do not attach a public repository runner to physical hardware. No GitHub artifacts, caches, registry, Pages or release assets. The operator verifies the exact reviewed clean main SHA/tree and required CI externally; the plan records that identity and a private authorization reference. Do not commit the filled plan or publish credentials, paths or device identifiers.

Create an owner-only plan JSON outside the checkout with schema graphics-private-candidate-plan-v1, testingOnly true, privateExecutionApproved true, productionApproved false, distributionApproved false, authorizationId/operatorId/storagePolicyId/retentionPolicyId (opaque private references), qualifiedMainRunId (string), store (canonical absolute existing private directory), expected (copy the exact identity fields and toolchain from M6-readiness.json baseline, replacing checkoutSha and gitTree with the reviewed qualified source), retainedManifestSha256 null for retention. Use the baseline archive, tree, dist, lock, SRI, bytes, file count, name, version and private flag unchanged. Verify actual toolchain before build or extraction. No other archive accepted. If SDK bytes change, a separately reviewed canonical baseline update and qualification is required.

From the reviewed checkout, install pinned frozen toolchain/dependencies per existing procedure. For initial retention use the following command on the approved private machine (not in hosted CI):

```sh
node packages/graphics/tests/verify-candidate.mjs --private-mode=retain --private-plan=/absolute/private/plan.json
```

Runs the existing build, tests, strict types, single npm pack, native/React and local docs verification; optional --browser for installed browser. The store is written only after these checks and candidate integrity checks. The directory named by archive SHA-256 is exclusively created, with owner-only archive and manifest, manifest written last; no overwrite or retry into an existing digest directory. Incomplete writes are quarantined; the operator must review and resolve them outside this tool under retention policy. Read-back verifies manifest and archive, prints only digest/status metadata in the retention receipt. This is not a tamper-proof immutable store; use owner-managed immutability and independent custody.

For retrieval, record the independently reviewed manifest SHA-256 from retention in a separate private plan copy (retainedManifestSha256). Run:

```sh
node packages/graphics/tests/verify-candidate.mjs --private-mode=verify --private-plan=/absolute/private/retrieval-plan.json --browser
```

No SDK build, unit suite or npm pack on retrieval. Validate exact approved manifest and archive size/SHA-256/SRI before extraction, verify extracted tree/dist and license/manifest, then execute isolated native/React runtime, strict types, local docs and requested existing browser tests from the exact extracted bytes. Recheck retrieved bytes and manifest at exit. Retained bytes stay in the approved store; temporary consumers deleted. This is the existing hosted-style browser harness, not proof of physical GPU or complete support. It intentionally requires the same reviewed checkout/toolchain; other device consumers need separately approved exact-byte harnesses/receipts. Private operator mode is refused in CI and Windows; Windows consumer testing remains a downstream exact-byte procedure, not permission to loosen filesystem guards. No automated production or distribution transition.

## Scope and evidence

The default verifier path remains disposable; CI jobs and package/API/dependency/license/version unchanged. Structural and synthetic filesystem tests cover explicit mode, CI rejection, dirty/mismatched plan, wrong digest, release flags, unsafe inventory and insecure/symlink directory. CI only tests preflight/guard and the same exclusive-write filesystem primitive on synthetic data, not real private retention; private execution tests can exercise synthetic exclusive writes and tamper detection. No actual retained candidate, authenticated storage or hardware receipt is claimed. Final exact CI evidence goes in #12. Full physical, manual, performance and production gates stay open.


## Initial device planning matrix (accepted for testing scope, not approved product support)

Record the actual available devices and exact OS/browser/driver versions before scheduling execution. Missing device cells stay unverified; no implicit equivalence between Safari and Linux WebKit or between software and physical WebGL.

| Device family | Browser targets | Backend/adapter scope |
| --- | --- | --- |
| Windows desktop | Chrome, Edge, Firefox | Native and React 18/19; Canvas2D/SVG/Canvas3D and physical WebGL2 where supported; Intel/AMD/NVIDIA as available |
| macOS desktop | Safari, Chrome, Firefox | Same; Apple Silicon and other available reviewed physical GPUs |
| Linux desktop | Chrome/Chromium, Firefox | Same; Intel/AMD/NVIDIA as available |
| Android | Chrome | Native and applicable React client; raster/SVG, WebGL2 capability and fallback, touch and actual physical mobile GPU |
| iOS | Safari | Native and applicable React client; raster/SVG, WebGL2 capability and fallback, touch and actual physical Apple GPU |

Use the existing M6 exact runtime/type point versions as starting fixtures. Product owners still select supported ranges, exact browser/device versions, representative scene and interaction workloads, fidelity, independent repetitions and review criteria. Test unavailable backends as documented degraded behavior rather than claiming WebGL passed. Human keyboard/AT/touch/zoom assessment remains separate. Actual private retained artifact, device inventory and authenticated reviewer receipts are pending.

## Private Chromium GPU diagnostic (bounded probe, not physical qualification)

The default hosted browser suite still requests SwiftShader. The separate private retrieval option uses the same bounded LOD/shadow/post/pixel/cleanup fixture with headed Chromium, requesting disabled software rasterization. Specific device and capture approval are required: add gpuProbeApproved true, deviceId and capturePolicyId (opaque private references) to the private retrieval plan. Use an approved local display session on Linux/macOS and the locked installed Chromium. Run without --browser or M6 matrix flags:

```sh
node packages/graphics/tests/verify-candidate.mjs --private-mode=verify --private-plan=/absolute/private/retrieval-plan.json --private-gpu-probe
```

The probe serves only extracted SDK JavaScript on loopback; browser requests outside that origin are blocked. It records actual WebGL2 capability, debug renderer/vendor when exposed, limits, fixture result and terminal cleanup, plus exact retained archive/manifest identity. It reports privately after the normal source/archive read-back checks. Capture stdout/stderr only in the approved private evidence environment, including failures. Software/virtual markers, masked or unavailable renderer, no context, or failed fixture are non-passing; a non-software renderer is only hardware-candidate, never physical-confirmed. Launch flags alone do not prove hardware. Independently verify OS/device/driver and browser GPU diagnostics per M3 device qualification; the probe does not substitute for context-loss, full visual, performance, human or support-matrix evidence. This is a Chromium POSIX pilot, not Windows, Safari, Firefox or mobile qualification. The actual private path remains unexecuted until the approved storage and device are available. Hosted CI exercises the shared scene under its original software launch profile, and synthetic tests cover classifier, oracle and argument rejection.
