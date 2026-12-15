/** 60 Hz target without requiring exact 16.67 ms timestamps on 60/120 Hz displays. */
export function cinematicFrameDue(now:number,last:number){return last<0||now-last>=15;}
/** Avoid hidden-tab jumps and preserve readable motion even after a slow frame. */
export function cinematicDelta(now:number,previous:number,hidden=false){return hidden||previous<0?0:Math.min(100,Math.max(0,now-previous));}
