import {mountNative3D} from './docs-native-3d.ts';
import {wireNative} from './native-controller.js';
wireNative({mount:mountNative3D,mutate:demo=>demo.rotate(.65),reset:demo=>demo.rotate(0),hit:result=>result?.mesh??null});
