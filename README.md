# Vyrnforge Graphics SDK

Professional native 2D and 3D web graphics SDK. Independent from Vyrnforge UI; React is optional. Source-available under [LICENSE](LICENSE). The SDK is an unpublished evaluation candidate, not a production-qualified or registry-distributed release.

## Development

Use the Node version in .node-version and the pnpm version in package.json. Enable/install the pinned package manager as appropriate. The independent lockfile is committed; normal setup is:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm verify:candidate
pnpm --filter @vyrnforge/graphics exec playwright install chromium
pnpm test:browser
```

Install browser system dependencies as required by your platform; CI installs them explicitly. For Firefox/WebKit select the installed browser using VF_BROWSER. Candidate verification builds and packs once per invocation, verifies local extracted consumers, and runs browser conformance against the extracted archive when requested. CI requires all Linux browser archives to match the canonical candidate digest; no archive is uploaded. See [artifact qualification and retention design](standards/M3-artifact-qualification.md). See [SDK usage and examples](packages/graphics/README.md), [performance protocol](standards/VG-07.md) and [current migration evidence](MIGRATION.md).

Independent documentation: [native-first docs and local playground](docs/README.md). Use the [loopback preview instructions](docs/playground.md); no public hosting. No site is deployed. Architecture: [standards](standards/README.md). Contribution: [CONTRIBUTING](CONTRIBUTING.md). Security: [SECURITY](SECURITY.md). No npm publication or public deployment is authorized. The owner-authorized duplicate UI graphics source removal is complete; see [MIGRATION.md](MIGRATION.md). Graphics is the sole active SDK owner. The historical snapshot is not a supported integration. Formal human migration/standards acceptance and production/distribution decisions remain separate.
