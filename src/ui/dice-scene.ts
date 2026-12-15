import {FACE_ATLAS,faceTile} from './dice-atlas.ts';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {orderRelease} from './dice-release.ts';
import {DICE_FIELD,dieContactStyle} from './dice-field-layout.ts';
import {RollClock} from './roll-clock.ts';
import {atlasPlaybackDuration} from './dice-material-physics.ts';
import {DiceGripMotion} from './dice-grip.ts';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {NORMALS,restingQuaternion,topIndex,playbackFraction,heldPoses,playbackPose,impactBetween} from './dice-physics.ts';
import type {DiceImpact,Throw} from './dice-physics.ts';
import type {Face,Material} from '../engine/bag.ts';
import type {ThrowGesture,HoldInput,HeldPose} from './throw-gesture.ts';
export type VisualDie={id:string;faces:readonly Face[];index:number;material:Material};
export type DiceSceneHandle={dispose:()=>void;skip:()=>void;hold:(input:HoldInput|null)=>void;snapshot:()=>readonly HeldPose[];launch:(results:readonly VisualDie[],gesture:ThrowGesture|undefined,animate:boolean,done:()=>void,impact:(hit:DiceImpact)=>void)=>boolean};
const emptyHandle=(dispose:()=>void):DiceSceneHandle=>({dispose,skip:()=>{},hold:()=>{},snapshot:()=>[],launch:()=>false});
function createDiceWorker(){return new Worker(new URL('./dice-worker.js?v=0531',import.meta.url),{type:'module'});}
/** Physics work never runs on the UI thread, even after WebGL loss. */
function calculateThrow(indices:readonly number[],seed:number,gesture:ThrowGesture|undefined,signal:AbortSignal,materials?:readonly Material[],prepared?:Worker|null):Promise<Throw|null>{
 return new Promise(resolve=>{
  let worker:Worker|null=prepared??null,timer=0,finished=false;
  const done=(value:Throw|null)=>{if(finished)return;finished=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);worker?.terminate();resolve(value);};
  const cancel=()=>done(null);
  if(signal.aborted){done(null);return;}
  try{
   worker??=createDiceWorker();
   worker.onmessage=e=>{try{const data=e.data;if(!data){done(null);return;}done({...data,offsets:data.offsets.map((q:[number,number,number,number])=>new THREE.Quaternion(...q))});}catch{done(null);}};
   worker.onerror=()=>done(null);worker.onmessageerror=()=>done(null);
   signal.addEventListener('abort',cancel,{once:true});timer=window.setTimeout(cancel,4000);
   worker.postMessage({indices,seed,gesture,materials});
  }catch{done(null);}
 });
}
const sameDice=(a:readonly VisualDie[],b:readonly VisualDie[])=>a.length===b.length&&b.every(d=>a.some(x=>x.id===d.id&&x.material===d.material&&x.faces.join('|')===d.faces.join('|')));
const palettes:Record<Material,{body:number;ink:string;metal:number;rough:number}>={
 wood:{body:0xa16a38,ink:'#ffedc8',metal:0,rough:.62},brass:{body:0xc9a34f,ink:'#322412',metal:.64,rough:.34},glass:{body:0x79c6d6,ink:'#102c39',metal:.12,rough:.18},lead:{body:0x777e87,ink:'#fff0cc',metal:.5,rough:.46},ivory:{body:0xf0dfbb,ink:'#493221',metal:0,rough:.38},jade:{body:0x287a61,ink:'#fff1bc',metal:.1,rough:.26}};
const mark=(f:Face)=>f==='goose'?'OCA':f==='wild'?'★':f==='2x'?'2×':String(f).replace('-','−');
function trayTexture(wood:boolean){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;x.fillStyle=wood?'#ae936c':'#9daea1';x.fillRect(0,0,256,256);let seed=wood?673:237;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<6500;i++){x.fillStyle=i%2?'#211a1530':'#fff0c52d';x.fillRect(rand()*256,rand()*256,wood?1+rand()*2:1,wood?4+rand()*33:1+rand()*2);}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
/** Individually designed surface finishes; neutral maps preserve the body palette. */
function materialTexture(material:Material,detail=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=detail?512:256;const c=canvas.getContext('2d')!;if(detail)c.scale(2,2);
 let seed=material.split('').reduce((n,s)=>n*31+s.charCodeAt(0),143)>>>0;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 c.fillStyle='#eeeeee';c.fillRect(0,0,256,256);
 if(material==='wood'||material==='ivory'){
  for(let i=0;i<100;i++){const y=rnd()*256,amp=material==='wood'?7:2;c.strokeStyle=material==='wood'?'#42260f18':'#a48e7130';c.lineWidth=.5+rnd()*2;c.beginPath();c.moveTo(0,y);for(let x=0;x<=256;x+=8)c.lineTo(x,y+Math.sin(x*.027+i)*amp+Math.sin(x*.072+i)*amp*.3);c.stroke();}
 }else if(material==='jade'||material==='glass'){
  for(let i=0;i<28;i++){const x=rnd()*256,y=rnd()*256,r=18+rnd()*90;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,material==='jade'?'#28604b62':'#ffffff65');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,256,256);}
  if(material==='jade')for(let i=0;i<12;i++){const y=rnd()*256;c.strokeStyle='#b8e3b63b';c.lineWidth=.6+rnd()*1.6;c.beginPath();c.moveTo(0,y);for(let x=0;x<=256;x+=8)c.lineTo(x,y+Math.sin(x*.035+i)*16);c.stroke();}
 }else{
  for(let i=0;i<180;i++){c.fillStyle=material==='brass'?'#56411e0e':'#22283118';c.fillRect(0,rnd()*256,256,.3+rnd()*.8);}
  for(let i=0;i<420;i++){c.fillStyle='#ffffff32';c.fillRect(rnd()*256,rnd()*256,1+rnd()*3,1);}
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function faceArtwork(face:Face,material:Material,detail=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=detail?512:256;
 const c=canvas.getContext('2d')!,ink=palettes[material].ink;if(detail)c.scale(2,2);
 const border=(inset:number,r:number)=>{c.beginPath();c.roundRect(inset,inset,256-2*inset,256-2*inset,r);c.stroke();};
 if(detail){c.strokeStyle=ink;c.lineWidth=4;c.globalAlpha=.13;border(7,25);c.strokeStyle='#fff4d2';c.lineWidth=1.2;c.globalAlpha=.33;border(11,23);}c.strokeStyle=ink;c.lineWidth=2.2;c.globalAlpha=.72;border(9,24);c.lineWidth=1;c.globalAlpha=.35;border(17,17);
 c.globalAlpha=.85;c.fillStyle=ink;for(const [x,y] of [[27,27],[229,27],[27,229],[229,229]]){c.beginPath();c.moveTo(x,y-5);c.lineTo(x+4,y);c.lineTo(x,y+5);c.lineTo(x-4,y);c.closePath();c.fill();}
 c.globalAlpha=1;c.textAlign='center';c.textBaseline='middle';
 if(face==='goose'){
  // Heraldic goose: swept wing, curved neck and a readable label.
  c.beginPath();c.moveTo(48,123);c.bezierCurveTo(77,139,112,85,154,112);c.bezierCurveTo(159,86,142,58,163,42);c.bezierCurveTo(179,30,199,43,199,57);c.lineTo(220,65);c.lineTo(199,75);c.bezierCurveTo(182,68,181,96,185,120);c.bezierCurveTo(188,151,153,177,106,166);c.bezierCurveTo(78,159,60,145,48,123);c.closePath();c.fill();
  c.save();c.globalCompositeOperation='destination-out';c.beginPath();c.moveTo(80,137);c.quadraticCurveTo(123,143,158,124);c.quadraticCurveTo(132,157,80,137);c.fill();c.beginPath();c.arc(185,55,3.8,0,Math.PI*2);c.fill();c.restore();
  c.font='bold 34px Georgia, serif';c.fillText('OCA',128,200);
 }else{
  const value=mark(face);c.font='bold '+(value.length>2?87:value.length===2?112:145)+'px Georgia, serif';c.fillText(value,128,131);
 }
 return canvas;
}
function engraving(face:Face,material:Material,detail=false){
 const tex=new THREE.CanvasTexture(faceArtwork(face,material,detail));if(detail)tex.anisotropy=4;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function studioEnvironment(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d')!;
 const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#bfc9bd');g.addColorStop(.46,'#555a58');g.addColorStop(1,'#211e1a');x.fillStyle=g;x.fillRect(0,0,256,128);
 for(const [a,b,w,h,color] of [[18,14,54,30,'#fff4d9'],[140,24,26,52,'#d7e9ef'],[214,11,30,24,'#dfba80']] as const){x.fillStyle=color;x.fillRect(a,b,w,h);}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.mapping=THREE.EquirectangularReflectionMapping;return tex;
}
type DieResourcePool={textures:Map<string,THREE.Texture>;geometries:Map<string,THREE.BufferGeometry>};
function makeFaceAtlas(d:VisualDie){
 const canvas=document.createElement('canvas');canvas.width=FACE_ATLAS.width;canvas.height=FACE_ATLAS.height;const ctx=canvas.getContext('2d')!;
 for(let i=0;i<6;i++){const tile=faceTile(i);ctx.drawImage(faceArtwork(d.faces[i],d.material,true),tile.x,tile.y);}
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}
function makeFaceGeometry(){
 const planes=Array.from({length:6},(_,i)=>{const n=new THREE.Vector3(...NORMALS[i]),g=new THREE.PlaneGeometry(.79,.79),uv=g.attributes.uv,t=faceTile(i);
  for(let k=0;k<uv.count;k++)uv.setXY(k,t.u0+(t.u1-t.u0)*uv.getX(k),t.v0+(t.v1-t.v0)*uv.getY(k));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),n));g.translate(n.x*.501,n.y*.501,n.z*.501);return g;});
 const result=mergeGeometries(planes)!;planes.forEach(g=>g.dispose());return result;
}
function makeDie(d:VisualDie,detail=false,pool?:DieResourcePool){
 const texture=(key:string,build:()=>THREE.Texture)=>{const hit=pool?.textures.get(key);if(hit)return hit;const next=build();pool?.textures.set(key,next);return next;};
 const geometry=(key:string,build:()=>THREE.BufferGeometry)=>{const hit=pool?.geometries.get(key);if(hit)return hit;const next=build();pool?.geometries.set(key,next);return next;};
 const p=palettes[d.material],group=new THREE.Group(),map=texture('body:'+d.material,()=>materialTexture(d.material,detail));if(detail)map.anisotropy=4;
 const glossy=d.material==='glass'||d.material==='jade',metal=d.material==='brass'||d.material==='lead';
 const mesh=new THREE.Mesh(geometry(d.material==='lead'?'lead':'standard',()=>new RoundedBoxGeometry(1,1,1,detail?5:4,d.material==='lead'?.075:.11)),new THREE.MeshPhysicalMaterial({color:p.body,metalness:p.metal,roughness:p.rough,map,bumpMap:glossy?null:map,bumpScale:d.material==='wood'?.015:.006,clearcoat:glossy?.85:metal?.26:.18,clearcoatRoughness:glossy?.15:.31,envMapIntensity:metal?1.45:glossy?1.2:.68}));mesh.castShadow=!pool;mesh.receiveShadow=true;group.add(mesh);
 if(pool&&detail){
  const key='atlas:'+JSON.stringify([d.material,d.faces]);
  const plate=new THREE.Mesh(geometry('atlas-plates',makeFaceGeometry),new THREE.MeshBasicMaterial({map:texture(key,()=>makeFaceAtlas(d)),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));group.add(plate);return group;
 }
 for(let i=0;i<6;i++){
  const n=new THREE.Vector3(...NORMALS[i]);const plate=new THREE.Mesh(geometry('plate',()=>new THREE.PlaneGeometry(.79,.79)),new THREE.MeshBasicMaterial({map:texture('face:'+d.material+':'+String(d.faces[i]),()=>engraving(d.faces[i],d.material,detail)),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  plate.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);plate.position.copy(n.multiplyScalar(.501));group.add(plate);
 }return group;
}
function mountWebGL(host:HTMLElement,dice:readonly VisualDie[],animate:boolean,onDone:()=>void,onImpact:(hit:DiceImpact)=>void,gesture?:ThrowGesture,interactive=false):DiceSceneHandle{
 let renderer:THREE.WebGLRenderer|null=null,scene:THREE.Scene|null=null,environment:THREE.Texture|null=null,raf=0,ended=false,disposed=false;let pending:AbortController|null=null;
 function dispose(){if(disposed)return;disposed=true;pending?.abort();cancelAnimationFrame(raf);const textures=new Set<THREE.Texture>(),materials=new Set<THREE.Material>(),geometry=new Set<THREE.BufferGeometry>();scene?.traverse(o=>{if(o instanceof THREE.Mesh){geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)textures.add(value);}}});if(environment)textures.add(environment);textures.forEach(t=>t.dispose());geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();}
 function finish(){if(ended||disposed)return;ended=true;pending?.abort();cancelAnimationFrame(raf);delete host.dataset.physicsPending;onDone();}
 try{
  if(!dice.length||dice.length>3||dice.some(d=>d.faces.length!==6||d.index<0||d.index>5))throw Error('invalid dice visual');
  let sim:Throw|null=null;
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(1.25,window.devicePixelRatio||1));renderer.setSize(Math.max(240,host.clientWidth),Math.max(150,host.clientHeight),false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
  renderer.domElement.className='dice-3d-canvas';renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(disposed)return;host.dataset.diceRenderer='fallback';dispose();onDone();},{once:true});
  host.append(renderer.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x141b18);environment=studioEnvironment();scene.environment=environment;scene.environmentIntensity=.75;
  const aspect=renderer.domElement.width/renderer.domElement.height,halfW=Math.max(4.3,3.1*aspect),halfH=halfW/aspect;
  const camera=new THREE.OrthographicCamera(-halfW,halfW,halfH,-halfH,.1,40);camera.position.set(0,11,7);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xffefd4,0x4c6f71,1.35));
  const key=new THREE.DirectionalLight(0xffe2b2,3.1);key.position.set(-4,8,4);key.castShadow=true;key.shadow.mapSize.set(512,512);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:22});key.shadow.normalBias=.025;scene.add(key);
  const fill=new THREE.DirectionalLight(0x8bcbd9,1.45);fill.position.set(4,4,-4);scene.add(fill);const rimLight=new THREE.DirectionalLight(0xffbe76,1.15);rimLight.position.set(-1,4,-6);scene.add(rimLight);
  const felt=trayTexture(false),wood=materialTexture('wood');
  const base=new THREE.Mesh(new RoundedBoxGeometry(8.02,.34,5.22,3,.12),new THREE.MeshStandardMaterial({color:0x493021,map:wood,roughness:.48}));base.position.y=-.22;base.receiveShadow=true;scene.add(base);
  const floor=new THREE.Mesh(new THREE.BoxGeometry(7.6,.18,4.8),new THREE.MeshStandardMaterial({color:0x28594b,map:felt,bumpMap:felt,bumpScale:.025,roughness:.98}));floor.position.y=-.09;floor.receiveShadow=true;scene.add(floor);
  const rim=(x:number,z:number,w:number,h:number)=>{const m=new THREE.Mesh(new RoundedBoxGeometry(w,.24,h,2,.07),new THREE.MeshStandardMaterial({color:0x875735,map:wood,metalness:.06,roughness:.41}));m.position.set(x,.12,z);m.castShadow=true;scene!.add(m);};
  rim(-3.88,0,.2,5);rim(3.88,0,.2,5);rim(0,-2.48,7.8,.2);rim(0,2.48,7.8,.2);
  const trimMat=new THREE.MeshStandardMaterial({color:0xb89556,metalness:.7,roughness:.35});for(const [x,z,w,depth] of [[-3.74,0,.038,4.65],[3.74,0,.038,4.65],[0,-2.34,7.46,.038],[0,2.34,7.46,.038]]){const trim=new THREE.Mesh(new THREE.BoxGeometry(w,.025,depth),trimMat);trim.position.set(x,.025,z);scene.add(trim);}
  // Four engraved brass corner fasteners sit outside the simulated play area.
  const fastener=new THREE.CylinderGeometry(.075,.075,.025,12);for(const x of [-3.88,3.88])for(const z of [-2.48,2.48]){const stud=new THREE.Mesh(fastener,trimMat);stud.position.set(x,.245,z);scene.add(stud);}
  host.dataset.diceArt='atelier-v2';
  const groups=dice.map(d=>makeDie(d));groups.forEach(g=>scene!.add(g));
  let held:readonly HeldPose[]=heldPoses(dice.map(d=>d.id),null);const snapshot=()=>held;let holdQueued=false;
  let release=dice.map(d=>gesture?.held?.find(p=>p.id===d.id));
  host.dataset.diceRenderer='three-webgl';
  function draw(){renderer!.render(scene!,camera);}
  function hold(input:HoldInput|null){if(!interactive||disposed)return;held=heldPoses(dice.map(d=>d.id),input);groups.forEach((g,i)=>{g.position.set(...held[i].position);g.quaternion.set(...held[i].quaternion);});host.dataset.grabbed=String(!!input);host.dataset.heldPose=JSON.stringify(held.map(p=>p.position));if(!holdQueued){holdQueued=true;raf=requestAnimationFrame(()=>{holdQueued=false;if(!disposed)draw();});}}
  // Final close-up: preserve perspective and fit every die, including separated dice.
  let cx=0,cz=0,zoom=1;
  function updateFocus(){const destination=sim?sim.frames.at(-1)!.map(p=>p.position):dice.map((_,i)=>[(i-(dice.length-1)/2)*1.65,.5,0]);
  const minX=Math.min(...destination.map(p=>p[0])),maxX=Math.max(...destination.map(p=>p[0])),minZ=Math.min(...destination.map(p=>p[2])),maxZ=Math.max(...destination.map(p=>p[2]));
  cx=(minX+maxX)/2;cz=(minZ+maxZ)/2;
  zoom=Math.max(1,Math.min(2.35,2*halfW/(maxX-minX+2.2),2*halfH/(maxZ-minZ+2.1)));}
  function focus(amount:number){const t=amount*amount*(3-2*amount);camera.zoom=1+(zoom-1)*t;camera.position.set(cx*t,11,7+cz*t);camera.lookAt(cx*t,0,cz*t);camera.updateProjectionMatrix();}
  function final(){
   if(ended||disposed)return;
   if(sim){const poses=sim.frames.at(-1)!;groups.forEach((g,i)=>{g.position.set(...poses[i].position);g.quaternion.set(...poses[i].quaternion).multiply(sim.offsets[i]);});}
   else groups.forEach((g,i)=>{g.position.set((i-(groups.length-1)/2)*1.65,.5,0);g.quaternion.copy(restingQuaternion(dice[i].index));});
   focus(1);host.dataset.topIndices=groups.map(g=>topIndex(g.quaternion)).join(',');
   host.dataset.diceSettled='true';draw();finish();
  }
  function launch(results:readonly VisualDie[],g:ThrowGesture|undefined,play:boolean,done:()=>void,impact:(hit:DiceImpact)=>void){
   if(disposed||!sameDice(dice,results))return false;pending?.abort();cancelAnimationFrame(raf);holdQueued=false;const ordered=results.map(d=>groups[dice.findIndex(x=>x.id===d.id)]);groups.splice(0,groups.length,...ordered);interactive=false;ended=false;dice=results;gesture=g;onDone=done;onImpact=impact;host.dataset.grabbed='false';delete host.dataset.diceSettled;delete host.dataset.topIndices;
   const indices=dice.map(d=>d.index);sim=null;release=dice.map(d=>gesture?.held?.find(p=>p.id===d.id));focus(0);
   if(gesture?.held)host.dataset.launchFrom=JSON.stringify(gesture.held.map(p=>p.position));
   if(!play){updateFocus();final();return true;}
   const task=new AbortController();pending=task;host.dataset.physicsPending='true';
   const seed=dice.reduce((s,d)=>s+d.id.split('').reduce((n,c)=>n+c.charCodeAt(0),0)*17+d.index*113,9137);
   void calculateThrow(indices,seed,gesture,task.signal).then(result=>{
    if(disposed||ended||task.signal.aborted||pending!==task)return;
    pending=null;delete host.dataset.physicsPending;sim=result;updateFocus();
    if(!sim){host.dataset.physicsRecovery='static';final();return;}
    try{startPlayback();}catch(e){host.dataset.diceError=String(e);host.dataset.diceRenderer='fallback';dispose();onDone();}
   });return true;
  }
  function startPlayback(){
  const start=performance.now(),duration=1900;let previousFraction=0,previousImpact=-100;
  groups.forEach((g,i)=>{const pose=playbackPose(sim!,i,0,release[i]);g.position.copy(pose.position);g.quaternion.copy(pose.quaternion);});if(gesture?.held)host.dataset.launchFrom=JSON.stringify(groups.map(g=>g.position.toArray()));draw();
  const tick=(now:number)=>{
   if(disposed||ended)return;
   try{
    if(!host.isConnected){dispose();return;}
    const frac=playbackFraction(now,start,duration);
    groups.forEach((g,j)=>{
     const pose=playbackPose(sim!,j,frac,release[j]);g.position.copy(pose.position);g.quaternion.copy(pose.quaternion);
    });
    const hit=impactBetween(sim!,previousFraction,frac);previousFraction=frac;if(hit&&now-previousImpact>65){previousImpact=now;onImpact(hit);}
    focus(Math.max(0,Math.min(1,(frac-.70)/.30)));draw();if(frac>=1)final();else raf=requestAnimationFrame(tick);
   }catch(e){host.dataset.diceError=e instanceof Error?(e.stack??e.message):String(e);console.warn('Dice frame fallback',e);host.dataset.diceRenderer='fallback';dispose();onDone();}
  };raf=requestAnimationFrame(tick);}
  if(interactive){hold(null);draw();onDone();}else launch(dice,gesture,animate,onDone,onImpact);
  return {dispose,skip:()=>{if(!interactive)final();},hold,snapshot,launch};
 }catch(e){host.dataset.diceError=e instanceof Error?(e.stack??e.message):String(e);console.warn('Dice setup fallback',e);host.dataset.diceRenderer='fallback';dispose();onDone();return emptyHandle(dispose);}
}

/** Software projection of the SAME rigid-body trajectories; no WebGL required. */
export function mountDiceCanvas(host:HTMLElement,dice:readonly VisualDie[],animate:boolean,onDone:()=>void,onImpact:(hit:DiceImpact)=>void,gesture?:ThrowGesture,interactive=false):DiceSceneHandle{
 let raf=0,ended=false,disposed=false;let pending:AbortController|null=null;
 const canvas=document.createElement('canvas');canvas.className='dice-3d-canvas';canvas.setAttribute('aria-hidden','true');
 const w=Math.max(220,host.clientWidth),h=Math.max(150,host.clientHeight),dpr=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const ctx=canvas.getContext('2d');
 function dispose(){disposed=true;pending?.abort();cancelAnimationFrame(raf);canvas.remove();}
 if(!ctx){host.dataset.diceRenderer='fallback';onDone();return emptyHandle(dispose);}
 const c=ctx;host.append(canvas);host.dataset.diceRenderer='canvas-3d';host.dataset.diceArt='atelier-v2';delete host.dataset.diceError;
 let sim:Throw|null=null;
 const pos=dice.map((_,i)=>new THREE.Vector3((i-(dice.length-1)/2)*1.6,.5,0));
 const rot=dice.map(d=>restingQuaternion(d.index));let held=heldPoses(dice.map(d=>d.id),null);const snapshot=()=>held;let holdQueued=false;let release=dice.map(d=>gesture?.held?.find(p=>p.id===d.id));
 const view=new THREE.Vector3(0,.84,.54).normalize(),light=new THREE.Vector3(-.5,1,.6).normalize();
 const base=dice.map(d=>new THREE.Color(palettes[d.material].body));const faceCache=new Map<string,HTMLCanvasElement>();const art=(face:Face,material:Material)=>{const key=material+':'+face;let image=faceCache.get(key);if(!image){image=faceArtwork(face,material);faceCache.set(key,image);}return image;};
 let centerX=0,centerZ=0,zoom=1;const unit=Math.min(w/8.4,h/5.5);
 function updateFocus(){const end=sim?sim.frames.at(-1)!.map(p=>p.position):pos.map(p=>[p.x,p.y,p.z]);
 centerX=(Math.min(...end.map(p=>p[0]))+Math.max(...end.map(p=>p[0])))/2;
 centerZ=(Math.min(...end.map(p=>p[2]))+Math.max(...end.map(p=>p[2])))/2;
 const spanX=Math.max(...end.map(p=>p[0]))-Math.min(...end.map(p=>p[0]));
 const spanZ=Math.max(...end.map(p=>p[2]))-Math.min(...end.map(p=>p[2]));
 zoom=Math.max(1,Math.min(2.2,w/(unit*(spanX+2.2)),h/(unit*(spanZ+2.2))));}
 function draw(focus:number){
  const k=unit*(1+(zoom-1)*focus),cx=centerX*focus,cz=centerZ*focus;
  const project=(v:THREE.Vector3)=>[w/2+(v.x-cx)*k,h*.53+((v.z-cz)*.84-v.y*.54)*k] as const;
  const poly=(points:readonly (readonly number[])[],fill:string,stroke?:string)=>{c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}};
  c.setTransform(dpr,0,0,dpr,0,0);const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#42665a');bg.addColorStop(1,'#152c26');c.fillStyle=bg;c.fillRect(0,0,w,h);
  const corners=[[-3.8,0,-2.4],[3.8,0,-2.4],[3.8,0,2.4],[-3.8,0,2.4]].map(v=>project(new THREE.Vector3(...v)));
  poly(corners,'#25453e','#bd9254');c.save();c.lineWidth=3;c.strokeStyle='#98713b';c.stroke();c.restore();
  pos.forEach(p=>{const [x,y]=project(new THREE.Vector3(p.x,0,p.z));c.beginPath();c.ellipse(x,y,k*.61,k*.30,0,0,Math.PI*2);c.fillStyle='#07130c66';c.fill();});
  const faces:{depth:number;corners:readonly (readonly number[])[];center:readonly number[];right:readonly number[];up:readonly number[];ink:string;fill:string;art:HTMLCanvasElement}[]=[];
  dice.forEach((d,i)=>{for(let j=0;j<6;j++){
   const n=new THREE.Vector3(...NORMALS[j]),orientation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),n);
   const right=new THREE.Vector3(1,0,0).applyQuaternion(orientation).applyQuaternion(rot[i]),up=new THREE.Vector3(0,1,0).applyQuaternion(orientation).applyQuaternion(rot[i]);n.applyQuaternion(rot[i]);
   if(n.dot(view)<=.001)continue;
   const center=pos[i].clone().addScaledVector(n,.5),p=project(center),r=project(center.clone().add(right)),v=project(center.clone().add(up));
   const quad=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>project(center.clone().addScaledVector(right,x).addScaledVector(up,y)));
   const shade=.48+.52*Math.max(0,n.dot(light)),color=base[i].clone().multiplyScalar(shade);
   faces.push({depth:center.dot(view),corners:quad,center:p,right:[r[0]-p[0],r[1]-p[1]],up:[v[0]-p[0],v[1]-p[1]],ink:palettes[d.material].ink,fill:'#'+color.getHexString(),art:art(d.faces[j],d.material)});
  }});
  faces.sort((a,b)=>a.depth-b.depth).forEach(f=>{poly(f.corners,f.fill,'#2b241c');c.save();c.transform(f.right[0],f.right[1],-f.up[0],-f.up[1],f.center[0],f.center[1]);c.drawImage(f.art,-.395,-.395,.79,.79);c.restore();});
 }
 function hold(input:HoldInput|null){if(!interactive||disposed)return;held=heldPoses(dice.map(d=>d.id),input);pos.forEach((p,i)=>{p.set(...held[i].position);rot[i].set(...held[i].quaternion);});host.dataset.grabbed=String(!!input);host.dataset.heldPose=JSON.stringify(held.map(p=>p.position));if(!holdQueued){holdQueued=true;raf=requestAnimationFrame(()=>{holdQueued=false;if(!disposed&&interactive)draw(0);});}}
 function setFrame(frac:number){if(!sim)return;pos.forEach((p,j)=>{const pose=playbackPose(sim,j,frac,release[j]);p.copy(pose.position);rot[j].copy(pose.quaternion);});}
 function finish(){if(ended||disposed)return;ended=true;pending?.abort();delete host.dataset.physicsPending;cancelAnimationFrame(raf);if(sim)setFrame(1);else{pos.forEach((v,i)=>{v.set((i-(dice.length-1)/2)*1.6,.5,0);rot[i].copy(restingQuaternion(dice[i].index));});updateFocus();}draw(1);host.dataset.topIndices=rot.map(q=>topIndex(q)).join(',');host.dataset.diceSettled='true';onDone();}
 function launch(results:readonly VisualDie[],g:ThrowGesture|undefined,play:boolean,done:()=>void,impact:(hit:DiceImpact)=>void){
  if(disposed||!sameDice(dice,results))return false;pending?.abort();cancelAnimationFrame(raf);holdQueued=false;const order=results.map(d=>dice.findIndex(x=>x.id===d.id));const pp=order.map(i=>pos[i]),rr=order.map(i=>rot[i]),bb=order.map(i=>base[i]);pos.splice(0,pos.length,...pp);rot.splice(0,rot.length,...rr);base.splice(0,base.length,...bb);interactive=false;ended=false;dice=results;gesture=g;onDone=done;onImpact=impact;host.dataset.grabbed='false';delete host.dataset.diceSettled;delete host.dataset.topIndices;
  sim=null;release=dice.map(d=>gesture?.held?.find(p=>p.id===d.id));if(gesture?.held)host.dataset.launchFrom=JSON.stringify(gesture.held.map(p=>p.position));
  if(!play){finish();return true;}
  const task=new AbortController();pending=task;host.dataset.physicsPending='true';
  void calculateThrow(dice.map(d=>d.index),9137,gesture,task.signal).then(result=>{
   if(disposed||ended||task.signal.aborted||pending!==task)return;pending=null;delete host.dataset.physicsPending;sim=result;
   if(!sim){host.dataset.physicsRecovery='static';finish();return;}updateFocus();startPlayback();
  });return true;
 }
 function startPlayback(){
 const start=performance.now();let lastHit=-100,previousFraction=0;
 const tick=(now:number)=>{if(ended||disposed)return;if(!host.isConnected){dispose();return;}const f=playbackFraction(now,start,1900);setFrame(f);const hit=impactBetween(sim!,previousFraction,f);previousFraction=f;if(hit&&now-lastHit>65){lastHit=now;onImpact(hit);}draw(Math.max(0,Math.min(1,(f-.7)/.3)));if(f>=1)finish();else raf=requestAnimationFrame(tick);};
 setFrame(0);if(gesture?.held)host.dataset.launchFrom=JSON.stringify(pos.map(p=>p.toArray()));draw(0);raf=requestAnimationFrame(tick);}
 if(interactive){hold(null);draw(0);onDone();}else launch(dice,gesture,animate,onDone,onImpact);
 return {dispose,skip:()=>{if(!interactive)finish();},hold,snapshot,launch};
}
export function mountDice(host:HTMLElement,dice:readonly VisualDie[],animate:boolean,onDone:()=>void,onImpact:(hit:DiceImpact)=>void,gesture?:ThrowGesture,interactive=false):DiceSceneHandle{
 if(new URLSearchParams(location.search).get('dice')==='canvas')return mountDiceCanvas(host,dice,animate,onDone,onImpact,gesture,interactive);
 let inner:DiceSceneHandle|null=null,disposed=false,currentHold:HoldInput|null=null;
 const done=()=>{if(disposed)return;if(host.dataset.diceRenderer!=='fallback'){onDone();return;}const wasSettled=host.dataset.diceSettled==='true';queueMicrotask(()=>{if(disposed||!host.isConnected)return;inner?.dispose();inner=mountDiceCanvas(host,dice,animate&&!wasSettled,onDone,onImpact,gesture,interactive);if(interactive)inner.hold(currentHold);});};
 inner=mountWebGL(host,dice,animate,done,onImpact,gesture,interactive);
 return {dispose(){disposed=true;inner?.dispose();},skip(){inner?.skip();},hold(input){currentHold=input;inner?.hold(input);},snapshot(){return inner?.snapshot()??[];},launch(results,g,play,complete,collision){if(disposed||!inner||!sameDice(dice,results))return false;dice=results;gesture=g;animate=play;interactive=false;onDone=complete;onImpact=collision;return inner.launch(results,g,play,done,collision);}};
}

/** Dice in the atlas's existing scene; no canvas, renderer or independent lighting rig. */
export type AtlasDiceField={root:THREE.Group;valid:()=>boolean;draw:()=>void;dispose:()=>void;track:(points:readonly {x:number;y:number;z:number}[],progress:number,settled?:boolean)=>void;impact:(hit:DiceImpact)=>void};
export function mountAtlasDice(host:HTMLElement,field:AtlasDiceField,dice:readonly VisualDie[],animate:boolean,onDone:()=>void,onImpact:(hit:DiceImpact)=>void,gesture?:ThrowGesture,interactive=false):DiceSceneHandle{
 let disposed=false,ended=false,raf=0,pending:AbortController|null=null,sim:Throw|null=null;
 const pool:DieResourcePool={textures:new Map(),geometries:new Map()};let warmWorker:Worker|null=null;
 const groups=dice.map(d=>makeDie(d,true,pool));groups.forEach(g=>field.root.add(g));const grip=new DiceGripMotion(dice);
 // One shared radial texture and geometry. No per-frame shadow-map rerender or
 // stale cast shadow on fast dice; the parchment still receives static world shadows.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
 const sc=shadowCanvas.getContext('2d')!,gradient=sc.createRadialGradient(64,64,5,64,64,64);gradient.addColorStop(0,'#2b211b');gradient.addColorStop(.45,'#2b211bc0');gradient.addColorStop(1,'#2b211b00');sc.fillStyle=gradient;sc.fillRect(0,0,128,128);
 const shadowMap=new THREE.CanvasTexture(shadowCanvas);shadowMap.colorSpace=THREE.SRGBColorSpace;
 const shadowGeo=new THREE.PlaneGeometry(1,1),shadows=new Map<THREE.Group,THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>>();
 for(const group of groups){const shadow=new THREE.Mesh(shadowGeo,new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));shadow.rotation.x=-Math.PI/2;shadow.renderOrder=1;field.root.add(shadow);shadows.set(group,shadow);}
 host.dataset.diceShadow='continuous-contact-v1';
 host.dataset.diceFaceBatch='six-plates-one-mesh-v1';host.dataset.diceFaceAtlas=FACE_ATLAS.width+'x'+FACE_ATLAS.height;host.dataset.diceUniqueTextures=String(pool.textures.size);host.dataset.diceUniqueGeometries=String(pool.geometries.size);let gripFrame=0,gripLast=-1;let release=dice.map(d=>gesture?.held?.find(p=>p.id===d.id));
 host.dataset.diceRenderer='three-webgl';host.dataset.diceArt='atelier-v2';host.dataset.diceSpace='atlas-world-v1';host.dataset.diceFinish='engraved-material-v3';host.dataset.diceFacePixels='512';host.dataset.gripPhysics='material-inertia-v1';
 const draw=()=>{if(!field.valid())return;for(const group of groups){const shadow=shadows.get(group)!,p=group.position,s=dieContactStyle(p.y,group.quaternion);shadow.position.set(p.x+s.offset,.003,p.z-s.offset*.48);shadow.scale.set(s.size,s.size*.88,1);shadow.material.opacity=s.opacity;shadow.visible=Math.abs(p.x)<DICE_FIELD.halfX+.1&&Math.abs(p.z)<DICE_FIELD.halfZ+.1;}field.draw();};
 function stopGrip(){cancelAnimationFrame(gripFrame);gripFrame=0;gripLast=-1;}
 function releaseWarm(){warmWorker?.terminate();warmWorker=null;}
 function dispose(){if(disposed)return;disposed=true;releaseWarm();pending?.abort();cancelAnimationFrame(raf);stopGrip();field.dispose();}
 function applyGrip(){const poses=grip.snapshot();groups.forEach((g,i)=>{g.position.set(...poses[i].position);g.quaternion.set(...poses[i].quaternion);});host.dataset.heldPose=JSON.stringify(poses.map(p=>p.position));}
 function tickGrip(now:number){gripFrame=0;if(disposed||!interactive||!field.valid())return;const moving=grip.step(gripLast<0?1/60:Math.min(.05,Math.max(0,(now-gripLast)/1000)));gripLast=now;applyGrip();draw();host.dataset.gripMotion=moving?'moving':'settled';if(moving)gripFrame=requestAnimationFrame(tickGrip);else gripLast=-1;}
 function hold(input:HoldInput|null){if(disposed||!interactive)return;grip.set(input);host.dataset.grabbed=String(!!input);if(!gripFrame)gripFrame=requestAnimationFrame(tickGrip);}
 function frame(f:number){if(!sim)return;groups.forEach((g,i)=>{const pose=playbackPose(sim!,i,f,release[i]);g.position.copy(pose.position);g.quaternion.copy(pose.quaternion);});field.track(groups.map(g=>g.position),f);}
 function final(){if(disposed||ended)return;ended=true;releaseWarm();pending?.abort();cancelAnimationFrame(raf);delete host.dataset.physicsPending;if(sim){const poses=sim.frames.at(-1)!;groups.forEach((g,i)=>{g.position.set(...poses[i].position);g.quaternion.set(...poses[i].quaternion).multiply(sim!.offsets[i]);});}else groups.forEach((g,i)=>{g.position.set((i-(groups.length-1)/2)*1.65,.5,0);g.quaternion.copy(restingQuaternion(dice[i].index));});field.track(groups.map(g=>g.position),1,true);host.dataset.topIndices=groups.map(g=>topIndex(g.quaternion)).join(',');host.dataset.diceSettled='true';draw();onDone();}
 function launch(results:readonly VisualDie[],g:ThrowGesture|undefined,play:boolean,done:()=>void,impact:(hit:DiceImpact)=>void){
  if(disposed||!field.valid()||!sameDice(dice,results))return false;pending?.abort();cancelAnimationFrame(raf);stopGrip();const ordered=results.map(d=>groups[dice.findIndex(x=>x.id===d.id)]);groups.splice(0,groups.length,...ordered);g=orderRelease(results.map(d=>d.id),g,interactive?grip.snapshot():undefined);dice=results;interactive=false;ended=false;sim=null;onDone=done;onImpact=impact;gesture=g;release=dice.map(d=>gesture?.held?.find(p=>p.id===d.id));host.dataset.grabbed='false';delete host.dataset.diceSettled;delete host.dataset.topIndices;if(g?.held)host.dataset.launchFrom=JSON.stringify(g.held.map(p=>p.position));
  if(!play){final();return true;}const task=new AbortController();pending=task;host.dataset.physicsPending='true';const seed=dice.reduce((s,d)=>s+d.id.split('').reduce((n,c)=>n+c.charCodeAt(0),0)*17+d.index*113,9137);
  const prepared=warmWorker;warmWorker=null;const waiting=performance.now();host.dataset.physicsWarm=String(!!prepared);
  void calculateThrow(dice.map(d=>d.index),seed,g,task.signal,dice.map(d=>d.material),prepared).then(result=>{if(disposed||ended||task.signal.aborted||pending!==task)return;pending=null;host.dataset.physicsWaitMs=String(Math.round(performance.now()-waiting));delete host.dataset.physicsPending;sim=result;if(!sim){host.dataset.physicsRecovery='static';final();return;}host.dataset.physicsProfile=sim.physicsProfile??'uniform-v1';if(sim.recovery)host.dataset.physicsRecovery=sim.recovery;const duration=atlasPlaybackDuration(sim.frames.length);host.dataset.physicsFrames=String(sim.frames.length);host.dataset.physicsDuration=String(Math.round(duration));const clock=new RollClock();let prior=0,lastHit=-100;frame(0);draw();
   const tick=(now:number)=>{if(disposed||ended)return;if(!field.valid()){host.dataset.diceRenderer='fallback';final();return;}if(document.hidden){clock.advance(now,true);raf=requestAnimationFrame(tick);return;}const f=Math.min(1,clock.advance(now)/duration);frame(f);const hit=impactBetween(sim!,prior,f);prior=f;if(hit&&now-lastHit>65){lastHit=now;field.impact(hit);onImpact(hit);}draw();if(f>=1){host.dataset.rollTiming=JSON.stringify(clock.report());final();}else raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);
  });return true;
 }
 if(interactive){applyGrip();host.dataset.grabbed='false';host.dataset.gripMotion='settled';draw();onDone();try{warmWorker=createDiceWorker();warmWorker.onerror=()=>releaseWarm();}catch{warmWorker=null;}}else launch(dice,gesture,animate,onDone,onImpact);
 return {dispose,skip:()=>{if(!interactive)final();},hold,snapshot:()=>grip.snapshot(),launch};
}
