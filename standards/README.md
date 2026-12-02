# Graphics standards

VG-01 through VG-03 retain the approved direction and engineering elaborations. The original detailed conversation drafts remain unrecovered; no reconstructed clause is represented as verbatim or previously approved. VG-04 through VG-11 are engineering drafts, not separately approved standards. All eleven specifications have identifiable requirements. Representative performance thresholds, complete GPU/support matrices and deployment authorization remain deferred, not implicitly approved.

## Register

| ID | Responsibility | Status |
| --- | --- | --- |
| [VG-01](VG-01.md) | Product Vision, Scope & Architecture | Approved direction; engineering elaboration (historical detail unresolved) |
| [VG-02](VG-02.md) | Engine Architecture & Responsibility Boundaries | Approved direction; engineering elaboration (historical detail unresolved) |
| [VG-03](VG-03.md) | Package Architecture & Dependency Graph | Approved direction; engineering elaboration (historical detail unresolved) |
| [VG-04](VG-04.md) | Rendering Architecture | Initial engineering draft |
| [VG-05](VG-05.md) | Public API & Framework Integration | Initial engineering draft |
| [VG-06](VG-06.md) | Lifecycle & Resource Management | Initial engineering draft |
| [VG-07](VG-07.md) | Performance & Scalability | Initial engineering draft |
| [VG-08](VG-08.md) | Testing & Conformance | Elaborated engineering draft |
| [VG-09](VG-09.md) | Repository, Development & CI/CD Architecture | Elaborated engineering draft |
| [VG-10](VG-10.md) | Documentation & Examples | Initial engineering draft |
| [VG-11](VG-11.md) | Release, Versioning & Compatibility | Elaborated engineering draft |

See the [M2 reconciliation and historical gap register](M2-reconciliation.md), [requirement-to-evidence matrix](M2-traceability.md) and [tracking issue #3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3).

## Standards authoring and evidence convention

This convention governs M2 engineering work; it does not grant approval to existing or future draft technical clauses.

- Each standard identifies scope, status, revision/date, applicable surfaces, dependencies, responsible role, requirements, verification and exception policy.
- Use stable IDs such as VG-03-R01 for individual requirements. Preserve IDs across revisions; record supersession rather than reusing an ID for unrelated requirements.
- MUST/MUST NOT express obligations, SHOULD expresses a default with documented justification for deviation, MAY expresses permitted choices. Distinguish normative clauses from rationale, examples and future proposals. Draft clauses are proposed obligations, not retroactive approval.
- For each requirement identify observable acceptance criteria, verification owner and method (automated test, inspection, benchmark or human acceptance), current evidence or gap, and tracking reference where incomplete.
- Evidence identifies exact source revision, applicable package/artifact identity, test command or procedure, configuration/environment, result and limitations. A green CI run proves only its executed scope. Record not implemented, not tested, failed, and not applicable separately; justify non-applicability. A proposal, implementation, verified behavior and production qualification are distinct.
- Exceptions identify requirement ID, affected scope, rationale/risk, compensating controls, accountable role, expiration/review trigger and follow-up. Exceptions cannot waive branch protection, required CI, license, publication authorization or approved strategic boundaries. Strategic changes and unresolved conflicts require owner decision; routine elaboration stays within authorized direction.
- Keep a decision record for significant architectural choices: context, alternatives, rationale, compatibility implications, consequences, evidence, status and follow-up. No decision record is needed for trivial implementation choices.
- A standard's status changes only with recorded authority and evidence of reconciliation. Merging a draft is not approval. Repository code is implementation evidence, not automatic normative authority.

## M3 implementation evidence

The M2 traceability matrix is the dated baseline, not a live claim about later executions. See [M3 portability](M3-portability.md), [artifact qualification and retention design](M3-artifact-qualification.md), [supply-chain and reproducibility audit](M3-supply-chain.md), [expanded benchmark methodology](M3-benchmark-methodology.md), [device and visual qualification plan](M3-device-visual-qualification.md), [support evidence register](support-evidence.json) and [M3 issue #9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9) for subsequent evidence and remaining gaps.

M3 engineering reconciliation: [final evidence and downstream handoff](M3-reconciliation.md). M4 starts at the [independent documentation foundation](../docs/README.md).

M4 engineering reconciliation: [documentation evidence, example coverage and manual review](M4-reconciliation.md).

M5 initial engineering assessment: [public behavior, architecture and prioritized lifecycle gaps](M5-initial-assessment.md).

M5 lifecycle and acquisition evidence: [viewport rollback and mesh upload fault injection](M5-lifecycle-acquisition.md).

M5 GPU acquisition evidence: [program, texture, render target and context ownership](M5-gpu-rollback.md).

M5 resource destruction evidence: [throwing and reentrant teardown](M5-resource-destruction.md).

M5 backing allocation evidence: [hard integer viewport pixel limits](M5-pixel-limits.md).

M5 remaining contracts: [geometry identity, clipping, adapter rollback and browser recovery](M5-remaining-contracts.md).

M5 engineering reconciliation: [50 requirement handoffs and reserved decisions](M5-reconciliation.md).

M6 entry: [integrated readiness and exact machine baseline](M6-readiness.md).

M6 preparation: [27 requirement handoffs](M6-reconciliation.md), [private release procedure](M6-release-procedure.md) and [unfilled decision packet](M6-decision-packet.json).

M6 consumer expansion: [exact packed runtime/framework matrix](M6-consumer-matrix.md).

M6 extended observations: [analytic visual and bounded churn](M6-visual-churn.md).

M6 repeat study: [independent hosted run observations](M6-repeat-observations.md).

M6 private execution: [testing-only candidate operator workflow](M6-private-operator.md).
