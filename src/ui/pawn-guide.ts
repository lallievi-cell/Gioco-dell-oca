import {baseTurns,featherSlots,talismanSlots} from '../engine/pawns.ts';
import type {PawnId,PawnVersion} from '../engine/pawns.ts';
import {turnsAt,slotsAt} from '../engine/ascension.ts';
import {feather} from '../engine/content.ts';
import type {FeatherId} from '../engine/content.ts';
const strategies:Record<PawnId,{role:string;play:string;risk:string;feathers:readonly FeatherId[]}>={
 P01:{role:'Esploratore',play:'Sfrutta il lancio extra per scegliere quando usare un dado o due, anziché inseguire sempre il massimo movimento.',risk:'Non ha bonus specializzati: adatta la build alle offerte.',feathers:['F001','F012','F021']},
 P02:{role:'Manipolatore',play:'Conserva il capovolgimento per un Doppio, un contratto o un arrivo decisivo. Incidi facce complementari.',risk:'Puoi capovolgere una sola volta per Giro; valuta l’anteprima prima di spendere la possibilità.',feathers:['F021','F025','F028','F029']},
 P03:{role:'Sfidante',play:'Valuta i contratti senza il rischio di azzerare il punteggio. Usa il sesto slot per amplificare combinazioni di effetti.',risk:'Hai meno lanci dell’Oca Classica: non perdere tempo per un contratto poco utile.',feathers:['F042','F045','F049','F044']},
 P04:{role:'Architetto',play:'Installa Sigilli e cerca Piume che premiano il loro numero o le visite. Controlla la regola del prossimo Giro.',risk:'I Sigilli iniziali sono casuali; la Ceralacca nera può disattivare quelli pari.',feathers:['F034','F038','F035','F039']},
 P05:{role:'Rinascita',play:'Le resurrezioni già avvenute potenziano i lanci futuri. Considera lo Scheletro e le Piume da crescita permanente.',risk:'Rinascere significa tornare indietro: il bonus non garantisce di raggiungere il Giardino.',feathers:['F047','F048','F050','F057']},
 P06:{role:'Trasmutatore',play:'Combina materiali differenti, Vetro e Talismani; usa il Sale per proteggere i dadi preziosi.',risk:'Il Vetro si può rompere. Tieni spazio per i Talismani gratuiti dopo i Giri 4, 6 e 7.',feathers:['F061','F064','F067','F068','F070']}
};
export function pawnGuide(id:PawnId,level=0,version?:PawnVersion){const s=strategies[id];return {...s,turns:turnsAt(id,level,version),featherSlots:featherSlots(id),talismanSlots:slotsAt(id,level),baseTurns:baseTurns(id,version),baseTalismanSlots:talismanSlots(id),examples:s.feathers.map(id=>({id,name:feather(id).name}))};}
