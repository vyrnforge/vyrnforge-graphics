import { GraphicsViewport2D } from '../2d/index.js';
import type { Scene2D, Camera2D, Hit2D, Backend2D } from '../2d/index.js';
import { createGraphicsView } from './view.js';
import type { GraphicsViewProps } from './view.js';

export type Graphics2DProps = GraphicsViewProps<
    Scene2D, Camera2D, Backend2D, Hit2D, GraphicsViewport2D
>;
export const Graphics2D = createGraphicsView<
    Scene2D, Camera2D, Backend2D, Hit2D, GraphicsViewport2D
>(GraphicsViewport2D, 'auto');
