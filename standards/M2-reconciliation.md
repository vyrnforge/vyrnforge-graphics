# M2 — Engineering standards reconciliation

Audit date: 2026-12-01. Tracking: [#3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3).
Scope: standards and evidence planning; not engine redesign or migration acceptance.

## Verified baseline

- [Main revision](https://github.com/vyrnforge/vyrnforge-graphics/commit/2e38907deee2eda90cff0de025cb67ce7754a507) matches the qualified migration baseline.
- [Main validation 46604296705](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46604296705): candidate/Chromium, Firefox, WebKit and ci-gate all successful. This is machine evidence at that revision, not physical GPU or release qualification.
- Root and SDK manifests confirm private ESM package 0.10.0-rc.2, no declared production dependencies, optional React peer and twelve candidate export paths (including root). The development workspace pins Node/pnpm versions separately from SDK consumer engines.
- The existing boundary verifier checks four native/React dimensional entrypoints and bundle isolation; it does not prove every source-level dependency direction or every export's compatibility.
- Repository metadata confirms public visibility, main, squash-only and auto-merge availability. The release-tag ruleset is active. The integration cannot read the main branch-protection details (HTTP 403); historical owner verification is not a new independent administrative audit.
- Dependabot PR #1 remains separate. Root and SDK both own Playwright declarations; consolidation belongs in M3.
- MIGRATION.md still describes initial lockfile/workflow evidence as pending. Correct dated evidence without asserting human migration acceptance. VG-09 retains bootstrap instructions and delete-after-merge wording; distinguish historical provisioning, protection and ordinary branch cleanup before changing policy.

## Source reconciliation

Reviewed Graphics VG-01/02/03/08/09/11, standards index, CONTRIBUTING, MIGRATION, package manifests, CI workflow and boundary verifier at the baseline. Reviewed UI AGENTS/CONTRIBUTING and organizational Foundation Charter, Testing & Conformance Architecture, Package Architecture & Dependency Graph, and Release & Versioning Strategy from the connected organizational documentation. These inform engineering practices: framework-neutral contracts, lowest reliable validation layer, conservative impact closure, consumer artifacts, evidence-based maturity and explicit compatibility intent. UI-specific package topology, component projection, Nx, port rollout and visual acceptance procedures are not imported wholesale. Private organizational source URLs are not reproduced in this public repository.

The full historical Graphics discussion drafts are not recovered by this audit. Preserve condensed approved direction and reconcile detailed clauses when available; do not label reconstructed requirements previously approved.

## Gap register

Priority is dependency order, not a numerical maturity score. All entries describe work to complete, not new qualified capabilities.

| Standard | Baseline status | Missing or incomplete requirement | Acceptance evidence / owner |
| --- | --- | --- | --- |
| VG-01 Product scope | Approved direction, condensed | Explicit scope exclusions, capability maturity, decision authority and qualification boundary | Charter reconciliation and decision trace; architecture review |
| VG-02 Engine boundaries | Approved direction, condensed | Actual source ownership, allowed dependency edges, state invalidation, coordinate/scheduling/viewport responsibilities | Source graph and representative mutation/viewport scenarios; engine owner |
| VG-03 Package architecture | Approved direction, condensed | Inventory and classify all candidate exports; pure/browser boundaries, adapter imports, runtime and declaration dependency constraints | Packed consumer/type resolution and source/bundle graph checks; package owner |
| VG-04 Rendering | Absent | Backend selection/capability contract, coordinate and render semantics, ordering, fallback limitations, loss behavior | Backend capability matrix and deterministic rendering scenarios; rendering owner |
| VG-05 Public API / integration | Absent | Compatibility intent, entrypoint inventory, error/event contracts, SSR import, explicit registration and React lifecycle | Export and type inventory, native/React fixtures, SSR and lifecycle regression; API owner |
| VG-06 Resource lifecycle | Absent | Ownership and disposal of CPU/device assets, shared assets, scheduling, listener teardown, context/device loss and recovery | Repeated create/update/dispose and loss/recovery scenarios; engine/resource owner |
| VG-07 Performance | Absent | Workload taxonomy, reproducibility, timing/memory/bundle metrics and baseline protocol | Recorded device/backend/workload, distributions and resource growth; performance owner; no fixed budget yet |
| VG-08 Testing | Initial draft | Scenario and evidence schema, exact scope, browser/backend matrix, visual/accessibility/lifecycle evidence and conservative selection | Existing broad ci-gate plus explicit uncovered scenarios; quality owner |
| VG-09 Repository / CI | Initial draft | Current governance versus provisioning history, dependency ownership, subprocess safety, immutable artifacts, supply chain | Workflow review, exact revision checks, locked installs and artifact digest evidence; repository owner |
| VG-10 Documentation | Absent | API and capability status, runnable examples, version/compatibility alignment, accessibility and documentation validation | Native 2D/3D and React example checks, link/build and claim review; documentation owner |
| VG-11 Release | Initial draft | API lifecycle rules, exact artifact provenance, compatibility/support data, migration and emergency process | Release intent and packed artifact evidence; separate distribution approval; release owner |

## Implementation sequence

1. Governance/register and gap baseline (this increment). Verify links and scope; preserve all existing candidate behavior and statuses.
2. Reconcile VG-01–03 with available approved direction and source/public-export inventory; develop VG-05 and explicit dependency/compatibility checks. Classify legacy surfaces without removing them. Document any missing historical clauses.
3. Draft VG-04 and VG-06 together so backend capability, invalidation and resource ownership agree. Review actual engine code before specifying behavior; record unsupported contracts as gaps.
4. Draft VG-07 and elaborate VG-08 with workload/evidence protocols and scenario traceability. Baseline first, budgets later. Preserve broad CI until selection correctness is demonstrated.
5. Elaborate VG-09/11 with current governance, security and build-once artifact requirements; draft VG-10 with consumer documentation requirements. Separate policy from implementation tasks.
6. Reconcile cross-standard requirements, verify acceptance status and map enforceable rules to existing/new tests; record exceptions and M3–M6 handoffs.

M3 owns dependency consolidation, subprocess portability/security, source boundary enforcement where appropriate, exact packed browser verification, artifact promotion, benchmark tooling and physical GPU test planning. M4 owns independent docs/playground. M5 owns evidence-led engine improvements, not a blanket rewrite. M6 owns integrated production qualification. No public npm or deployment authorization is implied.

## M2 exit criteria

All eleven standards have explicit scope, status, stable requirement identifiers, accountable responsibility, measurable acceptance/evidence, exception boundaries and linked implementation work. Conflicts are reconciled or explicitly unresolved; no draft is silently promoted. Automated checks exist where practical or have tracked implementation gaps. Each increment has exact-revision PR and main evidence. Strategic changes, migration acceptance and commercial distribution remain separate decisions.
