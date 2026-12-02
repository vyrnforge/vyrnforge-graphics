import { useMemo } from 'react';
import { Camera3D, Geometry, Mesh, PBRMaterial, Scene3D } from '@vyrnforge/graphics/3d';
import { Graphics3D } from '@vyrnforge/graphics/react/3d';

export default function FirstScene() {
  const { scene, camera } = useMemo(() => {
    const scene = new Scene3D('first-scene');
    scene.add(new Mesh('Model', Geometry.sphere(24, 32),
      new PBRMaterial({ color: [.28, .65, .9], roughness: .35 })));
    return { scene, camera: new Camera3D({ eye: [0, 1, 5] }) };
  }, []);
  return <Graphics3D scene={scene} camera={camera}
    backend="auto" mode="demand" label="First 3D scene" style={{ height: 320 }}/>;
}
