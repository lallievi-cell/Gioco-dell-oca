import {rat,mul} from './rational.ts';
import {tileAt} from './board.ts';
import type {Sign} from './board.ts';
import type {FactorEffect} from './score.ts';
import type {TurnInput,TurnEvent} from './turn.ts';
import type {Seals} from './content.ts';
export function signsAt(position:number,seals:Seals):readonly Sign[]{
  if(position<1||position>63)return [];
  if(seals[position]==='S07')return ['grain','water','fire','stone'];
  const s=tileAt(position).sign;return s?[s]:[];
}
export function featherEffects(input:TurnInput,events:readonly TurnEvent[],position:number,movement:number,gooseCount:number){
  const seals=input.seals??{},slots=input.feathers??[];
  const lands=events.filter(e=>e.type==='land');
  const visits=events.filter(e=>(e.type==='land'||e.type==='pass')&&seals[e.position]);
  const distinct=new Set(visits.map(e=>e.position)).size;
  const countSign=(s:Sign)=>lands.filter(e=>signsAt(e.position,seals).includes(s)).length;
  const isMira=input.roll.length===1;
  const values=input.roll.map(r=>r.resolved).filter(v=>typeof v==='number');
  const double=values.some((v,i)=>values.indexOf(v)!==i);
  const contract=events.some(e=>e.type==='contract'&&e.detail==='success');
  let bonusP=0n,coins=0,valueMultiplier=rat(1n),recover=false;
  const effects:FactorEffect[]=[];
  for(const id of slots){
    const plus=(n:number)=>{if(n)effects.push({op:'add',amount:rat(BigInt(n)),source:id});};
    const times=(n:number,d:number=1)=>effects.push({op:'multiply',amount:rat(BigInt(n),BigInt(d)),source:id});
    switch(id){
      case 'F001':bonusP+=20n*BigInt(gooseCount);break;
      case 'F002':if(gooseCount)plus(4);break;
      case 'F004':plus(3*Math.max(0,gooseCount-1));break;
      case 'F005':if(movement===9&&gooseCount)times(8,5);break;
      case 'F006':if(isMira&&gooseCount)times(17,10);break;
      case 'F011':bonusP+=35n*BigInt(countSign('water'));break;
      case 'F012':if(isMira)bonusP+=30n;break;
      case 'F013':if(movement>=1&&movement<=3)plus(5);break;
      case 'F014':if(isMira)valueMultiplier=mul(valueMultiplier,rat(2n));break;
      case 'F015':if(isMira&&position>0&&tileAt(position).kind==='standard')times(8,5);break;
      case 'F021':if(double){plus(8);recover=true;}break;
      case 'F022':if(double)bonusP+=45n;break;
      case 'F023':plus(5*countSign('fire'));break;
      case 'F028':if(double)times(23,10);break;
      case 'F031':bonusP+=25n*BigInt(lands.filter(e=>seals[e.position]).length);break;
      case 'F034':{const k=Object.keys(seals).length;bonusP+=15n*BigInt(k);plus(k);break;}
      case 'F035':for(let i=0;i<distinct;i++)times(5,4);break;
      case 'F041':bonusP+=40n*BigInt(lands.filter(e=>['well','maze','prison','skeleton'].includes(e.detail??'')).length);break;
      case 'F042':if(contract)plus(6);break;
      case 'F045':if(contract)times(7,4);break;
      case 'F054':for(const e of events)if(e.type==='bounce')times(7,4);break;
      case 'F061':bonusP+=40n*BigInt(input.roll.filter(x=>x.material==='glass').length);break;
      case 'F064':if(input.roll.some(x=>x.material==='glass'))times(3,2);break;
      case 'F071':coins+=2*events.filter(e=>e.type==='pass'&&e.position>0&&e.position%10===0).length;break;
      case 'F074':plus(Math.floor(input.coins/3));break;
      case 'F076':if(input.coins>=25)times(17,10);break;
      case 'F080':times(5+Math.min(Math.floor(input.coins/5),20),5);break;
      default:throw Error('unimplemented feather '+id);
    }
  }
  return {bonusP,coins,valueMultiplier,effects,recover};
}
