import {mountNative2D} from './docs-native-2d.ts';
import {wireNative} from './native-controller.js';
wireNative({mount:mountNative2D,mutate:demo=>demo.move(32,0),reset:demo=>demo.move(0,0),hit:result=>result?.node??null});
