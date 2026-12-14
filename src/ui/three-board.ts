import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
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
// Merge static miniature parts by material to keep the mobile draw count bounded.
function compact(g:T.Group){
 g.updateMatrixWorld(true);const batches=new Map<T.Material,T.BufferGeometry[]>();
 g.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)){const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);const non=geo.index?geo.toNonIndexed():geo;if(non!==geo)geo.dispose();const batch=batches.get(o.material)??[];batch.push(non);batches.set(o.material,batch);o.geometry.dispose();}});
 g.clear();for(const [m,parts] of batches){const merged=mergeGeometries(parts,false);parts.forEach(p=>p.dispose());if(merged)g.add(mesh(merged,m));}return g;
}
function tube(g:T.Group,m:T.Material,points:number[][],r:number){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));g.add(mesh(new T.TubeGeometry(curve,18,r,8,false),m));}
function arch(g:T.Group,m:T.Material,r:number,thickness:number,y:number,z=0){g.add(mesh(new T.TorusGeometry(r,thickness,8,24,Math.PI),m,0,y,z));}
function roofGable(g:T.Group,m:T.Material,w:number,d:number,y:number){
 for(const sign of [-1,1]){const r=box(g,m,w*.64,.045,d,sign*w*.25,y,0);r.rotation.z=-sign*.47;}
}
function monument(kind:string,stone:T.Material,brass:T.Material,wood:T.Material,roof:T.Material,leaf:T.Material,dark:T.Material){
 const g=new T.Group();
 switch(kind){
 case 'goose':{
  sphere(g,stone,.135,-.045,.30,0,1.35,.76,.82);
  tube(g,stone,[[.045,.31,0],[.12,.39,0],[.10,.51,0],[.14,.57,0]],.045);
  sphere(g,stone,.063,.17,.57,0,1.1,.85,.85);sphere(g,brass,.045,.238,.55,0,1.4,.42,.67);
  for(const z of [-.08,.08]){const wing=sphere(g,stone,.11,-.065,.33,z,1.32,.45,.43);wing.rotation.z=.24;sphere(g,dark,.009,.18,.584,z*.61);}
  for(const x of [-.07,.04]){cylinder(g,brass,.016,.095,x,.22,0);box(g,brass,.065,.018,.055,x+.025,.18,0);}
  break;
 }
 case 'bridge':{
  for(const z of [-.105,.105]){arch(g,stone,.17,.046,.265,z);for(const x of [-.195,.195])box(g,stone,.085,.23,.06,x,.22,z);}
  for(let i=0;i<7;i++){const x=(i-3)*.064;box(g,stone,.069,.055,.27,x,.34+.06*Math.cos(x*7),0);}
  for(const z of [-.13,.13]){for(const x of [-.20,-.10,.10,.20])box(g,stone,.035,.10,.04,x,.42,z);tube(g,brass,[[-.22,.44,z],[0,.49,z],[.22,.44,z]],.015);}
  break;
 }
 case 'inn':{
  box(g,stone,.34,.33,.31,0,.32,0);box(g,wood,.37,.045,.33,0,.49,0);roofGable(g,roof,.42,.38,.59);
  for(const x of [-.15,0,.15])box(g,wood,.023,.31,.014,x,.32,.161);
  for(const y of [.23,.39])box(g,wood,.34,.023,.013,0,y,.163);
  box(g,dark,.095,.15,.019,-.05,.23,.174);arch(g,wood,.048,.013,.30,.18);
  for(const x of [-.106,.102]){box(g,brass,.066,.070,.022,x,.41,.178);box(g,dark,.008,.072,.025,x,.41,.191);}
  box(g,stone,.07,.19,.075,.11,.62,-.09);box(g,roof,.086,.025,.089,.11,.73,-.09);
  box(g,brass,.025,.025,.10,.20,.43,.06);box(g,wood,.085,.10,.018,.24,.35,.10);
  break;
 }
 case 'well':{
  cylinder(g,stone,.19,.19,0,.25,0);cylinder(g,dark,.142,.014,0,.35,0);torus(g,stone,.168,.034,0,.36,0);
  for(let row=0;row<2;row++)for(let i=0;i<10;i++){const a=(i+row*.5)*Math.PI/5;const brick=box(g,stone,.105,.069,.049,Math.cos(a)*.176,.22+row*.07,Math.sin(a)*.176);brick.rotation.y=-a+Math.PI/2;}
  for(const x of [-.185,.185])box(g,wood,.038,.34,.04,x,.47,0);
  box(g,wood,.41,.039,.045,0,.63,0);roofGable(g,roof,.43,.25,.68);cylinder(g,wood,.053,.08,0,.42,0);tube(g,brass,[[0,.44,0],[0,.60,0]],.009);break;
 }
 case 'maze':{
  for(const [x,z,w,d] of [[-.17,0,.055,.37],[.02,-.17,.34,.055],[.17,.02,.055,.30],[-.015,.075,.055,.18],[.055,.17,.22,.055]]){
   box(g,leaf,w,.13,d,x,.23,z);const count=Math.ceil(Math.max(w,d)/.06);
   for(let i=0;i<count;i++){const k=(i+.5)/count-.5;sphere(g,leaf,.044,x+(w>d?k*w:0),.31,z+(d>w?k*d:0),1,.8,1);}
  }sphere(g,brass,.045,.045,.24,-.02);break;
 }
 case 'prison':{
  box(g,stone,.31,.40,.29,0,.36,0);box(g,stone,.36,.065,.34,0,.57,0);
  for(const x of [-.145,0,.145])for(const z of [-.13,.13])box(g,stone,.066,.09,.07,x,.64,z);
  for(const z of [-.12,.12])box(g,stone,.37,.045,.03,0,.20,z);
  box(g,dark,.128,.21,.012,0,.29,.151);arch(g,dark,.064,.03,.38,.152);
  for(const x of [-.048,0,.048])box(g,brass,.014,.23,.024,x,.30,.165);box(g,brass,.13,.017,.024,0,.32,.175);
  box(g,dark,.055,.08,.012,.09,.46,.151);break;
 }
 case 'skeleton':{
  cylinder(g,stone,.18,.075,0,.20,0);cylinder(g,stone,.026,.29,0,.42,0);
  for(let i=0;i<4;i++){const rib=mesh(new T.TorusGeometry(.074-i*.009,.012,6,16),stone,0,.36+i*.048,0);rib.rotation.x=Math.PI/2;g.add(rib);}
  sphere(g,stone,.096,0,.62,0,1,.95,.89);box(g,stone,.11,.051,.07,0,.54,.055);
  for(const x of [-.035,.035])sphere(g,dark,.025,x,.64,.078);sphere(g,dark,.011,0,.603,.092);
  for(const x of [-1,1])tube(g,stone,[[x*.06,.48,0],[x*.11,.38,0],[x*.145,.29,.04]],.016);
  break;
 }
 case 'garden':{
  cylinder(g,stone,.28,.10,0,.18,0);cylinder(g,stone,.245,.065,0,.26,0);
  for(const x of [-.17,.17]){cylinder(g,stone,.061,.32,x,.46,0,.046);cylinder(g,brass,.075,.035,x,.315,0);cylinder(g,stone,.072,.035,x,.62,0);sphere(g,leaf,.08,x,.68,0);}
  arch(g,stone,.17,.047,.61);arch(g,brass,.17,.017,.61,.039);
  for(let i=0;i<7;i++){const a=i*Math.PI/6;const block=box(g,stone,.05,.058,.07,Math.cos(a)*.20,.61+Math.sin(a)*.20,0);block.rotation.z=a;}
  sphere(g,brass,.048,0,.86,0);cylinder(g,brass,.065,.085,0,.32,.035);sphere(g,leaf,.12,-.2,.33,.17,.65,1,.7);sphere(g,leaf,.12,.2,.33,.17,.65,1,.7);
  break;
 }
 }
 return compact(g);
}
function surfaceTexture(kind:'stone'|'wood'|'terrain'){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;let seed=kind==='wood'?613:kind==='stone'?991:251;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 x.fillStyle=kind==='wood'?'#ad8b65':kind==='stone'?'#e1d7bf':'#62725a';x.fillRect(0,0,256,256);
 for(let i=0;i<8500;i++){const tone=rnd();x.fillStyle=tone<.5?'#332b2020':'#fff4d51b';const px=rnd()*256,py=rnd()*256;x.fillRect(px,py,kind==='wood'?1+rnd()*3:1+rnd()*4,kind==='wood'?8+rnd()*40:1+rnd()*3);}
 if(kind==='wood'){for(let i=0;i<33;i++){x.strokeStyle=i%3?'#5c39272b':'#f3d9a83b';x.lineWidth=.6+rnd()*1.5;x.beginPath();const xx=rnd()*256;x.moveTo(xx,0);for(let y=0;y<=256;y+=16)x.lineTo(xx+Math.sin(y*.025+i)*3,y);x.stroke();}}
 if(kind==='stone'){for(let i=0;i<100;i++){x.fillStyle='#594c3226';x.beginPath();x.ellipse(rnd()*256,rnd()*256,.5+rnd()*3,.4+rnd(),rnd()*6,0,Math.PI*2);x.fill();}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;if(kind==='terrain')tex.repeat.set(6,5);return tex;
}
function scenery(root:T.Group,points:readonly {x:number;y:number}[],wood:T.Material,leaf:T.Material,stone:T.Material){
 // Deterministic decorations in off-route spaces; never obscure a numbered cell.
 let state=1631;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const coords:{x:number;z:number;scale:number}[]=[];
 for(let i=0;i<900&&coords.length<56;i++){
  const x=12+rnd()*496,y=13+rnd()*390;
  if(points.some(p=>Math.hypot(p.x-x,p.y-y)<22)||coords.some(p=>Math.hypot(p.x-(x-260)/40,p.z-(y-210)/40)<.34))continue;
  const p=world(x,y);coords.push({x:p.x,z:p.z,scale:.55+rnd()*.6});
 }
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.025,.045,.18,7),wood,coords.length);
 const crowns=new T.InstancedMesh(new T.IcosahedronGeometry(.15,1),leaf,coords.length*3);
 const rocks=new T.InstancedMesh(new T.IcosahedronGeometry(.07,0),stone,coords.length);
 const d=new T.Object3D();
 coords.forEach((p,i)=>{
  d.position.set(p.x,.105*p.scale,p.z);d.scale.setScalar(p.scale);d.rotation.set(0,i*.7,0);d.updateMatrix();trunks.setMatrixAt(i,d.matrix);
  for(let j=0;j<3;j++){d.position.set(p.x+(j-1)*.075*p.scale,.24*p.scale+j*.027,p.z+Math.sin(j*2.7)*.065);d.scale.set(p.scale,.82*p.scale,p.scale);d.updateMatrix();crowns.setMatrixAt(i*3+j,d.matrix);crowns.setColorAt(i*3+j,new T.Color([0x829e70,0xb0ba82,0x6d8d62][j]));}
  d.position.set(p.x+.14,.045,p.z-.12);d.scale.setScalar(.7+p.scale*.3);d.updateMatrix();rocks.setMatrixAt(i,d.matrix);
 });
 crowns.castShadow=trunks.castShadow=true;crowns.receiveShadow=rocks.receiveShadow=true;root.add(trunks,crowns,rocks);return coords.length;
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
    const hits=ray.intersectObjects(picks,false);const hit=hits.find(h=>h.object instanceof T.Sprite)??hits[0];if(hit)source.querySelector('[data-position="'+hit.object.userData.position+'"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}));
   });
  }
  if(stamp!==revision||!wrap.isConnected)return;
  host=wrap;source=svg;scene=new T.Scene();scene.background=new T.Color(0x152522);
  camera=new T.OrthographicCamera(-7.3,7.3,5.5,-5.5,.1,80);camera.position.set(0,15,8);camera.lookAt(0,0,0);
  scene.add(new T.HemisphereLight(0xffefd2,0x597c86,2.2));
  const key=new T.DirectionalLight(0xffdfad,3.2);key.position.set(-5,12,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.1,far:35});key.shadow.normalBias=.018;scene.add(key);
  const fill=new T.DirectionalLight(0xa6d7dc,.8);fill.position.set(6,5,-5);scene.add(fill);
  const root=new T.Group();scene.add(root);
  const wood=mat(0x936b47),brass=mat(0xbc9350,.50,.40),stone=mat(0xd0bea1),dark=mat(0x263e36),roof=mat(0x88473b),leaf=mat(0x648451);
  wood.map=surfaceTexture('wood');stone.map=surfaceTexture('stone');
  root.add(mesh(new RoundedBoxGeometry(W+.2,.42,H+.2,3,.18),wood,0,-.34,0));
  root.add(mesh(new RoundedBoxGeometry(W+.02,.11,H+.02,2,.045),brass,0,-.12,0));
  const terrain=mat(0xffffff);terrain.map=surfaceTexture('terrain');root.add(mesh(new RoundedBoxGeometry(W-.22,.13,H-.22,2,.05),terrain,0,-.035,0));
  const mirror=svg.getAttribute('data-mirror')==='true',points=routePoints(mirror),smooth=routeSamples(points),current=Number(svg.getAttribute('data-current-position'));
  const decorationCount=scenery(root,smooth,wood,leaf,stone);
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
   else{const accent=torus(g,brass,.115,.014,0,.271,0);accent.userData.position=n;picks.push(accent);const icon=new T.Group();
    if(glyph==='grain'){for(const k of [-1,0,1]){const stalk=box(icon,brass,.012,.075,.018,k*.045,.32,0);stalk.rotation.z=k*-.2;for(let j=0;j<2;j++)sphere(icon,brass,.024,k*.045,.34+j*.025,0,.75,1,.65);}}
    else if(glyph==='water'){sphere(icon,stone,.066,0,.32,0,.75,1.1,.75);}
    else if(glyph==='fire'){const flame=mesh(new T.ConeGeometry(.066,.14,9),brass,0,.33,0);icon.add(flame);}
    else{const rock=mesh(new T.IcosahedronGeometry(.09,0),stone,0,.32,0);icon.add(rock);}g.add(compact(icon));}
   if(isActive||possible||danger||sealed)torus(g,danger?dangerMat:sealed&&!possible&&!isActive?sealMat:ringMat,r+.045,.025,0,.24,0);
   if(sealed){cylinder(g,sealMat,.075,.035,r*.82,.29,r*.48);torus(g,brass,.055,.011,r*.82,.317,r*.48);}
   const label=new T.Sprite(new T.SpriteMaterial({map:labelTexture(n,isActive||possible),depthTest:false,depthWrite:false,transparent:true}));label.position.set(0,.30,special?.30:.17);label.scale.set(.57,.34,1);label.renderOrder=10;g.add(label);label.userData.position=n;picks.push(label);
  }
  const start=points[0],entry=new T.Group();entry.position.copy(world(start.x,start.y));cylinder(entry,brass,.19,.12,0,.15,0);root.add(entry);
  pawn=new T.Group();const portrait=svg.querySelector('.pawn-art')?.getAttribute('href')??'',id=Number(portrait.match(/P0([1-6])/)?.[1]??1),cloak=mat([0x294e55,0x773f3d,0x514e6e,0x6a7449,0x474747,0x9b6c3e][id-1]);
  cylinder(pawn,dark,.23,.085,0,.23,0);torus(pawn,ringMat,.22,.027,0,.29,0);cylinder(pawn,cloak,.15,.32,0,.46,0,.075);sphere(pawn,stone,.084,0,.675,0);cylinder(pawn,brass,.11,.04,0,.725,0);const hat=mesh(new T.ConeGeometry(.115,.13,18),cloak,0,.79,0);pawn.add(hat);for(const x of [-.09,.09]){sphere(pawn,cloak,.045,x,.52,0,.85,1.5,.85);}torus(pawn,brass,.09,.012,0,.55,0);compact(pawn);root.add(pawn);
  const p=points[current]??points[0];pawn.position.copy(world(p.x,p.y));
  fx=mesh(new T.TorusGeometry(.32,.021,8,28),new T.MeshBasicMaterial({color:0xffe6a1,transparent:true,opacity:.85}));fx.rotation.x=-Math.PI/2;fx.visible=false;root.add(fx);
  wrap.prepend(renderer.domElement);wrap.classList.add('three-ready');wrap.dataset.renderer='three-webgl';wrap.dataset.meshCells=String(svg.querySelectorAll('.atlas-cell').length);wrap.dataset.decorations=String(decorationCount);
  observer=new ResizeObserver(size);observer.observe(wrap);size();setFocus(wrap.dataset.camera==='focus',p.x,p.y);
 }catch(e){console.warn('Three board fallback',e);detach();wrap.dataset.renderer='svg';}
}
export function active(svg:SVGSVGElement){return source===svg&&!!pawn&&host?.dataset.renderer==='three-webgl';}
export function move(x:number,y:number,alpha:number,hop:number,burst:boolean){
 if(!pawn)return;const p=world(x,y+11+hop,hop*.075);pawn.position.copy(p);pawn.scale.setScalar(Math.max(.8,alpha));if(fx){fx.position.copy(p);fx.position.y=.28;fx.visible=burst;}if(focus)setFocus(true,x,y);else draw();
}
export function animate(duration:number,update:(p:number)=>void){
 cancelAnimationFrame(raf);const start=performance.now();let stopped=false;const tick=(now:number)=>{if(stopped)return;const p=Math.max(0,Math.min(1,(now-start)/duration));update(p);if(p<1&&!stopped)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return ()=>{stopped=true;cancelAnimationFrame(raf);};
}
