// Art direction, independent of gameplay and save state.
export type BoardArt=Readonly<{name:string;sky:number;sun:number;fill:number;ground:string;leaf:number;rock:number;roof:number;wood:number;gold:number;accent:number;tree:'broadleaf'|'cypress'|'bare';relief:number;exposure:number}>;
export const BOARD_ART:readonly BoardArt[]=[
 {name:'Alba dorata',sky:0x233d34,sun:0xffe0ab,fill:0xb3d6c6,ground:'#748365',leaf:0x72965c,rock:0xbcb196,roof:0x944d39,wood:0x936b47,gold:0xc5a267,accent:0xffd88b,tree:'broadleaf',relief:.20,exposure:1.10},
 {name:'Giardini di smeraldo',sky:0x173b38,sun:0xd9f4b4,fill:0x8dd3ca,ground:'#496d4a',leaf:0x4c8c51,rock:0xc5c7a8,roof:0x6d553c,wood:0x755b3b,gold:0xb8a567,accent:0xc1f09b,tree:'cypress',relief:.14,exposure:1.08},
 {name:'Acque d’argento',sky:0x233c49,sun:0xe9e5c7,fill:0x8cc8ef,ground:'#67847c',leaf:0x668d79,rock:0xaebfc0,roof:0x4f6979,wood:0x85745c,gold:0xc9b991,accent:0x97e6ff,tree:'broadleaf',relief:.16,exposure:1.10},
 {name:'Bosco d’autunno',sky:0x3e302b,sun:0xffbb78,fill:0x9ca5c5,ground:'#8b7150',leaf:0xb77942,rock:0xc3a88a,roof:0x8b3c2b,wood:0x79523a,gold:0xc8955b,accent:0xffbf69,tree:'broadleaf',relief:.26,exposure:1.08},
 {name:'Alture di nebbia',sky:0x344653,sun:0xe4eaff,fill:0xadc3dd,ground:'#87918b',leaf:0x5c7874,rock:0xbdc7cb,roof:0x536574,wood:0x696b64,gold:0xb7b8ad,accent:0xdce9ff,tree:'cypress',relief:.38,exposure:1.05},
 {name:'Terre di brace',sky:0x402c28,sun:0xffb378,fill:0x96a6cf,ground:'#796053',leaf:0x85694d,rock:0xa78b7a,roof:0x753e33,wood:0x674737,gold:0xc79c65,accent:0xff9767,tree:'bare',relief:.23,exposure:1.08},
 {name:'Chiostro lunare',sky:0x202c40,sun:0xc4d8ff,fill:0x9993d1,ground:'#566574',leaf:0x557c7e,rock:0x9aa9bd,roof:0x5e607c,wood:0x6e6465,gold:0xd0bca1,accent:0xb1ccff,tree:'bare',relief:.17,exposure:1.12},
 {name:'Giardino delle stelle',sky:0x273b42,sun:0xffe7b5,fill:0xa7cfe8,ground:'#708d7e',leaf:0x8fb29a,rock:0xe1d5bc,roof:0x776a90,wood:0x927c68,gold:0xe1bb74,accent:0xffe9ad,tree:'cypress',relief:.20,exposure:1.14}
];
export function artForRound(round:number){return BOARD_ART[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
export function terrainElevation(x:number,y:number,route:readonly {x:number;y:number}[],relief:number){
 const nearest=Math.min(...route.map(p=>Math.hypot(p.x-x,p.y-y)));
 const t=Math.max(0,Math.min(1,(nearest-22)/42)),fade=t*t*(3-2*t);
 return relief*fade*(.35+.65*(.5+.5*Math.sin(x*.041+y*.027)*Math.cos(y*.039-x*.018)));
}
