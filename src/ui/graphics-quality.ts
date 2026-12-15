export type GraphicsQuality='full'|'ultra'|'light';
export function graphicsQuality(value:string|null):GraphicsQuality{return value==='ultra'||value==='light'?value:'full';}
/** A renderer restart is not a quality selection. Only explicit light reduces fidelity. */
export function graphicsProfile(quality:GraphicsQuality){
 const light=quality==='light';
 return {dpr:light?1:quality==='ultra'?2.25:1.7,antialias:!light,shadow:light?512:1024,anisotropy:light?2:quality==='ultra'?8:4,reflections:!light};
}

/** Old retry links used quality=light without recording deliberate consent. */
export function qualityFromSearch(search:string){const p=new URLSearchParams(search);return p.get('quality')==='light'&&p.get('qualityChoice')!=='explicit'?'full':graphicsQuality(p.get('quality'));}
