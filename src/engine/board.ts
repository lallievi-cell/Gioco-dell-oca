export type Sign = 'grain' | 'water' | 'fire' | 'stone';
export type TileKind = 'standard' | 'goose' | 'bridge' | 'inn' | 'well' | 'maze' | 'prison' | 'skeleton' | 'garden';
export type Tile = Readonly<{position:number; x:number; y:number; kind:TileKind; sign:Sign|null; value:number}>;
export const GEESE = Object.freeze([5,9,14,18,23,27,32,36,41,45,50,54,59]);
const specials: Readonly<Record<number,TileKind>> = Object.freeze({6:'bridge',19:'inn',31:'well',42:'maze',52:'prison',58:'skeleton',63:'garden'});
const signs: Sign[] = ['grain','water','fire','stone'];
export function tileValue(position:number):number {
  if (!Number.isInteger(position)||position<0||position>63) throw new RangeError('position');
  return position===0?0:10+Math.floor(position/2);
}
export function createBoard(): readonly Tile[] {
  const cells: [number,number][]=[];
  let l=0,r=8,t=0,b=6;
  while(l<=r&&t<=b){
    for(let x=l;x<=r;x++) cells.push([x,t]); t++;
    for(let y=t;y<=b;y++) cells.push([r,y]); r--;
    if(t<=b){for(let x=r;x>=l;x--) cells.push([x,b]); b--;}
    if(l<=r){for(let y=b;y>=t;y--) cells.push([l,y]); l++;}
  }
  let s=0;
  return Object.freeze(cells.map(([x,y],i)=>{
    const position=i+1;
    const kind:TileKind=GEESE.includes(position)?'goose':specials[position]??'standard';
    return Object.freeze({position,x,y,kind,sign:kind==='standard'?signs[s++%4]:null,value:tileValue(position)});
  }));
}
export const BOARD = createBoard();
export function tileAt(position:number):Tile {
  if(!Number.isInteger(position)||position<1||position>63) throw new RangeError('tile position');
  return BOARD[position-1];
}
