// Original compositions for SPIRALE 63. MIDI pitches, no external recordings.
export type ChapterTheme='dawn'|'emerald'|'silver'|'autumn'|'mist'|'embers'|'moon'|'stars';
export type Theme='home'|'journey'|'shop'|'boss'|ChapterTheme;
export const CHAPTER_THEMES:readonly ChapterTheme[]=['dawn','emerald','silver','autumn','mist','embers','moon','stars'];
export function chapterTheme(round:number):ChapterTheme{return CHAPTER_THEMES[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
export type Note=readonly [beat:number,pitch:number,length:number,voice:'pluck'|'bell'|'bass',gain:number];
type Bar=Readonly<{bass:number;chord:readonly number[];melody:readonly number[]}>;
// Eight-bar original themes, with chapter-specific harmonic language and voicing.
// A compact score specifies root, triad intervals and four melody pitches for each bar.
type ScoreRow=readonly [number,readonly [number,number,number],readonly [number,number,number,number]];
const score=(bpm:number,rows:readonly ScoreRow[])=>({bpm,bars:rows.map(([bass,intervals,melody])=>({bass,chord:intervals.map(i=>bass+12+i),melody}))});
export const THEMES:Readonly<Record<Theme,{bpm:number;bars:readonly Bar[]}>>={
 dawn:score(82,[
 [50,[0,4,7],[74,78,81,76]],[47,[0,3,7],[74,71,78,74]],[43,[0,4,7],[71,74,79,76]],[45,[0,4,7],[73,76,81,78]],
 [50,[0,4,7],[81,83,81,78]],[47,[0,3,7],[78,74,71,74]],[43,[0,4,7],[76,79,74,71]],[45,[0,4,7],[73,76,74,69]]]),
 emerald:score(76,[
 [48,[0,4,7],[72,79,76,74]],[50,[0,3,7],[74,77,81,77]],[53,[0,4,7],[77,81,84,79]],[43,[0,4,7],[79,74,71,74]],
 [48,[0,4,7],[76,79,84,81]],[45,[0,3,7],[81,76,72,76]],[53,[0,4,7],[77,79,81,77]],[43,[0,4,7],[74,71,72,67]]]),
 silver:score(66,[
 [52,[0,3,7],[76,83,81,79]],[48,[0,4,7],[79,84,83,79]],[55,[0,4,7],[83,86,81,79]],[50,[0,4,7],[78,81,76,74]],
 [52,[0,3,7],[83,88,86,83]],[48,[0,4,7],[84,79,76,79]],[45,[0,3,7],[81,84,79,76]],[47,[0,4,7],[75,78,76,71]]]),
 autumn:score(79,[
 [45,[0,3,7],[69,72,76,74]],[41,[0,4,7],[72,69,65,69]],[48,[0,4,7],[76,79,77,76]],[43,[0,4,7],[74,71,67,71]],
 [45,[0,3,7],[76,72,69,67]],[41,[0,4,7],[69,72,77,76]],[50,[0,3,7],[77,74,69,65]],[40,[0,4,7],[68,71,76,68]]]),
 mist:score(62,[
 [50,[0,5,7],[69,74,76,74]],[48,[0,5,7],[67,72,74,72]],[46,[0,4,7],[65,70,72,70]],[43,[0,3,7],[67,70,74,69]],
 [50,[0,5,7],[74,81,79,76]],[48,[0,5,7],[72,79,76,74]],[46,[0,4,7],[70,77,74,72]],[45,[0,4,7],[69,73,76,69]]]),
 embers:score(72,[
 [38,[0,3,7],[62,65,68,65]],[39,[0,4,7],[63,67,70,67]],[38,[0,3,6],[62,68,65,62]],[45,[0,4,7],[61,64,69,64]],
 [34,[0,4,7],[58,62,65,63]],[43,[0,3,7],[67,70,74,70]],[39,[0,4,7],[63,67,66,63]],[45,[0,4,7],[61,64,62,57]]]),
 moon:score(64,[
 [47,[0,3,7],[71,78,81,78]],[43,[0,4,7],[79,74,71,74]],[50,[0,4,7],[74,78,81,76]],[45,[0,4,7],[73,76,81,73]],
 [47,[0,3,7],[78,83,81,78]],[43,[0,4,7],[79,83,86,79]],[52,[0,3,7],[76,79,83,79]],[42,[0,4,7],[70,73,78,73]]]),
 stars:score(84,[
 [48,[0,4,7],[76,79,84,81]],[45,[0,3,7],[72,76,81,84]],[53,[0,4,7],[77,81,84,88]],[43,[0,4,7],[79,83,86,83]],
 [48,[0,4,7],[84,88,91,88]],[50,[0,3,7],[81,86,89,86]],[53,[0,4,7],[84,81,77,79]],[43,[0,4,7],[83,86,84,79]]]),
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
 const k=((index%8)+8)%8,b=THEMES[theme].bars[k],out:Note[]=[];
 const airy=['silver','mist','moon'].includes(theme),dark=theme==='embers'||theme==='boss',bright=theme==='stars'||theme==='dawn';
 out.push([0,b.bass,airy?3.7:1.8,'bass',dark?.52:.32]);if(!airy)out.push([2,b.bass,1.7,'bass',.24]);
 const rhythm=airy?[0,1.5,2.5]:dark?[0,.75,2,2.75]:theme==='autumn'?[0,.5,1.5,2,3,3.5]:[0,.5,1,1.5,2,2.5,3,3.5];
 rhythm.forEach((at,i)=>out.push([at,b.chord[[0,1,2,1,0,2,1,2][i]],Math.min(4-at,airy?1.0:.42),airy?'bell':'pluck',airy?.14:.18]));
 for(let i=0;i<4;i++){if(airy&&i===1&&k%2===1)continue;out.push([i+.06,b.melody[i],airy?Math.min(1.05,4.35-i-.06):i===3?.8:.72,airy||dark||bright&&i%2===0?'bell':'pluck',airy?.23:.32]);}
 if(k%2===0)out.push([3.5,b.chord[2]+12,.5,'bell',.12]);
 return out;
}
export const hz=(midi:number)=>440*2**((midi-69)/12);
