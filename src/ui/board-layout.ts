export const BOARD_WIDTH=520,BOARD_HEIGHT=420;
export type Point=Readonly<{x:number;y:number}>;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
// Arc-length sampling of an elliptical spiral: the visual route is independent of the engine grid.
function curve(t:number):Point{
 const a=-Math.PI*.9+2*Math.PI*3.25*t,r=1-.92*t;
 return {x:260+226*r*Math.cos(a),y:204+166*r*Math.sin(a)};
}
function sample(){
 const dense=Array.from({length:6001},(_,i)=>curve(i/6000)),lengths=[0];
 for(let i=1;i<dense.length;i++)lengths.push(lengths[i-1]+distance(dense[i-1],dense[i]));
 const total=lengths.at(-1)!,out:Point[]=[];let j=1;
 for(let i=0;i<63;i++){
  const goal=total*i/62;while(j<lengths.length-1&&lengths[j]<goal)j++;
  const k=(goal-lengths[j-1])/(lengths[j]-lengths[j-1]),a=dense[j-1],b=dense[j];
  out.push({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});
 }return out;
}
const CENTRES=sample();
export function boardPoint(position:number,mirror=false):Point{
 if(!Number.isInteger(position)||position<0||position>63)throw RangeError('position');
 if(position===0){
  const first=boardPoint(1,mirror),second=boardPoint(2,mirror),d=distance(first,second);
  return {x:first.x+(first.x-second.x)*23/d,y:first.y+(first.y-second.y)*23/d};
 }
 return CENTRES[mirror?63-position:position-1];
}
export function pawnPoint(position:number,mirror=false):Point{
 const p=boardPoint(position,mirror);return position===0?p:{x:p.x,y:p.y-11};
}
export function routePoints(mirror=false){return Array.from({length:64},(_,i)=>boardPoint(i,mirror));}
// Catmull-Rom interpolation through each actual waypoint.
export function routePath(points:readonly Point[]):string{
 if(!points.length)return '';let d='M'+points[0].x+' '+points[0].y;
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],e=points[Math.min(points.length-1,i+2)];
  d+=' C'+(b.x+(c.x-a.x)/6)+' '+(b.y+(c.y-a.y)/6)+' '+(c.x-(e.x-b.x)/6)+' '+(c.y-(e.y-b.y)/6)+' '+c.x+' '+c.y;
 }return d;
}
export function routeSamples(points:readonly Point[]):Point[]{
 if(!points.length)return [];const out=[points[0]];
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  for(let j=1;j<=6;j++){const t=j/6,t2=t*t,t3=t2*t;const component=(k:'x'|'y')=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3);out.push({x:component('x'),y:component('y')});}
 }return out;
}
