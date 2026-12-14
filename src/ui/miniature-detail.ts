/** Sculpted details authored in the existing model's local units.
 * Shapes use the existing material palette and are merged before articulation.
 * No runtime geometry creation and no extra textures. */
type MaterialKey='linen'|'brass'|'dark'|'leather'|'cloak'|'steel'|'skin';
type Part='body'|'left'|'right';
export type Detail=Readonly<{shape:'ellipsoid'|'box';material:MaterialKey;part:Part;position:readonly [number,number,number];size:readonly [number,number,number];rz:number}>;
const b=(material:MaterialKey,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,part:Part='body'):Detail=>({shape:'box',material,part,position:[x,y,z],size:[w,h,d],rz});
const e=(material:MaterialKey,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,part:Part='body'):Detail=>({shape:'ellipsoid',material,part,position:[x,y,z],size:[w,h,d],rz});
const coat=():Detail[]=>[
 ...[-1,1].flatMap(s=>[
 b('linen',s*.045,.591,.069,.023,.079,.014,s*.38),
 b('brass',s*.075,.501,.089,.009,.063,.012,-s*.13),
 b('leather',s*.092,.394,.090,.042,.020,.013,s*.10),
 b('brass',s*.083,.384,.096,.011,.012,.007),
 b('dark',s*.077,.322,.058,.065,.018,.058),
 ]),
 b('dark',0,.520,.123,.021,.022,.008),
 b('brass',.011,.520,.128,.006,.020,.007)
];
export const DETAIL_DESIGNS=[
 {name:'ivory-plumage',details:[
 ...[-1,1].flatMap(s=>[
 e('linen',-.17,.455,s*.084,.12,.038,.045,.36),
 e('linen',-.14,.493,s*.11,.10,.032,.034,.28),
 e('linen',-.095,.522,s*.091,.075,.025,.032,.18),
 e('linen',.032,.479,s*.128,.082,.046,.026,-.20),
 e('dark',.307,.724,s*.019,.016,.005,.006),
 e('linen',.182,.699,s*.057,.039,.037,.021),
 ]),
 b('brass',.139,.591,0,.033,.038,.033,.25),
 e('brass',.153,.577,0,.021,.022,.021)
 ]},
 {name:'court-rogue',details:[...coat(),
 b('brass',0,.792,.084,.048,.041,.013),
 e('linen',-.112,.829,-.005,.028,.092,.026,.55),
 e('linen',-.136,.873,-.010,.022,.080,.023,.52),
 b('brass',.008,-.15,.106,.014,.014,.006,0,'right'),
 b('brass',-.016,-.172,.104,.012,.012,.006,0,'right'),
 b('brass',.031,-.129,.104,.012,.012,.006,0,'right')
 ]},
 {name:'iron-bound',details:[
 ...[-1,1].flatMap(s=>[
 b('linen',s*.055,.584,.073,.035,.080,.016,s*.28),
 b('steel',s*.090,.502,.080,.019,.066,.015,-s*.12),
 b('linen',s*.079,.342,.085,.064,.022,.021,s*.05),
 b('dark',s*.046,.675,.067,.025,.009,.009,s*.18)
 ]),
 b('steel',0,.52,.126,.055,.022,.013),
 b('steel',0,.765,.068,.084,.018,.015),
 b('steel',-.015,-.120,.027,.014,.019,.009,0,'left'),
 b('steel',.015,-.120,.027,.014,.019,.009,0,'right')
 ]},
 {name:'guild-master',details:[...coat(),
 b('brass',0,.454,.156,.044,.031,.009),
 b('leather',-.046,.401,.151,.013,.067,.020,.15),
 b('brass',.045,.402,.153,.012,.069,.015,-.12),
 b('linen',0,.761,.096,.070,.019,.015),
 b('steel',.063,.033,.082,.019,.032,.012,0,'right'),
 b('steel',-.023,.033,.082,.016,.032,.012,0,'right')
 ]},
 {name:'lantern-keeper',details:[
 ...[-1,1].flatMap(s=>[
 e('dark',s*.088,.655,.023,.050,.127,.067,s*.25),
 b('dark',s*.125,.421,-.025,.027,.208,.056,s*.08),
 b('leather',s*.045,.591,.087,.013,.092,.010,s*.26),
 b('brass',s*.028,.547,.100,.017,.017,.009)
 ]),
 b('brass',0,.541,.102,.018,.014,.010),
 b('brass',0,-.146,.029,.035,.018,.035,0,'left'),
 b('brass',0,-.244,.029,.042,.016,.042,0,'left'),
 b('steel',.014,-.265,.042,.013,.080,.011,0,'right')
 ]},
 {name:'vial-scholar',details:[...coat(),
 b('brass',0,.752,.126,.050,.027,.011),
 b('leather',-.101,.479,.085,.026,.138,.016,-.58),
 b('brass',-.062,.501,.106,.032,.029,.010,-.58),
 b('brass',-.145,.444,-.012,.045,.024,.015),
 b('linen',0,-.151,.101,.039,.035,.007,0,'right'),
 b('brass',0,-.048,.081,.033,.013,.010,0,'right')
 ]}
] as const;
export function miniatureDesign(id:number){return DETAIL_DESIGNS[Math.max(0,Math.min(5,Math.floor(Number.isFinite(id)?id:1)-1))];}


/** Individually mixed hand-painted finishes; use existing material batches. */
export const MINIATURE_FINISHES=[
 {name:'porcelain-and-teal',cloak:0x32666b,cloth:0xf2e5c7,leather:0x674430,steel:0x7d8988,roughness:.48,metalness:.08},
 {name:'oxblood-velvet',cloak:0x994b45,cloth:0xe9d2a7,leather:0x543529,steel:0x758080,roughness:.72,metalness:.02},
 {name:'worn-slate',cloak:0x696780,cloth:0xd9ccb0,leather:0x584336,steel:0x8c9999,roughness:.84,metalness:.04},
 {name:'olive-and-oak',cloak:0x7f8751,cloth:0xe1c79b,leather:0x765034,steel:0x84908c,roughness:.76,metalness:.03},
 {name:'ash-and-amber',cloak:0x55595e,cloth:0xd6c6a9,leather:0x46372e,steel:0x87908d,roughness:.81,metalness:.02},
 {name:'saffron-and-jade',cloak:0xb48043,cloth:0xf0d6a5,leather:0x664630,steel:0x768783,roughness:.63,metalness:.04}
] as const;
export function miniatureFinish(id:number){return MINIATURE_FINISHES[Math.max(0,Math.min(5,Math.floor(Number.isFinite(id)?id:1)-1))];}

/** Painted silhouette separation, not emissive outlines or an extra light.
 * A restrained, authored highlight colour is mixed into dark or low-contrast
 * pigment only when it is close to the chapter's ground tone. */
const channel=(color:number,shift:number)=>(color>>>shift)&255;
export function pigmentLuma(color:number){
 const linear=(v:number)=>{const s=v/255;return s<=.04045?s/12.92:Math.pow((s+.055)/1.055,2.4);};
 return .2126*linear(channel(color,16))+.7152*linear(channel(color,8))+.0722*linear(channel(color,0));
}
export function mixPigment(a:number,b:number,t:number){
 const w=Math.max(0,Math.min(1,Number.isFinite(t)?t:0));
 return [16,8,0].reduce((out,s)=>out|(Math.round(channel(a,s)+(channel(b,s)-channel(a,s))*w)<<s),0)>>>0;
}
export function silhouettePigment(color:number,ground:number,highlight:number,maxMix=.22){
 const l=pigmentLuma(color),g=pigmentLuma(ground),h=pigmentLuma(highlight);
 // Move away from the ground, never flatten pale porcelain or dark eye detail.
 if((l-g)*(h-l)<0&&Math.abs(l-g)>.025)return color;
 const need=Math.max(0,1-Math.abs(l-g)/.15);
 return mixPigment(color,highlight,Math.min(.28,Math.max(0,maxMix))*need);
}
export const SILHOUETTE_FINISHES=[
 {name:'porcelain-relief',highlight:0x669da0,clothMix:0,cloakMix:.15,roughness:.43},
 {name:'velvet-edge',highlight:0xd68368,clothMix:.08,cloakMix:.22,roughness:.70},
 {name:'slate-and-iron',highlight:0x9ca5c5,clothMix:.08,cloakMix:.25,roughness:.80},
 {name:'oak-and-olive',highlight:0xc2b779,clothMix:.08,cloakMix:.23,roughness:.73},
 {name:'ash-and-lantern',highlight:0x969da6,clothMix:.10,cloakMix:.28,roughness:.77},
 {name:'saffron-glaze',highlight:0xe6b77c,clothMix:.06,cloakMix:.19,roughness:.61}
] as const;
export function silhouetteFinish(id:number,ground:number){
 const i=Math.max(0,Math.min(5,Math.floor(Number.isFinite(id)?id:1)-1)),f=MINIATURE_FINISHES[i],s=SILHOUETTE_FINISHES[i];
 return {...f,name:s.name,cloak:silhouettePigment(f.cloak,ground,s.highlight,s.cloakMix),cloth:silhouettePigment(f.cloth,ground,0xffefd6,s.clothMix),roughness:s.roughness};
}
export function landmarkPigments(ground:number){
 return {ivory:0xe5d9bb,ochre:silhouettePigment(0xca7836,ground,0xe9a861,.20),rose:silhouettePigment(0xc17a83,ground,0xe9a6ac,.19),iron:silhouettePigment(0x48514c,ground,0x829293,.26),water:silhouettePigment(0x438e91,ground,0x75b7b7,.22)};
}
