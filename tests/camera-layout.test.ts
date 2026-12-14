import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_MODES,cameraFrame} from '../src/ui/camera-layout.ts';
test('HUD-aware camera fits the whole atlas in the unobstructed area',()=>{for(const [w,h,t,b] of [[360,640,145,170],[390,844,160,180],[844,390,0,0]]){const f=cameraFrame(w,h,t,b,'overview');assert.ok(f.right>=7.15);assert.ok((f.top-f.bottom)*f.safe/h>=10.5-1e-8);assert.ok(Math.abs((f.top+f.bottom)/(f.top-f.bottom)-(t-b)/h)<1e-8);}});
test('cinema lowers the camera and focus frames a smaller area',()=>{const a=CAMERA_MODES.map(m=>cameraFrame(390,844,140,170,m));assert.ok(a[0].right>a[1].right&&a[1].right>a[2].right);assert.ok(a[2].angle<a[1].angle);});

test('landscape camera reserves both HUD side bands',()=>{const f=cameraFrame(844,390,0,0,'overview',240,180);assert.equal(f.safeW,424);assert.ok((f.right-f.left)*f.safeW/844>=14.3-1e-8);assert.ok(Math.abs((f.left+f.right)/(f.right-f.left)-(180-240)/844)<1e-8);});
