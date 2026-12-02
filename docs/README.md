# Vyrnforge Graphics documentation

Private evaluation candidate **0.10.0-rc.2**. Native 2D and 3D are independent entrypoints; React adapters are optional. This is the independent documentation and local evaluation playground, not a deployed site, exhaustive behavioral API reference or production support promise.

## Start with your task

- [Native 2D](native-2d.md): scenes, camera, Canvas/SVG and lifecycle.
- [Native 3D](native-3d.md): meshes, camera, Canvas/WebGL and lifecycle.
- [Optional React](react.md): thin host adapters; native owns the drawing surface.
- [React 2D](react-2d.md) and [React 3D](react-3d.md): separate optional StrictMode fixtures.
- [API inventory](api/README.md): all named exports and declaration origins.
- [Compatibility and evidence](compatibility.md): retained paths, exact tested scopes and gaps.
- [Playground architecture](playground.md): independent local build, example lifecycle and validation.

Setup: from repository root, use [.node-version](../.node-version) and the package manager in [package.json](../package.json). Run `pnpm install --frozen-lockfile --ignore-scripts`, then `pnpm verify:candidate`. Install selected Playwright engine before `pnpm test:browser`. See [repository README](../README.md). No registry installation or external publication is authorized.

See [example coverage and accessibility review](../standards/M4-reconciliation.md) for exact scope and remaining manual checks. The [SDK README](../packages/graphics/README.md) and package docs remain consumer references; historical adoption/validation documents remain historical. This new repo-only surface deliberately does not copy organizational references or depend on the UI portal. See [M3 reconciliation](../standards/M3-reconciliation.md), [VG-10](../standards/VG-10.md) and [M4 issue #10](https://github.com/vyrnforge/vyrnforge-graphics/issues/10).
