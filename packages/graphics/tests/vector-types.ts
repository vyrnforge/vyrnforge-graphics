import { PathBuilder2D,Shape2D,Node2D,linearGradient2D,radialGradient2D,type PathGeometry2D } from '@vyrnforge/graphics/2d';
const path:PathGeometry2D=new PathBuilder2D().moveTo(0,0).quadraticTo(10,20,30,0).close().build({fillRule:'evenodd'});
const paint=linearGradient2D(0,0,100,0,[{offset:0,color:'black'},{offset:1,color:'white'}]);
new Node2D('group').setClip(path).add(Shape2D.path('shape',path,{fill:paint}));
Shape2D.text('text','Label',90,20,{font:'16px sans-serif',fill:radialGradient2D(0,0,0,0,0,20,[{offset:0,color:'white'},{offset:1,color:'black'}])});
// @ts-expect-error only supported fill rules
new PathBuilder2D().build({fillRule:'wrong'});
// @ts-expect-error gradient stops require numeric offsets
linearGradient2D(0,0,10,10,[{offset:'0',color:'white'}]);
// @ts-expect-error text width is numeric
Shape2D.text('bad','Label','90',20);
