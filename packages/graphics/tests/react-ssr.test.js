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
        const html=renderToString(createElement(View,{scene,camera,style:{height:300}}));
        assert.match(html,/<div/);
        assert.doesNotMatch(html,/<canvas/);
    }
});
