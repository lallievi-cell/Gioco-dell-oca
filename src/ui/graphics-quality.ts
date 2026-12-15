export type GraphicsQuality='full'|'ultra'|'light';
export function graphicsQuality(value:string|null):GraphicsQuality{return value==='ultra'||value==='light'?value:'full';}
/** Explicit Ultra is optional; automatic recovery alone reduces quality. */
export function graphicsProfile(quality:GraphicsQuality,recovery=false){
 const light=recovery||quality==='light';
 return {dpr:light?1:quality==='ultra'?2.25:1.7,antialias:!light,shadow:light?512:1024,anisotropy:light?2:quality==='ultra'?8:4,reflections:!light};
}
