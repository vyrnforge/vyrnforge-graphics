import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { Graphics2D } from '../dist/react/2d.js';
import { Graphics3D } from '../dist/react/3d.js';
import { Scene2D, Camera2D } from '../dist/2d/index.js';
import { Scene3D, Camera3D } from '../dist/3d/index.js';

test('React SSR renders a host without initializing a browser canvas',()=>{
    for(const [View,scene,camera] of [[Graphics2D,new Scene2D(),new Camera2D()],[Graphics3D,new Scene3D('scene'),new Camera3D()]]){
        let ready=0;
        const html=renderToString(createElement(View,{scene,camera,className:'graphics-ssr-host',style:{height:300},onReady:()=>ready++}));
        // The React adapter owns exactly one empty host. The engine owns the
        // canvas only after mount; require actual authored host styling.
        assert.match(html,/^<div\b[^>]*><\/div>$/);
        assert.match(html,/\bclass="graphics-ssr-host"/);
        const style=html.match(/\bstyle="([^"]*)"/)?.[1]??'';
        const declarations=new Map(style.split(';').filter(Boolean).map(value=>value.split(':')));
        assert.equal(declarations.get('height'),'300px');
        assert.equal(declarations.get('width'),'100%');
        assert.equal(ready,0,'client readiness must not fire during server render');
    }
});
