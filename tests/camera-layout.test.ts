import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_MODES,cameraFrame} from '../src/ui/camera-layout.ts';
test('HUD-aware camera fits the whole atlas in the unobstructed area',()=>{for(const [w,h,t,b] of [[360,640,145,170],[390,844,160,180],[844,390,0,0]]){const f=cameraFrame(w,h,t,b,'overview');assert.ok(f.right>=7.15);assert.ok((f.top-f.bottom)*f.safe/h>=10.5-1e-8);assert.ok(Math.abs((f.top+f.bottom)/(f.top-f.bottom)-(t-b)/h)<1e-8);}});
test('cinema lowers the camera and focus frames a smaller area',()=>{const a=CAMERA_MODES.map(m=>cameraFrame(390,844,140,170,m));assert.ok(a[0].right>a[1].right&&a[1].right>a[2].right);assert.ok(a[2].angle<a[1].angle);});

test('landscape camera reserves both HUD side bands',()=>{const f=cameraFrame(844,390,0,0,'overview',240,180);assert.equal(f.safeW,424);assert.ok((f.right-f.left)*f.safeW/844>=14.3-1e-8);assert.ok(Math.abs((f.left+f.right)/(f.right-f.left)-(180-240)/844)<1e-8);});

import {orbitPreset,dragOrbit,zoomOrbit,orbitOffset} from '../src/ui/camera-layout.ts';
test('semi-free pawn orbit clamps pitch and zoom and keeps a fixed radius',()=>{
 const o=orbitPreset('focus'),r=dragOrbit(o,450,9000);assert.ok(r.pitch<=78*Math.PI/180);assert.notEqual(r.yaw,o.yaw);
 assert.ok(dragOrbit(o,0,-9000).pitch>=Math.PI/9);assert.equal(zoomOrbit(o,99).zoom,2.4);assert.equal(zoomOrbit(o,.001).zoom,.65);assert.equal(zoomOrbit(o,0),o);
 assert.ok(Math.abs(Math.hypot(...orbitOffset(r,14))-14)<1e-8);
});

import {zoomedProjection,directJourney} from '../src/ui/camera-layout.ts';
test('HUD-safe target remains at the same screen location across zoom',()=>{
 for(const frame of [cameraFrame(390,844,90,250,'focus'),cameraFrame(844,390,0,0,'cinema',170,260)])for(const zoom of [.65,1,1.6,2.4]){
  const f=zoomedProjection(frame,zoom);
  assert.ok(Math.abs((f.left+f.right)*zoom-(frame.left+frame.right))<1e-9);
  assert.ok(Math.abs((f.top+f.bottom)*zoom-(frame.top+frame.bottom))<1e-9);
  assert.ok(Math.abs((f.right-f.left)-(frame.right-frame.left))<1e-9);
 }
});
test('director ignores micro motion, caps lead, and settles without overshoot',()=>{
 let s={x:100,y:100,zoom:1};assert.equal(directJourney(s,103,100,undefined,16,'focus').x,100);
 for(let i=0;i<60;i++)s=directJourney(s,110,100,{x:500,y:100,special:false,settled:false},16,'focus');
 assert.ok(s.x>110&&s.x<=140);
 for(let i=0;i<60;i++)s=directJourney(s,120,100,{x:120,y:100,special:true,settled:true},16,'focus');
 assert.ok(Math.abs(s.x-120)<.02&&s.zoom<=1.06&&s.zoom>1.05);
});
test('portal prepares with a wider shot then relocates without sweeping the map',()=>{
 let s={x:10,y:20,zoom:1};for(let i=0;i<30;i++)s=directJourney(s,10,20,{x:400,y:300,jump:true,special:true,settled:false},16,'cinema');
 assert.equal(s.x,10);assert.ok(s.zoom<.85);
 s=directJourney(s,400,300,{x:400,y:300,jump:true,special:true,settled:false},16,'cinema');assert.equal(s.x,400);assert.equal(s.y,300);
 assert.deepEqual(directJourney(s,42,45,undefined,16,'focus',1,true),{x:42,y:45,zoom:1});
});

import {atlasExtent,cameraZoom,gestureScale,cameraLookHeight} from '../src/ui/camera-layout.ts';
test('rotating the atlas fits its projected diagonal within the unobstructed viewport',()=>{
 for(const [w,h,t,b,l,r] of [[390,844,150,180,0,0],[844,390,0,0,190,210]])for(const yaw of [0,.5,Math.PI/4,Math.PI/2,Math.PI])for(const pitch of [Math.PI/9,1,1.3]){
  const o={yaw,pitch,zoom:1},e=atlasExtent(o),f=cameraFrame(w,h,t,b,'overview',l,r,o);
  assert.ok((f.right-f.left)*f.safeW/w>=2*e.width-1e-8);assert.ok((f.top-f.bottom)*f.safe/h>=2*e.height-1e-8);
 }
});
test('manual atlas zoom cannot crop the full-book view; character modes retain close inspection',()=>{
 const o=orbitPreset('overview');assert.equal(cameraZoom(o,2,'overview').zoom,1);assert.equal(cameraZoom(o,.5,'overview').zoom,.65);assert.equal(cameraZoom(orbitPreset('focus'),2,'focus').zoom,2);
 assert.equal(gestureScale(390,844),gestureScale(844,390));assert.ok(gestureScale(320,640)>gestureScale(768,1024));assert.ok(cameraLookHeight('cinema')>cameraLookHeight('focus'));
});

import {ENCOUNTER_SHOTS,encounterShot,encounterAngle} from '../src/ui/camera-layout.ts';
test('all fourteen cues have bounded authored shots and preserve manual heading',()=>{
 assert.equal(Object.keys(ENCOUNTER_SHOTS).length,14);assert.equal(new Set(Object.values(ENCOUNTER_SHOTS).map(x=>x.name)).size,14);
 const o=orbitPreset('cinema');for(const p of Object.values(ENCOUNTER_SHOTS)){assert.ok(p.zoom>=.85&&p.zoom<=1.15);assert.ok(Math.abs(p.pitch)<=.16);assert.ok(p.height>=0&&p.height<=.22);const a=encounterAngle(o,p.pitch);assert.equal(a.yaw,o.yaw);assert.equal(a.zoom,o.zoom);}
});
test('encounter shots ease in and out only during the existing reading window',()=>{
 const beat={x:100,y:100,special:true,settled:true,cue:'seal' as const,holdMs:400,remainingMs:400};
 assert.ok(encounterShot(beat,'cinema').zoom>1.1);assert.ok(encounterShot(beat,'focus').zoom<encounterShot(beat,'cinema').zoom);assert.ok(encounterShot(beat,'cinema',2.4).zoom<1.07);
 for(const b of [{...beat,holdMs:0},{...beat,remainingMs:0},{...beat,settled:false}])assert.equal(encounterShot(b,'cinema').zoom,1);
 assert.equal(encounterShot(beat,'overview').zoom,1);assert.equal(encounterShot(beat,'cinema',1,true).pitch,0);
 const maze={...beat,cue:'maze' as const};assert.ok(encounterShot(maze,'cinema').zoom<1);assert.ok(encounterShot(maze,'cinema').pitch>0);
});

import {turnCameraPose,releaseTurnCamera,NEUTRAL_TURN_CAMERA} from '../src/ui/camera-layout.ts';
test('grip, rolling and result use one stable world composition',()=>{
 for(const mode of CAMERA_MODES){
  const p=turnCameraPose('grip',mode);
  assert.deepEqual(p,turnCameraPose('roll',mode));assert.deepEqual(p,turnCameraPose('result',mode));
  assert.deepEqual(turnCameraPose('prep',mode),NEUTRAL_TURN_CAMERA);
  assert.deepEqual(turnCameraPose('journey',mode),NEUTRAL_TURN_CAMERA);
  assert.deepEqual(turnCameraPose('grip',mode,1,true),NEUTRAL_TURN_CAMERA);
 }
 assert.equal(turnCameraPose('grip','overview').zoom,1);
 assert.ok(turnCameraPose('grip','cinema').zoom<turnCameraPose('grip','focus').zoom);
});
test('release from dice composition converges to travel without overshoot',()=>{
 let p=turnCameraPose('grip','cinema');const first=p.zoom;
 for(let i=0;i<80;i++){const old=p;p=releaseTurnCamera(p,16);assert.ok(p.zoom>=old.zoom&&p.zoom<=1);assert.ok(p.pitch>=0&&p.pitch<=old.pitch);}
 assert.ok(p.zoom>first&&Math.abs(1-p.zoom)<.001);assert.ok(p.pitch<.001);
});

import {cameraEase,bookCameraProgress,canHandoff} from '../src/ui/camera-layout.ts';
test('book camera remains wide during reveal and returns continuously to selected framing',()=>{
 for(const kind of ['opening','chapter'] as const){assert.equal(bookCameraProgress(kind,0),0);assert.equal(bookCameraProgress(kind,.6),0);assert.equal(bookCameraProgress(kind,1),1);let last=0;for(let i=0;i<=100;i++){const p=bookCameraProgress(kind,i/100);assert.ok(p>=last&&p<=1+1e-12);last=p;}}
 assert.equal(cameraEase(-1),0);assert.equal(cameraEase(2),1);assert.equal(cameraEase(.5),.5);
});
test('arrival camera snapshot is accepted only for the same completed board and cell',()=>{
 const a={round:'1',mirror:'false',mode:'focus' as const,position:6};assert.ok(canHandoff(a,a,true));assert.equal(canHandoff(a,a,false),false);
 for(const b of [{...a,round:'2'},{...a,mirror:'true'},{...a,mode:'cinema' as const},{...a,position:7}])assert.equal(canHandoff(a,b,true),false);
 assert.equal(canHandoff({...a,position:-1},{...a,position:-1},true),false);
});

import {blendProjection,plaqueVisibility} from '../src/ui/camera-layout.ts';
test('book handoff reaches an exact endpoint even for floating-point start fractions',()=>{
 for(const kind of ['opening','chapter'] as const){assert.equal(bookCameraProgress(kind,1),1);assert.equal(bookCameraProgress(kind,1.01),1);assert.equal(bookCameraProgress(kind,NaN),0);}
});
test('projection blend keeps HUD aim between endpoints and never overshoots',()=>{
 const a={...zoomedProjection(cameraFrame(390,844,100,220,'overview'),1),zoom:1},b={...zoomedProjection(cameraFrame(390,844,170,100,'cinema'),2.1),zoom:2.1};
 const anchor=(p:typeof a)=>(p.top+p.bottom)/(p.top-p.bottom)*p.zoom;
 assert.deepEqual(blendProjection(a,b,0),a);assert.deepEqual(blendProjection(a,b,1),b);
 for(let i=0;i<=100;i++){const t=i/100,p=blendProjection(a,b,t);assert.ok(Math.abs(anchor(p)-(anchor(a)+(anchor(b)-anchor(a))*t))<1e-10);assert.ok(p.right>p.left&&p.top>p.bottom&&p.zoom>=1);}
});
test('number plaques preserve important cells and fade peripheral labels at high zoom',()=>{
 assert.deepEqual(plaqueVisibility(1000,'focus',2,true),{visible:true,opacity:1});
 assert.deepEqual(plaqueVisibility(1000,'overview',1,false),{visible:true,opacity:.92});
 assert.ok(plaqueVisibility(70,'focus',1,false).opacity>plaqueVisibility(70,'focus',1.7,false).opacity);
 assert.equal(plaqueVisibility(200,'cinema',1,false).visible,false);
});

import {pawnComposition} from '../src/ui/camera-layout.ts';
test('focus framing biases outer cells into the book without displacing the pawn far from the aim',()=>{
 for(const [x,y] of [[0,0],[520,420],[260,0],[260,210],[120,300]]){const p=pawnComposition(x,y,'focus');assert.ok(Math.hypot(p.x-x,p.y-y)<=46+1e-8);assert.ok(Math.hypot(p.x-260,p.y-210)<=Math.hypot(x-260,y-210)+1e-8);assert.deepEqual(pawnComposition(x,y,'cinema'),{x,y});assert.deepEqual(pawnComposition(x,y,'overview'),{x,y});assert.ok(Math.hypot(pawnComposition(x,y,'focus',2).x-x,pawnComposition(x,y,'focus',2).y-y)<=23+1e-8);}
});

import {routeLookahead,trackingEnvelope} from '../src/ui/camera-layout.ts';
test('route anticipation respects encounters, portals and sharp changes of direction',()=>{
 const from={x:0,y:0},steps=[{x:20,y:0,cue:'step' as const,jump:false},{x:40,y:0,cue:'step' as const,jump:false},{x:60,y:0,cue:'step' as const,jump:false},{x:80,y:0,cue:'well' as const,jump:false}];
 assert.deepEqual(routeLookahead(from,steps,0),{x:60,y:0});assert.deepEqual(routeLookahead(from,steps,1),{x:60,y:0});assert.equal(routeLookahead(from,steps,2),undefined);
 assert.equal(routeLookahead(from,[steps[0],{...steps[1],x:0}],0),undefined);
 assert.equal(routeLookahead(from,[steps[0],{...steps[1],jump:true}],0),undefined);
 assert.equal(routeLookahead(from,steps,3),undefined);
});
test('high zoom tracking keeps pawn in a bounded envelope even after fast frames',()=>{
 for(const mode of ['focus','cinema'] as const)for(const zoom of [1,2.4]){
  const p=trackingEnvelope({x:0,y:0},120,90,mode,zoom),max=(mode==='cinema'?35:52)/zoom;
  assert.ok(Math.hypot(p.x-120,p.y-90)<=max+1e-8);
  const a=directJourney({x:0,y:0,zoom:1},120,90,{x:140,y:90,lookahead:{x:180,y:90},special:false,settled:false},16,mode,zoom);
  assert.ok(Math.hypot(a.x-120,a.y-90)<=max+1e-8);assert.ok(a.zoom<1);
 }
});
test('anticipated route never alters an encounter hold or reduced-motion shot',()=>{
 const s={x:100,y:100,zoom:1},b={x:110,y:100,special:true,settled:true,cue:'well' as const};
 assert.deepEqual(directJourney(s,110,100,{...b,lookahead:{x:300,y:100}},16,'cinema'),directJourney(s,110,100,b,16,'cinema'));
 assert.deepEqual(directJourney(s,110,100,{...b,lookahead:{x:300,y:100}},16,'cinema',2,true),{x:110,y:100,zoom:1});
});
