import {seedRng,shuffle} from './rng.ts';
export const RULES=[
  {
    "id": "R01",
    "key": "wind",
    "name": "Vento Contrario",
    "tier": "Lieve",
    "description": "Se somma movimento risolto >=10, -1 movimento iniziale."
  },
  {
    "id": "R02",
    "key": "grainTax",
    "name": "Tassa sul Ponte",
    "tier": "Lieve",
    "description": "Ogni PASS/LAND Grano paga 1 Ducato; se insufficiente -20 P per visita."
  },
  {
    "id": "R03",
    "key": "fog",
    "name": "Nebbia",
    "tier": "Lieve",
    "description": "Soffi iniziali -1."
  },
  {
    "id": "R04",
    "key": "wetPaper",
    "name": "Carta Umida",
    "tier": "Lieve",
    "description": "V finale delle standard -5, minimo 0."
  },
  {
    "id": "R05",
    "key": "winterToll",
    "name": "Pedaggio d'Inverno",
    "tier": "Lieve",
    "description": "Primo bonus Ducati di ogni turno ridotto di 1, minimo 0."
  },
  {
    "id": "R06",
    "key": "narrow",
    "name": "Sentiero Stretto",
    "tier": "Lieve",
    "description": "Mira +1 F invece di +2."
  },
  {
    "id": "R07",
    "key": "bells",
    "name": "Campane Lontane",
    "tier": "Lieve",
    "description": "Primo salto Oca: ×1.25 invece di ×1.5."
  },
  {
    "id": "R08",
    "key": "brassTax",
    "name": "Dazio del Fabbro",
    "tier": "Lieve",
    "description": "Materiale Ottone paga max 1 Ducato per dado al roll."
  },
  {
    "id": "R09",
    "key": "silence",
    "name": "Silenzio delle Oche",
    "tier": "Boss",
    "description": "Disattiva Oche di indice dispari nell'elenco ordinato 1-based (5,14,23,32,41,50,59). LAND normale."
  },
  {
    "id": "R10",
    "key": "heavy",
    "name": "Mano Pesante",
    "tier": "Boss",
    "description": "Esattamente 2 dadi; prestito se necessario."
  },
  {
    "id": "R11",
    "key": "inquisitor",
    "name": "Inquisitore",
    "tier": "Boss",
    "description": "Se movimento iniziale firmato uguale al precedente, score 0 (primo libero)."
  },
  {
    "id": "R12",
    "key": "blackWax",
    "name": "Ceralacca Nera",
    "tier": "Boss",
    "description": "Disattiva sigilli su indici pari per Giro."
  },
  {
    "id": "R13",
    "key": "emptyFair",
    "name": "Fiera Vuota",
    "tier": "Boss",
    "description": "Talismani non utilizzabili per Giro, si conservano; Soffi +1."
  },
  {
    "id": "R14",
    "key": "notary",
    "name": "Notaio",
    "tier": "Boss",
    "description": "Doppio non dà bonus base +3 F (Piume Doppio ancora attive)."
  },
  {
    "id": "R15",
    "key": "chimes",
    "name": "Rintocchi",
    "tier": "Boss",
    "description": "Ogni terzo roll V finale=0 (bonus P preservati)."
  },
  {
    "id": "R16",
    "key": "highWater",
    "name": "Acqua Alta",
    "tier": "Boss",
    "description": "Ogni segmento negativo perde 1 P per passo, non riduce F."
  },
  {
    "id": "R17",
    "key": "reaper",
    "name": "Mietitore d'Inchiostro",
    "tier": "Finale",
    "description": "Dal roll 3, minaccia pos=1+5*(roll-3), avanza a inizio roll dopo decremento lanci; perdita se posizione della pedina <= minaccia (anche a seguito di Scheletro), verificata prima movimento e dopo ogni segmento/teleport, ingresso 63 prevale solo se non già sconfitti. Nessuna minaccia fino al 3; nessun attraversamento retro sotto frontiera."
  },
  {
    "id": "R18",
    "key": "brokenSpiral",
    "name": "Spirale d'Oro Spezzata",
    "tier": "Finale",
    "description": "Soglia ×1.25 arrotondata per eccesso; roll 3,6,9... disabilita per quel turno una Piuma scelta RNG effetti (tra equipaggiate), prima di ADJUST."
  },
  {
    "id": "R19",
    "key": "judge",
    "name": "Il Giudice della Misura",
    "tier": "Finale",
    "description": "Ogni secondo roll bonus Mira/Doppio base=0; se movimento iniziale >9 F finale ×0.75."
  },
  {
    "id": "R20",
    "key": "lastPrint",
    "name": "L'Ultima Stampa",
    "tier": "Finale",
    "description": "Primo LAND su ciascun Segno nel turno normale, ulteriori LAND dello stesso Segno -15 P per Segno ripetuto; cap -90 P/turno. Segni Velo valutati distintamente."
  }
] as const;
export type Rule='none'|typeof RULES[number]['key'];
export function ruleInfo(key:Rule){return RULES.find(r=>r.key===key);}
export function schedule(seed:string):readonly Rule[]{
 const group=(tier:string)=>shuffle(RULES.filter(r=>r.tier===tier).map(r=>r.key),seedRng(seed,'rules:'+tier)).items;
 const mild=group('Lieve'),boss=group('Boss'),final=group('Finale');
 return ['none',mild[0],mild[1],boss[0],mild[2],boss[1],boss[2],final[0]];
}
export type BossVersion='two-act-v1'|'judge-act-v1';
export const FINAL_RULES=['reaper','brokenSpiral','judge','lastPrint'] as const;
export type FinalRule=typeof FINAL_RULES[number];
export function threat(rule:Rule,roll:number,version?:BossVersion){
 if(rule!=='reaper'||roll<3)return null;
 return Math.min(62,version==='two-act-v1'?1+4*Math.min(3,roll-3)+6*Math.max(0,roll-6):1+5*(roll-3));
}
/** Experimental two-act curve. Existing runs use exactly the legacy rules.
 * The sixth roll starts Act II; no random phase change or hidden information. */
export function finalPattern(rule:Rule,roll:number,version?:BossVersion){
 const experimental=(version==='two-act-v1'&&FINAL_RULES.some(x=>x===rule))||(version==='judge-act-v1'&&rule==='judge'),late=roll>=6;
 return {act:experimental?(late?2:1):null,
  frontier:threat(rule,roll,version),
  suppress:rule==='brokenSpiral'&&(experimental?(late?roll%2===0:roll===4):roll%3===0),
  judgeNoBase:rule==='judge'&&(experimental&&!late?roll===3:roll%2===0),
  judgeLimit:experimental&&rule==='judge'?(late?8:11):9,
  repeatCost:experimental&&rule==='lastPrint'?(late?20:10):15};
}
export function roundBlows(rule:Rule){return rule==='fog'?1:rule==='emptyFair'?3:2;}

/** Mantello cancels only numeric rules and per-roll suppression, not structural constraints. */
export const cloakEligible=(rule:Rule)=>!['none','fog','heavy','emptyFair','reaper'].includes(rule);
