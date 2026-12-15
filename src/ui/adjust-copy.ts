import type {AdjustmentForecast} from '../engine/adjust-forecast.ts';
const names={gate:'Giardino',inn:'Locanda',prison:'Prigione',fork:'Bivio'};
export function adjustmentText(f:AdjustmentForecast){
 switch(f.kind){
  case 'invalid':return f.reason;
  case 'wild':return f.remaining===1?'Resta un Jolly da scegliere':'Restano '+f.remaining+' Jolly da scegliere';
  case 'choice':return 'Cas. '+f.position+' · '+names[f.choice]+' (scelta)';
  case 'done':return (f.lost?'Sconfitta · ':f.entered?'Giro concluso · ':'Cas. '+f.position+' · ')+'+'+f.points.toLocaleString('it-IT')+' pt';
 }
}
export function adjustmentDelta(before:AdjustmentForecast,after:AdjustmentForecast){
 if(before.kind!=='done'||after.kind!=='done')return 'Il confronto completo dipende dalle scelte ancora aperte.';
 const signed=(n:bigint)=> (n>0n?'+':'')+n.toLocaleString('it-IT');
 const parts=['Punti '+signed(after.points-before.points),'Lanci '+signed(BigInt(after.turns-before.turns)),'Ducati '+signed(BigInt(after.coins-before.coins))];
 if(before.lost!==after.lost)parts.push(after.lost?'Sconfitta prevista':'Sconfitta evitata');
 if(before.entered!==after.entered)parts.push(after.entered?'Ingresso nel Giardino':'Giro non concluso');
 if(before.contractSucceeded!==after.contractSucceeded)parts.push(after.contractSucceeded?'Contratto riuscito':'Contratto non riuscito');
 if(before.gooseCount!==after.gooseCount)parts.push('Oche '+signed(BigInt(after.gooseCount-before.gooseCount)));
 return parts.join(' · ');
}
