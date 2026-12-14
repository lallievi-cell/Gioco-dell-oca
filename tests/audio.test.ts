import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THEMES,barNotes,hz,CHAPTER_THEMES,chapterTheme} from '../src/audio/music.ts';
import {normalizeAudio,readAudio,DEFAULT_AUDIO,Soundscape,ENCOUNTER_SOUND} from '../src/audio/sound.ts';
test('twelve original themes have eight bounded playable bars',()=>{
 assert.equal(Object.keys(THEMES).length,12);
 for(const key of Object.keys(THEMES) as (keyof typeof THEMES)[]){
  const t=THEMES[key];assert.equal(t.bars.length,8);assert.ok(t.bpm>=60&&t.bpm<=120);
  for(let i=0;i<8;i++)for(const [at,pitch,length,,gain] of barNotes(key,i)){assert.ok(at>=0&&at<4&&length>0&&at+length<=4.4);assert.ok(pitch>=24&&pitch<=96&&gain>0&&gain<=1);}
  assert.deepEqual(barNotes(key,8),barNotes(key,0));
 }
 assert.equal(hz(69),440);
});
test('audio is opt-in and preferences validate',()=>{
 assert.deepEqual(normalizeAudio(null),DEFAULT_AUDIO);
 assert.deepEqual(normalizeAudio({enabled:true,music:300,effects:-9}),{enabled:true,music:100,effects:0});
 assert.deepEqual(normalizeAudio({enabled:'true',music:NaN,effects:'12'}),DEFAULT_AUDIO);
 assert.deepEqual(readAudio({getItem:()=>'{invalid'}),DEFAULT_AUDIO);
 const a=new Soundscape(DEFAULT_AUDIO);assert.equal(a.state,'idle');a.play('victory');a.setTheme('boss');
});

test('eight chapters have distinct scores and arrangements with bounded note polyphony',()=>{
 assert.equal(new Set(CHAPTER_THEMES).size,8);
 assert.equal(new Set(CHAPTER_THEMES.map(k=>JSON.stringify(THEMES[k]))).size,8);
 for(let i=1;i<=8;i++){assert.equal(chapterTheme(i),CHAPTER_THEMES[i-1]);for(let k=0;k<8;k++)assert.ok(barNotes(chapterTheme(i),k).length<=16);}
 assert.equal(chapterTheme(NaN),'dawn');assert.equal(chapterTheme(99),'stars');
 assert.equal(new Set(Object.values(ENCOUNTER_SOUND)).size,14);
 const audio=new Soundscape(DEFAULT_AUDIO);audio.encounter('well');audio.encounter('garden');assert.equal(audio.state,'idle');
});
