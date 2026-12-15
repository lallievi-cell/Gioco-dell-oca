import {DICE_FIELD,obstructsDiceField} from './dice-field-layout.ts';
import {contactHalo} from './dice-feedback.ts';
import {diceCameraPose,blendDiceCamera,type DiceCameraPose,type DiceCameraPoint} from './dice-camera.ts';
import {ROLL_LEAF,paintRollLeaf} from './roll-leaf.ts';
import {dawnIntroShot,coverFitZoom,type DawnShot} from './dawn-intro.ts';
import {DAWN_BINDING,dawnMarginalia,dawnCoverDetail,solarSeal} from './dawn-folio.ts';
import {DAWN_CROWNS} from './dawn-botany.ts';
import {DAWN_COURT,dawnGroundWeights,dawnCourtSegments,dawnCourtCoping} from './dawn-ground.ts';
import {DAWN_GATE,dawnArchStones,dawnRosetteRays} from './dawn-architecture.ts';
import {identityForRound,engraveChapter} from './chapter-identity.ts';
import {RenderAudit,type RenderPhase} from './performance-audit.ts';
import {cinematicFrameDue,cinematicDelta} from './frame-pacing.ts';
import {journeyShadowDue,openingShadowDue,type ShadowPose} from './shadow-schedule.ts';
import * as T from 'three';
import {qualityFromSearch,graphicsProfile} from './graphics-quality.ts';
import {cameraFrame,orbitPreset,dragOrbit,orbitOffset,zoomedProjection,directJourney,cameraZoom,gestureScale,cameraLookHeight,encounterShot,encounterAngle,turnCameraPose,releaseTurnCamera,NEUTRAL_TURN_CAMERA,cameraEase,bookCameraProgress,canHandoff,blendProjection,plaqueVisibility,pawnComposition} from './camera-layout.ts';
import type {CameraMode,OrbitState,TurnCameraStage,TurnCameraPose,CameraIdentity} from './camera-layout.ts';
import {journeyDelta} from './cinematic.ts';
import type {Cue} from './cinematic.ts';
import {ENCOUNTER_ART,ENCOUNTER_STAGES,encounterRing,stagedParticle,encounterLifetime,encounterProgress,encounterLight,lightBlend} from './encounter-fx.ts';
import type {Motif,EncounterArt} from './encounter-fx.ts';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {artForRound,terrainElevation,scenicSites,scenicHeight,roadStones,terrainTone,biomeForRound,atmosphereForRound,pageContour,parchmentWeight,numberPlaques,turningLeaf,vegetationLayout,lightingForRound,cinematicRigForRound,CHAPTER_LIGHTING,folioUV,bookShadowFrame,contactLobes,vistaForRound,botanicalForRound,botanicalMesh,dioramaWindForRound,dioramaWindPose,dioramaOrnament,atmosphereLayerForRound,atmosphereAnchors,atmosphereParticle,compositionForRound,composeScenicSites,composePlanting,atelierSurfaceForRound,finishForRound,codexAwakening,popupRise,popupTimeline,livingPose,landmarkResponds} from './board-art.ts';
import type {BoardArt,ScenicSite,Biome,AtmosphereArt,ChapterLighting,MaterialFinish,AtelierSurface,LivingPart,DioramaWind} from './board-art.ts';
import {wandererPose,wandererProfile} from './wanderer-pose.ts';
import {miniatureDesign,miniatureFinish,silhouetteFinish,landmarkPigments} from './miniature-detail.ts';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {routePoints,routeSamples,BOARD_WIDTH,BOARD_HEIGHT} from './board-layout.ts';
const W=BOARD_WIDTH/40,H=BOARD_HEIGHT/40;
let renderer:T.WebGLRenderer|null=null,scene:T.Scene|null=null,camera:T.OrthographicCamera|null=null,pawn:T.Group|null=null,host:HTMLElement|null=null,source:SVGSVGElement|null=null,raf=0,revision=0;
let picks:T.Object3D[]=[],observer:ResizeObserver|null=null,focus=false,fx:T.Mesh|null=null;
let cellNumbers:{mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;n:number;highlight:boolean;x:number;y:number}[]=[];
// Persistent tactical overlays; their visibility changes without rebuilding the world.
const tacticalCells=new Map<number,{ring:T.Mesh<T.TorusGeometry,T.MeshStandardMaterial>;aura:T.Mesh;active:boolean;danger:boolean;sealed:boolean;possible:boolean}>();
let tacticalMaterials:{ring:T.MeshStandardMaterial;seal:T.MeshStandardMaterial;danger:T.MeshStandardMaterial}|null=null;
let visitedTrail:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|null=null;
let arrivalMarker:T.Mesh|null=null;
// Recovery preserves the requested fidelity instead of permanently disabling AA/reflections.
// Full-definition default on all devices. On touch devices defer the costly
// reflection bake until after the first real frame. Light is explicit/recovery only.
const requestedQuality=qualityFromSearch(location.search);
const mobileQuality=requestedQuality==='light';
const deferredEnvironment=matchMedia('(pointer: coarse)').matches;
const lightQuality=()=>mobileQuality;
const profile=()=>graphicsProfile(requestedQuality);
const textureAnisotropy=()=>Math.min(profile().anisotropy,renderer?.capabilities.getMaxAnisotropy()??1);
let reflectionTimer=0,reflectionAttempted=false;
function bakeReflection(owner:T.WebGLRenderer){
 const pmrem=new T.PMREMGenerator(owner),room=new RoomEnvironment();
 try{return pmrem.fromScene(room,.05);}finally{room.dispose();pmrem.dispose();}
}
function scheduleReflection(){
 if(!deferredEnvironment||lightQuality()||environment||reflectionAttempted||reflectionTimer||!renderer)return;
 const owner=renderer;
 const attempt=()=>{
  reflectionTimer=0;
  if(renderer!==owner||lightQuality()||environment||reflectionAttempted||!scene||!host?.isConnected)return;
  if(document.hidden||animating||leafTurning||cameraMoving||turnStage!=='prep'||document.querySelector('.modal')){reflectionTimer=window.setTimeout(attempt,900);return;}
  reflectionAttempted=true;
  try{
   const next=bakeReflection(owner);
   if(renderer!==owner||owner.getContext().isContextLost()){next.dispose();return;}
   environment=next;scene.environment=next.texture;host.dataset.boardEnvironment='room';requestDraw();
  }catch(e){console.warn('Optional reflection bake',e);if(host)host.dataset.boardEnvironment='direct';}
 };
 reflectionTimer=window.setTimeout(attempt,1200);
}
let environment:T.WebGLRenderTarget|null=null,ambientRaf=0,ambient:T.Points|null=null,lastAmbient=0,animating=false;
const imageCache=new Map<string,HTMLImageElement>(),sceneTextures=new Map<string,T.Texture>();
// The decoded-image cache is bounded separately from the live scene's texture ownership.
const IMAGE_CACHE_BUDGET=24*1024*1024,IMAGE_CACHE_LIMIT=24;
function trimImageCache(){
 let bytes=0;for(const im of imageCache.values())bytes+=im.naturalWidth*im.naturalHeight*4;
 for(const [key,im] of imageCache){if(bytes<=IMAGE_CACHE_BUDGET&&imageCache.size<=IMAGE_CACHE_LIMIT)break;if(!im.complete)continue;bytes-=im.naturalWidth*im.naturalHeight*4;imageCache.delete(key);}
}
function cachedImage(url:string){
 const old=imageCache.get(url);if(!old)return undefined;
 imageCache.delete(url);if(old.complete&&!old.naturalWidth)return undefined;imageCache.set(url,old);return old;
}
function rememberImage(url:string,im:HTMLImageElement){
 imageCache.set(url,im);im.addEventListener('load',trimImageCache,{once:true});im.addEventListener('error',()=>{if(imageCache.get(url)===im)imageCache.delete(url);},{once:true});trimImageCache();
}
/** Small sequential warm-up using the same decoded-image cache as the live board.
 * No GL context, shader compilation, new geometry, or save writes. */
export async function preloadBoardArt(urls:readonly string[],allowed:()=>boolean){
 let ready=0;
 for(const url of [...new Set(urls)].slice(0,6)){
  if(!allowed())break;
  let im=cachedImage(url);
  if(!im){im=new Image();im.decoding='async';im.fetchPriority='low';rememberImage(url,im);im.src=url;}
  try{await im.decode();if(im.naturalWidth)ready++;}catch{}
  if(!allowed())break;
 }
 return ready;
}
// Procedural plates and lazily generated label variants belong to this scene.
const labelVariants=new Map<string,T.CanvasTexture>();
const finishPlates=new Map<string,T.CanvasTexture>();
let labelCacheHits=0;
function publishResourceAudit(){
 if(!host)return;host.dataset.texturePool='scene-owned-v1';host.dataset.labelTextureCount=String(labelVariants.size);host.dataset.labelTextureHits=String(labelCacheHits);host.dataset.finishTextureCount=String(finishPlates.size);
 host.dataset.decodedImageCount=String(imageCache.size);host.dataset.decodedImageBytes=String(Array.from(imageCache.values()).reduce((sum,im)=>sum+im.naturalWidth*im.naturalHeight*4,0));
}
let cameraMode:CameraMode='overview',cameraX=260,cameraY=210,cameraRaf=0,cameraMoving=false;
let journeyZoom=1,journeyLast=0,journeyShadow=0,journeyPitch=0,journeyHeight=0;
let journeyFrame:ReturnType<typeof cameraFrame>|null=null;
let turnStage:TurnCameraStage='prep',turnPose:TurnCameraPose=NEUTRAL_TURN_CAMERA;
let arrivalHandoff:{camera:T.OrthographicCamera;identity:CameraIdentity}|null=null;
let orbit:OrbitState=orbitPreset('overview'),orbitRaf=0,dragged=false,ignoreClickUntil=0;
let leafCancel:(()=>void)|null=null,leafTurning=false;
let bookStage:T.Group|null=null,worldStage:T.Group|null=null,shadowKey:T.DirectionalLight|null=null;
let dawnHeroAim:T.Vector3|null=null;
let diceFieldReframe:(()=>void)|null=null,diceFieldClose:(()=>void)|null=null;
let lastShadowPose:ShadowPose|null=null,shadowPasses=0,shadowReuses=0;
let encounterRig:{fill:T.DirectionalLight;rim:T.DirectionalLight;fillColor:T.Color;rimColor:T.Color;fillPower:number;rimPower:number}|null=null;
const lightAccent=new T.Color(),lightTarget=new T.Color();
let lastRenderAudit=-Infinity;
const renderSize=new T.Vector2();
type LivingRig={cell:number;x:number;y:number;kind:LivingPart;part:T.Group;sign:number;phase:number;restY:number;reactionAt:number;open:boolean;rested:boolean};
let livingRigs:LivingRig[]=[],lastLiving=0;
type WindBatch={mesh:T.InstancedMesh;rest:Float32Array;phases:number[];plant:boolean};
let windBatches:WindBatch[]=[],windProfile:DioramaWind|null=null,windOrnament:T.Mesh|null=null,windClock=0;
function registerWind(mesh:T.InstancedMesh,plant:boolean){
 const rest=Float32Array.from(mesh.instanceMatrix.array),phases=Array.from({length:mesh.count},(_,i)=>rest[i*16+12]*.72+rest[i*16+14]*.91);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);windBatches.push({mesh,rest,phases,plant});
 // The small shear can exceed the rest-pose sphere. Reserve its maximum displacement.
 mesh.computeBoundingSphere();if(mesh.boundingSphere)mesh.boundingSphere.radius+=.05;
}
function updateDiorama(time:number,reset=false){
 if(!windProfile)return;
 for(const b of windBatches){const data=b.mesh.instanceMatrix.array;for(let i=0;i<b.mesh.count;i++){
  const at=i*16,p=dioramaWindPose(windProfile,time,b.phases[i],b.plant,reset||reducedMotion);
  data[at+4]=b.rest[at+4]+p.x*b.rest[at+5];data[at+6]=b.rest[at+6]+p.z*b.rest[at+5];
 }b.mesh.instanceMatrix.needsUpdate=true;}
 if(windOrnament)windOrnament.rotation.y=dioramaOrnament(windProfile,time,reset||reducedMotion);
 if(host)host.dataset.dioramaTick=String(Math.floor(time*1000));
}
const touches=new Map<number,{x:number;y:number;startX:number;startY:number}>();
let waterShaders:T.ShaderMaterial[]=[],pawnBody:T.Group|null=null,pawnHeading=0;let reducedMotion=false;
let pawnId=1,pawnMoving=false,pawnHop=0,pawnAlpha=1,pawnReaction:Cue|null=null,pawnReactionAt=-1,pawnLandingAt=-1;
let pawnLegs:T.Group[]=[],pawnWings:T.Group[]=[],pawnArms:T.Group[]=[],stride=0,glowMeshes:T.Mesh[]=[],destinationGlow:T.MeshBasicMaterial|null=null,arrivalGlow:T.MeshBasicMaterial|null=null;
type EncounterSlot={group:T.Group;rings:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>[];particles:T.InstancedMesh<T.PlaneGeometry,T.MeshBasicMaterial>;elapsed:number;lifetime:number;cue:Cue;cell:number;art:EncounterArt};
let encounterSlots:EncounterSlot[]=[],encounterTextures=new Map<Motif,T.Texture>(),encounterCursor=0;

const world=(x:number,y:number,height=0)=>new T.Vector3((x-BOARD_WIDTH/2)/40,height,(y-BOARD_HEIGHT/2)/40);
const mat=(color:number,metalness=0,roughness=.85)=>new T.MeshStandardMaterial({color,metalness,roughness});
function mesh(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const v=new T.Mesh(g,m);v.position.set(x,y,z);v.castShadow=true;v.receiveShadow=true;return v;}
function box(g:T.Group,m:T.Material,w:number,h:number,d:number,x=0,y=0,z=0){const v=mesh(new T.BoxGeometry(w,h,d),m,x,y,z);g.add(v);return v;}
function cylinder(g:T.Group,m:T.Material,r:number,h:number,x=0,y=0,z=0,top=r){const v=mesh(new T.CylinderGeometry(top,r,h,18),m,x,y,z);g.add(v);return v;}
function sphere(g:T.Group,m:T.Material,r:number,x=0,y=0,z=0,sx=1,sy=1,sz=1){const v=mesh(new T.SphereGeometry(r,12,8),m,x,y,z);v.scale.set(sx,sy,sz);g.add(v);return v;}
function torus(g:T.Group,m:T.Material,r:number,t:number,x=0,y=0,z=0){const v=mesh(new T.TorusGeometry(r,t,8,28),m,x,y,z);v.rotation.x=-Math.PI/2;g.add(v);return v;}
// Opaque cell foundations share geometry/material and one draw per batch.
// Hidden originals remain exact raycast proxies and supply their live popup transforms.
type CellBatch={mesh:T.InstancedMesh;sources:T.Mesh[]};
let cellBatches:CellBatch[]=[];
const cellBatchMatrix=new T.Matrix4(),cellBatchHidden=new T.Matrix4().makeTranslation(0,-100,0);
function buildCellBatches(root:T.Group,groups:Map<string,T.Mesh[]>){
 let sourceCount=0;
 for(const sources of groups.values()){
  if(sources.length<2)continue;
  const first=sources[0],batch=new T.InstancedMesh(first.geometry,first.material,sources.length);
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;batch.userData.popKind='cell-batch';
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(const source of sources){if(source.geometry!==first.geometry){source.geometry.dispose();source.geometry=first.geometry;}source.visible=false;source.userData.batchedPick=true;}
  root.add(batch);cellBatches.push({mesh:batch,sources});sourceCount+=sources.length;
 }
 updateCellBatches(false);
 for(const b of cellBatches)b.mesh.computeBoundingSphere();
 if(host){host.dataset.cellBatchArt='opaque-instance-v1';host.dataset.cellBatchCount=String(cellBatches.length);host.dataset.cellBatchSources=String(sourceCount);host.dataset.cellBatchSavings=String(sourceCount-cellBatches.length);}
}
function updateCellBatches(opening:boolean){
 for(const b of cellBatches){
  for(let i=0;i<b.sources.length;i++){
   const source=b.sources[i];source.updateWorldMatrix(true,false);
   b.mesh.setMatrixAt(i,opening&&!source.parent?.visible?cellBatchHidden:cellBatchMatrix.copy(source.matrixWorld));
  }
  b.mesh.instanceMatrix.needsUpdate=true;
 }
}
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
/** Collectible miniatures: material-batched geometry; bounded silhouette, no extra render passes. */
type MiniaturePalette=ReturnType<typeof miniaturePalette>;
function miniaturePalette(ground:number){
 const p=landmarkPigments(ground);return {ivory:mat(p.ivory,0,.79),ochre:mat(p.ochre,.04,.64),rose:mat(p.rose,0,.83),iron:mat(p.iron,.64,.52),water:mat(p.water,.24,.29),amber:new T.MeshStandardMaterial({color:0xf6c47b,roughness:.48,emissive:0xd08b37,emissiveIntensity:.42})};
}
/** Hand-painted collectible landmarks: one compact prototype per glyph per scene. */
function monument(kind:string,stone:T.Material,brass:T.Material,wood:T.Material,roof:T.Material,leaf:T.Material,dark:T.Material,palette:MiniaturePalette){
 const g=new T.Group();
 const {ivory,ochre,rose,iron,water,amber}=palette;
 const rigs:T.Group[]=[];
 const rig=(part:T.Group,kind:LivingPart,x:number,y:number,z:number,sign=1)=>{compact(part);part.traverse(o=>{if(o instanceof T.Mesh)o.geometry.translate(-x,-y,-z);});part.position.set(x,y,z);part.userData.livingPart=kind;part.userData.livingSign=sign;rigs.push(part);return part;};
 const dais=(r=.22,hostile=false)=>{cylinder(g,hostile?dark:stone,r,.035,0,.273,0);torus(g,brass,r*.88,.009,0,.294,0);};
 const block=(m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number,angle=0)=>{const a=mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.13),m,x,y,z);a.rotation.y=angle;g.add(a);return a;};
 const flower=(x:number,y:number,z:number,r=.019)=>{sphere(g,rose,r,x,y,z,1,.8,1);sphere(g,ivory,r*.32,x,y+r*.65,z,.8,.65,.8);};
 const masonry=(w:number,h:number,d:number,cy:number,frontOpen=false)=>{
  for(let row=0;row<5;row++)for(let i=0;i<4;i++){const x=(i-1.5)*w/4+(row%2?.009:-.009),y=cy-h/2+(row+.5)*h/5;
   if(!frontOpen||Math.abs(x)>.080||y>cy+.08)block(stone,w/4*.88,h/5*.83,.018,x,y,d/2+.006);
   block(stone,w/4*.88,h/5*.83,.017,-x,y,-d/2-.006);
  }
  for(const sign of [-1,1])for(let row=0;row<5;row++)for(let i=0;i<3;i++){const y=cy-h/2+(row+.5)*h/5,z=(i-1)*d/3;block(stone,.018,h/5*.84,d/3*.87,sign*(w/2+.004),y,z);}
 };
 const shingles=(w:number,d:number,y:number)=>{
  for(const sign of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<4;i++){const x=sign*(.045+row*w*.12),z=(i-1.5)*d/4;const a=block(roof,w*.135,.024,d*.24,x,y+.042-Math.abs(x)*.47,z);a.rotation.z=-sign*.47;}
 };
 const column=(x:number,z:number,y:number,h:number,r:number)=>{cylinder(g,stone,r,h,x,y,z,r*.82);cylinder(g,brass,r*1.27,.022,x,y-h/2+.011,z);cylinder(g,stone,r*1.30,.025,x,y+h/2,z);};
 const gem=(x:number,y:number,z:number,r=.045)=>{const a=mesh(new T.OctahedronGeometry(r,0),brass,x,y,z);a.scale.y=1.5;g.add(a);};
 switch(kind){
 case 'goose':{
  dais(.214);cylinder(g,leaf,.195,.025,0,.303,0);
  sphere(g,ivory,.139,-.047,.445,0,1.29,.74,.85);
  const tail=sphere(g,ivory,.083,-.183,.475,0,1.22,.43,.70);tail.rotation.z=.35;
  const head=new T.Group();tube(head,ivory,[[.045,.445,0],[.124,.51,0],[.117,.60,0],[.086,.66,0],[.125,.72,0]],.045);
  sphere(head,ivory,.066,.160,.725,0,1.08,.82,.82);sphere(head,ochre,.047,.227,.706,0,1.42,.34,.58);
  for(const z of [-.079,.079]){
   const wingPart=new T.Group(),wing=sphere(wingPart,ivory,.106,-.061,.465,z,1.32,.40,.48);wing.rotation.z=.23;
   for(let j=0;j<5;j++){const f=sphere(wingPart,ivory,.051,-.090-j*.022,.449+j*.016,z*1.23,1.16,.19,.38);f.rotation.z=.22+j*.09;}
   for(let j=0;j<4;j++){const f=sphere(wingPart,ivory,.036,-.018-j*.025,.508+j*.008,z*1.35,1.14,.20,.43);f.rotation.z=.48;}
   rig(wingPart,'goose-wing',-.042,.478,z*.8,Math.sign(z));sphere(head,dark,.010,.176,.741,z*.62);sphere(head,ivory,.0038,.178,.744,z*.71);
  }rig(head,'goose-head',.047,.445,0);
  for(const x of [-.075,.045]){cylinder(g,ochre,.014,.086,x,.355,0);for(let i=-1;i<=1;i++){const toe=sphere(g,ochre,.025,x+.025,.315,i*.017,1.24,.25,.44);toe.rotation.y=i*.28;}}
  for(const [x,z] of [[-.12,.13],[.13,-.11],[.08,.16]]){sphere(g,leaf,.030,x,.319,z,1,.62,1);sphere(g,ivory,.012,x,.344,z,1,.55,1);}
  break;
 }
 case 'bridge':{
  for(const z of [-.107,.107]){
   arch(g,stone,.165,.045,.350,z);arch(g,brass,.165,.009,.350,z*1.30);
   for(let k=0;k<8;k++){const a=(k+.5)*Math.PI/8;const voussoir=block(stone,.046,.057,.032,Math.cos(a)*.169,.350+Math.sin(a)*.169,z*1.14);voussoir.rotation.z=a-Math.PI/2;}
   for(const x of [-.195,.195]){box(g,stone,.072,.16,.065,x,.33,z);box(g,brass,.085,.025,.077,x,.423,z);}
  }
  for(let i=0;i<7;i++){const x=(i-3)*.061;for(const z of [-.067,.067])block(stone,.059,.054,.126,x,.42+.065*Math.cos(x*7),z);}
  for(const x of [-.175,.175])cylinder(g,leaf,.049,.022,x,.307,0);
  for(const z of [-.124,.124]){
   for(const x of [-.20,-.10,.10,.20]){box(g,stone,.034,.09,.037,x,.526,z);box(g,brass,.042,.018,.045,x,.575,z);}
   tube(g,brass,[[-.215,.562,z],[-.10,.596,z],[0,.607,z],[.10,.596,z],[.215,.562,z]],.011);
  }
  break;
 }
 case 'inn':{
  dais(.224);block(stone,.325,.28,.28,0,.441,0);box(g,wood,.352,.04,.30,0,.59,0);
  roofGable(g,roof,.42,.35,.675);shingles(.42,.35,.675);box(g,brass,.028,.029,.358,0,.756,0);
  for(const x of [-.15,0,.15])box(g,wood,.021,.267,.014,x,.442,.148);
  for(const y of [.34,.52])box(g,wood,.326,.022,.014,0,y,.150);
  for(const sign of [-1,1]){const beam=box(g,wood,.023,.20,.014,sign*.074,.455,.153);beam.rotation.z=sign*.63;}
  box(g,dark,.084,.14,.02,0,.389,.166);arch(g,wood,.043,.012,.455,.176);
  for(const x of [-.104,.104]){
   box(g,dark,.077,.082,.021,x,.483,.166);box(g,amber,.057,.061,.023,x,.483,.182);
   box(g,wood,.008,.066,.025,x,.483,.195);box(g,wood,.062,.008,.025,x,.483,.195);
  }
  box(g,stone,.062,.16,.07,.104,.70,-.09);box(g,roof,.078,.024,.084,.104,.79,-.09);
  box(g,brass,.024,.023,.085,.184,.546,.08);const sign=new T.Group();box(sign,wood,.066,.080,.016,.205,.486,.105);const emblem=mesh(new T.OctahedronGeometry(.020,0),brass,.205,.487,.117);emblem.scale.y=1.5;sign.add(emblem);rig(sign,'inn-sign',.205,.530,.105);cylinder(g,wood,.036,.078,-.19,.348,.09);for(const y of [.329,.365])torus(g,iron,.037,.005,-.19,y,.09);box(g,wood,.12,.028,.055,-.10,.341,.174);break;
 }
 case 'well':{
  dais(.226);cylinder(g,stone,.183,.16,0,.38,0);cylinder(g,dark,.139,.014,0,.449,0);cylinder(g,water,.133,.008,0,.456,0);const ripple=new T.Group();torus(ripple,ivory,.093,.003,0,.463,0);rig(ripple,'well-ripple',0,.463,0);
  for(let row=0;row<2;row++)for(let i=0;i<9;i++){const a=(i+row*.5)*Math.PI*2/9;const brick=box(g,stone,.107,.063,.041,Math.cos(a)*.172,.347+row*.066,Math.sin(a)*.172);brick.rotation.y=-a+Math.PI/2;}
  torus(g,stone,.165,.027,0,.468,0);torus(g,brass,.138,.007,0,.47,0);
  for(const x of [-.18,.18]){box(g,wood,.034,.25,.038,x,.574,0);const brace=box(g,wood,.026,.10,.029,x*.80,.643,0);brace.rotation.z=x>0?-.64:.64;}
  box(g,wood,.404,.031,.04,0,.704,0);roofGable(g,roof,.413,.255,.747);shingles(.413,.255,.747);box(g,brass,.019,.019,.262,0,.835,0);
  const axle=cylinder(g,wood,.026,.29,0,.64,0);axle.rotation.z=Math.PI/2;const crank=new T.Group();torus(crank,brass,.046,.009,.19,.64,0).rotation.y=Math.PI/2;box(crank,wood,.036,.012,.012,.21,.681,0);rig(crank,'well-crank',.19,.64,0);
  for(let i=0;i<4;i++)torus(g,wood,.029,.004,0,.64+i*.003,0).rotation.z=Math.PI/2;tube(g,brass,[[0,.64,0],[0,.55,0]],.007);cylinder(g,wood,.037,.048,0,.527,0,.044);torus(g,brass,.043,.008,0,.551,0);break;
 }
 case 'maze':{
  dais(.245);
  for(const [x,z,w,d] of [[-.17,0,.057,.35],[.01,-.17,.35,.057],[.17,-.045,.057,.25],[.03,.17,.27,.057],[-.054,.035,.057,.18],[.055,-.05,.17,.057],[.105,.045,.057,.13]]){
   box(g,stone,w+.012,.025,d+.012,x,.312,z);box(g,leaf,w,.105,d,x,.375,z);
   const count=Math.ceil(Math.max(w,d)/.073);for(let i=0;i<count;i++){const k=(i+.5)/count-.5;sphere(g,leaf,.038,x+(w>d?k*w:0),.429,z+(d>w?k*d:0),1,.8,1);}
  }
  cylinder(g,stone,.045,.06,.008,.34,.075);cylinder(g,water,.033,.009,.008,.375,.075);const compass=new T.Group(),needle=mesh(new T.OctahedronGeometry(.032,0),brass,.008,.404,.075);needle.scale.y=1.5;compass.add(needle);rig(compass,'maze-compass',.008,.404,.075);
  for(const [x,z] of [[-.18,.16],[.17,.16],[-.18,-.16],[.17,-.16]]){cylinder(g,stone,.022,.035,x,.323,z);sphere(g,leaf,.027,x,.358,z,1,1.2,1);flower(x,.382,z,.011);}break;
 }
 case 'prison':{
  dais(.226,true);block(stone,.298,.36,.28,0,.47,0);masonry(.298,.36,.28,.47,true);block(stone,.355,.053,.337,0,.661,0);
  for(const x of [-.14,.14])for(const z of [-.128,.128]){
   box(g,stone,.074,.39,.069,x,.482,z);box(g,stone,.083,.086,.080,x,.719,z);
  }
  for(const z of [-.135,.135]){box(g,dark,.30,.027,.02,0,.638,z);box(g,stone,.065,.07,.04,0,.712,z);}
  box(g,dark,.119,.196,.018,0,.414,.150);arch(g,stone,.06,.022,.505,.161);
  for(const x of [-.039,0,.039])box(g,iron,.012,.195,.024,x,.427,.167);
  for(const y of [.382,.473]){box(g,iron,.115,.013,.024,0,y,.181);for(const x of [-.039,0,.039])sphere(g,brass,.006,x,y,.197);}
  for(const x of [-.125,.125]){cylinder(g,iron,.011,.062,x,.415,.179);const flame=new T.Group();sphere(flame,amber,.023,x,.461,.186,.52,1.3,.52);sphere(flame,ochre,.014,x,.446,.186,.64,.85,.64);rig(flame,'torch',x,.434,.186,Math.sign(x));}
  for(const z of [-.145,.145])for(const x of [-.088,0,.088])block(stone,.053,.055,.046,x,.716,z);
  box(g,dark,.041,.067,.015,.076,.577,.15);const latch=new T.Group();box(latch,brass,.011,.061,.018,.076,.577,.164);rig(latch,'prison-lock',.076,.601,.164);break;
 }
 case 'skeleton':{
  dais(.218,true);cylinder(g,ivory,.024,.263,0,.477,0);for(let i=0;i<6;i++)sphere(g,ivory,.028,0,.39+i*.035,0,1,.57,.83);
  for(let i=0;i<5;i++){const rib=mesh(new T.TorusGeometry(.070-i*.006,.009,6,16),ivory,0,.413+i*.036,0);rib.rotation.x=Math.PI/2;rib.scale.y=.74;g.add(rib);}
  const skull=new T.Group();sphere(skull,ivory,.091,0,.687,0,1,.95,.89);box(skull,ivory,.103,.042,.063,0,.616,.048);for(let i=0;i<5;i++)box(skull,dark,.003,.012,.005,(i-2)*.015,.626,.081);
  for(const x of [-.034,.034])sphere(skull,dark,.024,x,.70,.074);sphere(skull,dark,.011,0,.668,.086);rig(skull,'skull',0,.606,0);
  for(const x of [-1,1]){tube(g,ivory,[[x*.054,.56,0],[x*.104,.49,.01],[x*.146,.37,.045]],.014);sphere(g,ivory,.020,x*.146,.366,.045);tube(g,ivory,[[x*.038,.432,0],[x*.061,.365,.023],[x*.076,.306,.05]],.015);}
  for(const x of [-.095,.095]){const bone=box(g,stone,.072,.018,.027,x,.316,.105);bone.rotation.y=x*8;}
  break;
 }
 case 'garden':{
  dais(.249);cylinder(g,stone,.205,.052,0,.326,0);cylinder(g,stone,.183,.037,0,.368,0);
  for(const x of [-.166,.166]){
   column(x,0,.534,.30,.046);column(x,-.10,.477,.22,.031);
   sphere(g,leaf,.077,x,.36,.13,.8,.83,.8);
   cylinder(g,brass,.045,.055,x,.714,0,.057);sphere(g,leaf,.058,x,.758,0,1,.8,1);
   for(let k=0;k<5;k++){const a=k*Math.PI*2/5;flower(x+Math.cos(a)*.041,.785,Math.sin(a)*.038,.016);}
   for(let k=0;k<4;k++){const y=.37+k*.076,z=.055+.018*Math.sin(k*2),xx=x+Math.sin(k*1.8)*.026;sphere(g,leaf,.035,xx,y,z,.80,1.10,.80);flower(xx,y+.014,z+.020,.015);}
  }
  arch(g,stone,.166,.035,.68);arch(g,brass,.168,.012,.68,.039);
  for(let i=0;i<7;i++){const a=i*Math.PI/6;const block=box(g,stone,.040,.045,.058,Math.cos(a)*.198,.68+Math.sin(a)*.198,0);block.rotation.z=a;}
  gem(0,.902,0,.049);
  for(const sign of [-1,1]){const gate=new T.Group();for(let k=0;k<3;k++){const x=sign*(.132-k*.028);box(gate,brass,.009,.24,.009,x,.47,.050+(.132-Math.abs(x))*.6);}for(const y of [.37,.60])box(gate,brass,.09,.009,.012,sign*.097,y,.063);const curl=mesh(new T.TorusGeometry(.039,.008,5,14),brass,sign*.109,.55,.062);gate.add(curl);rig(gate,'gate',sign*.144,.37,.051,-sign);}
  cylinder(g,brass,.072,.039,0,.407,.07);cylinder(g,stone,.047,.09,0,.46,.07);gem(0,.552,.07,.053);
  break;
 }
 }
 compact(g);g.add(...rigs);return g;
}

// Seeded material plates: coarse mineral structure, micrograin and weathering.
// The same 256px maps and mesh counts are retained on mobile.
function surfaceTexture(kind:'stone'|'wood'|'terrain',ground='#62725a',relief=false){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;let seed=kind==='wood'?613:kind==='stone'?991:251;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 x.fillStyle=relief?'#a0a0a0':kind==='wood'?'#d1b18b':kind==='stone'?'#e1d7bf':ground;x.fillRect(0,0,256,256);
 if(kind==='wood'){
  for(let i=0;i<64;i++){const xx=i*4+(rnd()-.5)*8,amp=1+rnd()*3;
   x.strokeStyle=i%4===0?'#37231736':i%3===0?'#fff5dc33':'#6d48271a';if(relief)x.strokeStyle=i%3?'#3f3f3f38':'#ffffff42';x.lineWidth=.6+rnd()*2.2;
   x.beginPath();for(let y=0;y<=256;y+=8){const at=xx+Math.sin(y*.025+i*.31)*amp+Math.sin(y*.071+i)*.9;y?x.lineTo(at,y):x.moveTo(at,y);}x.stroke();
  }
 }else{
  // Layer broad organic patches beneath fine surface detail.
  for(let i=0;i<90;i++){const px=rnd()*256,py=rnd()*256,r=8+rnd()*29;const g=x.createRadialGradient(px,py,0,px,py,r);
   g.addColorStop(0,relief?(i%2?'#ffffff22':'#29292933'):kind==='stone'?(i%2?'#fdf2d655':'#77675023'):(i%3?'#283c2932':'#cfbd7944'));g.addColorStop(1,'#00000000');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2);
  }
  if(kind==='stone')for(let i=0;i<20;i++){const px=rnd()*256,py=rnd()*256;x.strokeStyle=relief?'#39393950':'#685e4a36';x.lineWidth=.5+rnd()*.8;x.beginPath();x.moveTo(px,py);x.lineTo(px+4+rnd()*10,py+3-rnd()*7);x.lineTo(px+13+rnd()*12,py+2+rnd()*6);x.stroke();}
 }
 for(let i=0;i<5000;i++){const tone=rnd();x.fillStyle=relief?(tone<.5?'#22222218':'#ffffff20'):(tone<.5?'#332b2019':'#fff4d520');const px=rnd()*256,py=rnd()*256;x.fillRect(px,py,kind==='wood'?1:1+rnd()*2,kind==='wood'?3+rnd()*14:1+rnd()*2);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=relief?T.NoColorSpace:T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;if(kind==='terrain')tex.repeat.set(6,5);return tex;
}
/** Sculpt one reusable tree prototype per biome, then instance it.
 * Non-indexed merge preserves UVs, normals and per-vertex foliage tints. */
function groveGeometry(biome:Biome){
 const bark:T.BufferGeometry[]=[],canopy:T.BufferGeometry[]=[],ground:T.BufferGeometry[]=[];
 const q=new T.Quaternion(),up=new T.Vector3(0,1,0),m=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3();
 const add=(batch:T.BufferGeometry[],geo:T.BufferGeometry,x:number,y:number,z:number,sx=1,sy=1,sz=1,rotation?:T.Quaternion,tint?:T.Color)=>{
  m.compose(v.set(x,y,z),rotation??new T.Quaternion(),s.set(sx,sy,sz));geo.applyMatrix4(m);
  const non=geo.index?geo.toNonIndexed():geo;if(non!==geo)geo.dispose();
  if(tint){const count=non.attributes.position.count,colors=new Float32Array(count*3);for(let i=0;i<count;i++)tint.toArray(colors,i*3);non.setAttribute('color',new T.BufferAttribute(colors,3));}
  batch.push(non);
 };
 const branch=(a:number[],b:number[],r1:number,r2:number)=>{
  const from=new T.Vector3(...a as [number,number,number]),to=new T.Vector3(...b as [number,number,number]),dir=to.clone().sub(from),mid=from.clone().lerp(to,.5);
  q.setFromUnitVectors(up,dir.clone().normalize());add(bark,new T.CylinderGeometry(r2,r1,dir.length(),7,1),mid.x,mid.y,mid.z,1,1,1,q);
 };
 const bare=biome.grove==='charred'||biome.grove==='silver',conifer=biome.grove==='cypress'||biome.grove==='pine',formal=biome.grove==='topiary';
 const dawn=biome.id==='golden-meadow',h=conifer?.64:bare?.60:formal?.52:dawn?.53:.48;
 branch([0,-.013,0],[.012,h*.52,0],.052,.029);branch([.012,h*.52,0],[-.015,h,0],.029,.012);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.24;branch([Math.cos(a)*.11,.005,Math.sin(a)*.11],[0,.075,0],.016,.031);}
 for(let i=0;i<5;i++){
  const a=i*2.39996,spread=bare?.20:conifer?.085:.16,y=h*(.55+(i%3)*.10);
  const end=[Math.cos(a)*spread,y+.11,Math.sin(a)*spread];branch([.006,y-.12,0],end,.024,.009);
  if(dawn){const tip=[Math.cos(a+.48)*.145,y+.20,Math.sin(a+.48)*.145];branch([end[0]*.63,end[1]-.035,end[2]*.63],tip,.013,.004);}
  if(bare)branch(end,[end[0]+Math.cos(a+.6)*.064,end[1]+.085,end[2]+Math.sin(a+.6)*.064],.010,.003);
 }
 const shade=new T.Color(),foliage=(x:number,y:number,z:number,sx:number,sy:number,sz:number,i:number)=>{
  const geo=new T.IcosahedronGeometry(.15,1),pos=geo.attributes.position;
  for(let k=0;k<pos.count;k++){const a=pos.getX(k),b=pos.getY(k),c=pos.getZ(k),f=1+.13*Math.sin(a*43+b*37+c*53+i*2);pos.setXYZ(k,a*f,b*f,c*f);}
  geo.computeVertexNormals();add(canopy,geo,x,y,z,sx,sy,sz,undefined,shade.setHex(biome.crowns[i%3]));
 };
 if(!bare){
  if(conifer){for(let j=0;j<4;j++){const r=.20-j*.037,geo=new T.ConeGeometry(r,.26,11,2);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),f=1+.09*Math.sin(Math.atan2(z,x)*5+j);pos.setX(i,x*f);pos.setZ(i,z*f);}geo.computeVertexNormals();add(canopy,geo,0,.26+j*.107,0,biome.grove==='cypress'?.66:1,biome.grove==='cypress'?1.3:1,biome.grove==='cypress'?.66:1,undefined,shade.setHex(biome.crowns[j%3]));}}
  else if(formal){for(let j=0;j<3;j++)foliage(0,.29+j*.133,0,1.20-j*.23,.72,1.20-j*.23,j);}
  else if(dawn){DAWN_CROWNS.forEach(p=>foliage(p.x,p.y,p.z,p.sx,p.sy,p.sz,p.pigment));}
  else{for(let j=0;j<7;j++){const a=j*2.39996,r=j===0?0:.10+(j%3)*.023;foliage(Math.cos(a)*r,.39+(j%3)*.052,Math.sin(a)*r,biome.grove==='willow'?.72:1.04,biome.grove==='willow'?1.25:.82,.90,j);}}
 }
 // Small sculpted rock group and tufts: three shared leaf-like blades in one mesh.
 for(let i=0;i<3;i++){const a=i*2.4;const geo=new T.IcosahedronGeometry(.055+i*.009,0);add(ground,geo,Math.cos(a)*.051,.045,Math.sin(a)*.051,1.12,.73,.88);}
 const merge=(parts:T.BufferGeometry[])=>{const out=parts.length?mergeGeometries(parts,false):null;parts.forEach(p=>p.dispose());return out;};
 return {bark:merge(bark)!,canopy:merge(canopy),ground:merge(ground)!};
}
function scenery(root:T.Group,points:readonly {x:number;y:number}[],wood:T.Material,leaf:T.Material,stone:T.Material,art:BoardArt,sites:readonly ScenicSite[],biome:Biome,layout:ReturnType<typeof vegetationLayout>,round:number){
 const proto=groveGeometry(biome);
 if(round===1&&host)host.dataset.dawnBotany='ceremonial-oak-garden-v1';
 const trunks=new T.InstancedMesh(proto.bark,wood,layout.trees.length);
 const foliageMaterial=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.93});
 const crowns=proto.canopy?new T.InstancedMesh(proto.canopy,foliageMaterial,layout.trees.length):null;if(!crowns)foliageMaterial.dispose();
 const rocks=new T.InstancedMesh(proto.ground,stone,layout.understory.length);
 const tuftGeo=new T.BufferGeometry(),botany=botanicalMesh(botanicalForRound(round)),pigments=new Float32Array(botany.pigments.length*3),pigment=new T.Color();
 botany.pigments.forEach((c,i)=>pigment.setHex(c).toArray(pigments,i*3));tuftGeo.setAttribute('position',new T.Float32BufferAttribute(botany.positions,3));tuftGeo.setAttribute('color',new T.BufferAttribute(pigments,3));tuftGeo.computeVertexNormals();
 const tuftMaterial=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.94,side:T.DoubleSide});
 const tufts=new T.InstancedMesh(tuftGeo,tuftMaterial,layout.understory.length);
 const d=new T.Object3D(),color=new T.Color();
 const pose=(p:typeof layout.trees[number],scale:number,offset=0)=>{
  const pos=world(p.x,p.y),lift=scenicHeight(p.x,p.y,points,art.relief,sites)+.034+pageContour(p.x,p.y,points,sites);
  d.position.set(pos.x,lift+offset,pos.z);d.scale.setScalar(scale);d.rotation.set(0,p.angle,0);d.updateMatrix();
 };
 layout.trees.forEach((p,i)=>{pose(p,p.scale);trunks.setMatrixAt(i,d.matrix);if(crowns){crowns.setMatrixAt(i,d.matrix);crowns.setColorAt(i,color.setScalar(.78+p.variant*.11));}});
 layout.understory.forEach((p,i)=>{pose(p,p.scale*(p.variant===0?1.05:.65));rocks.setMatrixAt(i,d.matrix);rocks.setColorAt(i,color.setScalar(.72+p.variant*.14));pose(p,p.scale*(p.variant===1?1.25:.8),.025);tufts.setMatrixAt(i,d.matrix);tufts.setColorAt(i,color.setScalar(.82+p.variant*.09));});
 trunks.userData.popKind='trees';rocks.userData.popKind=tufts.userData.popKind='understory';trunks.castShadow=trunks.receiveShadow=true;if(crowns){crowns.userData.popKind='trees';crowns.castShadow=crowns.receiveShadow=true;root.add(crowns);}
 rocks.receiveShadow=tufts.receiveShadow=true;root.add(trunks,rocks,tufts);
 windProfile=dioramaWindForRound(round);if(!reducedMotion){registerWind(trunks,false);if(crowns)registerWind(crowns,false);registerWind(tufts,true);}
 return {trees:layout.trees.length,understory:layout.understory.length,batches:crowns?4:3,botanicalTriangles:botany.triangles};
}

function labelTexture(n:number,highlight:boolean){
 const key=n+':'+Number(highlight),cached=labelVariants.get(key);if(cached){labelCacheHits++;return cached;}
 const c=document.createElement('canvas');c.width=128;c.height=76;const x=c.getContext('2d')!;
 const g=x.createLinearGradient(0,4,0,72);g.addColorStop(0,highlight?'#fff1c8':'#36554b');g.addColorStop(.52,highlight?'#e6bb65':'#203a33');g.addColorStop(1,highlight?'#ba823e':'#101f1b');
 x.fillStyle='#080d0caa';x.beginPath();x.roundRect(4,8,120,65,17);x.fill();
 x.fillStyle=g;x.strokeStyle=highlight?'#fff2c4':'#c6a463';x.lineWidth=3.5;x.beginPath();x.roundRect(6,4,116,64,16);x.fill();x.stroke();
 x.strokeStyle=highlight?'#70451d99':'#e4c38166';x.lineWidth=1.2;x.beginPath();x.roundRect(11,9,106,54,11);x.stroke();
 x.fillStyle=highlight?'#6c431e':'#e9c988';for(const px of [16,112]){x.beginPath();x.moveTo(px,31);x.lineTo(px+3,36);x.lineTo(px,41);x.lineTo(px-3,36);x.fill();}
 x.fillStyle=highlight?'#21180f':'#fff6dc';x.font='bold 49px Georgia, serif';x.textAlign='center';x.textBaseline='middle';if(!highlight){x.shadowColor='#080c0a';x.shadowBlur=2;x.shadowOffsetY=1;}x.fillText(String(n),64,38);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=textureAnisotropy();labelVariants.set(key,tex);return tex;
}
function terrainTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d')!;x.fillStyle='#49604b';x.fillRect(0,0,256,256);let s=251;
 const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
 for(let i=0;i<12000;i++){x.fillStyle=['#7b80682b','#283f363b','#9e9a6f24'][i%3];x.fillRect(rnd()*256,rnd()*256,1+rnd()*4,1+rnd()*3);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,4);return tex;
}
function resetEncounterLight(){
 if(encounterRig){const r=encounterRig;r.fill.color.copy(r.fillColor);r.rim.color.copy(r.rimColor);r.fill.intensity=r.fillPower;r.rim.intensity=r.rimPower;}if(host)host.dataset.encounterLight='chapter-rest';
}
function stageEncounterLight(cue:Cue|undefined,settled:boolean,hold:number,remaining:number,dt:number){
 if(!encounterRig)return;if(reducedMotion||cameraMode==='overview'){resetEncounterLight();return;}
 const r=encounterRig,p=encounterLight(cue,settled,hold,remaining,cameraMode),t=lightBlend(dt);lightAccent.setHex(p.tint);
 r.fill.color.lerp(lightTarget.copy(r.fillColor).lerp(lightAccent,p.mix*.65),t);r.rim.color.lerp(lightTarget.copy(r.rimColor).lerp(lightAccent,p.mix),t);
 r.fill.intensity=T.MathUtils.lerp(r.fill.intensity,r.fillPower*p.fill,t);r.rim.intensity=T.MathUtils.lerp(r.rim.intensity,r.rimPower*p.rim,t);
 if(host&&host.dataset.encounterLight!==p.name)host.dataset.encounterLight=p.name;
}
let queuedDraw=0,drawRequests=0,mergedDraws=0;
const perfAudit=new RenderAudit();
let perfRecording=false,perfLastUI=-Infinity,perfSnapshot:Record<string,string|number>={};
let perfBegun=0,perfRecoveries=0;
document.addEventListener('visibilitychange',()=>perfAudit.interrupt());
export function startPerformanceAudit(){perfAudit.reset();perfSnapshot={};perfBegun=performance.now();perfRecoveries=0;perfRecording=true;perfLastUI=-Infinity;requestDraw();}
export function finishPerformanceAudit(){perfRecording=false;host?.querySelector('.perf-indicator')?.remove();return performanceReport();}
export function performanceReport(){
 const phases=perfAudit.summary(),lines=['SPIRALE 63 · Alpha 0.53.1','Diagnostica locale · '+Math.round((performance.now()-perfBegun)/1000)+' s',...Object.entries(perfSnapshot).map(([k,v])=>k+': '+v),'Ripristini WebGL: '+perfRecoveries,'','Cadenza dei render (non FPS del display); CPU = tempo JS + invio comandi, non tempo GPU.','Riposo: aggiornamento intenzionalmente limitato. Intervalli >1 s e pause esclusi.'];
 const names:Record<RenderPhase,string>={idle:'Riposo',camera:'Telecamera',journey:'Movimento',book:'Libro',grip:'Presa dadi',roll:'Rotolamento dadi',result:'Risultato dadi',update:'Aggiornamenti'};
 for(const p of phases)lines.push(names[p.phase]+': '+p.frames+' render; '+p.intervalSamples+' intervalli; Hz '+(p.renderHz??'n/d')+'; p95 intervallo '+(p.p95IntervalMs??'n/d')+' ms; CPU media '+(p.cpuMeanMs??'n/d')+' ms; CPU p95 '+(p.cpuP95Ms??'n/d')+' ms');
 return lines.join('\n');
}
function namesForPerfPhase(phase:RenderPhase){return ({idle:'riposo',camera:'camera',journey:'viaggio',book:'libro',grip:'presa',roll:'lancio',result:'risultato',update:'update'})[phase];}
function samplePerformance(start:number){
 if(!perfRecording||!renderer||!host)return;
 if(document.hidden||document.querySelector('.modal')){perfAudit.interrupt();return;}
 const phase:RenderPhase=diceFieldReframe?(turnStage==='grip'?'grip':turnStage==='result'?'result':'roll'):leafTurning?'book':animating?'journey':cameraMoving||touches.size?'camera':turnStage==='prep'?'idle':'update';
 const now=performance.now();perfAudit.record(phase,start,now-start);
 if(now-perfLastUI<500)return;perfLastUI=now;
 const buffer=renderer.getDrawingBufferSize(renderSize),info=renderer.info;
 perfSnapshot={'Profilo richiesto':requestedQuality,'Profilo attivo':host.dataset.boardQuality??requestedQuality,'Canvas':buffer.x+' × '+buffer.y,'DPR render':renderer.getPixelRatio(),'DPR dispositivo':devicePixelRatio||1,'Riflessi':host.dataset.boardEnvironment??'n/d','Draw call':info.render.calls,'Triangoli':info.render.triangles,'Texture GPU (numero)':info.memory.textures,'Geometrie GPU (numero)':info.memory.geometries,'Shadow pass':shadowPasses,'Render con ombre riutilizzate':shadowReuses,'Scene revision':revision,'Capitolo':source?.dataset.round??'n/d','Aggiornamenti accorpati':mergedDraws};
 let indicator=host.querySelector<HTMLElement>('.perf-indicator');if(!indicator){indicator=document.createElement('span');indicator.className='perf-indicator';indicator.setAttribute('aria-hidden','true');host.append(indicator);}
 const row=perfAudit.summary().find(p=>p.phase===phase);
 indicator.textContent='REC · '+namesForPerfPhase(phase)+' · '+(row?.renderHz??'—')+' Hz';
}

/** Merge asynchronous texture/resize notifications; active animation draws consume the pending request. */
function requestDraw(){
 if(!renderer||!scene||!camera||!host?.isConnected)return;drawRequests++;
 if(queuedDraw){mergedDraws++;return;}
 const stamp=revision;queuedDraw=requestAnimationFrame(()=>{queuedDraw=0;if(stamp!==revision||!host?.isConnected)return;draw();});
}
function draw(){if(queuedDraw){cancelAnimationFrame(queuedDraw);queuedDraw=0;mergedDraws++;}if(renderer&&scene&&camera){const auditStart=perfRecording?performance.now():0;updateWanderer();updateLivingMiniatures();updateNumbers();updateCelebration();const time=reducedMotion?0:windClock;for(const m of waterShaders){m.uniforms.time.value=time;camera.getWorldDirection(m.uniforms.viewDir.value).negate();}const refreshShadow=renderer.shadowMap.needsUpdate;renderer.render(scene,camera);samplePerformance(auditStart);if(refreshShadow)shadowPasses++;else shadowReuses++;if(host){host.dataset.shadowPolicy='caster-dirty-v1';host.dataset.shadowPasses=String(shadowPasses);host.dataset.shadowReuses=String(shadowReuses);host.dataset.framePolicy='coalesced-v1';host.dataset.drawRequests=String(drawRequests);host.dataset.mergedDraws=String(mergedDraws);}if(host&&!renderer.getContext().isContextLost()&&renderer.info.render.triangles>0){host.dataset.first3dFrame='true';scheduleReflection();}
 // Sample the renderer's actual counters after an existing render, not a second render or timer.
 const now=performance.now();if(host&&now-lastRenderAudit>=500){lastRenderAudit=now;const i=renderer.info;host.dataset.renderCalls=String(i.render.calls);host.dataset.renderTriangles=String(i.render.triangles);host.dataset.renderTextures=String(i.memory.textures);host.dataset.renderGeometries=String(i.memory.geometries);renderer.getDrawingBufferSize(renderSize);host.dataset.renderPixels=String(renderSize.x*renderSize.y);publishResourceAudit();}
}}
/** Existing articulated groups only: the base, position and heading are unchanged. */
function updateWanderer(){
 if(!pawnBody||!host||diceFieldReframe||leafTurning||document.hidden||document.querySelector('.modal'))return;
 const now=performance.now(),p=wandererPose({id:pawnId,time:now*.001,stride,moving:pawnMoving&&animating,hop:pawnHop,alpha:pawnAlpha,reaction:pawnReaction,reactionAge:pawnReactionAt<0?-1:(now-pawnReactionAt)*.001,landingAge:pawnLandingAt<0?-1:(now-pawnLandingAt)*.001,reduced:reducedMotion});
 pawnBody.rotation.x=p.bodyX;pawnBody.rotation.z=p.bodyZ;pawnBody.position.y=p.bodyY;
 for(let i=0;i<pawnLegs.length;i++){const leg=pawnLegs[i];leg.rotation.x=pawnId===1?0:p.leg*(i?1:-1);leg.rotation.z=pawnId===1?p.leg*(i?1:-1):0;}
 for(let i=0;i<pawnWings.length;i++)pawnWings[i].rotation.x=(i?1:-1)*p.wing;
 for(let i=0;i<pawnArms.length;i++){pawnArms[i].rotation.x=i?p.armRight:p.armLeft;pawnArms[i].rotation.z=(i?1:-1)*p.spread;}
 if(host.dataset.wandererPose!==p.mode)host.dataset.wandererPose=p.mode;
}
function resetWanderer(){pawnMoving=false;pawnHop=0;pawnAlpha=1;pawnReaction=null;pawnReactionAt=-1;pawnLandingAt=-1;}
/** Reuse the existing draw/atmosphere loop. Limit updates to nearby miniatures
 * (or an explicitly triggered reaction), with no separate animation scheduler. */
function updateLivingMiniatures(){
 if(!livingRigs.length||diceFieldReframe||leafTurning||document.hidden||cameraMoving||touches.size||document.querySelector('.modal'))return;
 const now=performance.now();if(!animating&&now-lastLiving<72)return;lastLiving=now;
 for(const r of livingRigs){
  const elapsed=r.reactionAt<0?-1:(now-r.reactionAt)/1000;
  if(r.kind==='gate'&&elapsed>=.52)r.open=true;
  const near=cameraMode!=='overview'&&Math.hypot(r.x-cameraX,r.y-cameraY)<170;
  const active=r.reactionAt>=0&&elapsed<.85;
  const rest=reducedMotion||(!near&&!active&&r.kind!=='gate');
  if(rest&&r.rested)continue;r.rested=rest;
  const pose=livingPose(r.kind,now*.001,r.phase,r.sign,elapsed,r.open,rest);
  r.part.rotation.set(pose.rx,pose.ry,pose.rz);r.part.position.y=r.restY+pose.y;r.part.scale.set(pose.scaleXZ,pose.scaleY,pose.scaleXZ);
 }
 if(host)host.dataset.livingTick=String(Math.floor(now));
}
function registerLiving(m:T.Group,n:number,p:{x:number;y:number},current:number){
 m.traverse(o=>{if(!(o instanceof T.Group)||!o.userData.livingPart)return;
  const kind=o.userData.livingPart as LivingPart,sign=Number(o.userData.livingSign??1),open=kind==='gate'&&current===n;
  const rig:LivingRig={cell:n,x:p.x,y:p.y,kind,part:o,sign,phase:n*.718+sign*.31,restY:o.position.y,reactionAt:-1,open,rested:false};
  if(open)o.rotation.y=livingPose(kind,0,0,sign,-1,true,true).ry;livingRigs.push(rig);
 });
}
function reactLiving(cell:number,cue:Cue){
 if(reducedMotion)return;const now=performance.now();
 let count=0;for(const r of livingRigs){if(r.cell!==cell||!landmarkResponds(r.kind,cue))continue;r.reactionAt=now;r.rested=false;count++;}
 if(host){host.dataset.landmarkReaction=cue;host.dataset.landmarkReactionParts=String(count);}
}
/** Small original raster particle stamps, shared by both reusable effect slots. */
function encounterStamp(kind:Motif){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d')!;
 x.translate(32,32);x.lineJoin='round';x.lineCap='round';x.fillStyle='#fff';x.strokeStyle='#fff';x.lineWidth=3;
 if(kind==='feather'){x.beginPath();x.moveTo(-17,25);x.quadraticCurveTo(-22,-7,8,-25);x.quadraticCurveTo(25,-17,13,3);x.quadraticCurveTo(4,17,-17,25);x.fill();x.globalCompositeOperation='destination-out';x.lineWidth=1.6;x.beginPath();x.moveTo(-17,25);x.quadraticCurveTo(-4,3,11,-18);for(let n=0;n<5;n++){x.moveTo(-11+n*4,13-n*5);x.lineTo(-16+n*4,1-n*4);}x.stroke();x.globalCompositeOperation='source-over';}
 else if(kind==='link'){x.beginPath();x.ellipse(0,0,10,23,-.52,0,Math.PI*2);x.lineWidth=5;x.stroke();}
 else if(kind==='ripple'){x.beginPath();x.ellipse(0,0,23,11,0,0,Math.PI*2);x.stroke();x.globalAlpha=.55;x.beginPath();x.ellipse(0,0,15,7,0,0,Math.PI*2);x.stroke();}
 else if(kind==='petal'){x.beginPath();x.moveTo(0,23);x.bezierCurveTo(-35,0,-13,-30,0,-14);x.bezierCurveTo(13,-30,35,0,0,23);x.fill();}
 else if(kind==='spirit'||kind==='ember'){const g=x.createRadialGradient(0,-4,1,0,0,28);g.addColorStop(0,'#fff');g.addColorStop(.28,'#ffffffbb');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(-32,-32,64,64);}
 else{x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?6:26;i?x.lineTo(Math.cos(a)*r,Math.sin(a)*r):x.moveTo(Math.cos(a)*r,Math.sin(a)*r);}x.closePath();x.fill();}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function createCelebration(root:T.Group){
 if(reducedMotion)return;
 for(let i=0;i<2;i++){
  const group=new T.Group();group.visible=false;root.add(group);
  const rings:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>[]=[];
  for(let n=0;n<2;n++){const ring=new T.Mesh(new T.TorusGeometry(.23,.012,6,36),new T.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.castShadow=false;group.add(ring);rings.push(ring);}
  const particles=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:1,depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending,vertexColors:false}),24);
  particles.frustumCulled=false;particles.castShadow=false;particles.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(particles);
  encounterSlots.push({group,rings,particles,elapsed:0,lifetime:1,cue:'step',cell:-1,art:ENCOUNTER_ART.step});
 }
}
const encounterDummy=new T.Object3D(),encounterColor=new T.Color(),encounterRotation=new T.Quaternion(),encounterZ=new T.Vector3(0,0,1);
function updateCelebration(){
 if(!camera)return;
 for(const slot of encounterSlots){
  if(!slot.group.visible)continue;
  const p=encounterProgress(slot.elapsed,slot.lifetime);
  if(p>=1){slot.group.visible=false;continue;}
  const art=slot.art;
  slot.rings.forEach((ring,i)=>{const k=encounterRing(slot.cue,i,p);ring.visible=k.visible;ring.scale.set(k.x,k.y,1);ring.rotation.z=k.angle;ring.position.y=k.height;ring.material.opacity=k.opacity;});
  for(let i=0;i<art.count;i++){
   const k=stagedParticle(slot.cue,i,p);encounterDummy.position.set(k.x,k.y,k.z);encounterDummy.scale.setScalar(k.size);encounterRotation.setFromAxisAngle(encounterZ,k.angle);encounterDummy.quaternion.copy(camera.quaternion).multiply(encounterRotation);encounterDummy.updateMatrix();slot.particles.setMatrixAt(i,encounterDummy.matrix);
  }
  slot.particles.material.opacity=Math.min(1,p*8,(1-p)*5);slot.particles.instanceMatrix.needsUpdate=true;
 }
}
export function celebrate(x:number,y:number,cue:Cue,cell=0,readingMs=900){
 reactLiving(cell,cue);if(cue!=='step'&&!reducedMotion){pawnReaction=cue;pawnReactionAt=performance.now();pawnMoving=false;}if(reducedMotion||!encounterSlots.length||cue==='step')return;
 const slot=encounterSlots[encounterCursor++%encounterSlots.length],art=ENCOUNTER_ART[cue];slot.art=art;
 let tex=encounterTextures.get(art.motif);if(!tex){tex=encounterStamp(art.motif);encounterTextures.set(art.motif,tex);}
 slot.particles.material.map=tex;slot.particles.material.needsUpdate=true;slot.particles.count=art.count;
 for(let i=0;i<art.count;i++)slot.particles.setColorAt(i,encounterColor.setHex(art.colors[i%2]));if(slot.particles.instanceColor)slot.particles.instanceColor.needsUpdate=true;
 slot.rings.forEach((ring,i)=>ring.material.color.setHex(art.colors[i]));
 slot.group.position.copy(world(x,y,.23));slot.elapsed=0;slot.lifetime=encounterLifetime(cue,readingMs);slot.cue=cue;slot.cell=cell;slot.group.visible=true;
 if(host){host.dataset.lastEncounter=cue;host.dataset.lastEncounterCell=String(cell);host.dataset.encounterStage=ENCOUNTER_STAGES[cue].name;}requestDraw();
}
function reliefMesh(points:readonly {x:number;y:number}[],art:BoardArt,material:T.MeshStandardMaterial,sites:readonly ScenicSite[],round:number){
 const geo=new T.PlaneGeometry(W+.44,H+.44,80,60);geo.rotateX(-Math.PI/2);
 const a=geo.attributes.position,colors=new Float32Array(a.count*3),grass=new T.Color(art.ground),paper=new T.Color(0xf1dfb5),worn=new T.Color(0xd5bc8a),color=new T.Color(),dawnGrass=new T.Color(0xa7ab72),dawnLimestone=new T.Color(0xd9c899),dawnGold=new T.Color(0xe4cf96);
 for(let i=0;i<a.count;i++){const x=a.getX(i)*40+260,y=a.getZ(i)*40+210,height=scenicHeight(x,y,points,art.relief,sites),tone=terrainTone(x,y,points,height),margin=parchmentWeight(x,y),gutter=Math.exp(-Math.pow((x-260)/7,2));a.setY(i,height+.034+pageContour(x,y,points,sites));color.copy(grass);if(round===1){const d=dawnGroundWeights(x,y,sites);color.lerp(dawnGrass,d.meadow*.28).lerp(dawnLimestone,d.clearing*.60).lerp(dawnGold,d.hero*.13);}color.lerp(worn,tone.wear*.27).lerp(paper,margin).multiplyScalar(tone.shade*(1-.18*gutter)).toArray(colors,i*3);}a.needsUpdate=true;geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();
 material.vertexColors=true;
 // Close the parchment perimeter down to the leaf block, including its curved corners.
 const group=new T.Group();group.add(mesh(geo,material));
 const perimeter:number[]=[];for(let i=0;i<=80;i++)perimeter.push(i);
 for(let j=1;j<=60;j++)perimeter.push(j*81+80);
 for(let i=79;i>=0;i--)perimeter.push(60*81+i);
 for(let j=59;j>=0;j--)perimeter.push(j*81);
 const sides:number[]=[];
 for(let i=0;i<perimeter.length-1;i++){const u=perimeter[i],v=perimeter[i+1],x=a.getX(u),y=a.getY(u),z=a.getZ(u),xx=a.getX(v),yy=a.getY(v),zz=a.getZ(v);sides.push(x,y,z,xx,yy,zz,xx,-.16,zz,x,y,z,xx,-.16,zz,x,-.16,z);}
 const skirt=new T.BufferGeometry();skirt.setAttribute('position',new T.Float32BufferAttribute(sides,3));skirt.computeVertexNormals();
 const edgeMaterial=mat(0xe0c99c,0,.92);edgeMaterial.side=T.DoubleSide;group.add(mesh(skirt,edgeMaterial));return group;
}
function artwork(url:string,stamp:number,onReady:()=>void){
 const cached=sceneTextures.get(url);if(cached)return cached;
 const tex=new T.Texture();sceneTextures.set(url,tex);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=textureAnisotropy();
 const ready=(im:HTMLImageElement)=>{if(stamp!==revision){tex.dispose();return;}tex.image=im;tex.needsUpdate=true;onReady();};
 const old=cachedImage(url);if(old?.complete&&old.naturalWidth)ready(old);else{
  const im=old??new Image();im.addEventListener('load',()=>ready(im),{once:true});if(!old){rememberImage(url,im);im.src=url;}
 }return tex;
}
function artDisc(group:T.Group,url:string,r:number,x:number,y:number,z:number,stamp:number,onReady:()=>void,paintedTile=false){
 const map=artwork(url,stamp,onReady);
 const m=paintedTile?new T.MeshStandardMaterial({map,roughness:.82,metalness:0,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.19,transparent:true,depthWrite:true}):new T.MeshBasicMaterial({map,transparent:true,opacity:1,depthWrite:true});
 const disc=mesh(new T.CircleGeometry(r,36),m,x,y,z);disc.rotation.x=-Math.PI/2;disc.castShadow=false;disc.receiveShadow=false;group.add(disc);return disc;
}
/** Subtle micro-roughness in linear data space; shared bump/roughness
 * texture for metal and ceramic, no additional geometry or render pass. */
function finishTexture(kind:'stone'|'wood'|'brass'|'roof'){
 const cached=finishPlates.get(kind);if(cached)return cached;
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d')!;
 let seed=kind==='stone'?137:kind==='wood'?529:kind==='brass'?881:713;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 x.fillStyle='#e2e2e2';x.fillRect(0,0,128,128);
 if(kind==='brass'){
  for(let i=0;i<220;i++){x.strokeStyle=i%3?'#67676724':'#ffffff65';x.lineWidth=.35+rnd()*.55;const y=rnd()*128,xx=rnd()*128;x.beginPath();x.moveTo(xx,y);x.lineTo(Math.min(128,xx+9+rnd()*40),y+(rnd()-.5)*.8);x.stroke();}
 }else{
  for(let i=0;i<54;i++){const px=rnd()*128,py=rnd()*128,r=3+rnd()*19,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,i%3?'#8a8a8a50':'#ffffff5a');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2);}
  if(kind==='roof')for(let j=0;j<7;j++){const y=9+j*18;x.fillStyle='#70707044';x.fillRect(0,y,128,1.3);x.fillStyle='#ffffff66';x.fillRect(0,y+1.3,128,.8);}
 }
 for(let i=0;i<1800;i++){x.fillStyle=i%2?'#5353531e':'#ffffff46';x.fillRect(rnd()*128,rnd()*128,kind==='brass'?2.4:1,1);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;finishPlates.set(kind,tex);return tex;
}
function surfaceRelief(m:T.MeshStandardMaterial,kind:'wood'|'stone'|'terrain',ground:string){
 if(kind!=='terrain')m.map=surfaceTexture(kind,ground); // terrain gets its painted folio immediately
 const bump=surfaceTexture(kind,ground,true);m.bumpMap=bump;m.bumpScale=kind==='terrain'?.035:kind==='wood'?.018:.028;if(kind!=='terrain')m.roughnessMap=finishTexture(kind);
}
// A handcrafted presentation stage: engraved brass trim, corner rosettes,
// a dark surrounding table and a soft pool of light beneath the physical atlas.
// Small, bespoke scenic compositions in terrain clearings. No extra gameplay tiles.
function poolRadius(a:number,r:number,seed:number){return r*(.88+.055*Math.sin(a*3+seed)+.035*Math.cos(a*5-seed));}
function basinShape(radius:number,seed:number){const shape=new T.Shape();for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,r=poolRadius(a,radius,seed),x=Math.cos(a)*r,y=Math.sin(a)*r;i===0?shape.moveTo(x,y):shape.lineTo(x,y);}shape.closePath();return shape;}
/** Lightweight analytic water: wave normals, view-dependent Fresnel, directional
 * glints and a shoreline. No reflection camera or screen-space sampling. */
function ripplingSurface(kind:ScenicSite['kind'],art:BoardArt,weather:AtmosphereArt,lighting:ChapterLighting,finish:MaterialFinish,surface:AtelierSurface){
 const colors=kind==='ember'?[0x301b18,0x9b3b20,0xffbf55]:kind==='moon'?[0x18283c,0x486488,0xb7d9e7]:[0x163d3f,0x477f76,0xc0e2d2];
 const m=new T.ShaderMaterial({
  uniforms:{depthTone:{value:surface.waterDepth},reflection:{value:surface.waterReflection},glintGain:{value:surface.waterGlint},time:{value:0},flow:{value:weather.waterFlow},shine:{value:weather.waterGlint},gloss:{value:finish.waterGloss},waveScale:{value:finish.waveScale},shoreWidth:{value:finish.shore},molten:{value:kind==='ember'?1:0},deep:{value:new T.Color(colors[0])},shallow:{value:new T.Color(colors[1])},glint:{value:new T.Color(colors[2])},lightTint:{value:new T.Color(cinematicRigForRound(CHAPTER_LIGHTING.indexOf(lighting)+1).keyTint)},skyTint:{value:new T.Color(cinematicRigForRound(CHAPTER_LIGHTING.indexOf(lighting)+1).skyTint)},lightDir:{value:new T.Vector3(...lighting.key).normalize()},viewDir:{value:new T.Vector3(0,1,0)}},
  vertexShader:`attribute vec2 basin;varying vec2 vP,vBasin;void main(){vP=position.xy;vBasin=basin;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 vP,vBasin;
   uniform float time,flow,shine,gloss,waveScale,shoreWidth,molten,depthTone,reflection,glintGain;
   uniform vec3 deep,shallow,glint,lightTint,skyTint,lightDir,viewDir;
   void main(){
    vec2 p=vP;float t=time*flow;
    float a=dot(p,vec2(19.,11.))*waveScale+t*1.5;
    float b=dot(p,vec2(11.,-23.))*waveScale-t*1.1;
    float c=dot(p,vec2(31.,27.))*waveScale+t*.72;
    float wave=.52*sin(a)+.32*sin(b)+.16*sin(c);
    vec2 slope=.043*cos(a)*vec2(.75,.43)+.028*cos(b)*vec2(.43,-.90)+.013*cos(c)*vec2(.76,.65);
    vec3 n=normalize(vec3(-slope.x,1.,slope.y)),v=normalize(viewDir),l=normalize(lightDir);
    float angle=atan(p.y,p.x+0.00001);
    float edgeR=vBasin.x*(.88+.055*sin(angle*3.+vBasin.y)+.035*cos(angle*5.-vBasin.y));
    float radial=length(p)/max(.001,edgeR);
    float bank=smoothstep(.57,1.,radial);
    float lip=smoothstep(1.-shoreWidth,1.,radial);
    float fresnel=.02+.98*pow(1.-clamp(dot(n,v),0.,1.),5.);
    float spec=pow(max(0.,dot(n,normalize(l+v))),mix(24.,84.,gloss));
    float ribbon=pow(max(0.,sin(c+sin(a)*1.6)),12.);
    float caustic=pow(max(0.,sin(a+b*.47)*sin(b-c*.36)),5.);
    float shallowness=clamp(.24+.14*wave+depthTone*bank,0.,1.);
    vec3 col=mix(deep,shallow,shallowness);
    col+=glint*caustic*.06*bank*(1.-lip);
    col=mix(col,skyTint,clamp(fresnel*reflection*gloss,0.,.48));
    col+=lightTint*spec*gloss*shine*glintGain+glint*ribbon*.055*shine;
    col=mix(col,deep,lip*.18);
    float fissure=1.-smoothstep(.035,.18,abs(sin(a*.81+sin(b)*1.4)));
    vec3 lava=mix(deep,shallow,clamp(.48+.29*wave+.18*bank,0.,1.))+glint*(fissure*.34+.10*caustic)*(1.-lip);
    lava=mix(lava,deep,lip*.65);
    gl_FragColor=vec4(mix(col,lava,molten),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,toneMapped:true
 });waterShaders.push(m);return m;
}
/** Sculpted sunrise sanctuary, entirely inside the original safe clearing.
 * All opaque architectural details are merged by existing material in compact(edge). */
function sculptDawnGate(edge:T.Group,r:number,stone:T.Material,brass:T.Material,accent:T.Material){
 const d=DAWN_GATE,y0=.07,base=(w:number,h:number,depth:number,y:number,z=0,m=stone)=>edge.add(mesh(new RoundedBoxGeometry(w*r,h*r,depth*r,2,.014*r),m,0,y0+y*r,z*r));
 base(d.baseWidth,.065,d.baseDepth,.04);base(.80,.045,.49,.095);base(.72,.04,.41,.138);base(.69,.018,.38,.167,0,brass);
 for(const sign of [-1,1]){
  const x=sign*d.columnX*r;
  const col=(m:T.Material,radius:number,h:number,y:number,top=radius)=>cylinder(edge,m,radius*r,h*r,x,y0+y*r,0,top*r);
  col(stone,.087,.047,.192);col(brass,.073,.018,.222);col(stone,.063,.029,.245);
  col(stone,d.shaftRadius,d.shaftTop-d.shaftBottom-.075,.423,.047);
  // Raised pale flutes catch the grazing morning light, without extra materials.
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const flute=cylinder(edge,stone,.007*r,.305*r,x+Math.cos(a)*.049*r,y0+.425*r,Math.sin(a)*.049*r,.006*r);flute.castShadow=true;}
  col(brass,.058,.018,.584);col(stone,.081,.037,.612);col(brass,.083,.012,.637);
  for(const z of [-1,1]){
   const jewel=mesh(new T.OctahedronGeometry(.025*r,0),brass,x,y0+.609*r,z*.083*r);jewel.scale.y=.7;edge.add(jewel);
  }
  // Twin low ceremonial markers beside the opening.
  const ox=sign*.393*r;
  box(edge,stone,.073*r,.045*r,.085*r,ox,y0+.18*r,.135*r);
  cylinder(edge,stone,.031*r,.145*r,ox,y0+.268*r,.135*r,.022*r);
  const finial=mesh(new T.OctahedronGeometry(.034*r,0),brass,ox,y0+.36*r,.135*r);finial.scale.y=1.35;edge.add(finial);
 }
 // Individually jointed arch stones; bevels catch highlights and read as carved masonry.
 for(const p of dawnArchStones()){
  const inner=d.archInner*r,outer=(d.archOuter+(p.keystone?.013:0))*r,shape=new T.Shape();
  shape.moveTo(Math.cos(p.start)*inner,Math.sin(p.start)*inner);
  shape.absarc(0,0,inner,p.start,p.end,false);
  shape.lineTo(Math.cos(p.end)*outer,Math.sin(p.end)*outer);
  shape.absarc(0,0,outer,p.end,p.start,true);shape.closePath();
  const geometry=new T.ExtrudeGeometry(shape,{depth:d.archDepth*r,bevelEnabled:true,bevelSize:.004*r,bevelThickness:.004*r,bevelSegments:1,curveSegments:5});
  edge.add(mesh(geometry,p.keystone?brass:stone,0,y0+d.archCenter*r,-d.archDepth*r/2));
 }
 for(const sign of [-1,1]){
  // Two thin rings frame the stone arch front and back.
  const trim=mesh(new T.TorusGeometry((d.archOuter-.016)*r,.008*r,6,40,Math.PI),brass,0,y0+d.archCenter*r,sign*(d.archDepth/2+.007)*r);edge.add(trim);
 }
 // Solid enamel medallion and radial brass crest; no billboard or additional light.
 const sunY=y0+d.rosetteY*r,crestZ=d.crestDepth*r;
 // A stone saddle and brass backing keep the crest visibly attached, with the enamel clear of the arch face.
 base(.135,.070,.145,.934,0,stone);
 const backing=mesh(new T.CylinderGeometry(.083*r,.083*r,.034*r,24),brass,0,sunY,crestZ-.016*r);backing.rotation.x=Math.PI/2;edge.add(backing);
 const disk=mesh(new T.CylinderGeometry(.065*r,.065*r,.023*r,24),accent,0,sunY,crestZ);disk.rotation.x=Math.PI/2;edge.add(disk);
 const halo=mesh(new T.TorusGeometry(.074*r,.012*r,8,36),brass,0,sunY,crestZ+.012*r);edge.add(halo);
 for(const ray of dawnRosetteRays()){
  const radius=.073+ray.length/2,beam=mesh(new T.ConeGeometry(.012*r,ray.length*r,5),brass,Math.cos(ray.angle)*radius*r,sunY+Math.sin(ray.angle)*radius*r,crestZ);beam.rotation.z=ray.angle-Math.PI/2;edge.add(beam);
 }
 if(host){host.dataset.dawnHero='sun-sanctuary-v1';host.dataset.dawnArchStones=String(d.archStones);host.dataset.dawnRosetteRays=String(d.rosetteRays);host.dataset.dawnHeroParts=String(edge.children.length);}
}
/** Ivory mosaic on the original courtyard plane. One material/texture, no shader pass. */
function dawnCourtTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d')!;
 x.fillStyle='#d5bc8b';x.fillRect(0,0,512,512);x.translate(256,256);
 const rad=246,ring=(r:number,color:string,width:number)=>{x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.strokeStyle=color;x.lineWidth=width;x.stroke();};
 for(const s of dawnCourtSegments()){x.beginPath();x.arc(0,0,rad,s.start+.006,s.end-.006);x.arc(0,0,rad*.48,s.end-.006,s.start+.006,true);x.closePath();x.fillStyle=s.accent?'#b79861':Math.round(s.start*100)%2?'#e7d4a9':'#eeddb7';x.fill();x.strokeStyle='#a48c60';x.lineWidth=1.5;x.stroke();}
 x.fillStyle='#efe0b9';x.beginPath();x.arc(0,0,rad*.48,0,Math.PI*2);x.fill();ring(rad*.94,'#876a3f',3);ring(rad*.88,'#f8e6b7',4);ring(rad*.48,'#9b7945',4);ring(rad*.39,'#c09a55',2);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;x.save();x.rotate(a);x.fillStyle=i%3?'#ac8c55':'#866640';x.beginPath();x.moveTo(0,-rad*.36);x.lineTo(-8,-rad*.18);x.lineTo(0,-rad*.13);x.lineTo(8,-rad*.18);x.closePath();x.fill();x.restore();}
 x.fillStyle='#b38d4c';x.beginPath();x.arc(0,0,rad*.10,0,Math.PI*2);x.fill();
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=textureAnisotropy();return map;
}
function scenicVignettes(root:T.Group,sites:readonly ScenicSite[],art:BoardArt,stone:T.Material,leaf:T.Material,brass:T.Material,biome:Biome,weather:AtmosphereArt,lighting:ChapterLighting,finish:MaterialFinish,surface:AtelierSurface,round:number){
 if(!sites.length)return;const reeds=mat(art.leaf,0,.92),bloom=mat(art.accent,.1,.57);
 const water=ripplingSurface(sites[0].kind,art,weather,lighting,finish,surface);
 const dawnCourt=round===1?new T.MeshStandardMaterial({map:dawnCourtTexture(),roughness:.82,metalness:.02}):null;
 for(const site of sites){
  const g=new T.Group();g.userData.popKind='scenery';g.userData.popIndex=sites.indexOf(site);g.userData.popCount=sites.length;g.position.copy(world(site.x,site.y));root.add(g);const r=site.radius/40,seed=site.seed*.001;
  const heroCourt=!!dawnCourt&&site===sites[0];
  const bank=mesh(heroCourt?new T.CircleGeometry(r,64):new T.ShapeGeometry(basinShape(r,seed),24),stone,0,.051,0);bank.rotation.x=-Math.PI/2;bank.castShadow=false;g.add(bank);
  if(dawnCourt&&site===sites[0]){const court=mesh(new T.CircleGeometry(r*DAWN_COURT.outer,64),dawnCourt,0,.063,0);court.rotation.x=-Math.PI/2;court.castShadow=false;g.add(court);if(host)host.dataset.dawnGround='radial-ivory-court-v1';}
  else{const waterRadius=r*.84,waterGeo=new T.ShapeGeometry(basinShape(waterRadius,seed),24),basin=new Float32Array(waterGeo.attributes.position.count*2);for(let i=0;i<basin.length;i+=2){basin[i]=waterRadius;basin[i+1]=seed;}waterGeo.setAttribute('basin',new T.BufferAttribute(basin,2));const surface=mesh(waterGeo,water,0,.062,0);surface.rotation.x=-Math.PI/2;surface.castShadow=false;surface.receiveShadow=false;g.add(surface);}
  const edge=new T.Group();
  if(heroCourt){
   // Replace the rocky shoreline at the main sanctuary with dressed masonry and low planting at the sides.
   for(const p of dawnCourtCoping()){const x=Math.cos(p.angle)*p.radius*r,z=Math.sin(p.angle)*p.radius*r;const curb=mesh(new RoundedBoxGeometry(.205*r,.078*r,.105*r,1,.012*r),stone,x,.085,z);curb.rotation.y=Math.PI/2-p.angle;edge.add(curb);}
   for(const sign of [-1,1])for(const offset of [-.24,0,.24]){const x=sign*.74*r,z=offset*r;const planter=mesh(new T.CylinderGeometry(.060*r,.045*r,.044*r,8),brass,x,.090,z);edge.add(planter);const plant=sphere(edge,leaf,.055*r,x,.125,z,1,.55,1);plant.rotation.y=offset;}
  }else for(let i=0;i<18;i++){
   const a=i/18*Math.PI*2,rr=poolRadius(a,r*.93,seed),x=Math.cos(a)*rr,z=-Math.sin(a)*rr;
   const rock=mesh(new T.IcosahedronGeometry(.075+(i%3)*.016,1),stone,x,.085,z);rock.scale.set(1.25,.62,.86);rock.rotation.y=a;edge.add(rock);
   if(i%4===0){
    for(let j=0;j<3;j++){const h=.13+.04*j;const reed=cylinder(edge,reeds,.011,h,x+(j-1)*.025,.095+h/2,z+.025*j,.003);reed.rotation.z=(j-1)*.18;}
    sphere(edge,site.kind==='ember'?bloom:leaf,.045,x,.12,z,.95,.45,1.1);
   }
  }
  // A different architectural or botanical centerpiece for each chapter.
  const scale=Math.min(1,r/.68);
  if(site===sites[0]){
   const palette={stone,brass,leaf,accent:bloom},vista=vistaForRound(round);
   if(round===1)sculptDawnGate(edge,r,stone,brass,bloom);else for(const p of vista.parts){const m=palette[p.material],x=p.x*r,y=.07+p.y*r,z=p.z*r;
    if(p.shape==='box')box(edge,m,p.w*r,p.h*r,p.d*r,x,y,z);
    else if(p.shape==='column')cylinder(edge,m,p.w*r/2,p.h*r,x,y,z);
    else{const gem=mesh(new T.OctahedronGeometry(1,0),m,x,y,z);gem.scale.set(p.w*r/2,p.h*r/2,p.d*r/2);
     if(p.material==='accent'&&!windOrnament&&!reducedMotion){windOrnament=gem;gem.castShadow=false;g.add(gem);}else edge.add(gem);}
   }
  }else switch(biome.feature){
   case 'sun-reeds':
    // Alba dorata's secondary sun court: concentric stone and brass bands, six reed offerings.
    cylinder(edge,stone,.22*scale,.045,0,.088,0);torus(edge,brass,.19*scale,.009,0,.118,0);cylinder(edge,leaf,.15*scale,.025,0,.121,0);
    for(let i=0;i<6;i++){const a=i*Math.PI/3+seed,x=Math.cos(a)*r*.43,z=Math.sin(a)*r*.43;const stalk=cylinder(edge,reeds,.012,.16*scale,x,.14,z,.004);stalk.rotation.z=Math.sin(a)*.16;sphere(edge,brass,.028*scale,x,.225,z,.8,1.3,.8);}
    break;
   case 'fountain':
    cylinder(edge,stone,.17*scale,.055,0,.088,0);torus(edge,brass,.15*scale,.012,0,.118,0);
    cylinder(edge,stone,.047*scale,.17*scale,0,.17,0,.037*scale);cylinder(edge,brass,.105*scale,.026,0,.26*scale+.04,0);
    sphere(edge,bloom,.032*scale,0,.31*scale+.04,0,1,.65,1);
    break;
   case 'lilies':
    for(let i=0;i<4;i++){const a=i*2.4+seed,px=Math.cos(a)*r*.46,pz=Math.sin(a)*r*.46;const lily=cylinder(edge,leaf,.055,.012,px,.075,pz);lily.scale.z=.8;if(i%2===0){for(let j=0;j<5;j++){const ang=j*Math.PI*2/5;sphere(edge,bloom,.021,px+Math.cos(ang)*.024,.091,pz+Math.sin(ang)*.024,1,.45,1);}sphere(edge,brass,.012,px,.105,pz);}}
    break;
   case 'leaf-islet':
    cylinder(edge,stone,.17*scale,.043,0,.085,0);cylinder(edge,reeds,.14*scale,.022,0,.116,0);
    for(let j=0;j<7;j++){const a=j*2.4+seed,rr=.095*scale*Math.sqrt((j+1)/7);const fallen=sphere(edge,j%2?bloom:leaf,.042*scale,Math.cos(a)*rr,.14,Math.sin(a)*rr,1.3,.20,.63);fallen.rotation.y=a;}
    break;
   case 'standing-stones':
    for(let j=0;j<5;j++){const a=j*2*Math.PI/5+seed,x=Math.cos(a)*r*.39,z=Math.sin(a)*r*.39;const slab=box(edge,stone,.075*scale,.22*scale,.085*scale,x,.075+.11*scale,z);slab.rotation.y=a;slab.rotation.z=(j%3-1)*.07;box(edge,brass,.043*scale,.011,.014,x,.075+.19*scale,z+.04*scale);}
    break;
   case 'embers':
    for(let i=0;i<3;i++){const a=i*2.1;const crystal=mesh(new T.OctahedronGeometry(.07*scale,0),bloom,Math.cos(a)*r*.42,.13,Math.sin(a)*r*.42);crystal.scale.y=1.5;edge.add(crystal);}
    break;
   case 'moon-dial':
    cylinder(edge,stone,.16*scale,.04,0,.086,0);torus(edge,brass,.13*scale,.009,0,.116,0);
    for(let j=0;j<8;j++){const a=j*Math.PI/4;const mark=box(edge,brass,.032*scale,.012,.015,Math.cos(a)*.11*scale,.12,Math.sin(a)*.11*scale);mark.rotation.y=-a;}
    const gnomon=mesh(new T.ConeGeometry(.034*scale,.13*scale,5),bloom,0,.12+.065*scale,0);gnomon.rotation.z=.24;edge.add(gnomon);
    break;
   case 'star-sanctuary':
    cylinder(edge,stone,.18*scale,.045,0,.085,0);torus(edge,brass,.14*scale,.009,0,.118,0);
    for(let j=0;j<4;j++){const a=j*Math.PI/2+Math.PI/4,x=Math.cos(a)*.125*scale,z=Math.sin(a)*.125*scale;cylinder(edge,stone,.022*scale,.18*scale,x,.12+.09*scale,z);sphere(edge,brass,.024*scale,x,.12+.19*scale,z);}
    const star=mesh(new T.OctahedronGeometry(.075*scale,0),bloom,0,.12+.16*scale,0);star.scale.y=1.35;edge.add(star);
    break;
  }
  const finished=compact(edge);g.add(finished);
  if(heroCourt&&host){let triangles=0,batches=0;finished.traverse(o=>{if(o instanceof T.Mesh){batches++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});host.dataset.dawnPolish='carved-court-v1';host.dataset.dawnCoping=String(dawnCourtCoping().length);host.dataset.dawnHeroBatches=String(batches);host.dataset.dawnHeroTriangles=String(triangles);}
 }
}
function roadMesh(root:T.Group,route:readonly {x:number;y:number}[],stone:T.Material,dark:T.Material,art:BoardArt){
 const stones=roadStones(route),count=stones.length;
 const foundation=new T.InstancedMesh(new T.BoxGeometry(1,.08,.51),dark,count);
 const paving=new T.InstancedMesh(new RoundedBoxGeometry(1,.085,.198,1,.021),stone,count*2);
 const curbs=new T.InstancedMesh(new RoundedBoxGeometry(1,.10,.045,1,.014),stone,count*2);
 const obj=new T.Object3D(),color=new T.Color();
 stones.forEach((s,i)=>{
  const p=world(s.x,s.y),len=s.length/40,dx=-Math.sin(s.angle),dz=Math.cos(s.angle);
  obj.rotation.set(0,-s.angle,0);obj.position.set(p.x,.056,p.z);obj.scale.set(len*1.12,1,1);obj.updateMatrix();foundation.setMatrixAt(i,obj.matrix);
  for(let j=0;j<2;j++){const sign=j?1:-1;obj.position.set(p.x+dx*sign*.104,.125+Math.abs(s.variation)*.009,p.z+dz*sign*.104);obj.scale.set(Math.max(.05,len-.017),1,1);obj.updateMatrix();paving.setMatrixAt(i*2+j,obj.matrix);paving.setColorAt(i*2+j,color.setHex(j?0xf0e2ca:0xd7c9b0).lerp(new T.Color(art.rock),.18).multiplyScalar(.82+.22*Math.abs(s.variation)));
   obj.position.set(p.x+dx*sign*.237,.132,p.z+dz*sign*.237);obj.scale.set(len*.96,1,1);obj.updateMatrix();curbs.setMatrixAt(i*2+j,obj.matrix);curbs.setColorAt(i*2+j,color.setHex(art.rock).lerp(new T.Color(0xffffff),.55));
  }
 });
 foundation.userData.popKind=paving.userData.popKind=curbs.userData.popKind='road';foundation.userData.popStride=1;paving.userData.popStride=curbs.userData.popStride=2;foundation.receiveShadow=paving.receiveShadow=curbs.receiveShadow=true;paving.castShadow=curbs.castShadow=true;root.add(foundation,paving,curbs);
 return count;
}
function auraTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d')!,g=x.createRadialGradient(64,64,5,64,64,63);
 g.addColorStop(0,'#ffffff08');g.addColorStop(.34,'#ffffff10');g.addColorStop(.53,'#ffffffa0');g.addColorStop(.68,'#ffffff48');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
function groundAura(root:T.Group,m:T.MeshBasicMaterial,x:number,y:number,r:number){
 const p=world(x,y,.185),g=mesh(new T.PlaneGeometry(r*2,r*2),m,p.x,p.y,p.z);g.rotation.x=-Math.PI/2;g.castShadow=false;g.receiveShadow=false;g.renderOrder=2;root.add(g);glowMeshes.push(g);return g;
}
function characterBody(id:number,stone:T.Material,brass:T.Material,dark:T.Material,ground:number){
 const finish=silhouetteFinish(id,ground),g=new T.Group(),cloak=mat(finish.cloak,finish.metalness,finish.roughness);
 const leather=mat(finish.leather,0,.78),skin=mat(0xc5a17e,0,.75),linen=mat(finish.cloth,id===1?.06:0,id===1?.43:.82),steel=mat(finish.steel,.56,.42);
 const design=miniatureDesign(id),palette={leather,skin,linen,steel,cloak,brass,dark};
 const addDetail=(target:T.Group,part:'body'|'left'|'right')=>{
  for(const d of design.details){if(d.part!==part)continue;const [x,y,z]=d.position,[w,h,depth]=d.size;
   const o=d.shape==='box'?box(target,palette[d.material],w,h,depth,x,y,z):sphere(target,palette[d.material],1,x,y,z,w*.5,h*.5,depth*.5);
   o.rotation.z=d.rz;
  }
 };
 if(id===1){
  sphere(g,linen,.19,-.045,.43,0,1.12,.73,.85);const tail=sphere(g,linen,.089,-.213,.475,0,1.18,.38,.72);tail.rotation.z=.39;
  tube(g,linen,[[.045,.44,0],[.15,.53,0],[.12,.68,0],[.16,.73,0]],.064);
  sphere(g,linen,.083,.19,.74,0,1.05,.82,.82);sphere(g,brass,.05,.285,.72,0,1.5,.4,.7);
  for(const z of [-.125,.125]){sphere(g,dark,.012,.20,.759,z*.48);}
  torus(g,cloak,.069,.015,.11,.61,0);sphere(g,brass,.023,.163,.605,0,.6,1,.85);addDetail(g,'body');compact(g);
  for(const z of [-.125,.125]){const wing=new T.Group();const v=sphere(wing,linen,.13,-.035,0,0,1.32,.42,.42);v.rotation.z=.24;for(let j=0;j<4;j++){const plume=sphere(wing,linen,.071,-.055-j*.025,-.012+j*.013,Math.sign(z)*.028,1.12,.22,.33);plume.rotation.z=.28+j*.10;}compact(wing);wing.position.set(-.05,.46,z);g.add(wing);pawnWings.push(wing);}
  for(const z of [-.058,.058]){const leg=new T.Group();cylinder(leg,brass,.021,.12,0,-.045,0);sphere(leg,brass,.049,.033,-.10,0,1.18,.24,.77);compact(leg);leg.position.set(-.015,.355,z);g.add(leg);pawnLegs.push(leg);}return g;
 }
 const coat=cylinder(g,cloak,id===5?.177:.151,.25,0,.443,0,.105);coat.rotation.y=.18;sphere(g,cloak,.105,0,.563,0,1.20,.62,.80);
 cylinder(g,leather,.108,.043,0,.52,0);box(g,brass,.057,.044,.024,0,.52,.109);
 cylinder(g,linen,.062,.032,0,.620,0);sphere(g,skin,.081,0,.684,0,.86,1.05,.86);sphere(g,skin,.02,0,.677,.072,1,.75,1.2);
 const arms:T.Group[]=[];for(const sign of [-1,1]){const arm=new T.Group();sphere(arm,cloak,.050,0,-.04,0,.78,1.45,.84);cylinder(arm,id===3?steel:leather,.034,.027,0,-.105,0);sphere(arm,skin,.029,0,-.133,.018,.8,1,.88);arms.push(arm);}const left=arms[0],right=arms[1];
 for(const x of [-.028,.028])sphere(g,dark,.009,x,.695,.063);if(id!==5){sphere(g,leather,.078,0,.726,-.025,.91,.65,.82);for(let i=0;i<3;i++)sphere(g,brass,.009,0,.445+i*.028,.124);}
 if(id===2){ // Baro: broad hat, plume and a marked die.
  cylinder(g,leather,.166,.024,0,.753,0);cylinder(g,cloak,.093,.09,0,.80,0,.072);torus(g,brass,.083,.012,0,.773,0);
  const feather=sphere(g,linen,.048,-.10,.86,-.015,.4,2.1,.4);feather.rotation.z=.45;
  const die=box(right,linen,.073,.073,.073,.008,-.15,.067);die.rotation.y=.36;sphere(right,brass,.012,.008,-.111,.067,1,.23,1);
 }else if(id===3){ // Galeotto: prisoner's linen, cuffs and iron chain.
  for(let i=0;i<3;i++)torus(g,linen,.13-i*.009,.019,0,.40+i*.063,0);
  cylinder(g,steel,.086,.055,0,.75,0);for(const arm of arms)torus(arm,steel,.035,.009,0,-.12,0);
  for(let j=0;j<4;j++){const link=torus(left,steel,.025,.007,0,-.154-j*.034,.026);link.rotation.x=j%2?Math.PI/2:0;}
 }else if(id===4){ // Mastro Artigiano: apron, cap and hammer.
  box(g,leather,.17,.22,.025,0,.42,.129);box(g,linen,.102,.056,.016,0,.405,.148);for(const x of [-.049,.049])box(g,brass,.012,.112,.014,x,.542,.097);cylinder(g,linen,.11,.04,0,.754,0);sphere(g,cloak,.083,0,.77,0,1,.55,1);
  box(right,leather,.026,.228,.027,.02,-.071,.048);box(right,steel,.118,.053,.062,.02,.032,.048);box(right,brass,.025,.051,.064,.02,.032,.048);
 }else if(id===5){ // Becchino: hood, lantern and spade.
  sphere(g,cloak,.118,0,.71,-.029,1,1.15,.94);sphere(g,skin,.059,0,.69,.062,.76,1,.55);
  sphere(g,cloak,.154,0,.506,-.052,1.05,1.08,.56);box(right,leather,.023,.42,.023,.014,-.085,.024);const spade=box(right,steel,.091,.115,.024,.014,-.27,.024);spade.rotation.z=.07;
  box(left,brass,.076,.019,.071,0,-.155,.03);box(left,brass,.076,.019,.071,0,-.236,.03);box(left,new T.MeshStandardMaterial({color:0xffc56c,metalness:.05,roughness:.4,emissive:0xc87827,emissiveIntensity:.42}),.049,.070,.050,0,-.195,.03);for(const x of [-.032,.032])for(const z of [.002,.058])box(left,brass,.009,.08,.009,x,-.195,z);
 }else{ // Alchimista: cowl, vial and travelling satchel.
  const hat=mesh(new T.ConeGeometry(.135,.16,18),cloak,0,.81,-.015);hat.rotation.z=-.13;g.add(hat);cylinder(g,brass,.128,.021,0,.748,0);
  box(g,leather,.115,.13,.065,-.145,.40,-.05);const glass=new T.MeshStandardMaterial({color:0x62bda6,metalness:.12,roughness:.22,emissive:0x287a61,emissiveIntensity:.22});
  sphere(right,glass,.056,0,-.148,.059,.78,1.08,.78);cylinder(right,glass,.021,.057,0,-.081,.059);cylinder(right,brass,.024,.018,0,-.047,.059);
 }
 addDetail(g,'body');addDetail(left,'left');addDetail(right,'right');compact(g);arms.forEach((arm,i)=>{compact(arm);arm.position.set((i?1:-1)*.117,.578,0);arm.rotation.z=(i?1:-1)*.23;g.add(arm);pawnArms.push(arm);});for(const x of [-.069,.069]){const leg=new T.Group();cylinder(leg,leather,.038,.11,0,-.047,0,.044);sphere(leg,dark,.056,0,-.108,.033,.81,.45,1.28);compact(leg);leg.position.set(x,.38,.025);g.add(leg);pawnLegs.push(leg);}return g;
}
/** An open, bound atlas. Two leaf stacks, curved spine, leather boards, gilded edges.
 * The upper parchment is the same terrain mesh that supports the unmodified route. */
/** Inked folios, laid paper and leather tooling, baked into existing surfaces. */
function codexPaper(art:BoardArt,round:number,points:readonly {x:number;y:number}[],plants:ReturnType<typeof vegetationLayout>,light:ChapterLighting,painting?:HTMLImageElement,sites:readonly ScenicSite[]=[]){
 const c=document.createElement('canvas');c.width=1024;c.height=832;const x=c.getContext('2d')!;
 const w=c.width,h=c.height,identity=identityForRound(round),ink=identity.ink,gold=identity.metal;
 const paperWash=x.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,w*.65);paperWash.addColorStop(0,identity.paper);paperWash.addColorStop(1,identity.edge);x.fillStyle=paperWash;x.fillRect(0,0,w,h);
 // Existing painted chapter plate: crop the central ground, avoiding the horizon.
 if(painting?.naturalWidth){
  const inset=46,layer=document.createElement('canvas');layer.width=w;layer.height=h;const brush=layer.getContext('2d')!;
  const sx=painting.naturalWidth*.12,sy=painting.naturalHeight*.22,sw=painting.naturalWidth*.76,sh=painting.naturalHeight*.65;
  brush.drawImage(painting,sx,sy,sw,sh,inset,inset,w-2*inset,h-2*inset);
  brush.globalCompositeOperation='destination-in';
  const mask=brush.createRadialGradient(w/2,h/2,h*.28,w/2,h/2,w*.56);
  mask.addColorStop(0,'#fff');mask.addColorStop(.60,'#fff');mask.addColorStop(1,'#ffffff00');
  brush.fillStyle=mask;brush.fillRect(0,0,w,h);
  brush.globalCompositeOperation='source-over';x.save();x.globalAlpha=.60;x.drawImage(layer,0,0);x.restore();
 }
 // Alba dorata: painted limestone aprons and low contrast meadow paths, baked into the folio.
 if(round===1){for(const [i,s] of sites.entries()){const uv=folioUV(s.x,s.y),rx=s.radius*w/537.6,ry=s.radius*h/437.6;x.save();x.translate(uv.u*w,uv.v*h);x.scale(rx,ry);const grad=x.createRadialGradient(0,0,.48,0,0,1.28);grad.addColorStop(0,i===0?'#ead9afbb':'#e5d6aa88');grad.addColorStop(.76,'#d4c08a44');grad.addColorStop(1,'#c3ab7500');x.fillStyle=grad;x.fillRect(-1.3,-1.3,2.6,2.6);x.strokeStyle='#aa8b5430';x.lineWidth=.024;for(const rr of [.94,1.04]){x.beginPath();x.arc(0,0,rr,0,Math.PI*2);x.stroke();}x.restore();}}
 // A restrained wash beneath each clearing ties the painted page to its miniature.
 const composition=compositionForRound(round);for(let i=0;i<sites.length;i++){
  const site=sites[i],uv=folioUV(site.x,site.y),radius=site.radius*w/537.6*1.35,cx=uv.u*w,cy=uv.v*h;
  const halo=x.createRadialGradient(cx,cy,radius*.14,cx,cy,radius);halo.addColorStop(0,composition.tint+(i===0?'32':'1c'));halo.addColorStop(.58,composition.tint+'18');halo.addColorStop(1,composition.tint+'00');x.fillStyle=halo;x.fillRect(cx-radius,cy-radius,radius*2,radius*2);
 }
 let seed=round*149+917;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<120;i++){const px=rnd()*w,py=rnd()*h,r=12+rnd()*72,grad=x.createRadialGradient(px,py,0,px,py,r);grad.addColorStop(0,i%3?'#ac8f5d14':'#ffffff65');grad.addColorStop(1,'#ffffff00');x.fillStyle=grad;x.fillRect(px-r,py-r,r*2,r*2);}
 for(let i=0;i<6400;i++){x.fillStyle=i%3?'#775b3211':'#ffffff70';x.fillRect(rnd()*w,rnd()*h,.5+rnd()*2.2,.4+rnd()*1.1);}
 // Long laid-paper fibres are low contrast, baked into the same folio map.
 for(let i=0;i<720;i++){const px=rnd()*w,py=rnd()*h;x.strokeStyle=i%3?'#7b654810':'#fffdf52c';x.lineWidth=.35+rnd()*.4;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+2,py+4,px+(rnd()-.5)*5,py+5+rnd()*10);x.stroke();}
 const gutter=x.createLinearGradient(w/2-24,0,w/2+24,0);gutter.addColorStop(0,'#705a3500');gutter.addColorStop(.5,'#72553955');gutter.addColorStop(1,'#705a3500');x.fillStyle=gutter;x.fillRect(w/2-24,0,48,h);
 // Bake subtle contact occlusion into the existing map: no extra meshes, shadow maps or render pass.
 const shade=(px:number,py:number,r:number,strength:number)=>{
  const uv=folioUV(px,py),cx=uv.u*w,cy=uv.v*h,rx=r*w/537.6,ry=r*h/437.6;
  x.save();x.translate(cx,cy);x.scale(rx,ry);
  const g=x.createRadialGradient(0,0,.10,0,0,1);g.addColorStop(0,'rgba(39,30,19,'+strength.toFixed(3)+')');g.addColorStop(.45,'rgba(39,30,19,'+(strength*.67).toFixed(3)+')');g.addColorStop(1,'rgba(39,30,19,0)');
  x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore();
 };
 const contact=(px:number,py:number,r:number,strength:number)=>{for(const lobe of contactLobes(r,strength,light.key))shade(px+lobe.x,py+lobe.y,lobe.radius,lobe.strength);};
 for(const point of points)contact(point.x,point.y,14,light.contact*.72);
 for(const tree of plants.trees)contact(tree.x,tree.y,tree.radius*1.22,light.contact);
 for(const tuft of plants.understory)shade(tuft.x,tuft.y,tuft.radius*1.4,light.contact*.45);
 // Each ornament remains in the outer folio margin, off the playable tiles.
 x.strokeStyle=gold;x.lineWidth=1.6;x.strokeRect(13,13,w-26,h-26);x.lineWidth=.8;x.strokeRect(19,19,w-38,h-38);
 for(const sx of [-1,1])for(const sy of [-1,1]){
  x.save();x.translate(sx<0?27:w-27,sy<0?27:h-27);x.scale(-sx,-sy);
  x.strokeStyle=ink;x.lineWidth=1.4;x.beginPath();x.moveTo(0,45);x.bezierCurveTo(0,10,9,0,46,0);x.moveTo(0,30);x.quadraticCurveTo(22,25,26,0);x.moveTo(9,9);x.bezierCurveTo(42,4,36,32,14,19);x.stroke();
  x.translate(23,23);x.scale(1.7,1.7);x.strokeStyle=gold;x.lineWidth=.85;engraveChapter(x,identity.motif);x.restore();
 }
 // Folio typography and chapter-specific bookplate, positioned above/below the route.
 const roman=['I','II','III','IV','V','VI','VII','VIII'][Math.max(0,Math.min(7,round-1))]??'I';
 x.textAlign='center';x.textBaseline='middle';x.fillStyle=ink;x.font='600 15px Georgia';x.fillText('SPIRALE LXIII  ·  LIBRO DEL VIANDANTE',w*.25,34);
 x.font='600 16px Georgia';x.fillText(art.name.toLocaleUpperCase('it-IT'),w*.75,34);
 x.font='italic 13px Georgia';x.fillText(identity.caption,w*.25,h-33);
 x.font='600 14px Georgia';x.fillText('CAPITOLO '+roman+'   ·   '+String(round*2).padStart(2,'0'),w*.75,h-33);
 // Repeating narrow illuminated marginal motifs: botanical, lunar, or solar.
 x.strokeStyle=gold;x.fillStyle=ink;x.lineWidth=1;
 if(round===1)dawnMarginalia(x,w,h);else for(let side of [0,1])for(let i=0;i<12;i++){
  const px=side?w-26:26,py=90+i*59;x.save();x.translate(px,py);x.rotate(side?Math.PI/2:-Math.PI/2);
  engraveChapter(x,identity.motif);x.restore();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=textureAnisotropy();return tex;
}
function bindingTexture(kind:'leather'|'edges'){
 const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d')!;x.fillStyle='#e7e7e7';x.fillRect(0,0,512,128);
 let seed=kind==='leather'?9173:2237;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 if(kind==='leather'){for(let i=0;i<5800;i++){const px=rnd()*512,py=rnd()*128;x.fillStyle=i%2?'#60606024':'#ffffff5a';x.beginPath();x.ellipse(px,py,.45+rnd()*1.4,.4+rnd()*.8,rnd()*Math.PI,0,Math.PI*2);x.fill();}}
 else{for(let i=0;i<54;i++){const y=i*128/54+(rnd()-.5)*.8;x.strokeStyle=i%7?'#7b66463a':'#69583b82';x.lineWidth=.5+rnd()*.4;x.beginPath();x.moveTo(0,y);for(let xx=16;xx<=512;xx+=16)x.lineTo(xx,y+Math.sin(xx*.023+i)*.22);x.stroke();}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=kind==='leather'?T.NoColorSpace:T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;if(kind==='leather')tex.repeat.set(3,2);return tex;
}
function setBookShadowBounds(opening=false){
 if(!shadowKey)return;const p=shadowKey.position;Object.assign(shadowKey.shadow.camera,bookShadowFrame([p.x,p.y,p.z],opening));shadowKey.shadow.camera.updateProjectionMatrix();if(renderer)renderer.shadowMap.needsUpdate=true;
}
function presentation(root:T.Group,art:BoardArt,brass:T.Material,wood:T.Material,light:ChapterLighting,surface:AtelierSurface,round:number){
 const table=new T.MeshStandardMaterial({color:new T.Color(art.sky).lerp(new T.Color(light.tableTint),.18).multiplyScalar(.36),roughness:.96});
 const floor=mesh(new T.PlaneGeometry(120,120),table,0,-.91,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;root.add(floor);
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d')!,grad=ctx.createRadialGradient(128,128,26,128,128,126);grad.addColorStop(0,'#00000066');grad.addColorStop(.64,'#00000033');grad.addColorStop(1,'#00000000');ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
 const shadow=mesh(new T.PlaneGeometry(W*1.7,H*1.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),0,-.90,0);shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;root.add(shadow);
 const dawn=round===1;const leather=mat(dawn?DAWN_BINDING.leather:0x243b31,.02,surface.leatherRoughness),page=mat(dawn?DAWN_BINDING.paper:0xe4cfa1,0,surface.paperRoughness),pageDark=mat(dawn?DAWN_BINDING.edge:0xb79b6c,0,.96),ribbon=mat(dawn?DAWN_BINDING.ribbon:0x823c37,0,.85);leather.bumpMap=bindingTexture('leather');leather.bumpScale=surface.leatherBump;page.map=bindingTexture('edges');
 // Leather covers extend beyond the page edges; spine is rounded rather than a square platform.
 const book=new T.Group();
 for(const sign of [-1,1]){
  const cx=sign*(W/4+.13);
  book.add(mesh(new RoundedBoxGeometry(W/2+.78,.20,H+.88,3,.095),leather,cx,-.69,0));
  book.add(mesh(new RoundedBoxGeometry(W/2+.48,.44,H+.57,3,.09),page,cx,-.36,0));
  for(let i=0;i<9;i++){
   const y=-.54+i*.042;
   book.add(mesh(new RoundedBoxGeometry(W/2+.47-(i%2)*.018,.012,H+.575-(i%2)*.012,1,.005),i===0||(dawn&&i===5)?brass:pageDark,cx,y,0));
  }
  // Slim gold tooling along the leather board, visible in low oblique views.
  for(const z of [-1,1])box(book,brass,W/2+.50,.024,.036,cx,-.582,z*(H/2+.367));
  box(book,brass,.036,.024,H+.65,sign*(W/2+.43),-.582,0);
  for(const z of [-1,1]){
   const cx=sign*(W/2+.33),cz=z*(H/2+.31),corner=box(book,brass,.24,.048,.22,cx,-.575,cz);corner.rotation.y=.16*sign*z;torus(book,brass,.065,.012,cx,-.538,cz);cylinder(book,brass,.024,.026,cx,-.536,cz);
  }
 }
 const spine=cylinder(book,leather,.265,H+.72,0,-.59,0,.265);spine.rotation.x=Math.PI/2;
 for(const z of [-H*.38,-H*.15,H*.15,H*.38]){const rib=cylinder(book,brass,.271,.048,0,-.59,z);rib.rotation.x=Math.PI/2;}
 const bookmark=box(book,ribbon,.24,.032,.66,.26,-.37,H/2+.47);bookmark.rotation.x=-.48;
 root.add(compact(book));
}
/** Ink, gold rules and bookplate etched onto the leaf; no extra WebGL context. */
function leafArtwork(round:number){
 const c=document.createElement('canvas');c.width=512;c.height=768;const x=c.getContext('2d')!;
 const identity=identityForRound(round),grad=x.createLinearGradient(0,0,512,768);grad.addColorStop(0,identity.edge);grad.addColorStop(.12,identity.paper);grad.addColorStop(.55,identity.paper);grad.addColorStop(1,identity.edge);x.fillStyle=grad;x.fillRect(0,0,512,768);
 let seed=round*713;for(let i=0;i<3800;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;x.fillStyle=i%2?'#654a2511':'#ffffff21';x.fillRect(seed%512,(seed>>>12)%768,1+(i%3),1);}
 x.strokeStyle=identity.metal;x.lineWidth=3;x.strokeRect(25,27,462,714);x.lineWidth=1;x.strokeRect(33,35,446,698);
 x.save();x.translate(256,364);for(let i=0;i<4;i++){x.rotate(Math.PI/2);x.beginPath();x.moveTo(-145,-145);x.quadraticCurveTo(-85,-157,-95,-100);x.quadraticCurveTo(-145,-85,-145,-145);x.stroke();}
 x.beginPath();x.arc(0,0,120,0,Math.PI*2);x.stroke();x.beginPath();x.arc(0,0,110,0,Math.PI*2);x.stroke();
 x.beginPath();for(let i=0;i<=200;i++){const t=i/200,a=t*Math.PI*5,r=96*(1-t)+5;const xx=Math.cos(a)*r,yy=Math.sin(a)*r;i?x.lineTo(xx,yy):x.moveTo(xx,yy);}x.lineWidth=4;x.stroke();x.restore();
 x.save();x.translate(256,364);x.scale(8,8);x.strokeStyle=identity.ink;x.lineWidth=.34;engraveChapter(x,identity.motif);x.restore();
 x.fillStyle=identity.ink;x.textAlign='center';x.font='22px Georgia';x.fillText('SPIRALE LXIII',256,135);x.font='600 25px Georgia';x.fillText(artForRound(round).name,256,180);x.font='italic 17px Georgia';x.fillText(identity.caption,256,618);x.font='18px Georgia';x.fillText('✦  '+round+'  ✦',256,652);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
/** Animate one physical leaf over the new chapter. The game has already saved the next round.
 * Cancellation restores the chosen camera and releases every temporary resource. */
export function turnPage(round:number,onDone:()=>void):(()=>void)|null{
 if(!scene||!camera||!host||reducedMotion||leafTurning)return null;
 const owner=scene,wrap=host,mode=cameraMode,oldOrbit=orbit,px=cameraX,py=cameraY,stamp=revision;
 const destination=targetCamera();let wide:T.OrthographicCamera|null=null;
 const geometry=new T.PlaneGeometry(W/2+.24,H+.44,28,12),positions=geometry.attributes.position;
 const tex=leafArtwork(round),material=new T.MeshStandardMaterial({map:tex,color:0xffffff,roughness:.89,side:T.DoubleSide,transparent:true,opacity:1,depthWrite:true});
 const page=mesh(geometry,material);page.castShadow=false;page.receiveShadow=false;page.frustumCulled=false;owner.add(page);leafTurning=true;wrap.dataset.pageTurn='active';
 let frame=0,finished=false;
 const finish=(notify=true)=>{if(finished)return;finished=true;cancelAnimationFrame(frame);leafCancel=null;leafTurning=false;owner.remove(page);geometry.dispose();material.dispose();tex.dispose();if(stamp===revision&&host===wrap){wrap.dataset.pageTurn='complete';cameraMode=mode;focus=mode!=='overview';orbit=oldOrbit;cameraX=px;cameraY=py;publishOrbit();try{updateCamera();}catch{}}
 if(notify)onDone();};
 leafCancel=()=>finish(false);
 const duration=1450;let previous=-1,elapsed=0,lastDraw=-1;
 const update=(p:number)=>{
  const t=p*p*(3-2*p);
  for(let j=0;j<=12;j++)for(let i=0;i<=28;i++){const k=j*29+i,[xx,yy]=turningLeaf(i/28,t,W/2+.24);positions.setXYZ(k,xx,1.08+yy,(j/12-.5)*(H+.44));}
  positions.needsUpdate=true;geometry.computeVertexNormals();material.opacity=p>.83?Math.max(0,1-(p-.83)/.17):1;
 };
 try{cameraMode='overview';focus=false;orbit=orbitPreset('overview');update(0);updateCamera();wide=camera.clone();}catch{finish(false);return null;}
 const tick=(now:number)=>{if(stamp!==revision||!wrap.isConnected){finish(false);return;}try{if(document.hidden){previous=-1;lastDraw=-1;}else if(cinematicFrameDue(now,lastDraw)){lastDraw=now;elapsed+=cinematicDelta(now,previous);previous=now;const p=Math.min(1,elapsed/duration);update(p);if(camera&&wide&&destination)blendCamera(camera,wide,destination,bookCameraProgress('chapter',p));draw();if(p>=1){finish();return;}}frame=requestAnimationFrame(tick);}catch{finish();}};
 frame=requestAnimationFrame(tick);return ()=>finish();
}
/** Reuse the live objects. Instance snapshots exist only for this short sequence;
 * original transforms, visibility, counts and culling are restored on finish or skip. */
function stagePopups(world:T.Group){
 updateDiorama(0,true);
 const nodes=world.children.map(o=>({o,kind:String(o.userData.popKind??'late'),visible:o.visible,y:o.scale.y,index:Number(o.userData.popIndex??0),count:Number(o.userData.popCount??1),landmark:!!o.userData.popLandmark}));
 const batches=nodes.filter(n=>n.o instanceof T.InstancedMesh&&['trees','understory','road'].includes(n.kind)).map(n=>{
  const mesh=n.o as T.InstancedMesh;
  return {mesh,kind:n.kind,count:mesh.count,stride:Number(mesh.userData.popStride??1),frustum:mesh.frustumCulled,original:n.kind==='road'?null:Float32Array.from(mesh.instanceMatrix.array)};
 });
 const animated=new Set(batches.map(b=>b.mesh));let restored=false;
 batches.forEach(b=>b.mesh.frustumCulled=false);
 function update(p:number){
  if(restored)return;const timeline=popupTimeline(p);
  for(const n of nodes){
   if(animated.has(n.o as T.InstancedMesh)||n.kind==='cell-batch')continue;
   let rise=1;
   switch(n.kind){
    case 'folio':break;
    case 'cell':rise=popupRise(p,n.index,n.count,n.landmark?.19:.12,.48,n.landmark?.24:.19);break;
    case 'scenery':rise=popupRise(p,n.index,n.count,.32,.22,.28);break;
    case 'entry':rise=popupRise(p,0,1,.09,0,.20);break;
    case 'pawn':rise=timeline.pawn;break;
    default:rise=p>=.96?1:0;
   }
   n.o.visible=n.visible&&rise>0;n.o.scale.y=n.y*Math.max(.001,rise);
  }
  for(const b of batches){
   if(b.kind==='road'){b.mesh.count=Math.min(b.count,Math.ceil(b.count/b.stride*timeline.road)*b.stride);continue;}
   if(!b.original)continue;
   const data=b.mesh.instanceMatrix.array;
   for(let i=0;i<b.count;i++){
    const at=i*16,rise=Math.max(.001,popupRise(p,i,b.count,b.kind==='trees'?.23:.36,.39,b.kind==='trees'?.25:.20));
    data[at+4]=b.original[at+4]*rise;data[at+5]=b.original[at+5]*rise;data[at+6]=b.original[at+6]*rise;
   }
   b.mesh.visible=p>=.22;b.mesh.instanceMatrix.needsUpdate=true;
  }
  updateCellBatches(true);
 }
 function restore(){
  if(restored)return;restored=true;
  nodes.forEach(n=>{n.o.visible=n.visible;n.o.scale.y=n.y;});updateCellBatches(false);
  batches.forEach(b=>{b.mesh.count=b.count;b.mesh.frustumCulled=b.frustum;if(b.original){b.mesh.instanceMatrix.array.set(b.original);b.mesh.instanceMatrix.needsUpdate=true;}b.mesh.computeBoundingSphere();if(windBatches.some(w=>w.mesh===b.mesh)&&b.mesh.boundingSphere)b.mesh.boundingSphere.radius+=.05;});
 }
 return {update,restore,cells:nodes.filter(n=>n.kind==='cell').length,batches:batches.length};
}
/** Open a physical two-part binding about its spine, then unfold the existing
 * board content vertically. No duplicate game scene, additional renderer or save mutation. */
/** Centre the real closed-book volume and fit it into the current viewport. */
function closedBookShot(wide:T.OrthographicCamera,temp:T.Group){
 temp.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(temp),center=bounds.getCenter(new T.Vector3()),shot=wide.clone(),dir=wide.getWorldDirection(new T.Vector3());
 const halfW=(wide.right-wide.left)/2,halfH=(wide.top-wide.bottom)/2;
 shot.left=-halfW;shot.right=halfW;shot.top=halfH;shot.bottom=-halfH;shot.zoom=1;
 shot.position.copy(center).addScaledVector(dir,-17);shot.lookAt(center);shot.updateProjectionMatrix();shot.updateMatrixWorld(true);
 let x=0,y=0;
 for(const a of [bounds.min.x,bounds.max.x])for(const b of [bounds.min.y,bounds.max.y])for(const c of [bounds.min.z,bounds.max.z]){
  const p=new T.Vector3(a,b,c).project(shot);x=Math.max(x,Math.abs(p.x));y=Math.max(y,Math.abs(p.y));
 }
 shot.zoom=coverFitZoom(x,y);shot.updateProjectionMatrix();return {shot,extent:Math.max(x,y)*shot.zoom};
}
function sanctuaryShot(wide:T.OrthographicCamera,aim:T.Vector3){
 const shot=wide.clone(),offset=aim.clone().multiplyScalar(.78);
 shot.position.add(offset);shot.zoom=1.30;Object.assign(shot,zoomedProjection(wide,shot.zoom));shot.updateProjectionMatrix();shot.updateMatrixWorld(true);return shot;
}
export function awakenCodex(onDone:()=>void):(()=>void)|null{
 if(!scene||!camera||!host||!bookStage||!worldStage||reducedMotion||leafTurning)return null;
 const owner=scene,wrap=host,stage=bookStage,world=worldStage,stamp=revision,mode=cameraMode,oldOrbit=orbit,px=cameraX,py=cameraY;
 const destination=targetCamera();let wide:T.OrthographicCamera|null=null;
 const temp=new T.Group(),hinge=new T.Group(),fixed=new T.Group();
 const dawn=Number(source?.getAttribute('data-round'))===1;let shots:Record<DawnShot,T.OrthographicCamera>|null=null;const leather=mat(dawn?DAWN_BINDING.leather:0x243b31,.05,.80),paper=mat(dawn?DAWN_BINDING.paper:0xe4cfa1,0,.91),gold=mat(0xc5a267,.78,.39);
 leather.bumpMap=bindingTexture('leather');leather.bumpScale=.035;paper.map=bindingTexture('edges');
 const half=W/2+.63,depth=H+.74;
 for(const [g,sign] of [[fixed,1],[hinge,-1]] as const){
  const cx=sign*half/2;
  g.add(mesh(new RoundedBoxGeometry(half,.20,depth,3,.09),leather,cx,-.55,0));
  g.add(mesh(new RoundedBoxGeometry(half-.16,.44,depth-.22,3,.08),paper,cx,-.23,0));
  for(const z of [-1,1])box(g,gold,half-.23,.035,.038,cx,-.66,z*(depth/2-.13));
  for(const x of [sign*.13,sign*(half-.13)])box(g,gold,.038,.035,depth-.26,x,-.66,0);
 }
 // Closed front cover with a distinct engraved bookplate, visible as the hinge opens.
 const c=document.createElement('canvas');c.width=512;c.height=768;const ctx=c.getContext('2d')!;
 ctx.fillStyle='#213a30';ctx.fillRect(0,0,512,768);
 ctx.strokeStyle='#c9a96b';ctx.lineWidth=4;ctx.strokeRect(26,26,460,716);ctx.lineWidth=1.5;ctx.strokeRect(38,38,436,692);
 ctx.save();ctx.translate(256,364);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(-145,-145);ctx.bezierCurveTo(-75,-158,-100,-90,-145,-145);ctx.stroke();}
 ctx.beginPath();ctx.arc(0,0,111,0,Math.PI*2);ctx.stroke();ctx.beginPath();for(let i=0;i<=200;i++){const t=i/200,a=t*Math.PI*5,r=95*(1-t)+5,x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.lineWidth=4;ctx.stroke();ctx.restore();
 ctx.textAlign='center';ctx.fillStyle='#e3c88e';ctx.font='600 44px Georgia';ctx.fillText('SPIRALE',256,140);ctx.font='600 72px Georgia';ctx.fillText('63',256,220);ctx.font='italic 25px Georgia';ctx.fillText('Il libro delle spirali',256,635);
 if(dawn){dawnCoverDetail(ctx,512,768);ctx.save();ctx.translate(256,555);solarSeal(ctx,26);ctx.restore();wrap.dataset.dawnCover='sun-tooling-v1';}
 const coverTex=new T.CanvasTexture(c);coverTex.colorSpace=T.SRGBColorSpace;
 const face=mesh(new T.PlaneGeometry(half-.27,depth-.28),new T.MeshStandardMaterial({map:coverTex,roughness:.80,side:T.DoubleSide}),-half/2,-.662,0);face.rotation.x=Math.PI/2;face.rotateZ(Math.PI);face.castShadow=false;hinge.add(face);
 temp.add(fixed,hinge);temp.position.y=-.12;owner.add(temp);
 const binding=stage.children.slice(2).filter(o=>o!==world),prior=binding.map(o=>o.visible);
 const priorWorld=world.visible,popups=stagePopups(world);binding.forEach(o=>o.visible=false);world.visible=false;popups.update(0);
 leafTurning=true;wrap.dataset.bookOpening='active';wrap.dataset.popupState='opening';wrap.dataset.popupCells=String(popups.cells);wrap.dataset.popupBatches=String(popups.batches);
 let frame=0,finished=false,shadowStep=0,lastDraw=-1,coverShadowAt=0,coverShadowAngle=0,coverWasOpened=false;
 const finish=(notify=true)=>{
  if(finished)return;finished=true;cancelAnimationFrame(frame);leafCancel=null;leafTurning=false;
  binding.forEach((o,i)=>o.visible=prior[i]);world.visible=priorWorld;popups.restore();
  owner.remove(temp);const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
  temp.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);const m=o.material as T.MeshStandardMaterial;materials.add(m);if(m.map)textures.add(m.map);if(m.bumpMap)textures.add(m.bumpMap);}});
  textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
  if(stamp===revision&&host===wrap){wrap.dataset.bookOpening='complete';wrap.dataset.popupState='complete';wrap.dataset.openingProgress='1';if(shots)wrap.dataset.dawnShot='gameplay';setBookShadowBounds();cameraMode=mode;focus=mode!=='overview';orbit=oldOrbit;cameraX=px;cameraY=py;publishOrbit();if(renderer)renderer.shadowMap.needsUpdate=true;try{updateCamera();}catch{}}
  if(notify)onDone();
 };
 leafCancel=()=>finish(false);
 const duration=dawn?4200:3600;let elapsed=0,previousFrame=-1;
 const update=(p:number)=>{
  const state=codexAwakening(p);hinge.rotation.z=state.hinge;temp.visible=!state.opened;
  const now=performance.now();if(renderer&&openingShadowDue(now,coverShadowAt,state.hinge,coverShadowAngle,state.opened,coverWasOpened)){renderer.shadowMap.needsUpdate=true;coverShadowAt=now;coverShadowAngle=state.hinge;}coverWasOpened=state.opened;
  binding.forEach((o,i)=>o.visible=state.opened&&prior[i]);world.visible=state.opened&&priorWorld;
  if(state.opened){const reveal=Math.max(0,Math.min(1,(p-.59)/.39));popups.update(reveal);wrap.dataset.popupState='unfolding';const step=reveal>=.99?3:reveal>=.57?2:1;if(step!==shadowStep){shadowStep=step;if(renderer)renderer.shadowMap.needsUpdate=true;}}
 };
 try{cameraMode='overview';focus=false;orbit=orbitPreset('overview');setBookShadowBounds(true);update(0);if(renderer)renderer.shadowMap.needsUpdate=true;updateCamera();wide=camera.clone();
  if(dawn&&destination&&dawnHeroAim){const cover=closedBookShot(wide,temp);shots={cover:cover.shot,wide,sanctuary:sanctuaryShot(wide,dawnHeroAim),gameplay:destination};camera.copy(cover.shot);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);wrap.dataset.dawnDirector='four-beat-reveal-v1';wrap.dataset.dawnCoverExtent=cover.extent.toFixed(3);wrap.dataset.dawnShot='cover';draw();}
  // Project the actual texture axes through the closed hinge and overview camera.
  temp.updateMatrixWorld(true);const center=face.localToWorld(new T.Vector3()).project(camera),up=face.localToWorld(new T.Vector3(0,1,0)).project(camera),right=face.localToWorld(new T.Vector3(1,0,0)).project(camera);
  wrap.dataset.coverOrientation=up.y>center.y&&right.x>center.x?'upright':'inverted';wrap.dataset.openingProgress='0';
 }catch{finish(false);return null;}
 const tick=(now:number)=>{if(stamp!==revision||!wrap.isConnected){finish(false);return;}try{if(document.hidden){previousFrame=-1;lastDraw=-1;}else if(cinematicFrameDue(now,lastDraw)){lastDraw=now;elapsed+=cinematicDelta(now,previousFrame);previousFrame=now;const p=Math.min(1,elapsed/duration);wrap.dataset.openingProgress=p.toFixed(3);update(p);if(camera&&shots){const beat=dawnIntroShot(p);blendCamera(camera,shots[beat.from],shots[beat.to],beat.t);wrap.dataset.dawnShot=beat.to;}else if(camera&&wide&&destination)blendCamera(camera,wide,destination,bookCameraProgress('opening',p));draw();if(p>=1){finish();return;}}frame=requestAnimationFrame(tick);}catch{finish();}};
 frame=requestAnimationFrame(tick);return ()=>finish();
}
const plaqueDirection=new T.Vector3();
function updateNumbers(){
 if(!camera||diceFieldReframe)return;
 // Orthographic rays are parallel: every plaque should face the same direction.
 camera.getWorldDirection(plaqueDirection);const yaw=Math.atan2(-plaqueDirection.x,-plaqueDirection.z);
 const current=turnStage==='journey'?Number(host?.dataset.journeyCell):-1,pitch=Math.asin(T.MathUtils.clamp(-plaqueDirection.y,-1,1));
 for(const item of cellNumbers){
  const near=Math.hypot(item.x-cameraX,item.y-cameraY),style=plaqueVisibility(near,cameraMode,camera.zoom,item.highlight||item.n===current);
  item.mesh.visible=style.visible;item.mesh.material.opacity=style.opacity;item.mesh.rotation.y=yaw;item.mesh.rotation.x=-pitch;
 }
}
/** All chapter atmospheres share one point cloud, one 64px texture, and the existing 12.5 Hz idle budget. */
function atmosphere(root:T.Group,art:BoardArt,weather:AtmosphereArt,round:number,route:readonly {x:number;y:number}[],labels:readonly {x:number;y:number}[]){
 const layer=atmosphereLayerForRound(round),anchors=atmosphereAnchors(route,labels,weather.count,layer,round*137+991);
 const g=new T.BufferGeometry(),positions=new T.Float32BufferAttribute(new Float32Array(anchors.length*3),3),colors=new T.Float32BufferAttribute(new Float32Array(anchors.length*4),4);positions.setUsage(T.DynamicDrawUsage);colors.setUsage(T.DynamicDrawUsage);g.setAttribute('position',positions);g.setAttribute('color',colors);
 const updateParticles=(elapsed:number)=>{for(let i=0;i<anchors.length;i++){const p=atmosphereParticle(layer,anchors[i],elapsed,reducedMotion);positions.setXYZ(i,p.x,p.y,p.z);colors.setXYZW(i,1,1,1,p.alpha);}positions.needsUpdate=colors.needsUpdate=true;};updateParticles(0);
 const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d')!;
 if(weather.motif==='pollen'&&round===1){
  // Small luminous grains with an ivory centre and a faint honey-coloured penumbra.
  const halo=ctx.createRadialGradient(32,32,1,32,32,30);halo.addColorStop(0,'#fffdf2e8');halo.addColorStop(.12,'#fff5d5c0');halo.addColorStop(.30,'#f3d9a04a');halo.addColorStop(.65,'#efca7520');halo.addColorStop(1,'#efca7500');ctx.fillStyle=halo;ctx.fillRect(0,0,64,64);
 }else if(weather.motif==='leaves'){
  ctx.translate(32,32);ctx.rotate(-.43);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(-21,0);ctx.quadraticCurveTo(-3,-21,23,0);ctx.quadraticCurveTo(3,20,-21,0);ctx.fill();ctx.strokeStyle='#777';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17,0);ctx.lineTo(18,0);ctx.stroke();
 }else if(weather.motif==='snow'){
  ctx.translate(32,32);ctx.strokeStyle='#ffffffdd';ctx.lineWidth=2.3;ctx.lineCap='round';for(let i=0;i<6;i++){ctx.save();ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-25);for(const y of [-12,-19]){ctx.moveTo(-6,y+5);ctx.lineTo(0,y);ctx.lineTo(6,y+5);}ctx.stroke();ctx.restore();}
 }else if(weather.motif==='sparks'){
  ctx.translate(32,32);const g=ctx.createRadialGradient(0,0,1,0,0,23);g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffffaa');g.addColorStop(1,'#ffffff00');ctx.scale(.58,1.3);ctx.fillStyle=g;ctx.fillRect(-24,-24,48,48);
 }else if(weather.motif==='stars'){
  const grad=ctx.createRadialGradient(32,32,1,32,32,31);grad.addColorStop(0,'#ffffffaa');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(32,5);ctx.lineTo(37,27);ctx.lineTo(58,32);ctx.lineTo(37,37);ctx.lineTo(32,59);ctx.lineTo(27,37);ctx.lineTo(6,32);ctx.lineTo(27,27);ctx.closePath();ctx.fill();
 }else{
  const grad=ctx.createRadialGradient(32,32,1,32,32,31);grad.addColorStop(0,'#fff');grad.addColorStop(.22,weather.motif==='mist'?'#ffffff65':'#ffffffb0');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
 }
 const tex=new T.CanvasTexture(c),material=new T.PointsMaterial({color:weather.color,map:tex,size:weather.size,vertexColors:true,transparent:true,opacity:weather.opacity,depthWrite:false,blending:weather.motif==='leaves'||weather.motif==='mist'?T.NormalBlending:T.AdditiveBlending});
 ambient=new T.Points(g,material);ambient.frustumCulled=false;root.add(ambient);if(host){host.dataset.atmosphereParticles=String(anchors.length);host.dataset.atmosphereLayer=layer.name;host.dataset.atmosphereArt='layered-particles-v1';if(round===1)host.dataset.dawnLight='honey-morning-v1';}
 if(reducedMotion)return;
 let last=0,elapsed=0;
 const tick=(now:number)=>{
  if(!host?.isConnected||!ambient)return;ambientRaf=requestAnimationFrame(tick);
  if(document.hidden||animating||leafTurning||cameraMoving||touches.size||turnStage==='grip'||turnStage==='roll'||turnStage==='result'||document.querySelector('.modal')){last=now;return;}
  if(now-lastAmbient<80)return;lastAmbient=now;const dt=last?Math.min(.16,(now-last)/1000):0;last=now;elapsed+=dt;windClock+=dt;updateDiorama(windClock);
  updateParticles(elapsed);
  if(destinationGlow)destinationGlow.opacity=.52+.17*Math.sin(now*.003);
  if(arrivalGlow)arrivalGlow.opacity=.64+.14*Math.sin(now*.002);
  draw();
 };ambientRaf=requestAnimationFrame(tick);
}

function disposeScene(){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(tacticalMaterials?Object.values(tacticalMaterials):[]),textures=new Set<T.Texture>([...sceneTextures.values(),...encounterTextures.values(),...labelVariants.values(),...finishPlates.values()]);labelVariants.clear();finishPlates.clear();labelCacheHits=0;tacticalCells.clear();tacticalMaterials=null;visitedTrail=null;arrivalMarker=null;cellBatches=[];
 scene?.traverse(o=>{if(o instanceof T.DirectionalLight)o.shadow.dispose();if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Mesh||o instanceof T.Sprite||o instanceof T.Points){if(o instanceof T.Mesh||o instanceof T.Points)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const key of ['map','bumpMap','roughnessMap','normalMap','metalnessMap','emissiveMap','aoMap','alphaMap'] as const){const tex=(m as T.MeshStandardMaterial)[key];if(tex instanceof T.Texture)textures.add(tex);}}}});
 lastRenderAudit=-Infinity;lastAmbient=0;windBatches=[];windProfile=null;windOrnament=null;windClock=0;resetWanderer();turnStage='prep';turnPose=NEUTRAL_TURN_CAMERA;journeyFrame=null;journeyPitch=0;journeyHeight=0;journeyZoom=1;journeyLast=0;journeyShadow=0;lastShadowPose=null;shadowPasses=0;shadowReuses=0;bookStage=null;worldStage=null;shadowKey=null;dawnHeroAim=null;encounterRig=null;cellNumbers=[];livingRigs=[];lastLiving=0;sceneTextures.clear();textures.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());geometries.forEach(x=>x.dispose());scene=null;pawn=null;pawnBody=null;camera=null;fx=null;ambient=null;waterShaders=[];encounterSlots=[];encounterCursor=0;encounterTextures.clear();pawnLegs=[];pawnWings=[];pawnArms=[];glowMeshes=[];destinationGlow=null;arrivalGlow=null;picks=[];
}
export function detach(){diceFieldClose?.();perfAudit.interrupt();cancelAnimationFrame(queuedDraw);queuedDraw=0;drawRequests=0;mergedDraws=0;clearTimeout(reflectionTimer);reflectionTimer=0;arrivalHandoff=null;leafCancel?.();revision++;cancelAnimationFrame(orbitRaf);orbitRaf=0;touches.clear();dragged=false;cancelAnimationFrame(raf);cancelAnimationFrame(ambientRaf);cancelAnimationFrame(cameraRaf);cameraMoving=false;animating=false;observer?.disconnect();observer=null;host?.classList.remove('three-ready');if(host?.dataset.renderer==='three-webgl')host.dataset.renderer='svg';renderer?.domElement.remove();disposeScene();host=null;source=null;}
const immediateTarget=new T.OrthographicCamera();
function targetCamera(reuse?:T.OrthographicCamera){
 if(!host||!renderer||!camera)return null;
 const frame=animating&&journeyFrame?journeyFrame:measureCameraFrame(host);if(animating)journeyFrame=frame;
 const aim=pawnComposition(cameraX,cameraY,cameraMode,orbit.zoom),p=world(aim.x,aim.y),cx=cameraMode==='overview'?0:p.x,cz=cameraMode==='overview'?0:p.z;
 const zoom=cameraMode==='overview'?Math.min(1,orbit.zoom):T.MathUtils.clamp(orbit.zoom*journeyZoom*turnPose.zoom,.65,2.4);
 const target=reuse?reuse.copy(camera):camera.clone();Object.assign(target,zoomedProjection(frame,zoom),{zoom});
 const effective=focus?encounterAngle(orbit,journeyPitch+turnPose.pitch):orbit;
 const offset=orbitOffset(effective,Math.hypot(frame.angle,frame.depth)),lookY=cameraLookHeight(cameraMode)+(focus?journeyHeight+turnPose.height:0);
 target.position.set(cx+offset[0],lookY+offset[1],cz+offset[2]);target.lookAt(cx,lookY,cz);return target;
}
function measureCameraFrame(host:HTMLElement){
 const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),shell=host.closest('.immersive-shell'),rect=host.getBoundingClientRect();
 const top=shell?.querySelector('.hud-top')?.getBoundingClientRect(),bottom=shell?.querySelector('.hud-bottom')?.getBoundingClientRect(),side=!!top&&!!bottom&&top.right<bottom.left;
 // A dedicated portrait stage already excludes the HUD; don't reserve its space twice.
 const staged=shell?.getAttribute('data-game-screen')==='chapter-stage-v1'&&!shell.classList.contains('map-only')&&top&&bottom&&rect.top>=top.bottom-2&&rect.bottom<=bottom.top+2;
 if(staged)return cameraFrame(w,h,5,5,cameraMode,0,0,orbit);
 return cameraFrame(w,h,top&&!side?Math.max(0,top.bottom-rect.top+9):0,bottom&&!side?Math.max(0,rect.bottom-bottom.top+9):0,cameraMode,side?top!.right-rect.left+6:0,side?rect.right-bottom!.left+6:0,orbit);
}
function blendCamera(out:T.OrthographicCamera,from:T.OrthographicCamera,to:T.OrthographicCamera,t:number){
 out.position.lerpVectors(from.position,to.position,t);out.quaternion.slerpQuaternions(from.quaternion,to.quaternion,t);
 const p=blendProjection(from,to,t);out.left=p.left;out.right=p.right;out.top=p.top;out.bottom=p.bottom;out.zoom=p.zoom;out.updateProjectionMatrix();out.updateMatrixWorld();
}
function stopCamera(){cancelAnimationFrame(cameraRaf);cameraMoving=false;if(host)host.dataset.cameraMoving='false';}
function updateCamera(smooth=false,from?:T.OrthographicCamera){
 if(!camera||diceFieldReframe)return;const target=targetCamera(!smooth||reducedMotion?immediateTarget:undefined);if(!target)return;stopCamera();
 if(!smooth||reducedMotion){camera.copy(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();draw();return;}
 const old=from??camera.clone();
 function apply(t:number){if(!camera)return;blendCamera(camera,old,target!,t);draw();}
 if(from)apply(0);
 cameraMoving=true;if(host)host.dataset.cameraMoving='true';const started=performance.now(),tick=(now:number)=>{if(!cameraMoving)return;const p=Math.max(0,Math.min(1,(now-started)/620));apply(cameraEase(p));if(p<1)cameraRaf=requestAnimationFrame(tick);else stopCamera();};cameraRaf=requestAnimationFrame(tick);
}
const sizeProbe=new T.Vector2();
function size(){if(!host||!renderer||!camera)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);const prior=renderer.getSize(sizeProbe),changed=prior.x!==w||prior.y!==h;if(changed){renderer.setSize(w,h,false);journeyFrame=null;}if(diceFieldReframe){diceFieldReframe();requestDraw();return;}if(leafTurning||animating)return;if(cameraMoving&&!changed)return;updateCamera();}
export function setCamera(mode:CameraMode,x:number,y:number,smooth=false){if(mode!==cameraMode||smooth)orbit=orbitPreset(mode);cameraMode=mode;focus=mode!=='overview';cameraX=x;cameraY=y;publishOrbit();updateCamera(smooth);}
export function setFocus(enabled:boolean,x:number,y:number){setCamera(enabled?'focus':'overview',x,y);}
function publishOrbit(){if(!host)return;host.dataset.camera=cameraMode;host.dataset.orbitYaw=orbit.yaw.toFixed(4);host.dataset.orbitPitch=orbit.pitch.toFixed(4);host.dataset.orbitZoom=orbit.zoom.toFixed(4);}
function orbitAllowed(){return !!host?.isConnected&&!!camera&&!diceFieldReframe&&turnStage==='prep'&&!animating&&!leafTurning&&!host.querySelector('.motion-stage')&&!document.querySelector('.modal');}
function beginOrbit(){stopCamera();journeyFrame=null;}
function queueOrbit(){publishOrbit();if(!orbitRaf)orbitRaf=requestAnimationFrame(()=>{orbitRaf=0;if(orbitAllowed())updateCamera();});}
function bindOrbit(canvas:HTMLCanvasElement){
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Plancia tridimensionale: trascina per ruotare, pizzica per zoom, frecce e tasti più o meno per la telecamera');
 const drag=(dx:number,dy:number)=>{const scale=gestureScale(canvas.clientWidth,canvas.clientHeight);return dragOrbit(orbit,dx*scale,dy*scale);};
 const distance=()=>{const p=[...touches.values()];return p.length>=2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;};
 canvas.addEventListener('pointerdown',e=>{if(!orbitAllowed()||e.button!==0||touches.size>=2)return;if(!touches.size)dragged=false;touches.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});try{canvas.setPointerCapture(e.pointerId);}catch{}if(touches.size===2){dragged=true;beginOrbit();}});
 canvas.addEventListener('pointermove',e=>{const p=touches.get(e.pointerId);if(!p||!orbitAllowed())return;const oldDist=distance(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(touches.size===2){const next=distance();if(oldDist>6&&next>6){beginOrbit();orbit=cameraZoom(orbit,next/oldDist,cameraMode);queueOrbit();}return;}
  if(!dragged&&Math.hypot(p.x-p.startX,p.y-p.startY)<6)return;
  if(!dragged){dragged=true;beginOrbit();orbit=drag(p.x-p.startX,p.y-p.startY);}else{beginOrbit();orbit=drag(dx,dy);}queueOrbit();
 });
 const release=(e:PointerEvent)=>{if(!touches.delete(e.pointerId))return;if(dragged)ignoreClickUntil=performance.now()+350;if(touches.size===1){const p=[...touches.values()][0];p.startX=p.x;p.startY=p.y;}if(!touches.size)dragged=false;};
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
 canvas.addEventListener('wheel',e=>{if(!orbitAllowed())return;e.preventDefault();beginOrbit();orbit=cameraZoom(orbit,Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.003),cameraMode);queueOrbit();},{passive:false});
 canvas.addEventListener('keydown',e=>{if(!orbitAllowed())return;const move:Record<string,[number,number]>={ArrowLeft:[18,0],ArrowRight:[-18,0],ArrowUp:[0,18],ArrowDown:[0,-18]};if(!move[e.key]&&!['+','=','-','Home'].includes(e.key))return;e.preventDefault();beginOrbit();if(move[e.key])orbit=dragOrbit(orbit,...move[e.key]);else if(e.key==='Home')orbit=orbitPreset(cameraMode);else orbit=cameraZoom(orbit,e.key==='-'?1/1.15:1.15,cameraMode);queueOrbit();});
}
/** Keep the same board scene/canvas behind the dice modal. Its state is refreshed after confirmation. */
export function reattachForModal(wrap:HTMLElement,svg:SVGSVGElement,stage:TurnCameraStage='roll') {
 if(!host||!source||!renderer||!scene||!camera||renderer.getContext().isContextLost())return false;
 for(const key of ['data-round','data-mirror','data-current-position'])if(source.getAttribute(key)!==svg.getAttribute(key))return false;
 const old=host;observer?.disconnect();stopCamera();for(const [key,value] of Object.entries(old.dataset))if(value!==undefined)wrap.dataset[key]=value;
 host=wrap;source=svg;wrap.prepend(renderer.domElement);wrap.classList.add('three-ready');wrap.dataset.renderer='three-webgl';
 // Only grip entry/cancellation may draw a single new background composition. During
 // actual dice simulation, preserve the existing canvas and never add a render loop.
 const previous=turnStage;turnStage=stage;wrap.dataset.turnCamera=stage;
 if(stage==='grip'&&previous==='prep'){turnPose=turnCameraPose(stage,cameraMode,orbit.zoom,reducedMotion);updateCamera();}
 else if(stage==='prep'){turnPose=NEUTRAL_TURN_CAMERA;observer?.observe(wrap);const shell=wrap.closest('.immersive-shell');for(const el of shell?.querySelectorAll('.hud-top,.hud-bottom')??[])observer?.observe(el);updateCamera(true);}
 if(stage!=='prep'){observer?.observe(wrap);for(const el of wrap.closest('.immersive-shell')?.querySelectorAll('.hud-top,.hud-bottom')??[])observer?.observe(el);}
 if(diceFieldReframe){diceFieldReframe();draw();}else if(stage!=='prep')size();
 return true;
}
/** Tactical and arrival updates must preserve all static content. */
function tacticalSignature(svg:SVGSVGElement){return svg.innerHTML.replace(/class="([^"]*)"/g,(_match:string,classes:string)=>'class="'+classes.split(/\s+/).filter(x=>x!=='possible').join(' ')+'"');}
function movementSignature(svg:SVGSVGElement){
 const copy=svg.cloneNode(true) as SVGSVGElement;
 copy.querySelectorAll('.motion-token').forEach(el=>el.remove());
 const token=copy.querySelector('.atlas-pawn');token?.removeAttribute('transform');token?.removeAttribute('visibility');
 copy.querySelector('.route-progress')?.removeAttribute('d');const footer=copy.querySelector('.atlas-footer text:last-child');if(footer)footer.textContent='';
 for(const el of copy.querySelectorAll('[class]')){const cls=(el.getAttribute('class')??'').split(/\s+/).filter(x=>!['possible','active','motion-visit'].includes(x)).join(' ');el.setAttribute('class',cls);}
 return copy.innerHTML;
}
function updateVisitedTrail(position:number,mirror:boolean){
 if(!visitedTrail)return;const visited=routeSamples(routePoints(mirror).slice(0,position+1));visitedTrail.geometry.dispose();visitedTrail.visible=visited.length>1;
 visitedTrail.geometry=visited.length>1?new T.TubeGeometry(new T.CatmullRomCurve3(visited.map(p=>world(p.x,p.y,.16))),Math.min(180,visited.length),.025,5,false):new T.BufferGeometry();
}
function settleRetainedPawn(position:number,mirror:boolean){
 const p=routePoints(mirror)[position];if(!p||!pawn)return;
 pawn.position.copy(world(p.x,p.y));pawn.scale.setScalar(1);resetWanderer();if(fx)fx.visible=false;
 if(arrivalMarker){arrivalMarker.position.copy(world(p.x,p.y,.185));const width=(arrivalMarker.geometry as T.PlaneGeometry).parameters.width;arrivalMarker.scale.setScalar((position===0?.9:1.08)/width);}
 updateVisitedTrail(position,mirror);for(const rig of livingRigs){rig.reactionAt=-1;rig.rested=false;if(rig.kind==='gate'){rig.open=rig.cell===position;rig.part.rotation.y=livingPose(rig.kind,0,0,rig.sign,-1,rig.open,true).ry;}}
 cameraX=p.x;cameraY=p.y;turnStage='prep';turnPose=NEUTRAL_TURN_CAMERA;journeyZoom=1;journeyPitch=0;journeyHeight=0;resetEncounterLight();if(renderer)renderer.shadowMap.needsUpdate=true;
}
function refreshTacticalTargets(svg:SVGSVGElement){
 if(!tacticalMaterials)return 0;let changed=0;
 const targets=new Set(Array.from(svg.querySelectorAll('.atlas-cell:has(.tile.possible)'),el=>Number(el.getAttribute('data-position'))));
 const position=Number(svg.getAttribute('data-current-position'));
 for(const [n,c] of tacticalCells){const possible=targets.has(n),active=n===position;if(c.possible===possible&&c.active===active)continue;c.possible=possible;c.active=active;changed++;
  c.ring.visible=c.active||possible||c.danger||c.sealed;c.ring.material=c.danger?tacticalMaterials.danger:c.sealed&&!possible&&!c.active?tacticalMaterials.seal:tacticalMaterials.ring;
  c.aura.visible=possible&&!c.danger;
  const number=cellNumbers[n-1];if(number&&number.n===n){const highlight=c.active||possible;if(number.highlight!==highlight){number.highlight=highlight;number.mesh.material.map=labelTexture(n,highlight);number.mesh.scale.setScalar(highlight?1.12:1);number.mesh.material.needsUpdate=true;}}
 }
 if(changed&&renderer)renderer.shadowMap.needsUpdate=true;return changed;
}
/** Retain the renderer for HUD-only and tactical preview updates. */
export function reattachForReading(wrap:HTMLElement,svg:SVGSVGElement){
 if(!host||!source||!renderer||!scene||!camera||!pawn||animating||leafTurning||renderer.getContext().isContextLost())return false;
 const position=Number(svg.dataset.currentPosition),oldPosition=Number(source.dataset.currentPosition),moving=position!==oldPosition||turnStage==='journey'||turnStage==='result'||turnStage==='roll';
 if(!Number.isInteger(position)||position<0||position>63||(!moving&&turnStage!=='prep'))return false;
 const same=source.innerHTML===svg.innerHTML;if(!same&&(moving?movementSignature(source)!==movementSignature(svg):tacticalSignature(source)!==tacticalSignature(svg)))return false;
 const oldData=Object.entries(source.dataset),newData=Object.entries(svg.dataset);
 if(oldData.length!==newData.length||oldData.some(([k,v])=>!(moving&&k==='currentPosition')&&svg.dataset[k]!==v))return false;
 if(wrap.dataset.camera!==cameraMode)return false;
 const handoff=arrivalHandoff;arrivalHandoff=null;const old=host;observer?.disconnect();stopCamera();touches.clear();dragged=false;
 for(const [key,value] of Object.entries(old.dataset))if(value!==undefined)wrap.dataset[key]=value;
 host=wrap;source=svg;wrap.prepend(renderer.domElement);wrap.classList.add('three-ready');wrap.dataset.renderer='three-webgl';wrap.dataset.readingHandoff='retained';
 if(moving){settleRetainedPawn(position,svg.dataset.mirror==='true');wrap.dataset.turnCamera='prep';wrap.dataset.cameraHandoff=handoff?'arrival':'none';wrap.dataset.retainedPosition=String(position);}
 const changed=refreshTacticalTargets(svg);wrap.dataset.sceneHandoff=moving?'movement':changed?'tactical':'unchanged';wrap.dataset.sceneReuseCount=String(Number(wrap.dataset.sceneReuseCount??0)+1);wrap.dataset.tacticalChanges=String(changed);wrap.dataset.destinationLights=String(glowMeshes.filter(m=>m.visible).length);publishResourceAudit();
 observer?.observe(wrap);const shell=wrap.closest('.immersive-shell');for(const el of shell?.querySelectorAll('.hud-top,.hud-bottom')??[])observer?.observe(el);
 lastRenderAudit=-Infinity;publishOrbit();size();if(moving&&handoff&&!reducedMotion&&canHandoff(handoff.identity,{round:svg.dataset.round??'',mirror:svg.dataset.mirror??'',mode:cameraMode,position},true))updateCamera(true,handoff.camera);return true;
}
export function captureArrival(position:number){
 if(!camera||!source||!host||reducedMotion||turnStage!=='journey')return;
 arrivalHandoff={camera:camera.clone(),identity:{round:source.getAttribute('data-round')??'',mirror:source.getAttribute('data-mirror')??'',mode:cameraMode,position}};
}
/** Shared WebGL roll field: a temporary parchment leaf laid across the central atlas.
 * Fold only intersecting decorative pieces; restore exact visibility and matrices on exit. */
export function mountDiceField(){
 if(!scene||!worldStage||!camera||!renderer||!host||renderer.getContext().isContextLost())return null;
 diceFieldClose?.();stopCamera();cancelAnimationFrame(orbitRaf);orbitRaf=0;touches.clear();dragged=false;
 const owner=scene,stamp=revision,root=new T.Group(),scale=DICE_FIELD.scale,baseY=DICE_FIELD.baseY;
 root.position.set(0,baseY,0);root.scale.setScalar(scale);owner.add(root);
 const round=Number(source?.dataset.round??1),identity=identityForRound(round),paper=mat(new T.Color(identity.edge).getHex(),0,.93);
 const sheet=mesh(new RoundedBoxGeometry(ROLL_LEAF.width,.075,ROLL_LEAF.depth,2,.028),paper,0,-.043,0);sheet.castShadow=true;root.add(sheet);
 const c=document.createElement('canvas');c.width=ROLL_LEAF.widthPx;c.height=ROLL_LEAF.heightPx;paintRollLeaf(c.getContext('2d')!,round);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=profile().anisotropy;
 const page=mesh(new T.PlaneGeometry(ROLL_LEAF.width-.025,ROLL_LEAF.depth-.025),new T.MeshStandardMaterial({map,roughness:.94,metalness:0}),0,0,0);page.rotation.x=-Math.PI/2;page.castShadow=false;page.receiveShadow=true;root.add(page);
 const contactRing=new T.Mesh(new T.RingGeometry(.19,.235,32),new T.MeshBasicMaterial({color:0xd9ae5c,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));contactRing.rotation.x=-Math.PI/2;contactRing.position.y=.006;contactRing.visible=false;root.add(contactRing);let contactAt=-Infinity,contactStrength=0;
 host.dataset.rollLeafArt='illuminated-parchment-v2';host.dataset.rollLeafPixels=c.width+'x'+c.height;host.dataset.rollLeafMotif=identity.motif;
 const hidden:{o:T.Object3D;visible:boolean}[]=[],instances:{o:T.InstancedMesh;data:Float32Array}[]=[];
 const matrix=new T.Matrix4(),worldMatrix=new T.Matrix4(),bounds=new T.Box3(),partBounds=new T.Box3();
 let foldedInstances=0,preservedLow=0;
 worldStage.updateMatrixWorld(true);
 // Bounds are derived from actual visible geometry, not from invisible picking
 // proxies or a whole road batch. Preserve all low relief and off-field objects.
 for(const o of worldStage.children){
  if(o.userData.popKind==='folio'||!o.visible||o instanceof T.Points)continue;
  if(o instanceof T.InstancedMesh){
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const local=o.geometry.boundingBox;if(!local)continue;
   const data=Float32Array.from(o.instanceMatrix.array);let changed=false;
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,matrix);worldMatrix.multiplyMatrices(o.matrixWorld,matrix);bounds.copy(local).applyMatrix4(worldMatrix);
    if(obstructsDiceField(bounds)){matrix.elements[13]-=100;o.setMatrixAt(i,matrix);changed=true;foldedInstances++;}
    else if(bounds.max.y<=baseY-.012)preservedLow++;
   }
   if(changed){instances.push({o,data});o.instanceMatrix.needsUpdate=true;}
  }else{
   bounds.makeEmpty();o.traverseVisible(node=>{if(node instanceof T.Mesh&&!(node instanceof T.InstancedMesh)){if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();if(node.geometry.boundingBox)bounds.union(partBounds.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld));}});
   if(!bounds.isEmpty()&&obstructsDiceField(bounds)){hidden.push({o,visible:o.visible});o.visible=false;}
  }
 }
 host.dataset.diceFieldMask='visible-bounds-v2';host.dataset.diceFieldInstances=String(foldedInstances);host.dataset.diceFieldLowPreserved=String(preservedLow);delete host.dataset.diceFieldRestored;
 renderer.shadowMap.needsUpdate=true;
 const saved=camera.clone();let shot:DiceCameraPose|null=null,subjects:DiceCameraPoint[]=[],rollProgress=0,shotTime=-1,viewW=0,viewH=0;
 let lastCameraAudit=-Infinity,lastBeat='';
 function reframe(readViewport=true){if(!camera||!renderer||!host||!host.isConnected)return;const w=readViewport||!viewW?Math.max(1,host.clientWidth):viewW,h=readViewport||!viewH?Math.max(1,host.clientHeight):viewH,aspect=w/h;
 if(viewW!==w||viewH!==h){viewW=w;viewH=h;const actual=renderer.getSize(sizeProbe);if(actual.x!==w||actual.y!==h)renderer.setSize(w,h,false);host.dataset.diceViewport=w+'x'+h;shot=null;}
 const target=diceCameraPose(subjects,rollProgress,aspect,reducedMotion),now=performance.now();shot=shot&&rollProgress>0&&!reducedMotion?blendDiceCamera(shot,target,subjects,aspect,shotTime<0?1/60:(now-shotTime)/1000):target;shotTime=now;
 const halfH=shot.halfH,halfW=halfH*aspect;Object.assign(camera,{left:-halfW,right:halfW,top:halfH,bottom:-halfH,zoom:1});const distance=16.2;camera.position.set(shot.x,shot.y+Math.sin(shot.pitch)*distance,shot.z+Math.cos(shot.pitch)*distance);camera.lookAt(shot.x,shot.y,shot.z);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);const beat=rollProgress===0?'grip':rollProgress<.65?'follow':rollProgress<1?'reveal':'result';if(beat!==lastBeat||readViewport||now-lastCameraAudit>=250){lastBeat=beat;lastCameraAudit=now;host.dataset.diceField='atlas-leaf-v1';host.dataset.diceCamera='subject-fit-v1';host.dataset.diceCameraBeat=beat;host.dataset.diceCameraExtent=halfH.toFixed(3);host.dataset.diceProjectedSize=(DICE_FIELD.scale*h/(2*halfH)).toFixed(1);}
 }
 diceFieldReframe=reframe;reframe();
 host.dataset.diceField='atlas-leaf-v1';host.dataset.diceFieldFolded=String(hidden.length+instances.length);let disposed=false;
 const field={root,valid:()=>!disposed&&stamp===revision&&!!renderer&&!renderer.getContext().isContextLost(),track(points:readonly DiceCameraPoint[],progress:number,settled=false){if(disposed||stamp!==revision)return;subjects=points.map(p=>({x:p.x*scale,y:baseY+p.y*scale,z:p.z*scale}));rollProgress=progress;if(settled){contactRing.visible=false;contactAt=-Infinity;}reframe(settled);},impact(hit:{strength:number;point?:readonly [number,number,number]}){if(disposed||reducedMotion||!hit.point||hit.strength<.23)return;contactRing.position.set(T.MathUtils.clamp(hit.point[0],-3.5,3.5),.008,T.MathUtils.clamp(hit.point[2],-2.1,2.1));contactAt=performance.now();contactStrength=hit.strength;contactRing.visible=true;if(host)host.dataset.diceContact='local-ring-v1';},draw(){if(disposed||stamp!==revision||!renderer)return;const now=performance.now();if(contactRing.visible){const pulse=contactHalo(contactStrength,now-contactAt);contactRing.material.opacity=pulse.opacity;contactRing.scale.setScalar(pulse.scale);if(pulse.done)contactRing.visible=false;}draw();},dispose(){if(disposed)return;disposed=true;if(diceFieldClose===field.dispose){diceFieldClose=null;diceFieldReframe=null;}owner.remove(root);
  const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>();root.traverse(o=>{if(o instanceof T.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const v of Object.values(m))if(v instanceof T.Texture)textures.add(v);}}});textures.forEach(t=>t.dispose());mats.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());
  if(stamp!==revision)return;for(const h of hidden)h.o.visible=h.visible;for(const i of instances){i.o.instanceMatrix.array.set(i.data);i.o.instanceMatrix.needsUpdate=true;}const restored=hidden.every(h=>h.o.visible===h.visible)&&instances.every(i=>i.data.every((v,n)=>v===i.o.instanceMatrix.array[n]));if(host)host.dataset.diceFieldRestored=String(restored);if(camera){camera.copy(saved);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);}if(host){delete host.dataset.diceField;delete host.dataset.diceFieldFolded;delete host.dataset.rollLeafArt;delete host.dataset.rollLeafPixels;delete host.dataset.rollLeafMotif;delete host.dataset.diceCamera;delete host.dataset.diceCameraBeat;delete host.dataset.diceCameraExtent;delete host.dataset.diceProjectedSize;delete host.dataset.diceContact;delete host.dataset.diceViewport;delete host.dataset.diceFieldMask;delete host.dataset.diceFieldInstances;delete host.dataset.diceFieldLowPreserved;}if(renderer)renderer.shadowMap.needsUpdate=true;draw();
 }};diceFieldClose=field.dispose;return field;
}
export function diceFieldPointer(clientX:number,clientY:number,bounded=true){if(!diceFieldReframe||!camera||!host)return null;const rect=host.getBoundingClientRect();if(!rect.width||!rect.height)return null;const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),camera);const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-DICE_FIELD.baseY),new T.Vector3());return p?{x:bounded?T.MathUtils.clamp(p.x/(DICE_FIELD.halfX*DICE_FIELD.scale),-1,1):p.x/(DICE_FIELD.halfX*DICE_FIELD.scale),z:bounded?T.MathUtils.clamp(p.z/(DICE_FIELD.halfZ*DICE_FIELD.scale),-1,1):p.z/(DICE_FIELD.halfZ*DICE_FIELD.scale)}:null;}
export function markDiceResult(){if(turnStage==='roll'){turnStage='result';if(host)host.dataset.turnCamera='result';}}
/** Retire only the current WebGL owner. A delayed loss from a retired canvas
 * must never destroy the replacement renderer. Rebuild at the selected quality. */
function retireRenderer(){
 clearTimeout(reflectionTimer);reflectionTimer=0;reflectionAttempted=false;
 const old=renderer,env=environment;renderer=null;environment=null;
 try{env?.dispose();}catch{}
 try{old?.dispose();}catch{}
}
export async function sync(wrap:HTMLElement,svg:SVGSVGElement){
 const handoff=arrivalHandoff;arrivalHandoff=null;detach();const stamp=revision;
 try{
  if(!renderer){
   renderer=new T.WebGLRenderer({antialias:!lightQuality(),powerPreference:lightQuality()?'low-power':'high-performance'});renderer.setPixelRatio(Math.min(profile().dpr,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
   if(!lightQuality()&&!deferredEnvironment){try{environment=bakeReflection(renderer);}catch(e){console.warn('Optional reflection startup',e);}}
   renderer.domElement.className='three-board-canvas';bindOrbit(renderer.domElement);
   const owner=renderer;
   owner.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(renderer!==owner)return;const previous=host;if(perfRecording)perfRecoveries++;detach();retireRenderer();if(previous){previous.dataset.rendererFailure='context-lost';previous.dispatchEvent(new CustomEvent('board-renderer-failure',{bubbles:true}));}});
   renderer.domElement.addEventListener('click',e=>{
    if(leafTurning||performance.now()<ignoreClickUntil||cameraMoving||!host||!camera||!source||host.querySelector('.motion-stage')||document.querySelector('.modal'))return;
    const r=renderer!.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);
    const hits=ray.intersectObjects(picks,false).filter(h=>h.object.visible||h.object.userData.batchedPick===true);const hit=hits[0];if(hit)source.querySelector('[data-position="'+hit.object.userData.position+'"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}));
   });
  }
  if(stamp!==revision||!wrap.isConnected)return;
  host=wrap;source=svg;wrap.dataset.readingHandoff='fresh';scene=new T.Scene();reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;const round=Number(svg.getAttribute('data-round')),art=artForRound(round),weather=atmosphereForRound(round),lighting=lightingForRound(round),rig=cinematicRigForRound(round),finish=finishForRound(round),surface=atelierSurfaceForRound(round);scene.background=new T.Color(art.sky);scene.environment=environment?.texture??null;scene.environmentIntensity=lighting.environment;renderer.toneMappingExposure=lighting.exposure*rig.exposureScale;
  camera=new T.OrthographicCamera(-7.3,7.3,5.5,-5.5,.1,80);camera.position.set(0,15,8);camera.lookAt(0,0,0);
  scene.add(new T.HemisphereLight(rig.skyTint,rig.groundTint,lighting.hemisphere));
  const key=new T.DirectionalLight(rig.keyTint,lighting.keyPower*rig.keyScale);key.position.set(...lighting.key);key.castShadow=true;key.shadow.mapSize.set(profile().shadow,profile().shadow);shadowKey=key;setBookShadowBounds();key.shadow.normalBias=.012;key.shadow.bias=-.00012;key.shadow.radius=lighting.shadowRadius;scene.add(key);
  const fill=new T.DirectionalLight(rig.fillTint,lighting.fillPower*rig.fillScale);fill.position.set(...rig.fill);scene.add(fill);
  const rim=new T.DirectionalLight(lighting.rimColor,lighting.rimPower*rig.rimScale);rim.position.set(...rig.rim);scene.add(rim);
  encounterRig={fill,rim,fillColor:fill.color.clone(),rimColor:rim.color.clone(),fillPower:fill.intensity,rimPower:rim.intensity};
  const stage=new T.Group();scene.add(stage);bookStage=stage;
  const wood=mat(art.wood,.05,finish.wood),brass=mat(art.gold,surface.metalness,surface.brassRoughness),stone=mat(art.rock,0,finish.stone),dark=mat(0x263e36),roof=mat(art.roof,.03,finish.roof),leaf=mat(art.leaf,0,.94);
  surfaceRelief(wood,'wood',art.ground);surfaceRelief(stone,'stone',art.ground);wood.bumpScale=surface.woodBump;stone.bumpScale=surface.stoneBump;brass.roughnessMap=brass.bumpMap=finishTexture('brass');brass.bumpScale=.0045;roof.roughnessMap=roof.bumpMap=finishTexture('roof');roof.bumpScale=.014;
  presentation(stage,art,brass,wood,lighting,surface,round);if(round===1)wrap.dataset.dawnFolio='illuminated-sun-v1';const root=new T.Group();stage.add(root);worldStage=root;
  const mirror=svg.getAttribute('data-mirror')==='true',points=routePoints(mirror),smooth=routeSamples(points),current=Number(svg.getAttribute('data-current-position'));
  const sites=composeScenicSites(scenicSites(smooth,round),round),biome=biomeForRound(round),terrain=mat(0xffffff),numbers=numberPlaques(points),planting=composePlanting(vegetationLayout(smooth,sites,biome,numbers),sites,round);if(round===1&&sites[0])dawnHeroAim=world(sites[0].x,sites[0].y,.4);surfaceRelief(terrain,'terrain','#f0e2c3');const landscapeURL=svg.querySelector('.atlas-landscape')?.getAttribute('href')??'';
  const cachedPainting=landscapeURL?cachedImage(landscapeURL):undefined,paintedNow=!!(cachedPainting?.complete&&cachedPainting.naturalWidth);wrap.dataset.preloadedFolio=String(paintedNow);
  terrain.map=codexPaper(art,round,points,planting,lighting,paintedNow?cachedPainting:undefined,sites);terrain.bumpScale=surface.folioBump;terrain.roughness=surface.paperRoughness;
  wrap.dataset.paintedFolio=paintedNow?'ready':landscapeURL?'loading':'fallback';
  if(landscapeURL&&!paintedNow){
   const image=cachedPainting??new Image();const applyPainting=()=>{
    if(stamp!==revision||!host||!image.naturalWidth)return;
    const previous=terrain.map;terrain.map=codexPaper(art,round,points,planting,lighting,image,sites);previous?.dispose();terrain.needsUpdate=true;
    host.dataset.paintedFolio='ready';if(host.classList.contains('three-ready'))requestDraw();
   };
   image.addEventListener('load',applyPainting,{once:true});image.addEventListener('error',()=>{if(stamp===revision&&host)host.dataset.paintedFolio='fallback';},{once:true});
   if(!cachedPainting){rememberImage(landscapeURL,image);image.src=landscapeURL;}
   else if(image.complete&&!image.naturalWidth)wrap.dataset.paintedFolio='fallback';
  }const folio=reliefMesh(smooth,art,terrain,sites,round);folio.userData.popKind='folio';root.add(folio);
  const decorationCount=scenery(root,smooth,wood,leaf,stone,art,sites,biome,planting,round);scenicVignettes(root,sites,art,stone,leaf,brass,biome,weather,lighting,finish,surface,round);
  const roadCount=roadMesh(root,smooth,stone,dark,art);
  visitedTrail=new T.Mesh(new T.BufferGeometry(),mat(0xf6d289,.4,.35));visitedTrail.castShadow=true;visitedTrail.receiveShadow=true;root.add(visitedTrail);updateVisitedTrail(current,mirror);
  const batchGroups=new Map<string,T.Mesh[]>();const queueCellBatch=(key:string,source:T.Mesh)=>{const group=batchGroups.get(key)??[];group.push(source);batchGroups.set(key,group);};
  const signMats:Record<string,T.Material>={grain:mat(0xc3a05b),water:mat(0x447e85),fire:mat(0xa55c42),stone:mat(0x87908a)};
  const ringMat=mat(art.accent,.55,.3),sealMat=mat(0x6daaa0,.4,.25),dangerMat=mat(0xe17759,.15,.4);tacticalMaterials={ring:ringMat,seal:sealMat,danger:dangerMat};
  const standardRing=new T.TorusGeometry(.235+.045,.025,8,24),specialRing=new T.TorusGeometry(.29+.045,.025,8,24),targetPlane=new T.PlaneGeometry(.98,.98);
  const glowTex=auraTexture();destinationGlow=new T.MeshBasicMaterial({map:glowTex,color:art.accent,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending});arrivalGlow=new T.MeshBasicMaterial({map:glowTex,color:0xffe6aa,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending});
  let artCount=0,landmarkCount=0;const landmarkTypes=new Set<string>(),loaded=new Set<string>(),landmarkPrototypes=new Map<string,T.Group>(),groundPigment=Number.parseInt(art.ground.slice(1),16),palette=miniaturePalette(groundPigment);const onArt=(url:string)=>{loaded.add(url);if(host)host.dataset.artTextures=String(loaded.size);if(host?.classList.contains('three-ready'))requestDraw();};
  for(const el of svg.querySelectorAll('.atlas-cell')){
   const n=Number(el.getAttribute('data-position')),glyph=el.getAttribute('data-glyph')??'stone',tile=el.querySelector('.tile')!,p=points[n],g=new T.Group(),special=el.classList.contains('landmark');
   g.userData.popKind='cell';g.userData.popIndex=n-1;g.userData.popCount=63;g.userData.popLandmark=special;g.position.copy(world(p.x,p.y));root.add(g);const isActive=tile.classList.contains('active'),possible=tile.classList.contains('possible'),danger=tile.classList.contains('threatened'),sealed=tile.classList.contains('sealed');
   const r=special?.29:.235,base=cylinder(g,brass,r,.13,0,.14,0);base.userData.position=n;picks.push(base);queueCellBatch('base:'+r,base);
   const top=cylinder(g,special?stone:(signMats[glyph]??stone),r*.88,.055,0,.23,0);top.userData.position=n;picks.push(top);queueCellBatch('top:'+r+':'+top.material.uuid,top);
   if(special){landmarkCount++;landmarkTypes.add(glyph);let prototype=landmarkPrototypes.get(glyph);if(!prototype){prototype=monument(glyph,stone,brass,wood,roof,leaf,dark,palette);landmarkPrototypes.set(glyph,prototype);}const m=prototype.clone(true);m.position.z=-.055;g.add(m);registerLiving(m,n,p,current);m.traverse(o=>{if(o instanceof T.Mesh){o.userData.position=n;picks.push(o);}});}
   else{const url=el.querySelector('.tile-art')?.getAttribute('href');if(url){artCount++;const disc=artDisc(g,url,r*.855,0,.262,0,stamp,()=>onArt(url),true);disc.userData.position=n;picks.push(disc);}const accent=torus(g,brass,url?r*.88:.115,url?.006:.014,0,.271,0);accent.userData.position=n;picks.push(accent);queueCellBatch('accent:'+r+':'+Boolean(url),accent);const icon=new T.Group();
    if(glyph==='grain'){for(const k of [-1,0,1]){const stalk=box(icon,brass,.012,.075,.018,k*.045,.32,0);stalk.rotation.z=k*-.2;for(let j=0;j<2;j++)sphere(icon,brass,.024,k*.045,.34+j*.025,0,.75,1,.65);}}
    else if(glyph==='water'){sphere(icon,stone,.066,0,.32,0,.75,1.1,.75);}
    else if(glyph==='fire'){const flame=mesh(new T.ConeGeometry(.066,.14,9),brass,0,.33,0);icon.add(flame);}
    else{const rock=mesh(new T.IcosahedronGeometry(.09,0),stone,0,.32,0);icon.add(rock);}if(!url)g.add(compact(icon));else{icon.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});}}
   const ring=new T.Mesh(special?specialRing:standardRing,danger?dangerMat:sealed&&!possible&&!isActive?sealMat:ringMat);ring.position.y=.24;ring.rotation.x=-Math.PI/2;ring.castShadow=true;ring.receiveShadow=true;ring.visible=isActive||possible||danger||sealed;g.add(ring);
   const aura=new T.Mesh(targetPlane,destinationGlow);aura.position.copy(world(p.x,p.y,.185));aura.rotation.x=-Math.PI/2;aura.renderOrder=2;aura.visible=possible&&!danger;root.add(aura);glowMeshes.push(aura);tacticalCells.set(n,{ring,aura,active:isActive,danger,sealed,possible});if(isActive)arrivalMarker=groundAura(root,arrivalGlow,p.x,p.y,.54);
   if(sealed){cylinder(g,sealMat,.087,.035,r*.82,.29,r*.48);torus(g,brass,.065,.011,r*.82,.317,r*.48);const url=el.querySelector('.seal-medallion')?.getAttribute('href');if(url){artCount++;artDisc(g,url,.069,r*.82,.318,r*.48,stamp,()=>onArt(url));}}
   const numPos=numbers[n-1],highlight=isActive||possible,plaque=new T.Mesh(new T.PlaneGeometry(.36,.215),new T.MeshBasicMaterial({map:labelTexture(n,highlight),transparent:true,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));plaque.scale.setScalar(highlight?1.12:1);plaque.rotation.order='YXZ';plaque.rotation.x=-Math.PI/2;plaque.position.set((numPos.x-p.x)/40,.34,(numPos.y-p.y)/40);g.add(plaque);plaque.userData.position=n;picks.push(plaque);cellNumbers.push({mesh:plaque,n,highlight,x:numPos.x,y:numPos.y});
  }
  buildCellBatches(root,batchGroups);
  const usedPalette=new Set<T.Material>();for(const prototype of landmarkPrototypes.values())prototype.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material))usedPalette.add(o.material);});for(const material of Object.values(palette))if(!usedPalette.has(material))material.dispose();
  const start=points[0],entry=new T.Group();entry.userData.popKind='entry';entry.position.copy(world(start.x,start.y));cylinder(entry,brass,.19,.12,0,.15,0);root.add(entry);
  pawn=new T.Group();const portrait=svg.querySelector('.pawn-art')?.getAttribute('href')??'',id=Number(portrait.match(/P0([1-6])/)?.[1]??1);
  cylinder(pawn,dark,.235,.085,0,.205,0,.222);cylinder(pawn,brass,.220,.018,0,.17,0);cylinder(pawn,stone,.203,.021,0,.256,0);torus(pawn,ringMat,.217,.015,0,.251,0);compact(pawn);pawnId=id;resetWanderer();pawnBody=characterBody(id,stone,brass,dark,groundPigment);pawn.add(pawnBody);pawnHeading=0;
  if(portrait){const cameo=artDisc(pawn,portrait,.074,0,.256,.14,stamp,()=>onArt(portrait));artCount++;}pawn.userData.popKind='pawn';root.add(pawn);
  const p=points[current]??points[0];pawn.position.copy(world(p.x,p.y));if(!current)arrivalMarker=groundAura(root,arrivalGlow,p.x,p.y,.45);stride=0;
  if(!glowMeshes.some(m=>m.material===destinationGlow))destinationGlow.dispose();if(!glowMeshes.some(m=>m.material===arrivalGlow))arrivalGlow.dispose();if(!glowMeshes.length)glowTex.dispose();
  fx=mesh(new T.TorusGeometry(.32,.021,8,28),new T.MeshBasicMaterial({color:0xffe6a1,transparent:true,opacity:.85}));fx.rotation.x=-Math.PI/2;fx.visible=false;root.add(fx);createCelebration(root);
  wrap.prepend(renderer.domElement);wrap.classList.add('three-ready');wrap.dataset.renderer='three-webgl';wrap.dataset.boardQuality=mobileQuality?'mobile':requestedQuality;wrap.dataset.boardEnvironment=environment?'room':deferredEnvironment&&!lightQuality()&&!reflectionAttempted?'pending':'direct';wrap.dataset.boardDpr=String(renderer.getPixelRatio());wrap.dataset.boardAntialias=String(!lightQuality());wrap.dataset.boardAnisotropy=String(textureAnisotropy());wrap.dataset.meshCells=String(svg.querySelectorAll('.atlas-cell').length);wrap.dataset.decorations=String(decorationCount.trees);wrap.dataset.understory=String(decorationCount.understory);wrap.dataset.vegetationBatches=String(decorationCount.batches);wrap.dataset.vegetationArt='sculpted-grove-v1';wrap.dataset.botanicalArt=botanicalForRound(round).name;wrap.dataset.dioramaMotion=dioramaWindForRound(round).name;wrap.dataset.dioramaBatches=String(windBatches.length);wrap.dataset.dioramaOrnaments=String(windOrnament?1:0);wrap.dataset.dioramaTick='0';wrap.dataset.botanicalTriangles=String(decorationCount.botanicalTriangles);wrap.dataset.artTheme=art.name;wrap.dataset.lighting=lighting.name;wrap.dataset.cinematicLighting=rig.name;wrap.dataset.lightRig='four-source-v2';wrap.dataset.encounterLighting='cue-envelope-v1';wrap.dataset.lightingAudit='renderer-counters-v1';wrap.dataset.lightCount=String(scene.children.filter(o=>o instanceof T.Light).length);wrap.dataset.shadowCasters=String(scene.children.filter(o=>o instanceof T.DirectionalLight&&o.castShadow).length);wrap.dataset.encounterLight='chapter-rest';wrap.dataset.shadowMaps='1';wrap.dataset.shadowFraming='book-light-space-v1';wrap.dataset.contactShading='baked-folio';wrap.dataset.contactDepth='directional-lobes-v1';wrap.dataset.materialArt='atelier-pbr-v1';wrap.dataset.surfaceFinish=surface.name;wrap.dataset.materialRefinement='restored-surfaces-v1';wrap.dataset.waterArt='analytic-fresnel-v2';wrap.dataset.biome=biome.id;wrap.dataset.grove=biome.grove;wrap.dataset.scenicFeature=biome.feature;wrap.dataset.chapterVista=vistaForRound(round).name;wrap.dataset.chapterComposition=compositionForRound(round).name;wrap.dataset.compositionArt='focal-clearings-v1';wrap.dataset.worldAudit='bounded-motion-v1';wrap.dataset.compositionFocus=sites[0]?Math.round(sites[0].x)+','+Math.round(sites[0].y):'none';wrap.dataset.chapterVistaCount=String(sites.length?1:0);wrap.dataset.chapterVistaParts=String(sites.length?vistaForRound(round).parts.length:0);wrap.dataset.atmosphere=weather.motif;wrap.dataset.atmosphereParticles=String(weather.count);wrap.dataset.presentation='open-codex-v1';wrap.dataset.cameraDirector='director-v7';wrap.dataset.cameraAudit='projection-and-plaques-v1';wrap.dataset.playerFraming='inward-focus-v1';wrap.dataset.cameraContinuity='book-and-arrival-v1';wrap.dataset.encounterCamera='authored-shots-v1';wrap.dataset.popupArt='staggered-v1';wrap.dataset.folioArt='illuminated-v1';wrap.dataset.chapterIdentity=identityForRound(round).motif;wrap.dataset.chapterPaper=identityForRound(round).paper;wrap.dataset.numberLayout='edge-plaques';wrap.dataset.numberPlaques=String(cellNumbers.length);wrap.dataset.surfaceArt='atlas-materials-v2';wrap.dataset.illustrationArt='painted-inlays-v1';wrap.dataset.landmarkArt='collector-v2';wrap.dataset.landmarkPrototypes=String(landmarkPrototypes.size);wrap.dataset.landmarkFinish='polychrome';wrap.dataset.livingArt='articulated-v2';wrap.dataset.landmarkReaction='none';wrap.dataset.landmarkReactionParts='0';wrap.dataset.encounterArt='choreographed-v2';wrap.dataset.encounterStage='rest';wrap.dataset.encounterSlots=String(encounterSlots.length);wrap.dataset.livingParts=String(livingRigs.length);wrap.dataset.livingKinds=String(new Set(livingRigs.map(r=>r.kind)).size);wrap.dataset.landmarkCount=String(landmarkCount);wrap.dataset.landmarkTypes=String(landmarkTypes.size);wrap.dataset.pavingStones=String(roadCount);wrap.dataset.articulatedParts=String(pawnLegs.length+pawnWings.length+pawnArms.length);wrap.dataset.pawnArt='travellers-v2';wrap.dataset.wandererArt='living-v1';wrap.dataset.wandererProfile=wandererProfile(id).name;wrap.dataset.miniatureFinish=miniatureDesign(id).name;wrap.dataset.miniatureMaterial=miniatureFinish(id).name;wrap.dataset.miniatureSilhouette=silhouetteFinish(id,groundPigment).name;wrap.dataset.landmarkSilhouette='pigment-separation-v1';wrap.dataset.miniatureDetails=String(miniatureDesign(id).details.length);wrap.dataset.destinationLights=String(glowMeshes.filter(m=>m.visible).length);wrap.dataset.sceneHandoff='fresh';wrap.dataset.sceneReuseCount='0';wrap.dataset.tacticalChanges='0';wrap.dataset.scenicSites=String(sites.length);wrap.dataset.scenicKind=sites[0]?.kind??'none';wrap.dataset.pawnModel='P0'+id;wrap.dataset.sceneRevision=String(stamp);wrap.dataset.artSurfaces=String(artCount);wrap.dataset.artTextures=String(loaded.size);atmosphere(root,art,weather,round,smooth,numbers);renderer.shadowMap.needsUpdate=true;
  const nextMode=wrap.dataset.camera==='cinema'?'cinema':wrap.dataset.camera==='focus'?'focus':'overview';if(nextMode!==cameraMode)orbit=orbitPreset(nextMode);cameraMode=nextMode;cameraX=p.x;cameraY=p.y;focus=cameraMode!=='overview';turnStage=document.querySelector('.throw-pad')?'grip':document.querySelector('.dice-stage')?'roll':'prep';turnPose=turnCameraPose(turnStage,cameraMode,orbit.zoom,reducedMotion);wrap.dataset.turnCamera=turnStage;publishOrbit();observer=new ResizeObserver(size);observer.observe(wrap);const shell=wrap.closest('.immersive-shell');for(const el of shell?.querySelectorAll('.hud-top,.hud-bottom')??[])observer.observe(el);size();
  const identity={round:svg.getAttribute('data-round')??'',mirror:svg.getAttribute('data-mirror')??'',mode:cameraMode,position:current};
  if(handoff&&canHandoff(handoff.identity,identity,true)&&!reducedMotion){wrap.dataset.cameraHandoff='arrival';updateCamera(true,handoff.camera);}else wrap.dataset.cameraHandoff='none';
 }catch(e){console.warn('Three board setup error',e);detach();retireRenderer();wrap.dataset.renderer='svg';wrap.dataset.rendererFailure=e instanceof Error?e.message:'setup-error';wrap.dispatchEvent(new CustomEvent('board-renderer-failure',{bubbles:true}));}
}
export function active(svg:SVGSVGElement){return source===svg&&!!pawn&&host?.dataset.renderer==='three-webgl'&&host.dataset.first3dFrame==='true'&&!!renderer&&!renderer.getContext().isContextLost();}
function idOffset(){return host?.dataset.pawnModel==='P01'?Math.PI/2:0;}
/** Follow the ground, not the hopping body. The camera looks ahead to the next
 * destination, then settles on the actual landmark; the player's orbit is never mutated. */
export function move(x:number,y:number,alpha:number,hop:number,burst:boolean,journey?:{x:number;y:number;special:boolean;settled:boolean;cell:number;jump?:boolean;cue?:Cue;holdMs?:number;remainingMs?:number;groundY?:number;lookahead?:Readonly<{x:number;y:number}>}){
 if(!pawn)return;
 const now=performance.now(),dt=journeyLast?journeyDelta(now-journeyLast):16;journeyLast=now;
 const groundY=journey?.groundY??y+11+hop,p=world(x,groundY,hop*.052);
 const shadowPose:ShadowPose={x:p.x,y:p.y,z:p.z,alpha,settled:!!journey?.settled,cell:journey?.cell??-1};
 const animatedCaster=!!journey&&(!journey.settled||journey.special)||livingRigs.some(r=>r.reactionAt>=0&&now-r.reactionAt<850);
 if(renderer&&journeyShadowDue(now,journeyShadow,lastShadowPose,shadowPose,animatedCaster)){renderer.shadowMap.needsUpdate=true;journeyShadow=now;lastShadowPose=shadowPose;}
 if(pawnBody){
  const dx=p.x-pawn.position.x,dz=p.z-pawn.position.z,travel=Math.hypot(dx,dz),moving=travel>.003;
  if(moving){const heading=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(heading-pawnHeading),Math.cos(heading-pawnHeading));pawnHeading+=delta*(1-Math.exp(-dt/85));if(alpha>.45)stride+=Math.min(travel,.16)*19;}
  pawnBody.rotation.y=pawnHeading-idOffset();
  const grounded=journey?.settled??!moving;
  if(pawnHop>.15&&hop<.15&&alpha>.9)pawnLandingAt=now;
  pawnMoving=moving&&!grounded&&alpha>.45;pawnHop=hop;pawnAlpha=alpha;
  if(pawnMoving&&pawnReaction!==null){pawnReaction=null;pawnReactionAt=-1;}

 }
 pawn.position.copy(p);pawn.scale.setScalar(Math.max(.12,alpha));
 if(fx){fx.position.copy(p);fx.position.y=.28;fx.visible=!!journey?.special&&journey.settled;}
 for(const slot of encounterSlots){if(!slot.group.visible)continue;if(journey?.settled&&journey.cell===slot.cell&&journey.cue===slot.cue)slot.elapsed=Math.max(slot.elapsed,journey.holdMs??0);else slot.group.visible=false;}
 stageEncounterLight(journey?.cue,!!journey?.settled,journey?.holdMs??0,journey?.remainingMs??0,dt);
 const shot=encounterShot(journey,cameraMode,orbit.zoom,reducedMotion);
 if(journey&&host){host.dataset.journeyCell=String(journey.cell);host.dataset.journeyCamera=journey.special&&journey.settled?'hold':'track';host.dataset.encounterShot=shot.name;host.dataset.routeAnticipation=journey.lookahead?'active':'none';}
 if(focus){
  turnPose=releaseTurnCamera(turnPose,dt);
  const blend=1-Math.exp(-dt/160);journeyPitch=T.MathUtils.lerp(journeyPitch,shot.pitch,blend);journeyHeight=T.MathUtils.lerp(journeyHeight,shot.height,blend);
  const next=directJourney({x:cameraX,y:cameraY,zoom:journeyZoom},x,groundY,journey,dt,cameraMode,orbit.zoom,reducedMotion);
  cameraX=next.x;cameraY=next.y;journeyZoom=next.zoom;updateCamera();
 }else draw();
}
/** The UI owns the turn clock. Losing the GPU must not cancel the turn. */
export function beginJourney(){
 const stamp=revision;cancelAnimationFrame(raf);stopCamera();resetWanderer();resetEncounterLight();animating=true;turnStage='journey';if(host)host.dataset.turnCamera='journey';journeyFrame=null;journeyPitch=0;journeyHeight=0;journeyLast=0;journeyShadow=0;lastShadowPose=null;
 return ()=>{if(stamp!==revision)return;animating=false;for(const slot of encounterSlots)slot.group.visible=false;journeyFrame=null;resetWanderer();resetEncounterLight();journeyPitch=0;journeyHeight=0;journeyZoom=1;journeyLast=0;lastShadowPose=null;if(renderer)renderer.shadowMap.needsUpdate=true;};
}
export function animate(duration:number,update:(p:number)=>void){
 cancelAnimationFrame(raf);animating=true;journeyLast=0;journeyShadow=0;let previous=performance.now(),elapsed=0,stopped=false;const tick=(now:number)=>{if(stopped)return;elapsed+=document.hidden?0:journeyDelta(now-previous);previous=now;const p=Math.min(1,elapsed/Math.max(1,duration));update(p);if(p<1&&!stopped)raf=requestAnimationFrame(tick);else animating=false;};raf=requestAnimationFrame(tick);return ()=>{stopped=true;animating=false;journeyZoom=1;journeyLast=0;cancelAnimationFrame(raf);};
}
