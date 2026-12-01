import type { Scene2D,Camera2D,Node2D,PathGeometry2D,Shape2D } from '../dist/2d/index.js';
export function createVectorScene(): {
    scene:Scene2D;camera:Camera2D;group:Node2D;layer:Node2D;clipPath:PathGeometry2D;objects:Shape2D[];
};
