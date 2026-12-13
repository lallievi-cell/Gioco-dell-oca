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
  const doubleValue=values.find((v,i)=>values.indexOf(v)!==i);
  const double=doubleValue!==undefined;
  const materials=new Set(input.roll.filter(r=>!r.loan).map(r=>r.material));
  const contract=events.some(e=>e.type==='contract'&&e.detail==='success');
  let bonusP=0n,coins=0,valueMultiplier=rat(1n),recover=false,roundBonus=0;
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
      case 'F003':if(lands.some(e=>e.detail==='goose'))bonusP+=35n;break;
      case 'F007':if(gooseCount>=2)coins++;break;
      case 'F008':for(let i=1;i<events.filter(e=>e.type==='goose_hop').length;i++)times(2);break;
      case 'F010':coins+=3*gooseCount;roundBonus+=gooseCount;break;
      case 'F016':if(position>=55&&position<=62)bonusP+=80n;break;
      case 'F017':if(isMira&&input.roll[0].resolved===1)times(2);break;
      case 'F024':if(double)coins+=2;break;
      case 'F025':if(doubleValue!==undefined&&doubleValue%2===0)times(9,5);break;
      case 'F026':if(doubleValue!==undefined&&doubleValue%2!==0)times(9,5);break;
      case 'F027':if(doubleValue!==undefined&&doubleValue>=5)bonusP+=90n;break;
      case 'F030':if(double)times(values.length===3&&values.every(x=>x===values[0])?5:3);break;
      case 'F032':plus(4*countSign('stone'));break;
      case 'F033':if(distinct)bonusP+=40n;break;
      case 'F036':if(lands.some(e=>seals[e.position]))coins+=2;break;
      case 'F037':if(distinct>=2)plus(7);break;
      case 'F038':times(100+12*Object.keys(seals).length,100);break;
      case 'F039':{const signs=new Set(visits.flatMap(e=>signsAt(e.position,seals)));for(const _ of signs)times(3,2);}break;
      case 'F040':for(let i=0;i<distinct;i++)times(9,5);break;
      case 'F043':plus(3*lands.filter(e=>e.detail==='maze').length);break;
      case 'F046':bonusP+=80n*BigInt(lands.filter(e=>e.detail==='inn'||e.detail==='bridge').length);break;
      case 'F047':coins+=4*events.filter(e=>e.type==='teleport'&&e.detail==='skeleton').length;break;
      case 'F050':times(2**input.resets);break;
      case 'F052':plus(3*events.filter(e=>e.type==='bounce').length);break;
      case 'F053':if(movement<0)plus(5);break;
      case 'F057':if(position<input.position)times(9,5);break;
      case 'F060':for(let i=1;i<events.filter(e=>e.type==='bounce').length;i++)times(3);break;
      case 'F062':plus(2*input.roll.filter(r=>!r.loan&&r.material!=='wood').length);break;
      case 'F063':bonusP+=25n*BigInt(input.roll.filter(r=>r.material==='lead').length);break;
      case 'F065':if(input.roll.some(r=>r.material==='jade'))plus(8);break;
      case 'F066':bonusP+=45n*BigInt(input.roll.filter(r=>typeof r.face!=='number'||r.face<1||r.face>6).length);break;
      case 'F067':if(materials.size>=2)times(17,10);break;
      case 'F069':for(const _ of materials)times(8,5);break;
      case 'F070':for(const r of input.roll)if(r.material==='glass')times(2);break;
      case 'F072':bonusP+=40n*BigInt(countSign('grain'));break;
      case 'F073':if(input.coins>=10)plus(4);break;
      case 'F075':bonusP+=BigInt(Math.min(input.coins,40))*5n;break;
      case 'F077':plus(5*input.roll.filter(r=>r.material==='brass').length);break;
      case 'F078':times(100+5*Math.min(input.coins,60),100);break;
      default:throw Error('unimplemented feather '+id);
    }
  }
  return {bonusP,coins,valueMultiplier,effects,recover,roundBonus};
}
