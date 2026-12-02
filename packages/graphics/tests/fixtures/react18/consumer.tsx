import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {Graphics2D} from '@vyrnforge/graphics/react/2d';
import {Graphics3D} from '@vyrnforge/graphics/react/3d';
import {Scene2D,Camera2D} from '@vyrnforge/graphics/2d';
import {Scene3D,Camera3D} from '@vyrnforge/graphics/3d';
export function mount(host:HTMLElement){
    const root=createRoot(host);
    root.render(createElement(Graphics2D,{scene:new Scene2D(),camera:new Camera2D(),backend:'svg',onReady:v=>v.invalidate()}));
    root.render(createElement(Graphics3D,{scene:new Scene3D('root'),camera:new Camera3D(),backend:'canvas',onPick:(hit,v)=>v.select(hit?.mesh??null)}));
    // @ts-expect-error WebGL is not a valid 2D backend.
    createElement(Graphics2D,{scene:new Scene2D(),camera:new Camera2D(),backend:'webgl'});
    return ()=>root.unmount();
}
