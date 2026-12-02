# Native 2D

Use `@vyrnforge/graphics/2d`. Start with Scene2D, Shape2D, Camera2D and GraphicsViewport2D. The viewport borrows scene/camera and owns the drawing surface, renderer, resize/RAF lifecycle. Give the host nonzero dimensions and a meaningful label. In demand mode call invalidate after model/camera edits; dispose on teardown. Viewport pick takes client coordinates; lower-level pick2D uses logical viewport coordinates and dimensions. SceneIndex2D is an explicit snapshot: refresh after edits.

[Typed native 2D mount example](../packages/graphics/examples/docs-native-2d.ts) is a source-backed snippet using the public entrypoint; it is included in strict type checks, not yet a standalone browser playground. Canvas is auto default, SVG explicit; switching preserves scene/camera/selection in tested scenarios. Text/image/alpha and full raster equivalence remain unverified. Provide nonvisual descriptions and equivalent controls; labels alone are not accessibility qualification.

See [declarations](../packages/graphics/src/2d/index.d.ts), [scene implementation](../packages/graphics/src/2d/scene.js), [viewport ownership](../packages/graphics/src/shared/viewport.js), [advanced 2D](../packages/graphics/docs/ADVANCED-2D.md) and [existing topology example](../packages/graphics/examples/network2d.html).
