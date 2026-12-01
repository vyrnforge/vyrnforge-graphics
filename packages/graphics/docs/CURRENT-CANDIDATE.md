# Current independent candidate — 2026-12-01

Package: `@vyrnforge/graphics`, version `0.10.0-rc.2`, private ESM. Primary candidate entrypoints are `@vyrnforge/graphics/2d`, `@vyrnforge/graphics/3d`, `@vyrnforge/graphics/react/2d`, `@vyrnforge/graphics/react/3d`. Existing root and compatibility subpaths are retained. No registry publication, stable API promise or deployment.

[Qualified independent main run 46610707598](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46610707598) at `85cc9323df4d865c87a2beb4cc11e529c1f2f4bc` passed the four validation jobs. [PR #7](https://github.com/vyrnforge/vyrnforge-graphics/pull/7) recorded 45 unit tests, packed native/React import/type verification, four built-bundle boundaries, Chromium/Firefox/WebKit and ten benchmark smoke records. Benchmark results are scoped CPU render-call wall time, not GPU completion, FPS or hard budgets. Chromium software WebGL2 is not physical GPU evidence.

The versioned [validation](VALIDATION.md), [release candidate](RELEASE-CANDIDATE.md), [adoption](ADOPTION.md), [adoption proposal](ADOPTION-PROPOSAL.md) and [performance](PERFORMANCE-2D.md) documents retain historical context from the former UI workspace. Their prior pending-CI statements describe those earlier revisions; they do not override the independent repository evidence. No former UI package graph or documentation portal governs the independent SDK.

Use the [SDK README](../README.md) for current examples and setup. Physical GPU/device/browser support, complete visual/accessibility qualification, long-running memory/performance evidence, stable API compatibility and human migration acceptance remain pending. [Issue #3](https://github.com/vyrnforge/vyrnforge-graphics/issues/3) tracks standards and current implementation evidence.
