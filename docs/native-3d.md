# Native 3D

Use `@vyrnforge/graphics/3d`. Scene3D aliases SceneNode; GraphicsViewport3D aliases GraphicsViewport. Create meshes with Geometry and Material/PBRMaterial, and a Camera3D. The viewport borrows scene/camera and owns its renderer/surface. Explicit canvas is a degraded projected-face backend, not a depth-buffered or advanced-GPU equivalent. Auto selects from detected capabilities; inspect effective backend and errors, do not infer support from a probe. Physical GPU and full material/effect parity remain unverified. Invalidate after demand-mode edits, dispose on teardown; viewport picking uses client coordinates.

[Typed native 3D mount example](../packages/graphics/examples/docs-native-3d.ts) uses public entrypoints and explicit Canvas for the introductory fixture. Strict types only for this new snippet; browser execution follows in M4.

See [3D declaration entry](../packages/graphics/src/3d/index.d.ts), [core](../packages/graphics/src/core.d.ts), [rendering](../packages/graphics/src/rendering.d.ts), [viewport](../packages/graphics/src/viewport.d.ts), [advanced](../packages/graphics/src/advanced.d.ts) and [quality helpers](../packages/graphics/src/3d/quality.d.ts). The older [3D playground](../packages/graphics/examples/index.html) imports repository source via playground.js and remains historical repository demo, not the proposed public-entrypoint playground.
