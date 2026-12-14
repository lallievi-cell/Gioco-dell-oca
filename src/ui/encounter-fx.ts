
import type {Cue} from './cinematic.ts';
export type Motif='feather'|'ripple'|'ember'|'link'|'spirit'|'petal'|'star';
export type EncounterArt=Readonly<{motif:Motif;colors:readonly [number,number];count:number;duration:number;pattern:'arc'|'vortex'|'rise'|'maze'|'cage'|'burst'|'bridge'}>;
export const ENCOUNTER_ART:Readonly<Record<Cue,EncounterArt>>={
 step:{motif:'star',colors:[0xffdb94,0xffefd0],count:0,duration:300,pattern:'burst'},
 goose:{motif:'feather',colors:[0xffd982,0xfff0cf],count:18,duration:650,pattern:'arc'},
 bridge:{motif:'ripple',colors:[0xe6ca8b,0xfff1b1],count:16,duration:660,pattern:'bridge'},
 inn:{motif:'ember',colors:[0xe4aa67,0xffe6aa],count:16,duration:680,pattern:'rise'},
 well:{motif:'ripple',colors:[0x60b6cf,0xd5fcff],count:22,duration:780,pattern:'vortex'},
 maze:{motif:'star',colors:[0x80d1a2,0xe6f3a5],count:20,duration:700,pattern:'maze'},
 prison:{motif:'link',colors:[0xc5c6b5,0xffa06b],count:18,duration:720,pattern:'cage'},
 skeleton:{motif:'spirit',colors:[0xb6b8eb,0xe9e5ff],count:18,duration:700,pattern:'rise'},
 resurrection:{motif:'spirit',colors:[0xb0a3ff,0xece0ff],count:24,duration:800,pattern:'vortex'},
 garden:{motif:'petal',colors:[0xf2b8a9,0xffe8a4],count:24,duration:900,pattern:'burst'},
 portal:{motif:'ripple',colors:[0x88c6e8,0xe0f3ff],count:20,duration:680,pattern:'vortex'},
 bounce:{motif:'star',colors:[0xffa873,0xffe2a8],count:16,duration:550,pattern:'burst'},
 seal:{motif:'star',colors:[0x92d8b8,0xe8ffb8],count:18,duration:660,pattern:'rise'},
 danger:{motif:'ember',colors:[0xe98b78,0xffc299],count:18,duration:620,pattern:'cage'}
};
export function encounterParticle(art:EncounterArt,index:number,progress:number){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0)),i=Math.max(0,index),a=i*2.39996323,r=.13+(.27+(i%4)*.085)*p,e=Math.sin(Math.PI*p);
 let x=Math.cos(a)*r,z=Math.sin(a)*r,y=.11+(.30+(i%3)*.10)*e,angle=a+p*2;
 switch(art.pattern){
 case 'arc':x=(i%2?1:-1)*(.08+.45*p)*Math.abs(Math.cos(a));z=.12+.48*p*(i%3-1);y=.14+.55*e+(i%4)*.05;angle=a+p*3;break;
 case 'bridge':x=(i%4-1.5)*.11;z=(Math.floor(i/4)-1.5)*.19*(.6+p);y=.06+.06*Math.sin(p*8+i);angle=0;break;
 case 'vortex':{const v=a+p*5.2,rr=.13+.33*(1-p)+.035*(i%3);x=Math.cos(v)*rr;z=Math.sin(v)*rr;y=.05+p*.59+(i%4)*.045;angle=v;break;}
 case 'rise':x=Math.cos(a)*(.12+p*.18);z=Math.sin(a)*(.12+p*.18);y=.10+p*.72+(i%4)*.05;break;
 case 'maze':{const side=Math.floor((i%8)/2),u=(i%2?1:-1)*.17,rr=.18+.39*p; x=side%2?u:Math.sign(side-1.5)*rr;z=side%2?Math.sign(side-1.5)*rr:u;y=.07+.02*(i%3);angle=side*Math.PI/2;break;}
 case 'cage':{const v=i*Math.PI/4;const rr=.28+.09*e;x=Math.cos(v)*rr;z=Math.sin(v)*rr;y=.08+Math.floor(i/8)*.16+.13*e;angle=v;break;}
 }
 const size=(.08+.035*(i%3))*(.45+.55*e)*(art.motif==='feather'?1.25:1);
 return {x,y,z,angle,size,fade:Math.max(0,Math.min(1,Math.min(p*6,(1-p)*3)))};
}
