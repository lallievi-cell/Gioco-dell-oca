import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOARD_ART,artForRound,terrainElevation} from '../src/ui/board-art.ts';
import {routePoints,routeSamples} from '../src/ui/board-layout.ts';
test('eight distinct art directions without changing route',()=>{assert.equal(BOARD_ART.length,8);assert.equal(new Set(BOARD_ART.map(x=>x.ground)).size,8);assert.equal(artForRound(1).name,'Alba dorata');assert.equal(artForRound(99),BOARD_ART[7]);});
test('terrain is flat on and near the exact game route',()=>{for(const mirror of [false,true]){const route=routeSamples(routePoints(mirror));for(const p of route)assert.equal(terrainElevation(p.x,p.y,route,.4),0);for(const [x,y] of [[0,0],[520,420],[260,210]]){const h=terrainElevation(x,y,route,.4);assert.ok(h>=0&&h<=.4);}}});

import {scenicSites,scenicHeight} from '../src/ui/board-art.ts';
test('scenic clearings remain separated from every route and the board edge',()=>{for(const mirror of [false,true]){const route=routeSamples(routePoints(mirror));for(let round=1;round<=8;round++){const sites=scenicSites(route,round);assert.ok(sites.length>=2);assert.equal(sites[0].kind,round===6?'ember':round>=7?'moon':'water');for(const p of sites){assert.ok(p.radius>=19&&p.radius<=34);assert.ok(route.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>=p.radius+25));assert.ok(p.x-p.radius>=9&&p.y-p.radius>=9&&p.x+p.radius<=511&&p.y+p.radius<=411);assert.equal(scenicHeight(p.x,p.y,route,.4,sites),0);}for(const p of route)assert.equal(scenicHeight(p.x,p.y,route,.4,sites),0);}}});

import {roadStones,terrainTone} from '../src/ui/board-art.ts';
test('paving samples physical length rather than curve subdivision count',()=>{assert.equal(roadStones([{x:0,y:0},{x:44,y:0}]).length,4);assert.deepEqual(roadStones([{x:0,y:0},{x:22,y:0},{x:44,y:0}]),roadStones([{x:0,y:0},{x:44,y:0}]));assert.equal(roadStones([]).length,0);for(const mirror of [false,true]){const route=routeSamples(routePoints(mirror)),stones=roadStones(route);assert.ok(stones.length>100);assert.ok(stones.every(p=>p.length>0&&p.length<=11.000001));assert.ok(terrainTone(0,0,route,0).shade>=.66);}});

import {BIOMES,biomeForRound} from '../src/ui/board-art.ts';
test('eight unique chapter silhouettes and scenic motifs stay within the decoration budget',()=>{
 assert.equal(BIOMES.length,8);for(const field of ['id','grove','feature','seed'] as const)assert.equal(new Set(BIOMES.map(b=>b[field])).size,8);
 for(let round=1;round<=8;round++){const b=biomeForRound(round);assert.equal(b,BIOMES[round-1]);assert.ok(b.density>=32&&b.density<=56);assert.ok(b.treeScale>=.85&&b.treeScale<=1.1);assert.equal(b.crowns.length,3);}
 assert.equal(biomeForRound(NaN),BIOMES[0]);assert.equal(biomeForRound(99),BIOMES[7]);
});

import {ATMOSPHERES,atmosphereForRound} from '../src/ui/board-art.ts';
test('each chapter has a distinct bounded atmosphere and stable surface parameters',()=>{
 assert.equal(ATMOSPHERES.length,8);assert.equal(new Set(ATMOSPHERES.map(a=>a.motif)).size,8);
 for(let i=0;i<8;i++){const a=atmosphereForRound(i+1);assert.equal(a,ATMOSPHERES[i]);assert.ok(a.count>=24&&a.count<=36);assert.ok(a.opacity>0&&a.opacity<=.7);assert.ok(a.waterFlow>0&&a.waterFlow<=1.1);assert.ok(a.waterGlint<=1.2);}
 assert.equal(atmosphereForRound(NaN),ATMOSPHERES[0]);assert.equal(atmosphereForRound(99),ATMOSPHERES[7]);
});

import {pageContour,parchmentWeight,numberPlaques} from '../src/ui/board-art.ts';
test('the open book fold preserves route elevations and scenery and numbers sit outside their own tile centres',()=>{
 for(const mirror of [false,true]){
  const points=routePoints(mirror),route=routeSamples(points),sites=scenicSites(route,1),labels=numberPlaques(points);
  assert.equal(labels.length,63);
  for(const p of route)assert.equal(pageContour(p.x,p.y,route,sites),0);
  for(const p of sites)assert.equal(pageContour(p.x,p.y,route,sites),0);
  labels.forEach((p,i)=>{const d=Math.hypot(p.x-points[i+1].x,p.y-points[i+1].y);assert.ok(d>=15.999&&d<=22.001);assert.ok(Number.isFinite(p.clearance));});
 }
 assert.equal(parchmentWeight(260,210),0);assert.equal(parchmentWeight(530,210),1);
});

import {turningLeaf} from '../src/ui/board-art.ts';
test('page curl keeps its hinge and preserves leaf arc length',()=>{
 const width=6.5;assert.ok(Math.hypot(...turningLeaf(0,.5,width))<1e-8);
 assert.ok(Math.abs(turningLeaf(1,0,width)[0]-width)<1e-8);
 assert.ok(Math.abs(turningLeaf(1,1,width)[0]+width)<1e-8);
 for(const p of [0,.25,.5,.75,1]){let length=0,a=turningLeaf(0,p,width);for(let i=1;i<=128;i++){const b=turningLeaf(i/128,p,width);length+=Math.hypot(b[0]-a[0],b[1]-a[1]);a=b;}assert.ok(Math.abs(length-width)<.001);}
});

import {vegetationLayout} from '../src/ui/board-art.ts';
test('sculpted groves have deterministic bounded off-route planting in all chapters',()=>{
 for(const mirror of [false,true])for(let round=1;round<=8;round++){
  const route=routeSamples(routePoints(mirror)),sites=scenicSites(route,round),biome=biomeForRound(round),layout=vegetationLayout(route,sites,biome);
  assert.deepEqual(layout,vegetationLayout(route,sites,biome));assert.ok(layout.trees.length>10&&layout.trees.length<=biome.density);assert.ok(layout.understory.length>0&&layout.understory.length<=96);
  for(const p of [...layout.trees,...layout.understory]){assert.ok(route.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=20+p.radius));assert.ok(sites.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=q.radius+p.radius+7));assert.ok(p.x-p.radius>=18&&p.x+p.radius<=502&&p.y-p.radius>=18&&p.y+p.radius<=402);}
 }
});

import {CHAPTER_LIGHTING,lightingForRound,folioUV} from '../src/ui/board-art.ts';
test('each of eight chapter lighting profiles is bounded and distinct',()=>{
 assert.equal(CHAPTER_LIGHTING.length,8);assert.equal(new Set(CHAPTER_LIGHTING.map(a=>a.name)).size,8);
 for(let i=0;i<8;i++){const a=lightingForRound(i+1);assert.equal(a,CHAPTER_LIGHTING[i]);assert.ok(a.key[1]>=8&&a.key[1]<=16);assert.ok(a.keyPower>=2&&a.keyPower<=3);assert.ok(a.rimPower<=.6&&a.environment<=.7);assert.ok(a.shadowRadius>=1.8&&a.shadowRadius<=2.6);assert.ok(a.contact>=.15&&a.contact<=.24);}
 assert.equal(lightingForRound(NaN),CHAPTER_LIGHTING[0]);assert.equal(lightingForRound(999),CHAPTER_LIGHTING[7]);
});
test('baked folio occlusion aligns with the extended page mesh',()=>{
 assert.deepEqual(folioUV(260,210),{u:.5,v:.5});const p=folioUV(-8.8,-8.8),q=folioUV(528.8,428.8);
 assert.ok(Math.hypot(p.u,p.v)<1e-8);assert.ok(Math.hypot(q.u-1,q.v-1)<1e-8);
});

import {MATERIAL_FINISHES,finishForRound} from '../src/ui/board-art.ts';
test('chapter finishes are bounded, distinct and keep molten basins less glossy than water',()=>{
 assert.equal(MATERIAL_FINISHES.length,8);
 assert.equal(new Set(MATERIAL_FINISHES.map(m=>JSON.stringify(m))).size,8);
 for(let round=1;round<=8;round++){const m=finishForRound(round);assert.equal(m,MATERIAL_FINISHES[round-1]);for(const k of ['stone','wood','brass','roof','waterGloss'] as const)assert.ok(m[k]>0&&m[k]<=1);assert.ok(m.waveScale>=.6&&m.waveScale<=1.2);assert.ok(m.shore>=.1&&m.shore<=.2);}
 assert.ok(finishForRound(6).waterGloss<finishForRound(3).waterGloss);assert.equal(finishForRound(NaN),MATERIAL_FINISHES[0]);
});

import {codexAwakening} from '../src/ui/board-art.ts';
test('codex awakening holds the closed hinge then opens before growing the board',()=>{
 const a=codexAwakening(0),b=codexAwakening(.59),c=codexAwakening(1);
 assert.equal(a.hinge,-Math.PI);assert.equal(a.growth,0);assert.equal(a.opened,false);
 assert.ok(Math.abs(b.hinge)<1e-8);assert.equal(b.opened,true);assert.equal(b.growth,0);
 assert.ok(Math.abs(c.hinge)<1e-8);assert.equal(c.growth,1);
 let prev=a;for(let i=1;i<=100;i++){const p=codexAwakening(i/100);assert.ok(p.hinge>=prev.hinge&&p.growth>=prev.growth);prev=p;}
});

import {popupRise,popupTimeline} from '../src/ui/board-art.ts';
test('pop-up orchestration reveals route in order and restores exact endpoints',()=>{
 assert.equal(popupTimeline(0).road,0);assert.equal(popupTimeline(1).road,1);assert.equal(popupTimeline(1).pawn,1);
 for(let n=0;n<63;n++){assert.equal(popupRise(0,n,63,.19,.48,.24),0);assert.equal(popupRise(1,n,63,.19,.48,.24),1);for(let i=0;i<=100;i++){const r=popupRise(i/100,n,63,.19,.48,.24);assert.ok(r>=0&&r<=1.05);}}
 assert.ok(popupRise(.37,0,63,.12,.48,.19)>popupRise(.37,62,63,.12,.48,.19));
 assert.equal(popupTimeline(.7).pawn,0);
});

import {livingPose,landmarkResponds} from '../src/ui/board-art.ts';
test('living miniatures keep bounded poses and gates open around opposite pivots',()=>{
 for(const kind of ['goose-head','goose-wing','torch','well-ripple','inn-sign','skull','gate','well-crank','maze-compass','prison-lock'] as const){
  const rest=livingPose(kind,12,2,1,-1,false,true);assert.deepEqual(rest,{rx:0,ry:0,rz:0,y:0,scaleY:1,scaleXZ:1});
  for(let i=0;i<100;i++){const p=livingPose(kind,i*.11,1,-1,i*.01,false);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(Math.abs(p.rx)<.4&&Math.abs(p.ry)<=1.04&&Math.abs(p.rz)<.3&&p.scaleY>.6&&p.scaleY<1.3&&p.scaleXZ>.35&&p.scaleXZ<1.2);}
 }
 assert.equal(livingPose('gate',0,0,1,0,false).ry,0);
 assert.equal(livingPose('gate',0,0,1,.52,false).ry,1.03);
 assert.equal(livingPose('gate',0,0,-1,-1,true,true).ry,-1.03);
 assert.ok(livingPose('goose-head',0,0,1,.4,false).ry>.2);
});

import {CINEMATIC_RIGS,cinematicRigForRound} from '../src/ui/board-art.ts';
test('eight authored cinematic palettes retain bounded light energy and opposing rim directions',()=>{
 assert.equal(CINEMATIC_RIGS.length,8);assert.equal(new Set(CINEMATIC_RIGS.map(p=>p.name)).size,8);
 for(let i=0;i<8;i++){
  const p=cinematicRigForRound(i+1),base=lightingForRound(i+1);assert.equal(p,CINEMATIC_RIGS[i]);
  for(const k of ['keyTint','skyTint','groundTint','fillTint'] as const)assert.ok(Number.isInteger(p[k])&&p[k]>=0&&p[k]<=0xffffff);
  assert.ok(base.keyPower*p.keyScale>=2&&base.keyPower*p.keyScale<=3.1);
  assert.ok(base.fillPower*p.fillScale<=.9&&base.rimPower*p.rimScale<=.68);
  assert.ok(p.fill[1]>=5&&p.rim[1]>=5);
  assert.ok(p.rim[0]*base.key[0]+p.rim[2]*base.key[2]<0);
  assert.ok(p.exposureScale>=1&&p.exposureScale<=1.02);
 }
 assert.equal(cinematicRigForRound(NaN),CINEMATIC_RIGS[0]);assert.equal(cinematicRigForRound(99),CINEMATIC_RIGS[7]);
});

import {bookShadowFrame,shadowSpace,contactLobes} from '../src/ui/board-art.ts';
test('book shadow bounds contain the entire conservative book volume in all chapter light directions',()=>{
 for(const a of CHAPTER_LIGHTING)for(const opening of [false,true]){
  const f=bookShadowFrame(a.key,opening);assert.ok(f.left<f.right&&f.bottom<f.top&&f.near<f.far);
  assert.ok(f.right-f.left<21&&f.top-f.bottom<23&&f.far-f.near<30);
  for(const x of [-7.25,7.25])for(const y of [-1,opening?7.4:3])for(const z of [-6.15,6.15]){
   const p=shadowSpace(a.key,[x,y,z]);assert.ok(p.x>=f.left&&p.x<=f.right&&p.y>=f.bottom&&p.y<=f.top&&p.depth>=f.near&&p.depth<=f.far);
  }
  const center=shadowSpace(a.key,[0,0,0]);assert.equal(center.x,0);assert.equal(center.y,0);
 }
});
test('baked contact preserves the centre and weakly extends away from each chapter key',()=>{
 for(const a of CHAPTER_LIGHTING){
  const [soft,core]=contactLobes(14,a.contact,a.key);assert.equal(core.x,0);assert.equal(core.y,0);
  assert.ok(soft.x*a.key[0]+soft.y*a.key[2]<0);assert.ok(Math.hypot(soft.x,soft.y)<=14*.35+1e-8);
  assert.ok(soft.radius>core.radius&&soft.strength<core.strength&&soft.strength+core.strength<=.26*1.26);
 }
});

import {ATELIER_SURFACES,atelierSurfaceForRound,waterFresnel} from '../src/ui/board-art.ts';
test('eight restoration finishes stay within conservative PBR and microrelief ranges',()=>{
 assert.equal(ATELIER_SURFACES.length,8);assert.equal(new Set(ATELIER_SURFACES.map(p=>p.name)).size,8);
 for(let i=1;i<=8;i++){const p=atelierSurfaceForRound(i);assert.equal(p,ATELIER_SURFACES[i-1]);assert.ok(p.metalness>=.7&&p.metalness<=.85);assert.ok(p.brassRoughness>=.35&&p.brassRoughness<=.6);
 for(const k of ['stoneBump','woodBump','folioBump','leatherBump'] as const)assert.ok(p[k]>0&&p[k]<=.03);
 assert.ok(p.paperRoughness>=.9&&p.paperRoughness<=1&&p.leatherRoughness>=.7&&p.leatherRoughness<=.9);
 for(const k of ['waterDepth','waterReflection','waterGlint'] as const)assert.ok(p[k]>=.29&&p[k]<=.55);
 }
 assert.equal(atelierSurfaceForRound(NaN),ATELIER_SURFACES[0]);assert.equal(atelierSurfaceForRound(999),ATELIER_SURFACES[7]);
 assert.ok(atelierSurfaceForRound(6).brassRoughness>atelierSurfaceForRound(8).brassRoughness);
});
test('analytic water reflection is bounded and increases at grazing angles',()=>{
 for(const p of ATELIER_SURFACES){const a=waterFresnel(1,p.waterReflection,.9),b=waterFresnel(.5,p.waterReflection,.9),c=waterFresnel(0,p.waterReflection,.9);assert.ok(a>0&&a<b&&b<c&&c<=.48);}
});

import {CHAPTER_VISTAS,vistaForRound,vistaFootprint} from '../src/ui/board-art.ts';
test('eight unique scenic landmarks fit their existing clearings without blocking route or number plaques',()=>{
 assert.equal(CHAPTER_VISTAS.length,8);assert.equal(new Set(CHAPTER_VISTAS.map(v=>v.name)).size,8);
 for(let round=1;round<=8;round++){
  const vista=vistaForRound(round);assert.equal(vista,CHAPTER_VISTAS[round-1]);assert.ok(vista.parts.length>=8&&vista.parts.length<=18);
  let budget=0,extent=0;
  for(const p of vista.parts){assert.ok([p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite));assert.ok(p.w>0&&p.h>0&&p.d>0&&p.y-p.h/2>=-1e-8&&p.y+p.h/2<=.95);extent=Math.max(extent,vistaFootprint(p));budget+=p.shape==='column'?72:p.shape==='box'?12:8;}
  assert.ok(extent<=.65&&budget<=1000);
  for(const mirror of [false,true]){const points=routePoints(mirror),route=routeSamples(points),site=scenicSites(route,round)[0],r=site.radius*extent;
   assert.ok(route.every(p=>Math.hypot(p.x-site.x,p.y-site.y)>=r+25));
   assert.ok(numberPlaques(points).every(p=>Math.hypot(p.x-site.x,p.y-site.y)>=r+3));
  }
 }
 assert.equal(vistaForRound(NaN),CHAPTER_VISTAS[0]);assert.equal(vistaForRound(999),CHAPTER_VISTAS[7]);
});

import {BOTANICAL_PROFILES,botanicalForRound,botanicalMesh} from '../src/ui/board-art.ts';
test('eight botanical prototypes have finite coloured triangles and a bounded footprint',()=>{
 assert.equal(BOTANICAL_PROFILES.length,8);assert.equal(new Set(BOTANICAL_PROFILES.map(p=>p.name)).size,8);
 for(let round=1;round<=8;round++){const p=botanicalForRound(round),m=botanicalMesh(p);assert.deepEqual(m,botanicalMesh(p));assert.ok(m.triangles>10&&m.triangles<=100);assert.equal(m.positions.length,m.pigments.length*3);
 for(let i=0;i<m.positions.length;i+=3){const [x,y,z]=m.positions.slice(i,i+3);assert.ok(Math.hypot(x,z)<=.10&&y>=0&&y<=.17);}
 assert.ok(m.pigments.every(c=>Number.isInteger(c)&&c>=0&&c<=0xffffff));}
});
test('botanical layout reserves the actual number plaque positions on both routes',()=>{
 for(const mirror of [false,true])for(let round=1;round<=8;round++){const points=routePoints(mirror),route=routeSamples(points),labels=numberPlaques(points),sites=scenicSites(route,round),p=vegetationLayout(route,sites,biomeForRound(round),labels);assert.ok(p.trees.length>10&&p.understory.length>0);for(const q of [...p.trees,...p.understory])assert.ok(labels.every(l=>Math.hypot(q.x-l.x,q.y-l.y)>=q.radius+7));}
});

import {DIORAMA_WINDS,dioramaWindForRound,dioramaWindPose,dioramaOrnament} from '../src/ui/board-art.ts';
test('eight gentle rooted wind profiles have bounded continuous motion and reduced-motion rest',()=>{
 assert.equal(DIORAMA_WINDS.length,8);assert.equal(new Set(DIORAMA_WINDS.map(p=>p.name)).size,8);
 for(let round=1;round<=8;round++){const p=dioramaWindForRound(round);assert.equal(p,DIORAMA_WINDS[round-1]);assert.ok(p.tree<=.03&&p.plant<=.15&&p.ornament<=.18&&p.rate<=1);
  for(const plant of [false,true])for(const phase of [-5,0,3]){let last=dioramaWindPose(p,0,phase,plant);for(let i=1;i<=200;i++){const t=i*.08,v=dioramaWindPose(p,t,phase,plant);assert.ok(Math.hypot(v.x,v.z)<=(plant?p.plant:p.tree)+1e-10);assert.ok(Math.hypot(v.x-last.x,v.z-last.z)<.02);last=v;assert.ok(Math.abs(dioramaOrnament(p,t))<=p.ornament);}
   assert.deepEqual(dioramaWindPose(p,1,phase,plant,true),{x:0,z:0});}
  assert.equal(dioramaOrnament(p,99,true),0);
 }
 assert.equal(dioramaWindForRound(NaN),DIORAMA_WINDS[0]);assert.equal(dioramaWindForRound(999),DIORAMA_WINDS[7]);
 assert.deepEqual(dioramaWindPose(dioramaWindForRound(6),0,0,true),{x:0,z:0});
});

import {ATMOSPHERE_LAYERS,atmosphereLayerForRound,atmosphereAnchors,atmosphereParticle} from '../src/ui/board-art.ts';
test('eight atmospheric layers keep particle drift clear of route and number plaques',()=>{
 assert.equal(ATMOSPHERE_LAYERS.length,8);assert.equal(new Set(ATMOSPHERE_LAYERS.map(a=>a.name)).size,8);
 for(const mirror of [false,true])for(let round=1;round<=8;round++){
  const points=routePoints(mirror),route=routeSamples(points),labels=numberPlaques(points),layer=atmosphereLayerForRound(round),weather=atmosphereForRound(round);
  const a=atmosphereAnchors(route,labels,weather.count,layer,round*137+991);assert.equal(a.length,weather.count);assert.deepEqual(a,atmosphereAnchors(route,labels,weather.count,layer,round*137+991));
  for(const anchor of a)for(let i=0;i<=16;i++){const p=atmosphereParticle(layer,anchor,i*layer.period/16),x=p.x*40+260,y=p.z*40+210;
   assert.ok(p.y>=layer.low-1e-10&&p.y<=layer.high+1e-10&&p.alpha>=0&&p.alpha<=1);
   assert.ok(route.every(q=>Math.hypot(x-q.x,y-q.y)>=22-1e-8));assert.ok(labels.every(q=>Math.hypot(x-q.x,y-q.y)>=10-1e-8));assert.ok(x>=12&&x<=508&&y>=12&&y<=408);
  }
  assert.deepEqual(atmosphereParticle(layer,a[0],100,true),atmosphereParticle(layer,a[0],0,true));
 }
});
test('falling and rising particles fade out before recycling height',()=>{
 for(const layer of ATMOSPHERE_LAYERS.filter(p=>p.flow!=='float')){const a={x:260,y:210,phase:0},first=atmosphereParticle(layer,a,0),last=atmosphereParticle(layer,a,layer.period-1e-6);assert.equal(first.alpha,0);assert.ok(last.alpha<1e-10);assert.ok(atmosphereParticle(layer,a,layer.period/2).alpha>.7);}
});

import {CHAPTER_COMPOSITIONS,compositionForRound,composeScenicSites,compositionWeight,composePlanting} from '../src/ui/board-art.ts';
test('eight compositions preserve actual clearings and every route coordinate while lowering foreground silhouettes',()=>{
 assert.equal(CHAPTER_COMPOSITIONS.length,8);assert.equal(new Set(CHAPTER_COMPOSITIONS.map(p=>p.name)).size,8);
 for(const mirror of [false,true])for(let round=1;round<=8;round++){
  const points=routePoints(mirror),route=routeSamples(points),labels=numberPlaques(points),raw=scenicSites(route,round),sites=composeScenicSites(raw,round),profile=compositionForRound(round);
  assert.equal(sites.length,raw.length);for(const s of raw)assert.ok(sites.includes(s));assert.deepEqual(sites,composeScenicSites(raw,round));
  const extent=Math.max(...vistaForRound(round).parts.map(vistaFootprint))*sites[0].radius;
  assert.ok(route.every(p=>Math.hypot(p.x-sites[0].x,p.y-sites[0].y)>=extent+25));
  assert.ok(labels.every(p=>Math.hypot(p.x-sites[0].x,p.y-sites[0].y)>=extent+3));
  const base=vegetationLayout(route,sites,biomeForRound(round),labels),composed=composePlanting(base,sites,round);
  assert.equal(composed.trees.length,base.trees.length);assert.equal(composed.understory.length,base.understory.length);
  for(const key of ['trees','understory'] as const)composed[key].forEach((p,i)=>{const b=base[key][i];assert.equal(p.x,b.x);assert.equal(p.y,b.y);assert.equal(p.angle,b.angle);assert.ok(p.radius<=b.radius&&p.scale<=b.scale&&p.scale>=b.scale*.68-1e-10);});
  assert.ok(compositionWeight(sites[0].x,sites[0].y,profile,sites[0])>=.68);
  assert.ok(composed.trees.some((p,i)=>p.scale<base.trees[i].scale));
 }
 assert.equal(compositionForRound(NaN),CHAPTER_COMPOSITIONS[0]);assert.equal(compositionForRound(999),CHAPTER_COMPOSITIONS[7]);
});

test('specific landmark mechanisms react only to the appropriate arrival and settle back to rest',()=>{
 const pairs=[['well-crank','well'],['well-ripple','well'],['inn-sign','inn'],['prison-lock','prison'],['torch','prison'],['maze-compass','maze']] as const;
 for(const [kind,cue] of pairs){
  assert.equal(landmarkResponds(kind,cue),true);assert.equal(landmarkResponds(kind,'step'),false);assert.equal(landmarkResponds(kind,'goose'),false);
  assert.notDeepEqual(livingPose(kind,0,0,1,.21,false),livingPose(kind,0,0,1,-1,false));
  assert.deepEqual(livingPose(kind,0,0,1,.85,false),livingPose(kind,0,0,1,-1,false));
  assert.deepEqual(livingPose(kind,0,0,1,.21,false,true),livingPose(kind,0,0,1,-1,false,true));
 }
});
