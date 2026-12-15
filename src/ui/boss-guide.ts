import {upcomingRule} from '../engine/run.ts';
import type {Run} from '../engine/run.ts';
import {threat,ruleInfo,cloakEligible,finalPattern} from '../engine/rules.ts';
import type {Rule} from '../engine/rules.ts';
import {standardCell} from '../engine/run.ts';
const tactics:Record<Exclude<Rule,'none'>,{plan:string;warning:string;cloak:boolean}>={
 wind:{plan:'Preferisci movimenti brevi o correggi il risultato in base alla destinazione.',warning:'Da 10 in su perdi un passo.',cloak:true},
 grainTax:{plan:'Conserva una riserva di Ducati e controlla i tratti di Grano.',warning:'Il dazio può colpire anche durante il passaggio.',cloak:true},
 fog:{plan:'Conserva i Soffi per situazioni decisive; Sacchetto di Riserva ne aggiunge uno.',warning:'Un Soffio iniziale in meno.',cloak:false},
 wetPaper:{plan:'Sfrutta bonus ai punti base e caselle speciali.',warning:'Le standard valgono meno.',cloak:true},
 winterToll:{plan:'Non basare il piano economico sulla prima entrata del turno.',warning:'Prima entrata ridotta di un Ducato.',cloak:true},
 narrow:{plan:'Valuta i dadi singoli in base alla destinazione e alle Piume, non solo al bonus Mira.',warning:'Mira base ridotta.',cloak:true},
 bells:{plan:'Non rinunciare alle catene di Oche: il primo salto vale meno, gli altri no.',warning:'Primo salto ridotto.',cloak:true},
 brassTax:{plan:'Valuta il saldo e i materiali alternativi prima del lancio.',warning:'Ogni Ottone può costare un Ducato.',cloak:true},
 silence:{plan:'Punta alle Oche ancora attive e a bonus indipendenti dai salti.',warning:'Le Oche 5, 14, 23, 32, 41, 50 e 59 dormono.',cloak:true},
 heavy:{plan:'Scegli coppie con valori complementari, usa i Soffi per cambiare il vassoio e cerca Doppi.',warning:'Esattamente due dadi; niente Mira o terzo dado.',cloak:false},
 inquisitor:{plan:'Alterna i movimenti iniziali firmati. Filo Rosso e Calibro possono aiutarti a evitare una ripetizione.',warning:'Ripetere il movimento precedente azzera i punti.',cloak:true},
 blackWax:{plan:'Installa nuovi Sigilli su caselle dispari oppure sposta un Sigillo con Ceralacca.',warning:'I Sigilli pari non funzionano senza Mantello.',cloak:true},
 emptyFair:{plan:'Conserva i Talismani per il Giro seguente; usa i Soffi supplementari.',warning:'Tutti i Talismani sono inutilizzabili per questo Giro.',cloak:false},
 notary:{plan:'Mantieni i Doppi se le tue Piume li premiano; valuta anche Mira.',warning:'Il +3 F base del Doppio è annullato, non le Piume.',cloak:true},
 chimes:{plan:'Nei lanci penalizzati punta ai bonus di percorso e delle Piume invece del valore finale.',warning:'Ogni terzo lancio azzera il valore intrinseco finale.',cloak:true},
 highWater:{plan:'Prediligi progressione in avanti; valuta i bonus dei rimbalzi rispetto alla perdita di punti.',warning:'Ogni passo fisico indietro costa un punto base.',cloak:true},
 reaper:{plan:'Costruisci vantaggio subito, evitando ritorni, Scheletro e teletrasporti dietro la frontiera.',warning:'Se raggiungi o sei dietro la frontiera, perdi. Il Mantello non protegge.',cloak:false},
 brokenSpiral:{plan:'Diversifica i bonus e conserva il Mantello per i lanci 3, 6, 9…',warning:'Soglia +25%; una Piuma casuale disattivata ogni terzo lancio.',cloak:true},
 judge:{plan:'Alterna lanci di precisione e progressione; limita il movimento iniziale a 9 quando conviene.',warning:'Lanci pari senza bonus base Mira/Doppio; oltre 9, fattore ×0,75.',cloak:true},
 lastPrint:{plan:'Cerca LAND con Segni differenti e bonus indipendenti dai Segni ripetuti.',warning:'Ogni ripetizione di un Segno nello stesso lancio costa 15 punti base, fino a 90.',cloak:true}
};
export function bossGuide(run:Run,upcoming=false){
 const rule=upcoming?upcomingRule(run):run.rule;if(rule==='none')return null;
 const t=tactics[rule],info=ruleInfo(rule)!;
 // Upcoming preview must not use the current Giro's roll counter or cloak.
 const resolving=!upcoming&&(run.phase==='adjust'||run.phase==='choice');
 const roll=upcoming?1:(run.rollNumber??0)+(resolving?0:1);
 const cloakActive=!upcoming&&!!(resolving?run.pending?.input.talismanBonus?.cloak:run.prepBonus?.cloak)&&cloakEligible(rule);
 const pattern=finalPattern(rule,roll,run.bossVersion),front=pattern.frontier,after=threat(rule,Math.max(3,roll+1),run.bossVersion);
 const interval=rule==='chimes'||rule==='brokenSpiral'?3:rule==='judge'?2:null;
 const due=(n:number)=>rule==='judge'?finalPattern(rule,n,run.bossVersion).judgeNoBase:rule==='brokenSpiral'?finalPattern(rule,n,run.bossVersion).suppress:rule==='chimes'&&n%3===0;
 const nextPulse=Array.from({length:8},(_,i)=>roll+i).find(due);
 const pulse=interval&&nextPulse!==undefined?{interval,active:due(roll)&&!cloakActive,next:nextPulse}:null;
 const act=pattern.act;
 const judgeAct=rule==='judge'&&act!==null?{number:act,limit:pattern.judgeLimit,next:act===1?6:null}:null;
 const installed=Object.keys(run.seals).map(Number).filter(p=>standardCell(run,p));
 const disabled=rule==='blackWax'&&!cloakActive?installed.filter(p=>p%2===0):[];
 const alerts:string[]=[];
 if(rule==='heavy'&&run.feathers.includes('F020'))alerts.push('Orologiaio: il vassoio extra resta utile, ma puoi lanciare soltanto due dadi.');
 if(rule==='heavy'&&run.feathers.some(id=>['F006','F012','F014','F015','F017','F018','F019'].includes(id)))alerts.push('La tua build include Piume Mira che non si attivano con due dadi.');
 if(rule==='blackWax')alerts.push(disabled.length?disabled.length+' Sigilli pari inattivi: '+disabled.join(', ')+'.':'Nessun Sigillo pari inattivo nella configurazione mostrata.');
 if(rule==='emptyFair')alerts.push('Talismani conservati ma bloccati: '+(run.talismans??[]).length+'.');
 if(rule==='brokenSpiral')alerts.push('Piume equipaggiate: '+run.feathers.length+'. Il Mantello evita la soppressione del lancio, non riduce la soglia.');
 if(rule==='inquisitor'&&!upcoming&&run.previousMovement!==null)alerts.push('Movimento da non ripetere: '+run.previousMovement+'.');
 if(rule==='reaper')alerts.push(front===null?'Prima frontiera al lancio 3: casella 1.':'Prossima frontiera: '+front+'. Margine attuale: '+(run.position-front)+' caselle.');
 return {rule,tier:info.tier,plan:judgeAct?'Alterna precisione e progressione. Il limite cambia al sesto lancio: usa i risultati più alti prima del cambio, se conviene.':t.plan,warning:judgeAct?'Atto I: al terzo lancio niente bonus base Mira/Doppio; oltre 11 il fattore è ×0,75. Atto II dal sesto: lanci pari senza bonus base, oltre 8 fattore ×0,75.':t.warning,judgeAct,cloak:cloakEligible(rule),cloakActive,cloakOwned:(run.talismans??[]).includes('T11'),roll,pulse,front,after,alerts};
}

/** A compact turn-specific cue, not another permanent HUD row. */
export function bossCue(run:Run){
 if(run.phase!=='prep')return null;
 const g=bossGuide(run);if(!g||g.tier==='Lieve')return null;
 if(g.cloakActive)return {text:'Protetto',tone:'safe'} as const;
 if(g.rule==='reaper'){const margin=g.front===null?null:run.position-g.front;return {text:g.front===null?'Insegue dal 3°':margin!==null&&margin<=0?'Pericolo immediato':'Margine '+margin,tone:margin!==null&&margin<=5?'danger':'watch'} as const;}
 if(g.judgeAct)return {text:'Atto '+(g.judgeAct.number===1?'I':'II')+' · '+(g.pulse?.active?'Malus':'≤'+g.judgeAct.limit),tone:g.pulse?.active?'danger':'watch'} as const;
 if(g.pulse)return {text:g.pulse.active?'Malus ora':'Malus al '+g.pulse.next+'°',tone:g.pulse.active?'danger':'watch'} as const;
 if(g.rule==='inquisitor'&&run.previousMovement!==null)return {text:'Evita '+run.previousMovement,tone:'watch'} as const;
 return null;
}
export function canUseBossCloak(run:Run){return run.phase==='prep'&&cloakEligible(run.rule)&&(run.talismans??[]).includes('T11')&&!run.prepBonus?.cloak&&!run.prepBonus?.used?.includes('T11');}

/** Six public future checkpoints. No roll, hidden RNG or predictions of player actions. */
export function finalTimeline(run:Run,upcoming=false){
 const rule=upcoming?upcomingRule(run):run.rule;
 if(ruleInfo(rule)?.tier!=='Finale')return [];
 const start=upcoming?1:(run.rollNumber??0)+(run.phase==='adjust'||run.phase==='choice'?0:1);
 return Array.from({length:6},(_,i)=>{const roll=start+i,p=finalPattern(rule,roll,run.bossVersion);
 const text=rule==='reaper'?(p.frontier===null?'Inattivo':'≤ '+p.frontier):rule==='brokenSpiral'?(p.suppress?'Piuma spenta':'—'):rule==='judge'?(p.judgeNoBase?'No bonus':'Bonus base'):'−'+p.repeatCost+' P';
 return {roll,text,act:p.act,limit:rule==='judge'?p.judgeLimit:null,danger:rule==='reaper'?p.frontier!==null:rule==='brokenSpiral'?p.suppress:rule==='judge'?p.judgeNoBase:true};});
}
