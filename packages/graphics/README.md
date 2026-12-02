# Vyrnforge Graphics SDK 0.10.0-rc.2 — candidate

One native graphics engine family, with independent 2D and 3D entry points and thin optional React hosts. Experimental and private, now in the independent Graphics repository. Human migration acceptance and production qualification remain pending.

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

From the repository root use the pinned toolchain and `pnpm install --frozen-lockfile --ignore-scripts`, then `pnpm build`, `pnpm test` and `pnpm typecheck`. All public entrypoints target `dist/`. React is authored in strict TypeScript; JavaScript consumers use the generated ESM. For repository-only historical demos, serve this directory locally using `python -m http.server 8000 --bind 127.0.0.1` and open `/examples/network2d.html`, `/examples/vector2d.html`, `/examples/tilemap.html` or `/examples/index.html`. `python build.py` generates the original standalone 3D example.

See [Native and React scope](docs/NATIVE-REACT.md), [Adoption gates](docs/ADOPTION.md), [validation](docs/VALIDATION.md). Angular, Vue, further Elements development, GPU 2D, texture atlases and public distribution are deferred. Existing retained SVG and spatial optimizations are described below. The linked versioned adoption and validation records are historical; current qualification is tracked in the [independent repository](https://github.com/vyrnforge/vyrnforge-graphics/issues/3).


## 0.7 advanced 2D
Use `backend: 'canvas' | 'svg' | 'auto'` for either native GraphicsViewport2D or typed React Graphics2D. Auto defaults to Canvas. Switching keeps the same scene, camera and selection. `viewport.surface` is the current drawing element; the old `canvas` property remains an alias and is now a Canvas/SVG union in 2D. See [advanced 2D design](docs/ADVANCED-2D.md).


## 0.8 performance
Conservative culling, visible tile ranges, opaque color run batching, explicit snapshot BVH queries, retained SVG subtrees and bounded inactive image cache. Open `/examples/performance2d.html` after building. See [performance engineering](docs/PERFORMANCE-2D.md).


## Release candidate
See [release candidate](docs/RELEASE-CANDIDATE.md) for advanced 3D and outstanding gates. From the repository root run `pnpm verify:candidate` and `pnpm test:browser` (install the selected Playwright browser first). This remains private and not certified for production.


Private evaluation packaging: `pnpm verify:candidate` validates the exact local tarball without React and with the locked React toolchain. No publication. See [adoption proposal](docs/ADOPTION-PROPOSAL.md).


## Documentation portal
The former UI documentation portal is historical context, not a deployed Graphics site. Native HTML examples can be served from this package directory after building; React TSX examples are integration samples for a React application. The independent repository implements a local-only documentation and four-fixture playground. See the [independent preview guide](https://github.com/vyrnforge/vyrnforge-graphics/blob/main/docs/playground.md) and [dated candidate evidence](docs/CURRENT-CANDIDATE.md). The latter records an earlier qualified revision, not current CI scope. No deployment or external distribution is authorized.
