import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {NORMALS,simulateThrow,restingQuaternion,topIndex,playbackFraction} from './dice-physics.ts';
import type {Face,Material} from '../engine/bag.ts';
export type VisualDie={id:string;faces:readonly Face[];index:number;material:Material};
const palettes:Record<Material,{body:number;ink:string;metal:number;rough:number}>={
 wood:{body:0xa16a38,ink:'#ffedc8',metal:0,rough:.62},brass:{body:0xc9a34f,ink:'#322412',metal:.64,rough:.34},glass:{body:0x79c6d6,ink:'#102c39',metal:.12,rough:.18},lead:{body:0x777e87,ink:'#fff0cc',metal:.5,rough:.46},ivory:{body:0xf0dfbb,ink:'#493221',metal:0,rough:.38},jade:{body:0x287a61,ink:'#fff1bc',metal:.1,rough:.26}};
const mark=(f:Face)=>f==='goose'?'OCA':f==='wild'?'★':f==='2x'?'2×':String(f).replace('-','−');
function engraving(face:Face,material:Material){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d')!,p=palettes[material];c.strokeStyle=p.ink;c.globalAlpha=.5;c.lineWidth=2;
 c.strokeRect(12,12,232,232);c.strokeRect(18,18,220,220);c.globalAlpha=1;
 for(const [x,y] of [[26,26],[230,26],[26,230],[230,230]]){c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fillStyle=p.ink;c.fill();}
 c.fillStyle=p.ink;c.textAlign='center';c.textBaseline='middle';c.font='bold '+(face==='goose'?67:face==='2x'?105:128)+'px Georgia, serif';c.fillText(mark(face),128,132);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function makeDie(d:VisualDie){
 const p=palettes[d.material],group=new THREE.Group();
 const mesh=new THREE.Mesh(new RoundedBoxGeometry(1,1,1,3,.105),new THREE.MeshStandardMaterial({color:p.body,metalness:p.metal,roughness:p.rough}));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 for(let i=0;i<6;i++){
  const n=new THREE.Vector3(...NORMALS[i]);const plate=new THREE.Mesh(new THREE.PlaneGeometry(.79,.79),new THREE.MeshBasicMaterial({map:engraving(d.faces[i],d.material),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  plate.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);plate.position.copy(n.multiplyScalar(.501));group.add(plate);
 }return group;
}
export function mountDice(host:HTMLElement,dice:readonly VisualDie[],animate:boolean,onDone:()=>void,onImpact:()=>void){
 let renderer:THREE.WebGLRenderer|null=null,scene:THREE.Scene|null=null,raf=0,ended=false,disposed=false;
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);scene?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if('map' in m&&m.map instanceof THREE.Texture)m.map.dispose();m.dispose();}}});renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();}
 function finish(){if(ended||disposed)return;ended=true;cancelAnimationFrame(raf);onDone();}
 try{
  if(!dice.length||dice.length>3||dice.some(d=>d.faces.length!==6||d.index<0||d.index>5))throw Error('invalid dice visual');
  const indices=dice.map(d=>d.index);
  const sim=animate?(simulateThrow(indices,dice.reduce((s,d)=>s+d.id.split('').reduce((n,c)=>n+c.charCodeAt(0),0)*17+d.index*113,9137))??simulateThrow(indices,9137)):null;
  if(animate&&!sim)throw Error('dice did not settle');
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.setSize(Math.max(240,host.clientWidth),Math.max(150,host.clientHeight),false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
  renderer.domElement.className='dice-3d-canvas';renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(disposed)return;host.dataset.diceRenderer='fallback';dispose();onDone();},{once:true});
  host.append(renderer.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x171c19);
  const aspect=renderer.domElement.width/renderer.domElement.height,halfW=Math.max(4.3,3.1*aspect),halfH=halfW/aspect;
  const camera=new THREE.OrthographicCamera(-halfW,halfW,halfH,-halfH,.1,40);camera.position.set(0,11,7);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xffefd4,0x4c6f71,2.0));
  const key=new THREE.DirectionalLight(0xffe2b2,3.1);key.position.set(-4,8,4);key.castShadow=true;key.shadow.mapSize.set(512,512);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:22});key.shadow.normalBias=.025;scene.add(key);
  const fill=new THREE.DirectionalLight(0x8bcbd9,1.25);fill.position.set(4,4,-4);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.BoxGeometry(7.6,.18,4.8),new THREE.MeshStandardMaterial({color:0x25453e,roughness:.95}));floor.position.y=-.09;floor.receiveShadow=true;scene.add(floor);
  const rim=(x:number,z:number,w:number,h:number)=>{const m=new THREE.Mesh(new RoundedBoxGeometry(w,.24,h,2,.07),new THREE.MeshStandardMaterial({color:0x886438,metalness:.4,roughness:.4}));m.position.set(x,.12,z);m.castShadow=true;scene!.add(m);};
  rim(-3.88,0,.2,5);rim(3.88,0,.2,5);rim(0,-2.48,7.8,.2);rim(0,2.48,7.8,.2);
  const groups=dice.map(d=>makeDie(d));groups.forEach(g=>scene!.add(g));
  host.dataset.diceRenderer='three-webgl';
  function draw(){renderer!.render(scene!,camera);}
  // Final close-up: preserve perspective and fit every die, including separated dice.
  const destination=sim?sim.frames.at(-1)!.map(p=>p.position):dice.map((_,i)=>[(i-(dice.length-1)/2)*1.65,.5,0]);
  const minX=Math.min(...destination.map(p=>p[0])),maxX=Math.max(...destination.map(p=>p[0])),minZ=Math.min(...destination.map(p=>p[2])),maxZ=Math.max(...destination.map(p=>p[2]));
  const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
  const zoom=Math.max(1,Math.min(2.35,2*halfW/(maxX-minX+2.2),2*halfH/(maxZ-minZ+2.1)));
  function focus(amount:number){const t=amount*amount*(3-2*amount);camera.zoom=1+(zoom-1)*t;camera.position.set(cx*t,11,7+cz*t);camera.lookAt(cx*t,0,cz*t);camera.updateProjectionMatrix();}
  function final(){
   if(sim){const poses=sim.frames.at(-1)!;groups.forEach((g,i)=>{g.position.set(...poses[i].position);g.quaternion.set(...poses[i].quaternion).multiply(sim.offsets[i]);});}
   else groups.forEach((g,i)=>{g.position.set((i-(groups.length-1)/2)*1.65,.5,0);g.quaternion.copy(restingQuaternion(dice[i].index));});
   focus(1);host.dataset.topIndices=groups.map(g=>topIndex(g.quaternion)).join(',');
   host.dataset.diceSettled='true';draw();finish();
  }
  if(!animate){final();return {dispose,skip:final};}
  const start=performance.now(),duration=1900;let previousY=groups.map(()=>2),previousImpact=-100;
  groups.forEach((g,i)=>{const pose=sim!.frames[0][i];g.position.set(...pose.position);g.quaternion.set(...pose.quaternion).multiply(sim!.offsets[i]);});draw();
  const tick=(now:number)=>{
   if(disposed||ended)return;
   try{
    if(!host.isConnected){dispose();return;}
    const frac=playbackFraction(now,start,duration),n=frac*(sim!.frames.length-1),i=Math.floor(n),t=n-i,a=sim!.frames[i],b=sim!.frames[Math.min(i+1,sim!.frames.length-1)];
    groups.forEach((g,j)=>{
     g.position.set(...a[j].position).lerp(new THREE.Vector3(...b[j].position),t);
     g.quaternion.set(...a[j].quaternion).slerp(new THREE.Quaternion(...b[j].quaternion),t).multiply(sim!.offsets[j]);
     if(g.position.y<.73&&previousY[j]>.78&&now-previousImpact>110){previousImpact=now;onImpact();}
     previousY[j]=g.position.y;
    });
    focus(Math.max(0,Math.min(1,(frac-.70)/.30)));draw();if(frac>=1)final();else raf=requestAnimationFrame(tick);
   }catch(e){host.dataset.diceError=e instanceof Error?(e.stack??e.message):String(e);console.warn('Dice frame fallback',e);host.dataset.diceRenderer='fallback';dispose();onDone();}
  };raf=requestAnimationFrame(tick);return {dispose,skip:final};
 }catch(e){host.dataset.diceError=e instanceof Error?(e.stack??e.message):String(e);console.warn('Dice setup fallback',e);host.dataset.diceRenderer='fallback';dispose();onDone();return {dispose,skip:()=>{}};}
}
