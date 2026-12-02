# Vyrnforge Graphics SDK 0.10.0-rc.2 — candidate

One native graphics engine family, with independent 2D and 3D entry points and thin optional React hosts. Experimental, private, outside the approved VyrnForge workspace until adoption review.

| Module | Capability |
| --- | --- |
| `@vyrnforge/graphics/2d` | Canvas/SVG, hierarchy, vector paths, gradients, clipping, text, sprites, layers, tilemaps, selection |
| `@vyrnforge/graphics/3d` | Existing 3D meshes, materials, cameras, BVH, Canvas/WebGL rendering |
| `@vyrnforge/graphics/react/2d` | React Graphics2D |
| `@vyrnforge/graphics/react/3d` | React Graphics3D |

Both dimensions share viewport scheduling, resize, resource lifecycle and pixel-budget infrastructure. The 2D entry point does not import 3D or React. Old V10 imports remain for compatibility; WebGL is experimental; React runtime and software WebGL browser conformance have passed candidate CI. Physical GPU validation remains pending.

## Native
```js
import { Scene2D,Shape2D,Camera2D,GraphicsViewport2D } from '@vyrnforge/graphics/2d';
const scene = new Scene2D();
scene.add(Shape2D.circle('marker',40));
const viewport = new GraphicsViewport2D(document.querySelector('#host'), {
    scene, camera: new Camera2D()
});
viewport.invalidate();
// Call viewport.dispose() when removing the host.
```

## React
```jsx
import { useMemo } from 'react';
import { Scene2D,Shape2D,Camera2D } from '@vyrnforge/graphics/2d';
import { Graphics2D } from '@vyrnforge/graphics/react/2d';

export function Diagram(){
    const {scene,camera}=useMemo(()=>{
        const scene=new Scene2D();
        scene.add(Shape2D.circle('marker',40));
        return {scene,camera:new Camera2D()};
    },[]);
    return <Graphics2D scene={scene} camera={camera} style={{height:320}}
        onPick={(hit,viewport)=>viewport.select(hit?.node??null)}/>;
}
```

Run `npm install`, `npm run build`, `npm test`, `npm run typecheck` locally. All public entrypoints target `dist/`. React is authored in strict TypeScript; JavaScript consumers use the generated ESM. Serve this directory using `python -m http.server 8000` and open `/examples/network2d.html`, `/examples/vector2d.html`, `/examples/tilemap.html` or `/examples/index.html`. `python build.py` generates the original standalone 3D example.

See [Native and React scope](docs/NATIVE-REACT.md), [Adoption gates](docs/ADOPTION.md), [validation](docs/VALIDATION.md). Angular, Vue, further Elements development, GPU 2D, retained SVG diffing, texture atlases, spatial optimization and public workspace integration are deferred.


## 0.7 advanced 2D
Use `backend: 'canvas' | 'svg' | 'auto'` for either native GraphicsViewport2D or typed React Graphics2D. Auto defaults to Canvas. Switching keeps the same scene, camera and selection. `viewport.surface` is the current drawing element; the old `canvas` property remains an alias and is now a Canvas/SVG union in 2D. See [advanced 2D design](docs/ADVANCED-2D.md).


## 0.8 performance
Conservative culling, visible tile ranges, opaque color run batching, explicit snapshot BVH queries, retained SVG subtrees and bounded inactive image cache. Open `/examples/performance2d.html` after building. See [performance engineering](docs/PERFORMANCE-2D.md).


## Release candidate
See [release candidate](docs/RELEASE-CANDIDATE.md) for advanced 3D and outstanding gates. Run `npm run verify` and `npm run test:browser` (install Playwright browser first). This remains private and not certified for production.


Private evaluation packaging: `npm run verify:candidate` validates the exact local tarball without React and with the locked React toolchain. No publication. See [adoption proposal](docs/ADOPTION-PROPOSAL.md).


## Documentation portal
The normal docs build includes real React 2D/3D evaluation playgrounds and source-backed API pages. The browser demo bundles are available to documentation visitors; this is not npm publication, stable adoption, or a new workspace package. Native Web executable previews remain opt-in. See `apps/docs/graphics-examples/README.md` for routes and limitations.

### Performance-test diagnostics

The advanced spatial-picking test gates on deterministic triangle-work counts and known hit/miss outcomes. Its extra warm-cache wall-clock loops are opt-in diagnostics, not correctness or CI timing thresholds. After building, run `VF_GRAPHICS_BENCHMARK=1 node --test tests/advanced.test.js` from `packages/graphics` to collect those timings; the logged brute-force triangle upper bound is not a measured operation count.
