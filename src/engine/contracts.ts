import type {Run} from './run.ts';
import {rollFaceAt,requiredDice,selectionLimit} from './run.ts';
import {contractSuccess,turnMovement} from './turn.ts';
import type {RollFace} from './turn.ts';
export type ContractOdds=Readonly<{ids:readonly string[];success:number;total:number;wildDependent:number}>;
function* selections(run:Run,pool:readonly string[],lockRequired:boolean):Generator<string[]>{
 const max=selectionLimit(run),required=requiredDice(run);
 function* walk(start:number,ids:string[]):Generator<string[]>{
  if(ids.length&&(!required||required===ids.length)&&(!lockRequired||!run.prepBonus?.lock||ids.includes(run.prepBonus.lock.id)))yield ids;
  if(ids.length===max)return;
  for(let i=start;i<pool.length;i++)yield* walk(i+1,[...ids,pool[i]]);
 }
 yield* walk(0,[]);
}
function succeeds(run:Run,roll:readonly RollFace[]):boolean{
 if(!run.contract)return false;
 if(run.prepBonus?.key||roll.some(d=>d.material==='ivory'))return true;
 const i=roll.findIndex(d=>d.face==='wild');
 if(i>=0){
  // Wild is a player decision, never an additional random outcome.
  for(let v=1;v<=6;v++)if(succeeds(run,roll.map((d,j)=>j===i?{...d,face:v,resolved:v}:d)))return true;
  return false;
 }
 return contractSuccess(run.contract,roll,turnMovement({roll,rule:run.rule,talismanBonus:run.prepBonus}));
}
function* tuples(run:Run,ids:readonly string[],honorLock:boolean):Generator<RollFace[]>{
 function* walk(i:number,roll:RollFace[]):Generator<RollFace[]>{
  if(i===ids.length){yield roll;return;}
  const id=ids[i],lock=run.prepBonus?.lock;
  for(const ix of honorLock&&lock?.id===id?[lock.index]:[0,1,2,3,4,5])yield* walk(i+1,[...roll,rollFaceAt(run,id,ix)]);
 }
 yield* walk(0,[]);
}
/** Probability of fulfilling the contract with optimal legal Wild values,
 * without another intervention or redraw. Count physical indices, not values. */
export function contractOdds(run:Run):readonly ContractOdds[]{
 if(run.phase!=='prep'||!run.contract||run.turns<=0)return [];
 return [...selections(run,run.bag.tray,true)].map(ids=>{
  let success=0,total=0,wildDependent=0;
  for(const roll of tuples(run,ids,true)){total++;if(succeeds(run,roll)){success++;if(roll.some(d=>d.face==='wild'))wildDependent++;}}
  return {ids,success,total,wildDependent};
 }).sort((a,b)=>b.success*a.total-a.success*b.total||a.ids.length-b.ids.length);
}
/** Conservative proof of impossibility. When Soffio is available, consider
 * every living die (even combinations not guaranteed to be drawn). Ignore
 * voluntary lock restrictions and consider all faces, to prevent exploiting
 * the Compass to create artificial impossibility. Do not waive when an
 * available relevant Talisman could restore feasibility. No hidden RNG. */
export function contractRelief(run:Run):Readonly<{allowed:boolean;reason:string}>{
 const no=(reason:string)=>({allowed:false,reason});
 if(run.phase!=='prep'||!run.contract||run.turns<=0)return no('Nessun contratto da valutare');
 if(run.prepBonus?.key)return no('La Chiave è già attiva');
 const available=run.rule!=='emptyFair'?(run.talismans??[]):[];
 const has=(id:typeof available[number])=>available.includes(id)&&!run.prepBonus?.used?.includes(id);
 if(has('T09'))return no('Hai una Chiave di Rame disponibile');
 // Calibration can help double/seven/even, and shift/cloak can help even.
 // These are conservative exclusions: availability is not a guarantee of success.
 const pairPossible=selectionLimit(run)>=2;
 if(has('T13')&&(run.contract==='even'||pairPossible&&['double','seven'].includes(run.contract)))return no('Una Calibrazione potrebbe aiutarti');
 if(run.contract==='even'&&(has('T07')||has('T11')&&run.rule==='wind'))return no('Un Talismano potrebbe cambiare il movimento');
 const canBlow=run.blows>0&&!run.prepBonus?.flint;
 const pool=canBlow?[...run.bag.tray,...run.bag.bag,...run.bag.discard]:run.bag.tray;
 for(const ids of selections(run,pool,false))for(const roll of tuples(run,ids,false))if(succeeds(run,roll))return no(canBlow?'Una combinazione è possibile con i dadi del sacchetto':'Una combinazione è possibile con i dadi disponibili');
 return {allowed:true,reason:'Nessuna combinazione utile con i dadi accessibili e le risorse considerate'};
}
/** Explicit player action: no contract reward, no success metric, no RNG,
 * no extra roll, no mutation. Existing saves require no migration. */
export function waiveImpossibleContract(run:Run):Run{
 const check=contractRelief(run);if(!check.allowed)throw Error(check.reason);
 return {...run,contract:null};
}
