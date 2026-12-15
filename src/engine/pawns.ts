export const PAWNS=[
 {id:'P01',name:'Oca Classica',description:'13 lanci a ogni Giro.',metric:null,goal:0},
 {id:'P02',name:'Baro',description:'Un capovolgimento gratuito per Giro e un dado modificato.',metric:'doubles',goal:5},
 {id:'P03',name:'Galeotto',description:'12 lanci nelle nuove partite classiche (10 con regole originali), 6 Piume e nessun azzeramento per contratti falliti.',metric:'contracts',goal:3},
 {id:'P04',name:'Mastro Artigiano',description:'Tre Sigilli distinti iniziali e sconto del 25% sui Sigilli.',metric:'seals',goal:5},
 {id:'P05',name:'Becchino',description:'Scheletro anche alla casella 35; ogni resurrezione moltiplica il Fattore della run per 1,15.',metric:'resets',goal:3},
 {id:'P06',name:'Alchimista',description:'Due dadi di Vetro iniziali, 3 Talismani e un Talismano gratuito dopo i Giri 4, 6 e 7 se c’è spazio.',metric:'glass',goal:3}
] as const;
export type PawnId=typeof PAWNS[number]['id'];
export type Metrics=Readonly<{doubles:number;contracts:number;seals:number;resets:number;glass:number}>;
export const emptyMetrics=():Metrics=>({doubles:0,contracts:0,seals:0,resets:0,glass:0});
export function pawn(id:PawnId){const p=PAWNS.find(p=>p.id===id);if(!p)throw Error('Pedina non valida');return p;}
export type PawnVersion='galeotto-v1';
export const baseTurns=(id:PawnId,version?:PawnVersion)=>id==='P01'?13:id==='P03'&&version!=='galeotto-v1'?10:12;
export const featherSlots=(id:PawnId)=>id==='P03'?6:5;
export const talismanSlots=(id:PawnId)=>id==='P06'?3:2;
export const sealPrice=(id:PawnId,price:number)=>id==='P04'?Math.max(1,Math.floor(price*3/4)):price;
