import {stripTypeScriptTypes} from 'node:module';
import {build} from 'esbuild';
import {mkdir,readdir,readFile,writeFile,copyFile,rm,cp} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});
for(const f of ['index.html','style.css'])await copyFile(f,'dist/'+f);
async function walk(dir){
 for(const e of await readdir(dir,{withFileTypes:true})){
  const p=dir+'/'+e.name;
  if(e.isDirectory())await walk(p);
  else if(e.name.endsWith('.ts')){
   const out='dist/'+p.replace(/\.ts$/,'.js');await mkdir(out.slice(0,out.lastIndexOf('/')),{recursive:true});
   const js=stripTypeScriptTypes(await readFile(p,'utf8'),{mode:'strip'}).replace(/(from\s*['"])([^'"]+)\.ts(['"])/g,'$1$2.js$3');
   await writeFile(out,js);
  }
 }
}
await cp('assets','dist/assets',{recursive:true});
const pawnFiles=await readdir('assets/pawns').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const pawnIds=pawnFiles.filter(f=>/^P0[1-6]\.webp$/.test(f)).map(f=>f.slice(0,3)).sort();
await writeFile('dist/assets/pawns.json',JSON.stringify(pawnIds));
const artFiles=await readdir('assets');
const tileKeys=["grain","water","fire","stone","goose","bridge","inn","well","maze","prison","skeleton","garden"];
const tileFiles=await readdir('assets/tiles').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const tiles=tileKeys.filter(k=>tileFiles.includes(k+'.webp'));
const diceKeys=["wood","brass","glass","lead","ivory","jade"];
const diceFiles=await readdir('assets/dice').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const dice=diceKeys.filter(k=>diceFiles.includes(k+'.webp'));
const featherFiles=await readdir('assets/feathers').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const feathers=featherFiles.filter(k=>/^F(?:00[1-9]|0[1-7][0-9]|080)\.webp$/.test(k)).map(k=>k.slice(0,4)).sort();
const sealFiles=await readdir('assets/seals').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const seals=sealFiles.filter(k=>/^S(?:0[1-9]|1[0-2])\.webp$/.test(k)).map(k=>k.slice(0,3)).sort();
const talismanFiles=await readdir('assets/talismans').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const talismans=talismanFiles.filter(k=>/^T(?:0[1-9]|1[0-5])\.webp$/.test(k)).map(k=>k.slice(0,3)).sort();
const ruleFiles=await readdir('assets/rules').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const rules=ruleFiles.filter(k=>/^R(?:0[1-9]|1[0-9]|20)\.webp$/.test(k)).map(k=>k.slice(0,3)).sort();
const landscapeFiles=await readdir('assets/landscapes').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const landscapes=landscapeFiles.filter(k=>/^R0[1-8]\.webp$/.test(k)).map(k=>k.slice(0,3)).sort();
const miniatureFiles=await readdir('assets/miniatures').catch(e=>{if(e.code==='ENOENT')return [];throw e;});
const miniatures=['goose','bridge','inn','well','maze','prison','skeleton','garden'].filter(k=>miniatureFiles.includes(k+'.webp'));
await writeFile('dist/assets/art.json',JSON.stringify({landscapes,miniatures,cover:artFiles.includes('cover.webp')?'cover.webp':'cover.svg',tiles,dice,feathers,seals,talismans,rules}));
await walk('src');
// Bundle the entire startup graph so browser caches cannot combine incompatible named exports.
// Heavy renderer modules stay lazy and are emitted separately.
await build({entryPoints:['src/ui/main.ts'],outfile:'dist/src/ui/main-0519.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'linked',external:['./pixi-scene.js*','./three-board.js*','./three-board-*.js','./dice-scene.js*']});
await build({entryPoints:['src/ui/pixi-scene.ts'],outfile:'dist/src/ui/pixi-scene.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'linked'});
await build({entryPoints:['src/ui/dice-worker.ts'],outfile:'dist/src/ui/dice-worker.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'linked'});
await build({entryPoints:['src/ui/dice-scene.ts'],outfile:'dist/src/ui/dice-scene.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'linked'});
await build({entryPoints:['src/ui/three-board.ts'],outfile:'dist/src/ui/three-board-0519.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,legalComments:'linked'});
await copyFile('dist/src/ui/three-board-0519.js','dist/src/ui/three-board.js');
await writeFile('dist/.nojekyll','');
console.log('Static browser build ready in dist/');
