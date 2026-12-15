import {baseTurns,talismanSlots,sealPrice} from './pawns.ts';
import type {PawnId,PawnVersion} from './pawns.ts';
import {roundBlows} from './rules.ts';
import type {Rule} from './rules.ts';
export const ASCENSIONS=[
 ['Carta Bianca','Nessun malus'],
 ['Piuma di Rame','Soglie +15%'],
 ['Piuma di Bronzo','Merci, Forgia e rinnovo +1 Ducato'],
 ['Piuma di Ferro','Un lancio iniziale in meno'],
 ['Piuma di Piombo','Seconda Prigione permanente'],
 ["Piuma d'Argento",'Interesse massimo 4 Ducati'],
 ["Piuma d'Onice",'Un Soffio iniziale in meno'],
 ['Piuma di Vetro','Uno slot Talismano in meno'],
 ['Piuma Cremisi','Premio base del Giro −1 Ducato'],
 ["Piuma d'Oro",'Overkill a 2×, 3× e 4× soglia'],
 ["Piuma d'Ossidiana",'Soglie ulteriormente +20%']
] as const;
export function validateAscension(level:number){if(!Number.isInteger(level)||level<0||level>10)throw Error('Piumaggio non valido');return level;}
export const priceAt=(base:number,level:number)=>base+(level>=2?1:0);
export const sealPriceAt=(pawn:PawnId,base:number,level:number)=>sealPrice(pawn,priceAt(base,level));
export const turnsAt=(pawn:PawnId,level:number,version?:PawnVersion)=>Math.max(6,baseTurns(pawn,version)-(level>=3?1:0));
export const blowsAt=(rule:Rule,level:number)=>Math.max(0,roundBlows(rule)-(level>=6?1:0));
export const slotsAt=(pawn:PawnId,level:number)=>Math.max(1,talismanSlots(pawn)-(level>=7?1:0));
