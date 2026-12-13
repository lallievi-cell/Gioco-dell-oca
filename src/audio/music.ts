// Original compositions for SPIRALE 63. MIDI pitches, no external recordings.
export type Theme='home'|'journey'|'shop'|'boss';
export type Note=readonly [beat:number,pitch:number,length:number,voice:'pluck'|'bell'|'bass',gain:number];
type Bar=Readonly<{bass:number;chord:readonly number[];melody:readonly number[]}>;
export const THEMES:Readonly<Record<Theme,{bpm:number;bars:readonly Bar[]}>>={
 home:{bpm:76,bars:[
 {bass:50,chord:[62,65,69],melody:[74,77,76,69]},
 {bass:46,chord:[62,65,70],melody:[70,72,74,77]},
 {bass:53,chord:[60,65,69],melody:[76,74,72,69]},
 {bass:48,chord:[60,64,67],melody:[67,69,72,71]},
 {bass:50,chord:[62,65,69],melody:[74,81,79,77]},
 {bass:43,chord:[62,67,70],melody:[74,70,69,67]},
 {bass:45,chord:[61,64,69],melody:[69,73,76,73]},
 {bass:50,chord:[62,65,69],melody:[74,69,65,62]}]},
 journey:{bpm:92,bars:[
 {bass:50,chord:[62,65,69],melody:[69,74,77,76]},
 {bass:48,chord:[60,64,67],melody:[72,76,74,72]},
 {bass:46,chord:[58,62,65],melody:[70,74,77,74]},
 {bass:45,chord:[61,64,69],melody:[73,69,76,73]},
 {bass:43,chord:[58,62,67],melody:[67,70,74,79]},
 {bass:46,chord:[62,65,70],melody:[77,74,72,70]},
 {bass:45,chord:[61,64,69],melody:[69,73,76,79]},
 {bass:50,chord:[62,65,69],melody:[77,76,74,69]}]},
 shop:{bpm:102,bars:[
 {bass:48,chord:[60,64,67],melody:[72,76,79,76]},
 {bass:45,chord:[60,64,69],melody:[69,72,76,81]},
 {bass:41,chord:[60,65,69],melody:[77,76,72,69]},
 {bass:43,chord:[59,62,67],melody:[71,74,79,77]},
 {bass:48,chord:[60,64,67],melody:[76,79,84,79]},
 {bass:40,chord:[59,64,67],melody:[76,74,71,67]},
 {bass:41,chord:[60,65,69],melody:[69,72,77,76]},
 {bass:43,chord:[59,62,67],melody:[74,71,67,71]}]},
 boss:{bpm:84,bars:[
 {bass:38,chord:[50,53,56],melody:[62,65,68,65]},
 {bass:39,chord:[51,55,58],melody:[63,67,70,67]},
 {bass:38,chord:[50,53,57],melody:[65,62,57,62]},
 {bass:45,chord:[52,57,61],melody:[61,64,69,61]},
 {bass:34,chord:[50,53,58],melody:[58,65,70,68]},
 {bass:43,chord:[50,55,58],melody:[67,62,58,55]},
 {bass:45,chord:[49,52,57],melody:[61,64,67,64]},
 {bass:38,chord:[50,53,57],melody:[62,57,53,50]}]}
};
export function barNotes(theme:Theme,index:number):Note[]{
 const b=THEMES[theme].bars[((index%8)+8)%8],out:Note[]=[[0,b.bass,1.8,'bass',.6],[2,b.bass,1.7,'bass',.4]];
 for(let i=0;i<8;i++)out.push([i*.5,b.chord[[0,1,2,1,0,2,1,2][i]],.42,'pluck',i%2?.24:.36]);
 for(let i=0;i<4;i++)out.push([i+.06,b.melody[i],i===3?.8:.72,theme==='boss'?'bell':'pluck',.42]);
 if(index%2===0)out.push([3.5,b.chord[2]+12,.5,'bell',.14]);
 return out;
}
export const hz=(midi:number)=>440*2**((midi-69)/12);
