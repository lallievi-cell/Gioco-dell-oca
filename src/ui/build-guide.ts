import {feather} from '../engine/content.ts';
import type {FeatherId} from '../engine/content.ts';
import {merchandisePrice,pawnOf,buyFeather} from '../engine/run.ts';
import type {Run} from '../engine/run.ts';
import {featherSlots} from '../engine/pawns.ts';
import {linkedFeathers} from '../engine/feather-links.ts';
import {featherFit} from './feather-fit.ts';
const families=[
 ['Oche','Cerca atterraggi sulle Oche e catene di salti; non tutte le Piume premiano lo stesso evento.'],
 ['Precisione','Alterna dadi singoli e movimenti brevi per sfruttare Mira e scegliere le caselle.'],
 ['Doppi','Incidi facce uguali su dadi diversi e seleziona coppie con valori in comune.'],
 ['Sigilli','Installa Sigilli lungo il percorso. Alcuni premiano la visita, altri anche il semplice possesso.'],
 ['Trappole','Scegli quando attraversare pericoli e accettare contratti. Non sacrificare un Giro per attivare un bonus.'],
 ['Rimbalzi','Le facce negative e i rimbalzi possono creare punti, ma costano avanzamento.'],
 ['Materiali','Usa la Forgia per creare i materiali o le facce richiesti dal tuo effetto.'],
 ['Economia','Combina entrate, saldo e acquisti: conservare Ducati non deve impedire di potenziare la build.']
] as const;
export function featherFamily(id:FeatherId){const i=Math.floor((Number(id.slice(1))-1)/10);return {name:families[i][0],tip:families[i][1]};}
export function buildGuide(run:Run,id:FeatherId){
 const family=featherFamily(id);
 const owned=run.feathers.includes(id),price=merchandisePrice(run,feather(id).price),freeSlots=featherSlots(pawnOf(run))-run.feathers.length;
 const inShop=run.phase==='roundWon'&&!owned&&!!run.shop?.feathers.includes(id);
 const blocked=freeSlots<=0?'Nessuno slot libero: valuta uno scambio.':run.coins<price?'Ducati insufficienti.':null;
 const purchase=inShop?{price,after:run.coins>=price?run.coins-price:null,blocked}:null;
 const related=linkedFeathers(id,run.feathers);
 const specific=id==='F034'||id==='F038'?'Sigilli installati: '+Object.keys(run.seals).length+'. L’effetto conta solo quelli attivi.':
 id==='F073'||id==='F076'?'Soglia di saldo al lancio: '+(id==='F073'?10:25)+' Ducati. Il saldo può cambiare prima del prossimo lancio.':
 ['F061','F064','F068','F070'].includes(id)?'Dadi Vetro permanenti disponibili: '+Object.values(run.bag.dice).filter(d=>d.material==='glass'&&!d.loan&&!run.bag.destroyed.includes(d.id)).length+'. Il Vetro può rompersi.':
 id==='F065'||id==='F063'||id==='F077'?'Dadi del materiale richiesto disponibili: '+Object.values(run.bag.dice).filter(d=>d.material===(id==='F065'?'jade':id==='F063'?'lead':'brass')&&!d.loan&&!run.bag.destroyed.includes(d.id)).length+'.':
 null;
 const projected=inShop&&!blocked?buyFeather(run,id):run;
 return {family,related,purchase,specific,freeSlots,fit:featherFit(projected,id)};
}
