import {tileAt} from '../engine/board.ts';
import {standardCell,upcomingRule,sealCost,pawnOf} from '../engine/run.ts';
import type {Run} from '../engine/run.ts';
import {seal,feather} from '../engine/content.ts';
import type {SealId,FeatherId} from '../engine/content.ts';
const triggers:Record<SealId,string>={
 S01:'Atterraggio · salto aggiuntivo nella stessa direzione',S02:'Atterraggio · ritorno di 3 caselle',S03:'Passaggio +2 Ducati · atterraggio +4',S04:'Atterraggio · valore finale raddoppiato se ti fermi qui; migliora un dado',S05:'Atterraggio su una standard adiacente · attrazione',S06:'Atterraggio · ripete il bonus della casella finale precedente',S07:'Passaggio o atterraggio · tutti e quattro i Segni',S08:'Passaggio +15 punti base · atterraggio +70',S09:'Passaggio +1 moltiplicatore · atterraggio +6',S10:'Atterraggio · +1 lancio, una volta per Giro',S11:'Atterraggio · scegli se avanzare di 2',S12:'Atterraggio · bonus diverso con uno o più dadi'
};
const names={standard:'Sentiero',goose:'Oca',bridge:'Ponte',inn:'Locanda',well:'Pozzo',maze:'Labirinto',prison:'Prigione',skeleton:'Scheletro',garden:'Giardino'};
const signs={grain:'Grano',water:'Acqua',fire:'Fuoco',stone:'Pietra'};
export function logicalKind(run:Run,p:number){
 if(p===0)return 'Partenza';
 if(run.extraPrison===p)return 'Prigione';
 if(run.extraGeese?.includes(p))return 'Oca';
 if(run.extraMazes?.includes(p))return 'Labirinto';
 if(pawnOf(run)==='P05'&&p===35)return 'Scheletro';
 const t=tileAt(p);return t.kind==='standard'?(t.sign?signs[t.sign]:names.standard):names[t.kind];
}
export function suppressedNext(run:Run,p:number){return upcomingRule(run)==='blackWax'&&p%2===0;}
export function sealPlacement(run:Run,id:SealId,p:number){
 if(!standardCell(run,p)||run.seals[p])return null;
 const neighbours=[p-1,p+1].filter(n=>n>=1&&n<=62&&standardCell(run,n));
 const attract=neighbours.filter(n=>run.seals[n]!=='S05');
 const nextWax=suppressedNext(run,p);
 const nearby=[p-2,p-1,p+1,p+2].filter(n=>n>=1&&n<=62&&run.seals[n]).map(n=>({position:n,name:seal(run.seals[n]!).name}));
 const relevant=new Set<FeatherId>(['F031','F033','F034','F035','F036','F037','F038','F039','F040']);
 if(id==='S02')for(const f of ['F051','F052','F054','F055','F056','F057','F058','F059','F060'] as const)relevant.add(f);
 if(id==='S03')for(const f of ['F073','F074','F075','F076'] as const)relevant.add(f);
 if(id==='S07')for(const f of ['F011','F023','F032','F072'] as const)relevant.add(f);
 if(id==='S12')for(const f of ['F012','F014','F015','F017','F019'] as const)relevant.add(f);
 const specific=id==='S05'?'Standard adiacenti da cui può attrarre: '+(attract.length?attract.join(', '):'nessuna')+'. Altre Calamite e regole possono cambiare il percorso.':
 id==='S02'?'Direzione verso casella '+Math.max(0,p-3)+' ('+logicalKind(run,Math.max(0,p-3))+'); gli effetti lungo il percorso possono interrompere il movimento.':
 id==='S11'?'Direzione verso casella '+Math.min(63,p+2)+' ('+logicalKind(run,Math.min(63,p+2))+'); gli effetti lungo il percorso possono interrompere il movimento.':null;
 const price=sealCost(run,seal(id).price);
 return {position:p,label:logicalKind(run,p),nextWax,trigger:triggers[id],specific,nearby,related:run.feathers.filter(f=>relevant.has(f)).map(f=>feather(f).name),price,balance:run.coins>=price?run.coins-price:null};
}
