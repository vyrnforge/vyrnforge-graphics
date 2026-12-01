# Graphics SDK adoption candidate

Status: experimental 0.4.0, private, not a published workspace package.

The approved VyrnForge architecture currently defines seven packages and the workspace verifier enforces the exact list. This candidate deliberately does not change pnpm-workspace.yaml, the lockfile, package model, product graph, existing package exports or release configuration. Do not add dependencies from existing ports to this candidate until the architecture change is approved.

Proposed boundary: an optional graphics engine with an independent rendering/resource lifecycle, not a universal UI component runtime. Math and rendering do not import any VyrnForge UI packages. Keep astronomy, terrain and simulation applications outside the engine. Framework adapters are experimental; decide whether to keep them as SDK subpaths or project them through the existing sibling ports before promotion.

The package exposes readable ESM source for evaluation only. Production adoption must meet the repository's dist-only export, TypeScript, dependency, API reporting, compatibility, licensing, release and test conventions. No registry publication is authorized by this import.

## Acceptance gates

1. Approve the independent package boundary and update the canonical Package Architecture & Dependency Graph and Product Unit & Package Projection Architecture as needed.
2. Register the package with pnpm, Nx, package model, Product Graph/release/verification tooling and lockfile, and conform to the dist-only artifact contract.
3. Test hardware WebGL 2 across supported browsers, React runtime and Strict Mode, accessibility, resource limits, package artifact consumption and performance.
4. Migrate the retained V9 demonstrations to the SDK without losing features.
5. Review licensing under the repository's existing license; do not publish or label stable before approval.

Run the candidate locally from packages/graphics, using the repository's Node version. It is intentionally not included in the root workspace's build/test targets yet.


## 0.5 scope amendment
Native 2D and 3D have separate consumption entrypoints; React is the first framework priority. See NATIVE-REACT.md. The approved seven-package workspace remains unchanged. Angular and Vue are deferred. The eventual React port dependency/projection and built export contracts must be approved before public adoption.


## 0.6 scope amendment
React adapters and compatibility hook are TypeScript source, with generated ESM and declarations. All entrypoints now target built dist artifacts and native code remains dependency-free JS. Native 2D adds curves, gradient paint, inherited path clipping and single-line text. The package still sits outside the seven-package workspace; review and promotion are pending.


## 0.7 scope amendment
Native 2D adds a reference SVG backend, ordered layers, image sprites and rectangular tilemaps. Typed React supports SVG via the same native API. No workspace or external package boundary changes. See ADVANCED-2D.md; retained rendering optimization and browser conformance remain promotion gates.


## 0.8 scope amendment
Performance-focused native 2D changes only; existing React TS contract remains. No public package graph or workspace change. Browser and compiler verification remains required.
