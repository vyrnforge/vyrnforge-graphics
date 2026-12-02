import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function graphicsPages(root, framework) {
  const shared = JSON.parse(await readFile(path.join(root, 'documentation/graphics/guides.json'), 'utf8'));
  const packageRoot = path.join(root, 'packages/graphics');
  const reactLessons = framework === 'react' ? Object.fromEntries(await Promise.all(['2d','3d'].map(async dim => [dim, JSON.parse(await readFile(path.join(root, 'documentation/graphics/react-' + dim + '-lessons.json'), 'utf8'))]))) : null;
  const manifest = JSON.parse(await readFile(path.join(packageRoot, 'package.json'), 'utf8'));
  // React browser demos are the approved documentation experience; native previews remain opt-in.
  const live = framework === 'react' || process.env.VYRNFORGE_PRIVATE_GRAPHICS_PREVIEW === '1';
  return Promise.all(shared.map(async page => {
    const dim = page.id.startsWith('3d') ? '3d' : page.id.startsWith('2d') ? '2d' : null;
    const react = framework === 'react';
    const api = page.id.endsWith('-api');
    const entries = dim ? [manifest.name + '/' + dim, ...(react ? [manifest.name + '/react/' + dim] : [])] : [];
    const sourcePath = dim && !api ? 'apps/docs/graphics-examples/' + framework + '-' + dim + (react ? '.tsx' : '.js') : null;
    const files = !api ? [] : dim === '2d' ? ['src/2d/index.d.ts'] : ['src/core.d.ts','src/rendering.d.ts','src/advanced.d.ts','src/spatial.d.ts','src/viewport.d.ts','src/3d/quality.d.ts'];
    if(api && react) files.push('src/react/view.ts', 'src/react/' + dim + '.ts');
    const references = await Promise.all(files.map(async file => {
      let source=await readFile(path.join(packageRoot,file),'utf8');
      if(file==='src/react/view.ts')source=source.slice(0,source.indexOf('type Hooks =')).trim();
      else if(file.startsWith('src/react/'))source=source.slice(0,source.indexOf('export const Graphics')).trim();
      return {file,source};
    }));
    return {...page,version:manifest.version,framework,entries,live,sourcePath,
      source:sourcePath ? await readFile(path.join(root,react ? 'apps/docs/graphics-examples/react-' + dim + '-first.tsx' : sourcePath),'utf8') : null,
      lessons: react && dim && !api ? reactLessons[dim] : null,
      references, exampleRoute:sourcePath ? 'graphics/' + dim + '/preview/' : null,
      adaptation: react ? 'Memoize scene and camera identities. Graphics2D/Graphics3D mount in effects; use onReady to access the viewport, onPick for selection, and update for native frame animation. Unmount disposes the viewport. The host needs an explicit nonzero height.' : 'Create the dimension-specific GraphicsViewport with a nonzero-size host. Mutate the scene directly, call invalidate in demand mode, and dispose when removing the host. The viewport owns its drawing surface.'
    };
  }));
}
