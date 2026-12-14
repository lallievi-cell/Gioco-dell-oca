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
