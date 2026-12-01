# Vyrnforge Graphics SDK

Professional native 2D and 3D web graphics SDK. Independent from Vyrnforge UI; React is optional. Source-available under [LICENSE](LICENSE). The SDK is an unpublished evaluation candidate, not a production-qualified or registry-distributed release.

## Development

Use the Node version in .node-version and the pnpm version in package.json. Enable/install the pinned package manager as appropriate. The independent lockfile is committed; normal setup is:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm verify:candidate
pnpm --filter @vyrnforge/graphics exec playwright install chromium
pnpm test:browser
```

Install browser system dependencies as required by your platform; CI installs them explicitly. For Firefox/WebKit select the installed browser using VF_BROWSER. Candidate verification packs and tests locally without publication. Browser conformance currently exercises built dist, not the packed tarball. See [SDK usage and examples](packages/graphics/README.md), [performance protocol](standards/VG-07.md) and [current migration evidence](MIGRATION.md).

Architecture: [standards](standards/README.md). Contribution: [CONTRIBUTING](CONTRIBUTING.md). Security: [SECURITY](SECURITY.md). No npm publication or public deployment is authorized. Do not remove the UI copy before separately approved migration acceptance.
