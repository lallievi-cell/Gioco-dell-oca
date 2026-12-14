import type {Cue} from './cinematic.ts';
/** Pose profiles for the existing articulated miniatures. Units: radians and local scene units.
 * No gameplay inputs, geometry allocation, world translation or independent animation clock. */
export const WANDERER_PROFILES=[
 {name:'goose-waddle',leg:.34,arm:.0,bob:.018,pace:1.15,sway:.055,breath:.009,left:0,right:0},
 {name:'rogue-strut',leg:.31,arm:.16,bob:.014,pace:1.08,sway:.035,breath:.007,left:.06,right:-.14},
 {name:'prisoner-trudge',leg:.19,arm:.085,bob:.008,pace:.82,sway:.023,breath:.006,left:.12,right:.06},
 {name:'artisan-march',leg:.26,arm:.11,bob:.011,pace:.94,sway:.026,breath:.008,left:.03,right:-.10},
 {name:'gravedigger-step',leg:.18,arm:.065,bob:.007,pace:.72,sway:.018,breath:.006,left:-.12,right:.07},
 {name:'alchemist-skip',leg:.29,arm:.13,bob:.016,pace:1.18,sway:.034,breath:.009,left:.05,right:-.19}
] as const;
export type PoseInput=Readonly<{id:number;time:number;stride:number;moving:boolean;hop:number;alpha:number;reaction:Cue|null;reactionAge:number;landingAge:number;reduced:boolean}>;
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const safe=(x:number,f=0)=>Number.isFinite(x)?x:f;
export function wandererProfile(id:number){return WANDERER_PROFILES[clamp(Math.floor(safe(id,1))-1,0,5)];}
export function wandererPose(input:PoseInput){
 const p=wandererProfile(input.id),goose=input.id===1,t=safe(input.time),phase=safe(input.stride)*p.pace;
 if(input.reduced)return {mode:'rest',bodyY:0,bodyX:0,bodyZ:0,leg:0,armLeft:0,armRight:0,spread:.23,wing:0};
 const moving=input.moving&&input.alpha>.45,hop=clamp(safe(input.hop)/5),idle=Math.sin(t*2.15+p.pace);
 let bodyY=moving?Math.abs(Math.sin(phase))*p.bob:idle*p.breath,bodyX=0,bodyZ=moving?Math.sin(phase)*p.sway:idle*p.sway*.18,leg=moving?Math.sin(phase)*p.leg:0;
 let armLeft=p.left+(moving?-Math.sin(phase)*p.arm:Math.sin(t*1.6)*.035),armRight=p.right+(moving?Math.sin(phase)*p.arm:Math.cos(t*1.8)*.04),spread=.23+hop*.10,wing=goose?hop*.48+(moving?Math.abs(Math.sin(phase))*.09:Math.abs(idle)*.025):0;
 let mode=moving?'walk':'idle';
 const landing=safe(input.landingAge,-1);
 if(landing>=0&&landing<.22){const a=Math.sin(Math.PI*landing/.22);bodyY-=a*.023;bodyX+=a*.055;mode='land';}
 const age=safe(input.reactionAge,-1),cue=input.reaction;
 if(!moving&&cue&&cue!=='step'&&age>=0&&age<.85){
  const u=age/.85,a=Math.sin(Math.PI*u),beat=Math.sin(u*Math.PI*2);
  const wary=['danger','prison','well','skeleton','maze'].includes(cue);
  mode=wary?'wary':'celebrate';leg*=1-a;bodyY+=a*(wary?-.012:.016);bodyX+=a*(wary?.12:-.055);
  if(goose){wing+=a*(wary?.24:.56);bodyZ+=beat*.065;}
  else if(wary){armLeft-=a*.30;armRight-=a*.25;spread+=a*.10;}
  else if(input.id===2||input.id===4||input.id===6){armRight-=a*.72;armLeft-=a*.10;spread+=a*.10;}
  else if(input.id===5){armLeft-=a*.68;armRight-=a*.08;}
  else{armLeft-=a*.40;armRight-=a*.40;spread+=a*.12;}
 }
 return {mode,bodyY,bodyX,bodyZ,leg,armLeft,armRight,spread,wing};
}
