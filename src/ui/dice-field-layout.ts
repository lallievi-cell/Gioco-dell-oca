/** Common physical/visual field dimensions, in local simulation units. */
export const DICE_FIELD={halfX:3.8,halfZ:2.4,wall:.08,wallHeight:1.3,scale:.8,baseY:.46,leafWidth:7.86,leafDepth:5.02} as const;
export type FieldBounds={min:{x:number;y:number;z:number};max:{x:number;y:number;z:number}};
/** Only actual visible protrusions into the leaf are folded. A road or tile beneath
 * the sheet is already occluded by depth testing and must not be hidden elsewhere. */
export function obstructsDiceField(b:FieldBounds){
 const x=DICE_FIELD.leafWidth*DICE_FIELD.scale/2+.025,z=DICE_FIELD.leafDepth*DICE_FIELD.scale/2+.025;
 return b.max.y>DICE_FIELD.baseY-.012&&b.min.x<x&&b.max.x>-x&&b.min.z<z&&b.max.z>-z;
}
export function collisionInk(w:number,h:number){
 return {x:w*(.5-DICE_FIELD.halfX/DICE_FIELD.leafWidth),y:h*(.5-DICE_FIELD.halfZ/DICE_FIELD.leafDepth)};
}
/** Soft local shadow follows the projected die contact, without stale shadow-map
 * positions. Quaternion is the actual visible cube orientation. */
export function cubeVerticalSupport(q:{x:number;y:number;z:number;w:number}){
 const rowX=2*(q.x*q.y+q.w*q.z),rowY=1-2*(q.x*q.x+q.z*q.z),rowZ=2*(q.y*q.z-q.w*q.x);
 return .5*(Math.abs(rowX)+Math.abs(rowY)+Math.abs(rowZ));
}
export function dieContactStyle(y:number,q:{x:number;y:number;z:number;w:number}){
 const gap=Math.max(0,y-cubeVerticalSupport(q));
 return {gap,opacity:.42*Math.exp(-gap*.95),size:1.23+Math.min(gap,2.4)*.43,offset:Math.min(gap,2.4)*.17};
}
