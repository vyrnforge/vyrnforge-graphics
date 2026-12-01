# M3 — Dependency ownership and subprocess portability

Tracking: [#9](https://github.com/vyrnforge/vyrnforge-graphics/issues/9). Baseline `3b31c5fcf1d6192fe23bbcc00b546475abbd0be9`, [M2 qualified main](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46613414075). Requirements VG-09-R02/R03/R05/R08, VG-03-R01, VG-08-R08. Engineering change, no new public support promise.

## Dependency decision

Root delegates all browser commands to the SDK. The root's unused @playwright/test 1.64.1 declaration and its three version-specific package/snapshot pairs are removed. The SDK pins its already qualified 1.65.1 rather than changing browser/tool versions. The lockfile delta is limited to removing the root importer entry and unreachable 1.64.1 Playwright/test/core nodes, and updating the SDK specifier to the existing resolution. Frozen install on the pinned toolchain must validate the edit; no unrelated lockfile regeneration. Changesets remains 3.0.3; Dependabot #1 requires separate review/rebase and must not restore the redundant owner.

## Subprocess decision

The old verifier executed npm.cmd/pnpm.cmd using shell:true on Windows with separate arguments, which can lose argument boundaries and emits DEP0190. Resolve npm's JavaScript bin from the Node installation (standard Windows/Unix layout, or Unix npm-cli.js PATH symlink), and the Playwright bin from the package-local manifest. Invoke them through process.execPath, shell:false. No suppression of deprecation warnings or shell escaping workaround. Git/tar remain direct native executables. The supported development toolchain includes the bundled npm CLI and tar/git; missing tools fail clearly. No new runtime dependency.

Regression tests cover literal arguments with spaces, quotes, metacharacters and an empty argument, cwd with spaces and ampersand, Windows-layout CLI resolution and actual installed npm/Playwright --version execution. The added GitHub-hosted Windows candidate lane runs the full private build/unit/type/pack/native/React checks with deprecations treated as errors, plus existing bundle boundaries. It deliberately does not run browser installation/conformance (CI=false in this specific step); existing Linux Chromium, Firefox and WebKit jobs remain unchanged and required. The same ci-gate now requires Windows in addition to both prior prerequisites. No new admin protection setting, permissions expansion, credential provisioning, publication or deployment.

## Acceptance

Exact-head PR and post-merge main must pass frozen install, all existing checks and the new Windows candidate job. Compare artifact and built digests with M2, explain any package-metadata-only differences. Windows browser/device support is not established by this lane. Hosted Windows is portability evidence, not a consumer support guarantee. Record actual run logs in #9.
