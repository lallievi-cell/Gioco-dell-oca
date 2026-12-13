import {BOARD} from '../engine/board.ts';
export const BOARD_WIDTH=466,BOARD_HEIGHT=365;
export type Point=Readonly<{x:number;y:number}>;
export function boardPoint(position:number,mirror=false):Point{
 if(!Number.isInteger(position)||position<0||position>63)throw RangeError('position');
 if(position===0){const first=boardPoint(1,mirror);return mirror?{x:first.x,y:first.y-26}:{x:15,y:34};}
 const t=BOARD[mirror?63-position:position-1];return {x:45+t.x*48,y:34+t.y*48};
}
export function pawnPoint(position:number,mirror=false):Point{
 const p=boardPoint(position,mirror);return position===0?p:{x:p.x+8,y:p.y-9};
}
export function routePoints(mirror=false){return Array.from({length:64},(_,i)=>boardPoint(i,mirror));}
// Rounded corners follow the same ordered cell centres; no changes to board coordinates in the engine.
export function routePath(points:readonly Point[],radius=8):string{
 if(!points.length)return '';let d='M'+points[0].x+' '+points[0].y;
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1],ab=Math.hypot(b.x-a.x,b.y-a.y),bc=Math.hypot(c.x-b.x,c.y-b.y);
  if(!ab||!bc)continue;
  const r=Math.min(radius,ab/2,bc/2),p={x:b.x+(a.x-b.x)*r/ab,y:b.y+(a.y-b.y)*r/ab},q={x:b.x+(c.x-b.x)*r/bc,y:b.y+(c.y-b.y)*r/bc};
  d+=' L'+p.x+' '+p.y+' Q'+b.x+' '+b.y+' '+q.x+' '+q.y;
 }
 if(points.length>1)d+=' L'+points.at(-1)!.x+' '+points.at(-1)!.y;return d;
}
