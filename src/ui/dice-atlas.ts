/** Six full-resolution face tiles with a transparent gutter; never downsample art. */
export const FACE_PIXELS=512;
export const FACE_GUTTER=4;
export const FACE_STRIDE=FACE_PIXELS+2*FACE_GUTTER;
export const FACE_ATLAS={width:3*FACE_STRIDE,height:2*FACE_STRIDE} as const;
export function faceTile(index:number){
 if(!Number.isInteger(index)||index<0||index>=6)throw RangeError('face tile');
 const x=index%3*FACE_STRIDE+FACE_GUTTER,y=Math.floor(index/3)*FACE_STRIDE+FACE_GUTTER;
 return {x,y,u0:x/FACE_ATLAS.width,u1:(x+FACE_PIXELS)/FACE_ATLAS.width,v0:1-(y+FACE_PIXELS)/FACE_ATLAS.height,v1:1-y/FACE_ATLAS.height};
}
