import {Application,Assets,Container,Graphics,Sprite,Text,Texture,BlurFilter} from 'pixi.js';
import {gsap} from 'gsap';
import {BOARD_WIDTH as W,BOARD_HEIGHT as H,routePoints,routeSamples,pavingJoints} from './board-layout.ts';
let app:Application|null=null,initializing:Promise<Application>|null=null,failed=false,revision=0;
let host:HTMLElement|null=null,source:SVGSVGElement|null=null,pawn:Container|null=null,fx:Graphics|null=null,glow:Container|null=null;
let moveTween:gsap.core.Tween|null=null;
let ambientRaf=0,ambient:Graphics|null=null,ambientEpoch=0;
let ambientLights:Container|null=null;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function stopAmbient(){cancelAnimationFrame(ambientRaf);ambientRaf=0;ambient=null;ambientLights=null;}
function startAmbient(){
 if(reduced()||document.hidden||!ambient||ambientRaf)return;
 ambientEpoch=performance.now();let last=0;
 const tick=(now:number)=>{ambientRaf=0;if(!host?.isConnected||!ambient||document.hidden||reduced())return;
  if(now-last>=50){const t=(now-ambientEpoch)/1000;last=now;
   ambient.clear();for(let i=0;i<18;i++){const x=17+(i*79.31+t*(3+i%3)*1.3)%(W-34),y=18+(i*47.83+Math.sin(t*.68+i)*8+H)%(H-36),alpha=.12+.26*(.5+.5*Math.sin(t*1.6+i*2));ambient.circle(x,y,.8+(i%3)*.35).fill({color:0xffe6a8,alpha});}
   if(ambientLights)ambientLights.alpha=.65+.22*Math.sin(t*1.25);
   frame();
  }ambientRaf=requestAnimationFrame(tick);
 };ambientRaf=requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(ambientRaf);ambientRaf=0;}else startAmbient();});
const textures=new Map<string,Texture>(),pending=new Map<string,Promise<Texture>>();
const signColors:Record<string,number>={grain:0xd9b465,water:0x79bfc2,fire:0xda8b63,stone:0xbdb9ad};
const imagePath=(e:Element|null)=>e?.getAttribute('href')??'';
const number=(e:Element,name:string)=>Number(e.getAttribute(name));
function label(text:string,size:number,color=0xffedc4){return new Text({text,style:{fontFamily:'Georgia',fontSize:size,fontWeight:'bold',fill:color}});}
function path(g:Graphics,points:readonly {x:number;y:number}[],color:number,width:number,alpha=1){
 if(points.length<2)return;g.moveTo(points[0].x,points[0].y);
 for(let i=1;i<points.length;i++){const p=points[i];g.lineTo(p.x,p.y);}
 g.stroke({color,width,alpha,cap:'round',join:'round'});
}
function texture(url:string):Promise<Texture>{
 if(textures.has(url))return Promise.resolve(textures.get(url)!);
 if(pending.has(url))return pending.get(url)!;
 const p=Assets.load<Texture>(url).then(t=>{textures.set(url,t);return t;}).finally(()=>pending.delete(url));pending.set(url,p);return p;
}
async function boot(){
 if(app)return app;
 if(!initializing)initializing=(async()=>{
  const a=new Application();
  await a.init({width:W,height:H,resolution:Math.min(2,window.devicePixelRatio||1),autoDensity:false,antialias:true,backgroundAlpha:0,preference:'webgl',autoStart:false,powerPreference:'low-power'});
  a.canvas.className='pixi-board-canvas';a.canvas.setAttribute('aria-hidden','true');
  a.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;disable();});
  app=a;return a;
 })();
 return initializing;
}
function disable(){stopAmbient();host?.classList.remove('gpu-ready');if(host)host.dataset.renderer='svg';app?.canvas.remove();host=null;source=null;pawn=null;fx=null;glow=null;}
export function detach(){revision++;moveTween?.kill();moveTween=null;disable();}
function frame(){if(!app||!host?.isConnected||!source?.isConnected)return;try{app.render();}catch{failed=true;disable();}}
function sprite(url:string,w:number,h:number,x:number,y:number){const t=textures.get(url);if(!t)return null;const s=new Sprite(t);s.width=w;s.height=h;s.position.set(x,y);return s;}
function shape(g:Graphics,x:number,y:number,size:number,r:number){return g.roundRect(x-size/2,y-size/2,size,size,r);}
function stageFrom(svg:SVGSVGElement){
 stopAmbient();const a=app!;for(const c of a.stage.removeChildren())c.destroy({children:true});
 const bg=new Container(),track=new Container(),tiles=new Container(),lighting=new Container(),tokenLayer=new Container(),effects=new Container();
 a.stage.addChild(bg,track,tiles,lighting,tokenLayer,effects);
 const base=new Graphics().roundRect(1,1,W-2,H-2,12).fill(0x211c18).stroke({color:0x6f4f31,width:2});
 base.roundRect(5,5,W-10,H-10,9).stroke({color:0xc2a16b,width:2}).roundRect(9,9,W-18,H-18,6).stroke({color:0x655139,width:1});
 // Fine engraving lines: decorative only, deterministic, no game RNG.
 for(let i=0;i<42;i++){const y=12+i*8;base.moveTo(12,y).bezierCurveTo(140,y+2,300,y-3,W-12,y).stroke({color:0xa98d62,width:.45,alpha:.09});}
 bg.addChild(base);
 const scenic=sprite(imagePath(svg.querySelector('.atlas-landscape')),W-6,H-6,3,3);
 if(scenic){const mask=new Graphics().roundRect(3,3,W-6,H-6,10).fill(0xffffff);bg.addChild(mask,scenic);scenic.mask=mask;
  bg.addChild(new Graphics().roundRect(3,3,W-6,H-6,10).fill({color:0x171b18,alpha:.20}));
  bg.addChild(new Graphics().roundRect(5,5,W-10,H-10,9).stroke({color:0xc2a16b,width:2}));}
 const scenicMode=!!scenic;
 const cells=[...svg.querySelectorAll<SVGGElement>('.atlas-cell')];
 const mirror=svg.getAttribute('data-mirror')==='true',points=routePoints(mirror);
 const position=Number(svg.getAttribute('data-current-position')??0);
 const route=new Graphics();const smooth=routeSamples(points);
 path(route,smooth.map(p=>({x:p.x,y:p.y+5})),0x100e0b,17,.6);
 path(route,smooth.map(p=>({x:p.x,y:p.y+3.5})),0x69543a,13);
 path(route,smooth,0x483a28,14);
 path(route,smooth,0xb6a17b,11,.98);
 path(route,smooth.map(p=>({x:p.x,y:p.y-2.5})),0xe2caa0,2,.65);
 for(const joint of pavingJoints(points))route.moveTo(joint.a.x,joint.a.y).lineTo(joint.b.x,joint.b.y).stroke({color:0x5b4831,width:.85,alpha:.65});
 path(route,routeSamples(points.slice(0,position+1)),0xffd98c,3,.85);
 for(let i=1;i<points.length;i+=6){const p=points[i],q=points[i-1],x=(p.x+q.x)/2,y=(p.y+q.y)/2,angle=Math.atan2(p.y-q.y,p.x-q.x);const arr=new Graphics().moveTo(-3,-3).lineTo(3,0).lineTo(-3,3).stroke({color:0xf0cd91,width:1.6});arr.position.set(x,y);arr.rotation=angle;track.addChild(arr);}
 track.addChildAt(route,0);
 const entry=points[0];track.addChild(new Graphics().circle(entry.x,entry.y,7).fill(0xc9a66a).stroke({color:0xffe6a3,width:1}));
 const garden=points[63];glow=new Container();const lamp=new Graphics().circle(garden.x,garden.y-2,24).fill({color:0xffd66a,alpha:.30});glow.addChild(lamp);glow.filters=[new BlurFilter({strength:6,quality:2})];lighting.addChild(glow);ambientLights=glow;
 for(const cell of [...cells].sort((a,b)=>number(a,'data-y')-number(b,'data-y'))){
  const t=cell.querySelector<SVGRectElement>('.tile')!,p=Number(cell.dataset.position??cell.getAttribute('data-position')),size=number(t,'width'),x=number(t,'x'),y=number(t,'y'),cx=x+size/2,cy=y+size/2,r=number(t,'rx'),special=cell.classList.contains('landmark');
  const g=new Container(),sign=cell.getAttribute('data-glyph')??'',edge=signColors[sign]??0xe2bf78;
  const mini=cell.querySelector('.landmark-miniature'),miniSprite=mini?sprite(imagePath(mini),number(mini,'width'),number(mini,'height'),number(mini,'x'),number(mini,'y')):null;
  if(miniSprite){
   const mx=miniSprite.width*.43,my=cy+5;
   g.addChild(new Graphics().ellipse(cx,my,mx,4).fill({color:0x100c08,alpha:.75}),miniSprite);
   const color=t.classList.contains('threatened')?0xf27a5e:t.classList.contains('active')?0xd5ffff:t.classList.contains('possible')?0xffe6a1:t.classList.contains('sealed')?0x76ceca:0xb79459;
   const emphasis=t.classList.contains('threatened')||t.classList.contains('active')||t.classList.contains('possible')||t.classList.contains('sealed');
   if(t.classList.contains('threatened'))miniSprite.tint=0xf49b8b;
   g.addChild(new Graphics().ellipse(cx,my,mx,4).stroke({color,width:emphasis?2:1,alpha:emphasis?1:.6}));
  }else{
   g.addChild(shape(new Graphics(),cx,cy+2,size,r).fill(0x0e0b09),shape(new Graphics(),cx,cy,size,r).fill(0x33281e).stroke({color:edge,width:special?2:1.4}));
  const art=sprite(imagePath(cell.querySelector('.tile-art')),size-3,size-3,x+1.5,y+1.5);
  if(art){const mask=shape(new Graphics(),cx,cy,size-3,Math.max(3,r-1.5)).fill(0xffffff);g.addChild(mask,art);art.mask=mask;if(!special)art.tint=scenicMode?0xc2b8a6:0xddd4c6;}
  else{const mark=label(sign.slice(0,1).toUpperCase(),15);mark.anchor.set(.5);mark.position.set(cx,cy-2);g.addChild(mark);}
  if(t.classList.contains('threatened'))g.addChild(shape(new Graphics(),cx,cy,size,r).fill({color:0xa63826,alpha:.54}).stroke({color:0xed785a,width:2}));
  else if(t.classList.contains('possible')||t.classList.contains('active')||t.classList.contains('sealed')){
   const color=t.classList.contains('active')?0xc7fff3:t.classList.contains('possible')?0xffe8a0:t.classList.contains('dormant')?0xaaa19b:0x75cfcb;
   g.addChild(shape(new Graphics(),cx,cy,size+2,r).stroke({color,width:2.4}));
  }
  }
  g.addChild(new Graphics().roundRect(cx-10,cy+1,20,14,7).fill(0x191b17).stroke({color:edge,width:.65}));
  const n=label(String(p),12);n.anchor.set(.5);n.position.set(cx,cy+8);g.addChild(n);
  const seal=sprite(imagePath(cell.querySelector('.seal-medallion')),14,14,cx+8,cy+6);if(seal){if(cell.querySelector('.dormant-medallion'))seal.alpha=.55;g.addChild(seal);}
  else if(t.classList.contains('sealed'))g.addChild(new Graphics().circle(cx+13,cy+12,5).fill(0x286a83).stroke({color:0xb9f4ed,width:1}));
  tiles.addChild(g);
 }
 pawn=new Container();pawn.addChild(new Graphics().ellipse(0,10,12,4).fill({color:0x050403,alpha:.65}),new Graphics().circle(0,0,12).fill(0x213f43).stroke({color:0xffe3a2,width:2.2}),new Graphics().circle(0,0,15).stroke({color:0xffd579,width:1.2,alpha:.8}));
 const pawnArt=sprite(imagePath(svg.querySelector('.atlas-pawn .pawn-art')),24,24,-12,-13);
 if(pawnArt)pawn.addChild(pawnArt);else{const t=label('✦',17);t.anchor.set(.5);pawn.addChild(t);}
 const anchor=svg.querySelector('[data-anchor="'+position+'"]');if(anchor)pawn.position.set(number(anchor,'data-x'),number(anchor,'data-y'));
 tokenLayer.addChild(pawn);fx=new Graphics();ambient=new Graphics();effects.addChild(ambient,fx);
 const footer=label('✦  IL CAMMINO DEL VIANDANTE  ✦',8,0xc0a77c);footer.anchor.set(.5);footer.position.set(W/2,H-15);bg.addChild(footer);
 const progress=label(position+' / 63',10,0xe6cc94);progress.anchor.set(1,.5);progress.position.set(W-17,H-15);bg.addChild(progress);
}
export async function sync(wrap:HTMLElement,svg:SVGSVGElement){
 const stamp=++revision;
 if(failed||new URLSearchParams(location.search).get('renderer')==='svg'){wrap.dataset.renderer='svg';return;}
 try{
  const a=await boot();
  const urls=[...new Set([...svg.querySelectorAll('.atlas-landscape,.tile-art,.landmark-miniature,.seal-medallion,.pawn-art')].map(imagePath).filter(Boolean))];
  await Promise.all(urls.map(texture));
  if(stamp!==revision||!wrap.isConnected||!svg.isConnected)return;
  host?.classList.remove('gpu-ready');host=wrap;source=svg;wrap.prepend(a.canvas);
  stageFrom(svg);a.render();wrap.classList.add('gpu-ready');wrap.dataset.renderer='pixi-webgl';wrap.dataset.scenery=svg.querySelector('.atlas-landscape')?'painted':'engraved';wrap.dataset.miniatures=String(svg.querySelectorAll('.landmark-miniature').length);startAmbient();
 }catch(e){if(stamp===revision){failed=true;disable();wrap.dataset.renderer='svg';console.warn('Atlas: WebGL fallback',e);}}
}
export function active(svg:SVGSVGElement){return !failed&&source===svg&&!!host?.classList.contains('gpu-ready')&&!!pawn;}
export function move(x:number,y:number,alpha:number,hop:number,burst:boolean){
 if(!pawn||!fx)return;
 pawn.position.set(x,y);pawn.alpha=alpha;pawn.scale.set(1+hop*.018,1-hop*.012);
 fx.clear();
 if(burst)for(let i=0;i<8;i++){const angle=i*Math.PI/4;fx.circle(x+Math.cos(angle)*16,y+Math.sin(angle)*16,1.8).fill({color:0xffd87c,alpha:.9});}
 if(glow)glow.alpha=.75+Math.min(1,hop/3)*.25;frame();
}
export function animate(duration:number,update:(p:number)=>void){
 const state={p:0};moveTween?.kill();moveTween=gsap.to(state,{p:1,duration:duration/1000,ease:'none',onUpdate:()=>update(state.p)});
 return ()=>{moveTween?.kill();moveTween=null;};
}
