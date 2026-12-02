# Baseline migration record
Source: https://github.com/vyrnforge/vyrnforge-ui/tree/0a816793913067a6dc6f0005e2a62eb19f7cf7d1/packages/graphics
Source subtree: e6c75b7508e4b0e54d716e4809e586ab65151a63
Candidate: 0.10.0-rc.2. Preserve original files, exports, license, tests and examples. This is a snapshot with upstream provenance, not full Git history. At this original snapshot stage the UI copy and integrated documentation were left untouched; see the dated retirement record below.
Acceptance requires exact-source comparison, independent locked install, build, types, unit tests, packed native/React consumers, Chromium software WebGL, Firefox and WebKit, and reviewed differences. No physical GPU or production claim follows from migration.
## Current independent repository evidence — 2026-12-01

The independent lockfile, frozen-install workflow and required main ci-gate are established. [Baseline main run 46604296705](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46604296705) passed candidate/Chromium, Firefox, WebKit and ci-gate at 2e38907deee2eda90cff0de025cb67ce7754a507. [M2 increment 4 main run 46610707598](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46610707598) passed at 85cc9323df4d865c87a2beb4cc11e529c1f2f4bc. [Issue #3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3) tracks ongoing engineering standards and exact-revision evidence.

At this observation, human migration acceptance, independent documentation transition, production qualification and physical-device evidence were pending. This dated machine evidence did not authorize source removal or publication.

## Source retirement and independent ownership — 2026-12-03

The owner separately authorized duplicate graphics source retirement on 2026-12-02. The source disposition and its engineering verification are complete; formal human migration and standards acceptance are not inferred.

| Evidence | Exact revision and result |
| --- | --- |
| Final UI archival source | `e5ff543f4c3242193dd3f2271b957b3fb23fc717`; graphics subtree `a0fd99c91223ba2d49068e0a62a2e16208f6366e` |
| Graphics preservation | [PR #33](https://github.com/vyrnforge/vyrnforge-graphics/pull/33), [PR CI 46838841099](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46838841099), merged `6af02e6694c7f9718539e61cd6befa275e5d9d76`; [main CI 46839271810](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46839271810), 5/5 jobs passed |
| UI retirement | [PR #1721](https://github.com/vyrnforge/vyrnforge-ui/pull/1721), final head `f9ca71071012ab5dc781d413115523a31615b1bf`; [PR CI 46892211976](https://github.com/vyrnforge/vyrnforge-ui/actions/runs/46892211976) passed |
| UI merged main | `d5fc20555fcdc23b4defec0108bc6abfac62b56b`; [main CI 46893534598](https://github.com/vyrnforge/vyrnforge-ui/actions/runs/46893534598), all 15 jobs passed |
| UI documentation transition | [Pages 46894942404](https://github.com/vyrnforge/vyrnforge-ui/actions/runs/46894942404), completed successfully for the merged UI revision |

The UI retirement changes 141 paths (119 deletions and 22 integration modifications); no graphics-named path remains in the complete merged tree. The seven public UI packages and unrelated component work remain in UI. A code-search query returned no package references, but indexing is not exhaustive and is not proof of content absence.

The [historical snapshot](migration/ui-graphics-snapshot/README.md) preserves 26 exact source blobs and one contract with four organizational reference destinations omitted. Original provenance is retained; historical references and archived UI-dependent examples are not active dependencies. No history rewrite or disclosure remediation was performed. Keep the snapshot outside the workspace, active docs, build, and package.

The independent Graphics repository owns all active engine, adapter, API, examples, docs, validation and release decisions. The root workspace selects only packages/graphics; its own lock, private manifest, optional React peer, source architecture checks, packed payload allowlist and independent read-only CI enforce the boundary. No UI checkout, public package, or documentation portal is required. The repository-local docs/playground remain local-only; successful UI Pages deployment is not Graphics deployment authority.

No license/version/public API change, physical GPU qualification, retained SDK, human usability result, standards acceptance, production approval or distribution decision follows from this record. [Issue #3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3) remains open for standards and human review. Resume [M6 issue #12](https://github.com/vyrnforge/vyrnforge-graphics/issues/12) using the [private operator procedure](standards/M6-private-operator.md), with specific owner-approved environment, storage policy and real devices.
