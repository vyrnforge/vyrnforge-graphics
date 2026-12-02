# M4 documentation engineering reconciliation — 2026-12-02

Tracking [#10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10), downstream [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) and [#12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12). Dated baseline: qualified main `b048d65f8971242ba98c36fa2b4e03825eab4a81`, [run 46796143981](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46796143981). This supplement does not change VG draft authority or the historical M2 matrix.

## Prior qualified increments

| Increment | Exact PR evidence | Main evidence |
| --- | --- | --- |
| Foundation and export inventory | [#19](https://github.com/vyrnforge/vyrnforge-graphics/pull/19), [46766286241](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46766286241) | [46778230703](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46778230703) |
| Native static build/playground | [#20](https://github.com/vyrnforge/vyrnforge-graphics/pull/20), [46779410962](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46779410962) | [46779915332 failed](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46779915332) (WebKit navigation readiness) |
| Corrected readiness | [#21](https://github.com/vyrnforge/vyrnforge-graphics/pull/21), [46780370643](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46780370643) | [46780724436](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46780724436) |
| Optional React + declaration reference | [#22](https://github.com/vyrnforge/vyrnforge-graphics/pull/22), [46795712193](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46795712193) | [46796143981](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46796143981) |

Baseline: 74 tests per candidate, 19 static files, 54 responsive route observations, six native and six React executions, 117 declaration origins/221 exposures/401 declared public class/interface members/four React support types. Exact SDK archive 4170cd9562f7a048d747a3199eb06f362c944217f5c2716d5780478b8900d76f; dist 2654fc5cc063c7a46a3d4f5b19d2259fa74c393e57de0e8e2d42ccbdefdcc9f7; site f81758e7e535bf012735e6e16b65cbf8d656075f54a03465b16314580f357c7e. No retained output. Current increment corrects SDK README stale planned-site claim (packed README changes archive/tree intentionally, not dist), constructor size description and callback/error nuance. Qualification of this increment recorded in issue #10 after exact PR/main runs, not claimed by this document before execution.

## Requirement-to-evidence reconciliation

Coverage categories describe scoped evidence, not acceptance of entire normative clauses. Accountable roles remain in the referenced standards. Every requirement assigned to #10 in M2 appears once.

| Requirement | Coverage | Evidence path | Scope / remaining gap |
| --- | --- | --- | --- |
| VG-01-R04 | partial | docs/compatibility.md | Dated scope; physical/manual and representative evidence remains #12 |
| VG-02-R04 | partial | docs/api/README.md | Mutation/coordinate ownership documented; behavioral verification #11 |
| VG-04-R02 | partial | docs/playground.md | Effective backend observed; full capability/degradation #11/#12 |
| VG-04-R10 | partial | packages/graphics/tests/browser-docs-accessibility.mjs | Scoped keyboard/labels/focus/alternatives; human review #12 |
| VG-05-R04 | partial | packages/graphics/tests/api-signatures.mjs | All declared origins; semantic/error coverage #11 |
| VG-08-R10 | partial | packages/graphics/tests/browser-docs-accessibility.mjs | Automated DOM and keyboard checks; assistive technology #12 |
| VG-10-R01 | automated-scoped | packages/graphics/tests/documentation-contract.test.js | Nine native-first routes; matching optional adapters |
| VG-10-R02 | partial | docs/compatibility.md | Claims limited to dated observations; support ranges #12 |
| VG-10-R03 | partial | docs/api/README.md | Packed signatures and reviewed core contracts; full semantic coverage #11 |
| VG-10-R04 | automated-scoped | docs/playground.md | Locked reproducible commands; explicit example classification |
| VG-10-R05 | partial | packages/graphics/tests/browser-docs-site.mjs | Four packed fixtures; legacy samples separately scoped |
| VG-10-R06 | partial | packages/graphics/tests/browser-docs-accessibility.mjs | Keyboard and nonvisual alternatives; manual review #12 |
| VG-10-R07 | automated-scoped | packages/graphics/tests/documentation-contract.test.js | Version/link/navigation/inventory checks; historical records retained |
| VG-10-R08 | partial | standards/M3-supply-chain.md | New doc diff review; inherited disclosure remains #3 |
| VG-10-R09 | partial | packages/graphics/tests/local-docs-site.mjs | Exact deterministic output; retention/promotion authorization #12 |
| VG-10-R10 | automated-scoped | packages/graphics/tests/repository-contract.test.js | No publishing or deployment; governance unchanged |

## Example coverage

[Machine-readable example register](M4-example-coverage.json) covers all tracked package examples and four packed playground entries. Four local fixtures have direct exact packed execution; other historical HTML demos or integration TSX samples are not claimed to be whole-app verified. Their features may have lower-layer tests without certifying the sample UI. Retained source and built-dist imports are repository-only, not supported consumer deep imports. Historical 3D demo explicit unmount is not evidence of comprehensive teardown. Future example expansion should be driven by M5 behavior changes and actual consumer tasks, not blanket rewrite.

## Accessibility

New automated scope: each of nine routes at 1024/375 CSS px, landmarks, lang/title, unique IDs, heading sequence, labels/description references, named controls and no positive tab index; keyboard-only mount/select/clear/reset/unmount, real Tab movement and computed focus indicator, focus transfer/return, disabled controls, status/alert roles, named surface and API disclosure toggling. Existing pointer, backend, resize and pagehide evidence remains. These checks do not inspect screen-reader speech, full accessibility tree, actual contrast across all themes, text zoom, every focus path, mobile touch, high contrast or cognitive suitability. No conformance certification.

Manual review procedure (not executed): on authorized local preview of an exact qualified revision, record browser/OS/device/assistive technology versions, viewport/zoom/theme, route/fixture, expected and actual observations, issue/severity and reviewer. Review at 200% text/browser zoom, narrow layout, forced colors and contrast; navigate from skip link through every control in both directions without mouse; inspect focus visibility and no traps; use screen reader to read scene descriptions, labels, effective backend, selection/status changes and errors; exercise keyboard alternatives to picking and reset/unmount; review reduced-motion/continuous mode and touch interaction. Record screenshots or recordings only in approved private retention, never public artifacts. Track unmet requirements in #12; owner/human acceptance remains open. Do not infer screen-reader testing from DOM checks.

## Handoff and reserved decisions

M5 #11 owns behavioral API review, targeted runtime correctness/resource acquisition, stale spatial indexes, fallback/context loss and measured changes. M6 #12 owns broader support/visual/accessibility evidence and approved private promotion. M2 #3 retains reconstructed standards acceptance, human migration/UI disposition, historical organizational reference and access/history review. No historical document is edited or copied into static output; no license, release, permission, publication or production decision implied. Engineering closure can record completed local docs scope while keeping these acceptance items unresolved.
