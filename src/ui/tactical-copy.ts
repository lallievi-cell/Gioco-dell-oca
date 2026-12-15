import {forecastSelection} from '../engine/tactical-forecast.ts';
import type {EventBounds,TacticalForecast} from '../engine/tactical-forecast.ts';
import type {Run} from '../engine/run.ts';
import {rollBlock} from './player-copy.ts';
// Run snapshots are immutable. Reuse forecasts on modal open, camera redraw,
// and repeat selection; never cache across a state-changing command.
const cache=new WeakMap<Run,Map<string,TacticalForecast>>();
export function cachedForecast(run:Run,ids:readonly string[]):TacticalForecast|null{
 if(rollBlock(run,ids)||run.turns<=0||new Set(ids).size!==ids.length||ids.some(id=>!run.bag.tray.includes(id)))return null;
 let choices=cache.get(run);if(!choices){choices=new Map();cache.set(run,choices);}
 const key=JSON.stringify(ids);let f=choices.get(key);
 if(!f){f=forecastSelection(run,ids);if(choices.size>=24)choices.clear();choices.set(key,f);}
 return f;
}
const fmt=(n:number)=>n.toLocaleString('it-IT',{maximumFractionDigits:1});
export function probability(count:number,total:number){return total?fmt(100*count/total)+'%':'—';}
export function eventRange(b:EventBounds){
 if(!b.total)return '—';
 if(b.confirmed===b.possible)return probability(b.confirmed,b.total);
 // Outward rounding keeps conservative bounds valid at display precision.
 return fmt(Math.floor(1000*b.confirmed/b.total)/10)+'–'+fmt(Math.ceil(1000*b.possible/b.total)/10)+'%';
}
export function compassSummary(run:Run,f:TacticalForecast){
 if(f.loss.confirmed)return 'Sconfitta '+eventRange(f.loss);
 if(run.contract)return 'Contratto '+eventRange(f.contract);
 if(f.gate.confirmed)return 'Giardino '+eventRange(f.gate);
 if(f.goose.confirmed)return 'Oche '+eventRange(f.goose);
 if(f.trap.confirmed)return 'Incontri '+eventRange(f.trap);
 if(f.wild||f.choice)return 'Esiti da scegliere '+probability(f.wild+f.choice,f.total);
 return 'Arrivi '+f.checkpoints.length+' possibili';
}
export function compassTargets(f:TacticalForecast){return [...new Set(f.checkpoints.map(x=>x.position).filter(p=>p>=1&&p<=63))].sort((a,b)=>a-b);}
