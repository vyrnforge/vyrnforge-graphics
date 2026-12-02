# Graphics evaluation playgrounds

The default React documentation build includes the real 2D and 3D playgrounds. No environment variable is needed.

```powershell
pnpm install --frozen-lockfile
pnpm build:docs
node apps/docs/serve.mjs
```

- http://127.0.0.1:4173/next/react/graphics/ — choose a playground
- http://127.0.0.1:4173/next/react/graphics/2d/ — interactive 2D guide
- http://127.0.0.1:4173/next/react/graphics/3d/ — interactive 3D guide
- Each dimension has a full-width `preview/` route and an `api/` reference.

The React evaluation demos use the actual native engine and React TypeScript adapters. Browser-delivered demo bundles are accessible to visitors; minification is not access control. The private npm package remains outside the approved seven-package workspace and is not published or promoted to stable by this change. Native Web guides remain source-first, and their optional executable previews still require `VYRNFORGE_PRIVATE_GRAPHICS_PREVIEW=1`.

The workbench appears before supporting text. Its configuration controls generate reproducible React TSX, with event and actual renderer performance panels. Selection and elapsed playback time are intentionally transient. The sandboxed embedded workspace reports its content height to the containing guide; the guide validates the sending frame and bounds the size. Full-width preview is always available. See `documentation/graphics/REACT-STUDIO-CONTRACT.md`.
