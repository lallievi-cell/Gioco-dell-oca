import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {routePoints,routeSamples,BOARD_WIDTH,BOARD_HEIGHT} from './board-layout.ts';
const W=BOARD_WIDTH/40,H=BOARD_HEIGHT/40;
let renderer:T.WebGLRenderer|null=null,scene:T.Scene|null=null,camera:T.OrthographicCamera|null=null,pawn:T.Group|null=null,host:HTMLElement|null=null,source:SVGSVGElement|null=null,raf=0,revision=0;
let picks:T.Object3D[]=[],observer:ResizeObserver|null=null,focus=false,fx:T.Mesh|null=null;
const world=(x:number,y:number,height=0)=>new T.Vector3((x-BOARD_WIDTH/2)/40,height,(y-BOARD_HEIGHT/2)/40);
const mat=(color:number,metalness=0,roughness=.85)=>new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const v=new T.Mesh(g,m);v.position.set(x,y,z);v.castShadow=true;v.receiveShadow=true;return v;}
function box(g:T.Group,m:T.Material,w:number,h:number,d:number,x=0,y=0,z=0){const v=mesh(new T.BoxGeometry(w,h,d),m,x,y,z);g.add(v);return v;}
function cylinder(g:T.Group,m:T.Material,r:number,h:number,x=0,y=0,z=0,top=r){const v=mesh(new T.CylinderGeometry(top,r,h,18),m,x,y,z);g.add(v);return v;}
function sphere(g:T.Group,m:T.Material,r:number,x=0,y=0,z=0,sx=1,sy=1,sz=1){const v=mesh(new T.SphereGeometry(r,12,8),m,x,y,z);v.scale.set(sx,sy,sz);g.add(v);return v;}
function torus(g:T.Group,m:T.Material,r:number,t:number,x=0,y=0,z=0){const v=mesh(new T.TorusGeometry(r,t,8,28),m,x,y,z);v.rotation.x=-Math.PI/2;g.add(v);return v;}
function monument(kind:string,stone:T.Material,brass:T.Material,wood:T.Material,roof:T.Material,leaf:T.Material,dark:T.Material){
 const g=new T.Group();
 switch(kind){
 case 'goose':sphere(g,stone,.13,0,.25,0,1.3,.7,.8);sphere(g,stone,.058,.11,.39,0,.72,1.5,.75);sphere(g,stone,.06,.12,.48,0);box(g,brass,.075,.034,.045,.18,.47,0);break;
 case 'bridge':box(g,stone,.46,.12,.28,0,.28,0);for(const x of [-.16,.16])box(g,stone,.11,.23,.28,x,.14,0);for(const z of [-.12,.12])box(g,brass,.46,.07,.045,0,.37,z);break;
 case 'inn':{box(g,wood,.33,.32,.30,0,.30,0);const r=mesh(new T.ConeGeometry(.29,.26,4),roof,0,.59,0);r.rotation.y=Math.PI/4;g.add(r);box(g,dark,.09,.16,.012,0,.21,.157);box(g,brass,.09,.08,.012,.09,.39,.158);break;}
 case 'well':cylinder(g,stone,.20,.20,0,.24,0);cylinder(g,dark,.145,.012,0,.347,0);torus(g,brass,.175,.028,0,.36,0);for(const x of [-.17,.17])box(g,wood,.045,.35,.045,x,.42,0);box(g,wood,.41,.05,.06,0,.61,0);break;
 case 'maze':for(const [x,z,w,d] of [[-.16,0,.065,.37],[.02,-.16,.34,.065],[.16,.02,.065,.30],[-.015,.075,.06,.18],[.055,.16,.22,.06]])box(g,leaf,w,.19,d,x,.23,z);break;
 case 'prison':box(g,stone,.32,.42,.29,0,.35,0);for(const x of [-.14,.14])for(const z of [-.13,.13])box(g,stone,.095,.13,.09,x,.62,z);box(g,dark,.16,.20,.014,0,.27,.15);for(const x of [-.05,0,.05])box(g,brass,.02,.21,.018,x,.27,.163);break;
 case 'skeleton':cylinder(g,stone,.18,.12,0,.19,0);box(g,stone,.22,.31,.09,0,.37,0);sphere(g,stone,.11,0,.58,0);for(const x of [-.042,.042])sphere(g,dark,.027,x,.595,.095);break;
 case 'garden':cylinder(g,stone,.28,.13,0,.205,0);for(const x of [-.18,.18]){cylinder(g,stone,.06,.4,x,.46,0,.045);sphere(g,leaf,.1,x,.75,0);}const arch=mesh(new T.TorusGeometry(.18,.035,8,24,Math.PI),brass,0,.66,0);g.add(arch);sphere(g,brass,.065,0,.74,0);for(const x of [-.18,.18])sphere(g,leaf,.095,x,.23,.17);break;
 }
 return g;
}
function labelTexture(n:number,highlight:boolean){
 const c=document.createElement('canvas');c.width=128;c.height=76;const x=c.getContext('2d')!;
 x.fillStyle=highlight?'#f0d496':'#172a27';x.strokeStyle='#c9a968';x.lineWidth=5;x.beginPath();x.roundRect(5,5,118,66,21);x.fill();x.stroke();
 x.fillStyle=highlight?'#29231a':'#fff0cf';x.font='bold 54px Georgia, serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),64,40);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function terrainTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;x.fillStyle='#49604b';x.fillRect(0,0,256,256);let s=251;
 const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
 for(let i=0;i<12000;i++){x.fillStyle=['#7b80682b','#283f363b','#9e9a6f24'][i%3];x.fillRect(rnd()*256,rnd()*256,1+rnd()*4,1+rnd()*3);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,4);return tex;
}
function draw(){if(renderer&&scene&&camera)renderer.render(scene,camera);}
function disposeScene(){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 scene?.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Sprite){if(o instanceof T.Mesh)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);if('map' in m&&m.map instanceof T.Texture)textures.add(m.map);}}});
 textures.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());geometries.forEach(x=>x.dispose());scene=null;pawn=null;camera=null;fx=null;picks=[];
}
export function detach(){revision++;cancelAnimationFrame(raf);observer?.disconnect();observer=null;host?.classList.remove('three-ready');if(host?.dataset.renderer==='three-webgl')host.dataset.renderer='svg';renderer?.domElement.remove();disposeScene();host=null;source=null;}
function size(){
 if(!host||!renderer||!camera)return;
 const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),aspect=w/h;
 renderer.setSize(w,h,false);const halfH=Math.max(5.3,7.25/aspect),halfW=halfH*aspect;
 Object.assign(camera,{left:-halfW,right:halfW,top:halfH,bottom:-halfH});camera.updateProjectionMatrix();draw();
}
export function setFocus(enabled:boolean,x:number,y:number){
 focus=enabled;if(!camera)return;
 const p=world(x,y),cx=enabled?T.MathUtils.clamp(p.x,-3.2,3.2):0,cz=enabled?T.MathUtils.clamp(p.z,-2.5,2.5):0;
 camera.position.set(cx,15,cz+8);camera.lookAt(cx,0,cz);camera.zoom=enabled?1.65:1;camera.updateProjectionMatrix();draw();
}
export async function sync(wrap:HTMLElement,svg:SVGSVGElement){
 detach();const stamp=revision;
 try{
  if(!renderer){
   renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
   renderer.domElement.className='three-board-canvas';renderer.domElement.setAttribute('aria-label','Plancia tridimensionale');
   renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();detach();renderer?.dispose();renderer=null;});
   renderer.domElement.addEventListener('click',e=>{
    if(!host||!camera||!source||host.querySelector('.motion-stage')||document.querySelector('.modal'))return;
    const r=renderer!.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);
    const hit=ray.intersectObjects(picks,false)[0];if(hit)source.querySelector('[data-position="'+hit.object.userData.position+'"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}));
   });
  }
  if(stamp!==revision||!wrap.isConnected)return;
  host=wrap;source=svg;scene=new T.Scene();scene.background=new T.Color(0x152522);
  camera=new T.OrthographicCamera(-7.3,7.3,5.5,-5.5,.1,80);camera.position.set(0,15,8);camera.lookAt(0,0,0);
  scene.add(new T.HemisphereLight(0xffefd2,0x597c86,2.2));
  const key=new T.DirectionalLight(0xffdfad,3.2);key.position.set(-5,12,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.1,far:35});key.shadow.normalBias=.018;scene.add(key);
  const fill=new T.DirectionalLight(0xa6d7dc,.8);fill.position.set(6,5,-5);scene.add(fill);
  const root=new T.Group();scene.add(root);
  const wood=mat(0x65462f),brass=mat(0xbc9350,.65,.38),stone=mat(0xc4b28e),dark=mat(0x263e36),roof=mat(0x88473b),leaf=mat(0x648451);
  root.add(mesh(new RoundedBoxGeometry(W+.2,.42,H+.2,3,.18),wood,0,-.34,0));
  root.add(mesh(new RoundedBoxGeometry(W+.02,.11,H+.02,2,.045),brass,0,-.12,0));
  const terrain=mat(0xffffff);terrain.map=terrainTexture();root.add(mesh(new RoundedBoxGeometry(W-.22,.13,H-.22,2,.05),terrain,0,-.035,0));
  const mirror=svg.getAttribute('data-mirror')==='true',points=routePoints(mirror),smooth=routeSamples(points),current=Number(svg.getAttribute('data-current-position'));
  const pavers=new T.InstancedMesh(new T.BoxGeometry(.30,.105,.29),stone,smooth.length-1);const under=new T.InstancedMesh(new T.BoxGeometry(.37,.13,.37),dark,smooth.length-1);
  const dummy=new T.Object3D();for(let i=1;i<smooth.length;i++){const a=smooth[i-1],b=smooth[i],p=world((a.x+b.x)/2,(a.y+b.y)/2,.095);dummy.position.copy(p);dummy.rotation.set(0,-Math.atan2(b.y-a.y,b.x-a.x),0);dummy.updateMatrix();pavers.setMatrixAt(i-1,dummy.matrix);dummy.position.y=.045;dummy.updateMatrix();under.setMatrixAt(i-1,dummy.matrix);pavers.setColorAt(i-1,new T.Color(i%3===0?0xc2b08b:0xe6d6b7));}
  pavers.castShadow=pavers.receiveShadow=under.receiveShadow=true;root.add(under,pavers);
  const visited=routeSamples(points.slice(0,current+1));if(visited.length>1){const curve=new T.CatmullRomCurve3(visited.map(p=>world(p.x,p.y,.16)));root.add(mesh(new T.TubeGeometry(curve,Math.min(180,visited.length),.025,5,false),mat(0xf6d289,.4,.35)));}
  const signMats:Record<string,T.Material>={grain:mat(0xc3a05b),water:mat(0x447e85),fire:mat(0xa55c42),stone:mat(0x87908a)};
  const ringMat=mat(0xf3cb78,.55,.3),sealMat=mat(0x6daaa0,.4,.25),dangerMat=mat(0xe17759,.15,.4);
  for(const el of svg.querySelectorAll('.atlas-cell')){
   const n=Number(el.getAttribute('data-position')),glyph=el.getAttribute('data-glyph')??'stone',tile=el.querySelector('.tile')!,p=points[n],g=new T.Group(),special=el.classList.contains('landmark');
   g.position.copy(world(p.x,p.y));root.add(g);const isActive=tile.classList.contains('active'),possible=tile.classList.contains('possible'),danger=tile.classList.contains('threatened'),sealed=tile.classList.contains('sealed');
   const r=special?.29:.235,base=cylinder(g,brass,r,.13,0,.14,0);base.userData.position=n;picks.push(base);
   const top=cylinder(g,special?stone:(signMats[glyph]??stone),r*.88,.055,0,.23,0);top.userData.position=n;picks.push(top);
   if(special){const m=monument(glyph,stone,brass,wood,roof,leaf,dark);m.position.z=-.055;g.add(m);m.traverse(o=>{if(o instanceof T.Mesh){o.userData.position=n;picks.push(o);}});}
   else{const accent=torus(g,brass,.115,.014,0,.271,0);accent.userData.position=n;picks.push(accent);}
   if(isActive||possible||danger||sealed)torus(g,danger?dangerMat:sealed&&!possible&&!isActive?sealMat:ringMat,r+.045,.025,0,.24,0);
   if(sealed)sphere(g,sealMat,.057,r*.8,.30,r*.5);
   const label=new T.Sprite(new T.SpriteMaterial({map:labelTexture(n,isActive||possible),depthTest:false,depthWrite:false,transparent:true}));label.position.set(0,.29,special?.28:.12);label.scale.set(.49,.29,1);label.renderOrder=10;g.add(label);label.userData.position=n;picks.push(label);
  }
  const start=points[0],entry=new T.Group();entry.position.copy(world(start.x,start.y));cylinder(entry,brass,.19,.12,0,.15,0);root.add(entry);
  pawn=new T.Group();cylinder(pawn,dark,.23,.09,0,.23,0);torus(pawn,ringMat,.22,.027,0,.29,0);cylinder(pawn,brass,.115,.31,0,.45,0,.07);sphere(pawn,stone,.105,0,.65,0);const hat=mesh(new T.ConeGeometry(.15,.16,18),dark,0,.79,0);pawn.add(hat);root.add(pawn);
  const p=points[current]??points[0];pawn.position.copy(world(p.x,p.y));
  fx=mesh(new T.TorusGeometry(.32,.021,8,28),new T.MeshBasicMaterial({color:0xffe6a1,transparent:true,opacity:.85}));fx.rotation.x=-Math.PI/2;fx.visible=false;root.add(fx);
  wrap.prepend(renderer.domElement);wrap.classList.add('three-ready');wrap.dataset.renderer='three-webgl';wrap.dataset.meshCells=String(svg.querySelectorAll('.atlas-cell').length);
  observer=new ResizeObserver(size);observer.observe(wrap);size();setFocus(wrap.dataset.camera==='focus',p.x,p.y);
 }catch(e){console.warn('Three board fallback',e);detach();wrap.dataset.renderer='svg';}
}
export function active(svg:SVGSVGElement){return source===svg&&!!pawn&&host?.dataset.renderer==='three-webgl';}
export function move(x:number,y:number,alpha:number,hop:number,burst:boolean){
 if(!pawn)return;const p=world(x,y+11+hop,.11+hop*.075);pawn.position.copy(p);pawn.scale.setScalar(Math.max(.8,alpha));if(fx){fx.position.copy(p);fx.position.y=.28;fx.visible=burst;}if(focus)setFocus(true,x,y);else draw();
}
export function animate(duration:number,update:(p:number)=>void){
 cancelAnimationFrame(raf);const start=performance.now();let stopped=false;const tick=(now:number)=>{if(stopped)return;const p=Math.max(0,Math.min(1,(now-start)/duration));update(p);if(p<1&&!stopped)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return ()=>{stopped=true;cancelAnimationFrame(raf);};
}
