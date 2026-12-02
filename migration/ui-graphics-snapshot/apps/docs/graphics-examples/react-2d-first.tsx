import { useMemo } from 'react';
import { Camera2D, Scene2D, Shape2D } from '@vyrnforge/graphics/2d';
import { Graphics2D } from '@vyrnforge/graphics/react/2d';

export default function FirstVectorScene() {
  const {scene,camera}=useMemo(()=>{
    const scene=new Scene2D();
    scene.add(Shape2D.circle('Marker',50,{fill:'#38bba7'}));
    return {scene,camera:new Camera2D()};
  },[]);
  return <Graphics2D scene={scene} camera={camera} backend="canvas" mode="demand"
    label="First vector scene" style={{height:320}}/>;
}
