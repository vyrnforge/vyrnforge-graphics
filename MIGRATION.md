# Baseline migration record
Source: https://github.com/vyrnforge/vyrnforge-ui/tree/0a816793913067a6dc6f0005e2a62eb19f7cf7d1/packages/graphics
Source subtree: e6c75b7508e4b0e54d716e4809e586ab65151a63
Candidate: 0.10.0-rc.2. Preserve original files, exports, license, tests and examples. This is a snapshot with upstream provenance, not full Git history. The existing UI copy and integrated documentation remain untouched.
Acceptance requires exact-source comparison, independent locked install, build, types, unit tests, packed native/React consumers, Chromium software WebGL, Firefox and WebKit, and reviewed differences. No physical GPU or production claim follows from migration.
## Current independent repository evidence — 2026-12-01

The independent lockfile, frozen-install workflow and required main ci-gate are established. [Baseline main run 46604296705](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46604296705) passed candidate/Chromium, Firefox, WebKit and ci-gate at 2e38907deee2eda90cff0de025cb67ce7754a507. [M2 increment 4 main run 46610707598](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46610707598) passed at 85cc9323df4d865c87a2beb4cc11e529c1f2f4bc. [Issue #3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3) tracks ongoing engineering standards and exact-revision evidence.

Human migration acceptance, independent documentation transition, production qualification and physical-device evidence remain pending. Some administrative settings cannot be read through the integration. This updates machine evidence, not approval to remove the source UI copy or publish.
