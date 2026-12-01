import { GraphicsViewport } from '../viewport.js';
import type { BackendPreference } from '../viewport.js';
import type { SceneNode } from '../core.js';
import type { Camera3D, Hit } from '../rendering.js';
import { createGraphicsView } from './view.js';
import type { GraphicsViewProps } from './view.js';

export type Graphics3DProps = GraphicsViewProps<
    SceneNode, Camera3D, BackendPreference, Hit, GraphicsViewport
>;
export const Graphics3D = createGraphicsView<
    SceneNode, Camera3D, BackendPreference, Hit, GraphicsViewport
>(GraphicsViewport, 'auto');
