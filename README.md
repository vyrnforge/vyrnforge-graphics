# Vyrnforge Graphics SDK

Professional native 2D and 3D web graphics SDK. Independent from Vyrnforge UI; React is optional. Source-available under LICENSE. The SDK is an unpublished evaluation candidate, not a production-qualified or registry-distributed release.

## Development
Use the Node version in .node-version and the pnpm version in package.json. Enable/install the pinned package manager as appropriate. Generate the initial lockfile once with `pnpm install --lockfile-only`; thereafter use `pnpm install --frozen-lockfile --ignore-scripts`. Run `pnpm verify:candidate` and `pnpm test:browser` (install the relevant Playwright browser first). These commands require the migrated SDK; see MIGRATION.md for status.

Architecture: standards/. Contribution: CONTRIBUTING.md. Security: SECURITY.md. No npm publication or public deployment is authorized. Do not remove the UI copy before separately approved migration acceptance.
