import {BOARD,tileAt} from '../engine/board.ts';
import {newRun,startRoll,chooseWild,confirmRoll,choose,nextRound,useBlow,buyFeather,buySeal,sellFeather,reorderFeathers,forge,rerollShop,selectionLimit,buyTalisman,useTalisman,pawnOf,baroFlip,upcomingRule,levelOf,merchandisePrice,sealCost,talismanCapacity,standardCell,startChallenge,startDaily,continueEndless,maxRounds,baroAvailable,requiredDice} from '../engine/run.ts';
import type {Run} from '../engine/run.ts';
import {feather,seal,talisman} from '../engine/content.ts';
import type {FeatherId,SealId,TalismanId} from '../engine/content.ts';
import {CHALLENGES,dailySeed} from '../engine/modes.ts';
import type {ChallengeId} from '../engine/modes.ts';
import {ASCENSIONS} from '../engine/ascension.ts';
import {movementPreview} from '../engine/preview.ts';
import {ruleInfo,threat} from '../engine/rules.ts';
import {load,save,clear} from '../persist/save.ts';
import {PAWNS,pawn,featherSlots,talismanSlots,sealPrice} from '../engine/pawns.ts';
import type {PawnId} from '../engine/pawns.ts';
import {newProfile,loadProfile,saveProfile,credit,unlocked,maxAscension,challengesUnlocked,dailyAvailable,markDaily} from '../persist/profile.ts';
const app=document.querySelector<HTMLElement>('#app')!;
let run:Run|null=null,saved:Run|null=null,selected:string[]=[],error='',help=false,showHome=true,sealPick:SealId|null=null,talPick:TalismanId|null=null;
let profile=newProfile(),choosePawn=false,showChallenges=false,dailyBusy=false;
const utcDay=()=>new Date().toISOString().slice(0,10);
try{profile=loadProfile(localStorage);}catch{}
try{saved=load(localStorage);}catch{error='Salvataggio locale non disponibile.';}
const esc=(x:unknown)=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const num=(x:bigint)=>x.toLocaleString('it-IT');
const formatFactor=(x:string)=>{const [n,d]=x.split('/').map(BigInt);if(d===0n)return '–';const scaled=n*100n/d;return (scaled/100n).toString()+','+(scaled%100n).toString().padStart(2,'0');};
const face=(x:unknown)=>x==='goose'?'Oca':x==='wild'?'★':String(x);
const mats={wood:'Legno',brass:'Ottone',glass:'Vetro',lead:'Piombo',ivory:'Avorio',jade:'Giada'};
const ruleLabel=(rule:Run['rule'])=>{const x=ruleInfo(rule);return x?x.name+' · '+x.description:'Nessuna regola';};
const marks={standard:'',goose:'O',bridge:'P',inn:'L',well:'W',maze:'M',prison:'Pr',skeleton:'S',garden:'★'};
const signMarks={grain:'G',water:'A',fire:'F',stone:'R'};
const names={standard:'Sentiero',goose:'Oca',bridge:'Ponte',inn:'Locanda',well:'Pozzo',maze:'Labirinto',prison:'Prigione',skeleton:'Scheletro',garden:'Giardino'};
function btn(label:string,action:string,disabled=false,cls=''){return '<button class="'+cls+'" data-action="'+esc(action)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';}
function persist(){if(!run)return;try{save(localStorage,run);saved=run;profile=credit(profile,run);saveProfile(localStorage,profile);}catch{error='Impossibile salvare su questo dispositivo.';}}
function apply(fn:()=>Run){try{run=fn();error='';selected=[];persist();render();}catch(e){error=e instanceof Error?e.message:'Azione non valida';render();}}
function start(id:PawnId,level=0){if(!unlocked(profile,id)||!Number.isInteger(level)||level<0||level>maxAscension(profile,id))return;if(saved&&!['lost','won'].includes(saved.phase)&&!window.confirm('Iniziare una nuova partita? La precedente verrà sostituita.'))return;showHome=false;choosePawn=false;help=false;sealPick=null;apply(()=>newRun(crypto.randomUUID?.()??String(Date.now()),id,level));}
function board(r:Run,targets:number[]=[]){
 return '<svg class="board" viewBox="0 0 374 292" role="img" aria-label="Tabellone, posizione '+r.position+'">'+BOARD.map(t=>{
  const kind=r.extraGeese?.includes(t.position)?'goose':r.extraMazes?.includes(t.position)?'maze':t.position===r.extraPrison?'prison':pawnOf(r)==='P05'&&t.position===35?'skeleton':t.kind;
  const visual=r.challengeId==='C02'?BOARD[63-t.position]:t;
  const x=7+visual.x*40,y=7+visual.y*40,active=t.position===r.position,possible=targets.includes(t.position),sealed=!!r.seals[t.position];
  const front=threat(r.rule,r.rollNumber??0),danger=front!==null&&t.position<=front;
  return '<g><title>'+t.position+' · '+names[kind]+(sealed?' · '+esc(seal(r.seals[t.position]!).name):'')+'</title><rect class="tile '+kind+(active?' active':'')+(possible?' possible':'')+(sealed?' sealed':'')+(danger?' threatened':'')+(sealed&&r.rule==='blackWax'&&t.position%2===0?' dormant':'')+'" x="'+x+'" y="'+y+'" width="38" height="38" rx="4"/><text class="num" x="'+(x+19)+'" y="'+(y+16)+'" text-anchor="middle">'+t.position+'</text><text class="tilemark" x="'+(x+19)+'" y="'+(y+30)+'" text-anchor="middle">'+(sealed?'◆':marks[kind]||(t.sign?signMarks[t.sign]:''))+'</text>'+(active?'<circle class="pawn" cx="'+(x+31)+'" cy="'+(y+8)+'" r="8"/><text class="pawntext" x="'+(x+31)+'" y="'+(y+11)+'" text-anchor="middle">•</text>':'')+'</g>';
 }).join('')+'</svg>';
}
function currentPreview(r:Run){if(!selected.length)return {text:'Scegli fino a '+selectionLimit(r)+' dadi. Un dado dà +2 Fattore.',targets:[]};
 if(r.prepBonus?.lock)return {text:'Bussola attiva: seleziona '+r.prepBonus.lock.id+' (faccia '+(r.prepBonus.lock.index+1)+').',targets:[]};
 const p=movementPreview(selected.map(id=>r.bag.dice[id]));
 const top=[...p.outcomes].sort((a,b)=>b.count-a.count).slice(0,3);
 return {text:'Movimenti iniziali: '+top.map(x=>x.movement+' ('+Math.round(x.count*100/x.total)+'%)').join(' · ')+(p.conditionalCount?' · Jolly: scelta dopo il tiro':''),targets:p.outcomes.map(x=>r.position+x.movement).filter(x=>x>=1&&x<=63)};
}
function stats(r:Run){
 const pct=Number((r.score>=r.target?100n:r.score*100n/r.target));
 return '<div class="stats"><div class="stat"><small>Punti · Giro '+r.round+(r.mode==='endless'?' · Endless':'/'+maxRounds(r))+'</small><strong>'+num(r.score)+'</strong><span class="mini"> / '+num(r.target)+'</span><div class="progress"><span style="width:'+pct+'%"></span></div></div><div class="stat"><small>Lanci</small><strong>'+r.turns+'</strong></div><div class="stat"><small>Ducati</small><strong>'+r.coins+'</strong></div></div>';
}
function feathers(r:Run){return '<div class="feathers">'+(r.feathers.length?r.feathers.map((id,i)=>btn((i+1)+' · '+feather(id).name.replace('Piuma ',''),'feather:'+id,false,'feather')).join(''):'<span class="mini">Piume · nessuna equipaggiata</span>')+'</div>';}
function modal(title:string,html:string){return '<div class="modal"><section class="panel" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h2>'+esc(title)+'</h2>'+html+'</section></div>';}
function helpModal(){return modal('Come si gioca','<p>Seleziona uno o due dadi. Raggiungi la soglia punti e poi il Giardino (63) prima di esaurire i lanci. Le Oche ripetono il movimento; al cancello chiuso rimbalzi. Un dado dà +2 Fattore, due uguali +3. Le trappole possono diventare opportunità. Tra i Giri acquista Piume e Sigilli o forgia i dadi.</p><p><strong>Legenda:</strong> O Oca, P Ponte, L Locanda, W Pozzo, M Labirinto, Pr Prigione, S Scheletro; ◆ Sigillo. I contorni dorati indicano primi arrivi possibili, non catene complete.</p>'+btn('Torna al gioco','help',false,'primary'));}
function shopView(r:Run){
 const s=r.shop!;const available=Object.keys(r.bag.dice).filter(id=>!r.bag.destroyed.includes(id)&&!r.bag.dice[id].loan);
 const targetOptions=BOARD.filter(t=>standardCell(r,t.position)&&!r.seals[t.position]).map(t=>'<option value="'+t.position+'">'+t.position+' · '+t.sign+'</option>').join('');
 const talOffers=(s.talismans??[]).map(id=>{const f=talisman(id);return '<article class="offer"><strong>'+esc(f.name)+'</strong><p>'+esc(f.description)+'</p>'+btn('Compra · '+merchandisePrice(r,f.price),'buy-tal:'+id,r.coins<merchandisePrice(r,f.price)||(r.talismans??[]).length>=talismanCapacity(r))+'</article>';}).join('');
 const offers=s.feathers.map(id=>{const f=feather(id);return '<article class="offer"><span class="rarity">'+f.rarity+'</span><strong>'+esc(f.name)+'</strong><p>'+esc(f.description)+'</p>'+btn('Compra · '+merchandisePrice(r,f.price),'buy:'+id,r.coins<merchandisePrice(r,f.price)||r.feathers.length>=featherSlots(pawnOf(r)))+'</article>';}).join('');
 const seals=s.seals.map(id=>{const f=seal(id);return '<article class="offer"><strong>'+esc(f.name)+'</strong><p>'+esc(f.description)+'</p>'+btn('Installa · '+sealCost(r,f.price),'seal:'+id,r.coins<sealCost(r,f.price)||!targetOptions)+'</article>';}).join('');
 const equipped=r.feathers.map((id,i)=>'<div class="row"><span class="mini">'+esc(feather(id).name)+'</span>'+btn('↑','up:'+id,i===0)+btn('Vendi','sell:'+id)+'</div>').join('');
 const forgePanel='<div class="offer forge"><strong>Forgia · '+merchandisePrice(r,5)+' Ducati</strong><span class="mini">Una operazione per Bottega</span><select id="forge-die" aria-label="Dado">'+available.map(id=>'<option value="'+id+'">'+id+' · '+mats[r.bag.dice[id].material]+' · '+r.bag.dice[id].faces.map(face).join('/')+'</option>').join('')+'</select><div class="row"><select id="forge-index" aria-label="Faccia">'+Array.from({length:6},(_,i)=>'<option value="'+i+'">Faccia '+(i+1)+'</option>').join('')+'</select><select id="forge-face" aria-label="Nuovo valore">'+s.faceOffers.map((f,i)=>'<option value="'+i+'">'+face(f)+'</option>').join('')+'</select>'+btn('Incidi','forge-face',s.forged||(r.challengeId==='C13'&&(r.forgeCount??0)>=1)||r.coins<merchandisePrice(r,5))+'</div><div class="row"><select id="forge-material" aria-label="Materiale">'+s.materialOffers.map((m,i)=>'<option value="'+i+'">'+mats[m]+'</option>').join('')+'</select>'+btn('Cambia materiale','forge-material',s.forged||(r.challengeId==='C13'&&(r.forgeCount??0)>=1)||r.coins<merchandisePrice(r,5))+'</div><div class="row">'+btn('Dado classico','forge-buy:classic',s.forged||(r.challengeId==='C13'&&(r.forgeCount??0)>=1)||r.coins<merchandisePrice(r,5)||available.length>=12)+btn('Dado corto','forge-buy:short',s.forged||(r.challengeId==='C13'&&(r.forgeCount??0)>=1)||r.coins<merchandisePrice(r,5)||available.length>=12)+btn('Dado lungo','forge-buy:long',s.forged||(r.challengeId==='C13'&&(r.forgeCount??0)>=1)||r.coins<merchandisePrice(r,5)||available.length>=12)+btn('Distruggi','forge-destroy',s.forged||(r.challengeId==='C13'&&(r.forgeCount??0)>=1)||r.coins<merchandisePrice(r,5)||available.length<=2,'danger')+'</div></div>';
 return '<section class="shop"><div><div class="eyebrow">Tra un giro e l’altro</div><h2>Locanda del Viandante</h2><p class="mini">Giro completato. Migliora la tua build prima del prossimo.</p><p class="rule">Prossima regola: '+esc(ruleLabel(upcomingRule(r)))+'</p></div><h3>Piume</h3><div class="shopgrid">'+offers+'</div>'+equipped+'<h3>Sigilli</h3><div class="shopgrid">'+seals+'</div><h3>Talismani · '+(r.talismans??[]).length+'/'+talismanCapacity(r)+'</h3><div class="shopgrid">'+talOffers+'</div><div class="mini">'+(r.talismans??[]).map(id=>esc(talisman(id).name)).join(' · ')+'</div>'+forgePanel+'</section><div class="shopfooter">'+btn('Rinnova · '+(merchandisePrice(r,3)+s.rerolls),'reroll',r.coins<merchandisePrice(r,3)+s.rerolls)+btn('Prossimo Giro','next',false,'primary')+'</div>'+(sealPick?modal('Installa '+seal(sealPick).name,'<p>Scegli una casella standard vuota.</p><select id="seal-target" aria-label="Casella">'+targetOptions+'</select><div class="choices">'+btn('Installa','confirm-seal',!targetOptions,'primary')+btn('Annulla','cancel-seal')+'</div>'):'');
}
function talismanBar(r:Run,phase:'PREP'|'ADJUST'){
 if(r.rule==='emptyFair')return '<div class="mini">Fiera Vuota: Talismani sospesi</div>';
 const ids=(r.talismans??[]).filter(id=>talisman(id).phase===phase);
 return ids.length?'<div class="row">'+ids.map(id=>btn(talisman(id).name,'tal:'+id,phase==='ADJUST'&&(!!r.pending?.adjusted||!!r.pending?.unresolved.length),'feather')).join('')+'</div>':'';
}
function talismanModal(r:Run,id:TalismanId){
 const f=talisman(id);
 const select=(name:string,opts:[string,string][])=>'<select id="'+name+'" aria-label="'+name+'">'+opts.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('')+'</select>';
 const dice=(r.phase==='adjust'?r.pending!.input.roll.map(d=>d.id):r.bag.tray).filter(d=>id!=='T12'||r.bag.dice[d].material==='glass');
 let fields='',valid=true;
 if(['T01','T04','T12','T13'].includes(id)){fields+=select('tal-die',dice.map(d=>[d,d+' · '+r.bag.dice[d].faces.map(face).join('/')]));valid=dice.length>0;}
 if(id==='T01')fields+=select('tal-index',Array.from({length:6},(_,i)=>[String(i),'Faccia '+(i+1)]));
 if(id==='T06'){fields+=select('tal-amount',Array.from({length:Math.min(10,r.coins)},(_,i)=>[String(i+1),(i+1)+' Ducati']));valid=r.coins>0;}
 if(id==='T07'||id==='T13')fields+=select('tal-delta',[['1','+1'],['-1','−1']]);
 if(id==='T15'){
  const from=Object.keys(r.seals).map(p=>[p,p+' · '+seal(r.seals[Number(p)]!).name] as [string,string]);
  const to=BOARD.filter(t=>standardCell(r,t.position)&&!r.seals[t.position]).map(t=>[String(t.position),String(t.position)] as [string,string]);
  fields+=select('tal-from',from)+select('tal-to',to);valid=!!from.length&&!!to.length;
 }
 return modal(f.name,'<p>'+esc(f.description)+'</p><div class="choices">'+fields+btn('Usa Talismano','confirm-tal',!valid,'primary')+btn('Annulla','cancel-tal')+'</div>');
}
function render(){
 let body='<div class="shell"><header><div><div class="eyebrow">Il libro delle spirali · Alpha 0.10</div><div class="brand">SPIRALE 63</div></div><div class="row">'+btn('?','help',false,'iconbtn')+(showHome?'':btn('Menu','home',false,'iconbtn'))+'</div></header>';
 if(error)body+='<div class="error" role="alert">'+esc(error)+'</div>';
 if(showHome||!run){
  body+='<section class="landing"><div class="ornament">✦</div><div class="eyebrow">Un viaggio in otto tavole</div><h1>Spirale<br>63</h1><p>Piega la fortuna. Forgiati i dadi, incidi il tabellone e raggiungi il Giardino d’Oro.</p>'+btn('Nuova partita','new',false,'primary')+btn('Sfide · '+Object.keys(profile.challenges??{}).length+'/15','challenges')+btn('Sfida giornaliera · UTC','daily',dailyBusy||!dailyAvailable(profile,utcDay()))+(saved?btn('Continua partita · Giro '+saved.round,'resume'):'')+'<p class="muted">Prototipo giocabile: 80 Piume, 12 Sigilli, 15 Talismani, 6 pedine. Grafica e bilanciamento provvisori.</p></section>';
 }else{
  const r=run;body+='<div class="mini">'+esc(pawn(pawnOf(r)).name)+' · '+(r.mode==='daily'?'Giornaliera locale, non classificata':r.mode==='challenge'?'Sfida '+r.challengeId:r.mode==='endless'?'Endless':'Piumaggio '+levelOf(r))+'</div>'+stats(r)+feathers(r);
  if(r.phase==='roundWon')body+=shopView(r);
  else if(r.phase==='won'||r.phase==='lost')body+='<section class="landing"><div class="ornament">'+(r.phase==='won'?'✦':'✧')+'</div><h1>'+(r.phase==='won'?'Giardino raggiunto':'Il viaggio finisce')+'</h1><p>Giri completati: '+r.completed.length+(r.mode==='endless'?' · Endless':'/'+maxRounds(r))+' · Punti complessivi: '+num(r.completed.reduce((a,b)=>a+b,0n))+'</p>'+((r.mode??'classic')==='classic'&&r.phase==='won'&&r.round===8?btn('Prosegui in Endless','endless',false,'primary'):'')+btn('Nuova partita','new',false,'primary')+'</section>';
  else{
   const p=currentPreview(r);
   const last=r.last?'Ultimo tiro: +'+num(r.last.score)+' punti · '+r.last.gooseCount+' Oche · '+r.last.distance+' passi · F ×'+formatFactor(r.last.factor):'Partenza: raggiungi il giardino.';
   body+='<div class="rule">'+esc(ruleLabel(r.rule))+(r.contract?' · Contratto: '+esc(({single:'un dado',even:'movimento pari',seven:'somma 7',double:'doppio'})[r.contract]):'')+'</div><div class="board-wrap">'+board(r,p.targets)+'</div>'+talismanBar(r,'PREP')+'<div class="status">'+esc(last)+'<br><span class="selected-label">'+esc(p.text)+'</span></div><div class="tray" style="grid-template-columns:repeat('+r.bag.tray.length+',minmax(0,1fr))">'+r.bag.tray.map(id=>{const d=r.bag.dice[id];return '<button class="die '+(selected.includes(id)?'selected':'')+'" data-action="die:'+id+'" aria-pressed="'+selected.includes(id)+'" '+(r.phase!=='prep'?'disabled':'')+'><span class="faces">'+d.faces.map(face).map(esc).join(' · ')+'</span><span class="material">'+mats[d.material]+'</span></button>';}).join('')+'</div><div class="rollbar">'+btn('Soffio · '+r.blows,'blow',r.phase!=='prep'||!selected.length||r.blows<=0||!!r.prepBonus?.flint||selected.includes(r.prepBonus?.lock?.id??''))+btn('Lancia '+selected.length+' dadi','roll',r.phase!=='prep'||!selected.length||(!!requiredDice(r)&&selected.length!==requiredDice(r))||!!(r.prepBonus?.lock&&!selected.includes(r.prepBonus.lock.id)),'primary')+'</div>';
   if(r.phase==='adjust'){
    const p=r.pending!;const wild=p.unresolved[0];
    body+=modal('Il lancio','<p>'+p.input.roll.map(x=>esc(x.id)+' : '+esc(face(x.face))+(x.face==='wild'&&!p.unresolved.includes(x.id)?' → '+x.resolved:'')).join(' · ')+'</p><div class="choices">'+(wild?'<p>Scegli il valore del Jolly</p>'+Array.from({length:6},(_,i)=>btn(String(i+1),'wild:'+wild+':'+(i+1))).join(''):talismanBar(r,'ADJUST')+(baroAvailable(r)&&!p.adjusted?p.input.roll.map(d=>btn('Baro: capovolgi '+d.id,'baro:'+d.id)).join(''):'')+btn('Avanza','confirm',false,'primary'))+'</div>');
   }
   if(r.phase==='choice'){
    const c=r.choice!;const labels={enter:'Entra nel Giardino',overkill:'Rimbalza per altri punti',rest:'Prosegui',coins:'Spendi 1 lancio: +5 Ducati',factor:'Spendi 1 lancio: +1 Fattore dal prossimo turno',both:'Spendi 2 lanci: entrambi',contract:'Accetta la sfida',bail:'Paga 5 Ducati',stop:'Fermati qui',advance:'Avanza di 2 caselle'};
    body+=modal(({gate:'Il cancello è aperto',inn:'La Locanda',prison:'La Prigione',fork:'Il Bivio'})[c.kind],'<div class="choices">'+c.options.map((x,i)=>btn(labels[x as keyof typeof labels]??x,'choice:'+x,false,i===0?'primary':'')).join('')+'</div>');
   }
  }
 }
 if(run&&talPick&&!showHome)body+=talismanModal(run,talPick);
 if(showChallenges&&showHome)body+=modal('Quindici sfide',challengesUnlocked(profile)?'<div class="pawnlist">'+CHALLENGES.map(c=>'<article class="offer"><strong>'+esc(c.name)+(profile.challenges?.[c.id]?' ✓':'')+'</strong><p>'+c.rounds+' Giri · '+esc(c.description)+'</p>'+btn('Gioca','challenge:'+c.id,false,'primary')+'</article>').join('')+'</div>'+btn('Indietro','cancel-challenges'):'<p>Completa cinque partite classiche o vinci una partita per sbloccare le sfide.</p>'+btn('Indietro','cancel-challenges'));
 if(choosePawn&&showHome)body+=modal('Scegli la tua pedina','<div class="pawnlist">'+PAWNS.map(p=>'<article class="offer"><strong>'+esc(p.name)+'</strong><p>'+esc(p.description)+'</p>'+(unlocked(profile,p.id)?'<select class="asc-select" id="asc-'+p.id+'" aria-label="Piumaggio">'+ASCENSIONS.slice(0,maxAscension(profile,p.id)+1).map((a,i)=>'<option value="'+i+'">'+i+' · '+esc(a[0])+'</option>').join('')+'</select>':'')+btn(unlocked(profile,p.id)?'Gioca':'Bloccata · '+(p.metric?Math.min(profile.metrics[p.metric],p.goal):0)+'/'+p.goal,'pawn:'+p.id,!unlocked(profile,p.id),'primary')+'</article>').join('')+'</div>'+btn('Indietro','cancel-pawn'));
 if(help)body+=helpModal();
 app.innerHTML=body+'</div>';
}
const val=(id:string)=>(document.getElementById(id) as HTMLSelectElement).value;
app.addEventListener('click',e=>{
 const target=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');if(!target||target.disabled)return;
 const [action,a,b]=target.dataset.action!.split(':');
 if(action==='help'){help=!help;render();return;}
 if(action==='challenges'){showChallenges=true;render();return;}
 if(action==='cancel-challenges'){showChallenges=false;render();return;}
 if(action==='challenge'){if(!challengesUnlocked(profile))return;if(saved&&!['lost','won'].includes(saved.phase)&&!window.confirm('Sostituire la partita salvata?'))return;showChallenges=false;showHome=false;apply(()=>startChallenge(crypto.randomUUID?.()??String(Date.now()),a as ChallengeId));return;}
 if(action==='daily'){const date=utcDay();if(dailyBusy||!dailyAvailable(profile,date))return;if(saved&&!['lost','won'].includes(saved.phase)&&!window.confirm('Sostituire la partita salvata? La sfida giornaliera consente un solo tentativo.'))return;dailyBusy=true;render();dailySeed(date).then(seed=>{profile=markDaily(profile,date);saveProfile(localStorage,profile);showHome=false;apply(()=>startDaily(seed,date));}).catch(()=>{error='Impossibile avviare la sfida giornaliera.';render();}).finally(()=>{dailyBusy=false;render();});return;}
 if(action==='new'){choosePawn=true;showHome=true;render();return;}
 if(action==='cancel-pawn'){choosePawn=false;render();return;}
 if(action==='pawn'){start(a as PawnId,Number((document.getElementById('asc-'+a) as HTMLSelectElement|null)?.value??0));return;}
 if(action==='resume'&&saved){run=saved;showHome=false;selected=[];render();return;}
 if(action==='home'){showHome=true;selected=[];sealPick=null;render();return;}
 if(!run)return;const r=run;
 switch(action){
 case 'die':if(r.phase!=='prep')return;if(selected.includes(a))selected=selected.filter(x=>x!==a);else if(selected.length<selectionLimit(r))selected.push(a);else selected=[...selected.slice(1),a];render();break;
 case 'baro':apply(()=>baroFlip(r,a));break;
 case 'roll':apply(()=>startRoll(r,selected));break;
 case 'blow':apply(()=>useBlow(r,selected));break;
 case 'wild':apply(()=>chooseWild(r,a,Number(b)));break;
 case 'confirm':apply(()=>confirmRoll(r));break;
 case 'choice':apply(()=>choose(r,r.choice!.id,a));break;
 case 'endless':apply(()=>continueEndless(r));break;
 case 'next':apply(()=>nextRound(r));break;
 case 'buy-tal':apply(()=>buyTalisman(r,a as TalismanId));break;
 case 'tal':talPick=a as TalismanId;render();break;
 case 'cancel-tal':talPick=null;render();break;
 case 'confirm-tal':{const id=talPick!;const get=(k:string)=>(document.getElementById(k) as HTMLSelectElement|null)?.value;const target={die:get('tal-die'),index:Number(get('tal-index')),amount:Number(get('tal-amount')),delta:Number(get('tal-delta')),from:Number(get('tal-from')),to:Number(get('tal-to'))};talPick=null;apply(()=>useTalisman(r,id,target));break;}
 case 'buy':apply(()=>buyFeather(r,a as FeatherId));break;
 case 'sell':apply(()=>sellFeather(r,a as FeatherId));break;
 case 'up':{const ids=[...r.feathers],i=ids.indexOf(a as FeatherId);if(i>0){[ids[i-1],ids[i]]=[ids[i],ids[i-1]];apply(()=>reorderFeathers(r,ids));}break;}
 case 'feather':{const f=feather(a);const ids=[...r.feathers],i=ids.indexOf(a as FeatherId);if(['prep','roundWon'].includes(r.phase)&&i>0&&window.confirm(f.description+'\n\nSpostare questa Piuma di uno slot a sinistra?')){[ids[i-1],ids[i]]=[ids[i],ids[i-1]];apply(()=>reorderFeathers(r,ids));}else if(i===0||!['prep','roundWon'].includes(r.phase))window.alert(f.description);break;}
 case 'seal':sealPick=a as SealId;render();break;
 case 'cancel-seal':sealPick=null;render();break;
 case 'confirm-seal':{const id=sealPick!,p=Number(val('seal-target'));sealPick=null;apply(()=>buySeal(r,id,p));break;}
 case 'reroll':apply(()=>rerollShop(r));break;
 case 'forge-face':apply(()=>forge(r,{kind:'face',id:val('forge-die'),index:Number(val('forge-index')),face:r.shop!.faceOffers[Number(val('forge-face'))]}));break;
 case 'forge-material':apply(()=>forge(r,{kind:'material',id:val('forge-die'),material:r.shop!.materialOffers[Number(val('forge-material'))]}));break;
 case 'forge-buy':apply(()=>forge(r,{kind:'buy',style:a as 'classic'|'short'|'long'}));break;
 case 'forge-destroy':if(window.confirm('Distruggere questo dado?'))apply(()=>forge(r,{kind:'destroy',id:val('forge-die')}));break;
 }
});
render();
