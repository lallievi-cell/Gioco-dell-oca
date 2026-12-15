import {impactVoice} from '../ui/dice-feedback.ts';
import type {Material} from '../engine/bag.ts';
import {THEMES,barNotes,hz} from './music.ts';
import type {Theme} from './music.ts';
import type {Cue} from '../ui/cinematic.ts';
export type Sound='tap'|'dice'|'step'|'goose'|'bounce'|'portal'|'coin'|'forge'|'talisman'|'score'|'combo'|'clear'|'victory'|'loss'|'boss'|'blow'|'page'|'bridge'|'inn'|'well'|'maze'|'prison'|'skeleton'|'resurrection'|'garden'|'seal'|'danger';
export const ENCOUNTER_SOUND:Readonly<Record<Cue,Sound>>={step:'step',goose:'goose',bounce:'bounce',portal:'portal',resurrection:'resurrection',garden:'garden',seal:'seal',danger:'danger',bridge:'bridge',inn:'inn',well:'well',maze:'maze',prison:'prison',skeleton:'skeleton'};
export type AudioPrefs=Readonly<{enabled:boolean;music:number;effects:number}>;
export const AUDIO_KEY='spirale63.audio.v1';
export const DEFAULT_AUDIO:AudioPrefs={enabled:false,music:35,effects:65};
const level=(v:unknown,fallback:number)=>typeof v==='number'&&Number.isFinite(v)?Math.round(Math.max(0,Math.min(100,v))):fallback;
export function normalizeAudio(x:unknown):AudioPrefs{
 const p=(x&&typeof x==='object'?x:{}) as Partial<AudioPrefs>;
 return {enabled:p.enabled===true,music:level(p.music,35),effects:level(p.effects,65)};
}
export function readAudio(storage:{getItem(k:string):string|null}):AudioPrefs{
 try{return normalizeAudio(JSON.parse(storage.getItem(AUDIO_KEY)??'null'));}catch{return DEFAULT_AUDIO;}
}
export class Soundscape{
 private ctx:AudioContext|null=null;
 private musicBus:GainNode|null=null;
 private musicDuck:GainNode|null=null;
 private effectsBus:GainNode|null=null;
 private master:GainNode|null=null;
 private noise:AudioBuffer|null=null;
 private timer:ReturnType<typeof setInterval>|null=null;
 private musicVoices=new Set<AudioScheduledSourceNode>();
 private effectVoices=new Set<AudioScheduledSourceNode>();
 private nextBar=0;private index=0;private theme:Theme='home';
 private prefs:AudioPrefs;private generation=0;private hidden=false;
 constructor(prefs:AudioPrefs){this.prefs=normalizeAudio(prefs);}
 get available(){return typeof AudioContext!=='undefined'||typeof (globalThis as any).webkitAudioContext!=='undefined';}
 get state(){return this.ctx?.state??'idle';}
 update(p:AudioPrefs){
  this.prefs=normalizeAudio(p);
  if(!this.ctx)return;
  const t=this.ctx.currentTime;
  this.musicBus!.gain.setTargetAtTime(this.prefs.enabled?this.prefs.music/100*.24:0,t,.035);
  this.effectsBus!.gain.setTargetAtTime(this.prefs.enabled?this.prefs.effects/100*.52:0,t,.025);
  if(!this.prefs.enabled||this.prefs.music===0)this.stopMusic();
  if(!this.prefs.enabled||this.prefs.effects===0)this.stopVoices(this.effectVoices);
  if(this.prefs.enabled&&this.prefs.music>0&&this.ctx.state==='running'&&!this.hidden)this.schedule();
 }
 async unlock(){
  if(!this.prefs.enabled||!this.available||this.hidden)return false;
  const stamp=++this.generation;
  try{
   if(!this.ctx){
    const C=globalThis.AudioContext??(globalThis as any).webkitAudioContext;
    const c:AudioContext=new C();this.ctx=c;
    this.musicBus=c.createGain();this.musicDuck=c.createGain();this.effectsBus=c.createGain();this.master=c.createGain();
    const limiter=c.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.15;
    this.musicBus.connect(this.musicDuck);this.musicDuck.connect(limiter);this.effectsBus.connect(limiter);limiter.connect(this.master);this.master.gain.value=.65;this.master.connect(c.destination);
    this.noise=c.createBuffer(1,Math.floor(c.sampleRate*.4),c.sampleRate);
    const data=this.noise.getChannelData(0);let seed=117;
    for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
    this.update(this.prefs);
   }
   if(this.ctx.state!=='running')await this.ctx.resume();
   if(stamp!==this.generation||!this.prefs.enabled||this.hidden)return false;
   this.schedule();return this.ctx.state==='running';
  }catch{return false;}
 }
 setTheme(theme:Theme){if(theme===this.theme)return;this.theme=theme;this.stopMusic();if(this.prefs.enabled&&!this.hidden)this.schedule();}
 setHidden(hidden:boolean){
  this.hidden=hidden;++this.generation;
  if(hidden){this.stopMusic();this.stopVoices(this.effectVoices);if(this.ctx)void this.ctx.suspend().catch(()=>{});}
  else if(this.prefs.enabled)void this.unlock();
 }
 private stopVoices(voices:Set<AudioScheduledSourceNode>){
  for(const node of voices){try{node.stop();}catch{}}
  voices.clear();
 }
 private stopMusic(){if(this.timer!==null)clearInterval(this.timer);this.timer=null;this.stopVoices(this.musicVoices);this.nextBar=0;this.index=0;if(this.ctx&&this.musicDuck){this.musicDuck.gain.cancelScheduledValues(this.ctx.currentTime);this.musicDuck.gain.setValueAtTime(1,this.ctx.currentTime);}}
 private schedule(){
  const c=this.ctx;if(!c||c.state!=='running'||!this.prefs.enabled||!this.prefs.music||this.hidden||this.timer!==null)return;
  this.nextBar=c.currentTime+.07;
  const tick=()=>{
   if(!this.ctx||this.ctx.state!=='running'||this.hidden||!this.prefs.enabled||!this.prefs.music)return;
   const now=c.currentTime,beat=60/THEMES[this.theme].bpm;
   if(this.nextBar<now-.3)this.nextBar=now+.06;
   while(this.nextBar<now+.22){
    for(const [at,pitch,length,voice,gain] of barNotes(this.theme,this.index))this.tone(pitch,this.nextBar+at*beat,length*beat,voice,gain,this.musicBus!,this.musicVoices);
    this.nextBar+=beat*4;this.index=(this.index+1)%8;
   }
  };
  tick();this.timer=setInterval(tick,100);
 }
 private track(node:AudioScheduledSourceNode,voices:Set<AudioScheduledSourceNode>){voices.add(node);node.onended=()=>{voices.delete(node);try{node.disconnect();}catch{}};}
 private tone(midi:number,start:number,duration:number,voice:'pluck'|'bell'|'bass',volume:number,bus:GainNode,voices:Set<AudioScheduledSourceNode>){
  const c=this.ctx;if(!c)return;
  const g=c.createGain(),o=c.createOscillator(),over=c.createOscillator(),og=c.createGain();
  o.type=voice==='pluck'?'triangle':'sine';o.frequency.value=hz(midi);
  over.type='sine';over.frequency.value=hz(midi)*(voice==='bell'?2.76:2);og.gain.value=voice==='bell'?.22:voice==='bass'?.07:.12;
  o.connect(g);over.connect(og);og.connect(g);g.connect(bus);
  const end=start+Math.max(.05,duration);g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),start+.008);g.gain.exponentialRampToValueAtTime(.0001,end);
  for(const n of [o,over]){this.track(n,voices);n.start(start);n.stop(end+.015);}
  over.onended=()=>{voices.delete(over);over.disconnect();og.disconnect();g.disconnect();};
 }
 private texture(start:number,length:number,cutoff:number,volume:number){
  const c=this.ctx;if(!c||!this.noise)return;
  const src=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
  src.buffer=this.noise;filter.type='bandpass';filter.frequency.value=cutoff;filter.Q.value=1.1;src.connect(filter);filter.connect(gain);gain.connect(this.effectsBus!);
  gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.003);gain.gain.exponentialRampToValueAtTime(.0001,start+length);
  this.track(src,this.effectVoices);src.onended=()=>{this.effectVoices.delete(src);src.disconnect();filter.disconnect();gain.disconnect();};src.start(start);src.stop(start+length+.01);
 }
 /** Short differentiated transients, driven by measured physical impact. */
 diceImpact(strength:number,kind:'floor'|'rim'|'dice',material?:Material){
  const c=this.ctx;if(!c||c.state!=='running'||!this.prefs.enabled||!this.prefs.effects||this.hidden||this.effectVoices.size>32)return;
  const v=impactVoice(strength,kind,material),t=c.currentTime+.008;
  this.texture(t,kind==='floor'?.045:.032,v.cutoff,v.noiseGain);
  this.tone(v.note,t,v.tail,v.voice,v.toneGain,this.effectsBus!,this.effectVoices);
 }
 diceSettled(){const c=this.ctx;if(!c||c.state!=='running'||!this.prefs.enabled||!this.prefs.effects||this.hidden||this.effectVoices.size>32)return;this.tone(69,c.currentTime+.008,.12,'bell',.055,this.effectsBus!,this.effectVoices);}
 /** Sound-only cue from the actual arrival; ducking is independent of the saved volume. */
 encounter(cue:Cue){
  const c=this.ctx;if(!c||c.state!=='running'||!this.prefs.enabled||!this.prefs.effects||this.hidden)return;
  if(cue!=='step'&&this.musicDuck&&this.prefs.music){
   const t=c.currentTime,g=this.musicDuck.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.42,t,.045);g.setTargetAtTime(1,t+.72,.22);
  }
  this.play(ENCOUNTER_SOUND[cue]);
 }
 play(sound:Sound){
  const c=this.ctx;if(!c||c.state!=='running'||!this.prefs.enabled||!this.prefs.effects||this.hidden)return;
  // Bound simultaneous effects; music is on a separate bus.
  if(this.effectVoices.size>32)return;
  const t=c.currentTime+.012;
  const n=(p:number,d:number,l=.18,v:'pluck'|'bell'|'bass'='pluck',g=.34)=>this.tone(p,t+d,l,v,g,this.effectsBus!,this.effectVoices);
  switch(sound){
   case 'tap':n(69,0,.065,'pluck',.13);break;
   case 'dice':this.texture(t,.075,1150,.085);break;
   case 'step':this.texture(t,.045,540,.07);n(42,0,.045,'bass',.07);break;
   case 'goose':n(74,0,.14,'pluck');n(81,.07,.19,'bell',.22);break;
   case 'bounce':n(57,0,.12,'bass');n(50,.09,.16,'pluck');break;
   case 'portal':n(50,0,.3,'bell');n(62,.09,.38,'bell');n(69,.19,.4,'bell',.18);break;
   case 'coin':n(84,0,.18,'bell',.25);n(89,.065,.2,'bell',.22);break;
   case 'forge':this.texture(t,.12,2100,.34);n(52,0,.28,'bell');n(76,.09,.26,'bell',.21);break;
   case 'talisman':for(const [i,p] of [69,74,77,81].entries())n(p,i*.07,.3,'bell',.24);break;
   case 'blow':this.texture(t,.32,1150,.16);break;
   case 'page':this.texture(t,.32,820,.13);this.texture(t+.24,.43,1480,.09);n(57,.32,.45,'bell',.13);n(69,.55,.49,'bell',.12);break;
   case 'bridge':n(55,0,.18,'bass',.20);n(62,.12,.24,'bell',.22);n(74,.25,.32,'bell',.20);break;
   case 'inn':n(60,0,.30,'pluck',.20);n(64,.13,.28,'pluck',.22);n(67,.26,.38,'pluck',.20);break;
   case 'well':this.texture(t,.25,740,.11);n(76,0,.13,'bell',.20);n(69,.13,.20,'bell',.17);n(57,.28,.40,'bell',.14);break;
   case 'maze':for(const [i,p] of [69,72,66,74].entries())n(p,i*.12,.20,'pluck',.19);break;
   case 'prison':this.texture(t,.16,2200,.15);this.texture(t+.17,.11,1400,.09);n(45,0,.30,'bass',.22);n(50,.22,.35,'bell',.17);break;
   case 'skeleton':n(50,0,.32,'bass',.19);n(56,.13,.35,'bell',.16);n(53,.27,.39,'bell',.16);break;
   case 'resurrection':for(const [i,p] of [50,57,62,69,74].entries())n(p,i*.11,.40,'bell',.18);break;
   case 'garden':for(const [i,p] of [62,66,69,74,78,81].entries())n(p,i*.12,.56,'bell',.21);break;
   case 'seal':n(72,0,.23,'bell',.20);n(79,.12,.27,'bell',.19);n(84,.24,.31,'bell',.14);break;
   case 'danger':n(38,0,.35,'bass',.25);n(44,.17,.4,'bass',.22);break;
   case 'score':n(72,0,.13,'pluck',.2);break;
   case 'combo':for(const [i,p] of [62,65,69,74,81].entries())n(p,i*.065,.29,'bell',.3);break;
   case 'clear':for(const [i,p] of [62,69,74,77,81,86].entries())n(p,i*.085,.44,'bell',.29);break;
   case 'victory':for(const [i,p] of [62,69,74,77,81,84,86,89].entries())n(p,i*.105,.65,'bell',.28);break;
   case 'loss':n(57,0,.4,'bass');n(53,.2,.45,'pluck');n(50,.43,.65,'bass');break;
   case 'boss':n(38,0,.5,'bass');n(50,.16,.55,'bell');n(56,.37,.65,'bell',.25);break;
  }
 }
}
