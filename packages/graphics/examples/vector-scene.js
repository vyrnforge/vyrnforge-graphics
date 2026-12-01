import { Scene2D, Node2D, Shape2D, Camera2D, PathBuilder2D, linearGradient2D, radialGradient2D } from '../dist/2d/index.js';

export function createVectorScene() {
    const scene=new Scene2D('vector-studio',{background:'#101d2b'});
    const camera=new Camera2D();
    const group=scene.add(new Node2D('artwork'));
    const card=group.add(Shape2D.rectangle('Panel',340,240,{
        fill:linearGradient2D(-170,-120,170,120,[{offset:0,color:'#254a66'},{offset:1,color:'#152b44'}]),
        stroke:'#65889d',lineWidth:2
    }));
    const clipPath=new PathBuilder2D().moveTo(-140,-78).lineTo(140,-78).lineTo(140,78).lineTo(-140,78).close().build();
    const layer=group.add(new Node2D('clipped-art')).setClip(clipPath);
    const curve=new PathBuilder2D().moveTo(-200,40)
        .cubicTo(-110,-150,15,145,100,-25).quadraticTo(160,-120,200,30)
        .lineTo(200,110).lineTo(-200,110).close().build();
    const wave=layer.add(Shape2D.path('Wave',curve,{
        fill:linearGradient2D(-200,0,200,80,[{offset:0,color:'#36d1b7'},{offset:.6,color:'#387cc9'},{offset:1,color:'#9c7ee9'}]),
        stroke:'#a9f4e5',lineWidth:2
    }));
    const halo=layer.add(Shape2D.circle('Halo',55,{
        fill:radialGradient2D(-15,-15,0,0,0,55,[{offset:0,color:'#fff1af'},{offset:.6,color:'#e8aa4e'},{offset:1,color:'#d97c57'}])
    })).setPosition(95,-40);
    const title=group.add(Shape2D.text('Title','VYRNFORGE / VECTOR',280,30,{font:'bold 18px system-ui',fill:'#e5f3ff'})).setPosition(0,-98);
    const caption=group.add(Shape2D.text('Caption','Native path • Gradient • Clip',290,24,{font:'13px system-ui',fill:'#a8c7de'})).setPosition(0,99);
    caption.pickable=false;
    return {scene,camera,group,layer,clipPath,objects:[card,wave,halo,title]};
}
